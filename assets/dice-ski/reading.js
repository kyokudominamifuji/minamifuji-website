// 漢字かな交じりの文 → 発音のかな。形態素解析（kuromoji.js＋IPA辞書、約17MB）は必要になったときだけ読み込む。
import { isKana, kanaOnly, toHiragana } from "./japanese.js";
const BASE = "https://cdn.jsdelivr.net/npm/@sglkc/kuromoji@1.1.0/";
const INTEGRITY = "sha384-5O2PmkcUpqOPmgOsOEOzZu8dgWZbcWFsL+QKfs+kRLQMYDUQy6ZfU7aogirrgQzA";
// 辞書にない読み。人名・演目などはここに足す
const NAMES = { 旭堂南不二: "きょくどーみなみふじ", 南不二: "みなみふじ", 伊賀越え: "いがごえ", 伊賀越: "いがごえ" };
let loading;
function tokenizer() {
  return (loading ||= new Promise((ok, ng) => {
    const s = document.createElement("script");
    Object.assign(s, { src: BASE + "build/kuromoji.js", integrity: INTEGRITY, crossOrigin: "anonymous" });
    s.onerror = () => ng(new Error("kuromoji"));
    s.onload = () => window.kuromoji.builder({ dicPath: BASE + "dict/" }).build((e, t) => (e ? ng(e) : ok(t)));
    document.head.append(s);
  }).catch((e) => { loading = null; throw e; }));
}
/** @returns {kana, sure} sure=false は、辞書にない語があり読みを確かめてほしいとき */
export async function readAloud(text) {
  const s = String(text || "").normalize("NFKC").trim();
  if (isKana(s)) return { kana: kanaOnly(s), sure: true };
  const t = await tokenizer();
  let sure = true, out = "";
  const names = new RegExp("(" + Object.keys(NAMES).join("|") + ")");
  for (const piece of s.split(names)) {
    if (NAMES[piece]) { out += NAMES[piece]; continue; }
    for (const w of piece ? t.tokenize(piece) : []) {
      const p = w.pronunciation || w.reading;
      if (p && p !== "*") out += toHiragana(p);
      else if (isKana(w.surface_form)) out += toHiragana(w.surface_form);
      else if (/[\p{L}\p{N}]/u.test(w.surface_form)) sure = false;
    }
  }
  return { kana: kanaOnly(out), sure };
}
