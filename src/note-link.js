// note（https://note.com/kyokudo373fuji）へのリンク。トップページ `/` と `/en/` の2か所に出す。
//  1. プロフィール（THE STORYTELLER）：物語の結びの署名「一席一会。二つとない講談を。／旭堂南不二」の直下。
//     経歴を読み終えた人を、本人の言葉（note）へそのまま案内する位置。
//  2. フッター：© の右（スマホでは © の下）。
// seo-title-worker.js で、ほかの仕上げの層のあとに呼ぶ（下の層の置換に巻き込まれないように）。
export const NOTE_URL = "https://note.com/kyokudo373fuji";

const JA = "noteで思いを読む ↗";
const EN = "Read my stories on note ↗";

const NOTE_STYLE = `<style id="mf-note-link-style">
.profile-copy .mf-note-line{margin:12px 0 0}
.profile-copy .mf-note-link{display:inline-block;padding-bottom:3px;color:#a13d28;font-weight:700;font-size:.95rem;letter-spacing:.06em;text-decoration:none;border-bottom:1px solid currentColor;transition:color .2s}
.profile-copy .mf-note-link:hover,.profile-copy .mf-note-link:focus-visible{color:var(--ink)}
.foot .mf-note-foot{align-self:flex-start;color:inherit;text-decoration:none;border-bottom:1px solid rgba(207,199,188,.55);padding-bottom:1px}
.foot .mf-note-foot:hover,.foot .mf-note-foot:focus-visible{color:#fff;border-bottom-color:#fff}
</style>`;

function link(cls, en) {
  return '<a class="' + cls + '" href="' + NOTE_URL + '" target="_blank" rel="noopener noreferrer" data-ja="' + JA + '" data-en="' + EN + '">' + (en ? EN : JA) + '</a>';
}

export default function addNoteLinks(html, path) {
  if (!["/", "/en", "/en/"].includes(path) || html.includes('id="mf-note-link-style"')) return html;
  const en = path !== "/";

  // プロフィール：署名の直下
  html = html.replace(/(<p class="profile-signature"[^>]*>[\s\S]*?<\/p>)/, (s) => s + '\n          <p class="mf-note-line">' + link("mf-note-link", en) + '</p>');

  // フッター：© の右
  html = html.replace(/(<div class="wrap foot"><span[^>]*>[\s\S]*?<\/span>)/, (s) => s + link("mf-note-foot", en));

  return html.replace("</head>", () => NOTE_STYLE + "\n</head>");
}
