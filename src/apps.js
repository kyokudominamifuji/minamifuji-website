// トップページの「南不二の自作アプリ」コーナー（#apps）。2026-12-25 オーナー決定。
// アプリを増やすときは、下の APPS に1件足すだけでよい（上から順に表示。新しいもの・見せたいものを上に）。
//   mark       カードの大きな一文字
//   ja / en    名前
//   body_*     ひとこと紹介（1〜2文）
//   for_*      使う機器・人数など
//   href       開くページ
//   story      任意。リンクの前に読ませる長めの説明 [[日本語, 英語], …]。見出しは story_head_ja / story_head_en。カードは横いっぱいになる
//   more       任意。もうひとつのリンク { href, ja, en }
// 載せないもの：/games/miyake（三宅組専用）、/subtitles/ 以下（本人用）、/dice-ski/（公開前）。公開はオーナーが決める。
// seo-title-worker.js で、ほかの仕上げの層のあと・英語化の前に呼ぶ。
export const APPS = [
  {
    mark: "訳", ja: "ライブ字幕", en: "Live Subtitles",
    body_ja: "話した言葉が、その場で日本語・英語・中国語の字幕に。講談、授業、会議、観光案内に。",
    body_en: "Speak, and subtitles appear in Japanese, English and Chinese. For shows, classes, meetings and tours.",
    for_ja: "パソコンのGoogle Chrome専用", for_en: "Google Chrome on a computer only",
    href: "/live-subtitles"
  },
  {
    mark: "殿", ja: "殿のお気持ち", en: "Tono no Okimochi",
    body_ja: "殿が喜ぶのは、どんな答え？ 殿の気持ちを思い浮かべて、家臣が紙に書く。お気に入りの答えには小判が1枚。",
    body_en: "What answer would please the lord? Retainers imagine how he feels and write it on paper. His favorite wins a gold coin.",
    for_ja: "スマホ1台と紙・ペン、4〜6人", for_en: "4–6 players, one phone, paper and pens",
    href: "/games/tono-paper"
  },
  {
    mark: "言", ja: "言霊時雨（ことだましぐれ）", en: "Kotodama Shigure — A Shower of Kind Words",
    body_ja: "名前を入れると、その名を何度も呼びながら、ありがとうと、前向きな言霊が降りそそぎます。大切な人にも贈れます。",
    body_en: "Enter a name, and the screen overflows with thank-yous and words of good fortune, calling it again and again. You can send one to someone, too.",
    for_ja: "スマホでもパソコンでも", for_en: "Phone or computer",
    href: "/games/arigato",
    story_head_ja: "言葉には、魂が宿る。", story_head_en: "Words have a soul.",
    story: [
      ["古来、日本では、言葉に宿る不思議な力を「言霊」と呼びました。声に出した言葉は、やがてまことになる。そう信じられてきたのです。", "Since ancient times, the Japanese have called the mysterious power within words kotodama. Words spoken aloud, they believed, would one day come true."],
      ["『万葉集』には、この国を「言霊の幸はふ国」と詠んだ歌があります。言葉の力が、幸せをもたらす国、という意味です。", "A poem in the Man'yōshū, Japan's oldest poetry anthology, calls this country a land blessed by the power of words."],
      ["「ありがとう」のもとの形は「有り難し」。めったにない、という言葉でした。あなたがここにいることも、有り難い。", "Arigatō, “thank you,” comes from arigatashi: something rare. That you are here is just as rare."]
    ]
  }
];

const esc = (s = "") => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const t = (en, ja, eng, tag, attrs = "") => `<${tag}${attrs} data-ja="${esc(ja)}" data-en="${esc(eng)}">${esc(en ? eng : ja)}</${tag}>`;

function section(en) {
  const cards = APPS.map(a => `<li class="mf-app${a.story ? " mf-app-wide" : ""}">
        <span class="mf-app-mark" aria-hidden="true" translate="no">${esc(a.mark)}</span>
        <div>
          ${t(en, a.ja, a.en, "h3")}
          ${a.story ? `<div class="mf-app-story">${t(en, a.story_head_ja, a.story_head_en, "h4")}${a.story.map(([ja, eng]) => t(en, ja, eng, "p")).join("")}</div>` : ""}
          ${t(en, a.body_ja, a.body_en, "p")}
          ${t(en, a.for_ja, a.for_en, "small")}
          <div class="mf-app-links">${t(en, "開く →", "Open →", "a", ` href="${esc(a.href)}" data-app="${esc(a.href)}" aria-label="${esc(en ? "Open " + a.en : a.ja + "を開く")}" data-en-aria-label="${esc("Open " + a.en)}"`)}${a.more ? t(en, a.more.ja, a.more.en, "a", ` class="mf-app-more" href="${esc(a.more.href)}" data-app="${esc(a.more.href)}"`) : ""}</div>
        </div>
      </li>`).join("\n      ");
  return `<section class="mf-apps" id="apps" aria-labelledby="mf-apps-title"><div class="wrap">
    <div class="eyebrow">APPS</div>
    ${t(en, "南不二の自作アプリ", "Apps by Minamifuji", "h2", ' id="mf-apps-title"')}
    ${t(en, "高座や教室で使うもの、みんなで笑うためのもの。どれも無料、登録なしで使えます。", "Made for the stage, the classroom and a good laugh. All free, no sign-up. The apps are in Japanese.", "p", ' class="mf-apps-lead"')}
    <ul class="mf-app-list">
      ${cards}
    </ul>
  </div></section>`;
}

const STYLE = `<style id="mf-apps-style">
.mf-apps{padding:76px 0;background:#1d1b17;color:#f7f1e7;scroll-margin-top:70px}
.mf-apps .eyebrow{color:#d6b67b}
.mf-apps h2{margin:8px 0 10px;color:#f7f1e7;font:500 clamp(1.7rem,4.6vw,2.8rem)/1.4 "Yu Mincho","Hiragino Mincho ProN",serif}
.mf-apps-lead{margin:0 0 32px;color:#cfc7bc;line-height:1.95}
.mf-app-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:16px}
.mf-app{display:flex;gap:20px;padding:26px 22px;border:1px solid rgba(214,182,123,.32);border-top:4px solid #9f2d26}
.mf-app>div{display:flex;flex-direction:column;min-width:0;flex:1}
.mf-app-mark{flex:none;font:500 3.1rem/1.1 "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif;color:#d6b67b}
.mf-app h3{margin:0 0 8px;color:#fff;font:600 1.3rem/1.4 "Yu Mincho","Hiragino Mincho ProN",serif}
.mf-app p{margin:0 0 10px;color:#d8d0c4;font-size:.92rem;line-height:1.85}
.mf-app-wide{grid-column:1/-1}
.mf-app-story{margin:4px 0 14px;padding-bottom:12px;border-bottom:1px solid rgba(214,182,123,.32)}
.mf-app-story h4{margin:0 0 10px;color:#d6b67b;font:500 clamp(1.45rem,4.4vw,2rem)/1.45 "Yu Mincho","Hiragino Mincho ProN",serif}
.mf-app .mf-app-story p{max-width:46em;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-size:1rem;line-height:2}
.mf-app small{color:#d6b67b;font-size:.8rem}
.mf-app-links{display:flex;flex-wrap:wrap;align-items:center;gap:4px 20px;margin-top:auto;padding-top:12px}
.mf-app-links a{display:inline-flex;align-items:center;min-height:44px;color:#fff;font-weight:700;text-underline-offset:5px;text-decoration:underline;text-decoration-color:#d6b67b}
.mf-app-links .mf-app-more{color:#cfc7bc;font-weight:400;font-size:.88rem}
.mf-apps a:focus-visible{outline:3px solid #d6b67b;outline-offset:3px}
@media(max-width:760px){.mf-apps{padding:54px 0}.mf-app{padding:22px 18px;gap:16px}.mf-app-mark{font-size:2.6rem}}
</style>`;

const SCRIPT = `<script id="mf-apps-script">document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-app]");if(a&&typeof gtag==="function")gtag("event","app_open",{app:a.getAttribute("data-app")});},true);</script>`;

export default function addAppsCorner(html, path) {
  if (!["/", "/en", "/en/"].includes(path) || html.includes('id="mf-apps-style"')) return html;
  const en = path !== "/";
  // 「主催者の方へ」の下、お問い合わせの上（出演を頼む人の流れをさえぎらない位置）
  html = html.replace('<section class="contact" id="contact">', () => section(en) + '\n  <section class="contact" id="contact">');
  // ヘッダーのメニュー
  html = html.replace(/(<nav class="navlinks"[\s\S]*?)(\s*<button class="lang")/, (m, a, b) => a + "\n      " + t(en, "自作アプリ", "Apps", "a", ' href="#apps"') + b);
  return html.replace("</head>", () => STYLE + "\n</head>").replace("</body>", () => SCRIPT + "\n</body>");
}
