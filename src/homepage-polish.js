// トップページ（/ と /en/）の最後の仕上げ。seo-title-worker.js から、homepage-upgrade.js のあとに呼ぶ。
//
// - 演目一覧：作品群（太閤記など）ごとに折りたたむ（見出しと紹介文だけ見せ、タップで開く）
// - プロフィール：経歴の物語は見せ、「古典講談では…」以降の活動紹介を「続きを読む」で折りたたむ
// - 「南不二の挑戦」を、お問い合わせ（最後の呼びかけ）の前へ移す
// - 見出しの改行位置（日本語の文節で折り返す）・余白・公演カード・出演依頼プランの見た目
// 文言は増やさない。新しく出す言葉には data-ja / data-en を付ける（英語ページは en-final-pass.js が英語にする）。

const TOP_PAGES = ["/", "/en", "/en/"];

function collapseRepertoire(html) {
  return html.replace(
    /<article class="repertoire-group">\s*(<h4\b[^>]*>[\s\S]*?<\/h4>)\s*(<p class="group-intro"[^>]*>[\s\S]*?<\/p>)?([\s\S]*?)<\/article>/g,
    (all, title, intro = "", rest) =>
      `<details class="repertoire-group mf-rep"><summary>${title}${intro}` +
      `<span class="mf-rep-toggle" aria-hidden="true" data-ja="演目を見る" data-en="See the stories">演目を見る</span></summary>` +
      `<div class="mf-rep-body">${rest}</div></details>`
  );
}

function collapseProfile(html) {
  return html.replace(/(<div class="profile-copy">[\s\S]*?)(<p class="profile-signature")/, (all, copy, sig) => {
    const paras = copy.match(/<p(?:\s[^>]*)?>[\s\S]*?<\/p>/g) || [];
    // 経歴の物語（原点〜南不二の名〜言葉の壁を越える）は畳まずに見せ、「古典講談では…」以降の活動紹介を折りたたむ。
    let cut = paras.findIndex(p => p.includes("古典講談では"));
    if (cut < 2) cut = 2;
    if (paras.length - cut < 2) return all;
    const keep = paras.slice(0, cut);
    const fold = paras.slice(cut);
    let out = copy;
    for (const p of fold) out = out.replace(p, "");
    const more = `<details class="mf-more"><summary><span data-ja="続きを読む" data-en="Read more">続きを読む</span></summary>${fold.join("")}</details>`;
    const lastKeep = keep[keep.length - 1];
    out = out.replace(lastKeep, lastKeep + more);
    return out + sig;
  });
}

function moveChallenge(html) {
  const challenge = html.match(/<section id="challenge"[\s\S]*?<\/section>/)?.[0];
  if (!challenge || !html.includes('<section class="mf-media" id="media">')) return html;
  return html
    .replace(challenge, "")
    .replace('<section class="mf-media" id="media">', () => challenge + '\n<section class="mf-media" id="media">');
}

const STYLE = `<style id="mf-homepage-polish">
/* 日本語の見出しを文節で折り返す（対応ブラウザ）。未対応でも語の途中で切れにくくする */
h1,h2,h3,h4,.hero-lead,.closing,.repertoire-closing,.audience-quote,.mf-lead-3{word-break:keep-all;word-break:auto-phrase;overflow-wrap:anywhere;text-wrap:balance}

/* 公演カード：演目は折りたたみ、チラシは控えめに、地図・カレンダー */
.event .event-program{margin-top:18px;padding-top:14px}
.event .event-program summary{cursor:pointer;list-style:none;display:inline-flex;align-items:center;gap:8px;padding:6px 0;color:#8b5839;font-weight:700}
.event .event-program summary::-webkit-details-marker{display:none}
.event .event-program summary small{font-size:.78rem;letter-spacing:.08em;color:inherit}
.event .event-program summary::after{content:"＋";font-size:.85rem}
.event .event-program[open] summary::after{content:"−"}
.event .event-program p{margin:8px 0 0;line-height:1.9;font-size:.9rem}
.event-tools{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:14px}
.event-tools a{font-size:.85rem;font-weight:700;color:#6f4a2f;text-decoration:underline;text-decoration-color:rgba(139,88,57,.45);text-underline-offset:4px}
.event-tools a:hover,.event-tools a:focus-visible{color:#9f2d26}
@media(max-width:850px){
  .event .event-flyer{width:62%!important;max-width:240px!important;margin:16px 0 6px!important}
  .event .event-flyer figcaption{font-size:.72rem}
}

/* 演目一覧：作品群ごとに折りたたみ */
.repertoire-group.mf-rep{display:block;margin:0!important;padding:0!important;border-top:1px solid rgba(24,23,19,.17)}
.repertoire-group.mf-rep:last-of-type{border-bottom:1px solid rgba(24,23,19,.17)}
.mf-rep>summary{cursor:pointer;list-style:none;padding:26px 44px 24px 0;position:relative}
.mf-rep>summary::-webkit-details-marker{display:none}
.mf-rep>summary h4{margin:0 0 8px!important}
.mf-rep>summary .group-intro{margin:0 0 10px!important}
.mf-rep-toggle{display:inline-block;font-size:.8rem;font-weight:700;letter-spacing:.06em;color:#9f2d26}
.mf-rep>summary::after{content:"";position:absolute;right:8px;top:34px;width:12px;height:12px;border-right:2px solid #9f2d26;border-bottom:2px solid #9f2d26;transform:rotate(45deg);transition:transform .2s}
.mf-rep[open]>summary::after{transform:rotate(225deg);top:40px}
.mf-rep[open] .mf-rep-toggle{display:none}
.mf-rep-body{padding:0 0 26px}
.repertoire-block{margin-top:64px!important}
.original-block .repertoire-group{margin-top:0!important}
@media(min-width:900px){.repertoire-wrap{max-width:900px}}

/* プロフィール：続きを読む */
.mf-more>summary{cursor:pointer;list-style:none;display:inline-flex;align-items:center;gap:8px;margin:4px 0 18px;padding:8px 0;font-weight:700;color:#9f2d26;border-bottom:1px solid rgba(159,45,38,.4)}
.mf-more>summary::-webkit-details-marker{display:none}
.mf-more>summary::after{content:"＋"}
.mf-more[open]>summary{display:none}
/* プロフィール本文：行末に1〜2文字だけ落ちる改行を防ぐ */
.profile-copy p{text-wrap:pretty}

/* 出演依頼プラン */
.mf-plans{grid-template-columns:repeat(auto-fit,minmax(230px,1fr))!important;gap:14px!important}
.mf-plans .mf-plan{display:flex;flex-direction:column;padding:24px 22px 20px!important}
.mf-plan h3{margin:0 0 12px;font:600 1.22rem/1.5 "Yu Mincho","Hiragino Mincho ProN",serif;letter-spacing:.02em}
.mf-plan-for{margin:0 0 10px!important;font-size:.82rem!important;line-height:1.7!important;color:#5f5447}
.mf-plan-for span{display:inline-block;margin-right:8px;padding:0 7px;border:1px solid rgba(139,88,57,.5);color:#8b5839;font-size:.72rem;font-weight:700;letter-spacing:.06em}
.mf-plan-for b{font-weight:600}
.mf-plan-body{margin:0 0 10px!important;flex:1}
.mf-plan-note{margin:0 0 10px!important;font-size:.78rem!important;color:#756d62!important}
.mf-plan .mf-invite-more{margin:0 0 12px}
.mf-plan-mail{align-self:flex-start;margin-top:auto;padding:9px 14px;border:1px solid #9f2d26;color:#9f2d26;font-size:.84rem;font-weight:700;text-decoration:none}
.mf-plan-mail:hover,.mf-plan-mail:focus-visible{background:#9f2d26;color:#fff}
.mf-plan-fee{margin:18px 0 0;color:#756d62;font-size:.86rem}
</style>`;

export default function polishHomepage(html, path) {
  if (!TOP_PAGES.includes(path) || html.includes('id="mf-homepage-polish"')) return html;
  html = collapseRepertoire(html);
  html = collapseProfile(html);
  html = moveChallenge(html);
  return html.replace("</head>", () => STYLE + "\n</head>");
}
