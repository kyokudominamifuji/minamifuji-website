// 「南不二のウェブアプリ」：専用ページ（/apps・/en/apps）と、トップページのコーナー（#apps）。2026-12-25 オーナー決定。
// 「アプリ」だけだとインストールが要ると思われるので、「ウェブアプリ」「インストールなしで」と書く。
// アプリを増やすときは、下の APPS に1件足すだけでよい（上から順に表示。新しいもの・見せたいものを上に）。
//   mark       カードの大きな一文字
//   ja / en    名前
//   body_*     ひとこと紹介（1〜2文）
//   for_*      使う機器・人数など
//   href       開くページ（href_en は英語ページから開く英語版。2026-12-26 追加）
//   open_*     ボタンの言葉
//   story      任意。リンクの前に読ませる長めの説明 [[日本語, 英語], …]。見出しは story_head_ja / story_head_en。カードは横いっぱいになる
//   more       任意。もうひとつのリンク { href, ja, en }
// 載せないもの：/games/miyake（三宅組専用）、/subtitles/ 以下（本人用）、/dice-ski/（公開前）。公開はオーナーが決める。
// seo-title-worker.js で、ほかの仕上げの層のあと・英語化の前に呼ぶ。
const GA_MEASUREMENT_ID = "G-YECMYPV67K";

export const APPS = [
  {
    mark: "殿", ja: "殿のお気持ち", en: "Tono no Okimochi",
    body_ja: "殿が喜ぶのは、どんな答え？ 殿の気持ちを思い浮かべて、家臣が紙に書く。お気に入りの答えには小判が1枚。",
    body_en: "What answer would please the lord? Retainers imagine how the lord feels and write it on paper. The lord's favorite wins a gold coin.",
    for_ja: "スマホ1台と紙・ペン、3〜8人", for_en: "3–8 players, one phone, paper and pens",
    href: "/games/tono-paper", href_en: "/en/games/tono-paper", open_ja: "すぐ遊ぶ →", open_en: "Play now →",
    story_head_ja: "殿の心を、つかめるか。", story_head_en: "Can you win the lord's heart?",
    story: [
      ["殿の役は順番に交代。ほかのみんなは家臣になって、「殿は、どうされたらうれしい？」というお題に、殿の気持ちを思い浮かべながら、紙に答えを書いて差し出します。", "Players take turns as the lord, and everyone else serves as a retainer. A question appears: what would make the lord happy? Each retainer imagines how the lord feels, writes an answer on paper and presents it."],
      ["正解はありません。殿は答えに順位をつけ、下位から理由を添えて発表。いちばん心に響いた答えの家臣に、小判が1枚。相手の気持ちを考えるほど、その人のことがよくわかってきます。", "There is no right answer. The lord ranks the papers and explains why, from last place up. The retainer with the favorite answer wins a gold coin. The more you think about how someone feels, the better you get to know them."],
      ["那須与一の扇の的や忠臣蔵など、講談でおなじみの名場面のお題も。スマホ1台と紙とペンがあれば、家族でも、教室でも、宴会でも遊べます。", "Some questions come from famous kōdan scenes, like the archer Nasu no Yoichi and the Forty-Seven Ronin. All you need is one phone, paper and pens, for family, friends, classrooms or parties."]
    ]
  },
  {
    mark: "訳", ja: "ライブ字幕", en: "Live Subtitles",
    body_ja: "話した言葉が、その場で日本語・英語・中国語の字幕に。講談、授業、会議、観光案内に。",
    body_en: "Speak, and subtitles appear in Japanese, English and Chinese. For shows, classes, meetings and tours.",
    for_ja: "パソコンのGoogle Chrome専用", for_en: "Google Chrome on a computer only",
    href: "/live-subtitles", href_en: "/en/live-subtitles", open_ja: "すぐ使う →", open_en: "Use it now →",
    story_head_ja: "言葉の壁を、字幕で越える。", story_head_en: "Subtitles that cross the language barrier.",
    story: [
      ["話した言葉が、その場で日本語・英語・中国語の字幕になって、スクリーンに映ります。海外のお客様も、日本のお客様も、同じ瞬間に心が動くように。", "As you speak, your words appear on screen as subtitles in Japanese, English and Chinese, so guests from abroad and from Japan can share the very same moment."],
      ["もとは、講談師・旭堂南不二が、英語字幕の講談と大学の授業のために作った道具です。台本やスライドを読み込んでおけば、人の名前や専門の言葉もまちがえにくくなります。", "Kōdan storyteller Kyokudo Minamifuji first built it for subtitled kōdan shows and university classes. Load your script or slides beforehand, and names and special terms come out right more often."],
      ["翻訳はパソコンの Google Chrome の中で行うので、無料。登録もインストールもいりません。講談、授業、会議、観光案内に。", "Translation runs inside Google Chrome on your computer, so it's free. No sign-up, no install. For storytelling, classes, meetings and guided tours."]
    ]
  },
  {
    mark: "言", ja: "言霊時雨（ことだましぐれ）", en: "Kotodama Shigure — A Shower of Kind Words",
    body_ja: "名前を入れると、その名を何度も呼びながら、ありがとうと、前向きな言霊が降りそそぎます。大切な人にも贈れます。",
    body_en: "Enter a name, and the screen overflows with thank-yous and words of good fortune, calling it again and again. You can send one to someone, too.",
    for_ja: "スマホでもパソコンでも", for_en: "Phone or computer",
    href: "/games/arigato", href_en: "/en/games/kotodama", open_ja: "すぐ浴びる →", open_en: "Try it now →",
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

function section(en, h = "h2") {
  const cards = APPS.map(a => `<li class="mf-app${a.story ? " mf-app-wide" : ""}">
        <span class="mf-app-mark" aria-hidden="true" translate="no">${esc(a.mark)}</span>
        <div>
          ${t(en, a.ja, a.en, "h3")}
          ${a.story ? `<div class="mf-app-story">${t(en, a.story_head_ja, a.story_head_en, "h4")}${a.story.map(([ja, eng]) => t(en, ja, eng, "p")).join("")}</div>` : ""}
          ${t(en, a.body_ja, a.body_en, "p")}
          ${t(en, a.for_ja, a.for_en, "small")}
          <div class="mf-app-links">${t(en, a.open_ja, a.open_en, "a", ` href="${esc(en && a.href_en ? a.href_en : a.href)}" data-app="${esc(en && a.href_en ? a.href_en : a.href)}" aria-label="${esc(en ? "Open " + a.en : a.ja + "を開く")}" data-en-aria-label="${esc("Open " + a.en)}"`)}${a.more ? t(en, a.more.ja, a.more.en, "a", ` class="mf-app-more" href="${esc(a.more.href)}" data-app="${esc(a.more.href)}"`) : ""}</div>
        </div>
      </li>`).join("\n      ");
  return `<section class="mf-apps" id="apps" aria-labelledby="mf-apps-title"><div class="wrap">
    <div class="eyebrow">APPS</div>
    ${t(en, "南不二のウェブアプリ", "Web Apps by Minamifuji", h, ' id="mf-apps-title"')}
    ${t(en, "インストールなしで、すぐ遊べる。", "No install. Just open and play.", "p", ' class="mf-apps-catch"')}
    ${t(en, "どれも無料、登録もいりません。ページを開けば、その場で始まります。", "All free, no sign-up. Open the page and start.", "p", ' class="mf-apps-lead"')}
    <ul class="mf-app-list">
      ${cards}
    </ul>
  </div></section>`;
}

const STYLE = `<style id="mf-apps-style">
.mf-apps{padding:76px 0;background:#1d1b17;color:#f7f1e7;scroll-margin-top:70px}
.mf-apps .eyebrow{color:#d6b67b}
.mf-apps h1,.mf-apps h2{margin:8px 0 10px;color:#f7f1e7;font:500 clamp(1.7rem,4.6vw,2.8rem)/1.4 "Yu Mincho","Hiragino Mincho ProN",serif}
.mf-apps-catch{margin:0 0 6px;color:#d6b67b;font:500 clamp(1.1rem,3.6vw,1.45rem)/1.6 "Yu Mincho","Hiragino Mincho ProN",serif}
.mf-apps-lead{margin:0 0 32px;color:#cfc7bc;line-height:1.95}
.mf-app-list{list-style:none;margin:0;padding:0;display:grid;gap:16px}
@media(min-width:761px){.mf-app-list{grid-template-columns:1fr 1fr}}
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
.mf-app-links a{display:inline-flex;align-items:center;min-height:46px;padding:0 22px;background:#9f2d26;color:#fff;font-weight:700;text-decoration:none}
.mf-app-links a:hover{background:#b8382f}
.mf-app-links .mf-app-more{padding:0;background:none;text-decoration:underline;color:#cfc7bc;font-weight:400;font-size:.88rem}
.mf-apps a:focus-visible{outline:3px solid #d6b67b;outline-offset:3px}
@media(max-width:760px){.mf-apps{padding:54px 0}.mf-app{padding:22px 18px;gap:16px}.mf-app-mark{font-size:2.6rem}}
</style>`;

const SCRIPT = `<script id="mf-apps-script">document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-app]");if(a&&typeof gtag==="function")gtag("event","app_open",{app:a.getAttribute("data-app")});},true);</script>`;

// 上からすぐ行けるボタン。スマホのヘッダー（メニューが出ない幅）と、ヒーローのボタン列。
const TOP_STYLE = `<style id="mf-apps-top">
.mf-apps-jump{display:none}
@media(max-width:760px){.hero .actions .mf-hero-apps{display:none!important}}
@media(max-width:950px){.nav .mf-apps-jump{display:inline-flex;align-items:center;min-height:44px;padding:0 10px;margin-left:auto;margin-right:7px;background:#9f2d26;color:#fff;font-size:.78rem;font-weight:700;white-space:nowrap;text-decoration:none}.nav{gap:0!important}.nav .lang{white-space:nowrap;font-size:.7rem;padding:9px 9px;min-height:44px}}
@media(max-width:430px){.nav .brand img{width:min(175px,calc(100vw - 246px))!important;height:auto!important}}
@media(max-width:360px){.nav .mf-apps-jump{padding:0 8px;margin-right:6px;font-size:.72rem}.nav .lang{font-size:.66rem;padding:9px 7px}.nav .brand img{width:96px!important;height:auto!important}}
</style>`;

export default function addAppsCorner(html, path) {
  if (!["/", "/en", "/en/"].includes(path) || html.includes('id="mf-apps-style"')) return html;
  const en = path !== "/";
  const page = en ? "/en/apps" : "/apps";
  // 演目のあと、メディア掲載の前（「南不二の挑戦」があった位置）
  html = html.replace('<section class="mf-media" id="media">', () => section(en) + '\n<section class="mf-media" id="media">');
  // ヘッダーのメニューと、スマホ用のボタン
  html = html.replace(/(\s*)(<nav class="navlinks"[\s\S]*?)(\s*<button class="lang")/, (m, sp, a, b) =>
    sp + t(en, "ウェブアプリ", "Web Apps", "a", ` class="mf-apps-jump" href="${page}"`) + sp + a + "\n      " + t(en, "ウェブアプリ", "Web Apps", "a", ` href="${page}"`) + b);
  // ヒーローのボタン
  html = html.replace(/(<section class="hero">[\s\S]*?<div class="actions">[\s\S]*?)(<\/div>)/, (m, a, b) =>
    a + t(en, "ウェブアプリで遊ぶ", "Web Apps", "a", ` class="btn mf-hero-apps" href="${page}"`) + b);
  return html.replace("</head>", () => STYLE + TOP_STYLE + "\n</head>").replace("</body>", () => SCRIPT + "\n</body>");
}

// 専用ページ（/apps・/en/apps）。Instagram の動画やプロフィールから直接開いてもらう短いURL。
const ORIGIN = "https://kyokudominamifuji.com";
export function appsPageResponse(path) {
  const p = path.replace(/\/$/, "");
  if (p !== "/apps" && p !== "/en/apps") return null;
  const en = p === "/en/apps";
  const title = en ? "Web Apps by Kyokudo Minamifuji — No Install, Just Play" : "南不二のウェブアプリ｜インストールなしで、すぐ遊べる";
  const desc = en
    ? "Free web apps by kōdan storyteller Kyokudo Minamifuji: a party game, a shower of kind words, and live subtitles. No install, no sign-up."
    : "講談師・旭堂南不二が作ったウェブアプリ。みんなで遊ぶ「殿のお気持ち」、言葉を浴びる「言霊時雨」、話した言葉が字幕になる「ライブ字幕」。無料、インストールも登録もいりません。";
  const html = `<!doctype html>
<html lang="${en ? "en" : "ja"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${ORIGIN}${p}">
<link rel="alternate" hreflang="ja" href="${ORIGIN}/apps"><link rel="alternate" hreflang="en" href="${ORIGIN}/en/apps"><link rel="alternate" hreflang="x-default" href="${ORIGIN}/apps">
<meta property="og:type" content="website"><meta property="og:url" content="${ORIGIN}${p}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${ORIGIN}/images/games/tono/og.jpg"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#131210">
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');</script>
<style>
*{box-sizing:border-box}body{margin:0;background:#1d1b17;font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Noto Sans JP",sans-serif}
.wrap{width:min(1120px,calc(100% - 28px));margin:auto}
.mf-top{background:#131210;border-bottom:1px solid rgba(214,182,123,.25)}
.mf-top .wrap{display:flex;align-items:center;justify-content:space-between;min-height:68px}
.mf-top img{display:block;width:122px;height:auto}
.mf-top a:last-child,.mf-foot a{color:#f7f1e7;font-size:.85rem;display:inline-flex;align-items:center;min-height:44px}
.mf-foot{padding:26px 0 40px;border-top:1px solid rgba(214,182,123,.25);color:#cfc7bc;font-size:.85rem}
.mf-foot .wrap{display:flex;flex-wrap:wrap;gap:4px 24px;align-items:center;justify-content:space-between}
a:focus-visible{outline:3px solid #d6b67b;outline-offset:3px}
</style>${STYLE}<style>.mf-apps{padding:40px 0 60px}.mf-apps .eyebrow{letter-spacing:.2em;font-size:.75rem}</style>
</head><body>
<header class="mf-top"><div class="wrap"><a href="${en ? "/en/" : "/"}" aria-label="${en ? "Kyokudo Minamifuji home" : "旭堂南不二 公式サイト トップ"}"><img src="/images/logos/minamifuji-logo.webp" width="720" height="242" alt="${en ? "Kyokudo Minamifuji" : "講談師 旭堂南不二"}"></a><a href="${en ? "/apps" : "/en/apps"}" lang="${en ? "ja" : "en"}">${en ? "日本語" : "English"}</a></div></header>
<main>${section(en, "h1")}</main>
<footer class="mf-foot"><div class="wrap"><a href="${en ? "/en/" : "/"}">${en ? "Who is Kyokudo Minamifuji? →" : "作った人：講談師 旭堂南不二 →"}</a><span>${en ? "© Office Only Sky" : "© オフィス オンリースカイ"}</span></div></footer>
${SCRIPT}</body></html>`;
  return new Response(html, { headers: {
    "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff"
  } });
}
