// 有料版の鍵：Gumroad のライセンスキーで /dice-ski/pro/ だけが開くことを確かめる（Gumroad には実際につながない）。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { handleDiceSkiApi, handleDiceSkiPro, makePass, MAX_DEVICES, RECHECK_SECONDS, diceSkiUnlockPageResponse } from "../../src/dice-ski-unlock.js";

const SECRET = "x".repeat(40);
const ASSETS = { fetch: async () => new Response('{"ok":true}', { headers: { "content-type": "application/json" } }) };
const env = { GUMROAD_PRODUCT_ID: "prod123", DICE_SKI_SECRET: SECRET, ASSETS };
const ORIGIN = "https://kyokudominamifuji.com";
const gumroad = (body, status = 200, calls = []) => async (url, init) => { calls.push({ url, form: Object.fromEntries(new URLSearchParams(init.body)) }); return new Response(JSON.stringify(body), { status }); };
const unlock = (key, fetcher, e = env, headers = {}) => handleDiceSkiApi(new Request(ORIGIN + "/dice-ski/api/unlock", { method: "POST", headers: { origin: ORIGIN, "content-type": "application/json", ...headers }, body: JSON.stringify({ key }) }), e, fetcher);
const pro = (cookie, fetcher = gumroad({ success: true, uses: 1, purchase: {} })) => handleDiceSkiPro(new Request(ORIGIN + "/dice-ski/pro/check.json", { headers: cookie ? { cookie } : {} }), env, fetcher);
const passFrom = (res) => res.headers.get("set-cookie").split(";")[0];

test("設定前は何も開かない", async () => {
  const r = await unlock("ABCD1234-EFGH5678", gumroad({ success: true, uses: 1, purchase: {} }), { ASSETS });
  assert.equal(r.status, 503);
  assert.equal((await pro(null)).status, 401);
});
test("有効なキーで開き、合鍵で有料の中身が読める", async () => {
  const calls = [];
  const r = await unlock("ABCD1234-EFGH5678", gumroad({ success: true, uses: 1, purchase: {} }, 200, calls));
  assert.equal(r.status, 200);
  assert.deepEqual(calls[0].form, { product_id: "prod123", license_key: "ABCD1234-EFGH5678", increment_uses_count: "true" });
  assert.match(r.headers.get("set-cookie"), /HttpOnly; Secure; SameSite=Lax/);
  const p = await pro(passFrom(r));
  assert.equal(p.status, 200);
  assert.match(p.headers.get("cache-control"), /no-store/);
});
test("合鍵がない・偽物なら読めない", async () => {
  assert.equal((await pro(null)).status, 401);
  assert.equal((await pro("dice_ski_pass=abc.def")).status, 401);
  const forged = await makePass("y".repeat(40), "ABCD1234-EFGH5678", Math.floor(Date.now() / 1000));
  assert.equal((await pro("dice_ski_pass=" + forged)).status, 401);
});
test("返金・台数オーバー・見つからないキーは開かない", async () => {
  assert.equal((await unlock("ABCD1234-EFGH5678", gumroad({ success: true, uses: 1, purchase: { refunded: true } }))).status, 403);
  assert.equal((await unlock("ABCD1234-EFGH5678", gumroad({ success: true, uses: 1, purchase: { chargebacked: true } }))).status, 403);
  assert.equal((await unlock("ABCD1234-EFGH5678", gumroad({ success: true, uses: MAX_DEVICES + 1, purchase: {} }))).status, 403);
  assert.equal((await unlock("ABCD1234-EFGH5678", gumroad({ success: false, message: "That license does not exist" }, 404))).status, 403);
  assert.equal((await unlock("<script>", gumroad({ success: true, uses: 1, purchase: {} }))).status, 400);
});
test("ほかのサイトからは開けられない", async () => {
  const r = await unlock("ABCD1234-EFGH5678", gumroad({ success: true, uses: 1, purchase: {} }), env, { origin: "https://evil.example" });
  assert.equal(r.status, 403);
});
test("時間がたつと聞き直し、返金されていたら閉じる", async () => {
  const old = await makePass(SECRET, "ABCD1234-EFGH5678", Math.floor(Date.now() / 1000) - RECHECK_SECONDS - 10);
  const calls = [];
  const r = await pro("dice_ski_pass=" + old, gumroad({ success: true, uses: 1, purchase: { refunded: true } }, 200, calls));
  assert.equal(r.status, 403);
  assert.equal(calls[0].form.increment_uses_count, "false");
  assert.match(r.headers.get("set-cookie"), /Max-Age=0/);
  const ok = await pro("dice_ski_pass=" + old, gumroad({ success: true, uses: 1, purchase: {} }));
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get("set-cookie"), /dice_ski_pass=/);
  const down = await pro("dice_ski_pass=" + old, async () => { throw new Error("offline"); });
  assert.equal(down.status, 200);
});
test("有料の置き場は必ず Worker を通る設定", () => {
  const w = fs.readFileSync(new URL("../../wrangler.jsonc", import.meta.url), "utf8");
  assert.match(w, /"run_worker_first": \["\/dice-ski\/pro\/\*"\]/);
  assert.match(w, /"binding": "ASSETS"/);
});
test("鍵の画面は検索よけ、値段や約束を書かない", async () => {
  const r = diceSkiUnlockPageResponse(), html = await r.text();
  assert.match(r.headers.get("x-robots-tag"), /noindex/);
  assert.ok(!/\$\d|guarantee/i.test(html));
});
