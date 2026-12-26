import { englishKodanResponse, ENGLISH_KODAN_PATHS } from "./english-kodan-page.js";
import { eventPageResponse, EVENT_PAGES } from "./event-page.js";
import { publicSubtitlesResponse, PUBLIC_SUBTITLES_PATH, PUBLIC_SUBTITLES_EN_PATH } from "./public-subtitles.js";
import polishHomepage from "./homepage-polish.js";
import igaSubtitlesHtml from "./iga-subtitles.js";
import classSubtitlesHtml from "./class-subtitles.js";
import classSubtitlesMobileHtml from "./class-subtitles-mobile.js";
import kodanSubtitlesHtml from "./kodan-subtitles.js";
import kodanEnSubtitlesHtml from "./kodan-en-subtitles.js";
import { handleTranslate, handleHomophones, handleScript, handleMatch } from "./subtitle-translate-api.js";
import site from "./seo-worker.js";
import gameHtml from "./tono-game.js";
import paperGameHtml from "./tono-paper-game.js";
import arigatoHtml from "./arigato-game.js";
import { tonoPaperEnResponse, TONO_PAPER_EN_PATH } from "./tono-paper-en.js";
import { kotodamaEnResponse, KOTODAMA_EN_PATH } from "./kotodama-en.js";
import miyakeHtml from "./miyake-game.js";
import upgradeHomepage from "./homepage-upgrade.js";
import applyAgentRedesign from "./agent-redesign.js";
import applyEnglishFinalPass from "./en-final-pass.js";
import addNoteLinks from "./note-link.js";
import addAppsCorner, { appsPageResponse } from "./apps.js";
import { diceSkiResponse, DICE_SKI_PATHS } from "./dice-ski-page.js";
import { handleDiceSkiApi, handleDiceSkiPro, diceSkiUnlockPageResponse, DICE_SKI_UNLOCK_PATHS, DICE_SKI_API_PREFIX, DICE_SKI_PRO_PREFIX } from "./dice-ski-unlock.js";

function ensureAssociationLink(html, path) {
  if (!["/", "/en", "/en/"].includes(path)) return html;

  // Keep the association link present even if a cached upstream profile uses
  // the former plain-text bio. Do not touch event pages or game routes.
  if (!html.includes('class="kamigata-link"')) {
    const oldParagraph = /<p class="big" data-ja="静岡県富士市を拠点に活動する講談師。旭堂南左衛門に師事。上方講談協会所属。" data-en="A Kōdan storyteller based in Fuji City, Shizuoka. Disciple of Kyokudo Nanzaemon and a member of the Kamigata Kodan Association.">静岡県富士市を拠点に活動する講談師。旭堂南左衛門に師事。上方講談協会所属。<\/p>/;
    const withLink = '<p class="big"><span data-ja="静岡県富士市を拠点に活動する講談師。旭堂南左衛門に師事。" data-en="A Kōdan storyteller based in Fuji City, Shizuoka. Disciple of Kyokudo Nanzaemon and a member of the ">静岡県富士市を拠点に活動する講談師。旭堂南左衛門に師事。</span><a class="kamigata-link" href="https://kamigata-kodan.jp/" target="_blank" rel="noopener noreferrer" data-ja="上方講談協会" data-en="Kamigata Kodan Association" aria-label="上方講談協会 公式サイト">上方講談協会</a><span data-ja="所属。" data-en=".">所属。</span></p>';
    html = html.replace(oldParagraph, withLink);
  }

  // A discreet but reliably visible affordance.
  if (html.includes('class="kamigata-link"') && !html.includes('id="association-link-style"')) {
    html = html.replace("</head>", '<style id="association-link-style">.profile-copy .big a.kamigata-link{color:inherit;text-decoration:underline!important;text-decoration-color:#a67b3f!important;text-decoration-thickness:2px!important;text-underline-offset:.18em!important}.profile-copy .big a.kamigata-link:hover,.profile-copy .big a.kamigata-link:focus-visible{color:#9f2d26!important;text-decoration-color:currentColor!important}</style>\n</head>');
  }
  return html;
}



// Keep the printed QR destination available as an accurate record of the completed show.
function novemberArchivePage() {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>2026年11月1日 特別公演（終了）｜旭堂南不二</title>
<meta name="description" content="2026年11月1日、静岡県富士市の居酒屋ポチで開催された旭堂南不二とオレンジマジシャンニシオの特別公演の記録。">
<link rel="canonical" href="https://kyokudominamifuji.com/events/2026-11-01">
<meta property="og:type" content="website">
<meta property="og:title" content="旭堂南不二とオレンジマジシャンニシオの特別公演（終了）">
<meta property="og:description" content="2026年11月1日、静岡県富士市で開催された公演の記録。">
<meta property="og:url" content="https://kyokudominamifuji.com/events/2026-11-01">
<meta property="og:image" content="https://kyokudominamifuji.com/images/og/minamifuji-og.jpg">
<style>
*{box-sizing:border-box}body{margin:0;background:#faf8f2;color:#25221e;font-family:system-ui,sans-serif;line-height:1.8}
header{background:#201e1a;color:#fff;padding:18px 24px}header a{color:inherit;text-decoration:none}main{max-width:760px;margin:auto;padding:56px 24px}
.kicker{color:#866630;letter-spacing:.15em;font-size:.85rem;font-weight:600}h1{font:500 clamp(1.7rem,5vw,2.7rem)/1.55 "Yu Mincho","Hiragino Mincho ProN",serif;margin:12px 0 24px}
.status{color:#953d2c;font-weight:700}dl{margin:28px 0}dt{font-weight:700}dd{margin:0 0 12px}a:focus-visible{outline:3px solid #b06a3f;outline-offset:4px}
.cta{display:inline-block;padding:12px 20px;background:#9f472b;color:white;text-decoration:none;font-weight:600;margin:12px 0}footer{border-top:1px solid #d8cebd;padding:22px 24px;color:#625a4b;text-align:center;font-size:.85rem}
</style>
</head>
<body>
<header><a href="/">旭堂南不二 公式サイト</a></header>
<main>
<p class="kicker">ARCHIVE / 2026.11.01</p>
<h1>旭堂南不二と<br>オレンジマジシャンニシオの特別公演</h1>
<p class="status">この公演は終了しました。</p>
<p>ご来場いただき、ありがとうございました。</p>
<dl><dt>開催日</dt><dd>2026年11月1日（日）</dd><dt>会場</dt><dd>居酒屋ポチ（静岡県富士市吉原）</dd><dt>出演</dt><dd>旭堂南不二 ／ オレンジマジシャンニシオ</dd></dl>
<p>講談とステージマジックの特別公演。</p>
<a class="cta" href="/#stage">これからの公演を見る</a>
<section lang="en" aria-label="English summary">
<h2>Past performance</h2>
<p>Kyokudo Minamifuji &amp; Orange Magician Nishio — November 1, 2026, Izakaya Pochi, Fuji, Shizuoka. This performance has ended.</p>
<a href="/en/">Official website in English</a>
</section>
</main>
<footer>一席一会。二つとない講談を。／ 旭堂南不二<br>© オフィス オンリースカイ</footer>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// 存在するページの一覧。ここに無いURLは「ページが見つかりません（404）」になる。
// 新しいページを追加したら、ここにも追記すること。
// 画像などの静的ファイルは assets/ から Cloudflare が直接配信するので不要。
// ゲーム・字幕ページと公演の専用ページ（event-page.js）は下の fetch() 内で個別に処理しているので不要。
// ---------------------------------------------------------------------------
const KNOWN_PAGES = new Set([
  "/",
  "/en",
  "/en/",
  "/robots.txt",
  "/sitemap.xml",
  "/events/2026-11-01",
  "/events/2026-11-01/"
]);

function notFoundResponse(path) {
  const en = path === "/en" || path.startsWith("/en/");
  const home = en ? "/en/" : "/";
  const html = `<!doctype html>
<html lang="${en ? "en" : "ja"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${en ? "Page not found" : "ページが見つかりません"}｜旭堂南不二 Kyokudo Minamifuji</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#131210;color:#f4efe6;font-family:"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;text-align:center;padding:24px;box-sizing:border-box}
.k{color:#dfc48f;letter-spacing:.2em;font-size:.8rem;font-family:system-ui,sans-serif}
h1{font-weight:500;font-size:clamp(1.6rem,6vw,2.4rem);margin:.6em 0}
p{line-height:1.9;opacity:.85}
a{display:inline-block;margin-top:1.4em;padding:12px 22px;border:1px solid #dfc48f;color:#dfc48f;text-decoration:none;font-family:system-ui,sans-serif}
a:hover{background:#dfc48f;color:#131210}
</style>
</head>
<body>
<main>
<div class="k">404 NOT FOUND</div>
<h1>${en ? "This page could not be found." : "お探しのページは見つかりませんでした。"}</h1>
<p>${en ? "The page may have moved or no longer exists." : "ページが移動したか、公開を終了した可能性があります。"}</p>
<a href="${home}">${en ? "Back to the home page" : "トップページへ戻る"}</a>
</main>
</body>
</html>`;
  return new Response(html, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

export default {
  async fetch(request, env, ctx) {
    // Serve the stand-alone Tono no Okimochi game without modifying the homepage.
    const path = new URL(request.url).pathname;
    if (["/subtitles/iga", "/subtitles/iga/", "/subtitles/iga/index.html"].includes(path)) {
      return new Response(igaSubtitlesHtml, { headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "permissions-policy": "microphone=(self)",
        "x-content-type-options": "nosniff",
        "x-robots-tag": "noindex, nofollow, noarchive"
      } });
    }
    // Kodan live subtitles with practice mode (script vs. recognized text).
    if (["/subtitles/kodan", "/subtitles/kodan/", "/subtitles/kodan/index.html"].includes(path)) {
      return new Response(kodanSubtitlesHtml, { headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "permissions-policy": "microphone=(self)",
        "x-content-type-options": "nosniff",
        "x-robots-tag": "noindex, nofollow, noarchive"
      } });
    }
    // Kodan English-only subtitles (script mode: pre-translated lines, follows the performer by voice).
    if (["/subtitles/en", "/subtitles/en/", "/subtitles/en/index.html"].includes(path)) {
      return new Response(kodanEnSubtitlesHtml, { headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "permissions-policy": "microphone=(self)",
        "x-content-type-options": "nosniff",
        "x-robots-tag": "noindex, nofollow, noarchive"
      } });
    }
    // Dice Ski（だいすき）: 英単語を読んで日本語を話す教材。字幕ツールとは独立したページ。
    if (DICE_SKI_PATHS.includes(path)) return diceSkiResponse();
    // 有料版：Gumroad のライセンスキーで開ける（説明は src/dice-ski-unlock.js）
    if (DICE_SKI_UNLOCK_PATHS.includes(path)) return diceSkiUnlockPageResponse();
    if (path.startsWith(DICE_SKI_API_PREFIX)) return handleDiceSkiApi(request, env);
    if (path.startsWith(DICE_SKI_PRO_PREFIX)) return handleDiceSkiPro(request, env);
    // Classroom subtitles, phone edition + its translation API (Workers AI).
    if (path === "/subtitles/api/translate") return handleTranslate(request, env);
    if (path === "/subtitles/api/homophones") return handleHomophones(request, env);
    if (path === "/subtitles/api/script") return handleScript(request, env);
    if (path === "/subtitles/api/match") return handleMatch(request, env);
    if (["/subtitles/m", "/subtitles/m/", "/subtitles/m/index.html"].includes(path)) {
      return new Response(classSubtitlesMobileHtml, { headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "permissions-policy": "microphone=(self)",
        "x-content-type-options": "nosniff",
        "x-robots-tag": "noindex, nofollow, noarchive"
      } });
    }
    // Classroom live subtitles (Japanese / English / Traditional Chinese), separate from the Kodan subtitles.
    if (["/subtitles/class", "/subtitles/class/", "/subtitles/class/index.html"].includes(path)) {
      return new Response(classSubtitlesHtml, { headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "permissions-policy": "microphone=(self)",
        "x-content-type-options": "nosniff",
        "x-robots-tag": "noindex, nofollow, noarchive"
      } });
    }
    // ライブ字幕の一般公開版。サイトのAIは使わない。
    if (path === PUBLIC_SUBTITLES_PATH || path === PUBLIC_SUBTITLES_PATH + "/") return publicSubtitlesResponse();
    if (path === PUBLIC_SUBTITLES_EN_PATH || path === PUBLIC_SUBTITLES_EN_PATH + "/") return publicSubtitlesResponse("en");
    // Paper-answer edition: an independent game with its own local save key.
    if (path === "/games/tono-paper" || path === "/games/tono-paper/" || path === "/games/tono-paper/index.html") {
      return new Response(paperGameHtml, { status: 200, headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store, max-age=0, must-revalidate",
        "x-content-type-options": "nosniff"
      } });
    }
    // 英語版のウェブアプリ（日本語版をもとに英語にしたもの）
    if (path === TONO_PAPER_EN_PATH || path === TONO_PAPER_EN_PATH + "/") return tonoPaperEnResponse();
    if (path === KOTODAMA_EN_PATH || path === KOTODAMA_EN_PATH + "/") return kotodamaEnResponse();
    if (path === "/games/tono" || path === "/games/tono/") {
      return new Response(gameHtml, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store, max-age=0, must-revalidate", "x-content-type-options": "nosniff" } });
    }
    // Dedicated standalone route: Worker otherwise returns the homepage for every path.
    if (path === "/games/arigato" || path === "/games/arigato/" || path === "/games/arigato/index.html") {
      return new Response(arigatoHtml, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store, max-age=0, must-revalidate",
          "x-content-type-options": "nosniff"
        }
      });
    }
    // Miyake-gumi's independent gratitude game; keep the homepage and other games untouched.
    if (path === "/games/miyake" || path === "/games/miyake/" || path === "/games/miyake/index.html") {
      return new Response(miyakeHtml, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store, max-age=0, must-revalidate",
          "x-content-type-options": "nosniff",
          "x-robots-tag": "noindex, nofollow, noarchive"
        }
      });
    }
    // 英語字幕講談の特設ページ（日英）。重ね構成を通さず、このページだけで完結させる。
    if ([...ENGLISH_KODAN_PATHS.ja, ...ENGLISH_KODAN_PATHS.en].includes(path)) {
      return englishKodanResponse(path);
    }
    // ウェブアプリの一覧ページ（日英）。
    const appsPage = appsPageResponse(path);
    if (appsPage) return appsPage;
    // 公演ごとの専用ページ（日英）。events.json に page がある公演だけ。
    const eventPage = eventPageResponse(path);
    if (eventPage) return eventPage;
    // 旧URL /index.html はトップページへ転送。
    if (path === "/index.html") return Response.redirect(new URL("/", request.url).toString(), 301);
    if (path === "/en/index.html") return Response.redirect(new URL("/en/", request.url).toString(), 301);
    // 存在しないURLにトップページを返さず、404を返す（検索エンジンの重複判定対策）。
    if (!KNOWN_PAGES.has(path)) return notFoundResponse(path);
    if (path === "/events/2026-11-01" || path === "/events/2026-11-01/") {
      return new Response(novemberArchivePage(), {
        headers: {"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}
      });
    }

    const response = await site.fetch(request, env, ctx);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return response;

    let html = await response.text();
    // Final-pass enhancements are scoped to the homepage; events and Tono game remain untouched.
    html = upgradeHomepage(html, path);
    html = ensureAssociationLink(html, path);
    html = polishHomepage(html, path);
    html = applyAgentRedesign(html, path);
    html = addNoteLinks(html, path);
    html = addAppsCorner(html, path);

    html = html.replace(
      /<h4 data-ja="鍵盤に命をかけた男たち" data-en="Men Who Gave Their Lives to the Keys">[\s\S]*?<\/h4>/,
      '<h4 data-ja="鍵盤に命を吹き込んだ男たち" data-en="The Men Who Breathed Life into the Keys">鍵盤に命を吹き込んだ男たち</h4>'
    );

    html = html.replace(
      /<p data-ja="語りと鍵盤がぶつかり合い、ひとつの物語になる。音楽に人生を懸けた男たちを描く、世界初・ピアノとのコラボ講談。" data-en="Voice and piano collide and become one story. A world-first collaboration between Kōdan and piano, portraying men who devoted their lives to music.">[\s\S]*?<\/p>/,
      '<p data-ja="音楽と人間の情熱を、講談という語りの力で描く新しい挑戦。" data-en="A new challenge: portraying music and human passion through the storytelling power of Kōdan.">音楽と人間の情熱を、講談という語りの力で描く新しい挑戦。</p>'
    );

    const url = new URL(request.url);
    if (url.pathname === "/en" || url.pathname.startsWith("/en/")) {
      html = html.replaceAll('href="/english-kodan"', 'href="/en/english-kodan"');
      for (const e of EVENT_PAGES) html = html.replaceAll(`href="${e.detail_url}"`, `href="/en${e.detail_url}"`);
      html = html.replace(
        '>鍵盤に命を吹き込んだ男たち</h4>',
        '>The Men Who Breathed Life into the Keys</h4>'
      );
      html = html.replace(
        '>音楽と人間の情熱を、講談という語りの力で描く新しい挑戦。</p>',
        '>A new challenge: portraying music and human passion through the storytelling power of Kōdan.</p>'
      );
      // 届いた直後のHTMLから英語にする（SNSプレビュー・検索エンジン・JSなしの閲覧向け）。
      html = applyEnglishFinalPass(html);
    }

    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.set("cache-control", "no-store, no-cache, must-revalidate, max-age=0");
    headers.set("x-seo-title-worker", "v1");

    return new Response(html, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
