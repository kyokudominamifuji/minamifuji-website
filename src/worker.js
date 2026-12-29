import site from "./index.js";
import { BOOKING_FORM_ATTRS, bookingFormPlanAttrs } from "./booking-form.js";
// 公演データはデプロイ時に同梱する（main へ push すると自動デプロイで反映）。
import EVENTS from "./events.json";


function esc(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function tokyoToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const get = type => parts.find(p => p.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function weekday(dateString) {
  const labels = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  return labels[new Date(`${dateString}T12:00:00+09:00`).getDay()] || "";
}

// 公演ごとの「地図」「カレンダーに追加」。events.json の会場・時間から作る（外部APIは使わない）。
function venueQuery(e) {
  const [name, ...rest] = String(e.venue_ja || "").split(/\s*·\s*/);
  const address = rest.join(" ").replace(/（[^）]*）/g, "").trim();
  return [name, address].filter(Boolean).join(" ");
}

function calendarDates(e) {
  const ymd = String(e.date || "").replace(/-/g, "");
  if (!/^\d{8}$/.test(ymd)) return "";
  const start = String(e.time_ja || "").match(/(\d{1,2}):(\d{2})\s*開演/);
  if (!start) {
    const next = new Date(`${e.date}T12:00:00+09:00`);
    next.setUTCDate(next.getUTCDate() + 1);
    return `${ymd}/${next.toISOString().slice(0, 10).replace(/-/g, "")}`;
  }
  const end = String(e.time_ja || "").match(/(\d{1,2}):(\d{2})\s*(?:頃)?終演/);
  const sh = Number(start[1]), sm = Number(start[2]);
  const [eh, em] = end ? [Number(end[1]), Number(end[2])] : [sh + 2, sm];
  const t = (h, m) => `${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}00`;
  return `${ymd}T${t(sh, sm)}/${ymd}T${t(eh, em)}`;
}

function eventTools(e) {
  const q = venueQuery(e);
  const dates = calendarDates(e);
  const links = [];
  if (q) {
    links.push(`<a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(q)}" target="_blank" rel="noopener noreferrer" data-ja="地図を見る ↗" data-en="Map ↗">地図を見る ↗</a>`);
  }
  if (dates) {
    const url = en => "https://calendar.google.com/calendar/render?" + new URLSearchParams({
      action: "TEMPLATE",
      text: en ? `${e.title_en || e.title_ja || ""} (Kyokudo Minamifuji)` : `${e.title_ja || ""}（旭堂南不二）`,
      dates,
      ctz: "Asia/Tokyo",
      location: String((en && e.venue_en) || e.venue_ja || "").replace(/\s*·\s*/, " "),
      details: (en ? [e.time_en, e.price_en, "https://kyokudominamifuji.com/en/#stage"] : [e.time_ja, e.price_ja, "https://kyokudominamifuji.com/#stage"]).filter(Boolean).join("\n")
    }).toString();
    links.push(`<a href="${esc(url(false))}" data-en-href="${esc(url(true))}" target="_blank" rel="noopener noreferrer" data-ja="カレンダーに追加 ↗" data-en="Add to calendar ↗">カレンダーに追加 ↗</a>`);
  }
  return links.length ? `<div class="event-tools">${links.join("")}</div>` : "";
}

function renderEvent(e) {
  const [year, month, day] = String(e.date || "").split("-");
  const hasCapacity = Boolean(e.capacity_ja || e.capacity_en);
  const capacityJa = String(e.capacity_ja || "").replace(/^定員\s*/, "");
  const capacityEn = String(e.capacity_en || "").replace(/^Capacity\s*:?[ ]*/i, "");
  const reservation = e.reservation_url
    ? `<a class="reserve" href="${esc(e.reservation_url)}" target="_blank" rel="noopener noreferrer" data-ja="${esc(e.reservation_label_ja || "ご予約はこちら ↗")}" data-en="${esc(e.reservation_label_en || "Book here ↗")}">${esc(e.reservation_label_ja || "ご予約はこちら ↗")}</a>`
    : "";

  const detailLink = e.detail_url
    ? `<a class="event-detail-link" href="${esc(e.detail_url)}"${/^https?:/.test(e.detail_url) ? ' target="_blank" rel="noopener noreferrer"' : ""} data-ja="${esc(e.detail_label_ja || "公演詳細を見る →")}" data-en="${esc(e.detail_label_en || "Event details →")}">${esc(e.detail_label_ja || "公演詳細を見る →")}</a>`
    : "";
  // 任意のひとこと（note_ja / note_en）。\n で改行する
  const note = e.note_ja
    ? `<p class="event-note" data-ja="${esc(e.note_ja)}" data-en="${esc(e.note_en || e.note_ja)}">${esc(e.note_ja).replaceAll("\n", "<br>")}</p>`
    : "";
  const flyerSrc = e.flyer_url;
  const flyer = flyerSrc
    ? `<figure class="event-flyer"><a href="${esc(flyerSrc)}" target="_blank" rel="noopener noreferrer"><img src="${esc(flyerSrc)}" alt="${esc(e.title_ja || "公演チラシ")}" data-en-alt="${esc((e.title_en || e.title_ja || "Performance flyer") + (e.title_en ? " — performance flyer" : ""))}" loading="lazy"></a><figcaption data-ja="チラシをタップすると拡大できます" data-en="Tap the flyer to enlarge">チラシをタップすると拡大できます</figcaption></figure>`
    : "";

  const capacity = hasCapacity
    ? `<div class="fact"><small data-ja="定員" data-en="CAPACITY">定員</small><b data-ja="${esc(capacityJa)}" data-en="${esc(capacityEn || capacityJa)}">${esc(capacityJa)}</b></div>`
    : "";
  const program = e.program_ja
    ? `<details class="event-program"><summary><small data-ja="演目・出演者を見る" data-en="SEE THE PROGRAM">演目・出演者を見る</small></summary><p data-ja="${esc(e.program_ja)}" data-en="${esc(e.program_en || e.program_ja)}">${esc(e.program_ja)}</p></details>`
    : "";

  return `<article class="event" data-event-id="${esc(e.id || e.date)}"${e.featured ? ' data-featured="true"' : ""}>
        <div class="date"><div class="year">${esc(year)}</div><div class="day">${esc(`${month}.${day}`)}</div><div class="dow">${esc(weekday(e.date))}</div></div>
        <div>
          <div class="eyebrow" data-ja="${esc(e.category_ja)}" data-en="${esc(e.category_en)}">${esc(e.category_ja)}</div>
          ${e.subtitles_en ? `<a class="event-subtitles" href="/english-kodan" data-ja="英語字幕あり" data-en="English subtitles">英語字幕あり</a>` : ""}
          <h3 data-ja="${esc(e.title_ja)}" data-en="${esc(e.title_en || e.title_ja)}">${esc(e.title_ja)}</h3>
          <p class="tagline" data-ja="${esc(e.tagline_ja)}" data-en="${esc(e.tagline_en || e.tagline_ja)}">${esc(e.tagline_ja)}</p>
          ${note}
          <div class="facts">
            <div class="fact"><small data-ja="会場" data-en="VENUE">会場</small><b data-ja="${esc(e.venue_ja)}" data-en="${esc(e.venue_en || e.venue_ja)}">${esc(e.venue_ja)}</b></div>
            <div class="fact"><small data-ja="時間" data-en="TIME">時間</small><b data-ja="${esc(e.time_ja)}" data-en="${esc(e.time_en || e.time_ja)}">${esc(e.time_ja)}</b></div>
            <div class="fact"><small data-ja="料金" data-en="TICKETS">料金</small><b data-ja="${esc(e.price_ja)}" data-en="${esc(e.price_en || e.price_ja)}">${esc(e.price_ja)}</b></div>
            ${capacity}
          </div>
          ${program}
          ${flyer}
          <div class="event-actions">${reservation}${detailLink}</div>
          ${eventTools(e)}
        </div>
      </article>`;
}


// メディア掲載。新しいものを上に追加する。記事の全文は載せず、見出し・ひとこと紹介・リンクだけ。
const MEDIA = [
  {
    date: "2026.04",
    outlet_ja: "東京かわら版 増刊号",
    outlet_en: "Tokyo Kawaraban (special issue)",
    title: "『東西寄席演芸家名鑑3』に掲載",
    title_en: "Listed in “Tōzai Yose Engeika Meikan 3,” a directory of yose performers from East and West Japan (in Japanese)",
    summary_ja: "東西の落語・講談・浪曲・寄席色物の演芸家を収めた名鑑に、講談師・旭堂南不二として掲載されました。キャッチコピーは「講談界のカリフォルニアロール」。",
    summary_en: "Minamifuji appears in this directory of rakugo, kōdan, rōkyoku and variety performers from across Japan, under his catchphrase “the California Roll of kōdan.”",
    // 表紙（本人撮影・文字入れなし）と掲載ページ（本人の Instagram 2026-06-10 投稿から。文字入れ・ほかの演者は切り取り済み）
    images: [
      { src: "/images/media/2026-04-meikan-cover.webp", w: 700, h: 1299,
        alt: "『東西寄席演芸家名鑑3』（東京かわら版 増刊号）の表紙", alt_en: "Cover of Tōzai Yose Engeika Meikan 3 (Tokyo Kawaraban special issue)" },
      { src: "/images/media/2026-04-meikan-entry-v2.webp", w: 545, h: 310,
        alt: "『東西寄席演芸家名鑑3』の旭堂南不二の掲載ページ", alt_en: "Kyokudo Minamifuji's entry in Tōzai Yose Engeika Meikan 3" }
    ]
  },
  {
    date: "2025.08",
    outlet_ja: "Yahoo!ニュース エキスパート",
    outlet_en: "Yahoo! News Japan (Expert)",
    title: "【富士市】英語字幕付き講談! 富士市出身の講談師・旭堂南不二さんが挑む新境地 ‘Kodan’",
    title_en: "[Fuji City] Kōdan with English subtitles: Fuji-born storyteller Kyokudo Minamifuji breaks new ground with ‘Kodan’ (article in Japanese)",
    summary_ja: "英語字幕付きの講談への挑戦と、富士駅前のゲストハウス「富士と碧」での講談会が、日英併記で紹介されました。",
    summary_en: "A bilingual feature on Minamifuji's English-subtitled Kōdan and his performances at Guesthouse Fuji to Ao near Fuji Station.",
    // 記事は配信終了（2026-11 確認）。リンク切れのため url は付けない
    ended: true
  }
];

export function mediaSectionMarkup() {
  if (!MEDIA.length) return "";
  const items = MEDIA.map(m => `<li class="mf-media-item">
          <div class="mf-media-meta"><span>${esc(m.date)}</span><span data-ja="${esc(m.outlet_ja)}" data-en="${esc(m.outlet_en || m.outlet_ja)}">${esc(m.outlet_ja)}</span></div>
          ${m.url
            ? `<a class="mf-media-title" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer" data-ja="${esc(m.title)} ↗" data-en="${esc(m.title_en || m.title)} ↗">${esc(m.title)} ↗</a>`
            : `<span class="mf-media-title is-static" data-ja="${esc(m.title)}" data-en="${esc(m.title_en || m.title)}">${esc(m.title)}</span>`}
          ${m.ended ? `<small class="mf-media-note" data-ja="※記事の配信は終了しています" data-en="This article is no longer available online.">※記事の配信は終了しています</small>` : ""}
          <p data-ja="${esc(m.summary_ja)}" data-en="${esc(m.summary_en || m.summary_ja)}">${esc(m.summary_ja)}</p>
          ${m.images?.length ? `<figure class="mf-media-figure${m.images.length > 1 ? " is-pair" : ""}">${m.images.map(i => `<img src="${esc(i.src)}" width="${i.w}" height="${i.h}" loading="lazy" decoding="async" alt="${esc(i.alt)}" data-en-alt="${esc(i.alt_en || i.alt)}">`).join("")}</figure>` : ""}
        </li>`).join("\n        ");
  return `<section class="mf-media" id="media">
    <div class="wrap">
      <div class="eyebrow">MEDIA</div>
      <h2 data-ja="メディア掲載" data-en="In the Media">メディア掲載</h2>
      <ul class="mf-media-list">
        ${items}
      </ul>
    </div>
  </section>`;
}

// 出演・講演のご依頼先の例（「こんな場にお呼びください」）
// 出演依頼のプラン（「こんな場にお呼びください」）。料金・所要時間は本人が確定するまで載せない。
const INVITE = [
  {
    ja: "古典講談", en: "Classic kōdan",
    for_ja: "講談会・地域の催し・文化施設・お祭り", for_en: "Kōdan nights, community events, cultural venues, festivals",
    body_ja: "太閤記・難波戦記・赤穂義士伝など、語り継がれてきた名作から、場とお客様に合わせて一席を。三味線・音楽・マジックなどとの共演企画も。",
    body_en: "Time-honoured tales of Hideyoshi, the Siege of Osaka, the 47 Rōnin and more — chosen for your audience. Collaborations with shamisen, music or magic are also possible."
  },
  {
    ja: "英語字幕講談", en: "Kōdan with English subtitles",
    for_ja: "宿泊施設・観光施設・国際交流・インバウンド", for_en: "Hotels, tourist sites, international exchange, inbound tourism",
    body_ja: "語りは日本語のまま、英語字幕をスクリーンに。日本語がわからない方も、日本の方も一緒に楽しめます。",
    body_en: "Told in Japanese, with English subtitles on screen — so visitors from abroad and Japanese guests can enjoy it together.",
    note_ja: "字幕を映すモニターまたはスクリーンを使います", note_en: "A monitor or screen is used for the subtitles",
    href: "/english-kodan", more_ja: "英語字幕講談について →", more_en: "About English-subtitled kōdan →"
  },
  {
    ja: "学校・大学向け講談", en: "Schools & universities",
    for_ja: "小・中・高校、大学、留学生の授業や交流会", for_en: "Schools, universities, classes with international students",
    body_ja: "講談の鑑賞に、授業やワークショップを組み合わせて。英語字幕付きなら、留学生も一緒に楽しめます。",
    body_en: "A live performance combined with kōdan classes or workshops. With English subtitles, international students can join in too."
  },
  {
    ja: "企業研修・講演", en: "Corporate training & talks",
    for_ja: "企業・団体の研修、記念行事、懇親会", for_en: "Company training, anniversaries, receptions",
    body_ja: "漫才・教壇・経営を経た講談師が、「物語で伝える」話し方を研修や講演で。記念行事や懇親会での一席も。",
    body_en: "A storyteller with a background in comedy, teaching and business shares how to communicate through stories — as training, a talk, or a performance at your event."
  },
  {
    ja: "オーダーメイド創作講談", en: "Custom-made kōdan",
    for_ja: "自治体・観光・博物館・地域の催し", for_en: "Local governments, tourism, museums, community events",
    body_ja: "地域の歴史や人物など、ご希望の題材を調べて、新しい講談に仕立てます。",
    body_en: "Local history, a remarkable person, or a theme of your choice — researched and crafted into a brand-new kōdan."
  }
];

export function inviteSectionMarkup() {
  const items = INVITE.map(p => `<li class="mf-plan">
          <h3 data-ja="${esc(p.ja)}" data-en="${esc(p.en)}">${esc(p.ja)}</h3>
          <p class="mf-plan-for"><span data-ja="こんな場に" data-en="For">こんな場に</span><b data-ja="${esc(p.for_ja)}" data-en="${esc(p.for_en)}">${esc(p.for_ja)}</b></p>
          <p class="mf-plan-body" data-ja="${esc(p.body_ja)}" data-en="${esc(p.body_en)}">${esc(p.body_ja)}</p>
          ${p.note_ja ? `<p class="mf-plan-note" data-ja="※${esc(p.note_ja)}" data-en="${esc(p.note_en)}">※${esc(p.note_ja)}</p>` : ""}
          ${p.href ? `<a class="mf-invite-more" href="${esc(p.href)}" data-ja="${esc(p.more_ja)}" data-en="${esc(p.more_en)}">${esc(p.more_ja)}</a>` : ""}
          <a class="mf-plan-mail"${bookingFormPlanAttrs(p.ja)} data-ja="このプランで相談する ↗" data-en="Ask about this ↗">このプランで相談する ↗</a>
        </li>`).join("\n        ");
  return `<section class="mf-invite" id="invite">
    <div class="wrap">
      <div class="eyebrow">INVITE</div>
      <h2 data-ja="こんな場にお呼びください" data-en="Invite Minamifuji">こんな場にお呼びください</h2>
      <p class="mf-invite-lead" data-ja="お笑いの舞台、教壇、そして自ら起業したビジネスの現場。さまざまな経験を重ねてきた講談師だから、初めての方にも届く一席をお届けします。\n聴いて終わりではなく、\n明日の一歩につながる時間を。" data-en="Shaped by the comedy stage, the classroom and his experience as an entrepreneur, Minamifuji delivers kōdan that reaches first-time audiences.\nMore than a show — a moment that carries into tomorrow.">お笑いの舞台、教壇、そして自ら起業したビジネスの現場。さまざまな経験を重ねてきた講談師だから、初めての方にも届く一席をお届けします。<br>聴いて終わりではなく、<br>明日の一歩につながる時間を。</p>
      <ul class="mf-invite-list mf-plans">
        ${items}
      </ul>
      <p class="mf-plan-fee" data-ja="出演料は、内容・会場に合わせてお見積りします。学校・企業・宿泊施設向けの料金表をお送りしますので、お気軽にご請求ください。学校での公演は、文化庁などの派遣事業を使うと、学校の費用負担なしで実施できる場合があります。お問い合わせには3日以内にお返事します。" data-en="Fees are quoted to fit your event. We will gladly send our rate sheet for schools, companies and hotels — just ask. For schools, public arts programs (such as those of Japan’s Agency for Cultural Affairs) may cover the cost. We reply to every inquiry within 3 days.">出演料は、内容・会場に合わせてお見積りします。学校・企業・宿泊施設向けの料金表をお送りしますので、お気軽にご請求ください。学校での公演は、文化庁などの派遣事業を使うと、学校の費用負担なしで実施できる場合があります。お問い合わせには3日以内にお返事します。</p>
      <a class="mf-invite-cta"${BOOKING_FORM_ATTRS} data-ja="出演・講演のご相談はこちら ↗" data-en="Book a performance ↗">出演・講演のご相談はこちら ↗</a>
      <p class="mf-invite-cta-note" data-ja="Googleフォームが開きます（約2分）" data-en="Opens a short Google Form (about 2 minutes)">Googleフォームが開きます（約2分）</p>
    </div>
  </section>`;
}

function noUpcomingEventMarkup(unavailable = false) {
  const ja = unavailable
    ? "公演予定を一時的に取得できません。時間をおいて再度ご覧いただくか、Instagramで最新のお知らせをご確認ください。"
    : "現在、掲載中の公演予定はありません。新しいお知らせはInstagramでもご案内しています。";
  const en = unavailable
    ? "The performance schedule is temporarily unavailable. Please try again later or check Instagram for updates."
    : "There are no upcoming performances listed right now. Please check Instagram for news.";
  return '<div class="event-empty" role="status">' +
    '<p data-ja="' + esc(ja) + '" data-en="' + esc(en) + '">' + esc(ja) + '</p>' +
    '<div class="event-empty-links"><a href="https://www.instagram.com/373.fuji/" target="_blank" rel="noopener noreferrer" data-ja="Instagramで活動を見る ↗" data-en="View Instagram ↗">Instagramで活動を見る ↗</a>' +
    '<a href="mailto:office@kyokudominamifuji.com?subject=%E8%AC%9B%E8%AB%87%E5%85%AC%E6%BC%94%E3%81%AE%E3%81%94%E6%A1%88%E5%86%85" data-ja="公演について問い合わせる ↗" data-en="Ask about performances ↗">公演について問い合わせる ↗</a></div>' +
    '</div>';
}

// ---------------------------------------------------------------------------
// 公演データ（src/events.json）から3つを作る:
//   upcoming … これからの公演カード
//   past     … 「これまでの公演」一覧（新しい順・年ごと。今年はひらいた状態）
//   jsonLd   … Google検索向けの公演データ（schema.org Event）。これからの公演のみ
// ---------------------------------------------------------------------------
const SITE_ORIGIN = "https://kyokudominamifuji.com";
const WEEKDAY_JA = ["日", "月", "火", "水", "木", "金", "土"];

function isListed(e) {
  return e && e.status !== "hidden" && e.status !== "draft" && e.date;
}

export function minamifujiPiece(e) {
  const ja = (String(e.program_ja || "").match(/旭堂\s*南不二\s*『([^』]+)』/) || [])[1]
    || (String(e.tagline_ja || "").match(/旭堂\s*南不二\s*『([^』]+)』/) || [])[1] || "";
  const en = (String(e.program_en || "").match(/Kyokudo Minamifuji\s+—\s+([^/]+?)\s*(?:\/|$)/) || [])[1]
    || (String(e.tagline_en || "").match(/Kyokudo Minamifuji\s+—\s+([^/]+?)\s*(?:\/|$)/) || [])[1] || "";
  return { ja, en };
}

function placeLabel(category = "") {
  const parts = String(category).split(/\s*[／/]\s*/);
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

function renderPastItem(e) {
  const [year, month, day] = e.date.split("-");
  const dow = new Date(`${e.date}T12:00:00+09:00`).getDay();
  const piece = minamifujiPiece(e);
  const placeJa = placeLabel(e.category_ja);
  const placeEn = placeLabel(e.category_en);
  const pieceHtml = piece.ja
    ? `<span class="mf-archive-piece" data-ja="${esc(`演目『${piece.ja}』`)}" data-en="${esc(piece.en ? `Program: ${piece.en}` : `Program: ${piece.ja}`)}">${esc(`演目『${piece.ja}』`)}</span>`
    : "";
  const detail = e.detail_url
    ? `<a class="mf-archive-link" href="${esc(e.detail_url)}" data-ja="${esc(e.archive_label_ja || "詳細 →")}" data-en="${esc(e.archive_label_en || "Details →")}">${esc(e.archive_label_ja || "詳細 →")}</a>`
    : "";
  return `<li class="mf-archive-item">
          <time datetime="${esc(e.date)}"><span class="mf-archive-md">${esc(`${Number(month)}.${Number(day)}`)}</span><span class="mf-archive-dow" data-ja="${esc(WEEKDAY_JA[dow] || "")}" data-en="${esc(weekday(e.date).slice(0, 3))}">${esc(WEEKDAY_JA[dow] || "")}</span></time>
          <div class="mf-archive-body">
            <b data-ja="${esc(e.title_ja)}" data-en="${esc(e.title_en || e.title_ja)}">${esc(e.title_ja)}</b>
            <span class="mf-archive-meta">${placeJa ? `<span class="mf-archive-place" data-ja="${esc(placeJa)}" data-en="${esc(placeEn || placeJa)}">${esc(placeJa)}</span>` : ""}${pieceHtml}</span>
          </div>
          ${detail}
        </li>`;
}

function pastEventsMarkup(past, thisYear) {
  if (!past.length) return "";
  const years = [...new Set(past.map(e => e.date.slice(0, 4)))].sort((a, b) => b.localeCompare(a));
  const groups = years.map(y => {
    const items = past.filter(e => e.date.startsWith(y));
    const countJa = `${y}年 · ${items.length}公演`;
    const countEn = `${y} · ${items.length} performance${items.length === 1 ? "" : "s"}`;
    return `<details class="mf-archive-year"${y === thisYear || y === years[0] ? " open" : ""}>
        <summary data-ja="${esc(countJa)}" data-en="${esc(countEn)}">${esc(countJa)}</summary>
        <ol class="mf-archive-list">
        ${items.map(renderPastItem).join("\n        ")}
        </ol>
      </details>`;
  }).join("\n      ");
  return `<div class="mf-archive" id="archive">
      <div class="mf-archive-head">
        <div class="eyebrow">ARCHIVE</div>
        <h3 data-ja="これまでの公演" data-en="Past Performances">これまでの公演</h3>
        <p data-ja="主催公演のほか、上方講談協会の講談会などに出演しています。2026年9月の公式サイト開設以降の公演を掲載しています。" data-en="Besides his own shows, Minamifuji appears regularly at Kamigata Kōdan Association performances. Listed here are performances since this website launched in September 2026.">主催公演のほか、上方講談協会の講談会などに出演しています。2026年9月の公式サイト開設以降の公演を掲載しています。</p>
      </div>
      ${groups}
      <div class="mf-archive-links">
        <a href="https://www.kamigata-kodan.jp/index.php/schedule" target="_blank" rel="noopener noreferrer" data-ja="上方講談協会の公演スケジュール ↗" data-en="Kamigata Kōdan Association schedule ↗">上方講談協会の公演スケジュール ↗</a>
        <a href="https://www.kamigata-kodan.jp/index.php/member/minamihuji" target="_blank" rel="noopener noreferrer" data-ja="協会サイトの旭堂南不二紹介ページ ↗" data-en="Minamifuji on the Association website ↗">協会サイトの旭堂南不二紹介ページ ↗</a>
      </div>
    </div>`;
}

function startTime(e) {
  const m = String(e.time_ja || "").match(/(\d{1,2}):(\d{2})\s*開演/) || String(e.time_en || "").match(/Start\s+(\d{1,2}):(\d{2})/);
  return m ? `${e.date}T${m[1].padStart(2, "0")}:${m[2]}:00+09:00` : e.date;
}

export function eventJsonLd(e, lang = "ja") {
  const en = lang === "en";
  // 専用ページ（events.json の page）がある公演は、そのURLを公演データのURLにする
  const pageUrl = e.page && e.detail_url ? `${SITE_ORIGIN}${en ? "/en" : ""}${e.detail_url}` : "";
  const [venueName, ...rest] = String((en && e.venue_en) || e.venue_ja || "").split(/\s*·\s*/);
  const address = rest.join(" ").replace(/（[^）]*）/g, "").trim();
  const price = (String(e.price_ja || "").match(/([\d,]+)\s*円/) || [])[1];
  const piece = minamifujiPiece(e);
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
      address: { "@type": "PostalAddress", streetAddress: address || venueName, addressCountry: "JP" }
    },
    description: en
      ? [e.category_en, e.tagline_en, e.time_en, e.price_en].filter(Boolean).join(" / ")
      : [e.category_ja, e.tagline_ja || (piece.ja ? `旭堂南不二『${piece.ja}』` : ""), e.time_ja, e.price_ja].filter(Boolean).join(" ／ "),
    performer: { "@type": "Person", name: en ? "Kyokudo Minamifuji" : "旭堂南不二", alternateName: en ? "旭堂南不二" : "Kyokudo Minamifuji", url: `${SITE_ORIGIN}/` },
    url: pageUrl || `${SITE_ORIGIN}${en ? "/en/" : "/"}#stage`,
    inLanguage: lang
  };
  data.image = [new URL(e.flyer_url || "/images/og/minamifuji-og.jpg", SITE_ORIGIN).href];
  if (price) {
    data.offers = {
      "@type": "Offer",
      price: price.replace(/,/g, ""),
      priceCurrency: "JPY",
      url: /^https?:/.test(e.reservation_url || "") ? e.reservation_url : pageUrl || `${SITE_ORIGIN}/#stage`,
      validFrom: "2026-01-01T00:00:00+09:00"
    };
  } else if (/^\s*(?:観覧|入場|参加|木戸銭)?\s*無料/.test(e.price_ja || "")) {
    data.offers = {
      "@type": "Offer",
      price: "0",
      priceCurrency: "JPY",
      availability: "https://schema.org/InStock",
      url: `${SITE_ORIGIN}${en ? "/en/" : "/"}`
    };
  }
  return data;
}

async function eventsMarkup(lang = "ja") {
  try {
    const events = EVENTS;
    if (!Array.isArray(events)) return { upcoming: noUpcomingEventMarkup(true), past: "", jsonLd: "" };

    const today = tokyoToday();
    const listed = events.filter(isListed);
    const upcoming = listed
      .filter(e => e.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date));
    const past = listed
      .filter(e => e.date < today && e.archive !== false)
      .sort((a, b) => b.date.localeCompare(a.date));

    const ld = upcoming.map(e => eventJsonLd(e, lang));
    const jsonLd = ld.length
      ? `<script type="application/ld+json" id="mf-events-ld">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`
      : "";

    return {
      upcoming: upcoming.length ? upcoming.map(renderEvent).join("\n") : noUpcomingEventMarkup(false),
      past: pastEventsMarkup(past, today.slice(0, 4)),
      jsonLd
    };
  } catch {
    // Never reveal the old hardcoded show/booking form when upstream data fails.
    return { upcoming: noUpcomingEventMarkup(true), past: "", jsonLd: "" };
  }
}

export default {
  async fetch(request, env, ctx) {
    const response = await site.fetch(request, env, ctx);
    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("text/html")) {
      return response;
    }

    let html = await response.text();

    html = html
      .replace("高座で語り、大学でも講談を教える講談師。", "一席一会。二つとない講談を届ける講談師。")
      .replace("高座だけでなく、大学で講談を教え、講演やワークショップにも取り組んでいます。世界に向けては、英語での導入と日本語の講談、英語字幕による発信も準備しています。", "講談会やイベントでの高座に加え、講演やワークショップにも取り組んでいます。世界に向けては、英語での導入と日本語の講談、英語字幕による発信も準備しています。")
      .replace("講談会・イベント出演、大学・文化施設での講演、ワークショップ、取材・企画のご相談はメールでお問い合わせください。", "講談会・イベント出演、文化施設などでの講演、ワークショップ、取材・企画のご相談はメールでお問い合わせください。");

    const path = new URL(request.url).pathname;
    const { upcoming, past, jsonLd } = await eventsMarkup(path === "/en" || path.startsWith("/en/") ? "en" : "ja");
    html = html.replace(/<article class="event">[\s\S]*?<\/article>/, () => upcoming + "\n" + past);
    if (jsonLd) html = html.replace("</head>", () => jsonLd + "\n</head>");

    const fix = `
<style id="site-runtime-fixes">
  .hero h1 {
    white-space: nowrap !important;
    max-width: none !important;
    font-size: clamp(3.2rem, 5.6vw, 5.9rem) !important;
    letter-spacing: .025em !important;
  }

  .facts {
    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  }

  .event + .event {
    border-top: 0;
  }

  .event-program {
    margin-top: 24px;
    padding-top: 20px;
    border-top: 1px solid var(--line);
  }

  .event-program small {
    display: block;
    color: var(--muted);
    font-size: .7rem;
    letter-spacing: .12em;
    margin-bottom: 8px;
  }

  .event-program p {
    margin: 0;
    line-height: 1.9;
    font-size: .92rem;
  }

  .event-flyer {
    margin: 30px 0 8px;
    width: min(320px, 100%);
  }

  .event-flyer a {
    display: block;
  }

  .event-flyer img {
    display: block;
    width: 100%;
    height: auto;
    border: 1px solid var(--line);
    box-shadow: 0 12px 30px rgba(0,0,0,.10);
  }

  .event-flyer figcaption {
    margin-top: 8px;
    color: var(--muted);
    font-size: .72rem;
  }

  .event-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 24px;
    margin-top: 20px;
  }

  .event-actions .reserve {
    margin-top: 0;
    display: inline-block;
    border-bottom: 1px solid var(--ink);
    padding-bottom: 4px;
    font-weight: 700;
  }

  /* Highlight the featured Nov 1 performance with an uncluttered poster + booking layout. */
  .event[data-featured="true"] {
    padding: 34px 30px;
    margin-bottom: 28px;
    border: 1px solid rgba(21,19,15,.16);
    border-top: 4px solid var(--red);
    background: #fffaf1;
    box-shadow: 0 16px 45px rgba(21,19,15,.05);
  }
  .event[data-featured="true"] > div:nth-child(2) {
    display: grid;
    grid-template-columns: minmax(0,1fr) minmax(220px,300px);
    column-gap: 30px;
    align-items: start;
    min-width: 0;
  }
  .event[data-featured="true"] > div:nth-child(2):not(:has(.event-flyer-link)) {
    grid-template-columns: minmax(0,1fr);
  }
  .event-note {
    margin: 0 0 20px;
    font-size: .95rem;
    line-height: 1.9;
  }
  .event[data-featured="true"] > div:nth-child(2) > :not(.event-flyer-link) {
    grid-column: 1;
    min-width: 0;
  }
  .event[data-featured="true"] .event-flyer-link {
    grid-column: 2;
    grid-row: 1 / span 6;
    margin: 0;
    width: 100%;
  }
  .event[data-featured="true"] .facts {
    grid-template-columns: minmax(0,1fr) !important;
    gap: 14px;
  }
  .event[data-featured="true"] .fact b {
    display: block;
    line-height: 1.6;
    overflow-wrap: anywhere;
  }
  .event[data-featured="true"] .event-actions {
    gap: 10px;
    margin-top: 15px;
  }
  .event[data-featured="true"] .event-actions .reserve,
  .event-detail-link {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    min-height: 45px;
    padding: 10px 15px;
    margin: 0;
    border: 1px solid var(--red);
    text-decoration: none;
    font-size: .85rem;
    line-height: 1.5;
    font-weight: 800;
    text-align: center;
  }
  .event[data-featured="true"] .event-actions .reserve {
    background: var(--red);
    color: #fff;
  }
  .event-detail-link { color: var(--red); background: transparent; }
  .event-detail-link:hover,.event-detail-link:focus-visible {background: rgba(159,45,38,.07);}
  @media (max-width: 1050px) {
    .event[data-featured="true"] > div:nth-child(2) {
      grid-template-columns: 1fr;
    }
    .event[data-featured="true"] .event-flyer-link {
      grid-column: 1;
      grid-row: auto;
      max-width: 360px;
      margin: 12px 0 20px;
    }
  }
  @media (max-width: 600px) {
    .event[data-featured="true"] {padding: 24px 18px;}
    .event[data-featured="true"] .event-actions {flex-direction: column;align-items:stretch;}
  }

  /* こんな場にお呼びください */
  .mf-invite{padding:72px 0;background:#fffdf8;border-top:1px solid rgba(44,34,23,.12)}
  .mf-invite h2{font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-weight:500;font-size:clamp(1.8rem,3.4vw,2.6rem);margin:8px 0 12px}
  .mf-invite-lead{margin:0 0 26px;color:var(--muted);font-size:.92rem;line-height:1.9;max-width:680px}
  .mf-invite-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
  .mf-invite-list li{padding:20px 20px 18px;border:1px solid rgba(44,34,23,.17);border-top:3px solid #a13d28;background:#fff}
  .mf-invite-list b{display:block;font-size:1rem;margin-bottom:6px}
  .mf-invite-list p{margin:0;color:#5f5447;font-size:.86rem;line-height:1.8}
  .mf-invite-cta{display:inline-flex;align-items:center;gap:10px;margin-top:28px;padding:15px 30px;background:#9f2d26;color:#fff;font-weight:800;letter-spacing:.04em;text-decoration:none;border:1px solid #9f2d26;transition:background .2s,color .2s}
  .mf-invite-cta:hover,.mf-invite-cta:focus-visible{background:#fff;color:#9f2d26}
  .mf-invite-cta-note{margin:10px 0 0;font-size:.78rem;color:#7a6f63}

  /* メディア掲載 */
  .mf-media{padding:64px 0;background:#f7f3ec;border-top:1px solid rgba(44,34,23,.12)}
  .mf-media h2{font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-weight:500;font-size:clamp(1.8rem,3.4vw,2.6rem);margin:8px 0 22px}
  .mf-media-list{list-style:none;margin:0;padding:0;border-top:1px solid rgba(44,34,23,.17)}
  .mf-media-item{padding:18px 2px;border-bottom:1px solid rgba(44,34,23,.17)}
  .mf-media-meta{display:flex;gap:14px;font-size:.74rem;letter-spacing:.06em;color:#9a6c43;margin-bottom:6px}
  .mf-media-title{display:inline-block;font-weight:700;font-size:1rem;line-height:1.6;color:inherit;text-decoration:underline;text-decoration-color:rgba(161,61,40,.4);text-underline-offset:4px;overflow-wrap:anywhere}
  .mf-media-title:hover,.mf-media-title:focus-visible{color:#a13d28}
  .mf-media-title.is-static{text-decoration:none}
  .mf-media-note{display:block;margin-top:4px;font-size:.72rem;color:#9a8d7d}
  .mf-media-item p{margin:6px 0 0;color:var(--muted);font-size:.86rem;line-height:1.8}
  .mf-media-figure{margin:16px 0 4px;max-width:520px}
  .mf-media-figure img{display:block;width:100%;height:auto;border:1px solid rgba(44,34,23,.14);box-shadow:0 8px 22px rgba(44,34,23,.10)}
  .mf-media-figure.is-pair{display:grid;grid-template-columns:minmax(0,.31fr) minmax(0,1fr);gap:12px;align-items:end}

  /* これまでの公演 */
  .mf-archive{margin-top:56px;padding-top:34px;border-top:1px solid rgba(44,34,23,.25)}
  .mf-archive-head{margin-bottom:18px}
  .mf-archive-head h3{font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-weight:500;font-size:clamp(1.6rem,3vw,2.2rem);line-height:1.3;margin:6px 0 8px}
  .mf-archive-head p{margin:0;color:var(--muted);font-size:.86rem;line-height:1.8}
  .mf-archive-year{border-top:1px solid rgba(44,34,23,.17)}
  .mf-archive-year:last-child{border-bottom:1px solid rgba(44,34,23,.17)}
  .mf-archive-year summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;padding:14px 2px;font-weight:700;font-size:.92rem;letter-spacing:.06em}
  .mf-archive-year summary::-webkit-details-marker{display:none}
  .mf-archive-year summary::after{content:"＋";color:#a13d28;font-weight:400}
  .mf-archive-year[open] summary::after{content:"－"}
  .mf-archive-list{list-style:none;margin:0 0 10px;padding:0}
  .mf-archive-item{display:grid;grid-template-columns:76px minmax(0,1fr) auto;gap:6px 18px;align-items:baseline;padding:13px 2px;border-top:1px dashed rgba(44,34,23,.16)}
  .mf-archive-item time{display:flex;gap:6px;align-items:baseline;white-space:nowrap}
  .mf-archive-md{font-family:"Yu Mincho","Hiragino Mincho ProN",serif;font-size:1.25rem;letter-spacing:-.02em}
  .mf-archive-dow{font-size:.68rem;color:#9a6c43;letter-spacing:.08em}
  .mf-archive-body{min-width:0;display:flex;flex-direction:column;gap:3px}
  .mf-archive-body b{font-weight:700;font-size:.95rem;line-height:1.6;overflow-wrap:anywhere}
  .mf-archive-meta{display:flex;flex-wrap:wrap;gap:2px 14px;color:var(--muted);font-size:.8rem;line-height:1.7}
  .mf-archive-piece{color:#695c4d}
  .mf-archive-link{font-size:.78rem;font-weight:700;color:#a13d28;white-space:nowrap;text-decoration:none}
  .mf-archive-link:hover,.mf-archive-link:focus-visible{text-decoration:underline}
  .mf-archive-links{display:flex;flex-wrap:wrap;gap:10px 26px;margin-top:20px}
  .mf-archive-links a{font-size:.84rem;font-weight:700;color:#a13d28;text-decoration:underline;text-decoration-color:rgba(161,61,40,.35);text-underline-offset:4px}
  .mf-archive-links a:hover,.mf-archive-links a:focus-visible{text-decoration-color:#a13d28}
  @media (max-width:600px){
    .mf-archive-item{grid-template-columns:62px minmax(0,1fr);}
    .mf-archive-link{grid-column:2}
  }

  .event-empty p{margin:0 0 15px;line-height:1.85}
  .event-empty-links{display:flex;gap:12px 24px;flex-wrap:wrap}
  .event-empty-links a{font-size:.9rem;font-weight:700;color:var(--red);text-decoration:underline;text-underline-offset:4px}
  .event-empty {
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--ink);
    padding: 42px 0;
    color: var(--muted);
  }

  @media (max-width: 1100px) {
    .hero h1 {
      font-size: clamp(3rem, 6.2vw, 4.7rem) !important;
    }
    .facts {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    }
  }

  @media (max-width: 850px) {
    .hero h1 {
      white-space: nowrap !important;
      font-size: clamp(2.65rem, 13vw, 3.45rem) !important;
      letter-spacing: .01em !important;
    }
    .facts {
      grid-template-columns: 1fr !important;
    }
    .event-flyer {
      width: min(360px, 100%);
    }
  }
</style>`;

    html = html.replace("</head>", fix + "\n</head>");

    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "public, max-age=60");

    return new Response(html, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
