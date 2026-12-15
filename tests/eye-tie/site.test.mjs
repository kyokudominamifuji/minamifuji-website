// ブランド表記と、既存ページへの影響がないことを確かめる。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { EYE_TIE_PATHS, eyeTieResponse } from "../../src/eye-tie-page.js";
const root = new URL("../../", import.meta.url);
const text = (f) => fs.readFileSync(new URL(f, root), "utf8");
const FILES = ["src/eye-tie-page.js", ...fs.readdirSync(new URL("assets/eye-tie/", root)).filter((f) => /\.(js|css|svg|txt)$/.test(f)).map((f) => "assets/eye-tie/" + f)];

test("ブランド表記は Eye-Tie（あいたい）に統一", () => {
  for (const f of FILES) {
    const s = text(f);
    assert.ok(!/SORAMIMI|空耳AI|EYE-TIE|EyeTie|Eye Tie|Eye‐Tie|Eye–Tie/.test(s), f);
    assert.ok(!/会いたい/.test(s), f + "：ひらがなの「あいたい」を使う");
    assert.ok(!/鈴木孔明/.test(s), f + "：本名は載せない");
  }
});
test("/eye-tie/ の応答", async () => {
  assert.ok(EYE_TIE_PATHS.includes("/eye-tie/"));
  const r = eyeTieResponse(), html = await r.text();
  assert.match(html, /<title>Eye-Tie（あいたい） \| Read English\. Speak Japanese\.<\/title>/);
  assert.match(html, /property="og:title" content="Eye-Tie（あいたい）"/);
  assert.match(html, /property="og:url" content="https:\/\/kyokudominamifuji\.com\/eye-tie\/"/);
  assert.match(r.headers.get("permissions-policy"), /microphone=\(self\)/);
  assert.match(r.headers.get("x-robots-tag"), /noindex/);
});
test("ほかのツールの保存データに触らない", () => {
  for (const f of FILES.filter((x) => x.endsWith(".js"))) assert.ok(!/(classSubs|kodanSubs|kodan-en|localStorage\.clear)/.test(text(f).replace(/^\s*\/\/.*$/gm, "")), f);
});
test("APIキーや有料の翻訳APIを使っていない", () => {
  for (const f of FILES) assert.ok(!/(api[_-]?key|\/subtitles\/api\/|sk-[a-z0-9]{10})/i.test(text(f)), f);
});
