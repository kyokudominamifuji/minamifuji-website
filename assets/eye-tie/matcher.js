// 空耳英単語の候補さがし（方式B：音素辞書による探索）。
// 英単語の発音（ARPAbet）を「日本語の耳にどう聞こえるか」の重みつき変換で日本語の音の列に当てはめ、
// 単語の区切り方を自由に変えながら、距離の小さい並びをビームサーチで探す。
//
// ここで出る距離は辞書からの推定であり、音声を測った結果ではない。
import { toSegments } from "./japanese.js";
import { parseGuide } from "./guide.js";

// 英語の1音素 → [日本語の音の並び, 距離]。0＝ほぼ同じ、1＝別の音。
const SOUNDS = {
  IY1: ["i .08", "i : .03", "i_ .25"], IY0: ["i .04", "i : .15", "i_ .2"],
  IH1: ["i .15", "e .35", "i_ .15", "u_ .4"], IH0: ["i .15", "e .35", "i_ .1", "u_ .25", "u .45"],
  EY1: ["e .2", "e : .04", "e i .04"], EY0: ["e .12", "e : .08", "e i .06"],
  EH1: ["e .06", "e : .35", "a .6"], EH0: ["e .1", "e : .4", "a .6"],
  AE1: ["a .28", "a : .4", "e .5"], AE0: ["a .25", "e .5"],
  AA1: ["a .1", "a : .08", "o .35", "o : .45"], AA0: ["a .08", "a : .15", "o .35"],
  AO1: ["o .15", "o : .05", "a .45"], AO0: ["o .12", "o : .1", "a .45"],
  OW1: ["o .15", "o : .04", "o u .04"], OW0: ["o .08", "o : .08", "o u .08"],
  UH1: ["u .15", "u_ .25", "o .45"], UH0: ["u .15", "u_ .2", "o .45"],
  UW1: ["u .1", "u : .04", "u_ .3"], UW0: ["u .06", "u : .12", "u_ .25"],
  AH1: ["a .1", "a : .4", "o .45"], AH0: ["a .28", "o .45", "u .45", "e .45", "i .5", "u_ .2", "i_ .25"],
  ER1: ["a : .2", "a .4"], ER0: ["a : .15", "a .28"],
  AY1: ["a i .03"], AY0: ["a i .05"], AW1: ["a u .05", "a o .12"], AW0: ["a u .06", "a o .12"], OY1: ["o i .05"], OY0: ["o i .06"],
  K: ["k 0", "g .4"], G: ["g 0", "k .4"], S: ["s 0", "sh .35", "z .5"], SH: ["sh 0", "s .4", "ch .4"],
  T: ["t 0", "ch .5", "d .45"], D: ["d 0", "t .4", "r .4"], CH: ["ch 0", "sh .4", "t .5"], JH: ["j 0", "ch .4", "z .4"],
  Z: ["z 0", "s .4", "j .4"], ZH: ["j .1", "sh .4"], N: ["n 0", "N .08", "m .4"], M: ["m 0", "N .2", "n .4"],
  NG: ["N .06", "N g .05", "g .35", "n .45"], B: ["b 0", "p .4"], P: ["p 0", "b .4"], V: ["b .2", "f .5"], F: ["f .05", "h .25"],
  HH: ["h 0", "f .15"], W: ["w 0", "u .35"], Y: ["y 0", "i .35"], R: ["r .28", "w .55"], L: ["r .2"],
  TH: ["s .3", "t .4", "sh .45"], DH: ["z .3", "d .25"],
  // 下の3つは CMU辞書の表記を実際の発音に近づけるための追加記号
  FLAP: ["r .08", "d .2", "t .3"], // water の t：日本語の「ら行」にいちばん近い
  RC: [": .18", "a .25", "r .4"], // car の r（後ろに母音がない）
  LC: ["u .3", "r .45", "o .4", "r u .35"], // all の l（後ろに母音がない）
};
// 余分に発音されてしまう音（英語側にだけある）の距離
// h や w が付くと別の言葉（愛→はい、ワイ）に聞こえるので重くする
const EXTRA = { HH: 0.8, Y: 0.5, W: 0.75, AH0: 0.5, RC: 0.25, LC: 0.35, FLAP: 0.8 };
const EXTRA_FINAL = { T: 0.5, D: 0.55, K: 0.65, P: 0.65, G: 0.7, B: 0.7 }; // 語末の破裂音は弱い
// 足りない音（日本語側にだけある）の距離
const MISSING = { ":": 0.15, u_: 0.08, i_: 0.15, Q: 0.3, u: 0.5, i: 0.6, o: 0.65, a: 0.8, e: 0.75, h: 0.5, y: 0.5, w: 0.5, N: 0.9 };
const missing = (seg, i) => (seg[i].t === "t" && seg[i + 1]?.t === "s" ? 0.25 : (MISSING[seg[i].t] ?? 1)); // つ → Sue
const TIER_COST = { 10: 0, 20: 0.05, 35: 0.18, name: 0.06 };
const WORD_COST = 0.05, AMBIGUOUS_COST = 0.2, LINK_COST = 0.08, PARTIAL_COST = 0.3, AID_COST = 0.45;

// 英米豪の違い（CMU辞書はアメリカ英語だけなので、主な違いを規則で近似したもの）
const ACCENT = {
  "en-US": {},
  "en-GB": { FLAP: ["t 0", "d .45"], RC: [": .02", "a .15"], LOT: ["o .08", "a .45"], AE1: ["a .15", "e .6"], R: ["r .25", "w .55"] },
  "en-AU": { RC: [": .02", "a .15"], LOT: ["o .08", "a .45"], EY1: ["e : .2", "e i .15", "a i .3", "e .4"], AY1: ["a i .1", "o i .25"] },
};
export const ACCENTS = Object.keys(ACCENT);

const parse = (list) => list.map((s) => { const p = s.split(" "); return { out: p.slice(0, -1), cost: Number(p.at(-1)) }; });
const isV = (p) => /\d$/.test(p || "");

/** 辞書の音素を、実際の発音に近い並びにする */
export function surfacePhones(phones, word = "") {
  return phones.map((p, i) => {
    const before = phones[i - 1], next = phones[i + 1];
    if ((p === "T" || p === "D") && isV(before) && /0$/.test(next || "")) return "FLAP";
    if (p === "R" && isV(before) && !isV(next)) return "RC";
    if (p === "L" && isV(before) && !isV(next)) return "LC";
    if (p === "AA1" && /o/i.test(word) && !/a/i.test(word)) return "LOT";
    return p;
  });
}

// 発音補助表記（Level 4）。英語話者が読めるつづり
const AID_V = { a: "ah", i: "ee", u: "oo", e: "eh", o: "oh" };
function aidFor(mora) {
  const p = mora.phones;
  if (p[0] === "N") return "n";
  if (p[0] === "Q" || p[0] === ":") return null;
  return p.slice(0, -1).join("") + AID_V[p.at(-1)];
}

export class Matcher {
  constructor(lexicon, accent = "en-US") {
    this.lexicon = lexicon;
    this.accent = ACCENT[accent] ? accent : "en-US";
    const table = { ...SOUNDS, LOT: SOUNDS.AA1, ...ACCENT[this.accent] };
    this.sounds = Object.fromEntries(Object.entries(table).map(([p, l]) => [p, parse(l)]));
    this.root = { next: new Map(), words: [] };
    for (const e of lexicon.entries) {
      const phones = surfacePhones(lexicon.phones(e.code), e.word);
      this.insert(phones, { entry: e, part: { type: e.tier === "name" ? "name" : "word", text: e.word }, cost: TIER_COST[e.tier] + (e.ambiguous ? AMBIGUOUS_COST : 0) });
      // Level 3：よく使う1音節の語だけ、最後の子音を読まない形も候補にする
      const m = (e.tier === "10" || e.tier === "20") && !e.ambiguous && e.word.match(/^(.*[aeiouy])([bcdfgklmnpstvxz]{1,2})$/);
      if (m && phones.filter(isV).length === 1 && phones.length > 2 && !isV(phones.at(-1)) && !["RC", "LC"].includes(phones.at(-1))) {
        const cut = phones.slice(0, phones.findLastIndex(isV) + 1);
        this.insert(cut, { entry: e, part: { type: "partial", text: m[1], silent: m[2] }, cost: TIER_COST[e.tier] + PARTIAL_COST });
      }
    }
  }
  insert(phones, item) {
    let n = this.root;
    for (const p of phones) {
      let c = n.next.get(p);
      if (!c) n.next.set(p, (c = { next: new Map(), words: [] }));
      n = c;
    }
    n.words.push({ ...item, phones });
  }
  /** 音素を1つ進めたときの距離の表。row[j]＝日本語の音を start から j 個つかったときの最小距離 */
  step(row, phone, seg, start, isFinal) {
    const n = row.length, out = new Float64Array(n).fill(Infinity);
    const extra = (isFinal && EXTRA_FINAL[phone]) || EXTRA[phone] || (isV(phone) ? 1 : 0.9);
    for (let j = 0; j < n; j++) {
      if (row[j] === Infinity) continue;
      out[j] = Math.min(out[j], row[j] + extra);
      for (const { out: want, cost } of this.sounds[phone]) {
        if (j + want.length >= n + 0) continue;
        let ok = true;
        for (let x = 0; x < want.length && ok; x++) ok = seg[start + j + x].t === want[x];
        if (ok) out[j + want.length] = Math.min(out[j + want.length], row[j] + cost);
      }
      // 促音：語末の破裂音は「っ」そのものに聞こえる（hot cake → ホッ・ケーキ）
      if (isFinal && "KTPS".includes(phone) && phone.length === 1 && j + 1 < n && seg[start + j].t === "Q") out[j + 1] = Math.min(out[j + 1], row[j] + 0.08);
    }
    for (let j = 0; j + 1 < n; j++) if (out[j] < Infinity) out[j + 1] = Math.min(out[j + 1], out[j] + missing(seg, start + j));
    return out;
  }
  firstRow(seg, start) {
    const row = new Float64Array(seg.length - start + 1).fill(Infinity);
    row[0] = 0;
    for (let j = 0; j + 1 < row.length; j++) row[j + 1] = row[j] + missing(seg, start + j);
    return row;
  }
  /** start の位置から始まる単語の候補。arcs[終わりの位置] = [{item, cost}] */
  arcsFrom(seg, start, maxLevel, perSpan) {
    const arcs = new Map();
    const walk = (node, row) => {
      for (const [phone, child] of node.next) {
        const mid = this.step(row, phone, seg, start, false);
        let best = Infinity;
        for (const v of mid) if (v < best) best = v;
        if (best > 1.5) continue;
        if (child.words.length) {
          const end = this.step(row, phone, seg, start, true);
          for (let j = 1; j < end.length; j++) {
            if (end[j] > 0.28 * j + 0.35) continue;
            let list = arcs.get(start + j);
            if (!list) arcs.set(start + j, (list = []));
            for (const item of child.words) {
              if (item.part.type === "name" && maxLevel < 2) continue;
              if (item.part.type === "partial" && maxLevel < 3) continue;
              list.push({ item, sound: end[j], cost: end[j] + item.cost + WORD_COST });
            }
          }
        }
        walk(child, mid);
      }
    };
    walk(this.root, this.firstRow(seg, start));
    for (const [end, list] of arcs) {
      list.sort((a, b) => a.cost - b.cost || a.item.part.text.length - b.item.part.text.length);
      const perSound = new Map(), kept = [];
      for (const a of list) {
        // 同じ発音のつづり違い（eye / aye / I）は2つまで
        const key = a.item.phones.join(" "), n = perSound.get(key) || 0;
        if (n >= 2) continue;
        perSound.set(key, n + 1);
        kept.push(a);
        if (kept.length >= perSpan) break;
      }
      arcs.set(end, kept);
    }
    return arcs;
  }
  /**
   * 候補を作る。
   * @returns [{parts, cost, similarity, wordCost, spans}] 距離の小さい順
   */
  search(kana, { count = 10, maxLevel = 2, beam = 250, perSpan = 40 } = {}) {
    const { moras, segments: seg } = toSegments(kana);
    if (!seg.length) return [];
    const best = Array.from({ length: seg.length + 1 }, () => []);
    best[0].push({ cost: 0, sound: 0, path: null, last: null });
    const trim = (list) => list.sort((a, b) => a.cost - b.cost).slice(0, beam);
    for (let i = 0; i < seg.length; i++) {
      if (!best[i].length) continue;
      best[i] = trim(best[i]);
      const arcs = this.arcsFrom(seg, i, maxLevel, perSpan);
      if (maxLevel >= 4 && (i === 0 || seg[i].m !== seg[i - 1].m)) {
        const text = aidFor(moras[seg[i].m]);
        let j = i;
        while (j < seg.length && seg[j].m === seg[i].m) j++;
        if (text) {
          if (!arcs.has(j)) arcs.set(j, []);
          arcs.get(j).push({ item: { part: { type: "aid", text }, phones: [], entry: { code: "" } }, sound: 0, cost: AID_COST });
        }
      }
      for (const [end, list] of arcs) {
        for (const h of best[i]) {
          for (const a of list) {
            // 子音で終わる語のあとに母音で始まる語が来ると、つなげて読むか切って読むかが人によって変わる
            const link = h.last && a.item.phones.length && isV(a.item.phones[0]) && h.last.item.phones.length && !isV(h.last.item.phones.at(-1)) ? LINK_COST : 0;
            best[end].push({ cost: h.cost + a.cost + link, sound: h.sound + a.sound, path: h, last: a, start: i, end });
          }
        }
        if (best[end].length > beam * 12) best[end] = trim(best[end]);
      }
    }
    const seen = new Set(), used = new Map(), results = [], later = [];
    for (const h of best[seg.length].sort((a, b) => a.cost - b.cost)) {
      const chain = [];
      for (let x = h; x.last; x = x.path) chain.unshift(x);
      if (this.lexicon.hasTaboo(chain.map((x) => x.last.item.entry.code))) continue;
      // 同じ語の連続や、まったく同じ発音の並びばかりにならないようにする
      const sound = chain.map((x) => x.last.item.phones.join(" ")).join("|");
      if (seen.has(sound)) continue;
      seen.add(sound);
      const r = {
        parts: chain.map((x) => ({ ...x.last.item.part })),
        spans: chain.map((x) => [seg[x.start].m, seg[x.end - 1].m + 1]),
        cost: h.cost,
        similarity: similarity(h.sound, seg.length),
      };
      const first = chain[0].last.item.part.text;
      if ((used.get(first) || 0) >= Math.max(3, Math.ceil(count / 4))) { later.push(r); continue; }
      used.set(first, (used.get(first) || 0) + 1);
      results.push(r);
      if (results.length >= count) break;
    }
    return [...results, ...later].slice(0, count).sort((a, b) => a.cost - b.cost);
  }
  /** 人やAIが考えた候補の距離を測る。辞書にない語や補助表記を含むときは null（測れない） */
  measure(text, kana) {
    const parts = Array.isArray(text) ? text : parseGuide(text, this.lexicon);
    const { moras, segments: seg } = toSegments(kana);
    if (!seg.length || !parts.length) return null;
    const start0 = new Float64Array(seg.length + 1).fill(Infinity);
    start0[0] = 0;
    const fill = (row) => { for (let j = 0; j + 1 < row.length; j++) row[j + 1] = Math.min(row[j + 1], row[j] + missing(seg, j)); return row; };
    const run = (phones, row) => phones.reduce((r, p, i) => this.step(r, p, seg, 0, i === phones.length - 1), row);
    const rows = [fill(start0)], words = [];
    for (const part of parts) {
      const entry = part.type === "aid" ? null : this.lexicon.find(part.text + (part.silent || ""));
      if (!entry) return null;
      let phones = surfacePhones(this.lexicon.phones(entry.code), entry.word);
      if (part.silent) phones = phones.slice(0, phones.findLastIndex(isV) + 1);
      words.push(phones);
      rows.push(run(phones, rows.at(-1)));
    }
    const cost = rows.at(-1)[seg.length];
    if (cost === Infinity) return null;
    // うしろから順に、どの語がどのモーラを受け持つかを求める（発音中の表示用）
    const spans = [];
    let end = seg.length;
    for (let w = words.length - 1; w >= 0; w--) {
      let best = 0, bestCost = Infinity;
      for (let i = 0; i <= end; i++) {
        if (rows[w][i] === Infinity) continue;
        const row = new Float64Array(seg.length + 1).fill(Infinity);
        row[i] = rows[w][i];
        const c = run(words[w], row)[end];
        if (c < bestCost - 1e-9) { bestCost = c; best = i; }
      }
      spans.unshift([best < seg.length ? seg[best].m : moras.length, end ? seg[end - 1].m + 1 : 0]);
      end = best;
    }
    return { cost, similarity: similarity(cost, seg.length), parts, spans };
  }
}
/** 1 −（重みつき音素距離 ÷ 日本語の音の数）。0〜1 */
export const similarity = (cost, length) => Math.max(0, 1 - cost / length);
