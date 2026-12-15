// 英単語辞書の読み込みと検索。中身は tools/dice-ski/build-lexicon.mjs で作った lexicon.json。
export class Lexicon {
  constructor(data) {
    this.version = data.version;
    this.taboo = data.taboo;
    this.phoneOf = Object.fromEntries(Object.entries(data.codes).map(([p, c]) => [c, p]));
    this.entries = [];
    this.byWord = new Map();
    for (const [tier, text] of Object.entries(data.tiers)) {
      for (const line of text.split("\n")) {
        const [head, code] = line.split(" ");
        const ambiguous = head.endsWith("?");
        const word = ambiguous ? head.slice(0, -1) : head;
        const entry = { word, code, tier, ambiguous };
        this.entries.push(entry);
        this.byWord.set(word.toLowerCase(), entry);
      }
    }
  }
  find(word) {
    return this.byWord.get(String(word).toLowerCase().replace(/[^a-z]/g, "")) || null;
  }
  /** "K IY1" のような ARPAbet の配列 */
  phones(code) {
    return [...code].map((c) => this.phoneOf[c]);
  }
  hasTaboo(codes) {
    const joined = codes.join("");
    return this.taboo.some((t) => joined.includes(t));
  }
}
export async function loadLexicon(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("lexicon " + r.status);
  return new Lexicon(await r.json());
}
