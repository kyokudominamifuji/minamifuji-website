// Dice Ski（だいすき）有料版の鍵 — Gumroad のライセンスキーで /dice-ski/pro/ を開ける。
// 有料の中身は assets/dice-ski/pro/ に置く。wrangler.jsonc の run_worker_first で、
// そこへのアクセスは必ずこの Worker を通る（合鍵のない人には渡さない）。
//
// 本人が Cloudflare に1回だけ設定するもの（設定するまでは「準備中」と返し、何も開かない）
//   GUMROAD_PRODUCT_ID … Gumroad の商品ID（商品の編集画面の「ライセンスキー」欄に出る）
//   DICE_SKI_SECRET    … 合鍵の署名に使う秘密の文字列（32文字以上。Secret として設定）
//
// 決まりごと
//   - 1つのキーで開けられる端末は MAX_DEVICES 台まで（Gumroad の uses で数える）
//   - 返金・チャージバック・異議申し立てのあったキーは開けない
//   - 開けたあとも RECHECK_SECONDS ごとに Gumroad に聞き直し、返金されていたら閉じる
export const DICE_SKI_UNLOCK_PATHS = ["/dice-ski/unlock", "/dice-ski/unlock/"];
export const DICE_SKI_API_PREFIX = "/dice-ski/api/";
export const DICE_SKI_PRO_PREFIX = "/dice-ski/pro/";
export const MAX_DEVICES = 5;
export const RECHECK_SECONDS = 7 * 24 * 60 * 60;
const COOKIE = "dice_ski_pass";
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60; // ブラウザの上限
const VERIFY_URL = "https://api.gumroad.com/v2/licenses/verify";
const KEY_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

const enc = new TextEncoder();
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function ready(env) {
  return Boolean(env && env.GUMROAD_PRODUCT_ID && env.DICE_SKI_SECRET && String(env.DICE_SKI_SECRET).length >= 32);
}

async function hmacKey(secret) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function makePass(secret, key, checkedAt) {
  const body = b64url(enc.encode(JSON.stringify({ k: key, c: checkedAt })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(body)));
  return body + "." + b64url(sig);
}

export async function readPass(secret, pass) {
  if (!pass || typeof pass !== "string") return null;
  const [body, sig] = pass.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), fromB64url(sig), enc.encode(body));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(body)));
    return KEY_PATTERN.test(data.k) && Number.isFinite(data.c) ? data : null;
  } catch {
    return null;
  }
}

function cookieOf(request) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE) return rest.join("=");
  }
  return null;
}

const setCookie = (pass) => `${COOKIE}=${pass}; Path=/dice-ski/; Max-Age=${COOKIE_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
const clearCookie = () => `${COOKIE}=; Path=/dice-ski/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

const BASE_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow, noarchive",
};

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...BASE_HEADERS, "content-type": "application/json; charset=utf-8", ...extra } });
}

// Gumroad に「このキーは有効か」を聞く。count=true のときは使用回数を1つ増やす（新しい端末で開けるとき）。
// 答え：{ ok: true, uses } / { ok: false, reason }
export async function checkKey(env, key, count, fetcher = fetch) {
  const form = new URLSearchParams({ product_id: env.GUMROAD_PRODUCT_ID, license_key: key, increment_uses_count: count ? "true" : "false" });
  let res;
  try {
    res = await fetcher(VERIFY_URL, { method: "POST", body: form, headers: { "content-type": "application/x-www-form-urlencoded" } });
  } catch {
    return { ok: false, reason: "gumroad_unreachable" };
  }
  let data = null;
  try { data = await res.json(); } catch { /* 下で扱う */ }
  if (res.status === 404 || (data && data.success === false)) return { ok: false, reason: "not_found" };
  if (!res.ok || !data || data.success !== true) return { ok: false, reason: "gumroad_unreachable" };
  const p = data.purchase || {};
  if (p.refunded || p.chargebacked || p.disputed) return { ok: false, reason: "refunded" };
  if (p.subscription_ended_at || p.subscription_cancelled_at || p.subscription_failed_at) return { ok: false, reason: "refunded" };
  const uses = Number(data.uses) || 0;
  if (count && uses > MAX_DEVICES) return { ok: false, reason: "too_many_devices" };
  return { ok: true, uses };
}

function sameOrigin(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

// /dice-ski/api/status（GET）・/dice-ski/api/unlock（POST）・/dice-ski/api/lock（POST）
export async function handleDiceSkiApi(request, env, fetcher = fetch) {
  const path = new URL(request.url).pathname;
  if (path === "/dice-ski/api/status") {
    if (request.method !== "GET") return json({ ok: false, reason: "method" }, 405, { allow: "GET" });
    if (!ready(env)) return json({ unlocked: false, ready: false });
    const pass = await readPass(env.DICE_SKI_SECRET, cookieOf(request));
    return json({ unlocked: Boolean(pass), ready: true });
  }
  if (path === "/dice-ski/api/lock") {
    if (request.method !== "POST") return json({ ok: false, reason: "method" }, 405, { allow: "POST" });
    if (!sameOrigin(request)) return json({ ok: false, reason: "origin" }, 403);
    return json({ ok: true }, 200, { "set-cookie": clearCookie() });
  }
  if (path === "/dice-ski/api/unlock") {
    if (request.method !== "POST") return json({ ok: false, reason: "method" }, 405, { allow: "POST" });
    if (!sameOrigin(request)) return json({ ok: false, reason: "origin" }, 403);
    if (!ready(env)) return json({ ok: false, reason: "not_ready" }, 503);
    let key = "";
    try { key = String((await request.json()).key || "").trim(); } catch { /* 空のまま */ }
    if (!KEY_PATTERN.test(key)) return json({ ok: false, reason: "bad_format" }, 400);
    const result = await checkKey(env, key, true, fetcher);
    if (!result.ok) return json(result, result.reason === "gumroad_unreachable" ? 502 : 403);
    const pass = await makePass(env.DICE_SKI_SECRET, key, Math.floor(Date.now() / 1000));
    return json({ ok: true, devicesLeft: Math.max(0, MAX_DEVICES - result.uses) }, 200, { "set-cookie": setCookie(pass) });
  }
  return json({ ok: false, reason: "not_found" }, 404);
}

// /dice-ski/pro/*：合鍵のある人にだけ、assets/dice-ski/pro/ の中身を渡す
export async function handleDiceSkiPro(request, env, fetcher = fetch) {
  if (!ready(env) || !env.ASSETS) return json({ ok: false, reason: "not_ready" }, 503);
  const pass = await readPass(env.DICE_SKI_SECRET, cookieOf(request));
  if (!pass) return json({ ok: false, reason: "locked" }, 401);
  let refreshed = null;
  const now = Math.floor(Date.now() / 1000);
  if (now - pass.c > RECHECK_SECONDS) {
    const result = await checkKey(env, pass.k, false, fetcher);
    if (!result.ok && result.reason !== "gumroad_unreachable") {
      return json({ ok: false, reason: result.reason }, 403, { "set-cookie": clearCookie() });
    }
    // Gumroad に届かないときは買った人を締め出さない（次の機会に聞き直す）
    if (result.ok) refreshed = await makePass(env.DICE_SKI_SECRET, pass.k, now);
  }
  const res = await env.ASSETS.fetch(request);
  const out = new Response(res.body, res);
  out.headers.set("cache-control", "private, no-store");
  out.headers.set("x-robots-tag", "noindex, nofollow, noarchive");
  out.headers.set("x-content-type-options", "nosniff");
  if (refreshed) out.headers.append("set-cookie", setCookie(refreshed));
  return out;
}

const unlockHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Unlock Dice Ski（だいすき）</title>
<meta name="robots" content="noindex,nofollow,noarchive">
<link rel="icon" href="/dice-ski/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/dice-ski/app.css">
</head>
<body>
<header><a class="logo" href="/dice-ski/" translate="no" aria-label="Dice Ski（だいすき）"><b>Dice</b> <b>Ski</b></a></header>
<main id="main" class="v-unlock">
<section>
<h1>Unlock every phrase</h1>
<p>Paste the license key from your Gumroad receipt email. One key works on up to ${MAX_DEVICES} phones or computers.</p>
<p lang="ja">Gumroadの領収書メールにあるライセンスキーを貼ってください。1つのキーで${MAX_DEVICES}台まで使えます。</p>
<form id="unlock-form">
<label for="key">License key</label>
<input id="key" name="key" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
<div class="row"><button class="btn primary" type="submit">Unlock</button></div>
</form>
<p id="unlock-msg" role="status"></p>
<p><a href="/dice-ski/">Back to Dice Ski</a></p>
</section>
</main>
<footer><span translate="no">Dice Ski（だいすき）</span> <span>© オフィス オンリースカイ</span></footer>
<script type="module" src="/dice-ski/unlock.js"></script>
</body>
</html>
`;

export function diceSkiUnlockPageResponse() {
  return new Response(unlockHtml, { headers: {
    ...BASE_HEADERS,
    "content-type": "text/html; charset=utf-8",
    "referrer-policy": "no-referrer",
    "content-security-policy": "default-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  } });
}
