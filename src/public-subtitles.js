// ライブ字幕（一般公開版）  /live-subtitles（日本語）・/en/live-subtitles（英語）
//
// 授業ライブ字幕（class-subtitles.js）の仕組みをそのまま使い、見た目を講談風に、言葉をだれでも使える言い方に変えた公開ページ。
// 本人が授業で使う /subtitles/class は変えない。字幕の動きを直すときは class-subtitles.js を直せば、こちらにも入る。
// 英語版は、日本語の公開版の置き換え（SWAPS）のあと、live-subtitles-en.js の EN_SWAPS で画面の言葉を英語にする。
// class-subtitles.js の文言を変えたら、SWAPS と EN_SWAPS が外れていないか tests/apps/apps.test.mjs で確かめる。
//
// 公開版は Chrome 内蔵の翻訳だけを使い、サイトのAI（/subtitles/api/...。回数に応じて費用がかかる）は呼ばない。
// GUARD が通信そのものを止めるので、class-subtitles.js の文言が変わって下の置き換えが外れても費用は出ない。
//
// デザイン（2026-12-26 洗練）：墨の高座に朱の幕と金の細い線。ロゴのヘッダー、字幕の見本を添えた表紙、
// 3つの手順、マイクのボタンを主役にした操作の列、控えめな設定のカード。
import classSubtitlesHtml from "./class-subtitles.js";
import { EN_SWAPS, EN_TEXT } from "./live-subtitles-en.js";

const ORIGIN = "https://kyokudominamifuji.com";
const GA_MEASUREMENT_ID = "G-YECMYPV67K";
export const PUBLIC_SUBTITLES_PATH = "/live-subtitles";
export const PUBLIC_SUBTITLES_EN_PATH = "/en/live-subtitles";
const URL_JA = ORIGIN + PUBLIC_SUBTITLES_PATH;
const URL_EN = ORIGIN + PUBLIC_SUBTITLES_EN_PATH;

const GUARD = `<script>(function(){var f=window.fetch;window.fetch=function(u){var s=String(u&&u.url||u);if(s.indexOf('/subtitles/api/')>=0)return Promise.reject(new Error('この翻訳はまだ準備できていません'));return f.apply(this,arguments);};})();</script>`;

const TEXT = {
  ja: {
    lang: "ja", url: URL_JA, home: "/",
    title: "話すと訳が出る、無料のライブ字幕｜日本語・英語・中国語｜講談師 旭堂南不二",
    description: "話した言葉を、その場で日本語・英語・中国語の字幕にする無料のウェブアプリ。講談、授業、会議、観光案内に。登録もインストールも不要、パソコン版のGoogle Chromeで使えます。",
    name: "ライブ字幕", logoAlt: "講談師 旭堂南不二", switchHref: PUBLIC_SUBTITLES_EN_PATH, switchLabel: "English", switchLang: "en",
    stopped: "停止中",
    eyebrow: "無料のライブ字幕　インストール不要",
    h1: "話せば、<wbr>その場で<wbr>字幕になる。",
    lead: "日本語・英語・中国語を、たがいに訳して映します。講談にも、授業にも、会議や観光案内にも。講談師・旭堂南不二が、自分の高座と授業のために作った道具です。",
    steps: [["翻訳を準備する", "はじめに一度だけ"], ["話す言語を選ぶ", "話し手が変わったら切り替え"], ["マイクを始める", "あとは話すだけ"]],
    note: "聞き取りのために、音声が Google のサーバーに送られる場合があります。機械の翻訳なので、まちがえることもあります。",
    pcOnly: "このアプリは、パソコン版の Google Chrome で使えます。スマートフォンでは翻訳が動きません。パソコンで「kyokudominamifuji.com/live-subtitles」を開いてください。",
    sample: [["JA", "ようこそ、講談の世界へ。"], ["EN", "Welcome to the world of kōdan."], ["中", "歡迎來到講談的世界。"]],
    sampleLabel: "字幕の見本", sampleTag: "見本",
    waiting: "さあ、語りはじめてください。",
    footMotto: "一席一会。二つとない講談を。",
    footLinks: [["/apps", "ほかのウェブアプリ"], ["/english-kodan", "英語字幕講談について"], ["/", "旭堂南不二 公式サイト"]],
    copyright: "© オフィス オンリースカイ"
  },
  en: EN_TEXT
};

function head(t) {
  return `<title>${t.title}</title>
<meta name="description" content="${t.description}">
<link rel="canonical" href="${t.url}">
<link rel="alternate" hreflang="ja" href="${URL_JA}"><link rel="alternate" hreflang="en" href="${URL_EN}"><link rel="alternate" hreflang="x-default" href="${URL_JA}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="旭堂南不二｜Kyokudo Minamifuji">
<meta property="og:title" content="${t.title}">
<meta property="og:description" content="${t.description}">
<meta property="og:url" content="${t.url}">
<meta property="og:image" content="${ORIGIN}/images/og/minamifuji-og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0e0d0b">
<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org", "@type": "WebApplication", name: t.name, url: t.url, description: t.description,
  applicationCategory: "UtilitiesApplication", operatingSystem: "Windows, macOS, Linux, ChromeOS", browserRequirements: "Google Chrome 138 or later (desktop)",
  inLanguage: t.lang, offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" }, creator: { "@type": "Person", name: t.lang === "en" ? "Kyokudo Minamifuji" : "旭堂南不二", url: `${ORIGIN}${t.home}` }
})}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');</script>
${GUARD}`;
}

// 講談風：墨・朱・生成り・金。明朝の見出し。字幕の舞台は、朱の幕と金の線をかけた墨の高座。
const EN_SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,';
const THEME = (t) => `<style id="kodan-theme">
:root{--bg:#f3eee4;--card:#fffdf8;--ink:#17140f;--sub:#6e665a;--line:rgba(23,20,15,.14);--acc:#a3271f;--acc-d:#7d1a14;--gold:#b48a4a;--gold-l:#dcc08a;--sumi:#0e0d0b;--ok:#2f6f4f;--warn:#9a5a00;
--serif:${t.lang === "en" ? EN_SERIF : ""}"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif;
--sans:${t.lang === "en" ? 'system-ui,-apple-system,"Segoe UI",Roboto,' : ""}"Yu Gothic","Hiragino Kaku Gothic ProN","Noto Sans JP","Microsoft JhengHei",system-ui,sans-serif}
body{font-family:var(--sans);background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased}
/* ヘッダー：ロゴと、動いているかどうか */
header{gap:18px;padding:0 max(20px,calc(50% - 730px));min-height:64px;background:var(--sumi);border-bottom:1px solid rgba(220,192,138,.22)}
header .home{display:flex;align-items:center}header .home img{display:block;width:118px;height:auto}
header .status{margin-left:auto;padding:6px 12px;border:1px solid rgba(220,192,138,.35);border-radius:99px;color:#efe7d8;font-size:13px;letter-spacing:.04em}
header .switch{display:inline-flex;align-items:center;min-height:44px;color:#d9cfbe;font-size:13px;text-decoration:underline;text-underline-offset:4px}
header .switch:hover{color:#fff}
/* 表紙 */
.hero{background:radial-gradient(120% 140% at 85% 0,#2a2018 0,var(--sumi) 58%);color:#fff;padding:52px max(20px,calc(50% - 730px)) 46px;border-bottom:6px solid var(--acc);box-shadow:inset 0 -7px 0 -6px var(--gold)}
.hero-in{display:grid;gap:36px;align-items:center}
@media(min-width:1000px){.hero-in{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr)}}
.hero .eb{margin:0 0 14px;color:var(--gold-l);font-size:12px;font-weight:700;letter-spacing:.22em}
.hero h1{margin:0;font-family:var(--serif);font-weight:500;font-size:clamp(30px,4.6vw,56px);line-height:1.3;letter-spacing:${t.lang === "en" ? "0" : ".04em"};word-break:keep-all;overflow-wrap:anywhere}
.hero .lead{margin:18px 0 0;color:#e9e1d3;font-size:15.5px;line-height:1.95;max-width:40em}
.steps{list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:28px 0 0;padding:0;max-width:660px}
.steps li{display:grid;grid-template-columns:auto 1fr;gap:0 12px;align-items:center;padding:12px 14px;border:1px solid rgba(220,192,138,.28);background:rgba(255,255,255,.03)}
.steps b{grid-row:span 2;font-family:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif;font-weight:500;font-size:30px;line-height:1;color:var(--gold-l)}
.steps span{font-size:14.5px;font-weight:700;color:#fff}.steps small{font-size:12px;color:#b9b0a2}
.hero .mic-note{font-size:12.5px;color:#a69d8f;margin:18px 0 0;line-height:1.8}
.sample{position:relative;margin:0;padding:38px 22px 30px;background:#050505;border-top:8px solid var(--acc);box-shadow:0 0 0 1px rgba(220,192,138,.25),0 24px 50px rgba(0,0,0,.45);font-family:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","PMingLiU",Georgia,serif;font-weight:600;text-align:center}
.sample:before{content:"";position:absolute;left:0;right:0;top:0;height:1px;background:var(--gold)}
.sample figcaption{position:absolute;right:12px;bottom:8px;font:500 11px/1 var(--sans);letter-spacing:.18em;color:#6d6559}
.sample p{margin:0;display:flex;justify-content:center;align-items:baseline;gap:.5em;line-height:1.45}
.sample p+p{margin-top:.35em}
.sample i{font:700 10px/1.6 var(--sans);font-style:normal;padding:0 .45em;border:1px solid currentColor;border-radius:3px;opacity:.7;transform:translateY(-.3em)}
.sample .ja{color:#fff;font-size:clamp(20px,2.3vw,28px)}.sample .en{color:#ffe066;font-size:clamp(17px,2vw,24px)}.sample .zh{color:#7fe3ff;font-size:clamp(18px,2.1vw,25px)}
@media(max-width:999px){.sample{display:none}}
.pc-only{display:none;margin:20px 0 0;padding:12px 14px;border:1px solid var(--gold-l);color:#f3ddb0;font-size:14px;line-height:1.8}
/* 本体 */
main{padding:28px max(20px,calc(50% - 730px)) 40px;gap:22px;max-width:none}
main>*{min-width:0}
.card{background:var(--card);border:1px solid var(--line);border-radius:2px;padding:20px 22px;margin-bottom:22px;box-shadow:0 1px 0 rgba(23,20,15,.04)}
.card h2{font-family:var(--serif);font-size:18px;font-weight:600;margin:0 0 14px;flex-wrap:wrap;gap:4px 10px;letter-spacing:${t.lang === "en" ? "0" : ".03em"}}
.card h2:before{content:"";width:3px;height:1.05em;background:var(--acc);margin-right:2px}
.card h2 small{font-family:var(--sans);font-size:12px;color:var(--sub);letter-spacing:0}
button,select,input,textarea{border-radius:2px!important}
button{border-color:rgba(23,20,15,.2);background:#fff;min-height:40px;padding:8px 16px;transition:background .15s,border-color .15s,color .15s}
button:hover{border-color:var(--ink);background:#fff}
button:focus-visible,a:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
kbd{border-radius:2px;border-color:rgba(23,20,15,.25);background:#f7f3ea;color:var(--sub)}
/* 話す人の言語と、マイク */
.ctl-card{padding:22px 22px 18px}
.speakers{gap:0;border:1px solid var(--ink)}
.speakers button{border:0;border-right:1px solid var(--ink);min-height:74px;padding:12px 8px;font-family:var(--serif);font-size:21px;font-weight:600;background:transparent}
.speakers button:last-child{border-right:0}
.speakers button small{font-family:var(--sans);font-size:11.5px;margin-top:2px}
.speakers button:hover{background:#f6f0e4}
.speakers button.active{background:var(--ink);color:#fff}
.speakers button.active small{color:var(--gold-l)}
.ctl-card .row{margin-top:16px!important;gap:10px}
#micBtn{display:inline-flex;align-items:center;gap:10px;min-height:56px;padding:0 30px;background:var(--acc);border-color:var(--acc);color:#fff;font-size:18px;letter-spacing:.06em;box-shadow:0 4px 0 var(--acc-d)}
#micBtn:hover{background:#b8322a;border-color:#b8322a}
#micBtn:active{transform:translateY(3px);box-shadow:0 1px 0 var(--acc-d)}
#micBtn:before{content:"";width:12px;height:12px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.28)}
#micBtn.stop{background:var(--ink);border-color:var(--ink);box-shadow:0 4px 0 #000}
#micBtn.stop:before{border-radius:1px;background:#ff6b5c;box-shadow:none;animation:rec 1.4s infinite}
@keyframes rec{50%{opacity:.35}}
#projBtn,#fsBtn,#blankBtn,#clearBtn{background:transparent}
#glossChip{font-family:var(--sans);font-size:12px;color:var(--sub);text-decoration:none;border-bottom:1px dotted var(--sub)}
.msg{color:var(--warn)}
/* 字幕の舞台 */
.stage-card{position:relative;background:var(--sumi)!important;border:0!important;padding:0!important;border-top:10px solid var(--acc)!important;box-shadow:0 0 0 1px rgba(23,20,15,.3),0 18px 40px rgba(14,13,11,.18)!important}
.stage-card:before{content:"";position:absolute;z-index:1;left:0;right:0;top:0;height:1px;background:var(--gold)}
#stage{border-radius:0;background:#050505;font-family:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","PMingLiU",Georgia,serif;font-weight:600}
#stage:not(:has(.sub-row)):not(.blank):before{content:"${t.waiting}";color:#7e7567;text-align:center;font-size:26px;font-weight:400;letter-spacing:.08em}
/* そのほかのカード */
#raw{background:#f7f2e8;border-radius:2px;border-left:3px solid var(--gold);color:#4a443b}
#log .item{border-bottom:1px solid var(--line)}
.drop{border-radius:2px;border-color:rgba(23,20,15,.22);background:#fbf7ee}
.howto{border-radius:2px;background:#fbf7ee;border-color:var(--line)}
.tablewrap{border-radius:2px;border-color:var(--line)}
#glossTable th{background:#f1eadc}
.chip{background:#f8e7e3;border-color:#ecc8c0}
.tr-status{gap:6px 10px;margin-top:14px;align-items:center}
.tr-status span:nth-child(even){justify-self:start;padding:1px 9px;border-radius:99px;background:#efe9de;color:var(--sub);font-size:11.5px}
.tr-status .ok{background:#e3efe7!important;color:var(--ok)!important}.tr-status .ng{background:#f6e3e0!important;color:var(--acc)!important}.tr-status .dl{background:#f6ecd9!important;color:var(--warn)!important}
#prepAll{width:100%;min-height:48px;background:var(--ink);border-color:var(--ink);color:#fff;font-weight:700}
#prepAll:hover{background:#2c2720}
details summary{font-family:var(--serif);font-size:15px;font-weight:600}
.foot{padding:40px 20px 44px;background:var(--sumi);color:#cfc6b8;text-align:center;font-family:var(--serif);line-height:2.1;border-top:6px solid var(--acc);box-shadow:inset 0 7px 0 -6px var(--gold)}
.foot .motto{display:block;margin-bottom:6px;color:#f3ead8;font-size:17px;letter-spacing:.1em}
.foot nav{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 22px;font-family:var(--sans);font-size:13.5px}
.foot a{color:var(--gold-l);text-decoration:underline;text-underline-offset:4px;display:inline-flex;align-items:center;min-height:40px}
.foot small{display:block;margin-top:10px;font-family:var(--sans);color:#8b8274}
#checkBtn{display:none}
@media(max-width:760px),(pointer:coarse) and (max-width:1000px){.pc-only{display:block}}
@media(max-width:1000px){main{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){#manual{min-width:0!important}main{padding:16px 12px}.speakers{grid-template-columns:1fr}.speakers button{border-right:0;border-bottom:1px solid var(--ink)}.speakers button:last-child{border-bottom:0}#stage{height:300px}.hero{padding-top:36px}header{gap:10px}header .home img{width:92px}header .status{padding:4px 9px;font-size:12px}}
@media(prefers-reduced-motion:reduce){#micBtn.stop:before{animation:none}}
</style>
</head>`;

const TOP = (t) => `<header>
  <a class="home" href="${t.home}"><img src="/images/logos/minamifuji-logo.webp" width="720" height="242" alt="${t.logoAlt}"></a>
  <div class="status"><span class="dot" id="dot"></span><span id="statusText">${t.stopped}</span></div>
  <a class="switch" href="${t.switchHref}" lang="${t.switchLang}">${t.switchLabel}</a>
</header>
<div class="hero"><div class="hero-in"><div>
  <p class="eb">${t.eyebrow}</p>
  <h1>${t.h1}</h1>
  <p class="lead">${t.lead}</p>
  <ol class="steps">${t.steps.map(([s, small], i) => `<li><b aria-hidden="true">${"一二三"[i]}</b><span>${s}</span><small>${small}</small></li>`).join("")}</ol>
  <p class="mic-note">${t.note}</p>
  <div class="pc-only">${t.pcOnly}</div>
</div>
<figure class="sample" aria-label="${t.sampleLabel}">${t.sample.map(([tag, s], i) => `<p class="${["ja", "en", "zh"][i]}" lang="${["ja", "en", "zh-Hant-TW"][i]}"><i>${tag}</i>${s}</p>`).join("")}<figcaption aria-hidden="true">${t.sampleTag}</figcaption></figure>
</div></div>`;

const FOOT = (t) => `<footer class="foot"><span class="motto">${t.footMotto}</span><nav>${t.footLinks.map(([h, s]) => `<a href="${h}">${s}</a>`).join("")}</nav><small>${t.copyright}</small></footer>
<script>document.getElementById('micBtn').addEventListener('click',function(){if(typeof gtag==='function'&&!state.running)gtag('event','live_subtitles_start',{lang:'${t.lang}'});},true);</script>
</body>`;

// [元の文, 公開版の文]。split/join で置き換え、$ などの記号がそのまま入るようにする。日本語・英語の両方に入る
export const SWAPS = [
  ["<title>授業ライブ字幕｜日本語・English・中文</title>", "@@HEAD@@"],
  ["'classSubs.'", "'liveSubs.'"],
  // プロジェクター用画面の字幕も明朝体に
  ['font-family:"Yu Gothic UI","Hiragino Sans","Noto Sans JP","Microsoft JhengHei",sans-serif;cursor:pointer', 'font-weight:600;font-family:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","PMingLiU",Georgia,serif;cursor:pointer'],
  ["'class-subtitles-screen'", "'live-subtitles-screen'"],
  ['<div class="card" style="padding:10px">', '<div class="card stage-card">'],
  // デザイン用の目印と、絵文字を外したボタン（マイクの印はCSSで描く）
  ['<div class="card">\n    <h2>話す人の言語', '<div class="card ctl-card">\n    <h2>話す人の言語'],
  ["🎤 マイク開始", "マイク開始"],
  ["'■ 停止'", "'停止'"],
  ["🖥 プロジェクター用の画面", "プロジェクター用の画面"],
  ["記録 <small>授業後に保存できます</small>", "記録 <small>終わったあとに保存できます</small>"],
  ["授業の資料と用語集 <small>資料の言葉を優先して聞き取り・翻訳します</small>", "資料と用語集 <small>なくても使えます。入れると、資料の言葉を優先して聞き取り・翻訳します</small>"],
  ["講談の台本、授業のスライド、配布資料など。", "講談の台本、授業のスライド、会議の資料、観光案内の原稿など。"],
  ["・「まちがえて出やすい字」はAIが考えた候補です。<b>おかしいものは × で消し</b>、足りないものは <b>＋</b> で足してください。", "・「まちがえて出やすい字」は、使ってみて気づいたものを <b>＋</b> で足してください。いらないものは × で消せます。"],
  ["原稿を読み込むと、原稿に出てくる言葉だけをAIが調べ、「まちがえて出やすい字」を表に入れます。授業中にその字が出たら、原稿の言葉になおします。", "「まちがえて出やすい字」を表に入れておくと、その字が出たときに、原稿の言葉になおします。"],
  ["AIで調べるのは、原稿を読み込んだときと、ボタンを押したときだけです。", ""],
  ["翻訳の準備 <small>授業の前に一度</small>", "翻訳の準備 <small>はじめに一度だけ</small>"],
  ["Chrome 内蔵の翻訳を使います（APIキー・料金なし）。初回は言語ごとのデータをダウンロードします。授業前にこのボタンを押しておくと本番がスムーズです。", "Google Chrome に入っている翻訳を使います（無料）。はじめての言語は、データのダウンロードに少し時間がかかります。本番の前に、このボタンを押しておいてください。"],
  ["① PC版 Chrome で開きます（https://kyokudominamifuji.com/subtitles/class/ 、またはパソコン内の「起動.cmd」から）。", "① パソコン版の Google Chrome（138以降）で、このページを開きます。"],
  ["https://kyokudominamifuji.com/subtitles/class/ か「起動.cmd」から", URL_JA + " から"],
  ["同じフォルダーの「起動.cmd」をダブルクリックして開いてください。", URL_JA + " を開いてください。"],
  ["＋で足すか「まちがえて出やすい字をAIで調べる」を押してください。", "＋で足してください。"],
  ["# 金井先生 → 釜井先生\n# en: Mr. Kanai → Mr. Kamai\n# zh: 金井 → 釜井", "# 高段 → 講談\n# en: lecture → kōdan\n# zh: 演講 → 講談"],
  ["授業で使う訳語に合わせて", "使いたい訳語に合わせて"],
  ["'授業字幕_'", "'字幕_'"],
  ["{cur:'授業',sets:{'授業':", "{cur:'用語集',sets:{'用語集':"],
  ["G.sets['授業']=", "G.sets['用語集']="],
  // サイトのAIは使わない（GUARD と二重に止める）
  ["async function serverTranslate(text,a,b){", "async function serverTranslate(text,a,b){throw new Error('「翻訳の準備」のボタンを押してください');"],
  ["async function checkHomophones(context,all){", "async function checkHomophones(context,all){return;"]
];

const swapAll = (html, list) => { for (const [from, to] of list) html = html.split(from).join(to); return html; };

export function buildPage(lang = "ja") {
  const t = TEXT[lang] || TEXT.ja;
  let html = swapAll(classSubtitlesHtml, SWAPS);
  if (t.lang === "en") html = swapAll(html, EN_SWAPS);
  html = html.split("@@HEAD@@").join(head(t));
  html = html.replace(/<header>[\s\S]*?<\/header>/, () => TOP(t));
  // </head> と </body> はプロジェクター用画面のスクリプトの中にもあるので、ページ本体の分（最初と最後）だけを置き換える
  html = html.replace("</head>", () => THEME(t));
  const end = html.lastIndexOf("</body>");
  return html.slice(0, end) + FOOT(t) + html.slice(end + "</body>".length);
}

const PAGES = { ja: buildPage("ja"), en: buildPage("en") };

export function publicSubtitlesResponse(lang = "ja") {
  return new Response(PAGES[lang] || PAGES.ja, { headers: {
    "content-type": "text/html; charset=utf-8",
    "content-language": lang === "en" ? "en" : "ja",
    "cache-control": "public, max-age=60",
    "permissions-policy": "microphone=(self)",
    "x-content-type-options": "nosniff"
  } });
}
