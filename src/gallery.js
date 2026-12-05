// トップページ「高座の風景」の写真。写真は assets/images/stage/ に置く（横幅1200px以下の WebP）。
//
// ★ 載せてよいのは本人が確認した写真だけ。
//   - 落語時代の写真は載せない（切り抜きも不可）
//   - お客様の顔がはっきり写る写真、共演者の先生の写真（本人の確認なし）は載せない
//   - 場所・催し名がわからないものは推測で書かない
//
// 項目: src / w / h（実寸）、title・note（日本語）、title_en・note_en（英語）、alt・alt_en（画像の説明）
const PHOTOS = [
  {
    src: "/images/stage/2026-08-shamisen-kodan.webp", w: 1122, h: 1031,
    title: "三味線講談", note: "2026年8月",
    title_en: "Kōdan with shamisen", note_en: "August 2026",
    alt: "金屏風の前で三味線を弾きながら語る旭堂南不二",
    alt_en: "Minamifuji playing the shamisen as he tells a story, in front of a gold folding screen"
  },
  {
    src: "/images/stage/2026-08-fuji-hs-alumni-ukiyoe.webp", w: 1110, h: 582,
    title: "浮世絵を映して", note: "富士高校OB会での講談（2026年8月）",
    title_en: "With ukiyo-e on the screen", note_en: "At the Fuji High School alumni gathering, August 2026",
    alt: "歌川広重の浮世絵をスクリーンに映して語る旭堂南不二",
    alt_en: "Minamifuji telling a story with a Hiroshige woodblock print projected behind him"
  },
  {
    src: "/images/stage/2026-03-kobayashien.webp", w: 720, h: 540,
    title: "畳の座敷で", note: "第一回 小林園講談会（静岡県富士市・2026年3月）",
    title_en: "In a tatami room", note_en: "Kobayashien Kōdan-kai, Fuji City, Shizuoka, March 2026",
    alt: "畳の座敷で講談を聴くお客様の後ろ姿と高座",
    alt_en: "Guests seated on tatami, listening to kōdan"
  },
  {
    src: "/images/stage/2026-07-hiroshige-sousaku-kodan.webp", w: 1200, h: 757,
    title: "創作講談『歌川広重伝』", note: "超・富士山!!ファンミーティング（2026年7月）",
    title_en: "Original kōdan: the life of Hiroshige", note_en: "At a Mt. Fuji fan meeting, July 2026",
    alt: "めくりの横で創作講談を語る旭堂南不二",
    alt_en: "Minamifuji performing an original kōdan beside his name banner"
  },
  {
    src: "/images/stage/2026-09-kodan-piano.webp", w: 843, h: 294,
    title: "講談×ピアノ", note: "『鍵盤に命を吹き込んだ男たち』あつぎ協働大学",
    title_en: "Kōdan × piano", note_en: "“The Men Who Breathed Life into the Keys”",
    alt: "スクリーンの前で講談を語る旭堂南不二",
    alt_en: "Minamifuji on stage in front of a screen, during a kōdan and piano collaboration"
  },
  {
    src: "/images/stage/2026-08-fuji-hs-alumni-hall.webp", w: 1118, h: 609,
    title: "満員のホテル宴会場で", note: "2026年8月",
    title_en: "A full banquet hall", note_en: "August 2026",
    alt: "満員の宴会場の奥に高座とスクリーン",
    alt_en: "A packed hotel banquet hall, with the stage and screen at the far end"
  },
  {
    src: "/images/stage/2020-12-gannoji-koza.webp", w: 750, h: 642,
    title: "願王寺の高座", note: "名古屋（2020年12月）",
    title_en: "At Gannōji temple", note_en: "Nagoya, December 2020",
    alt: "お寺の金色の祭壇を背に、釈台の前で笑顔を見せる旭堂南不二",
    alt_en: "Minamifuji smiling at the storyteller’s desk, with a golden temple altar behind him"
  },
  {
    src: "/images/stage/2025-09-osu-engeijo.webp", w: 701, h: 909,
    title: "大須演芸場", note: "第十二回 いちの会・特別講談会（2025年9月）",
    title_en: "Ōsu Engeijō theater, Nagoya", note_en: "A special kōdan program, September 2025",
    alt: "大須演芸場の舞台に並ぶ演者と客席",
    alt_en: "Performers lined up on the stage of the Ōsu Engeijō variety theater, with the audience in front"
  },
  {
    src: "/images/stage/shakudai-harisen.webp", w: 720, h: 748,
    title: "釈台と張り扇", note: "講談師の道具",
    title_en: "Desk and paper fan", note_en: "A storyteller’s tools: the shakudai and harisen",
    alt: "畳の上の釈台と張り扇、紫の座布団",
    alt_en: "A small wooden desk with a paper fan on it, and a purple cushion on tatami"
  },
  {
    src: "/images/stage/script-notes.webp", w: 1080, h: 810,
    title: "台本と覚え書き", note: "長い物語は、図にして覚える",
    title_en: "Script and memory map", note_en: "Long stories are memorized as hand-drawn maps",
    alt: "手書きの講談台本と、物語の流れを図にしたノート",
    alt_en: "A kōdan script beside hand-drawn notes mapping out the story"
  }
];

export default PHOTOS;

// 写真の先頭に置く短い動画（押すまで読み込まない。再生のしくみは videos.js の VIDEO_SCRIPT）
export const SCENE_VIDEO = {
  src: "/videos/scenes/minamifuji-scenes.mp4",
  poster: "/videos/scenes/minamifuji-scenes.webp",
  label: "動画を再生：これまでの高座（15秒）",
  label_en: "Play video: scenes from the stage (15 seconds)",
  // 2026-12-05 オーナー決定：動画はトップの3番目（src/agent-redesign.js の「WATCH」欄）に置くので、写真の中には出さない
  inGallery: false
};

function esc(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function gallerySectionMarkup(en) {
  if (!PHOTOS.length) return "";
  // data-ja / data-en は、ページ上の言語切り替え（JS）と en-final-pass.js 用
  const t = (ja, eng, tag, attrs = "") => `<${tag}${attrs} data-ja="${esc(ja)}" data-en="${esc(eng)}">${esc(en ? eng : ja)}</${tag}>`;
  const v = SCENE_VIDEO && SCENE_VIDEO.inGallery !== false ? SCENE_VIDEO : null;
  const video = v ? `<figure class="mf-scene mf-scene-video">
        <button type="button" class="mfv-play" data-mfv-src="${esc(v.src)}" data-mfv-title="${esc(en ? v.label_en : v.label)}" aria-label="${esc(en ? v.label_en : v.label)}" data-en-aria-label="${esc(v.label_en)}">
          <img src="${esc(v.poster)}" width="720" height="1280" alt="" loading="lazy" decoding="async">
          <span class="mf-scene-play" aria-hidden="true"></span>
        </button>
      </figure>\n      ` : "";
  const items = video + PHOTOS.map(p => `<figure class="mf-scene">
        <img src="${esc(p.src)}" width="${p.w}" height="${p.h}" alt="${esc(en ? p.alt_en : p.alt)}" data-en-alt="${esc(p.alt_en)}" loading="lazy" decoding="async">
        <figcaption>${t(p.title, p.title_en, "b")}${t(p.note, p.note_en, "span")}</figcaption>
      </figure>`).join("\n      ");
  return `<section class="mf-scenes" id="scenes" aria-labelledby="mf-scenes-title">
    <div class="wrap">
      <div class="mf-scenes-head">
        <div class="eyebrow">SCENES</div>
        ${t("釈台ひとつで、どこでも高座に", "Any room can become a stage", "h2", ' id="mf-scenes-title"')}
        ${t("演芸場、お寺、畳の座敷、ホテルの宴会場、ピアノとの共演まで。これまでの高座から。",
            "Theaters, temples, tatami rooms, hotel halls — even a stage shared with a grand piano.", "p")}
      </div>
      <div class="mf-scenes-grid">
      ${items}
      </div>
    </div>
  </section>`;
}

export const GALLERY_STYLE = `<style id="mf-scenes-style">
.mf-scenes{padding:84px 0 92px;background:#f5efe4;color:#15130f}
.mf-scenes-head{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:8px 40px;align-items:end;margin-bottom:38px}
.mf-scenes-head .eyebrow{grid-column:1/-1}
.mf-scenes-head h2{margin:0;font:500 clamp(1.8rem,4.4vw,3.1rem)/1.35 "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif;letter-spacing:.02em}
.mf-scenes-head p{margin:0;max-width:430px;color:#756d62;line-height:1.95;font-size:.95rem}
.mf-scenes-grid{column-count:3;column-gap:22px}
.mf-scene{break-inside:avoid;margin:0 0 26px;display:block}
.mf-scene img{display:block;width:100%;height:auto;background:#e8dfd0;box-shadow:0 1px 0 rgba(21,19,15,.06);transition:transform .5s ease,filter .5s ease;filter:saturate(.94)}
.mf-scene:hover img{filter:saturate(1.04)}
.mf-scene figcaption{display:flex;flex-direction:column;gap:2px;padding:11px 2px 0 12px;margin-left:1px;border-left:2px solid #b1884f;line-height:1.55}
.mf-scene figcaption b{font:600 .98rem/1.5 "Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif;letter-spacing:.02em}
.mf-scene figcaption span{color:#756d62;font-size:.78rem;line-height:1.6}
.mf-scene-video .mfv-play{position:relative;display:block;width:100%;aspect-ratio:9/16;padding:0;border:0;background:#15130f;cursor:pointer;overflow:hidden}
.mf-scene-video .mfv-play img{width:100%;height:100%;object-fit:cover;filter:saturate(.9) brightness(.9)}
.mf-scene-video video{display:block;width:100%;aspect-ratio:9/16;background:#15130f}
.mf-scene-play{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border:1px solid rgba(255,255,255,.85);border-radius:50%;background:rgba(21,19,15,.28);backdrop-filter:blur(2px);transition:background .3s ease,transform .3s ease}
.mf-scene-play:after{content:"";position:absolute;left:22px;top:18px;border-style:solid;border-width:10px 0 10px 15px;border-color:transparent transparent transparent #fff}
.mf-scene-video .mfv-play:hover .mf-scene-play{background:rgba(21,19,15,.5);transform:scale(1.05)}
.mf-scene-video .mfv-play:focus-visible{outline:2px solid #b1884f;outline-offset:3px}
@media(max-width:899px){.mf-scenes-grid{column-count:2;column-gap:14px}.mf-scene{margin-bottom:20px}}
@media(max-width:700px){
  .mf-scenes{padding:60px 0 64px}
  .mf-scenes-head{grid-template-columns:1fr;margin-bottom:26px}
  .mf-scene figcaption{padding:8px 0 0 9px}
  .mf-scene figcaption b{font-size:.86rem}
  .mf-scene figcaption span{font-size:.7rem}
}
@media(prefers-reduced-motion:reduce){.mf-scene img{transition:none}}
</style>`;
