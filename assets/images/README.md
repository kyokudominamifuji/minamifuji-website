# Image assets

画像は用途別に整理します。

- `profile/` : 公式プロフィール、TOP、宣材写真
- `flyers/` : 公演チラシ
- `logos/` : ロゴ
- `og/` : SNSでシェアされたときの画像（1200×630）
- `games/` : ゲームの絵（`tono/` は「殿のお気持ち」。もとの版の絵から殿・小判を切り抜いたもの。`arigato/` は「ありがとうシャワー」のシェア画像）
- `stage/` : 高座・道具の写真（トップページ「高座の風景」。一覧と説明文は `src/gallery.js`）

## ファイル名ルール

- プロフィール: `minamifuji-用途.拡張子`
- チラシ: `YYYY-MM-DD-公演名.拡張子`
- 英数字・ハイフンを基本にし、日本語やIMG_****のまま保存しない

## 配信のしくみ

`assets/` フォルダの中身は Cloudflare がそのまま配信します（`wrangler.jsonc` の `assets` 設定）。
例: `assets/images/flyers/xxx.jpeg` → `https://kyokudominamifuji.com/images/flyers/xxx.jpeg`

サイトのHTMLやイベント情報（`src/events.json`）から画像を参照するときは、
`raw.githubusercontent.com` ではなく `/images/...` のパスを使ってください。

## 現在の整理済み画像

- `profile/minamifuji-main.webp` — 公式TOP・プロフィール用（サイトで使用、軽量版）
- `profile/minamifuji-main.png` / `.jpg` — 同じ写真の元データ・JPEG版
- `profile/minamifuji-senzai.jpg` — 宣材写真（赤い着物、プロフィール欄で使用）
- `logos/minamifuji-logo.webp` — ヘッダーのロゴ
- `og/minamifuji-og.jpg` — SNSシェア画像
- `flyers/2026-09-21-tenma-kodanseki.jpeg` — 天満講談席
- `flyers/2026-10-03-gannoji-kodankai.jpeg` — 願王寺講談会
- `flyers/2026-11-01-futari-kai-front.png` / `-back.png` — 11/1 特別公演
- `flyers/2026-11-21-fuji-to-ao-kodanseki.jpeg` — 第10回・第11回 富士と碧講談席
- `flyers/2026-12-05-gannoji-kodankai.jpeg` — 第41回 願王寺講談会
- `flyers/2026-12-27-immersive-kodan.jpeg` — イマーシブ講談 初公演
- `flyers/2027-01-09-nagoya-kodankai.jpeg` — 新春 第53回 名古屋講談会
- `flyers/2027-01-17-tatsumikaku-yose.jpeg` — 第2回 巽閣寄席
- `flyers/2027-02-06-gannoji-kodankai.jpeg` — 第42回 願王寺講談会
- `media/2026-04-meikan-cover.webp` — 『東西寄席演芸家名鑑3』の表紙（本人撮影・文字入れなし）
- `media/2026-04-meikan-entry-v2.webp` — 『東西寄席演芸家名鑑3』の掲載ページ（メディア掲載欄。元は本人の Instagram。文字入れ・ほかの演者は切り取り済み。本名・誕生日は消して行を詰めてある〔2026-12-07 オーナー指示〕）
- `stage/*.webp` — 高座の風景（2026-12-01 追加。元は本人の Instagram / Facebook。SNSの文字入れは切り取り済み）
