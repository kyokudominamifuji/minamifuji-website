// 空耳ガイドの表記。画面でもデータでも、次の4種類を区別する。
//   word    : 実在する英単語            Key
//   name    : 固有名詞・間投詞          Kim
//   partial : 一部の音を読まない英単語   toa(st)   ← かっこの中は読まない
//   aid     : 人工的な発音補助           {ryo}     ← 英単語ではない
//   unknown : 辞書にない語（実在するか未確認）
export const LEVEL = { word: 1, name: 2, partial: 3, aid: 4, unknown: null };

export function parseGuide(text, lexicon) {
  const parts = [];
  for (const raw of String(text || "").normalize("NFKC").match(/\{[^{}]*\}|[^\s{}]+/g) || []) {
    if (raw.startsWith("{")) {
      const t = raw.slice(1, -1).trim();
      if (t) parts.push({ type: "aid", text: t });
      continue;
    }
    const m = raw.match(/^([A-Za-z'’]+)\(([A-Za-z]+)\)$/);
    if (m) {
      parts.push({ type: lexicon?.find(m[1] + m[2]) ? "partial" : "unknown", text: m[1], silent: m[2] });
      continue;
    }
    const clean = raw.replace(/[^A-Za-z'’-]/g, "");
    if (!clean) continue;
    const e = lexicon?.find(clean);
    parts.push({ type: !e ? "unknown" : e.tier === "name" ? "name" : "word", text: clean });
  }
  return parts;
}
export const formatGuide = (parts) =>
  parts.map((p) => (p.type === "aid" ? `{${p.text}}` : p.silent ? `${p.text}(${p.silent})` : p.text)).join(" ");
/** 英語の音声に読ませる文字列。読まない部分は渡さない */
export const spokenGuide = (parts) => parts.map((p) => p.text).join(" ");
export function guideLevel(parts) {
  if (!parts.length || parts.some((p) => p.type === "unknown")) return null;
  return Math.max(...parts.map((p) => LEVEL[p.type]));
}
/** 同じ候補かどうかの判定に使うキー */
export const guideKey = (parts) => formatGuide(parts).toLowerCase();
