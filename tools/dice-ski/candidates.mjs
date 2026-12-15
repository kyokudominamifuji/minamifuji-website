// 各フレーズの空耳候補の「山」をJSONで書き出す（optimize.py が反復探索の材料にする）。
// node tools/dice-ski/candidates.mjs [候補数=600] [最大レベル=2] [en-US|en-GB|en-AU]
import fs from "node:fs";
import { Lexicon } from "../../assets/dice-ski/lexicon.js";
import { Matcher } from "../../assets/dice-ski/matcher.js";
import { formatGuide, spokenGuide } from "../../assets/dice-ski/guide.js";
import { readability } from "../../assets/dice-ski/entries.js";
import { toRomaji, toMoras } from "../../assets/dice-ski/japanese.js";

const read = (f) => JSON.parse(fs.readFileSync(new URL("../../assets/dice-ski/" + f, import.meta.url), "utf8"));
const [count = "600", level = "2", accent = "en-US"] = process.argv.slice(2);
const lexicon = new Lexicon(read("lexicon.json"));
const matcher = new Matcher(lexicon, accent);
const plain = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
console.log(JSON.stringify({
  lexicon: lexicon.version, accent, level: Number(level),
  phrases: read("phrases.json").map((p) => ({
    id: p.id, japanese: p.japanese, reading: p.reading, accent: p.accent, romaji: plain(p.romaji || toRomaji(p.reading)), moras: toMoras(p.reading).length,
    candidates: matcher.search(p.reading, { count: Number(count), maxLevel: Number(level), beam: 900 })
      .map((c) => ({ guide: formatGuide(c.parts), spoken: spokenGuide(c.parts), words: c.parts.map((x, i) => c.spans[i].join("-") + ":" + x.text), phoneme: Number(c.similarity.toFixed(4)), readability: Number((readability(c.parts, lexicon) ?? 0).toFixed(4)) })),
  })),
}));
