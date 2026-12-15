// Eye-Tie（あいたい） — /eye-tie/
// 英単語を読むだけで日本語に近い発音ができる教材。既存の字幕ツールとは独立したページ。
// 画面の動きとデータは assets/eye-tie/ にあり、Cloudflare が直接配信する。
// ブランド表記は必ず「Eye-Tie」（ハイフンあり）。日本語では「あいたい」（ひらがな）。
export const EYE_TIE_PATHS = ["/eye-tie", "/eye-tie/", "/eye-tie/index.html"];
const ORIGIN = "https://kyokudominamifuji.com";
// 公開を決めるまでは検索結果に出さない。公開するときに false にする
const HIDE_FROM_SEARCH = true;
const TITLE = "Eye-Tie（あいたい） | Read English. Speak Japanese.";
const DESCRIPTION = "Read everyday English words aloud and Japanese comes out. Eye-Tie（あいたい） is a pronunciation guide for English speakers who are new to Japanese.";

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${TITLE}</title>
<meta name="description" content="${DESCRIPTION}">
${HIDE_FROM_SEARCH ? '<meta name="robots" content="noindex,nofollow,noarchive">\n' : ""}<link rel="canonical" href="${ORIGIN}/eye-tie/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Eye-Tie">
<meta property="og:title" content="Eye-Tie（あいたい）">
<meta property="og:description" content="Read English. Speak Japanese.">
<meta property="og:url" content="${ORIGIN}/eye-tie/">
<meta property="og:image" content="${ORIGIN}/eye-tie/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Eye-Tie（あいたい）. Read English. Speak Japanese.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/eye-tie/icon.svg" type="image/svg+xml">
<link rel="preload" href="/eye-tie/fonts/ah-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/eye-tie/app.css">
</head>
<body>
<header>
<a class="logo" href="#/" translate="no" aria-label="Eye-Tie（あいたい）"><b>Eye</b><span class="lh">-</span><b>Tie</b></a>
<nav aria-label="Eye-Tie"><a href="#/">Phrases</a><a href="#/create">Create</a><a href="#/dictionary">Dictionary</a><a href="#/settings">Settings</a></nav>
<button type="button" id="lang" lang="ja">日本語</button>
</header>
<main id="main" class="v-home">
<section class="hero"><h1 translate="no">Read English. Speak Japanese.</h1><noscript><p>Eye-Tie needs JavaScript. Turn it on and reload this page.</p></noscript></section>
</main>
<footer><span translate="no">Eye-Tie（あいたい）</span> <span>© オフィス オンリースカイ</span></footer>
<div id="toast" role="status"></div>
<script type="module" src="/eye-tie/app.js"></script>
</body>
</html>
`;

export function eyeTieResponse() {
  const headers = {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
    "permissions-policy": "microphone=(self)",
    "referrer-policy": "strict-origin-when-cross-origin",
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; connect-src 'self' https://cdn.jsdelivr.net; media-src 'self' blob:; img-src 'self' data:; style-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'",
  };
  if (HIDE_FROM_SEARCH) headers["x-robots-tag"] = "noindex, nofollow, noarchive";
  return new Response(html, { headers });
}
