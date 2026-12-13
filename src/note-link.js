// note（https://note.com/kyokudo373fuji）へのリンク。トップページ `/` と `/en/` のフッターと、
// プロフィール（THE STORYTELLER）欄の末尾（Instagramのリンクの下）に出す。
// seo-title-worker.js で、ほかの仕上げの層のあとに呼ぶ（下の層の置換に巻き込まれないように）。
export const NOTE_URL = "https://note.com/kyokudo373fuji";

const JA = "noteで思いを読む ↗";
const EN = "Read my stories on note ↗";

const NOTE_STYLE = `<style id="mf-note-link-style">
.mf-profile-links{display:flex;flex-direction:column;align-items:flex-start;gap:14px;flex:0 0 auto}
.mf-profile-links .instagram-link,.mf-profile-links .mf-note-link{display:inline-block;border-bottom:1px solid var(--ink);padding-bottom:4px;font-weight:700;color:inherit;text-decoration:none}
.foot .mf-note-foot{align-self:flex-start;color:inherit;text-decoration:none;border-bottom:1px solid rgba(207,199,188,.55);padding-bottom:1px}
.foot .mf-note-foot:hover,.foot .mf-note-foot:focus-visible{color:#fff;border-bottom-color:#fff}
</style>`;

function link(cls, en) {
  return '<a class="' + cls + '" href="' + NOTE_URL + '" target="_blank" rel="noopener noreferrer" data-ja="' + JA + '" data-en="' + EN + '">' + (en ? EN : JA) + '</a>';
}

export default function addNoteLinks(html, path) {
  if (!["/", "/en", "/en/"].includes(path) || html.includes('id="mf-note-link-style"')) return html;
  const en = path !== "/";

  // プロフィール欄の末尾：Instagramのリンクと縦に並べる
  const about = html.indexOf('id="about"');
  if (about >= 0) {
    const re = /<a class="instagram-link"[^>]*>[\s\S]*?<\/a>/g;
    re.lastIndex = about;
    const m = re.exec(html);
    if (m) {
      const block = '<div class="mf-profile-links">' + m[0] + link("mf-note-link", en) + '</div>';
      html = html.slice(0, m.index) + block + html.slice(m.index + m[0].length);
    }
  }

  // フッター：© の右に置く
  html = html.replace(/(<div class="wrap foot"><span[^>]*>[\s\S]*?<\/span>)/, (s) => s + link("mf-note-foot", en));

  return html.replace("</head>", () => NOTE_STYLE + "\n</head>");
}
