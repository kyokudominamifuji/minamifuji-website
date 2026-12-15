// 英語字幕講談の特設ページ  /english-kodan（日本語）  /en/english-kodan（英語）
//
// 公開用の紹介ページ。演者用の字幕ツール（/subtitles/...）へのリンクは載せない。
// 公演は src/events.json の "subtitles_en": true の公演を自動で表示する。
// 動画は src/videos.js の category "english" を表示する（空なら欄ごと出ない）。
// 写真は下の PHOTOS に追加する（本人の実際の公演写真のみ。客席の顔が写るものは掲載許可を取る）。
// 料金・所要時間は本人確認まで載せない。
import { approvedVideos, videoCard, videoJsonLd, VIDEO_STYLE, VIDEO_SCRIPT } from "./videos.js";
import { NAME_NOTRANSLATE_SCRIPT } from "./name-notranslate.js";
import { BOOKING_FORM_ATTRS } from "./booking-form.js";

const ORIGIN = "https://kyokudominamifuji.com";
const EVENTS_URL = "https://raw.githubusercontent.com/kyokudominamifuji/minamifuji-website/main/src/events.json";
const GA_MEASUREMENT_ID = "G-YECMYPV67K";

// 例: { src: "/images/english-kodan/2026-11-21-fuji-to-ao.webp", alt_ja: "…", alt_en: "…", width: 1600, height: 1067 }
const PHOTOS = [];

export const ENGLISH_KODAN_PATHS = {
  ja: ["/english-kodan", "/english-kodan/"],
  en: ["/en/english-kodan", "/en/english-kodan/"]
};

function esc(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const T = {
  ja: {
    title: "英語字幕講談｜言葉の壁を越える、講談。｜旭堂南不二",
    description: "講談師・旭堂南不二の英語字幕講談。語りは日本語のまま、英語字幕で物語を追える講談です。宿泊施設・観光施設・大学・国際交流の催しへの出演のご相談を承ります。",
    url: `${ORIGIN}/english-kodan`,
    home: "/",
    switchHref: "/en/english-kodan",
    switchLabel: "English",
    eyebrow: "ENGLISH-SUBTITLED KŌDAN",
    h1: "言葉の壁を越える、講談。",
    h1sub: "KŌDAN WITHOUT BORDERS",
    lead: "語りは日本語のまま。英語字幕が、物語の扉をひらきます。<br>日本語がわからない方も、張り扇の音と語りの熱を、その場で味わえる講談です。",
    ctaSchedule: "動画を見る",
    ctaInvite: "出演を相談する",
    aboutEyebrow: "ABOUT",
    aboutH: "英語字幕講談とは",
    about: [
      "講談は、張り扇で釈台を打ちながら、ひとりで歴史や物語を語る日本の伝統話芸です。",
      "旭堂南不二の英語字幕講談では、語りはいつもの日本語のまま、内容を英語字幕で映し出します。言葉がわからなくても、物語の筋と登場人物の気持ちを追いかけながら、生の高座を楽しめます。"
    ],
    videoEyebrow: "WATCH",
    videoH: "動画で見る、英語字幕講談",
    photosH: "公演の様子",
    howEyebrow: "HOW IT WORKS",
    howH: "字幕の仕組み",
    how: [
      ["01", "準備する", "台本をもとに、英語訳と、人名・地名などの用語をあらかじめ用意します。"],
      ["02", "語る", "高座では、いつもどおり日本語で語ります。"],
      ["03", "映す", "語りの進行に合わせて、英語字幕をモニターやスクリーンに映します。"]
    ],
    fujiEyebrow: "FUJI TO AO",
    fujiH: "富士と碧の講談席",
    fuji: "富士駅前のゲストハウス「富士と碧」で、英語字幕付きの講談席を開いています。宿泊のお客様も、地域の方も、同じ高座を囲みます。",
    upcomingH: "これからの英語字幕講談",
    noUpcoming: "次回の日程は、決まり次第お知らせします。",
    allShows: "すべての公演を見る →",
    book: "予約・お問い合わせ ↗",
    mediaNote: "2025年8月、Yahoo!ニュース エキスパートで、英語字幕付き講談への挑戦と「富士と碧」での講談会が紹介されました（記事の配信は終了しています）。",
    inviteEyebrow: "INVITE",
    inviteH: "海外のお客様を迎える場に、講談を。",
    inviteLead: "インバウンド・国際交流の場への出演をご相談ください。",
    places: ["宿泊施設・旅館・ゲストハウス", "観光施設・文化施設・博物館", "大学・学校（留学生向けの授業や交流会）", "国際交流の催し・海外ゲストのおもてなし"],
    planRows: [
      ["内容", "古典講談・創作講談から、場に合わせて演目をご提案します。"],
      ["時間・料金", "内容や会場に合わせてご相談ください。"],
      ["設備", "字幕を映すモニターまたはスクリーンを使います。会場の設備に合わせてご相談ください。"]
    ],
    mailSubject: "英語字幕講談の出演相談",
    mailBody: "【開催希望日】\n【会場・地域】\n【催しの内容・お客様の国や人数】\n【ご希望の時間】\n【ご予算（任意）例：〜5万円／5〜10万円／10〜20万円／20万円〜】\n【お名前・ご連絡先】\n",
    mailCta: "英語字幕講談の出演を相談する",
    faqEyebrow: "FAQ",
    faqH: "よくある質問",
    faq: [
      ["日本語がわからなくても楽しめますか？", "はい。語りは日本語ですが、英語字幕で物語の筋や言葉の意味を追えます。張り扇の音や語りの迫力は、言葉を越えて伝わります。"],
      ["日本語のお客様も一緒に楽しめますか？", "はい。語りはふだんの講談と同じ日本語なので、日本語のお客様もそのまま楽しめます。"],
      ["どんな場所で公演できますか？", "宿泊施設、観光施設、大学、国際交流の催しなどでご相談を承ります。会場の広さや設備に合わせてご提案します。"],
      ["料金や時間はどのくらいですか？", "内容や会場によって異なります。お問い合わせの際に、ご希望をお知らせください。"]
    ],
    footer: "一席一会。二つとない講談を。",
    footer2: "富士山の南から、世界へ。",
    copyright: "© オフィス オンリースカイ",
    backHome: "公式サイト トップへ",
    dockSchedule: "公演日程",
    dockInvite: "出演を相談",
    dockLabel: "クイックメニュー"
  },
  en: {
    title: "English-Subtitled Kōdan | Kōdan Without Borders | Kyokudo Minamifuji",
    description: "Kōdan storytelling by Kyokudo Minamifuji, performed in Japanese with English subtitles. Available for hotels, tourist venues, universities and international events.",
    url: `${ORIGIN}/en/english-kodan`,
    home: "/en/",
    switchHref: "/english-kodan",
    switchLabel: "日本語",
    eyebrow: "ENGLISH-SUBTITLED KŌDAN",
    h1: "Kōdan Without Borders",
    h1sub: "言葉の壁を越える、講談。",
    lead: "The story is told in Japanese, as it always has been. English subtitles open the door.<br>Even without a word of Japanese, you can feel the crack of the fan and the heat of the telling — live, in the room.",
    ctaSchedule: "Watch the clips",
    ctaInvite: "Invite Minamifuji",
    aboutEyebrow: "ABOUT",
    aboutH: "What is English-subtitled kōdan?",
    about: [
      "Kōdan is a traditional Japanese storytelling art. A single performer recounts history and legend, punctuating the tale with sharp strikes of a paper fan on a small wooden desk.",
      "In Kyokudo Minamifuji's English-subtitled performances, the story is told in Japanese while English subtitles appear on screen — so you can follow the plot and the characters as the performance unfolds."
    ],
    videoEyebrow: "WATCH",
    videoH: "Watch: kōdan with live English subtitles",
    photosH: "From the performances",
    howEyebrow: "HOW IT WORKS",
    howH: "How the subtitles work",
    how: [
      ["01", "Prepare", "Before the show, the script is translated into English, and names, places and key terms are prepared."],
      ["02", "Perform", "On stage, the story is performed in Japanese, just as it always is."],
      ["03", "Display", "English subtitles appear on a monitor or screen, following the performance."]
    ],
    fujiEyebrow: "FUJI TO AO",
    fujiH: "Kōdan at Guesthouse Fuji to Ao",
    fuji: "Minamifuji holds English-subtitled kōdan nights at Guesthouse Fuji to Ao, near Fuji Station. Hotel guests and local residents share the same performance.",
    upcomingH: "Upcoming English-subtitled performances",
    noUpcoming: "The next date will be announced soon.",
    allShows: "See all performances →",
    book: "Booking & inquiries ↗",
    mediaNote: "In August 2025, Yahoo! News Japan (Expert) featured Minamifuji's English-subtitled kōdan and his performances at Fuji to Ao (the article is no longer available online).",
    inviteEyebrow: "INVITE",
    inviteH: "Bring kōdan to your international guests.",
    inviteLead: "Performances for inbound tourism and international exchange are welcome.",
    places: ["Hotels, ryokan and guesthouses", "Tourist sites, cultural facilities and museums", "Universities and schools (for international students and exchange events)", "International events and hosting overseas guests"],
    planRows: [
      ["Program", "Classic or original kōdan, chosen to suit your event."],
      ["Length & fee", "Please contact us; we will tailor them to your event and venue."],
      ["Equipment", "Subtitles are shown on a monitor or screen. Let us know what your venue has."]
    ],
    mailSubject: "English-subtitled kodan inquiry",
    mailBody: "Date:\nVenue / area:\nEvent type, audience (countries, number of people):\nPreferred length:\nBudget (optional, e.g. under ¥50k / ¥50–100k / ¥100–200k / over ¥200k):\nYour name and contact:\n",
    mailCta: "Ask about an English-subtitled performance",
    faqEyebrow: "FAQ",
    faqH: "Questions",
    faq: [
      ["Can I enjoy it without understanding Japanese?", "Yes. The story is told in Japanese, and English subtitles let you follow the plot and the meaning. The sound of the fan and the energy of the telling need no translation."],
      ["Can Japanese-speaking guests enjoy it too?", "Yes. The performance itself is ordinary Japanese kōdan, so Japanese speakers can enjoy it as it is."],
      ["Where can you perform?", "Hotels, tourist venues, universities, international events and more. We will suggest a format that fits your space and equipment."],
      ["How long is it, and what does it cost?", "It depends on the program and venue. Please tell us what you have in mind when you get in touch."]
    ],
    footer: "One performance, one encounter. One-of-a-kind kōdan.",
    footer2: "From the south of Mt. Fuji, to the world.",
    copyright: "© Office Only Sky",
    backHome: "Official website",
    dockSchedule: "Dates",
    dockInvite: "Invite",
    dockLabel: "Quick access"
  }
};

async function loadSubtitledEvents() {
  try {
    const minute = Math.floor(Date.now() / 60000);
    const res = await fetch(`${EVENTS_URL}?v=${minute}`, { headers: { "cache-control": "no-cache" } });
    if (!res.ok) return [];
    const events = await res.json();
    if (!Array.isArray(events)) return [];
    return events.filter(e => e && e.subtitles_en === true && e.date && e.status !== "hidden" && e.status !== "draft");
  } catch {
    return [];
  }
}

function tokyoToday() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function formatDate(date, lang) {
  const [y, m, d] = date.split("-").map(Number);
  const dow = new Date(`${date}T12:00:00+09:00`).getDay();
  if (lang === "en") {
    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${names[dow]}, ${months[m - 1]} ${d}, ${y}`;
  }
  return `${y}年${m}月${d}日（${"日月火水木金土"[dow]}）`;
}

function startTime(e) {
  const m = String(e.time_ja || "").match(/(\d{1,2}):(\d{2})\s*開演/) || String(e.time_en || "").match(/Start\s+(\d{1,2}):(\d{2})/);
  return m ? `${e.date}T${m[1].padStart(2, "0")}:${m[2]}:00+09:00` : e.date;
}

function eventItem(e, t, lang) {
  const en = lang === "en";
  const pick = key => (en && e[`${key}_en`]) || e[`${key}_ja`] || "";
  const link = /^(https?:|mailto:|tel:)/.test(e.reservation_url || "")
    ? `<a class="ek-book" href="${esc(e.reservation_url)}" target="_blank" rel="noopener noreferrer">${esc(t.book)}</a>`
    : "";
  return `<li class="ek-event">
          <time datetime="${esc(e.date)}">${esc(formatDate(e.date, lang))}</time>
          <b>${esc(pick("title"))}</b>
          <span>${esc(pick("venue"))}</span>
          <span>${esc(pick("time"))}</span>
          <span>${esc(pick("price"))}</span>
          ${link}
        </li>`;
}

function eventJsonLd(e, lang) {
  const en = lang === "en";
  const [venueName, ...rest] = String((en && e.venue_en) || e.venue_ja || "").split(/\s*·\s*/);
  const price = (String(e.price_ja || "").match(/([\d,]+)\s*円/) || [])[1];
  const data = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: (en && e.title_en) || e.title_ja,
    startDate: startTime(e),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: venueName,
      address: { "@type": "PostalAddress", streetAddress: rest.join(" ").trim() || venueName, addressCountry: "JP" }
    },
    description: en
      ? [e.category_en, e.tagline_en, "Japanese Kōdan with English subtitles", e.time_en, e.price_en].filter(Boolean).join(" / ")
      : [e.category_ja, e.tagline_ja, "英語字幕つき講談", e.time_ja, e.price_ja].filter(Boolean).join(" ／ "),
    image: [new URL(e.flyer_url || "/images/og/minamifuji-og.jpg", ORIGIN).href],
    performer: { "@type": "Person", name: en ? "Kyokudo Minamifuji" : "旭堂南不二", url: `${ORIGIN}/` },
    url: T[lang].url,
    inLanguage: "ja"
  };
  if (price) {
    data.offers = {
      "@type": "Offer",
      price: price.replace(/,/g, ""),
      priceCurrency: "JPY",
      url: /^https?:/.test(e.reservation_url || "") ? e.reservation_url : T[lang].url,
      validFrom: "2026-01-01T00:00:00+09:00"
    };
  }
  return data;
}

function pageHtml(lang, events) {
  const t = T[lang];
  const en = lang === "en";
  const today = tokyoToday();
  const upcoming = events.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const videos = approvedVideos(v => v.category === "english");

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: t.title,
      description: t.description,
      url: t.url,
      inLanguage: lang,
      about: { "@type": "Person", name: en ? "Kyokudo Minamifuji" : "旭堂南不二", alternateName: en ? "旭堂南不二" : "Kyokudo Minamifuji", url: `${ORIGIN}/` }
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: t.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))
    },
    ...upcoming.map(e => eventJsonLd(e, lang)),
    ...videos.map(v => videoJsonLd(v, lang))
  ];

  const videoSection = videos.length ? `
  <section class="ek-section" id="video" aria-labelledby="ek-video-h">
    <div class="ek-wrap">
      <p class="ek-eyebrow">${t.videoEyebrow}</p>
      <h2 id="ek-video-h">${esc(t.videoH)}</h2>
      <div class="mfv-row">${videos.map(v => videoCard(v, lang)).join("")}</div>
    </div>
  </section>` : "";

  const photoSection = PHOTOS.length ? `
  <section class="ek-section" aria-labelledby="ek-photo-h">
    <div class="ek-wrap">
      <h2 id="ek-photo-h">${esc(t.photosH)}</h2>
      <div class="ek-photos">${PHOTOS.map(p => `<img src="${esc(p.src)}" alt="${esc(en ? p.alt_en : p.alt_ja)}" width="${Number(p.width) || 1600}" height="${Number(p.height) || 1067}" loading="lazy" decoding="async">`).join("")}</div>
    </div>
  </section>` : "";

  const upcomingList = upcoming.length
    ? `<ul class="ek-events">${upcoming.map(e => eventItem(e, t, lang)).join("")}</ul>`
    : `<p class="ek-muted">${esc(t.noUpcoming)}</p>`;

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.description)}">
<link rel="canonical" href="${t.url}">
<link rel="alternate" hreflang="ja" href="${ORIGIN}/english-kodan">
<link rel="alternate" hreflang="en" href="${ORIGIN}/en/english-kodan">
<link rel="alternate" hreflang="x-default" href="${ORIGIN}/en/english-kodan">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="旭堂南不二｜Kyokudo Minamifuji">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.description)}">
<meta property="og:url" content="${t.url}">
<meta property="og:image" content="${ORIGIN}/images/og/minamifuji-og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${en ? "en_US" : "ja_JP"}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" as="image" href="/images/profile/minamifuji-main.webp">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');</script>
<style>
:root{--ink:#15130f;--paper:#f5efe4;--paper2:#fffdf8;--red:#9f2d26;--gold:#b1884f;--muted:#756d62;--line:rgba(21,19,15,.15)}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;color:var(--ink);background:var(--paper2);font-family:"Yu Gothic","Hiragino Kaku Gothic ProN",system-ui,sans-serif;line-height:1.85;padding-bottom:76px}
a{color:inherit}
a:focus-visible,button:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.ek-wrap{width:min(1080px,calc(100% - 40px));margin:auto}
.ek-head{position:absolute;top:0;left:0;right:0;z-index:5;color:#fff}
.ek-head .ek-wrap{display:flex;align-items:center;justify-content:space-between;height:68px}
.ek-brand{text-decoration:none;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;letter-spacing:.08em;font-size:1.02rem}
.ek-brand small{display:block;font-family:system-ui,sans-serif;font-size:.6rem;letter-spacing:.16em;opacity:.8}
.ek-lang{border:1px solid rgba(255,255,255,.5);border-radius:99px;padding:6px 14px;font-size:.82rem;text-decoration:none}
.ek-hero{position:relative;min-height:88svh;display:grid;align-items:end;background:#11100d;color:#fff;overflow:hidden}
.ek-hero:before{content:"";position:absolute;inset:0;background:url("/images/profile/minamifuji-main.webp") 62% 20%/cover no-repeat;opacity:.55}
.ek-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(17,16,13,.35) 0%,rgba(17,16,13,.5) 45%,#11100d 100%)}
.ek-hero .ek-wrap{position:relative;z-index:2;padding:120px 0 64px}
.ek-eyebrow{margin:0 0 10px;font-size:.72rem;letter-spacing:.22em;font-weight:800;color:var(--gold)}
.ek-hero .ek-eyebrow{color:#d6b67b}
.ek-hero h1{margin:0;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-weight:500;font-size:clamp(2.1rem,7vw,4.4rem);line-height:1.3;letter-spacing:.04em;word-break:keep-all;overflow-wrap:anywhere}
.ek-h1sub{margin:12px 0 0;font-family:${en ? '"Yu Mincho","Hiragino Mincho ProN",serif' : "Georgia,serif"};letter-spacing:.14em;font-size:clamp(.95rem,2.4vw,1.3rem);color:#efe8dc}
.ek-lead{max-width:640px;margin:26px 0 0;color:#efe8dc;font-size:1rem}
.ek-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.ek-btn{display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border:1px solid rgba(255,255,255,.55);color:#fff;text-decoration:none;font-weight:700;font-size:.9rem}
.ek-btn.primary{background:#fff;color:var(--ink);border-color:#fff}
.ek-section{padding:72px 0;border-bottom:1px solid var(--line)}
.ek-section.dark{background:#1d1b17;color:#f7f1e7;border-bottom:0}
.ek-section.dark .ek-eyebrow{color:#d6b67b}
.ek-section.paper{background:var(--paper)}
.ek-section h2{margin:0 0 24px;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-weight:500;font-size:clamp(1.7rem,5vw,2.8rem);line-height:1.35;word-break:keep-all;overflow-wrap:anywhere}
.ek-copy{max-width:720px;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-size:1.08rem;line-height:2}
.ek-copy p{margin:0 0 1em}
.ek-steps{list-style:none;margin:0;padding:0;display:grid;gap:14px}
.ek-steps li{border:1px solid rgba(255,255,255,.22);padding:22px}
.ek-steps span{font-family:Georgia,serif;color:#d6b67b;letter-spacing:.12em}
.ek-steps b{display:block;margin:4px 0 6px;font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-size:1.35rem;font-weight:500}
.ek-steps p{margin:0;color:#d8d0c4}
.ek-events{list-style:none;margin:0 0 18px;padding:0;border-top:1px solid var(--ink)}
.ek-event{display:grid;gap:2px;padding:18px 0;border-bottom:1px solid var(--line)}
.ek-event time{font-family:Georgia,serif;color:var(--red);font-weight:700}
.ek-event b{font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-size:1.25rem;font-weight:600}
.ek-event span{color:var(--muted);font-size:.92rem}
.ek-book{margin-top:8px;font-weight:700;color:var(--red)}
.ek-muted{color:var(--muted)}
.ek-link{font-weight:700;color:var(--red)}
.ek-note{margin-top:26px;padding:16px 18px;border-left:3px solid var(--gold);background:var(--paper2);font-size:.92rem;color:#3d362d}
.ek-places{margin:0 0 26px;padding:0;list-style:none;display:grid;gap:8px}
.ek-places li{padding-left:1.2em;position:relative}
.ek-places li:before{content:"";position:absolute;left:0;top:.8em;width:.5em;height:2px;background:var(--red)}
.ek-plan{margin:0 0 28px;border-top:1px solid var(--line)}
.ek-plan div{display:grid;gap:2px;padding:14px 0;border-bottom:1px solid var(--line)}
.ek-plan dt{font-weight:800;font-size:.85rem;color:var(--muted)}
.ek-plan dd{margin:0}
.ek-mail{display:inline-flex;align-items:center;min-height:52px;padding:0 22px;background:var(--red);color:#fff;text-decoration:none;font-weight:700}
.ek-faq details{border-bottom:1px solid var(--line);padding:4px 0}
.ek-faq summary{cursor:pointer;padding:14px 0;font-weight:700;list-style-position:outside}
.ek-faq p{margin:0 0 16px;color:#3d362d}
.ek-photos{display:grid;gap:12px}
.ek-photos img{width:100%;height:auto;display:block}
footer{padding:44px 0 32px;text-align:center;background:#11100d;color:#d8d0c4;font-family:"Yu Mincho","Hiragino Mincho ProN",serif}
footer p{margin:0 0 6px}
footer a{font-family:system-ui,sans-serif;font-size:.85rem}
.ek-dock{position:fixed;left:0;right:0;bottom:0;z-index:20;display:grid;grid-template-columns:1fr 1.3fr;gap:9px;padding:10px 13px calc(10px + env(safe-area-inset-bottom,0px));background:rgba(21,20,18,.94);backdrop-filter:blur(8px)}
.ek-dock a{display:flex;align-items:center;justify-content:center;min-height:46px;border:1px solid rgba(255,255,255,.4);color:#fff;text-decoration:none;font-weight:700;font-size:.9rem}
.ek-dock a.primary{background:var(--red);border-color:var(--red)}
@media (min-width:760px){
  .ek-steps{grid-template-columns:repeat(3,1fr)}
  .ek-event{grid-template-columns:200px 1fr;column-gap:24px}
  .ek-event time{grid-row:span 5}
  .ek-plan div{grid-template-columns:160px 1fr}
  .ek-photos{grid-template-columns:repeat(2,1fr)}
  .ek-dock{display:none}
  body{padding-bottom:0}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
${VIDEO_STYLE}
</style>
</head>
<body>
<header class="ek-head">
  <div class="ek-wrap">
    <a class="ek-brand" href="${t.home}">旭堂南不二<small>KYOKUDO MINAMIFUJI</small></a>
    <a class="ek-lang" href="${t.switchHref}" hreflang="${en ? "ja" : "en"}" lang="${en ? "ja" : "en"}">${t.switchLabel}</a>
  </div>
</header>
<main>
  <section class="ek-hero" aria-labelledby="ek-h1">
    <div class="ek-wrap">
      <p class="ek-eyebrow">${t.eyebrow}</p>
      <h1 id="ek-h1">${esc(t.h1)}</h1>
      <p class="ek-h1sub" lang="${en ? "ja" : "en"}">${esc(t.h1sub)}</p>
      <p class="ek-lead">${t.lead}</p>
      <div class="ek-actions">
        ${videos.length ? `<a class="ek-btn primary" href="#video">${esc(t.ctaSchedule)}</a>` : `<a class="ek-btn primary" href="#schedule">${esc(en ? "See performance dates" : "公演日程を見る")}</a>`}
        <a class="ek-btn" href="#invite">${esc(t.ctaInvite)}</a>
      </div>
    </div>
  </section>

${videoSection}
  <section class="ek-section" aria-labelledby="ek-about-h">
    <div class="ek-wrap">
      <p class="ek-eyebrow">${t.aboutEyebrow}</p>
      <h2 id="ek-about-h">${esc(t.aboutH)}</h2>
      <div class="ek-copy">${t.about.map(p => `<p>${esc(p)}</p>`).join("")}</div>
    </div>
  </section>
${photoSection}
  <section class="ek-section dark" aria-labelledby="ek-how-h">
    <div class="ek-wrap">
      <p class="ek-eyebrow">${t.howEyebrow}</p>
      <h2 id="ek-how-h">${esc(t.howH)}</h2>
      <ol class="ek-steps">${t.how.map(([n, h, p]) => `<li><span>${n}</span><b>${esc(h)}</b><p>${esc(p)}</p></li>`).join("")}</ol>
    </div>
  </section>

  <section class="ek-section paper" id="schedule" aria-labelledby="ek-fuji-h">
    <div class="ek-wrap">
      <p class="ek-eyebrow">${t.fujiEyebrow}</p>
      <h2 id="ek-fuji-h">${esc(t.fujiH)}</h2>
      <div class="ek-copy"><p>${esc(t.fuji)}</p></div>
      <h3>${esc(t.upcomingH)}</h3>
      ${upcomingList}
      <a class="ek-link" href="${t.home}#stage">${esc(t.allShows)}</a>
      <p class="ek-note">${esc(t.mediaNote)}</p>
    </div>
  </section>

  <section class="ek-section" id="invite" aria-labelledby="ek-invite-h">
    <div class="ek-wrap">
      <p class="ek-eyebrow">${t.inviteEyebrow}</p>
      <h2 id="ek-invite-h">${esc(t.inviteH)}</h2>
      <p>${esc(t.inviteLead)}</p>
      <ul class="ek-places">${t.places.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
      <dl class="ek-plan">${t.planRows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <a class="ek-mail" id="ek-mail"${BOOKING_FORM_ATTRS}>${esc(t.mailCta)} ↗</a>
    </div>
  </section>

  <section class="ek-section ek-faq" aria-labelledby="ek-faq-h">
    <div class="ek-wrap">
      <p class="ek-eyebrow">${t.faqEyebrow}</p>
      <h2 id="ek-faq-h">${esc(t.faqH)}</h2>
      ${t.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
    </div>
  </section>
</main>
<footer>
  <p>${esc(t.footer)}</p>
  <p>${esc(t.footer2)}</p>
  <p>${esc(t.copyright)}</p>
  <a href="${t.home}">${esc(t.backHome)}</a>
</footer>
<nav class="ek-dock" aria-label="${esc(t.dockLabel)}">
  <a href="#schedule">${esc(t.dockSchedule)}</a>
  <a class="primary" href="#invite">${esc(t.dockInvite)}</a>
</nav>
${videos.length ? VIDEO_SCRIPT : ""}
${en ? NAME_NOTRANSLATE_SCRIPT : ""}
<script>
document.getElementById('ek-mail').addEventListener('click',function(){if(typeof gtag==='function')gtag('event','booking_inquiry',{page_path:location.pathname});});
</script>
</body>
</html>`;
}

export async function englishKodanResponse(path) {
  const lang = ENGLISH_KODAN_PATHS.en.includes(path) ? "en" : "ja";
  const events = await loadSubtitledEvents();
  return new Response(pageHtml(lang, events), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-language": lang,
      "cache-control": "public, max-age=60",
      "x-content-type-options": "nosniff"
    }
  });
}
