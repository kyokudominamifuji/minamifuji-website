// 空耳辞書の1件分の形と、CSV・JSONの出し入れ。ブラウザ固有の機能は使わない。
import { toHiragana, toRomaji } from "./japanese.js";
import { formatGuide, guideLevel, parseGuide } from "./guide.js";

export const METHODS = ["dictionary", "speech", "ai", "manual"];
export const STATUSES = ["candidate", "adopted", "rejected"];
// 配点（2026-12-15 オーナー決定）：音素・高低アクセント・モーラと発話リズム・抑揚・日本語としての聞き取りやすさ・英単語の読みやすさ
export const SCORE_ITEMS = ["phoneme", "accent", "rhythm", "intonation", "recognition", "readability"];
export const DEFAULT_WEIGHTS = { phoneme: 30, accent: 20, rhythm: 15, intonation: 10, recognition: 15, readability: 10 };
// 評価の基準：標準的な日本語／講談師の語り口。測定結果は基準ごとに別々に持つ
export const MODES = ["standard", "kodan"];
const FAMILIAR = { 10: 1, 20: 0.85, 35: 0.5, name: 0.8 };

export const newId = () => "et-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);

/**
 * 英単語の自然な読みやすさ（推定、0〜1）。よく使う語ほど高く、読み方が割れる語・一部を読まない語・補助表記は低い。
 * 特別な指導なしに読めるかを見るための目安で、人の音読で確かめるまでは推定値。辞書にない語があれば null（未評価）
 */
export function readability(parts, lexicon) {
  const v = parts.map((p) => {
    if (p.type === "aid") return 0.2;
    const e = lexicon.find(p.text + (p.silent || ""));
    return e ? FAMILIAR[e.tier] * (e.ambiguous ? 0.6 : 1) * (p.silent ? 0.5 : 1) : null;
  });
  return v.length && v.every((x) => x != null) ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
/** 項目ごとの値（0〜1、未評価は null）から合計を出す。全項目がそろうまで total は null のまま */
export function score(items, weights = DEFAULT_WEIGHTS) {
  let points = 0, measured = 0, all = 0;
  for (const k of SCORE_ITEMS) {
    all += weights[k];
    if (items?.[k] == null) continue;
    measured += weights[k];
    points += items[k] * weights[k];
  }
  return { total: measured === all && all > 0 ? (points / all) * 100 : null, points, measured, all };
}

export function makeEntry(o, lexicon) {
  const parts = o.parts || parseGuide(o.soundGuide, lexicon);
  return {
    id: o.id || newId(),
    sourceLang: "ja", guideLang: "en",
    japanese: o.japanese || "", kana: o.kana || "", reading: o.reading || o.kana || "", romaji: o.romaji || toRomaji(o.reading || o.kana || ""),
    englishMeaning: o.englishMeaning || "", chineseMeaning: o.chineseMeaning || "",
    soundGuide: formatGuide(parts), parts, spans: o.spans || null,
    englishPhones: o.englishPhones ?? (lexicon ? parts.map((p) => { const e = p.type !== "aid" && lexicon.find(p.text + (p.silent || "")); return e ? lexicon.phones(e.code).join(" ") : null; }) : null),
    level: guideLevel(parts),
    scoreItems: { ...Object.fromEntries(SCORE_ITEMS.map((k) => [k, null])), ...o.scoreItems },
    audioCheck: o.audioCheck || null, accentPattern: o.accentPattern || null, evalMode: MODES.includes(o.evalMode) ? o.evalMode : "standard",
    ratings: o.ratings || [], listeningTests: o.listeningTests || [],
    method: METHODS.includes(o.method) ? o.method : "manual", iterations: Number(o.iterations) || 0,
    audioStart: o.audioStart ?? null, audioEnd: o.audioEnd ?? null,
    status: STATUSES.includes(o.status) ? o.status : "candidate", humanVerified: o.humanVerified === true,
    source: o.source || "", rights: o.rights || "",
    createdAt: o.createdAt || null, updatedAt: o.updatedAt || null, version: Number(o.version) || 0, history: [],
  };
}
export const averageRating = (e) => (e.ratings.length ? e.ratings.reduce((a, r) => a + r.value, 0) / e.ratings.length : null);

/** 学習画面でどの候補を見せるか。監修済み → 採用 → 人の評価 → 音声まで測った合計点 → 音の近さ の順 */
export function bestOf(entries) {
  const rank = (e) => { const s = score(e.scoreItems); return [e.humanVerified ? 1 : 0, e.status === "adopted" ? 1 : 0, averageRating(e) ?? 0, s.total == null ? 0 : 1, s.total ?? e.scoreItems.phoneme ?? 0]; };
  return [...entries].filter((e) => e.status !== "rejected").sort((a, b) => {
    const x = rank(a), y = rank(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i];
    return 0;
  })[0] || null;
}

/* ---------- CSV ---------- */
const COLUMNS = ["id", "japanese", "kana", "reading", "romaji", "englishMeaning", "chineseMeaning", "soundGuide", "level", "evalMode", ...SCORE_ITEMS.map((k) => k + "Score"), "totalScore",
  "audioCheckMoraErrorRate", "humanRating", "humanRatingCount", "listeningTestCount", "method", "iterations", "status", "humanVerified", "source", "rights", "createdAt", "updatedAt", "version"];
// 表計算ソフトで式として実行されないよう、= + - @ などで始まる値の前に ' を付ける
const guard = (v) => (/^[=+\-@\t\r]/.test(v) ? "'" + v : v);
const unguard = (v) => (/^'[=+\-@\t\r]/.test(v) ? v.slice(1) : v);
const cell = (v) => '"' + guard(String(v ?? "")).replace(/"/g, '""') + '"';
const round = (v) => (v == null ? "" : Math.round(v * 1000) / 1000);
export function toCsv(entries) {
  const rows = entries.map((e) => [e.id, e.japanese, e.kana, e.reading, e.romaji, e.englishMeaning, e.chineseMeaning, e.soundGuide, e.level, e.evalMode, ...SCORE_ITEMS.map((k) => round(e.scoreItems[k])), round(score(e.scoreItems).total),
    round(e.audioCheck?.mer), round(averageRating(e)), e.ratings.length, e.listeningTests.length, e.method, e.iterations, e.status, e.humanVerified, e.source, e.rights, e.createdAt, e.updatedAt, e.version]);
  return "﻿" + [COLUMNS, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
export function parseCsv(text) {
  const rows = [[]];
  let v = "", quoted = false;
  const s = String(text).replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') v += c;
      else if (s[i + 1] === '"') { v += '"'; i++; } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { rows.at(-1).push(v); v = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      rows.at(-1).push(v); v = ""; rows.push([]);
    } else v += c;
  }
  rows.at(-1).push(v);
  return rows.filter((r) => r.some((x) => x !== ""));
}
const text = (v, n = 300) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const unit = (v) => (typeof v === "number" && v >= 0 && v <= 1 ? v : null);
const common = (o) => ({
  id: /^[\w-]{1,60}$/.test(o.id || "") ? o.id : undefined, japanese: text(o.japanese), kana: text(o.kana), romaji: text(o.romaji), reading: toHiragana(text(o.reading || o.kana)),
  englishMeaning: text(o.englishMeaning), chineseMeaning: text(o.chineseMeaning), soundGuide: text(o.soundGuide), method: o.method, iterations: o.iterations,
  status: o.status, source: text(o.source), rights: text(o.rights),
});
/** CSVには音声テストの明細や評価の履歴が入らない。点数は取り込まず、辞書から測り直す */
export function fromCsv(csv, lexicon) {
  const [head = [], ...rows] = parseCsv(csv);
  if (!head.includes("japanese") || !head.includes("soundGuide")) throw new Error("columns");
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, unguard(r[i] ?? "")])))
    .filter((o) => o.japanese && o.soundGuide)
    .map((o) => makeEntry({ ...common(o), humanVerified: /^true$/i.test(o.humanVerified) }, lexicon));
}
export const toJson = (entries, attempts = []) => JSON.stringify({ format: "dice-ski-dictionary", formatVersion: 1, exportedAt: new Date().toISOString(), entries, attempts }, null, 1);
export function fromJson(json, lexicon) {
  const d = JSON.parse(json), list = Array.isArray(d) ? d : d.entries;
  if (!Array.isArray(list)) throw new Error("entries");
  return list.filter((o) => o && o.japanese && o.soundGuide).map((o) => makeEntry({
    ...common(o), humanVerified: o.humanVerified === true,
    scoreItems: Object.fromEntries(SCORE_ITEMS.map((k) => [k, unit(o.scoreItems?.[k])])),
    audioCheck: unit(o.audioCheck?.mer) == null ? null : { mer: o.audioCheck.mer, exact: Number(o.audioCheck.exact) || 0, voices: Number(o.audioCheck.voices) || 0, models: text(o.audioCheck.models), date: text(o.audioCheck.date, 20), heard: (Array.isArray(o.audioCheck.heard) ? o.audioCheck.heard : []).slice(0, 20).map((h) => text(h, 80)) },
    accentPattern: /^[HL]{1,200}$/.test(o.accentPattern || "") ? o.accentPattern : null, evalMode: o.evalMode,
    ratings: (Array.isArray(o.ratings) ? o.ratings : []).filter((r) => r?.value >= 1 && r.value <= 5).map((r) => ({ value: Number(r.value), at: text(r.at, 30) })),
    listeningTests: (Array.isArray(o.listeningTests) ? o.listeningTests : []).map((r) => ({ heard: text(r?.heard, 80), mer: typeof r?.mer === "number" ? r.mer : null, voice: text(r?.voice, 80), at: text(r?.at, 30) })),
    createdAt: text(o.createdAt, 30) || null, updatedAt: text(o.updatedAt, 30) || null, version: o.version,
  }, lexicon));
}
