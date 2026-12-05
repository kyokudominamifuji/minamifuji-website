// トップページの「出演を頼む人（主催者）向け」並べ替え。2026-12-05 オーナー決定。
// seo-title-worker.js で polishHomepage の後（英語化の前）に呼ぶ。
// 並び：ヒーロー（＋実績の帯）→ 三つの講談 → 動画 → 出演情報 → …（以下は従来どおり）
import { SCENE_VIDEO } from "./gallery.js";
import { VIDEO_SCRIPT } from "./videos.js";

const esc = (s = "") => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
// data-ja / data-en は言語切り替え（JS）と en-final-pass.js 用
const t = (en, ja, eng, tag, attrs = "") => `<${tag}${attrs} data-ja="${esc(ja)}" data-en="${esc(eng)}">${esc(en ? eng : ja)}</${tag}>`;

function hero(html, en) {
  return html
    .replace(/<p class="hero-lead"[^>]*>[\s\S]*?<\/p>/, () => t(en, "講談界のカリフォルニアロール", "The California Roll of kōdan", "p", ' class="hero-lead"'))
    .replace(/<p class="hero-sub"[^>]*>[\s\S]*?<\/p>/, () => t(en,
      "笑いで世界に挑み、言葉の壁に敗れた男が、講談で、その壁を越えにいく。",
      "He once took on the world with comedy and lost to the language barrier. Now, through kōdan, he is going back to cross it.",
      "p", ' class="hero-sub"'))
    .replace(/(<section class="hero">[\s\S]*?)<div class="actions">[\s\S]*?<\/div>/, (m, head) => head + '<div class="actions">' +
      t(en, "出演のご相談", "Book a performance", "a", ' class="btn primary" href="#invite"') +
      t(en, "高座を観る", "Watch", "a", ' class="btn" href="#mf-video"') +
      t(en, "出演情報", "Schedule", "a", ' class="btn" href="#stage"') +
      "</div>");
}

function trustBar(en) {
  const items = [
    ["上方講談協会 所属", "Member, Kamigata Kōdan Association"],
    ["旭堂南左衛門に師事", "Trained under Kyokudo Nanzaemon"],
    ["『東西寄席演芸家名鑑3』掲載", "Listed in the Tōzai Yose Engeika Meikan 3"],
    ["Yahoo!ニュース エキスパート掲載", "Featured on Yahoo! News Expert"],
    ["大学で講談を教える", "Teaches kōdan at university"]
  ];
  return `<div class="mf-trust" role="list" aria-label="${en ? "Credentials" : "実績"}">` +
    items.map(([ja, eng]) => t(en, ja, eng, "span", ' role="listitem"')).join("") + "</div>";
}

function offerSection(en) {
  const cards = [
    { no: "01", ja: "笑える講談", eng: "Kōdan that makes you laugh",
      bodyJa: "漫才で磨いた「間」で、初めての方も笑って聴ける古典講談を。",
      bodyEn: "Classic tales, told with timing honed on the comedy stage — easy to enjoy, even for first-timers.",
      forJa: "講談会・地域の催し・宿泊施設", forEn: "Kōdan nights, community events, hotels",
      href: "#invite", linkJa: "出演のご相談", linkEn: "Book a performance" },
    { no: "02", ja: "英語字幕講談", eng: "Kōdan with English subtitles",
      bodyJa: "語りは日本語、字幕は英語。海外の方も日本の方も、同じ場面で笑い、胸を熱くする。",
      bodyEn: "Told in Japanese with English subtitles, so guests from abroad and from Japan laugh and feel at the very same moment.",
      forJa: "宿泊施設・観光施設・国際交流", forEn: "Hotels, tourist sites, international exchange",
      href: en ? "/en/english-kodan" : "/english-kodan", linkJa: "英語字幕講談について", linkEn: "About subtitled kōdan" },
    { no: "03", ja: "教える講談", eng: "Kōdan that teaches",
      bodyJa: "大学で講談を教える講談師が、「語る力」「伝える力」を授業と研修に。",
      bodyEn: "A storyteller who teaches kōdan at university brings the power of speaking and storytelling to classrooms and workplaces.",
      forJa: "学校・大学・企業研修・講演", forEn: "Schools, universities, corporate training, talks",
      href: "#invite", linkJa: "出演のご相談", linkEn: "Book a performance" }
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
    t(en, "笑わせて、教えて、語る。", "Laugh. Learn. Listen.", "h2", ' id="mf-paths-title"') + "</div>" +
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
      ${t(en, "出演のご相談 →", "Book a performance →", "a", ' class="mf-video-cta" href="#invite"')}
    </div>
    <div class="mf-scene-video mf-video-frame">
      <button type="button" class="mfv-play" data-mfv-src="${esc(v.src)}" data-mfv-title="${esc(en ? v.label_en : v.label)}" aria-label="${esc(en ? v.label_en : v.label)}" data-en-aria-label="${esc(v.label_en)}">
        <img src="${esc(v.poster)}" width="720" height="1280" alt="" loading="lazy" decoding="async">
        <span class="mf-scene-play" aria-hidden="true"></span>
      </button>
    </div>
  </div></section>`;
}

const STYLE = `<style id="mf-agent-redesign-style">
.mf-trust{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 26px;padding:16px 20px;background:#1b1b1a;color:#e9dcc6;font-size:.82rem;letter-spacing:.04em;border-top:1px solid rgba(217,189,137,.25)}
.mf-trust span{position:relative;white-space:nowrap}
.mf-trust span+span:before{content:"";position:absolute;left:-14px;top:50%;width:3px;height:3px;margin-top:-1px;border-radius:50%;background:#cfab75}
#mf-three-paths .mf-path-card h3{margin-top:12px}
#mf-three-paths .mf-offer-for{display:block;margin:0 0 18px;color:#cfab75;font-size:.8rem;line-height:1.7}
.mf-video{padding:72px 0;background:#fffdf8}
.mf-video .wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,300px);gap:48px;align-items:center}
.mf-video h2{margin:8px 0 14px;font:500 clamp(1.7rem,4.6vw,2.8rem)/1.4 "Yu Mincho","Hiragino Mincho ProN",serif}
.mf-video p{margin:0 0 22px;color:#756d62;line-height:1.95;max-width:520px}
.mf-video-cta{font-weight:700;color:#9f2d26;text-decoration:none;border-bottom:1px solid currentColor;padding-bottom:3px}
.mf-video-frame{width:100%;max-width:300px;justify-self:end}
.mf-invite .mf-plan-fee{font-weight:700;color:var(--ink,#1b1b1a)}
@media(max-width:760px){
  .mf-trust{justify-content:flex-start;gap:8px 16px;font-size:.78rem;padding:14px 18px}
  .mf-trust span+span:before{display:none}
  .mf-trust span{padding-left:8px;border-left:2px solid #cfab75;line-height:1.3}
  .mf-video{padding:56px 0}
  .mf-video .wrap{grid-template-columns:1fr;gap:26px}
  .mf-video-frame{justify-self:center;max-width:260px}
}
</style>`;

export default function applyAgentRedesign(html, path) {
  if (!["/", "/en", "/en/"].includes(path) || html.includes('id="mf-agent-redesign-style"')) return html;
  const en = path !== "/";

  html = hero(html, en);

  // 三つの講談（旧「講談との出会い方、三つ。」を差し替え）を取り出しておく
  html = html.replace(/<section class="mf-three-paths"[\s\S]*?<\/section>\s*/, "");
  // ヒーロー直後：実績の帯 → 三つの講談 → 動画
  html = html.replace(/(<section class="hero">[\s\S]*?<\/section>)/, m => m + "\n" + trustBar(en) + "\n" + offerSection(en) + "\n" + videoSection(en));

  // 「出演依頼」はすべて「こんな場にお呼びください」欄へ
  html = html.replace(/href="#contact"( data-ja="出演依頼")/g, 'href="#invite"$1');

  if (!html.includes('id="mfv-script"')) html = html.replace("</body>", () => VIDEO_SCRIPT + "\n</body>");
  return html.replace("</head>", () => STYLE + "\n</head>");
}
