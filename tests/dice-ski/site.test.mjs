// ブランド表記と、既存ページへの影響がないことを確かめる。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DICE_SKI_PATHS, diceSkiResponse } from "../../src/dice-ski-page.js";
const root = new URL("../../", import.meta.url);
const text = (f) => fs.readFileSync(new URL(f, root), "utf8");
const FILES = ["src/dice-ski-page.js", ...fs.readdirSync(new URL("assets/dice-ski/", root)).filter((f) => /\.(js|css|svg|txt)$/.test(f)).map((f) => "assets/dice-ski/" + f)];

test("ブランド表記は Dice Ski（だいすき）に統一", () => {
  for (const f of FILES) {
    const s = text(f);
    // 旧名は英語で蔑称にあたるため、画面にも説明にも残さない（端末に保存したデータの引き継ぎだけは小文字で残る）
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
});
test("ほかのツールの保存データに触らない", () => {
  for (const f of FILES.filter((x) => x.endsWith(".js"))) assert.ok(!/(classSubs|kodanSubs|kodan-en|localStorage\.clear)/.test(text(f).replace(/^\s*\/\/.*$/gm, "")), f);
});
test("APIキーや有料の翻訳APIを使っていない", () => {
  for (const f of FILES) assert.ok(!/(api[_-]?key|\/subtitles\/api\/|sk-[a-z0-9]{10})/i.test(text(f)), f);
});
test("旅の10文：すべて教材にあり、使い方が日英でそろっている", () => {
  const j = (f) => JSON.parse(text("assets/dice-ski/" + f)), travel = j("travel.json"), starter = j("starter.json");
  const items = travel.scenes.flatMap((s) => s.items);
  assert.equal(items.length, 10);
  assert.equal(new Set(items.map((i) => i.id)).size, 10);
  const both = (o) => assert.ok(o.en && o.ja, JSON.stringify(o));
  for (const i of items) {
    const e = starter.entries.find((x) => x.id === i.id);
    assert.ok(e, i.id);
    assert.ok(e.spans.length === e.parts.length && e.accentPattern && e.scoreItems.recognition != null, i.id);
    both(i.when); both(i.tip);
    for (const h of i.hear) { both(h); if (h.do) both(h.do); }
  }
  travel.scenes.forEach((s) => both(s.name));
  travel.next.forEach(both);
  // 通じることや合格を、確かめていないのに約束しない。値段や発売日も、決まるまで書かない
  assert.ok(!/guarantee|will understand you|100%|\$\d|USD/i.test(text("assets/dice-ski/travel.json") + text("assets/dice-ski/app.js")));
});
test("画面のプログラムに文法の誤りがない", async () => {
  const { execFileSync } = await import("node:child_process");
  for (const f of FILES.filter((x) => x.endsWith(".js"))) execFileSync(process.execPath, ["--input-type=module", "--check"], { input: text(f), stdio: ["pipe", "ignore", "pipe"] });
});
