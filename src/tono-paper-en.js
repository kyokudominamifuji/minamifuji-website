// 殿のお気持ち（紙で回答版）の英語版  /en/games/tono-paper
// 日本語版（tono-paper-game.js）をもとに、画面の言葉を英語に、お題を data/tono-questions-en.json の英語に置き換える。
// ゲームの進め方（3〜8人、3つのうち1つは必ず歴史と講談、60秒、小判）は日本語版と同じ。直すときは日本語版を直せば、こちらにも入る。
// 日本語版の文言を変えると置き換えが外れることがあるので、tests/apps/apps.test.mjs で確かめる。
// お題を日本語版に足したら、同じ id で英語も data/tono-questions-en.json に足す（英語がないお題は英語版に出さない）。
import paperGameHtml from "./tono-paper-game.js";
import QUESTIONS_EN from "./data/tono-questions-en.js";

const EN_SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif';

const HEAD_JA = '<title>殿のお気持ち｜紙で回答版</title><meta name="description" content="殿が喜ぶのは、どんな答え？ 殿の気持ちを思い浮かべて、家臣が紙に書く。お気に入りの答えには小判が1枚。スマホ1台と紙・ペンで、3〜8人で遊ぶゲーム。">';
const HEAD_EN = '<title>Tono no Okimochi: What Would Please the Lord? | A party game by Kyokudo Minamifuji</title><meta name="description" content="What answer would please the lord? Imagine how the lord feels and write it on paper. The lord\'s favorite wins a gold coin. A free game for 3 to 8 players with one phone, paper and pens. No install.">'
  + '<link rel="canonical" href="https://kyokudominamifuji.com/en/games/tono-paper"><link rel="alternate" hreflang="ja" href="https://kyokudominamifuji.com/games/tono-paper"><link rel="alternate" hreflang="en" href="https://kyokudominamifuji.com/en/games/tono-paper">';

const EN_STYLE = `<style id="tono-en">
:root{--serif:${EN_SERIF};--disp:${EN_SERIF}}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Hiragino Kaku Gothic ProN",sans-serif}
header span{font:700 19px/1 var(--disp);letter-spacing:.01em}
.en-title{margin:0 0 14px;font:700 15px/1.4 system-ui,sans-serif;letter-spacing:.12em;color:#d9c9ae}
.en-title b{display:block;margin-top:4px;font:700 clamp(30px,8vw,46px)/1.15 var(--disp);letter-spacing:0;color:#fff}
.lead-in{font-weight:700}
.rules h2{font:700 40px/1.2 var(--disp)}
.rules li{font-weight:700}
.scene h1{font:700 clamp(38px,10vw,68px)/1.12 var(--disp);letter-spacing:-.01em;word-break:normal}
.peek h1{font-size:clamp(34px,9vw,60px)}
.question-choice{font-size:clamp(18px,4.6vw,24px);line-height:1.5}
.question-choice,.say,.order,.winner-buttons button,.scores li,.round,.primary,.secondary,.count>span,.count strong{font-weight:700}
.kosatsu h1,.kosatsu p{font-weight:700;font-size:clamp(24px,6.4vw,40px);line-height:1.4}
.kosatsu.sml p{font-size:clamp(19px,4.8vw,24px)}
.champions{font-weight:700}
.timer{font-weight:700}
</style>`;

// [日本語版の文, 英語]。上から順に置き換える
export const TONO_EN_SWAPS = [
  ['<html lang="ja">', '<html lang="en">'],
  // 日本語版の canonical・hreflang は消す（英語版のものは HEAD_EN で入れる）
  ['<link rel="canonical" href="https://kyokudominamifuji.com/games/tono-paper"><link rel="alternate" hreflang="ja" href="https://kyokudominamifuji.com/games/tono-paper"><link rel="alternate" hreflang="en" href="https://kyokudominamifuji.com/en/games/tono-paper"><link rel="alternate" hreflang="x-default" href="https://kyokudominamifuji.com/games/tono-paper">', ''],
  [HEAD_JA, HEAD_EN],
  ['<meta property="og:title" content="殿のお気持ち｜殿が喜ぶ答えを当てる、紙とペンのゲーム">', '<meta property="og:title" content="Tono no Okimochi: What Would Please the Lord?">'],
  ['<meta property="og:description" content="殿の気持ちを思い浮かべて、家臣が紙に書く。お気に入りの答えには小判が1枚。3〜8人、スマホ1台で。">', '<meta property="og:description" content="Imagine how the lord feels and write your answer on paper. The favorite wins a gold coin. 3 to 8 players, one phone."><meta property="og:locale" content="en_US">'],
  ['content="https://kyokudominamifuji.com/games/tono-paper"', 'content="https://kyokudominamifuji.com/en/games/tono-paper"'],
  ["</style></head>", "</style>" + EN_STYLE + "</head>"],
  ['<header><span>殿のお気持ち</span><button id="reset" type="button" hidden>最初に戻る</button></header>', '<header><span>Tono no Okimochi</span><button id="reset" type="button" hidden>Start over</button></header>'],
  ['<footer><a href="/#apps">旭堂南不二 公式サイト</a><span>殿のお気持ち　紙で回答版 1.6</span></footer><noscript>JavaScriptを有効にして開いてください。</noscript>', '<footer><a href="/en/apps">More web apps by Kyokudo Minamifuji</a><span><a href="/games/tono-paper" lang="ja">日本語</a> · Paper Edition 1.6</span></footer><noscript>Please turn on JavaScript to play.</noscript>'],
  // ゲームの決まり
  ["throw Error('3〜8人全員の名前を入力してください。')", "throw Error('Please enter a name for each of the 3 to 8 players.')"],
  ["throw Error('同じ名前の人は、区別できる名前にしてください。')", "throw Error('Two players have the same name. Please make them different.')"],
  ["throw Error('名前は12文字以内にしてください。')", "throw Error('Please keep each name to 12 characters or fewer.')"],
  ["KEY='tono-paper-v1-revised'", "KEY='tono-paper-en-v1'"],
  ["const lordName = ()=>lord().name.endsWith('殿')?lord().name:lord().name+'殿';", "const lordName = ()=>/^lord\\s/i.test(lord().name)?lord().name:'Lord '+lord().name;"],
  [".text.replaceAll('{lord}殿',lordName())", ".text.replaceAll('{lord}',lordName())"],
  ["+'<small>枚</small></strong>", "+'<small> '+(state.scores[p.id]===1?'coin':'coins')+'</small></strong>"],
  [`const LAW='<p class="law">答えの意味が<b>同じになった家臣は、全員失格</b>。</p>';`, `const LAW='<p class="law">If two answers <b>mean the same thing, everyone who wrote it is out</b>.</p>';`],
  // 表紙と名前
  ['<h1 aria-label="殿のお気持ち">', '<h1 aria-label="Tono no Okimochi">'],
  ["<p class=\"lead-in\">答えは紙に。小判はここに。</p><p class=\"sub\">殿が喜ぶのは、どんな答え？　殿の気持ちを思い浮かべて、家臣が紙に書くゲームです。</p>",
    "<p class=\"en-title\">TONO NO OKIMOCHI<b>What Would Please the Lord?</b></p><p class=\"lead-in\">Answers on paper. Gold coins on the phone.</p><p class=\"sub\">In old Japan, a <i>tono</i> was a feudal lord. Each round, one of you is the lord and everyone else is a loyal retainer. Imagine how the lord feels, and write the answer that would please them most.</p>"],
  ["<span>遊ぶ人数</span>", "<span>Players</span>"],
  ['aria-label="参加者を1人減らす"', 'aria-label="One fewer player"'],
  ['aria-label="参加者を1人増やす"', 'aria-label="One more player"'],
  ["names.length+'人</strong>", "names.length+'</strong>"],
  ["placeholder=\"'+(i+1)+'人目の名前\" aria-label=\"'+(i+1)+'人目の名前\"", "placeholder=\"Player '+(i+1)+'\" aria-label=\"Name of player '+(i+1)+'\""],
  ["このメンバーで始める", "Start with these players"],
  // 遊び方
  ["<h2>遊び方</h2><p>用意するのは、スマホ1台と、全員分の紙とペン。</p>", "<h2>How to play</h2><p>You need one phone, plus paper and a pen for everyone.</p>"],
  ["<span>殿が、3つからお題を選ぶ。</span>", "<span>The lord picks one of three questions.</span>"],
  ["家臣は60秒で、紙に答えを書く。", "The retainers have 60 seconds to write an answer."],
  ["殿のお気に入り1人に、小判1枚。", "The lord’s favorite gets one gold coin."],
  ['<p class="law">家臣同士の答えが<b>同じ意味なら、書いた家臣は全員失格</b>。</p>', '<p class="law">If two retainers’ answers <b>mean the same thing, they are all out</b>.</p>'],
  ["<p>名前を入れた順に殿を交代し、全員が1回ずつ務めたら終わりです。殿は答えを書きません。</p>", "<p>Players take turns as lord in the order the names were entered. When everyone has been lord once, the game ends. The lord doesn’t write an answer.</p>"],
  ['<p class="small">名前と途中の記録は、この端末だけに保存します。終了音は鳴りません。</p>', '<p class="small">Names and scores are saved only on this device. No sound plays when time is up.</p>'],
  // ゲーム中
  ["'<div class=\"round\"><span>第'+(state.round+1)+'席（全'+state.players.length+'席）</span>", "'<div class=\"round\"><span>Round '+(state.round+1)+' of '+state.players.length+'</span>"],
  ["<h1>どの<br>お題に<br>する？</h1>", "<h1>Pick a<br>question,<br>my lord.</h1>"],
  ["お題を選ぶのは殿です。", "Only the lord chooses."],
  ["紙とペンの準備はいい？<br>60秒で、殿以外の全員が同時に書きます。", "Paper and pens ready?<br>Everyone except the lord writes at once, for 60 seconds."],
  ["始まったら、殿は後ろを向いてください。家臣が書いているところは見ないこと。", "Once it starts, the lord turns around. No peeking while the retainers write."],
  ["button('start','60秒を始める')", "button('start','Start the 60 seconds')"],
  ['aria-label="残り秒数"', 'aria-label="Seconds left"'],
  ["+'<span>秒</span></div>'", "+'<span>sec</span></div>'"],
  ["殿が喜びそうな答えを、紙にひとつ。", "Write the one answer you think will please the lord."],
  ["全員書けたので終わる", "Everyone’s done. Stop now"],
  ["殿は後ろを向いたままで。終了音は鳴りません。", "The lord stays turned around. No sound plays when time is up."],
  ["(state.endedEarly?'全員、<br>書けた！':'そこまで！')", "(state.endedEarly?'All<br>done!':'Time!')"],
  ["書いた紙を、殿に渡してください。", "Hand your papers to the lord."],
  ["button('advance','紙がそろった','data-from=\"judge\"')", "button('advance','I have all the papers','data-from=\"judge\"')"],
  ["<h1>好きな順に、<br>並べよう。</h1>", "<h1>Rank them,<br>my lord.</h1>"],
  ["殿だけで決めます。順位はまだ内緒。", "The lord decides alone. Keep the order secret for now."],
  ["失格の答えを外してから、順位を決めてください。", "Set aside any answers that are out, then rank the rest."],
  ["button('advance','順位が決まった','data-from=\"ranking\"')", "button('advance','The ranking is set','data-from=\"ranking\"')"],
  ["全員失格。今回は小判なし", "Everyone is out. No coin this round"],
  ["<h1>下位から、<br>発表しよう。</h1>", "<h1>Announce,<br>last place<br>first.</h1>"],
  ["答えと、その順位にした理由をひとつずつ。", "Read each answer aloud and say why it got that place."],
  ['<div class="order">最下位から順に、2位まで</div>', '<div class="order">From last place up to second</div>'],
  ["<strong>1位は、まだ内緒。</strong>残った答えが1つだけなら、次へ進んでください。", "<strong>Keep first place a secret.</strong> If only one answer is left, just go on."],
  ["button('advance','1位の発表へ','data-from=\"reveal\"')", "button('advance','On to first place','data-from=\"reveal\"')"],
  ["<h1>第一位を、<br>ご発表！</h1>", "<h1>And first<br>place goes<br>to…</h1>"],
  ["一番気に入った答えと、選んだ理由を聞かせてください。", "Share your favorite answer, my lord, and why you chose it."],
  ["button('advance','1位を発表した','data-from=\"first\"')", "button('advance','First place announced','data-from=\"first\"')"],
  ["<h1>小判を<br>渡す相手は？</h1>", "<h1>Who gets<br>the gold<br>coin?</h1>"],
  ["いま発表した1位の人を選んでください。", "Choose the player who just took first place."],
  ["今回は該当者なし", "No winner this round"],
  ["'<h1>小判なし</h1><p class=\"say\">今回は、だれにも渡りませんでした。</p>", "'<h1>No coin</h1><p class=\"say\">Nobody gets the coin this time.</p>"],
  ["'<h1>あっぱれ！</h1>", "'<h1>Appare!<br>Well done!</h1>"],
  ["<p class=\"say\">小判1枚を獲得</p>", "<p class=\"say\">wins one gold coin</p>"],
  ["'最終結果を見る':'次の殿へ'", "'See the final results':'On to the next lord'"],
  ["'<p class=\"plain\">次の殿は、'+esc(state.players[state.round+1].name)+'さんです。</p>'", "'<p class=\"plain\">The next lord is '+esc(state.players[state.round+1].name)+'.</p>'"],
  ["(win.length===0?'勝者なし':win.length>1?'共同優勝！':'優勝！')", "(win.length===0?'No winner':win.length>1?'A tie!':'Champion!')"],
  ["<p class=\"say\">小判'+state.scores[win[0].id]+'枚。全員が殿を務めました。</p>", "<p class=\"say\">'+state.scores[win[0].id]+(state.scores[win[0].id]===1?' gold coin':' gold coins')+'. Everyone has served as lord.</p>"],
  ["'<p class=\"say\">全員、小判0枚でした。</p>'", "'<p class=\"say\">Nobody won a single coin.</p>'"],
  ["button('again','同じメンバーでもう一度')", "button('again','Play again with the same players')"],
  ["名前を入れ直す", "Enter new names"],
  ["'<p class=\"law\">この端末では保存できません。画面を閉じると記録が消えます。</p>'", "'<p class=\"law\">This device can’t save the game. Closing the page will lose the scores.</p>'"],
  ["confirm('今のゲームを終了して、名前の入力に戻りますか？')", "confirm('End this game and go back to entering names?')"],
  ["'60秒が終わりました。紙を殿へ渡してください。'", "'Time is up. Hand your papers to the lord.'"],
  ["timer.innerHTML=time+'<span>秒</span>'", "timer.innerHTML=time+'<span>sec</span>'"]
];

// お題を英語に。カテゴリー（歴史と講談かどうか）は日本語のまま残し、ゲームの決まりに使う。英語がないお題は出さない
function translateQuestions(html) {
  const start = html.indexOf("export const QUESTIONS = ") + "export const QUESTIONS = ".length;
  const end = html.indexOf("];", start) + 1;
  const questions = JSON.parse(html.slice(start, end))
    .filter((q) => QUESTIONS_EN[q.id])
    .map((q) => ({ id: q.id, category: q.category, text: QUESTIONS_EN[q.id] }));
  return html.slice(0, start) + JSON.stringify(questions) + html.slice(end);
}

export function buildTonoPaperEn() {
  let html = paperGameHtml;
  for (const [from, to] of TONO_EN_SWAPS) html = html.split(from).join(to);
  return translateQuestions(html);
}

export const TONO_PAPER_EN_PATH = "/en/games/tono-paper";
const PAGE = buildTonoPaperEn();
export function tonoPaperEnResponse() {
  return new Response(PAGE, { status: 200, headers: {
    "content-type": "text/html; charset=utf-8",
    "content-language": "en",
    "cache-control": "no-store, max-age=0, must-revalidate",
    "x-content-type-options": "nosniff"
  } });
}
