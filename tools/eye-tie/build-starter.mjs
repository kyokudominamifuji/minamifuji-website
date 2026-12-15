// 最初から入っている20フレーズの教材（assets/eye-tie/starter.json）を、音声テストの結果から作る。
// node tools/eye-tie/build-starter.mjs
// 空耳表記は手で決めず、候補生成と音声テストで選ばれたものを使う。
import fs from "node:fs";
import { Lexicon } from "../../assets/eye-tie/lexicon.js";
import { Matcher } from "../../assets/eye-tie/matcher.js";
import { parseGuide } from "../../assets/eye-tie/guide.js";
import { familiarity, makeEntry } from "../../assets/eye-tie/entries.js";

const asset = (f) => new URL("../../assets/eye-tie/" + f, import.meta.url);
const read = (u) => JSON.parse(fs.readFileSync(u, "utf8"));
const check = read(new URL("results/audio-check.json", import.meta.url));
const lexicon = new Lexicon(read(asset("lexicon.json")));
const matcher = new Matcher(lexicon, check.accent);
const round = (x) => Math.round(x * 1000) / 1000;
const models = check.voices.model + " → " + check.recognizers[0];

const tested = {}, entries = [];
for (const p of read(asset("phrases.json"))) {
  const r = check.phrases.find((x) => x.id === p.id);
  tested[p.id] = r.top.map((c) => {
    const parts = parseGuide(c.guide, lexicon), m = matcher.measure(parts, p.reading);
    return {
      parts, spans: m.spans, similarity: round(m.similarity), familiarity: round(familiarity(parts, lexicon)),
      // 選定に使っていない話者での結果だけを載せる
      audioCheck: { mer: round(c.holdout.mer), exact: c.holdout.exact, voices: c.holdout.voices, heard: c.holdout.detail.map((d) => d.heard), models, date: check.date },
    };
  });
  const c = tested[p.id][0];
  entries.push(makeEntry({
    ...p, parts: c.parts, spans: c.spans, audioCheck: c.audioCheck, method: "dictionary", iterations: 1, source: "Eye-Tie", rights: "Eye-Tie", status: "candidate",
    scoreItems: { phoneme: c.similarity, familiarity: c.familiarity, recognition: round(Math.max(0, 1 - c.audioCheck.mer)) },
  }, lexicon));
}
const s = check.summary;
const out = { version: check.date + "-" + check.lexicon, date: check.date, check: { voices: check.voices.holdout.length, phrases: check.phrases.length, ...s.holdout, second: s.second }, entries, tested };
fs.writeFileSync(asset("starter.json"), JSON.stringify(out) + "\n");
console.log(entries.map((e) => `${e.japanese}  ${e.soundGuide}  ${e.audioCheck.exact}/${e.audioCheck.voices}`).join("\n"));
