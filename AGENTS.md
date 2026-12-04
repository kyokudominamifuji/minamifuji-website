# AGENTS.md — 旭堂南不二 公式サイト

Codex と Claude が共通で読む引き継ぎメモ。作業の前に必ず読むこと。
サイト全体を読み直す前に、まずここに書いてあることを使う。

## 概要

- 本番: https://kyokudominamifuji.com/ （日本語 `/`、英語 `/en/`）
- Cloudflare Workers（`wrangler.jsonc`）。**`main` に入ると Workers Builds が自動でデプロイする**
- 画像などの静的ファイルは `assets/` から Cloudflare が直接配信する（`assets/images/x.jpeg` → `/images/x.jpeg`）

## 仕組み（重要）

入口は `src/seo-title-worker.js`。ゲーム・字幕ページはここで個別に返し、
それ以外は次の順にWorkerが重なってHTMLを書き換えていく（下が元のHTML）:

```
seo-title-worker → seo-worker → profile-photo-worker → site-worker → challenge-worker
→ final-polish-worker → repertoire-worker → copy-worker → kodan-copy-worker
→ type-worker → brand-worker → worker → index.js（元のHTML）
```

- 書き換えは文字列置換（`.replace`）なので、**元の文言を変えると上の層の置換が効かなくなる**ことがある。
  文言を直すときは `grep` で同じ文言が他のWorkerにないか確認する
- `homepage-upgrade.js` は seo-title-worker から呼ばれるトップページの最終仕上げ
- `/en/` は最後に `en-final-pass.js` で `data-en` の英語をHTMLに入れる（JSなしでも英語）。
  英語ページの画像説明・aria-label は `data-en-alt` / `data-en-aria-label` か、同ファイルの `ATTRIBUTE_EN` で英語にする
- 英語ページ（`/en/` と `/en/english-kodan`）では、`src/name-notranslate.js` が名前「Kyokudo Minamifuji / Minamifuji」を
  `translate="no"` で包み、ブラウザの自動翻訳で「南富士」「南藤」などに誤訳されないようにしている
- 将来、この重ね構成は1本に整理したい（未着手。始める前にオーナーに確認）

## ページ一覧

| URL | 担当ファイル | 備考 |
|---|---|---|
| `/` `/en/` | Worker の重ね構成 | トップページ。写真の「高座の風景」（#scenes）は src/gallery.js |
| `/events/2026-11-01` | seo-title-worker.js（`novemberArchivePage`） | 11/1 特別公演の記録（終了）。印刷済みQRの遷移先なのでURLは変えない。brand-worker.js / type-worker.js に残る旧ページ・旧チラシのコードは使われていない |
| `/english-kodan` `/en/english-kodan` | english-kodan-page.js | 英語字幕講談の特設ページ（日英）。seo-title-worker から直接返す。字幕ツールへのリンクは載せない。料金・所要時間は本人確認まで載せない。写真は `PHOTOS` に追加 |
| `/robots.txt` `/sitemap.xml` | seo-worker.js | |
| `/games/tono` | tono-game.js | 殿のお気持ち（大喜利）。**1.9MBあるので丸ごと読まない** |
| `/games/tono-paper` | tono-paper-game.js | 紙で回答版（試作） |
| `/games/arigato` | arigato-game.js | ありがとうシャワー |
| `/games/miyake` | miyake-game.js | 三宅組専用。**非公開のまま** |
| `/subtitles/iga` | iga-subtitles.js | 講談ライブ字幕スタジオ（本人用）。**非公開のまま** |
| `/subtitles/class` `/subtitles/m` | class-subtitles*.js | 授業ライブ字幕（PC版・スマホ版） |
| `/subtitles/kodan` | kodan-subtitles.js | 講談ライブ字幕（練習モードつき）。①台本→②練習（台本と字幕を比べてまちがいを自動で見つける）→③本番 |
| `/subtitles/en` | kodan-en-subtitles.js | 講談 英語字幕（英語のみ・シンプル版）。ライブ翻訳（Chrome内蔵）が基本。台本は用語集として使い、人名・地名などの聞き間違い（同音異義語）を台本の表記に直し、台本の英語で訳す。日本語の同時表示あり。**サイトのAI（Workers AI）は使わない**：用語集はChrome内蔵AI（Prompt API）か、利用者自身のAIへのコピー＆貼り付けで作る |
| `/subtitles/api/translate` | subtitle-translate-api.js | Workers AI で翻訳。**利用回数に応じて費用がかかる** |
| `/subtitles/api/homophones` | subtitle-translate-api.js | 原稿の用語だけ、音声認識の聞き間違い候補を Workers AI で調べる（原稿読込時のみ） |
| `/subtitles/api/script` | subtitle-translate-api.js | 講談の台本を行ごとに英訳・中訳、あらすじ作成（台本読込時のみ。本番中は使わない） |
| `/subtitles/api/match` | subtitle-translate-api.js | 語った文と台本の行の意味の近さ（bge-m3）。講談字幕の本番で、字で照合できなかった文だけ呼ぶ |

- **新しいページを追加したら、`src/seo-title-worker.js` の `KNOWN_PAGES` にも追加する**（追加しないと404になる）。
  ゲーム・字幕のように fetch() の先頭で個別に返すページは不要
- 存在しないURLは404ページ、`/index.html` は `/` へ301転送

## 公演情報

- `src/events.json` を編集する。worker.js が **GitHub の main から実行時に読み込む**（1分キャッシュ）ので、
  main にマージすれば反映される
- チラシ画像は `assets/images/flyers/YYYY-MM-DD-公演名.jpeg` に置き、`flyer_url` は `/images/flyers/...` と書く
- 終わった公演は自動で「これまでの公演」（`#archive`、年ごと・新しい順）に移る。載せたくない公演は `"archive": false`
- これからの公演は Google 検索向けの公演データ（schema.org Event）を自動で出す。日時は `time_ja` の「○○:○○開演」、料金は `price_ja` の最初の「○円」から読む
- 任意の項目: `detail_url`（詳細ページへのリンク）、`featured: true`（目立つ枠で表示）、
  `subtitles_en: true`（英語字幕あり。公演カードにバッジが付き、/english-kodan に表示される）
- 特定の公演IDをコードに直接書かない。必要な違いは events.json の項目で表す

## 動画

- `src/videos.js` に YouTube の動画を追加する。**本人が承認した実在の動画だけ**。項目の説明はファイル冒頭
- 短い動画はサイトから直接配信してよい：`assets/videos/` に置き（1本25MB未満。H.264・faststart で軽くする）、`src` と表紙画像 `poster` を書く
- 動画があるときだけ、トップのヒーロー直後に動画欄「History」が出る（最大4本。`home: false` で除外）。2026-12-01 から15秒の動画は `home: false` にして、「高座の風景」の写真の先頭に置いている（src/gallery.js の SCENE_VIDEO）
  `category: "english"` の動画は /english-kodan にも出る
- 押すまで YouTube を読み込まない（自動再生なし）。再生は GA の `video_play` イベントで数える

## 画像

- 詳しいルールは `assets/images/README.md`
- `raw.githubusercontent.com` の画像URLは使わない。`/images/...` を使う
- 写真は WebP か JPEG に変換し、横幅2000px以下にしてから置く
- SNSシェア画像: `assets/images/og/minamifuji-og.jpg`（1200×630）

## オーナーの方針（判断の記録）

オーナーが決めたこと・好みを残す。作業の前に読み、これに沿って提案・実装する。
新しい判断が出たら、日付つきで1行ずつ書き足す（古い方針と食い違うときは新しい方を残し、古い行は消す）。

- 2026-11-30 進め方：作業は任せる。決断（マージ・公開・費用・削除・送信・投稿）はオーナーがする。報告は結論から短く
- 2026-11-30 終わった公演は「これまでの公演」へ。終了した予約ボタン・出演変更のお知らせは外す。詳細ページは「終了しました」の記録ページにし、QRのURLは残す
- 2026-11-30 料金・所要時間は、本人が確定するまで載せない（「ご相談ください」）
- 2026-11-30 動画：同じ場所の動画を何本も並べない。いろいろな場面を編集した10秒程度の短い1本にする。サイトに載せる前にオーナーに見せる
- 2026-11-30 動画：字幕の文字化けなど、見栄えの悪い場面は使わない
- 2026-11-30 サイト・動画は、日本人も外国の方も見て楽しめるものにする（日本語の洒落などは英語ページで一言説明を添える）
- 2026-11-30 デザイン性も重視する。和モダンの配色・書体・写真の世界観を崩さず、見た目の美しさも改善の対象にする
- 2026-11-30 英語字幕講談の仕組みの説明「準備する→語る→映す」は内容確認済み
- 2026-11-30 1/23 第11回 富士と碧のチラシが第10回と同じ画像なのは問題なし
- 2026-11-30 出演依頼の5プラン（古典講談／英語字幕講談／学校・大学向け／企業研修・講演／オーダーメイド創作講談）の紹介文は内容確認済み
- 2026-11-30 創作講談の題名は「鍵盤に命を吹き込んだ男たち」（英語：The Men Who Breathed Life into the Keys）
- 2026-12-01 落語時代の写真・動画は載せない（上半身だけの切り抜きでも不可）。講談の高座・道具の写真だけを使う
- 2026-12-01 共演者の先生（三味線の先生など）が写る写真は、本人の確認なしに載せない
- 2026-12-01 SNSの文字入れ（テロップ）が入った画像・動画は、文字を切り取ってから使う。可能なら文字なしの元動画を使う
- 2026-12-01 動画の音に Instagram で付けたBGMは使わない（権利のため）。本人の演奏・録音か、利用条件を確認した素材だけ
- 2026-12-01 デザインはシンプルで洗練されたものに。説明やリンクを足しすぎない。動画はトップ上部に置かない
- 2026-12-01 写真の説明に「富友会」などの内輪の名前は使わず、だれにでもわかる言い方にする（例：富士高校OB会）
- 2026-12-01 定期点検の小さな改善（見た目を変えない画像の軽量化〔WebP化〕・サイトマップの更新日の修正）は採用（PR #50）
- 2026-12-01 名前の表記は「旭堂南不二」（読み：きょくどう みなみふじ）。「南富士」「南藤」などと書かない。サイト・文章・報告のすべてで守る。英語ページでも、自動翻訳で誤訳されないように配慮する
- 2026-12-04 プロフィール：経歴の物語（高校の漫才〜NSC〜カリフォルニアでの挫折〜落語〜講談〜英語字幕）は畳まずに見せ、「古典講談では…」以降だけ「続きを読む」に畳む。段落は短く、段落内も意味の切れ目で改行する。落語の師匠の名前は出さず「落語界を代表する名人」と書く

## 作業ルール

- **役割分担**: Codex = 実装担当。Claude = 企画・文章（日本語と英語）・プルリクエストの確認担当
- 1つの作業は1人だけが担当する。同じファイルを同時に触らない
- `main` に直接プッシュしない。ブランチ（`codex/...` または `claude/...`）を切ってプルリクエストを出す
- マージのルール（`main` に入るとすぐ本番に反映されるため）:
  - **サイトの見た目や動きが変わる変更** → オーナーが確認してマージする。
    プルリクエストに「何が変わるか」と確認したページを書いておく
  - **見た目や動きが変わらない変更**（AGENTS.md・README などの説明ファイル、文章の誤字修正）→ Codex / Claude がマージしてよい
  - 迷ったらオーナーに確認する
- 作業を始める前に `git pull` で最新の main を取り込む
- 変更したら、トップページ `/` `/en/` とゲーム・字幕ページが壊れていないか確認する
- 仕組みやルールが変わったら、このファイルも更新する

## 今後の予定（2026-11-08 時点）

1. `/games` ゲーム一覧ページ: 殿のお気持ち・紙で回答版・ありがとうシャワーを掲載。三宅組は載せない
2. `/tools` 字幕ツール紹介ページ: 授業ライブ字幕を公開（翻訳APIに1日の利用回数の上限をつけてから）。
   伊賀スタジオはツールを公開せず、「英語字幕講談の仕組み」を紹介する
3. 販売ページ: BOOTH へのリンク方式。候補は、殿のお気持ち印刷用お題カード（PDF）、学校向け教材パック、
   英語字幕付き講談動画、創作講談の音声。古典の台本は師匠・協会に確認するまで売らない
4. トップページの追加コンテンツ: メディア掲載（Yahoo!ニュース等。全文転載はしない）、動画、活動実績、
   英語字幕講談の専用セクション、出演依頼のプラン例・FAQ、お客様の声
