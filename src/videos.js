// 講談動画の一覧。トップページ動画欄「History」と /english-kodan に表示する。
//
// ★ 本人が承認した実在の動画だけを追加すること。空のあいだは、どちらのページにも動画の欄は出ない。
//
// 項目:
//   youtube_id   YouTube の動画ID（https://www.youtube.com/watch?v=XXXX の XXXX）
//   または src / poster  サイトから直接配信する短い動画（assets/videos/ に置く。1本25MB未満）と、その表紙画像
//   vertical: true  縦長（スマホ撮影の 9:16）
//   category     "intro"（紹介） / "classic"（古典講談） / "english"（英語字幕講談） / "original"（創作講談）
//   title_ja, title_en           動画の題
//   description_ja, description_en  ひとこと紹介（検索エンジン向けの説明にも使う）
//   upload_date  公開日 "YYYY-MM-DD"（検索エンジン向けの動画データに必要）
//   duration     長さ "M:SS"（表示用。わからなければ空でよい）
//   home: false  トップページに出さない（/english-kodan だけに出す）
//   hidden: true  サイトに出さない（ファイルは残して、あとで編集・再利用する）
//
// 例:
// {
//   youtube_id: "XXXXXXXXXXX",
//   category: "english",
//   title_ja: "英語字幕講談『○○』（抜粋）",
//   title_en: "English-subtitled kōdan: ○○ (excerpt)",
//   description_ja: "富士と碧講談席での高座より。",
//   description_en: "From a performance at Guesthouse Fuji to Ao.",
//   upload_date: "2026-12-01",
//   duration: "3:20"
// }
const VIDEOS = [
  {
    // 2026-12-01 いろいろな高座を編集した15秒の1本（音なし。三味線の音は本人の録音が届いたら入れる）
    src: "/videos/scenes/minamifuji-scenes.mp4",
    poster: "/videos/scenes/minamifuji-scenes.webp",
    vertical: true,
    home: false, // 2026-12-01 オーナー指示：トップ上部には出さず、「高座の風景」の写真の中に置く（src/gallery.js の SCENE_VIDEO）
    category: "intro",
    title_ja: "高座めぐり 15秒",
    title_en: "Fifteen seconds, many stages",
    description_ja: "大須演芸場、畳の座敷、三味線講談、そして英語字幕の講談まで。",
    description_en: "A variety theater in Nagoya, a tatami room, kōdan with shamisen — and kōdan with live English subtitles.",
    upload_date: "2026-12-01",
    duration: "0:15",
    // 1本だけのとき、トップページで動画の横に並べる場面の一覧
    scenes_ja: ["大須演芸場（名古屋）", "畳の座敷での講談会", "三味線講談", "英語字幕つきの講談"],
    scenes_en: ["A variety theater in Nagoya", "A kōdan gathering on tatami", "Kōdan with shamisen", "Kōdan with live English subtitles"]
  },
  {
    src: "/videos/english-kodan/nobunaga-1582.mp4",
    poster: "/videos/english-kodan/nobunaga-1582.webp",
    vertical: true,
    hidden: true, // 2026-11-30 オーナー指示で非表示。複数の場面を編集した10秒ほどの1本に差し替える予定
    category: "english",
    title_ja: "信長と「いちごパンツ」",
    title_en: "Nobunaga’s strawberry pants",
    description_ja: "本能寺の変は1582年。「いち・ご・パン・ツ」の語呂合わせも、英語字幕で海外のお客様に伝わります。",
    description_en: "How do Japanese students remember 1582, the year warlord Oda Nobunaga fell at Honnō-ji? With a pun: i-chi-go pan-tsu (1-5-8-2) sounds like “strawberry pants.”",
    upload_date: "2026-11-30",
    duration: "0:26"
  },
  {
    src: "/videos/english-kodan/why-subtitles.mp4",
    poster: "/videos/english-kodan/why-subtitles.webp",
    vertical: true,
    hidden: true, // 2026-11-30 オーナー指示で非表示。複数の場面を編集した10秒ほどの1本に差し替える予定
    category: "english",
    home: false,
    title_ja: "字幕は手づくり",
    title_en: "He built the subtitles himself",
    description_ja: "海外の方にも講談を届けたい。高座で、英語字幕のしくみを自分でつくった理由を語ります。",
    description_en: "Why go to the trouble? On stage, Minamifuji explains that he made the subtitle system himself — so visitors from abroad can enjoy kōdan too.",
    upload_date: "2026-11-30",
    duration: "0:18"
  },
  {
    src: "/videos/english-kodan/on-stage.mp4",
    poster: "/videos/english-kodan/on-stage.webp",
    vertical: true,
    hidden: true, // 2026-11-30 オーナー指示で非表示。複数の場面を編集した10秒ほどの1本に差し替える予定
    category: "english",
    title_ja: "語りと英語字幕",
    title_en: "Japanese on stage, English on screen",
    description_ja: "日本語の語りに合わせて、英語字幕がスクリーンに映ります。",
    description_en: "The story is told in Japanese; English subtitles appear on the screen as he speaks.",
    upload_date: "2026-11-30",
    duration: "0:13"
  }
];

export default VIDEOS;

export const VIDEO_CATEGORY = {
  intro: { ja: "紹介", en: "Introduction" },
  classic: { ja: "古典講談", en: "Classic kōdan" },
  english: { ja: "英語字幕講談", en: "With English subtitles" },
  original: { ja: "創作講談", en: "Original kōdan" }
};

function esc(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const VALID_ID = /^[A-Za-z0-9_-]{11}$/;

const VALID_SRC = /^\/videos\/[a-z0-9\/_-]+\.mp4$/;
const VALID_POSTER = /^\/videos\/[a-z0-9\/_-]+\.(webp|jpe?g|png)$/;

function isSelfHosted(v) {
  return VALID_SRC.test(v.src || "") && VALID_POSTER.test(v.poster || "");
}

export function approvedVideos(filter = () => true) {
  return VIDEOS.filter(v => v && !v.hidden && (VALID_ID.test(v.youtube_id || "") || isSelfHosted(v)) && filter(v));
}

// 1本ぶんのカード。押すまで YouTube を読み込まない（表示速度・プライバシーのため）。
export function videoCard(v, lang) {
  const en = lang === "en";
  const title = (en && v.title_en) || v.title_ja || v.title_en || "";
  const desc = (en && v.description_en) || v.description_ja || "";
  const cat = VIDEO_CATEGORY[v.category] || null;
  const label = en ? `Play video: ${title}` : `動画を再生：${title}`;
  const self = isSelfHosted(v);
  const source = self ? `data-mfv-src="${esc(v.src)}"` : `data-mfv-id="${esc(v.youtube_id)}"`;
  const thumb = self
    ? `<img src="${esc(v.poster)}" alt="" width="${v.vertical ? 720 : 1280}" height="${v.vertical ? 1280 : 720}" loading="lazy" decoding="async">`
    : `<img src="https://i.ytimg.com/vi/${esc(v.youtube_id)}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy" decoding="async">`;
  return `<figure class="mfv-card${v.vertical ? " mfv-vertical" : ""}">
      <button type="button" class="mfv-play" ${source} data-mfv-title="${esc(title)}" aria-label="${esc(label)}">
        ${thumb}
        <span class="mfv-icon" aria-hidden="true"></span>
        ${v.duration ? `<span class="mfv-time">${esc(v.duration)}</span>` : ""}
      </button>
      <figcaption>${cat ? `<small>${esc(en ? cat.en : cat.ja)}</small>` : ""}<b>${esc(title)}</b>${desc ? `<span>${esc(desc)}</span>` : ""}</figcaption>
    </figure>`;
}

export function videoJsonLd(v, lang) {
  const en = lang === "en";
  if (isSelfHosted(v)) {
    const origin = "https://kyokudominamifuji.com";
    return {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: (en && v.title_en) || v.title_ja,
      description: (en && v.description_en) || v.description_ja || (en && v.title_en) || v.title_ja,
      thumbnailUrl: origin + v.poster,
      uploadDate: v.upload_date,
      contentUrl: origin + v.src,
      ...(v.duration ? { duration: "PT" + v.duration.replace(/^(\d+):(\d+)$/, (m, a, b) => (Number(a) ? a + "M" : "") + Number(b) + "S") } : {})
    };
  }
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: (en && v.title_en) || v.title_ja,
    description: (en && v.description_en) || v.description_ja || (en && v.title_en) || v.title_ja,
    thumbnailUrl: `https://i.ytimg.com/vi/${v.youtube_id}/hqdefault.jpg`,
    uploadDate: v.upload_date,
    embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtube_id}`,
    contentUrl: `https://www.youtube.com/watch?v=${v.youtube_id}`
  };
}

export const VIDEO_STYLE = `
.mfv-row{display:grid;grid-auto-flow:column;grid-auto-columns:min(78vw,340px);gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 14px;-webkit-overflow-scrolling:touch}
.mfv-card{margin:0;scroll-snap-align:start}
.mfv-play{position:relative;display:block;width:100%;aspect-ratio:16/9;padding:0;border:0;background:#11100d;cursor:pointer;overflow:hidden}
.mfv-play img{width:100%;height:100%;object-fit:cover;display:block;opacity:.88}
.mfv-icon{position:absolute;left:50%;top:50%;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;background:rgba(159,45,38,.92)}
.mfv-icon:after{content:"";position:absolute;left:24px;top:19px;border-style:solid;border-width:11px 0 11px 18px;border-color:transparent transparent transparent #fff}
.mfv-time{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.75);color:#fff;font-size:.75rem;padding:1px 6px}
.mfv-play:focus-visible{outline:3px solid #b1884f;outline-offset:3px}
.mfv-card iframe,.mfv-card video{display:block;width:100%;aspect-ratio:16/9;border:0;background:#11100d}
.mfv-vertical .mfv-play,.mfv-vertical video{aspect-ratio:9/16}
.mfv-row:has(.mfv-vertical){grid-auto-columns:min(56vw,240px)}
.mfv-card figcaption{padding-top:10px;line-height:1.6}
.mfv-card figcaption small{display:block;color:#b1884f;font-size:.72rem;letter-spacing:.14em;font-weight:800}
.mfv-card figcaption b{display:block;font-weight:700;font-size:.95rem}
.mfv-card figcaption span{display:block;margin-top:4px;color:#756d62;font-size:.82rem;line-height:1.65}
@media (min-width:900px){.mfv-row{grid-auto-flow:row;grid-template-columns:repeat(3,minmax(0,1fr));overflow:visible}.mfv-row:has(.mfv-vertical){grid-template-columns:repeat(auto-fill,minmax(200px,240px))}}
`;

// 押したときだけ iframe に差し替える。Google アナリティクスがあれば再生を記録する（個人を特定する情報は送らない）。
export const VIDEO_SCRIPT = `<script id="mfv-script">
(function(){
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('.mfv-play');
    if(!b)return;
    var src=b.getAttribute('data-mfv-src');
    if(src&&/^\\/videos\\/[a-z0-9\\/_-]+\\.mp4$/.test(src)){
      var v=document.createElement('video');
      v.src=src;v.controls=true;v.autoplay=true;v.playsInline=true;v.preload='auto';
      v.setAttribute('aria-label',b.getAttribute('data-mfv-title')||'');
      b.replaceWith(v);
      if(typeof window.gtag==='function')window.gtag('event','video_play',{video_id:src,page_path:location.pathname});
      return;
    }
    var id=b.getAttribute('data-mfv-id');
    if(!/^[A-Za-z0-9_-]{11}$/.test(id))return;
    var f=document.createElement('iframe');
    f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';
    f.title=b.getAttribute('data-mfv-title')||'';
    f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen=true;
    b.replaceWith(f);
    if(typeof window.gtag==='function')window.gtag('event','video_play',{video_id:id,page_path:location.pathname});
  });
})();
</script>`;
