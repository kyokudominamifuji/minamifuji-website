// トップページの「出演を頼む人（主催者）向け」並べ替え。2026-12-05 オーナー決定。
// seo-title-worker.js で polishHomepage の後（英語化の前）に呼ぶ。
// 並び：ヒーロー（＋実績の帯）→ 三つの講談 → 動画 → イマーシブ講談の動画 → 出演情報 → …（以下は従来どおり）
import { SCENE_VIDEO } from "./gallery.js";
import { VIDEO_SCRIPT } from "./videos.js";
import { BOOKING_FORM_ATTRS } from "./booking-form.js";

const esc = (s = "") => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
// data-ja / data-en は言語切り替え（JS）と en-final-pass.js 用
const t = (en, ja, eng, tag, attrs = "") => `<${tag}${attrs} data-ja="${esc(ja)}" data-en="${esc(eng)}">${esc(en ? eng : ja)}</${tag}>`;

function hero(html, en) {
  return html
    .replace(/<p class="hero-lead"[^>]*>[\s\S]*?<\/p>/, () => t(en, "講談界のカリフォルニアロール", "The California Roll of kōdan", "p", ' class="hero-lead"'))
    .replace(/<p class="hero-sub"[^>]*>[\s\S]*?<\/p>/, () => '<p class="hero-sub">' +
      t(en, "言葉の壁を越えて、世界を沸かせる。", "Beyond the language barrier, thrilling audiences around the world.", "span", ' class="mf-line"') +
      "</p>")
    // 既存のボタン列を外し、「サービスの1行＋ボタン」を物語の直後（次回公演の案内より上）に置く
    .replace(/(<section class="hero">[\s\S]*?)<div class="actions">[\s\S]*?<\/div>/, (m, head) => head)
    .replace(/(<p class="hero-sub"[^>]*>[\s\S]*?<\/p>)/, m => m +
      t(en, "古典講談・英語字幕講談・学校公演・企業研修",
        "Japanese storytelling with live English subtitles — for hotels, schools and events.",
        "p", ' class="mf-hero-services"') +
      '<div class="actions">' +
      t(en, "出演・講演のご相談", "Book a performance", "a", ' class="btn primary"' + BOOKING_FORM_ATTRS) +
      t(en, "動画を見る", "Watch", "a", ' class="btn" href="#mf-video"') +
      t(en, "公演情報", "Schedule", "a", ' class="btn" href="#stage"') +
      t(en, "南不二とは", "About", "a", ' class="btn" href="#about"') +
      "</div>");
}

// スマホ下の固定ボタン：中央の「出演のご相談」を主役に
function dock(html, en) {
  const nav = `<nav class="mf-dock mf-dock-three" aria-label="${en ? "Quick access" : "クイックメニュー"}">` +
    t(en, "動画を見る", "Watch", "a", ' class="mf-dock-shows" href="#mf-video"') +
    t(en, "出演のご相談", "Book", "a", ' class="mf-dock-primary"' + BOOKING_FORM_ATTRS) +
    t(en, "公演情報", "Schedule", "a", ' class="mf-dock-shows" href="#stage"') + "</nav>";
  return html.replace(/<nav class="mf-dock[^"]*"[\s\S]*?<\/nav>/, () => nav);
}

// 検索結果・SNS共有の説明文を新しい看板に
const DESC_JA = "「講談界のカリフォルニアロール」講談師・旭堂南不二（上方講談協会所属）の公式サイト。古典講談、英語字幕講談、学校公演、企業研修・講演の出演依頼を承ります。静岡県富士市から全国へ。";
const DESC_EN = "Kyokudo Minamifuji, “the California Roll of kōdan” — traditional Japanese storytelling, performed live with English subtitles, for hotels, cultural venues, schools and companies. Based in Fuji, Shizuoka.";
function meta(html, en) {
  const d = esc(en ? DESC_EN : DESC_JA);
  return html
    .replace(/(<meta name="description" content=")[^"]*(")/, (m, a, b) => a + d + b)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, (m, a, b) => a + d + b)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, (m, a, b) => a + d + b);
}

// 5つの依頼プランに目印（「三つの講談」から該当プランへ直接飛べるように）
const PLAN_IDS = ["plan-classic", "plan-english", "plan-school", "plan-corporate", "plan-custom"];
function planAnchors(html) {
  let i = 0;
  return html.replace(/<li class="mf-plan">/g, m => (i < PLAN_IDS.length ? `<li class="mf-plan" id="${PLAN_IDS[i++]}">` : m));
}

function trustBar(en) {
  const items = [
    ["上方講談協会 所属", "Member, Kamigata Kōdan Association"],
    ["旭堂南左衛門に師事", "Trained under Kyokudo Nanzaemon"],
    ["『東西寄席演芸家名鑑3』掲載", "Listed in the Tōzai Yose Engeika Meikan 3"],
    ["Yahoo!ニュース エキスパート掲載", "Featured on Yahoo! News Expert"],
    ["大学で講談を教える", "Teaches kōdan at university"]
  ];
  const link = '<a href="https://www.kamigata-kodan.jp/index.php/member/minamihuji" target="_blank" rel="noopener noreferrer">';
  return `<div class="mf-trust" role="list" aria-label="${en ? "Credentials" : "実績"}">` +
    items.map(([ja, eng], i) => i === 0
      ? `<span role="listitem">${link}${t(en, ja, eng, "span")}</a></span>`
      : t(en, ja, eng, "span", ' role="listitem"')).join("") + "</div>";
}

function offerSection(en) {
  const cards = [
    { no: "01", ja: "楽しめる講談", eng: "Kōdan to enjoy",
      bodyJa: "初めてでも、物語の世界にすっと入っていける古典講談。",
      bodyEn: "Classic tales you can step right into, even if it's your first time.",
      forJa: "講談会・地域の催し・宿泊施設", forEn: "Kōdan nights, community events, hotels",
      href: "#plan-classic", linkJa: "このプランを見る", linkEn: "See this plan" },
    { no: "02", ja: "英語字幕講談", eng: "Kōdan with English subtitles",
      bodyJa: "語りは日本語、字幕は英語。海外の方も日本の方も、同じ場面で心が動く。",
      bodyEn: "Told in Japanese with English subtitles, so guests from abroad and from Japan are moved at the very same moment.",
      forJa: "宿泊施設・観光施設・国際交流", forEn: "Hotels, tourist sites, international exchange",
      href: en ? "/en/english-kodan" : "/english-kodan", linkJa: "英語字幕講談について", linkEn: "About subtitled kōdan" },
    { no: "03", ja: "学べる講談", eng: "Kōdan to learn from",
      bodyJa: "「語る力」「伝える力」が身につく授業と研修。講師は、大学で講談を教える講談師です。",
      bodyEn: "Classes and workshops where you build the power to speak and tell a story, led by a storyteller who teaches kōdan at university.",
      forJa: "学校・大学・企業研修・講演", forEn: "Schools, universities, corporate training, talks",
      href: "#plan-school", linkJa: "このプランを見る", linkEn: "See this plan" }
  ];
  const cardsMarkup = cards.map(c => '<article class="mf-path-card">' +
    `<span class="mf-path-number">${c.no}</span>` +
    t(en, c.ja, c.eng, "h3") +
    t(en, c.bodyJa, c.bodyEn, "p") +
    t(en, c.forJa, c.forEn, "small", ' class="mf-offer-for"') +
    `<a href="${c.href}" data-ja="${esc(c.linkJa)}" data-en="${esc(c.linkEn)}">${esc(en ? c.linkEn : c.linkJa)}</a>` +
    "</article>").join("");
  return '<section class="mf-three-paths" id="mf-three-paths" aria-labelledby="mf-paths-title"><div class="wrap">' +
    '<div class="mf-path-intro"><div><span class="mf-path-eyebrow">WHAT WE OFFER</span>' +
    t(en, "楽しめて、学べて、心が動く。", "Enjoy. Learn. Be moved.", "h2", ' id="mf-paths-title"') + "</div>" +
    t(en, "漫才、落語の見習い、教壇、起業。回り道で身につけたすべてを、一席に。",
      "Comedy, a rakugo apprenticeship, teaching, business — every detour, poured into one performance.", "p") +
    `</div><div class="mf-path-grid">${cardsMarkup}</div></div></section>`;
}

function videoSection(en) {
  const v = SCENE_VIDEO;
  if (!v) return "";
  return `<section class="mf-video" id="mf-video" aria-labelledby="mf-video-title"><div class="wrap">
    <div class="mf-video-text">
      <div class="eyebrow">WATCH</div>
      ${t(en, "まずは15秒、高座の空気を。", "Fifteen seconds on stage.", "h2", ' id="mf-video-title"')}
      ${t(en, "演芸場、お寺、畳の座敷、ピアノとの共演。釈台ひとつで、どこでも高座になります。",
        "Theaters, temples, tatami rooms, a stage shared with a piano — with one small desk, any room becomes a stage.", "p")}
      ${t(en, "出演のご相談 ↗", "Book a performance ↗", "a", ' class="mf-video-cta"' + BOOKING_FORM_ATTRS)}
    </div>
    <div class="mf-scene-video mf-video-frame">
      <button type="button" class="mfv-play" data-mfv-src="${esc(v.src)}" data-mfv-title="${esc(en ? v.label_en : v.label)}" aria-label="${esc(en ? v.label_en : v.label)}" data-en-aria-label="${esc(v.label_en)}">
        <img src="${esc(v.poster)}" width="720" height="1280" alt="" loading="lazy" decoding="async">
        <span class="mf-scene-play" aria-hidden="true"></span>
      </button>
    </div>
  </div></section>`;
}

// イマーシブ講談（2026-12-27 初公演）の動画。「WATCH」欄のすぐ下に、暗い帯で置く。押すまで読み込まない
const IMMERSIVE_VIDEO = {
  src: "/videos/immersive/immersive-kodan.mp4",
  poster: "/videos/immersive/immersive-kodan.webp",
  label: "動画を再生：イマーシブ講談（50秒・音声あり）",
  label_en: "Play video: immersive kōdan (50 seconds, with sound)"
};
function immersiveSection(en) {
  const v = IMMERSIVE_VIDEO;
  return `<section class="mf-video mf-immersive" id="mf-immersive" aria-labelledby="mf-immersive-title"><div class="wrap">
    <div class="mf-video-text">
      <div class="eyebrow">IMMERSIVE KŌDAN</div>
      ${t(en, "その物語の中に、あなたがいる。", "You are inside the story.", "h2", ' id="mf-immersive-title"')}
      ${t(en, "燃える本能寺、伊賀の山道、目の前に広がる海。語りに合わせて、背景の映像が移り変わるイマーシブ講談です。",
        "Honnō-ji in flames, a mountain trail through Iga, the open sea. In immersive kōdan, the scenery behind the storyteller changes as the tale unfolds.", "p")}
      ${t(en, "2026年12月 初公演より（50秒・音声あり）", "From the first performance, December 2026 (50 sec, in Japanese, with sound)", "small", ' class="mf-immersive-note"')}
    </div>
    <div class="mf-scene-video mf-video-frame">
      <button type="button" class="mfv-play" data-mfv-src="${esc(v.src)}" data-mfv-title="${esc(en ? v.label_en : v.label)}" aria-label="${esc(en ? v.label_en : v.label)}" data-en-aria-label="${esc(v.label_en)}">
        <img src="${esc(v.poster)}" width="720" height="1280" alt="" loading="lazy" decoding="async">
        <span class="mf-scene-play" aria-hidden="true"></span>
      </button>
    </div>
  </div></section>`;
}

// 主催者の方へ：チラシ・告知用のプロフィール文（3種）と宣材写真。出演料は載せない
const PROFILES = [
  { ja: "50字", en: "Short",
    textJa: "静岡県富士市出身の講談師。上方講談協会所属、旭堂南左衛門に師事。英語字幕付きの講談にも取り組む。",
    textEn: "Kyokudo Minamifuji is a kōdan storyteller from Fuji, Shizuoka, and a member of the Kamigata Kōdan Association. He also performs kōdan with live English subtitles." },
  { ja: "100字", en: "Medium",
    textJa: "静岡県富士市出身の講談師。上方講談協会所属、旭堂南左衛門に師事。漫才、落語の見習い、塾講師、起業を経て講談の道へ。古典講談のほか、英語字幕付きの講談や、大学で講談を教えるなど活動の幅を広げている。",
    textEn: "Kyokudo Minamifuji is a kōdan storyteller from Fuji, Shizuoka, and a member of the Kamigata Kōdan Association, trained under Kyokudo Nanzaemon. He came to kōdan by way of manzai comedy, a rakugo apprenticeship, teaching and running his own business. Alongside the classics, he performs with live English subtitles and teaches kōdan at university." },
  { ja: "300字", en: "Long",
    textJa: "静岡県富士市出身の講談師。上方講談協会所属、旭堂南左衛門に師事。17歳のとき漫才で吉本伝馬町劇場の舞台に立ち、高校卒業後は吉本興業の養成所・東京NSCに1期生として入る。19歳で渡米しコメディアンを目指すが、言葉の壁に阻まれ帰国。2002年から落語界の名人のもとで見習いとして1年間修行した。その後、大手学習塾の講師、地元・富士での起業を経て、大学の教壇にも立つ。2019年に講談の稽古を始め、2023年9月に「南不二」の名を授かる。2025年からは英語字幕付きの講談に取り組み、「講談界のカリフォルニアロール」を掲げて、講談を言葉の壁の向こうへ届けている。",
    textEn: "Kyokudo Minamifuji is a kōdan storyteller from Fuji, Shizuoka, and a member of the Kamigata Kōdan Association, trained under Kyokudo Nanzaemon. At 17 he took the stage as a manzai comedian at Yoshimoto’s Tenmacho Theater, and after high school joined the first class of Yoshimoto’s Tokyo NSC comedy school. At 19 he went to California to become a comedian, but the language barrier sent him home. From 2002 he spent a year as an apprentice to a great rakugo master, then taught at a major cram school, started his own business in Fuji and began teaching at university. He started training in kōdan in 2019 and received the name Minamifuji in September 2023. Since 2025 he has performed kōdan with live English subtitles — calling himself “the California Roll of kōdan,” he carries the art beyond the language barrier." }
];
const PRESS_PHOTOS = [
  { src: "/images/profile/minamifuji-senzai.jpg", thumb: "/images/profile/minamifuji-senzai.webp", w: 2000, h: 1333,
    ja: "宣材写真（横）", en: "Promo photo (landscape)", altJa: "赤い着物で釈台を前に張扇を構える旭堂南不二", altEn: "Minamifuji in a red kimono, fan raised behind his storytelling desk" },
  { src: "/images/profile/minamifuji-main.jpg", thumb: "/images/profile/minamifuji-main.webp", w: 1273, h: 1536,
    ja: "宣材写真（縦）", en: "Promo photo (portrait)", altJa: "扇子を手に笑顔で高座に座る旭堂南不二", altEn: "Minamifuji smiling on stage with a folding fan" }
];
function pressSection(en) {
  const profiles = PROFILES.map(p => `<details class="mf-press-profile"><summary>${t(en, "プロフィール " + p.ja, "Profile — " + p.en, "span")}</summary>` +
    `<p class="mf-press-text" data-ja="${esc(p.textJa)}" data-en="${esc(p.textEn)}">${esc(en ? p.textEn : p.textJa)}</p>` +
    t(en, "コピー", "Copy", "button", ' type="button" class="mf-press-copy"') + "</details>").join("");
  const photos = PRESS_PHOTOS.map(p => `<figure class="mf-press-photo">` +
    `<img src="${p.thumb}" width="${p.w}" height="${p.h}" alt="${esc(en ? p.altEn : p.altJa)}" data-en-alt="${esc(p.altEn)}" loading="lazy" decoding="async">` +
    `<figcaption>${t(en, p.ja, p.en, "span")}<a href="${p.src}" download data-ja="ダウンロード" data-en="Download">${en ? "Download" : "ダウンロード"}</a></figcaption></figure>`).join("");
  return `<section class="mf-press" id="press" aria-labelledby="mf-press-title"><div class="wrap">
    <div class="eyebrow">FOR ORGANIZERS</div>
    ${t(en, "主催者の方へ", "For organizers", "h2", ' id="mf-press-title"')}
    ${t(en, "チラシや告知に、プロフィールと写真をお使いください。", "Feel free to use this profile and these photos for your flyers and announcements.", "p", ' class="mf-press-lead"')}
    <div class="mf-press-grid"><div class="mf-press-profiles">${profiles}</div><div class="mf-press-photos">${photos}</div></div>
    ${t(en, "写真は公演の告知・報道にお使いいただけます。トリミングは可、それ以外の加工はご遠慮ください。", "Photos may be used to announce or report on performances. Cropping is fine; please do not otherwise alter them.", "p", ' class="mf-press-note"')}
  </div></section>`;
}

const SCRIPT = `<script id="mf-agent-redesign-script">
(function(){
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest(".mf-press-copy");
    if(b){
      var p=b.parentNode.querySelector(".mf-press-text");var txt=p?p.textContent:"";
      var done=function(){var o=b.textContent;b.textContent=document.documentElement.lang==="en"?"Copied":"コピーしました";setTimeout(function(){b.textContent=o},1600)};
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done,function(){})}
      else{var r=document.createRange();r.selectNodeContents(p);var s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand("copy");done()}catch(x){}}
      if(typeof gtag==="function")gtag("event","press_copy",{});
      return;
    }
    var a=e.target.closest&&e.target.closest("a");if(!a||typeof gtag!=="function")return;
    var h=a.getAttribute("href")||"";
    var type=h.indexOf("docs.google.com/forms")>-1?"form":h.indexOf("mailto:")===0?"mail":(h==="#invite"||h.indexOf("#plan-")===0)?"invite_link":a.hasAttribute("download")?"press_download":"";
    if(type)gtag("event","inquiry_click",{link_type:type,link_text:(a.textContent||"").trim().slice(0,40)});
  },true);
})();
</script>`;

const STYLE = `<style id="mf-agent-redesign-style">
.mf-trust{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 26px;padding:16px 20px;background:#1b1b1a;color:#e9dcc6;font-size:.82rem;letter-spacing:.04em;border-top:1px solid rgba(217,189,137,.25)}
.mf-trust>span{position:relative;white-space:nowrap}
.mf-trust a{color:inherit;text-decoration:none;border-bottom:1px solid rgba(207,171,117,.55)}
.mf-trust>span+span:before{content:"";position:absolute;left:-14px;top:50%;width:3px;height:3px;margin-top:-1px;border-radius:50%;background:#cfab75}
#mf-three-paths .mf-path-card h3{margin-top:12px}
#mf-three-paths .mf-offer-for{display:block;margin:0 0 18px;color:#cfab75;font-size:.8rem;line-height:1.7}
.mf-video{padding:72px 0;background:#fffdf8}
.mf-video .wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,300px);gap:48px;align-items:center}
.mf-video h2{margin:8px 0 14px;font:500 clamp(1.7rem,4.6vw,2.8rem)/1.4 "Yu Mincho","Hiragino Mincho ProN",serif}
.mf-video p{margin:0 0 22px;color:#756d62;line-height:1.95;max-width:520px}
.mf-video-cta{font-weight:700;color:#9f2d26;text-decoration:none;border-bottom:1px solid currentColor;padding-bottom:3px}
.mf-video-frame{width:100%;max-width:300px;justify-self:end}
.mf-immersive{background:#15130f}
.mf-immersive .eyebrow,.mf-immersive .mf-immersive-note{color:#cfab75}
.mf-immersive h2{color:#fffdf8;text-wrap:balance;word-break:auto-phrase}
.mf-immersive p{color:#d5cbbb}
.mf-immersive-note{display:block;font-size:.8rem;line-height:1.7}
.mf-invite .mf-plan-fee{font-weight:700;color:var(--ink,#1b1b1a)}
.mf-hero-services{margin:14px 0 0;color:#e5c99e;font-size:.92rem;letter-spacing:.06em;line-height:1.7}
.hero .actions{margin-top:20px;flex-wrap:wrap!important;gap:10px!important}
.hero .actions .btn{margin:0!important;padding-left:18px!important;padding-right:18px!important;white-space:nowrap}
.hero .hero-sub{text-wrap:balance;word-break:auto-phrase}
.hero .hero-sub .mf-line{display:inline-block}
html:lang(ja) .hero .hero-sub .mf-line+.mf-line{margin-left:.3em}
.mf-plan[id]{scroll-margin-top:90px}
.mf-press{padding:64px 0;background:#f6f1e8;border-top:1px solid #e4d9c6}
.mf-press h2{margin:8px 0 8px;font:500 clamp(1.6rem,4vw,2.3rem)/1.4 "Yu Mincho","Hiragino Mincho ProN",serif}
.mf-press-lead{margin:0 0 24px;color:#756d62}
.mf-press-grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:28px;align-items:start}
.mf-press-profile{border-top:1px solid #dccfb9;padding:12px 0}
.mf-press-profile:last-child{border-bottom:1px solid #dccfb9}
.mf-press-profile summary{cursor:pointer;font-weight:700;color:#1b1b1a;list-style:none}
.mf-press-profile summary::-webkit-details-marker{display:none}
.mf-press-profile summary:after{content:"＋";float:right;color:#9f2d26}
.mf-press-profile[open] summary:after{content:"－"}
.mf-press-text{margin:12px 0 10px;color:#3b3731;font-size:.9rem;line-height:1.95}
.mf-press-copy{padding:6px 14px;border:1px solid #9f2d26;background:#fff;color:#9f2d26;font-weight:700;font-size:.8rem;cursor:pointer}
.mf-press-photos{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mf-press-photo{margin:0}
.mf-press-photo img{display:block;width:100%!important;height:auto!important;aspect-ratio:4/3;object-fit:cover;object-position:center 25%}
.mf-press-photo figcaption{display:flex;justify-content:space-between;gap:6px;margin-top:6px;font-size:.78rem;color:#756d62}
.mf-press-photo a{color:#9f2d26;font-weight:700}
.mf-press-note{margin:18px 0 0;font-size:.78rem;color:#8a8175}
@media(max-width:850px){
  .hero .mf-mobile-hero-photo{max-height:36svh!important;object-fit:cover!important;object-position:center 18%!important}
  .hero-inner{padding-top:16px!important}
  .hero-inner::before{margin-bottom:10px!important}
  html body .hero .hero-kicker{font-size:1rem!important;letter-spacing:.35em!important;margin-bottom:4px!important;line-height:1.6!important}
  html body .hero h1{font-size:clamp(2.2rem,9.5vw,2.9rem)!important}
  .hero .roman{margin-top:4px!important}
  .hero .hero-lead{margin-top:12px!important;font-size:clamp(1.2rem,5.4vw,1.5rem)!important}
  .hero .hero-sub{margin-top:8px!important;font-size:.9rem}
  .mf-hero-services{margin-top:8px;font-size:.8rem}
  .hero .actions{margin-top:14px;display:grid!important;grid-template-columns:repeat(3,1fr);gap:8px!important}
  .hero .actions .btn{margin:0!important;text-align:center;padding-left:6px!important;padding-right:6px!important}
  .hero .actions .primary{grid-column:1/-1}
}
@media(max-width:760px){
  .mf-press{padding:50px 0}
  .mf-press-grid{grid-template-columns:1fr}
  .mf-trust{justify-content:flex-start;gap:8px 16px;font-size:.78rem;padding:14px 18px}
  .mf-trust>span+span:before{display:none}
  .mf-trust>span{padding-left:8px;border-left:2px solid #cfab75;line-height:1.3}
  .mf-video{padding:56px 0}
  .mf-video .wrap{grid-template-columns:1fr;gap:26px}
  .mf-video-frame{justify-self:center;max-width:260px}
}
</style>`;

export default function applyAgentRedesign(html, path) {
  if (!["/", "/en", "/en/"].includes(path) || html.includes('id="mf-agent-redesign-style"')) return html;
  const en = path !== "/";

  html = hero(html, en);
  html = dock(html, en);
  html = meta(html, en);
  html = planAnchors(html);

  // 三つの講談（旧「講談との出会い方、三つ。」を差し替え）を取り出しておく
  html = html.replace(/<section class="mf-three-paths"[\s\S]*?<\/section>\s*/, "");
  // ヒーロー直後：実績の帯 → 三つの講談 → 動画
  html = html.replace(/(<section class="hero">[\s\S]*?<\/section>)/, m => m + "\n" + trustBar(en) + "\n" + offerSection(en) + "\n" + videoSection(en) + "\n" + immersiveSection(en));

  // 「出演依頼」はすべて「こんな場にお呼びください」欄へ
  html = html.replace(/href="#contact"( data-ja="出演依頼")/g, 'href="#invite"$1');

  html = html.replace('<section class="contact" id="contact">', () => pressSection(en) + '\n  <section class="contact" id="contact">');
  html = html.replace("</body>", () => SCRIPT + "\n</body>");
  if (!html.includes('id="mfv-script"')) html = html.replace("</body>", () => VIDEO_SCRIPT + "\n</body>");
  return html.replace("</head>", () => STYLE + "\n</head>");
}
