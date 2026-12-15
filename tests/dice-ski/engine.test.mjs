// node --test tests/dice-ski/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { canonicalKana, moraErrorRate, toMoras, toRomaji, toSegments } from "../../assets/dice-ski/japanese.js";
import { Lexicon } from "../../assets/dice-ski/lexicon.js";
import { Matcher } from "../../assets/dice-ski/matcher.js";
import { formatGuide, guideLevel, parseGuide, spokenGuide } from "../../assets/dice-ski/guide.js";
import { DEFAULT_WEIGHTS, SCORE_ITEMS, bestOf, fromCsv, fromJson, makeEntry, parseCsv, readability, score, toCsv, toJson } from "../../assets/dice-ski/entries.js";
import { summarise } from "../../assets/dice-ski/fieldtest.js";

const read = (f) => JSON.parse(fs.readFileSync(new URL("../../assets/dice-ski/" + f, import.meta.url), "utf8"));
const lexicon = new Lexicon(read("lexicon.json"));
const matcher = new Matcher(lexicon);
const sounds = (k) => toSegments(k).segments.map((s) => s.t).join(" ");

test("かなを音の列に変える（長音・促音・撥音・拗音・無声化）", () => {
  assert.equal(sounds("がっこう"), "g a Q k o :");
  assert.equal(sounds("じんじゃ"), "j i N j a");
  assert.equal(sounds("きょう"), "k y o :");
  assert.equal(sounds("キミ"), "k i m i");
  assert.equal(sounds("すきです"), "s u_ k i d e s u_");
  assert.equal(sounds("つき"), "t s u_ k i");
  assert.equal(toMoras("とうきょう").length, 4);
  assert.equal(toRomaji("がっこう"), "gakkō");
  assert.equal(toRomaji("まっちゃ"), "matcha");
  assert.equal(toRomaji("しんよう"), "shin'yō");
});
test("聞き取りの誤り率", () => {
  assert.equal(moraErrorRate("おはよう", "おはよー"), 0);
  assert.equal(moraErrorRate("せんせい", "せんせえ"), 0);
  assert.equal(moraErrorRate("きみ", "きに"), 0.5);
  assert.equal(moraErrorRate("きみ", ""), null);
  assert.deepEqual(canonicalKana("づつ"), ["ず", "つ"]);
});
test("仕様書の例に近い答えを、固定せずに自力で見つける", () => {
  const top = (k) => matcher.search(k, { count: 5 }).map((c) => formatGuide(c.parts).toLowerCase());
  assert.ok(top("きみ").includes("key me"));
  assert.ok(top("すし").includes("sue she"));
  assert.ok(top("あい").includes("eye"));
  assert.ok(top("はい").includes("high"));
  // ブランド名 Dice Ski と同じ音の並びが「だいすき」の候補に出る
  assert.ok(top("だいすき").includes("dice key"));
  assert.ok(matcher.measure("Dice Ski", "だいすき").similarity > 0.8);
});
test("候補は重複せず、音の範囲が日本語全体をおおう", () => {
  for (const p of read("phrases.json")) {
    const found = matcher.search(p.reading, { count: 50 });
    // 「愛」のような短い語は、近い候補そのものが少ない
    assert.ok(found.length >= 10 && found.length <= 50, p.japanese + " " + found.length);
    assert.equal(new Set(found.map((c) => formatGuide(c.parts))).size, found.length);
    for (const c of found) {
      assert.equal(c.spans.length, c.parts.length);
      assert.ok(c.similarity >= 0 && c.similarity <= 1);
      assert.ok(c.parts.every((x) => lexicon.find(x.text)), "実在する単語だけ");
    }
  }
});
test("measure は探索と同じ距離を返し、測れないものは null", () => {
  for (const k of ["きみ", "おねがいします", "さよーなら"]) for (const c of matcher.search(k, { count: 5 })) {
    const m = matcher.measure(c.parts, k);
    assert.ok(m.similarity >= c.similarity - 1e-9);
    assert.equal(m.spans.length, c.parts.length);
  }
  assert.equal(matcher.measure("zzgrph me", "きみ"), null);
  assert.equal(matcher.measure("{ryo} cone", "りょこん"), null);
  assert.ok(matcher.measure("Key Me", "きみ").similarity > matcher.measure("Banana Desk", "きみ").similarity);
});
test("表記の4段階を区別する", () => {
  const level = (g) => guideLevel(parseGuide(g, lexicon));
  assert.equal(level("Key Me"), 1);
  assert.equal(level("Kim Key"), 2);
  assert.equal(level("ca(t) me"), 3);
  assert.equal(level("{ryo} cone"), 4);
  assert.equal(level("zzgrph"), null);
  assert.equal(formatGuide(parseGuide("ca(t) {ryo} me", lexicon)), "ca(t) {ryo} me");
  assert.equal(spokenGuide(parseGuide("ca(t) {ryo} me", lexicon)), "ca ryo me");
  assert.ok(matcher.search("りょこう", { count: 30, maxLevel: 4 }).some((c) => c.parts.some((p) => p.type === "aid")));
  assert.ok(matcher.search("りょこう", { count: 30, maxLevel: 2 }).every((c) => c.parts.every((p) => p.type === "word" || p.type === "name")));
});
test("配点は合計100点で、測っていない項目を点数にしない", () => {
  assert.deepEqual(DEFAULT_WEIGHTS, { phoneme: 30, accent: 20, rhythm: 15, intonation: 10, recognition: 15, readability: 10 });
  assert.equal(Object.values(DEFAULT_WEIGHTS).reduce((a, b) => a + b), 100);
  const s = score({ phoneme: 0.9, accent: null, readability: 1 });
  assert.equal(s.total, null);
  assert.equal(s.measured, 40);
  assert.equal(Math.round(s.points), 37);
  assert.equal(Math.round(score(Object.fromEntries(SCORE_ITEMS.map((k) => [k, 1]))).total), 100);
  const e = makeEntry({ japanese: "君", reading: "きみ", soundGuide: "Key Me" }, lexicon);
  assert.ok(SCORE_ITEMS.every((k) => e.scoreItems[k] === null));
  assert.equal(e.humanVerified, false);
  assert.equal(e.status, "candidate");
  assert.equal(e.evalMode, "standard");
});
test("自然に読めない候補ほど、読みやすさが低い", () => {
  const r = (g) => readability(parseGuide(g, lexicon), lexicon);
  assert.equal(r("key me"), 1);
  assert.ok(r("key me") > r("quay me") && r("quay me") > r("{kee} {mee}"));
  assert.ok(r("read me") < r("key me"), "読み方が割れる語");
  assert.ok(r("ca(t)") < r("cat"), "一部を読まない語");
  assert.equal(r("zzgrph"), null);
});
test("余分な h や w で別の言葉に化ける候補を低くする", () => {
  const near = (g) => matcher.measure(g, "あい").similarity;
  assert.ok(near("eye") - near("why") > 0.3);
  assert.ok(near("eye") - near("high") > 0.3);
});
test("人による検証の集計", () => {
  const s = summarise([{ condition: "guide", mer: 0 }, { condition: "guide", mer: 0.5 }, { condition: "romaji", mer: 1 }]);
  assert.deepEqual(s.guide, { n: 2, exact: 1, accuracy: 0.75 });
  assert.equal(s.romaji.accuracy, 0);
});
test("CSV：式の注入を防ぎ、読み戻せる", () => {
  const e = makeEntry({ japanese: "=HYPERLINK(\"http://x\")", reading: "きみ", soundGuide: "Key Me", englishMeaning: "a \"b\",\nc", chineseMeaning: "+1" }, lexicon);
  const csv = toCsv([e]);
  for (const c of parseCsv(csv).flat()) assert.ok(!/^[=+\-@\t\r]/.test(c), c);
  const [back] = fromCsv(csv, lexicon);
  assert.equal(back.japanese, e.japanese);
  assert.equal(back.chineseMeaning, "+1");
  assert.equal(back.soundGuide, "Key Me");
  assert.equal(back.id, e.id);
  assert.throws(() => fromCsv("a,b\n1,2", lexicon));
});
test("JSON：読み戻せて、おかしな値は取り込まない", () => {
  const e = makeEntry({ japanese: "君", reading: "きみ", soundGuide: "Key Me", ratings: [{ value: 4, at: "x" }], scoreItems: { phoneme: 0.96 } }, lexicon);
  const [back] = fromJson(toJson([e]), lexicon);
  assert.equal(back.scoreItems.phoneme, 0.96);
  assert.equal(back.ratings[0].value, 4);
  const [bad] = fromJson(JSON.stringify([{ id: "<img>", japanese: "君", reading: "きみ", soundGuide: "<b>Key</b> Me", scoreItems: { phoneme: 99 }, ratings: [{ value: 9 }], humanVerified: "yes", status: "x" }]), lexicon);
  assert.notEqual(bad.id, "<img>");
  assert.equal(bad.scoreItems.phoneme, null);
  assert.equal(bad.ratings.length, 0);
  assert.equal(bad.humanVerified, false);
  assert.equal(bad.status, "candidate");
});
test("学習画面に出す候補の優先順", () => {
  const mk = (o) => makeEntry({ japanese: "君", reading: "きみ", soundGuide: "Key Me", ...o }, lexicon);
  const a = mk({ id: "a", scoreItems: { phoneme: 0.99 } }), b = mk({ id: "b", status: "adopted" }), c = mk({ id: "c", humanVerified: true }), d = mk({ id: "d", status: "rejected", humanVerified: true });
  assert.equal(bestOf([a, b]).id, "b");
  assert.equal(bestOf([a, b, c, d]).id, "c");
  assert.equal(bestOf([d]), null);
});
test("不快な語を候補に出さない", () => {
  for (const w of ["shit", "fuck", "cock", "kill", "nazi", "ass"]) assert.equal(lexicon.find(w), null, w);
  for (const k of ["ふぁっく", "しっと", "きる"]) for (const c of matcher.search(k, { count: 50 })) assert.ok(!lexicon.hasTaboo(c.parts.map((p) => lexicon.find(p.text).code)), formatGuide(c.parts));
});
