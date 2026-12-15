// 音声まわり（読み上げ・聞き取り・録音）。ブラウザの機能だけを使い、Dice Ski のサーバーには音声を送らない。
export const canSpeak = "speechSynthesis" in window;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canRecognize = !!SR;
export const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

let voices = [];
const listeners = new Set();
const refresh = () => { voices = canSpeak ? speechSynthesis.getVoices() : []; listeners.forEach((f) => f()); };
if (canSpeak) { refresh(); speechSynthesis.addEventListener?.("voiceschanged", refresh); }
export const onVoices = (f) => listeners.add(f);
const norm = (l) => String(l).replace("_", "-").toLowerCase();
export const voicesFor = (lang) => voices.filter((v) => norm(v.lang).startsWith(norm(lang)));

let current = null;
export function stopAudio() {
  if (canSpeak) speechSynthesis.cancel();
  current?.();
  current = null;
}
const lengths = new Map(); // 前回の読み上げにかかった時間（発音中の表示に使う）
/** 読み上げ。終わると実際にかかった秒数を返す。止められたら null */
export function speak(text, { lang = "ja-JP", rate = 1, voiceURI = "", onStart } = {}) {
  stopAudio();
  return new Promise((ok, ng) => {
    if (!canSpeak) return ng(new Error("no-speech-synthesis"));
    const list = voicesFor(lang);
    const voice = list.find((v) => v.voiceURI === voiceURI) || list[0];
    if (!voice && voices.length) return ng(new Error("no-voice"));
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = rate;
    if (voice) u.voice = voice;
    const key = [lang, voice?.voiceURI, rate, text].join("|");
    let t0 = performance.now(), done = false;
    const end = (v) => { if (done) return; done = true; current = null; ok(v); };
    u.onstart = () => { t0 = performance.now(); onStart?.(lengths.get(key) ?? null); };
    u.onend = () => { const s = (performance.now() - t0) / 1000; lengths.set(key, s); end({ seconds: s, voice: voice?.name || "" }); };
    u.onerror = (e) => (["canceled", "interrupted"].includes(e.error) ? end(null) : ng(new Error(e.error)));
    current = () => end(null);
    speechSynthesis.speak(u);
  });
}
export function playBlob(blob, { rate = 1, onStart } = {}) {
  stopAudio();
  return new Promise((ok, ng) => {
    const a = new Audio(URL.createObjectURL(blob));
    const end = (v) => { URL.revokeObjectURL(a.src); current = null; ok(v); };
    a.playbackRate = rate;
    a.onplaying = () => onStart?.(isFinite(a.duration) ? a.duration / rate : null);
    a.onended = () => end({ seconds: a.duration / rate });
    a.onerror = () => ng(new Error("audio"));
    current = () => { a.pause(); end(null); };
    a.play().catch(ng);
  });
}

/** 1回だけ聞き取る。{result: Promise<[{text, confidence}]>, stop()} */
export function listen({ lang, alternatives = 5, onInterim, onReady } = {}) {
  const r = new SR();
  Object.assign(r, { lang, maxAlternatives: alternatives, interimResults: true, continuous: false });
  const result = new Promise((ok, ng) => {
    let found = [];
    r.onaudiostart = () => onReady?.(); // マイクの許可が出て、実際に聞き始めたとき
    r.onresult = (e) => {
      const res = e.results[e.results.length - 1];
      if (res.isFinal) found = [...res].map((a) => ({ text: a.transcript.trim(), confidence: a.confidence || null })).filter((a) => a.text);
      else onInterim?.(res[0].transcript);
    };
    r.onerror = (e) => (e.error === "no-speech" || e.error === "aborted" ? ok([]) : ng(new Error(e.error)));
    r.onend = () => ok(found);
  });
  r.start();
  return { result, stop: () => r.stop() };
}

/** 録音を始める。stop() で止まり、stopped が録音データになる */
export async function record() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream), chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const blob = new Promise((ok) => { rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); ok(new Blob(chunks, { type: rec.mimeType })); }; });
  rec.start();
  return { stop() { if (rec.state !== "inactive") rec.stop(); }, stopped: blob };
}

/** Chrome内蔵の翻訳（無料・端末内）。使えなければ null */
export async function translate(text, to) {
  if (!("Translator" in window)) return null;
  const opt = { sourceLanguage: "ja", targetLanguage: to };
  if ((await Translator.availability(opt)) === "unavailable") return null;
  const t = await Translator.create(opt);
  return (await t.translate(text)).trim();
}
