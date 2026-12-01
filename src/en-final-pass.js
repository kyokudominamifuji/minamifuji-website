// 英語ページ（/en/）の最終仕上げ。seo-title-worker.js から最後に呼ぶ。
//
// これまで英語化はブラウザのJSに頼っていたため、届いた直後のHTML（SNSのリンクプレビュー、
// JSを実行しない検索エンジン、読み上げ・翻訳ツール）では日本語が残っていた。
// ここで data-en の英語をサーバー側でHTMLに入れておく。結果はブラウザのJSと同じになる。
//
// - data-en="..." を持つ要素の中身を英語に置き換える（改行は <br>）
// - data-en-alt / data-en-aria-label / data-en-href を持つ要素は alt / aria-label / href を英語版に置き換える
// - 決まった画像説明・ラベル（下の ATTRIBUTE_EN）を英語に置き換える
// - <script> と <style> の中は触らない

import { NAME_NOTRANSLATE_SCRIPT } from "./name-notranslate.js";

// 日本語の alt / aria-label → 英語。日本語の文言を変えたらここも直す。
const ATTRIBUTE_EN = {
  "旭堂南不二 ホーム": "Kyokudo Minamifuji — home",
  "講談師 旭堂南不二 kyokudominamifuji.com": "Kodan storyteller Kyokudo Minamifuji — kyokudominamifuji.com",
  "講談師・旭堂南不二": "Kodan storyteller Kyokudo Minamifuji",
  "講釈という言葉の意味": "What the word kōshaku means",
  "旭堂南不二": "Kyokudo Minamifuji",
  "上方講談協会の旭堂南不二紹介ページ": "Kyokudo Minamifuji on the Kamigata Kōdan Association website",
  "公演チラシ": "Performance flyer"
};

const TAG = /<\/?([a-zA-Z][\w-]*)\b[^>]*>/g;
const OPEN_WITH_EN = /<([a-zA-Z][\w-]*)\b[^>]*?\sdata-en="([^"]*)"[^>]*>/g;

function englishInner(value) {
  if (value.includes("\n")) return value.split("\n").join("<br>");
  return value.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function findClose(html, tagName, from) {
  const name = tagName.toLowerCase();
  TAG.lastIndex = from;
  let depth = 1;
  let m;
  while ((m = TAG.exec(html))) {
    if (m[1].toLowerCase() !== name) continue;
    if (m[0].startsWith("</")) {
      depth -= 1;
      if (depth === 0) return m.index;
    } else if (!m[0].endsWith("/>")) {
      depth += 1;
    }
  }
  return -1;
}

function translateSegment(html) {
  let out = "";
  let pos = 0;
  OPEN_WITH_EN.lastIndex = 0;
  let m;
  while ((m = OPEN_WITH_EN.exec(html))) {
    const openEnd = m.index + m[0].length;
    const close = findClose(html, m[1], openEnd);
    if (close < 0) continue;
    out += html.slice(pos, openEnd) + englishInner(m[2]);
    pos = close;
    OPEN_WITH_EN.lastIndex = close;
  }
  return out + html.slice(pos);
}

function translateAttributes(html) {
  html = html.replace(/<[a-zA-Z][\w-]*\b[^>]*\sdata-en-(alt|aria-label|href)="([^"]*)"[^>]*>/g, (tag, attr, en) =>
    tag.replace(new RegExp(`\\s${attr}="[^"]*"`), ` ${attr}="${en}"`)
  );
  return html.replace(/\s(alt|aria-label|title)="([^"]*)"/g, (all, attr, value) =>
    Object.prototype.hasOwnProperty.call(ATTRIBUTE_EN, value) ? ` ${attr}="${ATTRIBUTE_EN[value]}"` : all
  );
}

export default function applyEnglishFinalPass(html) {
  const bodyStart = html.search(/<body\b/i);
  if (bodyStart < 0) return html;
  const head = html.slice(0, bodyStart);
  const body = html.slice(bodyStart)
    .split(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>)/i)
    .map((part, i) => (i % 2 ? part : translateAttributes(translateSegment(part))))
    .join("");
  // 自動翻訳で名前が「南富士」などに誤訳されないよう、名前だけ翻訳対象から外す（src/name-notranslate.js）。
  const withName = body.replace(/<\/body>/i, `${NAME_NOTRANSLATE_SCRIPT}\n</body>`);
  return head + withName.replace(/(<button class="lang" id="langBtn"[^>]*>)[^<]*(<\/button>)/, "$1日本語$2");
}
