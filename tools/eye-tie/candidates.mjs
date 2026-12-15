// 検証用に、各フレーズの空耳候補をJSONで書き出す（verify_audio.py が呼ぶ）。
// node tools/eye-tie/candidates.mjs [候補数=40] [最大レベル=2] [en-US|en-GB|en-AU]
import fs from "node:fs";
import { Lexicon } from "../../assets/eye-tie/lexicon.js";
import { Matcher } from "../../assets/eye-tie/matcher.js";
import { formatGuide, spokenGuide } from "../../assets/eye-tie/guide.js";
import { toRomaji } from "../../assets/eye-tie/japanese.js";

const read = (f) => JSON.parse(fs.readFileSync(new URL("../../assets/eye-tie/" + f, import.meta.url), "utf8"));
const [count = "40", level = "2", accent = "en-US"] = process.argv.slice(2);
const lexicon = new Lexicon(read("lexicon.json"));
const matcher = new Matcher(lexicon, accent);
const plain = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
console.log(JSON.stringify({
  lexicon: lexicon.version, accent, level: Number(level),
  phrases: read("phrases.json").map((p) => ({
    id: p.id, japanese: p.japanese, reading: p.reading, romaji: plain(toRomaji(p.reading)),
    candidates: matcher.search(p.reading, { count: Number(count), maxLevel: Number(level) })
      .map((c) => ({ guide: formatGuide(c.parts), spoken: spokenGuide(c.parts), similarity: Number(c.similarity.toFixed(4)) })),
  })),
}));
