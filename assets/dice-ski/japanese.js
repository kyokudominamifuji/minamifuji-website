// 日本語の読み（かな）を、モーラと音の列に変える。ここにはブラウザ固有の機能を使わない（Nodeのテストでも動く）。
const ROWS = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "k a", き: "k i", く: "k u", け: "k e", こ: "k o", が: "g a", ぎ: "g i", ぐ: "g u", げ: "g e", ご: "g o",
  さ: "s a", し: "sh i", す: "s u", せ: "s e", そ: "s o", ざ: "z a", じ: "j i", ず: "z u", ぜ: "z e", ぞ: "z o",
  た: "t a", ち: "ch i", つ: "t s u", て: "t e", と: "t o", だ: "d a", ぢ: "j i", づ: "z u", で: "d e", ど: "d o",
  な: "n a", に: "n i", ぬ: "n u", ね: "n e", の: "n o",
  は: "h a", ひ: "h i", ふ: "f u", へ: "h e", ほ: "h o", ば: "b a", び: "b i", ぶ: "b u", べ: "b e", ぼ: "b o",
  ぱ: "p a", ぴ: "p i", ぷ: "p u", ぺ: "p e", ぽ: "p o",
  ま: "m a", み: "m i", む: "m u", め: "m e", も: "m o", や: "y a", ゆ: "y u", よ: "y o",
  ら: "r a", り: "r i", る: "r u", れ: "r e", ろ: "r o", わ: "w a", ゐ: "i", ゑ: "e", を: "o", ゔ: "b u",
  ん: "N", っ: "Q", ー: ":",
};
const SMALL_Y = { ゃ: "a", ゅ: "u", ょ: "o" };
const SMALL_V = { ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o", ゎ: "a" };
const VOWELS = new Set(["a", "i", "u", "e", "o"]);
const VOICELESS = new Set(["k", "s", "sh", "t", "ch", "h", "f", "p"]);
const FRICATIVE = new Set(["s", "sh", "h", "f"]);

export const toHiragana = (s) => String(s || "").normalize("NFKC").replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
/** かな以外（句読点・空白など）を取り除く */
export const kanaOnly = (s) => toHiragana(s).replace(/[^ぁ-ゖー]/g, "");
export const isKana = (s) => /^[ぁ-ゖァ-ヶー\s、。！？!?・,.「」『』]+$/.test(String(s || "").normalize("NFKC")) && kanaOnly(s).length > 0;

/** かな → モーラの配列。[{kana, phones:["k","i"]}] */
export function toMoras(kana) {
  const chars = [...kanaOnly(kana)];
  const moras = [];
  for (const c of chars) {
    const prev = moras[moras.length - 1];
    if (SMALL_Y[c] && prev && prev.phones.length > 1 && prev.phones.at(-1) === "i") {
      const head = prev.phones.slice(0, -1);
      // しゃ・ちゃ・じゃ は子音だけで「y」を含むので、y を足さない
      prev.phones = ["sh", "ch", "j"].includes(head.at(-1)) ? [...head, SMALL_Y[c]] : [...head, "y", SMALL_Y[c]];
      prev.kana += c;
    } else if (SMALL_V[c] && prev && VOWELS.has(prev.phones.at(-1))) {
      // ふぁ・てぃ・うぃ などの外来音
      const head = prev.phones.slice(0, -1);
      prev.phones = [...(head.length ? head : prev.phones[0] === "u" ? ["w"] : []), SMALL_V[c]];
      prev.kana += c;
    } else {
      const p = ROWS[c] || ROWS[String.fromCharCode(c.charCodeAt(0) + 1)];
      if (p) moras.push({ kana: c, phones: p.split(" ") });
    }
  }
  // 長音：「おう」「こう」「ああ」「おお」「うう」「ええ」「いい」はのばす音にする。「えい」は えー／えい の両方がありうるので残す
  for (let i = 1; i < moras.length; i++) {
    const before = moras[i - 1].phones.at(-1), cur = moras[i];
    const prevVowel = before === ":" ? moras[i - 2]?.phones.at(-1) : before;
    if (cur.phones.length !== 1 || !VOWELS.has(cur.phones[0]) || before === ":") continue;
    if (cur.phones[0] === prevVowel || (prevVowel === "o" && cur.kana === "う")) cur.phones = [":"];
  }
  return moras;
}

/** かな → 音の列。[{t:"k", m:モーラ番号}]。無声化した母音は "i_" "u_" */
export function toSegments(kana) {
  const moras = toMoras(kana);
  const seg = moras.flatMap((m, i) => m.phones.map((t) => ({ t, m: i })));
  let lastDevoiced = -9;
  for (let i = 1; i < seg.length; i++) {
    if (seg[i].t !== "i" && seg[i].t !== "u") continue;
    const before = seg[i - 1].t, next = seg[i + 1]?.t;
    if (!VOICELESS.has(before)) continue;
    const between = next && (VOICELESS.has(next) || next === "Q") && !(FRICATIVE.has(before) && FRICATIVE.has(next));
    const politeEnd = !next && seg[i].t === "u" && before === "s" && /(です|ます)$/.test(kanaOnly(kana));
    if ((between || politeEnd) && seg[i].m - lastDevoiced > 1) {
      seg[i].t += "_";
      lastDevoiced = seg[i].m;
    }
  }
  return { moras, segments: seg };
}

/** ヘボン式に近いローマ字（比較表示用。初期設定では画面に出さない） */
export function toRomaji(kana) {
  const moras = toMoras(kana);
  const MACRON = { a: "ā", i: "ī", u: "ū", e: "ē", o: "ō" };
  let out = "";
  moras.forEach((m, i) => {
    const p = m.phones;
    if (p[0] === "Q") {
      const n = moras[i + 1]?.phones[0] || "";
      out += n === "ch" ? "t" : n[0] || "";
    } else if (p[0] === ":") out = out.replace(/[aiueo]$/, (v) => MACRON[v]);
    else if (p[0] === "N") out += VOWELS.has(moras[i + 1]?.phones[0]) || moras[i + 1]?.phones[0] === "y" ? "n'" : "n";
    else out += p.join("");
  });
  return out;
}

/** 聞き比べ用にかなをそろえる（長音・表記ゆれの違いを、発音が同じなら同じ字にする） */
export function canonicalKana(kana) {
  const moras = toMoras(kana);
  return moras.map((m, i) => {
    if (m.phones[0] === ":") return "ー";
    // 「えい」は「えー」と同じとみなす
    if (m.kana === "い" && moras[i - 1]?.phones.at(-1) === "e") return "ー";
    return { を: "お", ぢ: "じ", づ: "ず", ゐ: "い", ゑ: "え" }[m.kana] || m.kana;
  });
}

function editDistance(a, b) {
  let row = b.map((_, j) => j + 1);
  row.unshift(0);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** モーラ単位の誤り率。0＝完全一致。どちらかが空なら null（測れない） */
export function moraErrorRate(target, heard) {
  const a = canonicalKana(target), b = canonicalKana(heard);
  if (!a.length || !b.length) return null;
  return editDistance(a, b) / a.length;
}
