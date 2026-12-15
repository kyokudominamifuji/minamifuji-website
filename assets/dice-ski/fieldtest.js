// 人による検証：英語話者の初見の音読 → 日本語話者の聞き取り。
// 音声はサーバーに送らない。読み手が保存したファイルを、聞き手に手渡して開いてもらう。
import { kanaOnly, moraErrorRate } from "./japanese.js";
import { spokenGuide } from "./guide.js";

const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toBase64 = (blob) => new Promise((ok, ng) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => ng(r.error); r.readAsDataURL(blob); });
const fromBase64 = (s, type) => new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], { type });
const average = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

/** 条件ごとのまとめ。heard が空のものは「聞き取れなかった」＝誤り率1 */
export function summarise(items) {
  const out = {};
  for (const x of items) {
    const g = (out[x.condition] ||= { n: 0, exact: 0, mers: [] });
    g.n++; g.mers.push(x.mer); g.exact += x.mer === 0 ? 1 : 0;
  }
  return Object.fromEntries(Object.entries(out).map(([k, g]) => [k, { n: g.n, exact: g.exact, accuracy: 1 - average(g.mers) }]));
}

export function viewFieldTest(ui) {
  const { h, button, field, select, guideView, L, sp, guarded, download, toast, lessons, version, leave } = ui;
  const box = h("div.form");
  let rec = null;
  leave(() => { rec?.stop(); sp.stopAudio(); });
  const show = (...n) => box.replaceChildren(...n.flat().filter(Boolean));

  function start() {
    const agree = h("input", { type: "checkbox" }), from = h("input", { placeholder: L("For example: Ohio, USA", "例：アメリカ・オハイオ州") });
    const studied = select([["none", L("Never studied Japanese", "日本語を学んだことがない")], ["some", L("Studied a little", "少し学んだ")], ["more", L("Studied a lot", "かなり学んだ")]], "none");
    const design = select([["guide", L("Dice Ski only", "Dice Skiだけ")], ["mixed", L("Half Dice Ski, half romaji", "半分はDice Ski、半分はローマ字")]], "guide");
    const size = select([[5, "5"], [10, "10"], [20, "20"]], 10);
    const file = h("input", { type: "file", accept: ".json", hidden: true, onchange: guarded(async () => {
      let d; try { d = JSON.parse(await file.files[0].text()); } catch { d = null; }
      if (d?.format !== "dice-ski-reading-test" || !Array.isArray(d.items)) return toast(L("That file isn't an Dice Ski reading test.", "Dice Skiの音読テストのファイルではないようです。"));
      listenTo(d);
    }) });
    show(h("section.form", {}, h("h2", {}, L("Read aloud (English speakers)", "読む人（英語話者）")),
      h("p", {}, L("You will see ordinary English words. Read them aloud once, the way you normally would. You won't hear any Japanese first.", "ふつうの英単語が出ます。いつもの読み方で、1回だけ声に出して読んでください。日本語のお手本は流れません。")),
      h("div.cols", {}, field(L("Where your English is from (optional)", "英語の出身地（書かなくてもよい）"), from), field(L("Your Japanese", "日本語の経験"), studied), field(L("What to read", "読むもの"), design), field(L("How many", "数"), size)),
      h("label.agree", {}, agree, h("span", {}, L("I agree that my voice will be recorded and that I will give the file to the person running this test. I can stop at any time. My name isn't recorded.", "声が録音され、そのファイルを実施者に渡すことに同意します。いつでもやめられます。名前は記録されません。"))),
      button(L("Start reading", "読み始める"), () => {
        if (!sp.canRecord) return toast(L("This browser can't record sound.", "このブラウザは録音に対応していません。"));
        if (!agree.checked) { agree.focus(); return toast(L("Tick the box to agree first.", "先に、同意の欄にチェックを入れてください。")); }
        read({ from: from.value.trim().slice(0, 80), japanese: studied.value }, design.value, Number(size.value));
      }, ".primary.large")),
    h("section.form", {}, h("h2", {}, L("Listen (Japanese speakers)", "聞く人（日本語話者）")), h("p", {}, L("Open a reading file and write what you hear. The order is shuffled and the answers are hidden.", "音読のファイルを開き、聞こえたとおりに書いてください。順番はばらばらで、答えは隠してあります。")), h("div.row", {}, button(L("Open a reading file", "音読のファイルを開く"), () => file.click()), file)));
  }

  function read(reader, design, size) {
    const id = "R-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const order = shuffle(lessons()).slice(0, size).map((e, i) => ({ e, condition: design === "mixed" && i % 2 ? "romaji" : "guide" }));
    const items = [], list = shuffle(order);
    const next = () => {
      const k = items.length;
      if (k === list.length) return finish();
      const { e, condition } = list[k], shown = performance.now();
      let latency = null;
      const b = button(L("Record", "録音する"), guarded(async () => {
        if (rec) { rec.stop(); return; }
        latency = (performance.now() - shown) / 1000;
        rec = await sp.record(); b.textContent = L("Stop", "止める"); b.classList.add("rec");
        const limit = setTimeout(() => rec?.stop(), 15000), blob = await rec.stopped;
        clearTimeout(limit); rec = null;
        items.push({ phrase: e.id, japanese: e.japanese, reading: e.reading, condition, shown: condition === "guide" ? spokenGuide(e.parts) : e.romaji, order: k + 1, secondsBeforeReading: Math.round(latency * 10) / 10, type: blob.type, audio: await toBase64(blob) });
        next();
      }), ".primary.large.turn");
      show(h("p.note", {}, `${k + 1} / ${list.length}`), condition === "guide" ? guideView(e.parts, { big: true }) : h("p.guide.big", { lang: "ja-Latn", "data-size": e.romaji.length > 22 ? "l" : e.romaji.length > 10 ? "m" : "s" }, e.romaji), b);
      b.focus();
    };
    const finish = () => {
      const data = { format: "dice-ski-reading-test", formatVersion: 1, reader: id, readerInfo: reader, design, consent: true, dictionaryVersion: version, at: new Date().toISOString(), items };
      show(h("h2", {}, L("Thank you. Save the file now.", "ありがとうございました。ファイルを保存してください。")), h("p", {}, L(`Your reader number is ${id}. The recordings exist only on this screen until you save them.`, `あなたの番号は${id}です。保存するまで、録音はこの画面にしかありません。`)),
        h("div.row", {}, button(L("Save the reading file", "音読のファイルを保存"), () => download(`dice-ski_reading_${id}.json`, JSON.stringify(data), "application/json"), ".primary.large"), button(L("Back", "戻る"), start)));
    };
    next();
  }

  function listenTo(data) {
    const listener = "L-" + Math.random().toString(36).slice(2, 8).toUpperCase(), list = shuffle(data.items), done = [];
    const next = () => {
      if (done.length === list.length) return results();
      const x = list[done.length], input = h("input", { lang: "ja", autocomplete: "off" });
      const clip = fromBase64(x.audio, x.type), play = guarded(() => { plays++; return sp.playBlob(clip); });
      let plays = 0;
      const save = (heard) => {
        sp.stopAudio();
        done.push({ ...x, audio: undefined, heard, plays, mer: heard ? Math.min(1, moraErrorRate(x.reading, heard)) : 1 });
        next();
      };
      show(h("p.note", {}, `${done.length + 1} / ${list.length}`), button(L("Play", "再生"), play, ".primary.large"), field(L("What you heard, in hiragana", "聞こえた言葉（ひらがなで）"), input),
        h("div.row", {}, button(L("Next", "次へ"), () => { const v = kanaOnly(input.value); if (v) save(v); else toast(L("Write what you heard, or choose I couldn't tell.", "聞こえた言葉を書くか、「分からなかった」を選んでください。")); }), button(L("I couldn't tell", "分からなかった"), () => save(""))));
    };
    const results = () => {
      const s = summarise(done), name = { guide: "Dice Ski", romaji: L("Romaji", "ローマ字") }, q = (v) => { const t = String(v ?? ""); return '"' + (/^[=+\-@\t\r]/.test(t) ? "'" + t : t).replace(/"/g, '""') + '"'; };
      const head = ["reader", "listener", "from", "japaneseStudy", "design", "dictionaryVersion", "phrase", "japanese", "reading", "condition", "shown", "order", "secondsBeforeReading", "heard", "plays", "moraErrorRate"];
      const csv = "﻿" + [head, ...done.map((x) => [data.reader, listener, data.readerInfo?.from, data.readerInfo?.japanese, data.design, data.dictionaryVersion, x.phrase, x.japanese, x.reading, x.condition, x.shown, x.order, x.secondsBeforeReading, x.heard, x.plays, Math.round(x.mer * 1000) / 1000])].map((r) => r.map(q).join(",")).join("\r\n") + "\r\n";
      show(h("h2", {}, L("Results", "結果")), h("dl", {}, Object.entries(s).flatMap(([k, v]) => [h("dt", {}, name[k] || k), h("dd", {}, L(`${Math.round(v.accuracy * 100)}% of sounds, ${v.exact} of ${v.n} exactly right`, `音の一致${Math.round(v.accuracy * 100)}%、完全に一致${v.n}件中${v.exact}件`))])),
        h("ul.dict", {}, done.map((x) => h("li", {}, h("div.main", {}, h("b", { lang: "ja" }, x.japanese), h("span", { lang: "ja" }, x.heard || "—")), h("div.sub", {}, h("span", {}, x.shown))))),
        h("div.row", {}, button(L("Save as CSV", "CSVで保存"), () => download(`dice-ski_listening_${data.reader}_${listener}.csv`, csv, "text/csv"), ".primary"), button(L("Back", "戻る"), start)));
    };
    show(h("p", {}, L(`Reader ${String(data.reader).slice(0, 20)}, ${list.length} recordings.`, `読み手 ${String(data.reader).slice(0, 20)}、録音${list.length}件。`)), button(L("Start listening", "聞き始める"), next, ".primary.large"));
  }
  start();
  return [h("h1", {}, L("Test it with people", "人で確かめる")), h("p", {}, L("The real question is whether someone who reads these words for the first time is understood by a Japanese listener.", "大切なのは、初めて読んだ人の声が、日本語話者に通じるかどうかです。")), box];
}
