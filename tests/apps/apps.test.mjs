// 南不二のウェブアプリの英語版（/en/games/tono-paper・/en/games/kotodama・/en/live-subtitles）を確かめる。
// 英語版は日本語版の文言を置き換えて作るので、日本語版を直したらここを走らせる（node --test tests/）。
import test from "node:test";
import assert from "node:assert/strict";
import classSubtitlesHtml from "../../src/class-subtitles.js";
import paperGameHtml from "../../src/tono-paper-game.js";
import arigatoHtml from "../../src/arigato-game.js";
import { SWAPS, buildPage, publicSubtitlesResponse } from "../../src/public-subtitles.js";
import { EN_SWAPS } from "../../src/live-subtitles-en.js";
import { TONO_EN_SWAPS, buildTonoPaperEn, tonoPaperEnResponse } from "../../src/tono-paper-en.js";
import { KOTODAMA_EN_SWAPS, buildKotodamaEn, kotodamaEnResponse } from "../../src/kotodama-en.js";
import QUESTIONS_EN from "../../src/data/tono-questions-en.js";
import { APPS } from "../../src/apps.js";

const JP = /[\u3040-\u30ff\u4e00-\u9fff]/;
function allFound(base, ...lists) {
  let html = base;
  for (const list of lists) for (const [from, to] of list) {
    assert.ok(html.includes(from), "見つからない置き換え: " + from.slice(0, 80));
    html = html.split(from).join(to);
  }
}
// コメント・正規表現・日本語のままでよい所を除いて、日本語が残っている行を返す
function leftoverJapanese(html, allow) {
  return html.replace(/\/\*[\s\S]*?\*\//g, "").split("\n")
    .map((l) => l.replace(/\/\/[^'"`]*$/, "").trim())
    .filter((l) => JP.test(l) && !allow.some((a) => a.test(l)));
}
const qs = (html) => { const a = html.indexOf("export const QUESTIONS = ") + 25; return JSON.parse(html.slice(a, html.indexOf("];", a) + 1)); };

test("殿のお気持ち 紙で回答版：日本語版も英語版も検索に出し、互いを対として示す", () => {
  const O = "https://kyokudominamifuji.com";
  const ja = paperGameHtml, en = buildTonoPaperEn();
  for (const html of [ja, en]) {
    assert.doesNotMatch(html, /name="robots"/);
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
    assert.ok(html.includes(`hreflang="ja" href="${O}/games/tono-paper"`));
    assert.ok(html.includes(`hreflang="en" href="${O}/en/games/tono-paper"`));
  }
  assert.ok(ja.includes(`rel="canonical" href="${O}/games/tono-paper"`));
  assert.ok(en.includes(`rel="canonical" href="${O}/en/games/tono-paper"`));
});

test("言霊時雨：日本語版と英語版が互いを対として示し、canonical は1つ", () => {
  const O = "https://kyokudominamifuji.com";
  const ja = arigatoHtml, en = buildKotodamaEn();
  for (const html of [ja, en]) {
    assert.doesNotMatch(html, /name="robots"/);
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
    assert.equal((html.match(/hreflang="ja"/g) || []).length, 1);
    assert.ok(html.includes(`hreflang="ja" href="${O}/games/arigato"`));
    assert.ok(html.includes(`hreflang="en" href="${O}/en/games/kotodama"`));
  }
  assert.ok(ja.includes(`rel="canonical" href="${O}/games/arigato"`));
  assert.ok(en.includes(`rel="canonical" href="${O}/en/games/kotodama"`));
});

test("置き換えはすべて見つかる", () => {
  allFound(classSubtitlesHtml, SWAPS, EN_SWAPS);
  allFound(paperGameHtml, TONO_EN_SWAPS);
  allFound(arigatoHtml, KOTODAMA_EN_SWAPS);
});

test("ライブ字幕 英語版：画面に日本語が残らない（言語名・見本の字幕・字の判定は除く）", () => {
  const left = leftoverJapanese(buildPage("en"), [
    /og:site_name/, /この翻訳はまだ準備できていません/, /lang="ja">日本語</, /class="steps"/, /class="sample"/, /JA \/ EN \/ 中/, /id="c-zh"/, /tag:'中'/,
    /^# (高段|zh:)/, /ぁ-|ァ-|\\p\{Script|々〆|ー\]|\/\^ー\/|・･/, /調べる用語はありません|AIで調べています|AIのチェックが途中|語をAIで調べ/, /'使う\\t日本語/, /c\[1\]==='日本語'/
  ]);
  assert.deepEqual(left, []);
});

test("ライブ字幕：日英とも、サイトのAIを呼ばず、別々に保存する", async () => {
  const ja = buildPage("ja"), en = buildPage("en");
  for (const h of [ja, en]) {
    assert.match(h, /async function serverTranslate\(text,a,b\)\{throw new Error/);
    assert.match(h, /async function checkHomophones\(context,all\)\{return;/);
    assert.ok(!h.includes("'classSubs.'"));
  }
  assert.ok(ja.includes("'liveSubs.'") && en.includes("'liveSubsEn.'"));
  assert.match(en, /<html lang="en">/);
  assert.match(en, /rel="canonical" href="https:\/\/kyokudominamifuji\.com\/en\/live-subtitles"/);
  const r = publicSubtitlesResponse("en");
  assert.equal(r.headers.get("content-language"), "en");
  assert.match(r.headers.get("permissions-policy"), /microphone=\(self\)/);
});

test("殿のお気持ち 英語版：お題はすべて英語、歴史と講談は40問、画面に日本語が残らない", async () => {
  const ja = qs(paperGameHtml), html = buildTonoPaperEn(), en = qs(html);
  assert.equal(en.length, ja.length);
  for (const q of ja) assert.ok(QUESTIONS_EN[q.id] && QUESTIONS_EN[q.id].includes("{lord}"), "英語がないお題: " + q.id);
  assert.equal(en.filter((q) => q.category === "歴史と講談").length, 40);
  for (const q of en) assert.ok(!JP.test(q.text), q.text);
  assert.ok(!/大喜利|oogiri|ōgiri/i.test(html));
  const left = leftoverJapanese(html.replace(/export const QUESTIONS = .*$/m, ""), [
    /HISTORY = '歴史と講談'/, /KANJI='一二三四五六七八'/, /<span>殿の<\/span><span>お気持ち<\/span>/, /lang="ja">日本語</, /aria-hidden="true">一</
  ]);
  assert.deepEqual(left, []);
  assert.equal((await tonoPaperEnResponse().text()).length, html.length);
});

test("言霊時雨 英語版：名前を何度も呼び、日本語が残らない（筆文字の言葉と題字は除く）", () => {
  const html = buildKotodamaEn();
  assert.match(html, /const CALL = \[.*\{d\}/);
  assert.match(html, /const san = n => n;/);
  assert.match(html, /u\.lang = 'en-US'/);
  const left = leftoverJapanese(html, [/<ruby>言霊/, /lang="ja">日本語</, /^const WORDS = /]);
  assert.deepEqual(left, []);
  assert.equal(kotodamaEnResponse().headers.get("content-language"), "en");
});

test("アプリ一覧：英語ページからは英語版を開く", () => {
  for (const a of APPS) assert.match(a.href_en, /^\/en\//);
});
