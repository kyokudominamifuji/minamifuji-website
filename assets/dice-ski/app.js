import { isKana, kanaOnly, moraErrorRate, toHiragana, toMoras } from "./japanese.js";
import { formatGuide, guideKey, parseGuide, spokenGuide } from "./guide.js";
import { DEFAULT_WEIGHTS, SCORE_ITEMS, averageRating, bestOf, fromCsv, fromJson, makeEntry, readability, score, toCsv, toJson } from "./entries.js";
import * as store from "./store.js";
import * as sp from "./speech.js";

const BASE = "/dice-ski/";
const { prefs } = store;
let lang = prefs.get("lang", /^ja/.test(navigator.language) ? "ja" : "en");
const L = (en, ja) => (lang === "ja" ? ja : en);

/* ---------- 画面の部品 ---------- */
// 文字列は必ず textContent として入れる（入力された文字をHTMLとして解釈しない）
function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split(".");
  const el = document.createElement(name || "div");
  if (cls.length) el.className = cls.join(" ");
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "value" || k === "checked" || k === "disabled" || k === "open") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return el;
}
const $ = (s, r = document) => r.querySelector(s);
const ja = (text, tag = "span") => h(tag, { lang: "ja" }, text);
const button = (label, onclick, cls = "", props = {}) => h("button" + cls, { type: "button", onclick, ...props }, label);
let toastTimer;
function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), 4500);
}
function problem(e) {
  const m = {
    "no-voice": L("This device has no voice for that language. Add one in your system's speech settings, or use Chrome.", "この端末に、その言語の音声が入っていません。OSの音声設定で追加するか、Chromeで開いてください。"),
    "no-speech-synthesis": L("This browser can't read text aloud. Open the page in Chrome, Edge or Safari.", "このブラウザは読み上げに対応していません。Chrome・Edge・Safariで開いてください。"),
    "not-allowed": L("The microphone is blocked. Allow it from the icon beside the address bar, then try again.", "マイクが許可されていません。アドレスバー横のアイコンから許可して、もう一度お試しください。"),
    network: L("Speech recognition needs an internet connection. Check it and try again.", "音声認識にはインターネット接続が必要です。接続を確かめて、もう一度お試しください。"),
    "language-not-supported": L("This browser can't recognise that language.", "このブラウザは、その言語の音声認識に対応していません。"),
  };
  const key = e?.name === "NotAllowedError" ? "not-allowed" : e?.message;
  console.warn(e);
  toast(m[key] || L("That didn't work: ", "うまくいきませんでした：") + (key || e));
}
const guarded = (f) => async (...a) => { try { return await f(...a); } catch (e) { problem(e); } };

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** 空耳ガイドの表示。語と語を弧でつなぎ、切らずに読むことを示す */
function guideView(parts, { tag = "p", big = false, pitch = null } = {}) {
  const n = parts.reduce((a, p) => a + p.text.length + 1, 0);
  const words = parts.flatMap((p, i) => {
    const w = h("span.w." + p.type + (pitch?.[i] ? "." + pitch[i] : ""), { "data-i": i, title: p.type === "aid" ? L("Not an English word: a spelling aid", "英単語ではありません（発音の補助表記）") : p.type === "unknown" ? L("Not in our word list", "単語表にない語です") : null },
      cap(p.text), p.silent && h("s", { "aria-hidden": "true" }, p.silent));
    return [h("span.g", {}, w, i < parts.length - 1 && h("i.tie", { "aria-hidden": "true" })), " "];
  });
  return h(tag + ".guide" + (big ? ".big" : ""), { lang: "en", translate: "no", "data-size": n <= 10 ? "s" : n <= 22 ? "m" : n <= 40 ? "l" : "xl" }, words);
}
/** 高低の補助：語ごとに、高く（hi）・低く（lo）・途中で下げる（fall）・のばす（hold） */
function pitchOf(e) {
  const moras = toMoras(e.reading);
  if (!e.spans || e.accentPattern?.length !== moras.length) return null;
  return e.spans.map(([a, b]) => {
    const p = e.accentPattern.slice(a, Math.max(b, a + 1)), high = [...p].filter((c) => c === "H").length * 2 >= p.length;
    return [high ? "hi" : "lo", p.includes("HL") && "fall", /^[ーっ]$/.test(moras[b]?.kana || "") || /^[ーっ]$/.test(moras[b - 1]?.kana || "") ? "hold" : null].filter(Boolean).join(".");
  });
}
function segmented(label, options, value, onchange) {
  const name = "s" + Math.random().toString(36).slice(2);
  return h("fieldset.seg", {}, h("legend", {}, label), options.map(([v, text]) =>
    h("label", {}, h("input", { type: "radio", name, value: v, checked: String(v) === String(value), onchange: () => onchange(v) }), h("span", {}, text))));
}
const field = (label, control, hint) => h("label.field", {}, h("span", {}, label), control, hint && h("small", {}, hint));
const select = (options, value, onchange) => h("select", { onchange: (e) => onchange?.(e.target.value) }, options.map(([v, t]) => { const o = h("option", { value: v }, t); o.selected = String(v) === String(value); return o; }));

/* ---------- データ ---------- */
let entries = [], starter = null, engine = null;
const json = async (f) => { const r = await fetch(BASE + f); if (!r.ok) throw new Error(f + " " + r.status); return r.json(); };
/** 候補さがしの部品（約200KB）は、教材を作る画面で初めて読み込む */
async function loadEngine(accent = prefs.get("accent", "en-US")) {
  if (!engine) {
    const [{ loadLexicon }, { Matcher }] = await Promise.all([import("./lexicon.js"), import("./matcher.js")]);
    engine = { lexicon: await loadLexicon(BASE + "lexicon.json"), Matcher, matchers: {} };
  }
  engine.matchers[accent] ||= new engine.Matcher(engine.lexicon, accent);
  return { lexicon: engine.lexicon, matcher: engine.matchers[accent] };
}
async function seed() {
  [starter, travel] = await Promise.all([json("starter.json"), json("travel.json")]);
  const have = new Map((await store.allEntries()).map((e) => [e.id, e]));
  const removed = new Set(prefs.get("removedStarters", []));
  for (const e of starter.entries) {
    const old = have.get(e.id);
    // 利用者が手を加えていない見本だけを、新しい版に入れかえる
    if ((!old && !removed.has(e.id)) || (old && old.version <= 1 && old.starter !== starter.version)) {
      await store.saveEntry({ ...e, version: 1, starter: starter.version, history: [], createdAt: starter.date, updatedAt: starter.date }, { keepVersion: true });
    }
  }
}
const reload = async () => { entries = await store.allEntries(); };
const phraseKey = (e) => e.japanese + "|" + kanaOnly(e.reading);
/** 学習用の一覧：1つのフレーズにつき、いちばん良い候補を1つ */
function lessons() {
  const groups = new Map();
  for (const e of entries) groups.set(phraseKey(e), [...(groups.get(phraseKey(e)) || []), e]);
  return [...groups.values()].map(bestOf).filter(Boolean).sort((a, b) => (/^jp-/.test(b.id) - /^jp-/.test(a.id)) || (a.id < b.id ? -1 : 1));
}
const voicePref = (l) => prefs.get("voice." + l, "");
const sayJapanese = (e, o = {}) => sp.speak(e.japanese, { lang: "ja-JP", voiceURI: voicePref("ja-JP"), ...o });
const sayEnglish = (parts, o = {}) => { const a = prefs.get("accent", "en-US"); return sp.speak(spokenGuide(parts), { lang: a, voiceURI: voicePref(a), rate: prefs.get("englishRate", 1), ...o }); };

/** 初めて音声認識を使う前に、音声がどこへ送られるかを伝えて同意をもらう */
async function askSpeechNotice() {
  if (prefs.get("speechNotice", false)) return true;
  const d = h("dialog", {}, h("h2", {}, L("Before you use speech recognition", "音声認識を使う前に")),
    h("p", {}, L("Your browser turns speech into text. In Chrome, what you say is sent to Google for this. Dice Ski does not receive or store that audio.", "音声を文字にするのはブラウザの機能です。Chromeでは、話した音声が文字にするためにGoogleへ送られます。Dice Skiがその音声を受け取ったり保存したりすることはありません。")),
    h("p", {}, L("Recording with Your turn is different: it stays on this device.", "「自分の番」の録音は別で、この端末の中だけに残ります。")),
    h("div.row", {}, button(L("Use speech recognition", "音声認識を使う"), () => d.close("ok"), ".primary"), button(L("Not now", "今は使わない"), () => d.close(""))));
  document.body.append(d);
  d.showModal();
  await new Promise((ok) => d.addEventListener("close", ok, { once: true }));
  d.remove();
  if (d.returnValue !== "ok") return false;
  prefs.set("speechNotice", true);
  return true;
}
const MIC_WAIT = () => L("Getting the microphone ready. If your browser asks, choose Allow.", "マイクを準備しています。許可を求められたら「許可」を選んでください。");
const noRecognition = () => L("This browser has no speech recognition. Open Dice Ski in Chrome on a computer or Android phone to use this.", "このブラウザは音声認識に対応していません。パソコンかAndroidのChromeでDice Skiを開くと使えます。");

/* ---------- トップページ ---------- */
const BRAND = () => h("div.logo.hero-logo", { translate: "no", role: "img", "aria-label": "Dice Ski（だいすき）" },
  h("span.lw", {}, h("b", {}, "Dice"), ja("だい")), h("i.tie", { "aria-hidden": "true" }), h("span.lw", {}, h("b", {}, "Ski"), ja("すき")));
const percent = (x) => Math.round(x * 100) + "%";
function evidence() {
  const s = starter?.check?.trip;
  if (!s) return null;
  const bar = (label, n, cls) => h("div.bar" + cls, {}, h("span", {}, label), h("b", {}, L(`${n} of ${s.readings}`, `${s.readings}回中${n}回`)), h("i", {}, (() => { const x = h("em"); x.style.width = percent(n / s.readings); return x; })()));
  return h("section.proof", {}, h("h2", {}, L("Does a Japanese ear catch it?", "日本語として聞き取れるか")),
    h("p", {}, L(`${s.voices} computer-generated American voices, none of them used to choose the words, read the ${s.phrases} travel phrases in their ordinary way. Japanese speech recognition wrote down what it heard. This is how often it got the whole phrase exactly right.`, `言葉選びには使っていないアメリカ英語の合成音声${s.voices}人分に、旅の${s.phrases}文をふつうに読ませ、日本語の音声認識に書き取らせました。文全体が完全に正しく聞き取られた回数です。`)),
    bar(L("Reading romaji", "ローマ字を読んだ場合"), s.romaji, ""), bar(L("Reading Dice Ski", "Dice Skiを読んだ場合"), s.guide, ".on"),
    h("p.note", {}, L(`A second, stricter recogniser: ${s.guideSecond} for Dice Ski, ${s.romajiSecond} for romaji. This is software listening to software. We're testing with real people next.`, `もっと厳しい別の音声認識では、Dice Skiが${s.guideSecond}回、ローマ字が${s.romajiSecond}回でした。ソフトの声をソフトが聞いた結果です。人による確認は、これから行います。`)),
    h("p", {}, h("a", { href: "#/test" }, L("Lend us your voice for 3 minutes", "3分だけ、声を貸してください"))));
}
/* ---------- 旅の10文 ---------- */
let travel = { scenes: [], next: [] };
const say2 = (o) => L(o.en, o.ja);
const travelItems = () => travel.scenes.flatMap((s) => s.items);
/** 旅の10文を、場面の順に。監修や採用で別の候補が選ばれていれば、それを出す */
const travelLessons = () => { const all = lessons(), of = (id) => entries.find((e) => e.id === id); return travelItems().map((t) => all.find((e) => of(t.id) && phraseKey(e) === phraseKey(of(t.id)))).filter(Boolean); };
const travelInfo = (e) => travelItems().find((t) => { const o = entries.find((x) => x.id === t.id); return o && phraseKey(o) === phraseKey(e); });
/** 一度でも自分の声で言ってみたフレーズ */
const spoken = async () => new Set((await store.allAttempts().catch(() => [])).map((a) => a.entryId));
/** 日本語で言いたいことを、相手に見せる画面 */
function showCard(e) {
  const d = h("dialog.showcard", { "aria-label": L("Show this to someone", "相手に見せる") }, h("p", { lang: "ja" }, e.japanese), h("small", { lang: "en" }, e.englishMeaning), button(L("Close", "閉じる"), () => d.close()));
  document.body.append(d); d.showModal(); d.addEventListener("close", () => d.remove());
}
const playBoth = guarded(async (e) => { if (!(await sayJapanese(e))) return; await new Promise((ok) => setTimeout(ok, 350)); await sayEnglish(e.parts); });

async function viewHome() {
  const trip = travelLessons(), ids = new Set(trip.map((e) => e.id)), others = lessons().filter((e) => !ids.has(e.id)), done = await spoken();
  const firstLeft = trip.find((e) => !done.has(e.id)) || trip[0], n = trip.filter((e) => done.has(e.id)).length;
  const row = (e) => h("li", {}, h("a", { href: "#/practice/" + e.id }, h("span.means", { lang: "en" }, e.englishMeaning, done.has(e.id) && h("i.said", {}, L("said", "言えた"))), guideView(e.parts, { tag: "span" }), h("span.jp", { lang: "ja" }, e.japanese)),
    button("▶", () => playBoth(e), ".hear", { "aria-label": L("Hear it: ", "聞く：") + e.englishMeaning }));
  return [h("section.hero", {}, BRAND(),
    h("h1", { translate: "no", lang: "en" }, "Read English. Speak Japanese."),
    lang === "ja" ? h("p.lead", {}, "DiceとSkiを続けて読むと、日本語の「だいすき（大好き）」になります。知っている英単語を読むだけで、日本語が話せる教材です。")
      : h("p.lead", {}, "Say our name aloud. You just said ", ja("だいすき"), ", Japanese for “I love it.” No alphabet, no grammar: just English words you already know."),
    h("div.row", {}, firstLeft && h("a.btn.primary.large", { href: "#/practice/" + firstLeft.id }, n ? L("Carry on", "続きから") : L("Say my first phrase", "最初のひと言を言ってみる")),
      button(L("Hear “Dice Ski”", "「Dice Ski」を聞く"), guarded(async () => {
        if (!(await sp.speak("大好き", { voiceURI: voicePref("ja-JP") }))) return;
        await new Promise((ok) => setTimeout(ok, 350));
        await sayEnglish([{ text: "Dice" }, { text: "Ski" }]);
      }), ".large"))),
  trip.length ? h("section.trip", {}, h("h2", {}, L("Your first day in Japan, in 10 phrases", "日本での最初の1日を、10のひと言で")),
    h("p", {}, L("Find what you want to say. Read the big words aloud. That's the Japanese.", "言いたいことを選び、大きな英単語を声に出して読むだけ。それが日本語です。")),
    n > 0 && h("p.note", {}, L(`You've said ${n} of ${trip.length} aloud.`, `${trip.length}文のうち${n}文を声に出しました。`), " ", h("a", { href: "#/finish" }, L("See your list", "まとめを見る"))),
    travel.scenes.map((s) => h("div.scene", {}, h("h3", {}, say2(s.name)), h("ul.phrases.say", {}, trip.filter((e) => s.items.includes(travelInfo(e))).map(row))))) : null,
  h("section.why", {}, h("h2", {}, L("Why not just read “daisuki”?", "ローマ字の「daisuki」ではいけないの？")),
    h("p", {}, L("Because English readers say it their own way. We had 8 computer-generated American voices read both spellings to Japanese speech recognition.", "英語の読み方では、別の音になってしまうからです。アメリカ英語の合成音声8人分に両方のつづりを読ませ、日本語の音声認識に聞かせました。")),
    h("div.versus", {}, h("div", {}, h("b", { lang: "en", translate: "no" }, "daisuki"), h("p", {}, L("Heard as ", "聞こえ方："), ja("手席・杉・リスキー")), h("strong", {}, L("0 of 8 right", "正解 8人中0人"))),
      h("div.on", {}, h("b", { lang: "en", translate: "no" }, "Dice Ski"), h("p", {}, L("Heard as ", "聞こえ方："), ja("大好き")), h("strong", {}, L("8 of 8 right", "正解 8人中8人")))),
    h("p.note", {}, L("A second recogniser: 2 of 8 for daisuki, 8 of 8 for Dice Ski. Software only, not yet tested with people.", "別の音声認識では、daisukiが8人中2人、Dice Skiが8人中8人。ソフトだけの測定で、人ではまだ試していません。"))),
  h("details.more", {}, h("summary", {}, L(`${others.length} more words to play with`, `ほかの${others.length}の言葉で遊ぶ`)), h("ul.phrases.say", {}, others.map(row))),
  evidence()];
}

/** 10文を終えたあとのまとめ */
async function viewFinish() {
  const trip = travelLessons(), done = await spoken(), n = trip.filter((e) => done.has(e.id)).length, left = trip.find((e) => !done.has(e.id));
  return [h("section.form", {}, h("h1", {}, !left ? L(`You've said ${n} things in Japanese.`, `日本語を${n}個、声に出しました。`) : L(`${n} of ${trip.length} said aloud`, `${trip.length}文のうち${n}文を声に出しました`)),
    h("p", {}, !left ? L("And you never had to read a single Japanese letter. Come back to this list on the trip.", "日本語の文字は、一つも読んでいません。旅先で、この一覧を開いてください。") : L("Say each one into the microphone once, and it's marked here.", "マイクに向かって一度言うと、ここに印が付きます。")),
    left && h("div.row", {}, h("a.btn.primary.large", { href: "#/practice/" + left.id }, L("Say the next one", "次を言ってみる")))),
  h("ul.phrases.say", {}, trip.map((e) => h("li", {}, h("a", { href: "#/practice/" + e.id }, h("span.means", { lang: "en" }, e.englishMeaning, done.has(e.id) && h("i.said", {}, L("said", "言えた"))), guideView(e.parts, { tag: "span" }), h("span.jp", { lang: "ja" }, e.japanese)), button("▶", () => playBoth(e), ".hear", { "aria-label": L("Hear it: ", "聞く：") + e.englishMeaning })))),
  h("section.next", {}, h("h2", {}, L("What we're making next", "次に作っているもの")), h("p", {}, L("The full travel set, for the moments these 10 don't cover:", "この10文では足りない場面のための、旅行セットです。")), h("ul", {}, travel.next.map((x) => h("li", {}, say2(x)))),
    h("p", {}, L("We only want to include phrases that Japanese listeners really understand. ", "日本人に本当に通じる文だけを入れたいと考えています。"), h("a", { href: "#/test" }, L("Lend us your voice for 3 minutes", "3分だけ、声を貸してください"))))];
}

/* ---------- 練習 ---------- */
const STAGES = () => [[1, L("All", "すべて")], [2, L("No meaning", "意味なし")], [3, L("Japanese only", "日本語だけ")], [4, L("Sound only", "音だけ")], [5, L("From memory", "何も見ない")]];
const SHOW = () => [["japanese", L("Japanese", "日本語")], ["kana", L("Hiragana", "ひらがな")], ["romaji", L("Romaji", "ローマ字")], ["guide", L("Sound guide", "空耳英単語")], ["english", L("English meaning", "英語訳")], ["chinese", L("Chinese meaning", "中国語訳")]];
const showPref = () => ({ japanese: true, kana: false, romaji: false, guide: true, english: true, chinese: false, ...prefs.get("show", {}) });

async function viewPractice(id) {
  const e = entries.find((x) => x.id === id) || travelLessons()[0] || lessons()[0], info = e && travelInfo(e);
  const trip = travelLessons(), list = info ? trip : lessons().filter((x) => !trip.includes(x));
  if (!e) return [h("p", {}, L("There is nothing to practise yet. Make a phrase first.", "練習できるフレーズがまだありません。まず1つ作ってください。")), h("a.btn.primary", { href: "#/create" }, L("Create a phrase", "フレーズを作る"))];
  const at = list.findIndex((x) => x.id === e.id), audio = await store.getAudio(e.id);
  let stage = 1, pitch = prefs.get("pitch", false), mine = null, recording = null, loop = 0, frame = 0, slow = false;
  const moras = toMoras(e.reading).length;
  const card = h("section.card"), after = h("div.after", { "aria-live": "polite" });

  const highlight = (seconds, rate) => {
    cancelAnimationFrame(frame);
    if (!e.spans) return;
    const total = (seconds || (moras * 0.15 + 0.3) / rate) * 1000, t0 = performance.now(), words = [...card.querySelectorAll(".guide.big .w")];
    const tick = () => {
      // 読み始めと終わりの無音をのぞき、モーラが同じ長さで進むとみなした目安
      const now = ((performance.now() - t0) / total - 0.05) / 0.88 * moras;
      words.forEach((w, i) => w.classList.toggle("now", now >= e.spans[i][0] && now < e.spans[i][1]));
      if (now < moras) frame = requestAnimationFrame(tick); else words.forEach((w) => w.classList.remove("now"));
    };
    tick();
  };
  const quiet = () => { cancelAnimationFrame(frame); card.querySelectorAll(".w.now").forEach((w) => w.classList.remove("now")); };
  const model = async (rate = slow ? 0.6 : 1) => {
    const o = { rate, onStart: (s) => highlight(s, rate) };
    const r = audio ? await sp.playBlob(audio.blob, o) : await sayJapanese(e, o);
    quiet();
    return r;
  };
  /** 英語の声が、英単語をふつうに読む */
  const english = () => sayEnglish(e.parts, slow ? { rate: 0.6 } : {});
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const repeat = guarded(async (ev) => {
    const b = ev.currentTarget;
    if (loop) { loop = 0; sp.stopAudio(); return; }
    loop = 3; b.textContent = L("Stop", "止める");
    while (loop > 0) { const r = await model(); if (!r) break; loop--; if (loop > 0) await wait(Math.max(900, r.seconds * 1000)); }
    loop = 0; b.textContent = L("Repeat 3 times", "3回くり返す");
  });
  const turn = guarded(async (ev) => {
    const b = ev.currentTarget;
    if (recording) { recording.stop(); return; }
    if (!sp.canRecord) return toast(L("This browser can't record sound.", "このブラウザは録音に対応していません。"));
    loop = 0;
    after.replaceChildren(h("p", {}, L("Listen first…", "まず、お手本を聞いてください…")));
    const r = await model().catch((x) => { problem(x); return { seconds: moras * 0.2 }; });
    if (!r) return after.replaceChildren();
    recording = await sp.record();
    b.classList.add("rec"); b.textContent = L("Stop recording", "録音を止める");
    after.replaceChildren(h("p", {}, L("Now you. Read the words without pausing.", "あなたの番です。切らずに続けて読んでください。")));
    const timer = setTimeout(() => recording?.stop(), Math.max(3000, r.seconds * 2500 + 1500));
    mine = await recording.stopped;
    clearTimeout(timer);
    recording = null; b.classList.remove("rec"); b.textContent = L("Your turn", "自分の番");
    await store.addAttempt({ entryId: e.id, type: "record", stage });
    const both = guarded(async () => { if (await model()) { await wait(300); await sp.playBlob(mine); } });
    after.replaceChildren(h("p", {}, L("Compare yourself with the model.", "お手本と聞き比べてください。")), h("div.row", {}, button(L("Model, then me", "お手本→自分"), both, ".primary"), button(L("Only me", "自分だけ"), guarded(() => sp.playBlob(mine)))),
      h("p.note", {}, L("Your recording is kept only until you leave this phrase.", "録音は、このフレーズを離れると消えます。")));
    await both();
  });
  const check = guarded(async (ev) => {
    if (!sp.canRecognize) return toast(noRecognition());
    if (!(await askSpeechNotice())) return;
    const b = ev.currentTarget || $("#check");
    sp.stopAudio();
    b.disabled = true;
    after.replaceChildren(h("p", {}, MIC_WAIT()));
    let found;
    try { found = await sp.listen({ lang: "ja-JP", onReady: () => after.replaceChildren(h("p", {}, L("Listening. Read the words aloud.", "聞いています。声に出して読んでください。"))) }).result; } finally { b.disabled = false; after.replaceChildren(); }
    if (!found.length) return after.replaceChildren(h("p", {}, L("Nothing was heard. Move closer to the microphone and try again.", "聞き取れませんでした。マイクに近づいて、もう一度お試しください。")));
    const heard = found[0].text;
    let kana = heard === e.japanese ? e.reading : isKana(heard) ? kanaOnly(heard) : null;
    if (kana == null) { const { readAloud } = await import("./reading.js"); kana = await readAloud(heard).then((r) => (r.sure ? r.kana : null), () => null); }
    const rate = kana == null ? null : moraErrorRate(e.reading, kana);
    await store.addAttempt({ entryId: e.id, type: "check", stage, heard, kana, mer: rate });
    after.replaceChildren(h("p.heard", {}, L("Japanese speech recognition heard ", "日本語の音声認識には、こう聞こえました："), ja(heard, "b")),
      h("p", {}, rate == null ? L("The match couldn't be measured for this result.", "この結果は、一致の度合いを測れませんでした。") : rate === 0 ? L("Every sound matched.", "すべての音が一致しました。") : L(`${percent(Math.max(0, 1 - rate))} of the sounds matched.`, `音の一致は${percent(Math.max(0, 1 - rate))}です。`)),
      h("p.note", {}, L("Recognition guesses common words, so use this as a hint, not a grade.", "音声認識はよくある言葉に寄せて書き取ります。成績ではなく目安として使ってください。")));
  });

  function draw() {
    const s = showPref(), on = { ...s };
    if (stage >= 2) on.english = on.chinese = false;
    if (stage >= 3) on.guide = on.kana = on.romaji = false;
    if (stage >= 4) on.japanese = false;
    const c = e.audioCheck, n = e.ratings.length;
    const status = e.humanVerified ? L("Checked by our supervisor.", "監修済みです。")
      : [L("Not yet checked by a person.", "人による確認はまだです。"), c && L(`Japanese speech recognition heard it exactly right from ${c.exact} of ${c.voices} computer-generated English voices.`, `英語の合成音声${c.voices}人のうち${c.exact}人分が、日本語の音声認識に正確に聞き取られました。`), n ? L(`Rated ${averageRating(e).toFixed(1)} of 5 by ${n}.`, `評価 ${averageRating(e).toFixed(1)}／5（${n}件）`) : null].filter(Boolean).join(" ");
    card.replaceChildren(
      h("div.lines", {}, on.japanese && ja(e.japanese, "p"), on.kana && h("p.kana", { lang: "ja" }, e.kana), on.romaji && h("p.romaji", { lang: "ja-Latn" }, e.romaji),
        on.guide && guideView(e.parts, { big: true, pitch: pitch ? pitchOf(e) : null }), pitch && on.guide && h("p.note", {}, pitchOf(e) ? L("Higher words: raise your voice a little. Lower words: let it drop. ↘ falls inside the word.", "上の語は声を少し高く、下の語は低く。↘ は語の途中で下げます。") : L("No pitch pattern for this phrase yet.", "このフレーズの高低は、まだ登録されていません。")), on.english && e.englishMeaning && h("p.meaning", { lang: "en" }, e.englishMeaning), on.chinese && e.chineseMeaning && h("p.meaning", { lang: "zh-Hant" }, e.chineseMeaning),
        stage >= 4 && h("p.meaning", {}, stage === 4 ? L("Listen, then say it.", "聞いてから、言ってみましょう。") : L("Say it from memory, then listen.", "思い出して言ってから、聞いて確かめましょう。"))),
      info ? "" : h("p.note", {}, status));
    proof.textContent = status;
  }
  const proof = h("p.note");
  draw();
  const scene = info && h("section.use", {},
    h("p", {}, h("b", {}, L("When: ", "こんなとき：")), say2(info.when)), h("p", {}, h("b", {}, L("Tip: ", "コツ：")), say2(info.tip)),
    info.hear.length ? h("div", {}, h("b", {}, L("You may hear", "こう返ってくるかも")), h("ul", {}, info.hear.map((r) => h("li", {}, button("▶", guarded(() => sp.speak(r.ja, { voiceURI: voicePref("ja-JP"), rate: slow ? 0.6 : 0.9 })), ".hear", { "aria-label": L("Hear it: ", "聞く：") + r.en }), h("span", {}, h("span", { lang: "en" }, r.en), " ", ja(r.ja, "small"), r.do && h("small", {}, say2(r.do))))))) : null,
    button(L("Show it on my phone instead", "言わずに、画面を見せる"), () => showCard(e)));
  const last = info && at === list.length - 1;
  const nav = (d) => d > 0 && last ? h("a.btn.primary", { href: "#/finish" }, L("Finish", "まとめへ")) : list.length > 1 && h("a.btn" + (d > 0 ? ".primary" : ""), { href: "#/practice/" + list[(at + d + list.length) % list.length].id }, d < 0 ? L("Previous", "前へ") : L("Next", "次へ"));
  const boxes = h("div.checks", {}, SHOW().map(([k, t]) => h("label", {}, h("input", { type: "checkbox", checked: showPref()[k], onchange: (ev) => { prefs.set("show", { ...showPref(), [k]: ev.target.checked }); draw(); } }), t)));
  leave = () => { loop = 0; quiet(); recording?.stop(); sp.stopAudio(); };
  return [h("div.top", {}, h("a", { href: "#/" }, L("All phrases", "フレーズ一覧")), at >= 0 && h("span", {}, `${at + 1} / ${list.length}`), document.fullscreenEnabled && button(L("Full screen", "全画面"), () => card.requestFullscreen().catch(() => {}), ".plain")),
    card,
    h("div.play.voices", {},
      button([h("small", {}, L("Japanese voice", "日本語の声")), ja(e.japanese)], guarded(() => { loop = 0; return model(); }), ".primary.large", { "aria-label": L("Japanese voice: ", "日本語の声：") + e.japanese }),
      button([h("small", {}, L("English voice", "英語の声")), h("span", { lang: "en", translate: "no" }, e.parts.map((p) => cap(p.text)).join(" "))], guarded(() => { loop = 0; return english(); }), ".primary.large", { "aria-label": L("English voice: ", "英語の声：") + spokenGuide(e.parts) })),
    h("div.play.three", {}, button(L("Both, one after the other", "続けて聞き比べる"), guarded(async () => { loop = 0; if (await model()) { await wait(350); await english(); } }), ".large"),
      button(L("Slow", "ゆっくり"), (ev) => { slow = !slow; ev.currentTarget.setAttribute("aria-pressed", String(slow)); }, ".large.toggle", { "aria-pressed": "false" }), button(L("Repeat 3 times", "3回くり返す"), repeat, ".large")),
    audio && h("p.note.center", {}, L("The Japanese voice is a person's recording.", "日本語の声は、人の声の録音です。")),
    h("div.play.two", {}, button(L("Your turn", "自分の番"), turn, ".large.turn"), button(L("Check my Japanese", "通じるか試す"), check, ".large", { id: "check" })),
    after,
    scene,
    h("div.row.spread", {}, nav(-1), nav(1)),
    info && h("details", {}, h("summary", {}, L("How well does this one work?", "この読み方は、どのくらい通じる？")), proof),
    h("label.agree", {}, h("input", { type: "checkbox", checked: pitch, onchange: (ev) => { pitch = ev.target.checked; prefs.set("pitch", pitch); draw(); } }), L("Show when to raise and lower your voice", "声の高低の目印を出す")),
    h("details", {}, h("summary", {}, L("Hide the help, step by step", "少しずつ隠して覚える")), segmented(L("Show", "表示"), STAGES(), 1, (v) => { stage = v; draw(); }), h("p.note", {}, L("Choose what appears at the first step:", "最初の段階で表示するもの：")), boxes)];
}

/* ---------- 作る ---------- */
const work = { japanese: "", reading: "", english: "", chinese: "", list: [], for: "" };
const METHOD = () => ({ dictionary: L("sound dictionary", "発音辞書"), speech: L("English speech recognition", "英語の音声認識"), ai: L("your AI", "お手持ちのAI"), manual: L("typed in", "手入力") });
const ITEM = () => ({ phoneme: L("Sounds (estimated from a dictionary)", "音素の近さ（辞書からの推定）"), accent: L("High and low pitch", "日本語の高低アクセント"), rhythm: L("Beats and rhythm", "モーラと発話リズム"), intonation: L("Intonation of the whole phrase", "文章全体の抑揚"), recognition: L("Heard as Japanese", "日本語としての聞き取りやすさ"), readability: L("Easy to read as English (estimated)", "英単語の自然な読みやすさ（推定）") });
const MODE = () => [["standard", L("Standard Japanese", "標準的な日本語")], ["kodan", L("Kōdan performer", "講談師の語り口")]];
const mode = () => prefs.get("evalMode", "standard");
/** 選んだ基準での項目別の値。音声で測っていないものは null（未評価） */
const itemsOf = (c) => ({ phoneme: c.similarity ?? null, readability: c.readability ?? null, accent: null, rhythm: null, intonation: null, recognition: null, ...(c.measured?.[mode()] || {}) });

function viewCreate() {
  const results = h("div.results"), msg = h("p.note", { role: "status" });
  const say = (t) => { msg.textContent = t; };
  const inJa = h("input", { lang: "ja", value: work.japanese, placeholder: "例：またね", autocomplete: "off" });
  const inKana = h("input", { lang: "ja", value: work.reading, autocomplete: "off" });
  const inEn = h("input", { value: work.english }), inZh = h("input", { lang: "zh-Hant", value: work.chinese });
  const count = select([[10, "10"], [50, "50"], [100, "100"]], prefs.get("count", 10), (v) => prefs.set("count", Number(v)));
  const level = select([[1, L("Everyday English words only", "一般的な英単語だけ")], [2, L("Also names and “oh”, “hey”", "名前・間投詞も使う")], [3, L("Also words with a silent ending", "一部を読まない単語も使う")], [4, L("Also made-up spellings as a last resort", "最後の手段として補助表記も使う")]], prefs.get("level", 2), (v) => prefs.set("level", Number(v)));
  const accent = select([["en-US", L("American", "アメリカ")], ["en-GB", L("British", "イギリス")], ["en-AU", L("Australian", "オーストラリア")]], prefs.get("accent", "en-US"), (v) => prefs.set("accent", v));
  const sync = () => Object.assign(work, { japanese: inJa.value.trim(), reading: kanaOnly(inKana.value), english: inEn.value.trim(), chinese: inZh.value.trim() });

  async function prepare() {
    sync();
    if (!work.japanese) { inJa.focus(); say(L("Type some Japanese first.", "まず日本語を入れてください。")); return null; }
    const same = entries.find((e) => e.japanese === work.japanese);
    if (!work.reading) {
      if (same) inKana.value = same.reading;
      else if (isKana(work.japanese)) inKana.value = kanaOnly(work.japanese);
      else {
        say(L("Loading the Japanese reading dictionary (about 17 MB, first time only)…", "読みの辞書を読み込んでいます（約17MB、初回だけ）…"));
        try {
          const { readAloud } = await import("./reading.js"), r = await readAloud(work.japanese);
          inKana.value = r.kana;
          say(r.sure ? "" : L("Please check the reading. Some words weren't in the dictionary.", "読みを確かめてください。辞書にない言葉がありました。"));
        } catch { say(L("The reading dictionary couldn't be loaded. Type the reading in hiragana.", "読みの辞書を読み込めませんでした。読みをひらがなで入れてください。")); inKana.focus(); return null; }
      }
      sync();
    }
    if (!work.reading) { inKana.focus(); say(L("Type the reading in hiragana.", "読みをひらがなで入れてください。")); return null; }
    const key = work.japanese + "|" + work.reading;
    if (work.for !== key) {
      work.for = key; work.list = [];
      if (same) { inEn.value ||= same.englishMeaning; inZh.value ||= same.chineseMeaning; sync(); }
      // 音声テスト済みの候補があれば、その結果つきで並べる
      for (const c of starter?.tested?.[same?.id] || []) work.list.push({ ...c, method: "dictionary" });
    }
    return loadEngine(accent.value);
  }
  /** 候補を加える。同じ並びは1つにまとめ、見つけた方法を足す */
  function add(list) {
    let n = 0;
    for (const c of list) {
      const old = work.list.find((x) => guideKey(x.parts) === guideKey(c.parts));
      if (old) { old.times = (old.times || 1) + 1; old.spans ||= c.spans; continue; }
      work.list.push(c); n++;
    }
    work.list.sort((a, b) => rank(b) - rank(a));
    return n;
  }
  // 音声まで測った候補を先に、その中では合計点の順。残りは音素と読みやすさの順
  const rank = (c) => { const s = score(itemsOf(c), weights()); return (s.total ?? -100) * 10 + 30 * (c.similarity ?? 0) + 10 * (c.readability ?? 0); };
  function measured(text, method, { lexicon, matcher }) {
    const parts = parseGuide(text, lexicon), m = parts.length ? matcher.measure(parts, work.reading) : null;
    return parts.length ? { parts, spans: m?.spans || null, similarity: m?.similarity ?? null, readability: readability(parts, lexicon), method } : null;
  }
  const find = guarded(async () => {
    const eng = await prepare();
    if (!eng) return;
    const found = eng.matcher.search(work.reading, { count: Number(count.value), maxLevel: Number(level.value) });
    const n = add(found.map((c) => ({ parts: c.parts, spans: c.spans, similarity: c.similarity, readability: readability(c.parts, eng.lexicon), method: "dictionary" })));
    say(L(`Found ${found.length} readings, ${n} of them new.`, `${found.length}件見つかりました（新しいもの${n}件）。`));
    draw();
  });
  const listenEnglish = guarded(async (ev) => {
    const b = ev.currentTarget;
    const eng = await prepare();
    if (!eng) return;
    if (!sp.canRecognize) return say(noRecognition());
    if (!(await askSpeechNotice())) return;
    b.disabled = true;
    say(MIC_WAIT());
    const ready = () => say(L(`Say “${work.japanese}” in Japanese. It is being heard as English.`, `「${work.japanese}」と日本語で言ってください。英語として聞き取ります。`));
    try {
      const found = await sp.listen({ lang: accent.value, alternatives: 10, onReady: ready, onInterim: (t) => say("… " + t) }).result;
      const list = found.map((f) => measured(f.text, "speech", eng)).filter(Boolean);
      add(list);
      say(found.length ? L("Heard as English: ", "英語として聞こえた言葉：") + found.map((f) => f.text).join(" / ") : L("No English words were heard. Try again, or use Find English words.", "英語としては聞き取れませんでした。もう一度試すか、「英単語をさがす」を使ってください。"));
      draw();
    } finally { b.disabled = false; }
  });
  const dictate = guarded(async (ev) => {
    if (!sp.canRecognize) return say(noRecognition());
    if (!(await askSpeechNotice())) return;
    const b = ev.currentTarget || ev.target;
    b.disabled = true; say(MIC_WAIT());
    try { const f = await sp.listen({ lang: "ja-JP", onReady: () => say(L("Listening for Japanese…", "日本語を聞いています…")), onInterim: (t) => { inJa.value = t; } }).result; if (f[0]) { inJa.value = f[0].text; inKana.value = ""; say(""); } else say(L("Nothing was heard.", "聞き取れませんでした。")); } finally { b.disabled = false; }
  });
  const meanings = guarded(async () => {
    sync();
    if (!work.japanese) return say(L("Type some Japanese first.", "まず日本語を入れてください。"));
    say(L("Translating on this device…", "この端末の中で翻訳しています…"));
    const [en, zh] = [await sp.translate(work.japanese, "en").catch(() => null), await sp.translate(work.japanese, "zh-Hant").catch(() => null)];
    if (en) inEn.value = en;
    if (zh) inZh.value = zh;
    sync();
    say(en || zh ? L("Filled in. Check the meanings before you save.", "入れました。保存する前に確かめてください。") : L("This browser has no built-in translator. Type the meanings yourself.", "このブラウザには内蔵翻訳がありません。意味は手で入れてください。"));
  });

  const paste = h("textarea", { rows: 4, placeholder: "Key Me\nKim E", lang: "en" });
  const prompt = guarded(async () => {
    if (!(await prepare())) return;
    const n = count.value;
    const text = `Japanese phrase (sound only): ${work.reading}\n\nFind ${n} different sequences of real, common English words that, read aloud naturally by an American English speaker, sound as close as possible to this Japanese reading. Do NOT translate the meaning. The English does not need to make sense. Vary where the word boundaries fall. Avoid rude, sexual or violent words and words with two pronunciations (read, live). Write one sequence per line, words separated by spaces, with no numbering and no explanation.`;
    await navigator.clipboard.writeText(text);
    say(L("Copied. Paste it into your AI, then paste its answer below.", "コピーしました。お手持ちのAIに貼り付け、返ってきた答えを下の欄に貼ってください。"));
  });
  const addPasted = guarded(async () => {
    const eng = await prepare();
    if (!eng) return;
    const lines = paste.value.split(/\n/).map((l) => l.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim()).filter((l) => /[A-Za-z]/.test(l)).slice(0, 200);
    const n = add(lines.map((l) => measured(l, lines.length > 1 ? "ai" : "manual", eng)).filter(Boolean));
    paste.value = "";
    say(L(`Added ${n}.`, `${n}件を加えました。`)); draw();
  });

  const toEntry = (c, status) => makeEntry({ japanese: work.japanese, kana: work.japanese && isKana(work.japanese) ? kanaOnly(work.japanese) : (entries.find((e) => e.japanese === work.japanese)?.kana || work.reading), reading: work.reading, englishMeaning: work.english, chineseMeaning: work.chinese,
    parts: c.parts, spans: c.spans, scoreItems: itemsOf(c), evalMode: mode(), accentPattern: entries.find((e) => e.japanese === work.japanese && kanaOnly(e.reading) === work.reading)?.accentPattern, iterations: c.rounds || 0, audioCheck: c.audioCheck || null, ratings: c.ratings || [], listeningTests: c.listeningTests || [], method: c.method, status, source: "Dice Ski", id: c.entryId }, engine.lexicon);
  const saved = (c) => entries.find((e) => e.japanese === work.japanese && kanaOnly(e.reading) === work.reading && guideKey(e.parts) === guideKey(c.parts));
  const save = guarded(async (c, status) => {
    sync();
    const old = saved(c);
    if (status === "adopted") for (const e of entries) if (phraseKey(e) === work.japanese + "|" + work.reading && e.status === "adopted" && e.id !== old?.id) await store.saveEntry({ ...e, status: "candidate" });
    await store.saveEntry(old ? { ...old, status, englishMeaning: work.english || old.englishMeaning, chineseMeaning: work.chinese || old.chineseMeaning, ratings: c.ratings || old.ratings, listeningTests: c.listeningTests || old.listeningTests } : toEntry(c, status));
    await reload(); draw();
    toast(status === "adopted" ? L("Adopted. Learners will see this one.", "採用しました。練習画面に出ます。") : L("Saved as a candidate.", "候補として保存しました。"));
  });
  async function blindTest() {
    const pool = work.list.slice(0, 8);
    if (!pool.length) return;
    const c = pool[Math.floor(Math.random() * pool.length)], input = h("input", { lang: "ja", autocomplete: "off" }), out = h("p", { "aria-live": "polite" });
    const heardVoice = {};
    const play = guarded(async () => { const r = await sayEnglish(c.parts); if (r) heardVoice.name = r.voice; });
    const d = h("dialog", {}, h("h2", {}, L("Listening test", "聞き取りテスト")), h("p", {}, L("An English voice reads one of the top 8 candidates. Which one is hidden. Type what you hear, in hiragana.", "上位8件のどれか1つを、英語の声が読みます。どれかは隠してあります。聞こえたとおりに、ひらがなで書いてください。")),
      button(L("Play", "再生"), play, ".primary"), field(L("What you heard", "聞こえた言葉"), input), out,
      h("div.row", {}, button(L("Show the answer", "答え合わせ"), () => {
        const heard = kanaOnly(input.value);
        if (!heard) { out.textContent = L("Type what you heard first.", "先に、聞こえた言葉を書いてください。"); return; }
        const rate = moraErrorRate(work.reading, heard);
        (c.listeningTests ||= []).push({ heard, mer: rate, voice: heardVoice.name || "", at: new Date().toISOString() });
        out.replaceChildren(guideView(c.parts, { tag: "span" }), " ", L(`${percent(Math.max(0, 1 - rate))} of the sounds matched.`, `音の一致は${percent(Math.max(0, 1 - rate))}です。`));
        draw();
      }), button(L("Close", "閉じる"), () => d.close())));
    document.body.append(d); d.showModal(); d.addEventListener("close", () => { sp.stopAudio(); d.remove(); });
    play();
  }
  function row(c, i) {
    const items = itemsOf(c), s = score(items, weights()), old = saved(c);
    const rating = c.ratings?.at(-1)?.value;
    return h("li", {}, h("div.main", {}, guideView(c.parts, { tag: "span" }),
      h("div.row", {}, button(L("English voice", "英語の声"), guarded(() => sayEnglish(c.parts)), ".small"),
        button(L("Compare", "聞き比べ"), guarded(async () => { if (await sp.speak(work.japanese, { voiceURI: voicePref("ja-JP") })) await sayEnglish(c.parts); }), ".small"),
        button(old?.status === "adopted" ? L("Adopted", "採用中") : L("Adopt", "採用する"), () => save(c, "adopted"), ".small" + (old?.status === "adopted" ? ".on" : ""), { "aria-pressed": String(old?.status === "adopted") }),
        button(old ? L("Saved", "保存済み") : L("Save", "保存"), () => save(c, "candidate"), ".small", { disabled: !!old }))),
    h("div.sub", {}, h("span", {}, c.similarity == null ? L("Sound match: not measured", "音の近さ：未評価") : L("Sound match ", "音の近さ ") + percent(c.similarity)),
      h("span", {}, c.audioCheck ? L(`Heard exactly by software: ${c.audioCheck.exact} of ${c.audioCheck.voices} voices`, `音声認識が正確に聞き取り：${c.audioCheck.voices}人中${c.audioCheck.exact}人`) : L("Audio test: not done", "音声テスト：未評価")),
      c.listeningTests?.length ? h("span", {}, L(`Listening tests: ${c.listeningTests.length}`, `聞き取りテスト：${c.listeningTests.length}回`)) : null,
      h("span", {}, L("From ", "出どころ：") + METHOD()[c.method]),
      h("span.stars", { role: "group", "aria-label": L("How close does it sound?", "どれくらい近く聞こえますか") }, [1, 2, 3, 4, 5].map((v) => button(v <= (rating || 0) ? "★" : "☆", guarded(async () => {
        (c.ratings ||= []).push({ value: v, at: new Date().toISOString() });
        const o = saved(c);
        if (o) { await store.saveEntry({ ...o, ratings: [...o.ratings, c.ratings.at(-1)] }); await reload(); }
        draw();
      }), ".star", { "aria-label": L(`${v} of 5`, `5点中${v}点`) })))),
    h("details", {}, h("summary", {}, s.total != null ? L(`Experimental score ${s.total.toFixed(0)} of 100`, `実験的な合計 ${s.total.toFixed(0)}点／100点`) : L(`Measured so far: ${s.points.toFixed(0)} of ${s.measured} points`, `測定できた分：${s.measured}点中 ${s.points.toFixed(0)}点`)),
      h("dl", {}, SCORE_ITEMS.flatMap((k) => [h("dt", {}, ITEM()[k]), h("dd", {}, items[k] == null ? L("Not measured", "未評価") : `${(items[k] * weights()[k]).toFixed(1)} / ${weights()[k]}`)])),
      mode() === "kodan" && !c.measured?.kodan && h("p.note", {}, L("Kōdan scoring needs the performer's own recording. Nothing has been measured yet.", "講談師の語り口での評価には、ご本人の録音が必要です。まだ測定していません。")),
      c.history?.length > 1 && h("p.note", {}, L(`Search: ${Math.round(c.history[0].best)} points at the start, ${Math.round(c.history.at(-1).best)} after ${c.rounds} rounds and ${c.tested} word sequences.`, `反復探索：開始時${Math.round(c.history[0].best)}点 → ${c.rounds}回・${c.tested}通りを試して${Math.round(c.history.at(-1).best)}点`)),
      c.audioCheck?.heard && h("p.note", { lang: "ja" }, L("Heard as: ", "聞こえ方："), c.audioCheck.heard.map((x) => x || "—").join("、"))));
  }
  function draw() {
    if (!work.list.length) return results.replaceChildren();
    results.replaceChildren(segmented(L("Compare with", "評価の基準"), MODE(), mode(), (v) => { prefs.set("evalMode", v); add([]); draw(); }), h("div.row.spread", {}, h("h2", {}, L(`Candidates for ${work.japanese}`, `「${work.japanese}」の候補`)), button(L("Listening test", "聞き取りテスト"), guarded(blindTest))), h("ol.cands", {}, work.list.slice(0, 100).map(row)));
  }
  inJa.addEventListener("input", () => { inKana.value = ""; inEn.value = ""; inZh.value = ""; });
  if (work.list.length && !engine) work.list = [];
  draw();
  return [h("h1", {}, L("Create a sound guide", "空耳英単語を作る")),
    h("section.form", {}, field(L("Japanese", "日本語"), h("div.join", {}, inJa, button(L("Speak", "話す"), dictate))),
      field(L("Reading, as pronounced", "読み（発音どおり）"), inKana, L("Filled in for you. Write particles as they sound: わ, not は.", "自動で入ります。助詞は音のとおり「わ」「え」と書きます。")),
      h("div.cols", {}, field(L("English meaning", "英語訳"), inEn), field(L("Chinese meaning", "中国語訳"), inZh)), button(L("Translate on this device", "この端末で翻訳"), meanings, ".plain"),
      h("div.cols.three", {}, field(L("How many", "候補の数"), count), field(L("Words allowed", "使う単語"), level), field(L("Accent", "英語の種類"), accent)),
      h("div.row", {}, button(L("Find English words", "英単語をさがす"), find, ".primary.large"), button(L("Say it, hear it as English", "日本語で言い、英語として聞き取る"), listenEnglish, ".large")),
      h("details", {}, h("summary", {}, L("Add your own, or ask your AI", "自分で考える・お手持ちのAIに聞く")), button(L("Copy a prompt for your AI", "AIへの質問文をコピー"), prompt), field(L("One reading per line", "1行に1つ"), paste, L("word(st) marks letters to skip; {ryo} marks a made-up spelling.", "word(st) は読まない部分、{ryo} は補助表記です。")), button(L("Add these", "加える"), addPasted)),
      msg), results];
}

/* ---------- 辞書 ---------- */
const dictState = { q: "", sort: "updated", status: "" };
const STATUS = () => ({ candidate: L("Candidate", "候補"), adopted: L("Adopted", "採用"), rejected: L("Rejected", "不採用") });
function download(name, text, type) {
  const a = h("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
const stamp = () => new Date().toISOString().slice(0, 10);
function viewDictionary() {
  const body = h("ul.dict");
  const draw = () => {
    const q = toHiragana(dictState.q.toLowerCase());
    const by = { updated: (a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""), match: (a, b) => (b.scoreItems.phoneme ?? -1) - (a.scoreItems.phoneme ?? -1), audio: (a, b) => (a.audioCheck?.mer ?? 9) - (b.audioCheck?.mer ?? 9), rating: (a, b) => (averageRating(b) ?? -1) - (averageRating(a) ?? -1), kana: (a, b) => a.reading.localeCompare(b.reading, "ja") }[dictState.sort];
    const list = entries.filter((e) => (!dictState.status || e.status === dictState.status) && (!q || toHiragana([e.japanese, e.kana, e.reading, e.soundGuide, e.englishMeaning, e.chineseMeaning].join(" ").toLowerCase()).includes(q))).sort(by);
    body.replaceChildren(...(list.length ? list.map(item) : [h("li", {}, L("No entries match. Clear the search, or create a phrase.", "当てはまるものがありません。検索を消すか、フレーズを作ってください。"))]));
  };
  function item(e) {
    const edit = h("details", {}, h("summary", {}, L("Edit", "編集")));
    edit.addEventListener("toggle", () => { if (edit.open && edit.children.length === 1) edit.append(editor(e)); });
    return h("li", {}, h("div.main", {}, guideView(e.parts, { tag: "span" }), h("span", {}, ja(e.japanese, "b"), " ", e.englishMeaning)),
      h("div.sub", {}, h("span", {}, STATUS()[e.status]), h("span", {}, e.humanVerified ? L("Checked by supervisor", "監修済み") : L("Not checked by a person", "未監修")), h("span", {}, e.level ? L("Level ", "レベル") + e.level : L("Level unknown", "レベル不明")),
        h("span", {}, e.scoreItems.phoneme == null ? L("Sound match: not measured", "音の近さ：未評価") : L("Sound match ", "音の近さ ") + percent(e.scoreItems.phoneme)), h("span", {}, L("Version ", "版 ") + e.version)), edit);
  }
  function editor(e) {
    const f = { japanese: h("input", { lang: "ja", value: e.japanese }), kana: h("input", { lang: "ja", value: e.kana }), reading: h("input", { lang: "ja", value: e.reading }), soundGuide: h("input", { value: e.soundGuide }), englishMeaning: h("input", { value: e.englishMeaning }), chineseMeaning: h("input", { value: e.chineseMeaning }), source: h("input", { value: e.source }), rights: h("input", { value: e.rights }) };
    const label = { japanese: L("Japanese", "日本語"), kana: L("Hiragana", "ひらがな"), reading: L("Reading, as pronounced", "読み（発音どおり）"), soundGuide: L("Sound guide", "空耳英単語"), englishMeaning: L("English meaning", "英語訳"), chineseMeaning: L("Chinese meaning", "中国語訳"), source: L("Source", "出典"), rights: L("Usage rights", "利用権限") };
    const status = select(Object.entries(STATUS()), e.status), verified = h("input", { type: "checkbox", checked: e.humanVerified });
    const file = h("input", { type: "file", accept: "audio/*", hidden: true, onchange: guarded(async () => { const x = file.files[0]; if (!x) return; await store.saveAudio(e.id, x, x.name); toast(L("Model recording saved on this device.", "お手本の録音を、この端末に保存しました。")); }) });
    let rec = null;
    return h("div.form", {}, h("div.cols", {}, Object.entries(f).map(([k, i]) => field(label[k], i))), h("div.row", {}, field(L("Status", "状態"), status), h("label", {}, verified, L("Checked by our supervisor", "監修済みにする"))),
      h("div.row", {}, button(L("Save changes", "変更を保存"), guarded(async () => {
        const v = Object.fromEntries(Object.entries(f).map(([k, i]) => [k, i.value.trim()]));
        if (!v.japanese || !v.soundGuide || !kanaOnly(v.reading)) return toast(L("Japanese, reading and sound guide are required.", "日本語・読み・空耳英単語は必要です。"));
        const { lexicon, matcher } = await loadEngine();
        const changed = v.soundGuide !== e.soundGuide || kanaOnly(v.reading) !== kanaOnly(e.reading);
        const m = changed ? matcher.measure(v.soundGuide, v.reading) : null;
        // 音が変わったら、前の測定結果は使えないので消す
        const next = makeEntry({ ...e, ...v, parts: null, romaji: kanaOnly(v.reading) === kanaOnly(e.reading) ? e.romaji : "", reading: kanaOnly(v.reading), status: status.value, humanVerified: verified.checked, ...(changed ? { spans: m?.spans || null, englishPhones: null, scoreItems: { phoneme: m?.similarity ?? null, readability: readability(parseGuide(v.soundGuide, lexicon), lexicon) }, audioCheck: null, ratings: [], listeningTests: [], method: "manual" } : {}) }, lexicon);
        await store.saveEntry(next); await reload(); draw(); toast(L("Saved.", "保存しました。"));
      }), ".primary"),
      button(L("Upload a model recording", "お手本の音声を選ぶ"), () => file.click()), file,
      sp.canRecord && button(L("Record a model", "お手本を録音"), guarded(async (ev) => {
        const b = ev.currentTarget;
        if (rec) return rec.stop();
        rec = await sp.record(); b.textContent = L("Stop recording", "録音を止める");
        const blob = await rec.stopped; rec = null; b.textContent = L("Record a model", "お手本を録音");
        await store.saveAudio(e.id, blob, "recording"); toast(L("Model recording saved on this device.", "お手本の録音を、この端末に保存しました。"));
      })),
      button(L("Remove the recording", "録音を消す"), guarded(async () => { if (!(await store.getAudio(e.id))) return toast(L("There is no recording to remove.", "録音はありません。")); if (!confirm(L("Remove the model recording?", "お手本の録音を消しますか？"))) return; await store.deleteAudio(e.id); toast(L("Removed.", "消しました。")); })),
      e.history?.length ? button(L("Restore the previous version", "1つ前の版に戻す"), guarded(async () => { const prev = e.history.at(-1); await store.saveEntry({ ...prev, history: e.history }); await reload(); draw(); toast(L("Restored.", "戻しました。")); })) : null,
      button(L("Delete", "削除"), guarded(async () => { if (!confirm(L(`Delete “${e.soundGuide}”? This can't be undone.`, `「${e.soundGuide}」を削除しますか？元に戻せません。`))) return; await store.deleteEntry(e.id); if (/^jp-/.test(e.id)) prefs.set("removedStarters", [...prefs.get("removedStarters", []), e.id]); await reload(); draw(); }), ".danger")));
  }
  const file = h("input", { type: "file", accept: ".json,.csv", hidden: true, onchange: guarded(async () => {
    const x = file.files[0]; file.value = "";
    if (!x) return;
    const { lexicon } = await loadEngine();
    let list;
    try { list = (/\.csv$/i.test(x.name) ? fromCsv : fromJson)(await x.text(), lexicon); } catch (err) { console.warn(err); return toast(L("That file isn't an Dice Ski dictionary.", "Dice Skiの辞書ファイルではないようです。")); }
    const clash = list.filter((e) => entries.some((o) => o.id === e.id)).length;
    if (clash && !confirm(L(`${clash} entries already exist. Replace them? Their current versions stay in the history.`, `${clash}件は、すでにあります。置きかえますか？今の内容は履歴に残ります。`))) return;
    for (const e of list) {
      const m = e.scoreItems.phoneme == null || !e.spans ? (await loadEngine()).matcher.measure(e.parts, e.reading) : null;
      await store.saveEntry({ ...e, spans: e.spans || m?.spans || null, scoreItems: { ...e.scoreItems, phoneme: e.scoreItems.phoneme ?? m?.similarity ?? null, readability: e.scoreItems.readability ?? readability(e.parts, lexicon) } });
    }
    await reload(); draw(); toast(L(`Loaded ${list.length} entries.`, `${list.length}件を読み込みました。`));
  }) });
  draw();
  return [h("h1", {}, L("Dictionary", "空耳辞書")),
    h("div.tools", {}, field(L("Search", "検索"), h("input", { type: "search", value: dictState.q, oninput: (ev) => { dictState.q = ev.target.value; draw(); } })),
      field(L("Sort by", "並び順"), select([["updated", L("Newest", "新しい順")], ["match", L("Sound match", "音の近さ")], ["audio", L("Audio test", "音声テスト")], ["rating", L("Rating", "評価")], ["kana", L("Japanese order", "五十音")]], dictState.sort, (v) => { dictState.sort = v; draw(); })),
      field(L("Status", "状態"), select([["", L("All", "すべて")], ...Object.entries(STATUS())], dictState.status, (v) => { dictState.status = v; draw(); }))),
    h("div.row", {}, button(L("Save as CSV", "CSVで保存"), () => download(`dice-ski_${stamp()}.csv`, toCsv(entries), "text/csv")), button(L("Back up as JSON", "JSONでバックアップ"), guarded(async () => download(`dice-ski_${stamp()}.json`, toJson(entries, await store.allAttempts()), "application/json"))), button(L("Load CSV or JSON", "CSV・JSONを読み込む"), () => file.click()), file),
    h("p.note", {}, L("Everything is stored in this browser only. Back it up before clearing browser data. Recordings aren't included in backups.", "データはこのブラウザの中だけにあります。閲覧データを消す前にバックアップしてください。録音はバックアップに含まれません。")), body];
}

/* ---------- 設定と説明 ---------- */
const weights = () => ({ ...DEFAULT_WEIGHTS, ...prefs.get("weights", {}) });
function voicePicker(code, label) {
  const list = sp.voicesFor(code);
  return field(label, list.length ? select(list.map((v) => [v.voiceURI, v.name]), voicePref(code), (v) => prefs.set("voice." + code, v)) : h("p.note", {}, L("No voice on this device", "この端末に音声がありません")));
}
async function viewSettings() {
  const attempts = await store.allAttempts(), checks = attempts.filter((a) => a.type === "check" && a.mer != null);
  const voicesBox = h("div.cols");
  const drawVoices = () => voicesBox.replaceChildren(voicePicker("ja-JP", L("Japanese voice", "日本語の声")), voicePicker("en-US", L("American voice", "アメリカ英語の声")), voicePicker("en-GB", L("British voice", "イギリス英語の声")), voicePicker("en-AU", L("Australian voice", "オーストラリア英語の声")),
    field(L("English reading speed", "英語の読む速さ"), select([0.5, 0.75, 1, 1.25].map((v) => [v, v + "×"]), prefs.get("englishRate", 1), (v) => prefs.set("englishRate", Number(v)))));
  drawVoices(); sp.onVoices(drawVoices);
  const total = h("b");
  const sum = () => { total.textContent = Object.values(weights()).reduce((a, b) => a + b, 0); };
  sum();
  const toolBox = h("input", { type: "checkbox", checked: toolsOn(), onchange: (ev) => { prefs.set("tools", ev.target.checked); document.querySelectorAll("nav a.tool").forEach((a) => { a.hidden = !ev.target.checked; }); } });
  const yes = L("Available", "使えます"), no = L("Not in this browser", "このブラウザでは使えません");
  return [h("h1", {}, L("Settings and about", "設定と説明")),
    h("section", {}, h("h2", {}, L("Voices", "声")), voicesBox),
    h("section", {}, h("h2", {}, L("Your practice", "練習の記録")), h("p", {}, L(`Recorded: ${attempts.filter((a) => a.type === "record").length}. Checked with speech recognition: ${checks.length}.`, `録音した回数：${attempts.filter((a) => a.type === "record").length}回。音声認識で試した回数：${checks.length}回。`), checks.length ? L(` Average match: ${percent(1 - checks.reduce((a, c) => a + Math.min(1, c.mer), 0) / checks.length)}.`, `音の一致の平均：${percent(1 - checks.reduce((a, c) => a + Math.min(1, c.mer), 0) / checks.length)}。`) : "")),
    h("section", {}, h("h2", {}, L("This browser", "このブラウザで使えること")), h("dl", {}, h("dt", {}, L("Read aloud", "読み上げ")), h("dd", {}, sp.canSpeak ? yes : no), h("dt", {}, L("Speech recognition", "音声認識")), h("dd", {}, sp.canRecognize ? yes : no), h("dt", {}, L("Recording", "録音")), h("dd", {}, sp.canRecord ? yes : no), h("dt", {}, L("Built-in translation", "内蔵翻訳")), h("dd", {}, "Translator" in window ? yes : no))),
    h("section", {}, h("h2", {}, L("For people who make phrases", "教材を作る人へ")), h("label.agree", {}, toolBox, L("Show Create and Dictionary in the menu", "メニューに「作る」と「辞書」を出す"))),
    h("section", {}, h("h2", {}, L("Score weights", "採点の配点")), h("div.cols.three", {}, SCORE_ITEMS.map((k) => field(ITEM()[k], h("input", { type: "number", min: 0, max: 100, value: weights()[k], onchange: (ev) => { prefs.set("weights", { ...weights(), [k]: Math.max(0, Math.min(100, Number(ev.target.value) || 0)) }); sum(); } })))), h("p.note", {}, L("Total: ", "合計："), total)),
    h("section", {}, h("h2", {}, L("Test it with people", "人で確かめる")), h("p", {}, L("Record a first reading by an English speaker, and have a Japanese speaker write what they hear.", "英語話者の初見の音読を録音し、日本語話者に聞き取ってもらいます。")), h("div.row", {}, h("a.btn", { href: "#/test" }, L("Open the test", "検証ページを開く")))),
    h("section", {}, h("h2", {}, L("Where your data goes", "データの行き先")), h("ul", {}, [
      L("Phrases, ratings, practice history and recordings stay in this browser.", "フレーズ・評価・練習の記録・録音は、このブラウザの中だけにあります。"),
      L("Speech recognition is done by your browser. In Chrome, the audio goes to Google.", "音声認識はブラウザの機能です。Chromeでは音声がGoogleへ送られます。"),
      L("Some device voices are read by the browser maker's servers, which receive the text being read.", "端末の声によっては、読み上げる文字がブラウザの提供元へ送られます。"),
      L("For kanji, a reading dictionary is downloaded from jsDelivr. Your text isn't sent.", "漢字の読みには、jsDelivrから辞書を読み込みます。入力した文は送りません。")].map((t) => h("li", {}, t)))),
    h("section", {}, h("h2", {}, L("Not ready yet", "まだできないこと")), h("ul", {}, [
      L("Measuring pitch, rhythm and recognition for phrases you make yourself. They show as not measured.", "自分で作ったフレーズのアクセント・リズム・抑揚・聞き取りの測定（「未評価」と表示します）"),
      L("Running the automatic search inside the page. It runs on a computer, and the results are loaded here.", "ページ内での反復探索（手元のパソコンで動かし、結果だけをここに取り込みます）"),
      L("Scoring against a kōdan performer, until a recording is provided", "講談師の語り口での評価（ご本人の録音を待っています）"),
      L("Scripts, PDF, Word and PowerPoint files, long recordings and kōdan mode", "台本・PDF・Word・PowerPoint・長い録音の読み込みと、講談モード"),
      L("Classroom research tools", "教育研究用の比較実験")].map((t) => h("li", {}, t)))),
    h("section", {}, h("h2", {}, L("Credits", "制作")), h("p", {}, L("Created and supervised by ", "開発・監修："), h("span", { translate: "no" }, L("Kyokudo Minamifuji", "旭堂南不二"))), h("p", {}, h("a", { href: BASE + "LICENSES.txt" }, L("Dictionaries and licences", "使用した辞書とライセンス"))))];
}

async function viewTest() {
  const { viewFieldTest } = await import("./fieldtest.js");
  return viewFieldTest({ h, button, field, select, guideView, L, sp, guarded, download, toast, lessons, version: starter?.version || "", leave: (f) => { leave = f; } });
}

/* ---------- 画面の切り替え ---------- */
let leave = null, turnNo = 0;
/** 教材を作る道具は、学ぶ人の邪魔にならないように隠しておく。日本語表示では初めから出す */
const toolsOn = () => prefs.get("tools", lang === "ja");
async function route() {
  leave?.(); leave = null; sp.stopAudio();
  const my = ++turnNo, [, name = "", id] = location.hash.split("/");
  const view = { "": viewHome, practice: viewPractice, create: viewCreate, dictionary: viewDictionary, settings: viewSettings, test: viewTest, finish: viewFinish }[name] || viewHome;
  const nodes = await view(id && decodeURIComponent(id));
  if (my !== turnNo) return;
  const main = $("#main");
  main.className = "v-" + (name || "home");
  main.replaceChildren(...nodes.filter(Boolean));
  document.querySelectorAll("nav a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#/" + (["practice", "finish", "test"].includes(name) ? "" : name)));
  document.querySelectorAll("nav a.tool").forEach((a) => { a.hidden = !toolsOn(); });
  window.scrollTo(0, 0);
}
function shell() {
  document.documentElement.lang = lang;
  const names = { "#/": L("Phrases", "フレーズ"), "#/create": L("Create", "作る"), "#/dictionary": L("Dictionary", "辞書"), "#/settings": L("About", "設定と説明") };
  document.querySelectorAll("nav a").forEach((a) => { a.textContent = names[a.getAttribute("href")]; });
  $("#lang").textContent = lang === "ja" ? "English" : "日本語";
  $("#lang").lang = lang === "ja" ? "en" : "ja";
}
$("#lang").addEventListener("click", () => { lang = lang === "ja" ? "en" : "ja"; prefs.set("lang", lang); shell(); route(); });
window.addEventListener("hashchange", () => route().catch(problem));
shell();
try { await store.adoptOldData(); await seed(); await reload(); } catch (e) {
  console.warn(e);
  // 保存が使えない環境（一部のプライベートブラウズ）でも、練習だけはできるようにする
  if (starter) { entries = starter.entries; toast(L("This browser isn't saving data, so changes won't be kept.", "このブラウザではデータを保存できません。変更は残りません。")); } else problem(e);
}
await route().catch(problem);
