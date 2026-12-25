// 公演ごとの専用ページ  /events/YYYY-MM-DD（日本語）  /en/events/YYYY-MM-DD（英語）
//
// src/events.json に "page" と "detail_url": "/events/YYYY-MM-DD" がある公演だけ、自動でページになる。
// 日時・会場・料金・演目は公演データをそのまま使い、このファイルには公演ごとの内容を書かない。
// 公演日を過ぎると「終了しました」の記録ページになり、予約の案内は消える（URLは残す）。
import { eventJsonLd } from "./worker.js";
import { NAME_NOTRANSLATE_SCRIPT } from "./name-notranslate.js";
import EVENTS from "./events.json";

const ORIGIN = "https://kyokudominamifuji.com";
const GA_MEASUREMENT_ID = "G-YECMYPV67K";

export const EVENT_PAGES = EVENTS.filter(e =>
  e && e.page && e.status !== "hidden" && e.status !== "draft" && /^\/events\/\d{4}-\d{2}-\d{2}$/.test(e.detail_url || ""));

const T = {
  ja: { home: "/", site: "旭堂南不二", date: "日時", venue: "会場", price: "料金", capacity: "定員", organizer: "主催", contact: "お問い合わせ", program: "演目と出演者", booking: "ご予約", mail: "メールで予約する", tel: "電話", map: "地図を見る ↗", flyer: "チラシ", enlarge: "タップすると拡大できます", ended: "この公演は終了しました。", all: "ほかの公演を見る →", back: "公式サイト トップへ", footer: "一席一会。二つとない講談を。", copy: "© オフィス オンリースカイ", lang: "English" },
  en: { home: "/en/", site: "Kyokudo Minamifuji", date: "Date & time", venue: "Venue", price: "Admission", capacity: "Capacity", organizer: "Organizer", contact: "Contact", program: "Program", booking: "Booking", mail: "Book by email", tel: "Call", map: "Map ↗", flyer: "Flyer (Japanese)", enlarge: "Tap to enlarge", ended: "This performance has ended.", all: "See other performances →", back: "Official website", footer: "One performance, one encounter. One-of-a-kind kōdan.", copy: "© Office Only Sky", lang: "日本語" }
};

function esc(value = "") {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function tokyoToday() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function formatDate(date, lang) {
  const at = new Date(`${date}T12:00:00Z`);
  if (lang === "en") return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(at);
  const [y, m, d] = date.split("-").map(Number);
  return `${y}年${m}月${d}日（${"日月火水木金土"[at.getUTCDay()]}）`;
}

function programList(e, lang) {
  const items = (lang === "en" && e.program_en ? e.program_en.split(/\s+\/\s+/) : String(e.program_ja || "").split(/\s*／\s*/)).filter(Boolean);
  return items.map(item => {
    const [, name, piece] = item.match(lang === "en" ? /^(.+?)\s+—\s+(.+)$/ : /^(.+?)(『.+』)$/) || [];
    if (!piece) return `<li class="ev-break">${esc(item)}</li>`;
    const own = /南不二|Minamifuji/.test(name);
    return `<li${own ? ' class="ev-own"' : ""}><span>${esc(name)}</span><b>${esc(piece)}</b></li>`;
  }).join("");
}

export function eventSitemapEntries() {
  return EVENT_PAGES.map(e => {
    const ja = `${ORIGIN}${e.detail_url}`;
    const en = `${ORIGIN}/en${e.detail_url}`;
    const alt = `<xhtml:link rel="alternate" hreflang="ja" href="${ja}" /><xhtml:link rel="alternate" hreflang="en" href="${en}" />`;
    return [ja, en].map(u => `  <url><loc>${u}</loc><lastmod>${e.page.updated || e.date}</lastmod>${alt}</url>\n`).join("");
  }).join("");
}

function pageHtml(e, lang) {
  const en = lang === "en";
  const t = T[lang];
  const p = e.page;
  const pick = (o, key) => (en && o[`${key}_en`]) || o[`${key}_ja`] || "";
  const ended = e.date < tokyoToday();
  const url = `${ORIGIN}${en ? "/en" : ""}${e.detail_url}`;
  const heading = pick(p, "heading") || pick(e, "title");
  const date = formatDate(e.date, lang);
  const [venueName, venueRest = ""] = pick(e, "venue").split(/\s*·\s*/);
  const title = `${heading}${en ? ` | ${date}` : `｜${date}`}${ended ? (en ? " (ended)" : "（終了）") : ""}${en ? " | " : "｜"}${t.site}`;
  const description = [`${date} ${pick(e, "time")}`, venueName, pick(e, "price"), pick(p, "lead")].filter(Boolean).join(en ? ". " : "。").replace(/\.\. /g, ". ");
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(e.venue_ja || "").replace(/（[^）]*）/g, "").replace(/\s*·\s*/, " "))}`;
  const book = !ended && /^(https?:|mailto:)/.test(e.reservation_url || "") ? e.reservation_url : "";
  const tel = !ended && p.phone ? `tel:${p.phone.replace(/-/g, "")}` : "";
  const ld = ended ? "" : `<script type="application/ld+json">${JSON.stringify(eventJsonLd({ ...e, title_ja: p.heading_ja || e.title_ja, title_en: p.heading_en || e.title_en }, lang)).replace(/</g, "\\u003c")}</script>`;
  const row = (k, v) => v ? `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>` : "";
  const buttons = [
    book ? `<a class="ev-btn primary" data-book href="${esc(book)}">${esc(t.mail)}</a>` : "",
    tel ? `<a class="ev-btn" data-book href="${tel}">${esc(t.tel)} ${esc(p.phone)}</a>` : ""
  ].join("");
  const program = programList(e, lang);
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="ja" href="${ORIGIN}${e.detail_url}">
<link rel="alternate" hreflang="en" href="${ORIGIN}/en${e.detail_url}">
<link rel="alternate" hreflang="x-default" href="${ORIGIN}${e.detail_url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="旭堂南不二｜Kyokudo Minamifuji">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ORIGIN}/images/og/minamifuji-og.jpg">
<meta property="og:locale" content="${en ? "en_US" : "ja_JP"}">
<meta name="twitter:card" content="summary_large_image">
${ld}
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');</script>
<style>
:root{--ink:#15130f;--paper:#f5efe4;--paper2:#fffdf8;--red:#9f2d26;--gold:#b1884f;--muted:#6b6459;--line:rgba(21,19,15,.15);--serif:"Yu Mincho","Hiragino Mincho ProN",serif}
*{box-sizing:border-box}
body{margin:0;color:var(--ink);background:var(--paper2);font-family:"Yu Gothic","Hiragino Kaku Gothic ProN",system-ui,sans-serif;line-height:1.85}
a{color:inherit}
a:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.ev-wrap{width:min(960px,calc(100% - 40px));margin:auto}
.ev-top{background:#11100d;color:#fff;padding-bottom:48px}
.ev-head{display:flex;align-items:center;justify-content:space-between;height:68px}
.ev-brand{text-decoration:none;font-family:var(--serif);letter-spacing:.08em}
.ev-lang{border:1px solid rgba(255,255,255,.5);border-radius:99px;padding:6px 14px;font-size:.82rem;text-decoration:none}
.ev-date{margin:36px 0 8px;color:#d6b67b;font-weight:700;letter-spacing:.06em}
h1{margin:0;font-family:var(--serif);font-weight:500;font-size:clamp(1.9rem,6.4vw,3.4rem);line-height:1.35;${en ? "" : "word-break:keep-all;"}overflow-wrap:anywhere}
.ev-lead{max-width:640px;margin:20px 0 0;color:#efe8dc}
.ev-ended{display:inline-block;margin:20px 0 0;padding:8px 14px;border:1px solid #d6b67b;color:#d6b67b;font-weight:700}
.ev-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}
.ev-btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 22px;border:1px solid currentColor;text-decoration:none;font-weight:700}
.ev-btn.primary{background:var(--red);border-color:var(--red);color:#fff}
section{padding:52px 0;border-bottom:1px solid var(--line)}
section.paper{background:var(--paper)}
h2{margin:0 0 18px;font-family:var(--serif);font-weight:500;font-size:clamp(1.45rem,4.6vw,2.1rem);line-height:1.4}
dl{margin:0;border-top:1px solid var(--ink)}
dl div{display:grid;gap:2px;padding:14px 0;border-bottom:1px solid var(--line)}
dt{font-weight:800;font-size:.85rem;color:var(--muted)}
dd{margin:0}
dd a{color:var(--red);font-weight:700}
.ev-program{list-style:none;margin:0;padding:0;border-top:1px solid var(--ink)}
.ev-program li{display:grid;gap:0 20px;padding:13px 0;border-bottom:1px solid var(--line)}
.ev-program span{color:var(--muted);font-size:.92rem}
.ev-program b{font-family:var(--serif);font-weight:600;font-size:1.12rem}
.ev-program .ev-own span,.ev-program .ev-own b{color:var(--red)}
.ev-program .ev-break{display:block;text-align:center;color:var(--muted);font-size:.9rem;letter-spacing:.1em}
.ev-story{max-width:680px;margin:0;font-family:var(--serif);font-size:1.06rem;line-height:2}
.ev-flyer{margin:0;max-width:440px}
.ev-flyer img{display:block;width:100%;height:auto;border:1px solid var(--line)}
.ev-flyer figcaption{margin-top:8px;color:var(--muted);font-size:.85rem}
.ev-all{display:inline-block;margin-top:28px;color:var(--red);font-weight:700}
footer{padding:40px 0;text-align:center;background:#11100d;color:#d8d0c4;font-family:var(--serif)}
footer p{margin:0 0 6px}
@media (min-width:700px){dl div{grid-template-columns:150px 1fr}.ev-program li{grid-template-columns:220px 1fr;align-items:baseline}}
@media (max-width:480px){.ev-btn{width:100%}}
</style>
</head>
<body>
<header class="ev-top"><div class="ev-wrap">
  <div class="ev-head"><a class="ev-brand" href="${t.home}">${t.site}</a><a class="ev-lang" href="${en ? "" : "/en"}${e.detail_url}" hreflang="${en ? "ja" : "en"}" lang="${en ? "ja" : "en"}">${t.lang}</a></div>
  <p class="ev-date"><time datetime="${esc(e.date)}">${esc(date)}</time></p>
  <h1>${esc(heading).replace(/ /g, en ? " " : " <wbr>")}</h1>
  ${ended ? `<p class="ev-ended">${esc(t.ended)}</p>` : `<p class="ev-lead">${esc(pick(p, "lead"))}</p>`}
  ${buttons ? `<div class="ev-actions">${buttons}</div>` : ""}
</div></header>
<main>
<section><div class="ev-wrap">
  <dl>
    ${row(t.date, `${esc(date)}<br>${esc(pick(e, "time"))}`)}
    ${row(t.venue, `${esc(venueName)}<br>${p.postal_code ? `〒${esc(p.postal_code)} ` : ""}${esc(venueRest)}<br><a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer">${esc(t.map)}</a>`)}
    ${row(t.price, esc(pick(e, "price")))}
    ${row(t.capacity, esc(pick(e, "capacity")))}
    ${tel ? row(t.booking, `${book.startsWith("mailto:") ? `<a data-book href="${esc(book)}">${esc(book.slice(7).split("?")[0])}</a><br>` : ""}<a data-book href="${tel}">${esc(p.phone)}</a>${pick(p, "phone_note") ? (en ? ` (${esc(pick(p, "phone_note"))})` : `（${esc(pick(p, "phone_note"))}）`) : ""}`) : ""}
    ${row(t.organizer, esc(pick(p, "organizer")))}
    ${ended ? "" : row(t.contact, esc(pick(p, "contact")))}
  </dl>
</div></section>
${program ? `<section class="paper"><div class="ev-wrap"><h2>${esc(t.program)}</h2><ol class="ev-program">${program}</ol></div></section>` : ""}
${pick(p, "story") ? `<section><div class="ev-wrap"><h2>${esc(pick(p, "story_heading"))}</h2><p class="ev-story">${esc(pick(p, "story"))}</p></div></section>` : ""}
<section class="paper"><div class="ev-wrap">
  ${e.flyer_url ? `<h2>${esc(t.flyer)}</h2><figure class="ev-flyer"><a href="${esc(e.flyer_url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(e.flyer_url)}" alt="${esc(en ? `${heading} — flyer` : `${heading}のチラシ`)}" loading="lazy" decoding="async"></a><figcaption>${esc(t.enlarge)}</figcaption></figure>` : ""}
  <a class="ev-all" href="${t.home}#stage">${esc(t.all)}</a>
</div></section>
</main>
<footer><p>${esc(t.footer)}</p><p>${esc(t.copy)}</p><a href="${t.home}">${esc(t.back)}</a></footer>
${en ? NAME_NOTRANSLATE_SCRIPT : ""}
<script>document.querySelectorAll('[data-book]').forEach(function(a){a.addEventListener('click',function(){gtag('event','event_booking_click',{page_path:location.pathname});});});</script>
</body>
</html>`;
}

export function eventPageResponse(path) {
  const clean = path.replace(/\/$/, "");
  const lang = clean.startsWith("/en/") ? "en" : "ja";
  const e = EVENT_PAGES.find(x => x.detail_url === (lang === "en" ? clean.slice(3) : clean));
  if (!e) return null;
  return new Response(pageHtml(e, lang), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-language": lang,
      "cache-control": "public, max-age=60",
      "x-content-type-options": "nosniff"
    }
  });
}
