// ライブ字幕（一般公開版）  /live-subtitles
//
// 授業ライブ字幕（class-subtitles.js）の仕組みをそのまま使い、見た目を講談風に、言葉をだれでも使える言い方に変えた公開ページ。
// 本人が授業で使う /subtitles/class は変えない。字幕の動きを直すときは class-subtitles.js を直せば、こちらにも入る。
//
// 公開版は Chrome 内蔵の翻訳だけを使い、サイトのAI（/subtitles/api/...。回数に応じて費用がかかる）は呼ばない。
// GUARD が通信そのものを止めるので、class-subtitles.js の文言が変わって下の置き換えが外れても費用は出ない。
import classSubtitlesHtml from "./class-subtitles.js";

const ORIGIN = "https://kyokudominamifuji.com";
const GA_MEASUREMENT_ID = "G-YECMYPV67K";
export const PUBLIC_SUBTITLES_PATH = "/live-subtitles";
const URL_ = ORIGIN + PUBLIC_SUBTITLES_PATH;
const TITLE = "話すと訳が出る、無料のライブ字幕｜日本語・英語・中国語｜講談師 旭堂南不二";
const DESCRIPTION = "話した言葉を、その場で日本語・英語・中国語の字幕にする無料のウェブアプリ。講談、授業、会議、観光案内に。登録もインストールも不要、パソコン版のGoogle Chromeで使えます。";

const GUARD = `<script>(function(){var f=window.fetch;window.fetch=function(u){var s=String(u&&u.url||u);if(s.indexOf('/subtitles/api/')>=0)return Promise.reject(new Error('この翻訳はまだ準備できていません'));return f.apply(this,arguments);};})();</script>`;

const HEAD = `<title>${TITLE}</title>
<meta name="description" content="${DESCRIPTION}">
<link rel="canonical" href="${URL_}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="旭堂南不二｜Kyokudo Minamifuji">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${DESCRIPTION}">
<meta property="og:url" content="${URL_}">
<meta property="og:image" content="${ORIGIN}/images/og/minamifuji-og.jpg">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org", "@type": "WebApplication", name: "ライブ字幕", url: URL_, description: DESCRIPTION,
  applicationCategory: "UtilitiesApplication", operatingSystem: "Windows, macOS, Linux, ChromeOS", browserRequirements: "Google Chrome 138 or later (desktop)",
  inLanguage: "ja", offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" }, creator: { "@type": "Person", name: "旭堂南不二", url: `${ORIGIN}/` }
})}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');</script>
${GUARD}`;

// 講談風：墨・朱・生成り・金、明朝の見出し、高座の幕のような字幕の舞台
const THEME = `<style id="kodan-theme">
:root{--bg:#f5efe4;--card:#fffdf8;--ink:#15130f;--sub:#6b6459;--line:rgba(21,19,15,.18);--acc:#9f2d26;--gold:#b1884f;--serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif}
body{font-family:"Yu Gothic","Hiragino Kaku Gothic ProN","Noto Sans JP","Microsoft JhengHei",system-ui,sans-serif}
header{background:#11100d;padding:14px 24px}
header .home{color:#fff;text-decoration:none;font-family:var(--serif);letter-spacing:.08em;font-size:16px}
.hero{background:#11100d;color:#fff;padding:34px 24px 40px;border-bottom:4px solid var(--acc)}
.hero>div{max-width:1460px;margin:auto}
.hero .eb{margin:0 0 6px;color:#d6b67b;font-size:12px;font-weight:700;letter-spacing:.2em}
.hero h1{margin:0;font-family:var(--serif);font-weight:500;font-size:clamp(28px,4.4vw,52px);line-height:1.35;letter-spacing:.04em;word-break:keep-all;overflow-wrap:anywhere}
.hero p{margin:12px 0 0;color:#efe8dc;font-size:15px;line-height:1.9;max-width:760px}
.hero .steps{list-style:none;display:flex;flex-wrap:wrap;gap:8px 26px;margin:20px 0 0;padding:0;font-size:14px;color:#efe8dc}
.hero .steps b{color:#d6b67b;font-family:var(--serif);font-size:18px;margin-right:6px}
.hero .mic-note{font-size:12.5px;color:#b9b0a2;margin-top:14px}
.pc-only{display:none;margin:18px 0 0;padding:12px 14px;border:1px solid #d6b67b;color:#f3ddb0;font-size:14px;line-height:1.8}
main{padding-top:22px}
main>*{min-width:0}
.card,.drop,.howto,.tablewrap,#raw,button,select,input,textarea{border-radius:2px!important}
.card h2{font-family:var(--serif);font-size:18px;font-weight:600;flex-wrap:wrap}
.card h2 small{font-family:"Yu Gothic",system-ui,sans-serif}
.speakers button{font-family:var(--serif);font-size:20px}
.speakers button small{font-family:"Yu Gothic",system-ui,sans-serif}
.speakers button.active{background:#f8e9e5}
button:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.stage-card{background:#11100d!important;border:0!important;padding:0 0 14px!important;border-top:14px solid var(--acc)!important}
#stage{border-radius:0;font-family:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","PMingLiU",Georgia,serif;font-weight:600}
#stage:not(:has(.sub-row)):not(.blank):before{content:"さあ、語りはじめてください。";color:#8d8475;text-align:center;font-size:26px;font-weight:400;letter-spacing:.08em}
.foot{padding:36px 20px;background:#11100d;color:#d8d0c4;text-align:center;font-family:var(--serif);line-height:2}
.foot a{color:#e7c98f}
#checkBtn{display:none}
@media(max-width:760px),(pointer:coarse) and (max-width:1000px){.pc-only{display:block}}
@media(max-width:1000px){main{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){#manual{min-width:0!important}main{padding:16px 12px}.speakers{grid-template-columns:1fr}#stage{height:300px}}
</style>
</head>`;

const TOP = `<header>
  <a class="home" href="/">旭堂南不二</a>
  <div class="status"><span class="dot" id="dot"></span><span id="statusText">停止中</span></div>
</header>
<div class="hero"><div>
  <p class="eb">無料のライブ字幕</p>
  <h1>話せば、<wbr>その場で<wbr>字幕になる。</h1>
  <p>日本語・英語・中国語を、たがいに訳して映します。講談にも、授業にも、会議や観光案内にも。講談師・旭堂南不二が、自分の高座と授業のために作った道具です。</p>
  <ol class="steps"><li><b>一</b>翻訳を準備する</li><li><b>二</b>話す言語を選ぶ</li><li><b>三</b>マイク開始</li></ol>
  <p class="mic-note">聞き取りのために、音声が Google のサーバーに送られる場合があります。機械の翻訳なので、まちがえることもあります。</p>
  <div class="pc-only">このアプリは、パソコン版の Google Chrome で使えます。スマートフォンでは翻訳が動きません。パソコンで「kyokudominamifuji.com/live-subtitles」を開いてください。</div>
</div></div>`;

const FOOT = `<footer class="foot">一席一会。二つとない講談を。<br><a href="/english-kodan">英語字幕講談について</a>　／　<a href="/">旭堂南不二 公式サイト</a><br>© オフィス オンリースカイ</footer>
<script>document.getElementById('micBtn').addEventListener('click',function(){if(typeof gtag==='function'&&!state.running)gtag('event','live_subtitles_start');},true);</script>
</body>`;

// [元の文, 公開版の文]。関数で置き換え、$ などの記号がそのまま入るようにする
export const SWAPS = [
  ["<title>授業ライブ字幕｜日本語・English・中文</title>", HEAD],
  ["'classSubs.'", "'liveSubs.'"],
  // プロジェクター用画面の字幕も明朝体に
  ['font-family:"Yu Gothic UI","Hiragino Sans","Noto Sans JP","Microsoft JhengHei",sans-serif;cursor:pointer', 'font-weight:600;font-family:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","PMingLiU",Georgia,serif;cursor:pointer'],
  ["'class-subtitles-screen'", "'live-subtitles-screen'"],
  ['<div class="card" style="padding:10px">', '<div class="card stage-card">'],
  ["記録 <small>授業後に保存できます</small>", "記録 <small>終わったあとに保存できます</small>"],
  ["授業の資料と用語集 <small>資料の言葉を優先して聞き取り・翻訳します</small>", "資料と用語集 <small>なくても使えます。入れると、資料の言葉を優先して聞き取り・翻訳します</small>"],
  ["講談の台本、授業のスライド、配布資料など。", "講談の台本、授業のスライド、会議の資料、観光案内の原稿など。"],
  ["・「まちがえて出やすい字」はAIが考えた候補です。<b>おかしいものは × で消し</b>、足りないものは <b>＋</b> で足してください。", "・「まちがえて出やすい字」は、使ってみて気づいたものを <b>＋</b> で足してください。いらないものは × で消せます。"],
  ["原稿を読み込むと、原稿に出てくる言葉だけをAIが調べ、「まちがえて出やすい字」を表に入れます。授業中にその字が出たら、原稿の言葉になおします。", "「まちがえて出やすい字」を表に入れておくと、その字が出たときに、原稿の言葉になおします。"],
  ["AIで調べるのは、原稿を読み込んだときと、ボタンを押したときだけです。", ""],
  ["翻訳の準備 <small>授業の前に一度</small>", "翻訳の準備 <small>はじめに一度だけ</small>"],
  ["Chrome 内蔵の翻訳を使います（APIキー・料金なし）。初回は言語ごとのデータをダウンロードします。授業前にこのボタンを押しておくと本番がスムーズです。", "Google Chrome に入っている翻訳を使います（無料）。はじめての言語は、データのダウンロードに少し時間がかかります。本番の前に、このボタンを押しておいてください。"],
  ["① PC版 Chrome で開きます（https://kyokudominamifuji.com/subtitles/class/ 、またはパソコン内の「起動.cmd」から）。", "① パソコン版の Google Chrome（138以降）で、このページを開きます。"],
  ["https://kyokudominamifuji.com/subtitles/class/ か「起動.cmd」から", URL_ + " から"],
  ["同じフォルダーの「起動.cmd」をダブルクリックして開いてください。", URL_ + " を開いてください。"],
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

let html = classSubtitlesHtml;
for (const [from, to] of SWAPS) html = html.split(from).join(to);
html = html.replace(/<header>[\s\S]*?<\/header>/, () => TOP);
// </head> と </body> はプロジェクター用画面のスクリプトの中にもあるので、ページ本体の分（最初と最後）だけを置き換える
html = html.replace("</head>", () => THEME);
const end = html.lastIndexOf("</body>");
html = html.slice(0, end) + FOOT + html.slice(end + "</body>".length);
const PAGE = html;

export function publicSubtitlesResponse() {
  return new Response(PAGE, { headers: {
    "content-type": "text/html; charset=utf-8",
    "content-language": "ja",
    "cache-control": "public, max-age=60",
    "permissions-policy": "microphone=(self)",
    "x-content-type-options": "nosniff"
  } });
}
