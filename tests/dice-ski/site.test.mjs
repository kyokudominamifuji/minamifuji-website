// ブランド表記と、既存ページへの影響がないことを確かめる。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DICE_SKI_PATHS, OLD_PATHS, diceSkiResponse, oldPathResponse } from "../../src/dice-ski-page.js";
const root = new URL("../../", import.meta.url);
const text = (f) => fs.readFileSync(new URL(f, root), "utf8");
const FILES = ["src/dice-ski-page.js", ...fs.readdirSync(new URL("assets/dice-ski/", root)).filter((f) => /\.(js|css|svg|txt)$/.test(f)).map((f) => "assets/dice-ski/" + f)];

test("ブランド表記は Dice Ski（だいすき）に統一", () => {
  for (const f of FILES) {
    const s = text(f);
    // 旧名は英語で蔑称にあたるため、画面にも説明にも残さない（転送用のURLと保存データの引き継ぎだけは小文字で残る）
    assert.ok(!/SORAMIMI|空耳AI|Eye-?Tie|EYE-?TIE|Eye Tie|あいたい/.test(s), f);
    // 表記ゆれを防ぐ。2語で、間は半角スペース
    assert.ok(!/DiceSki|Dice-Ski|DICE SKI|Dice-ski|Dice Key/.test(s), f);
  }
});
test("/dice-ski/ の応答", async () => {
  assert.ok(DICE_SKI_PATHS.includes("/dice-ski/"));
  const r = diceSkiResponse(), html = await r.text();
  assert.match(html, /<title>Dice Ski（だいすき） \| Read English\. Speak Japanese\.<\/title>/);
  assert.match(html, /property="og:title" content="Dice Ski（だいすき）"/);
  assert.match(html, /property="og:url" content="https:\/\/kyokudominamifuji\.com\/dice-ski\/"/);
  assert.match(r.headers.get("permissions-policy"), /microphone=\(self\)/);
  assert.match(r.headers.get("x-robots-tag"), /noindex/);
  assert.ok(OLD_PATHS.includes("/eye-tie/"));
  assert.equal(oldPathResponse().headers.get("location"), "/dice-ski/");
});
test("ほかのツールの保存データに触らない", () => {
  for (const f of FILES.filter((x) => x.endsWith(".js"))) assert.ok(!/(classSubs|kodanSubs|kodan-en|localStorage\.clear)/.test(text(f).replace(/^\s*\/\/.*$/gm, "")), f);
});
test("APIキーや有料の翻訳APIを使っていない", () => {
  for (const f of FILES) assert.ok(!/(api[_-]?key|\/subtitles\/api\/|sk-[a-z0-9]{10})/i.test(text(f)), f);
});
