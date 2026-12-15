// 最初から入っている20フレーズの教材（assets/dice-ski/starter.json）を、反復探索の結果から作る。
// node tools/dice-ski/build-starter.mjs
// 空耳表記は手で決めず、候補生成と音声の測定で選ばれたものを使う。
import fs from "node:fs";
import { Lexicon } from "../../assets/dice-ski/lexicon.js";
import { Matcher } from "../../assets/dice-ski/matcher.js";
import { parseGuide } from "../../assets/dice-ski/guide.js";
import { makeEntry, readability } from "../../assets/dice-ski/entries.js";

const asset = (f) => new URL("../../assets/dice-ski/" + f, import.meta.url);
const read = (u) => JSON.parse(fs.readFileSync(u, "utf8"));
const result = (f) => { const u = new URL("results/" + f, import.meta.url); return fs.existsSync(u) ? read(u) : null; };
const standard = result("standard.json"), kodan = result("kodan.json");
const lexicon = new Lexicon(read(asset("lexicon.json")));
const matcher = new Matcher(lexicon, standard.accent);
const round = (x) => (x == null ? null : Math.round(x * 1000) / 1000);
const AUDIO = ["accent", "rhythm", "intonation", "recognition"];
const audio = (c) => Object.fromEntries(AUDIO.map((k) => [k, round(c.holdout.items[k])]));

const tested = {}, entries = [];
for (const p of read(asset("phrases.json"))) {
  const r = standard.phrases.find((x) => x.id === p.id), kr = kodan?.phrases.find((x) => x.id === p.id);
  tested[p.id] = r.top.map((c, i) => {
    const parts = parseGuide(c.guide, lexicon), m = matcher.measure(parts, p.reading), k = kr?.top.find((x) => x.guide === c.guide), d = c.holdout.detail;
    return {
      parts, spans: m.spans, similarity: round(m.similarity), readability: round(readability(parts, lexicon)),
      // 選定に使っていない話者での結果だけを載せる
      measured: { standard: audio(c), kodan: k ? audio(k) : null },
      audioCheck: { mer: round(1 - c.holdout.items.recognition), exact: c.holdout.exact, voices: c.holdout.voices, heard: d.map((x) => x.heard), models: standard.voices.model + " → " + standard.recognizers[0], date: standard.date },
      ...(i === 0 ? { rounds: r.rounds, tested: r.tested, history: r.history.map(({ round: n, best }) => ({ round: n, best })) } : {}),
    };
  });
  const c = tested[p.id][0];
  entries.push(makeEntry({
    ...p, parts: c.parts, spans: c.spans, audioCheck: c.audioCheck, accentPattern: r.accentPattern, method: "dictionary", iterations: r.rounds, source: "Dice Ski", rights: "Dice Ski", status: "candidate",
    scoreItems: { phoneme: c.similarity, readability: c.readability, ...c.measured.standard },
  }, lexicon));
}
const mean = (f) => { const v = standard.phrases.map(f).filter((x) => x != null); return v.length ? round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
const group = (get) => ({ ...Object.fromEntries([...AUDIO, "phoneme", "readability"].map((k) => [k, mean((p) => get(p)?.holdout.items[k])])), total: mean((p) => get(p)?.holdout.total), second: mean((p) => get(p)?.second && 1 - get(p).second.reduce((a, x) => a + x.mer, 0) / get(p).second.length) });
const check = { voices: standard.voices.holdout.length, phrases: standard.phrases.length, romaji: group((p) => p.romaji), dictionaryFirst: group((p) => p.dictionaryFirst), selected: group((p) => p.top[0]) };
fs.writeFileSync(asset("starter.json"), JSON.stringify({ version: standard.date + "-3-" + standard.lexicon, date: standard.date, check, entries, tested }) + "\n");
console.log(JSON.stringify(check, null, 1));
console.log(entries.map((e) => `${e.japanese}  ${e.accentPattern}  ${e.soundGuide}  ${e.audioCheck.exact}/${e.audioCheck.voices}`).join("\n"));
