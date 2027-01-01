// 言霊時雨（ことだましぐれ）の英語版  /en/games/kotodama
// 日本語版（arigato-game.js）の動きはそのままに、画面の言葉と降ってくる言葉を英語にする。
// 大事にしていること（オーナー）：名前を何度も呼ぶ。「有り難き幸せ」「感謝つかまつる」のような侍言葉の感謝と、前向きな言霊があふれる。
// 写真や解説は入れずシンプルに。人に贈れる。英語でも、侍・講談の口上の味を残し、ときどき日本語の筆文字（感謝、あっぱれ…）も混ぜる。
// 日本語版の文言を変えると置き換えが外れることがあるので、tests/apps/apps.test.mjs で確かめる。
import arigatoHtml from "./arigato-game.js";

const EN_SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif';
const J = /[\u3040-\u9fff]/;

// 真ん中：上の句（名前のあと）＋下の句
const KAMI = [
  "For today's hard work,", "For all you do unseen,", "That smile of yours,", "Your kindness,", "Your fighting spirit,", "Your daily practice,", "Your quiet thoughtfulness,", "That one kind word,",
  "Always, always,", "For being here,", "For being born,", "For the bond that brought us together,", "For the road you've walked to this day,", "On days of rest and days of toil,", "That caring heart,", "Every small step you've taken,",
  "Just for getting up today,", "Just for smiling at me,", "Rising each time you fall,", "For listening to me,", "Your good nature,", "Your honest heart,", "Today's fine work,", "Quiet pillar of strength,",
  "Through rain and through wind,", "Whatever comes,", "Those words you said that day,", "Even from far away,", "From the bottom of my heart,", "If nothing else,"
];
const SHIMO = [
  "I am deeply grateful!", "A thousand thanks!", "Most humbly, I thank you!", "An honor beyond measure!", "Splendid, most splendid!", "You have served us well!", "You have earned high praise!", "Masterfully done!", "The finest in all Japan!", "Worth a thousand gold coins! No, ten thousand!",
  "I bow in admiration!", "My heartfelt thanks!", "Far more than I deserve!", "This kindness I shall never forget!", "Thunderous applause!", "Bravo, bravo!", "Thank you!", "Truly, thank you!", "Thank you so much!", "Thank you, again and again!",
  "Top marks!", "Well done!", "How very stylish!", "Much obliged!", "I owe you one!", "Arigatō!", "We'll tell this tale for a hundred years!", "A treasure of the realm!"
];
// 「〜してくれて」「いつも」のような上の句には、お礼の下の句だけをつなぐ
const KAMI_THANKS = "^(For |Always|From the bottom|Even from|If nothing|Whatever|Through rain|Just for)";
const SHIMO_THANKS = "grateful|thank|Thank|honor|obliged|owe|kindness|Arigat|deserve";
// 真ん中：講談の口上など、ひとまとまりの言葉
const KOJO = [
  "Hear ye, near and far! Behold the most beloved in the land!", "Gather round, gather round! A wonderful soul stands before you!", "Clack, clack! Enter today's star!", "Yo! We've been waiting for you!", "Yo! Number one in Japan!",
  "Your name will be told for generations!", "This is the great scene of your life story!", "Heaven and earth overflow with thanks!", "Even the cherry blossoms burst into bloom!", "A character the castle lord would envy!",
  "Extra, extra! The whole town says you're wonderful!", "A hundred couriers are running with your thank-yous!", "So many ships of praise, the harbor can't hold them!", "The applause echoes all the way to Mount Fuji!", "Better than a thousand gold coins: you!",
  "First Mount Fuji, then a hawk, and then you! The luckiest dream of all!", "Thank you for all your hard work!", "Tonight, rest easy.", "Resting is honorable work, too!", "No need to hurry. Your own pace is just right.",
  "I'm so glad you're here!", "I adore you!", "You light up the room!", "Just saying your name brightens my heart!", "A full house, just for you!", "Even on the days you cried, you did so well!", "Whatever anyone says, you're amazing!", "Fortune comes to a laughing house, and so do you!",
  "Blossom and fruit alike, a person of true worth!", "Stylish, dashing, and warm of heart!"
];
// 真ん中：前向きな言霊（3回に1回は必ずここから）
const YOKI = [
  "It will all work out!", "You're so lucky!", "Truly, you are lucky!", "Luck is on your side!", "It's all right, it's all right!", "Whatever happens, you'll be fine!", "You can do it!", "The way will open!", "Dreams come true!", "Your wish has reached the heavens!",
  "Tomorrow will be even better!", "Something good will happen today!", "A good wind is blowing!", "The tide is turning your way!", "Everything is going well!", "The best part starts now!", "From here, it only gets better!", "Raise the victory cry! Ei, ei, ō!", "This battle is ours!", "You were born to rule the realm!",
  "Luck and skill are both on your side!", "The Seven Lucky Gods are with you!", "The sun is watching over you!", "After the rain comes a rainbow!", "Even a stumble is a step forward!", "Everyone you meet is kind!", "Everything you touch turns to gold!", "Laugh, and fortune will come!", "Things are going just as you hoped!", "Believe in yourself. You'll be fine!",
  "Forward! Victory is certain!", "Fair winds, full sails! Set out!", "You're still growing!", "The path you chose is the right one!", "Born under a lucky star!", "The best future is waiting for you!", "The legend begins here!", "No night lasts forever! Morning is here!", "The best is yet to come!", "Just as you are, you're already amazing!"
];
// まわり：名前を呼ぶ言葉（{d} は名前＋-dono、{s} は名前）
const CALL = [
  "{d}!", "{s}!", "Yo, {s}!", "Thank you, {s}", "{d}, I am deeply grateful", "{d}, a thousand thanks", "{d}, much obliged", "{d}, splendid!", "I adore you, {s}", "{s}, well done!", "Top marks, {s}",
  "{d}, masterfully done", "{d}, finest in Japan", "So glad you're here, {s}", "Arigatō, {s}", "Thanks for everything, {s}", "We've been waiting, {s}!", "Applause for {d}!", "{s}, the best!", "{s}, wonderful", "{d}, well served", "Thanks again, {s}", "{s}, how stylish", "{d}, I'll never forget your kindness", "{s}, worth a thousand gold!", "All thanks to {s}", "That's {s} for you!",
  "{s}, it will all work out!", "{s}, you're so lucky!", "{s}, luck is with you!", "{s}, it's all right!", "{s} can do it!", "{s}, dreams come true!", "{s}, let's go!", "{d}, born lucky!", "{d}, victory is yours!", "{s}'s time has come!", "{s}, the tide is with you!", "{d}, ruler of the realm!", "{s}'s future is bright", "{s}, good things are coming", "{s}, no need to worry", "{d}, rising high!"
];
// まわり：英語の言葉と、筆文字の日本語（講談・侍・江戸の言葉）
const WORDS = [
  "Much obliged", "A thousand thanks", "An honor", "Most grateful", "Forever in your debt", "Splendid", "Bravo", "Masterful", "Finest in Japan", "One of a kind", "Worth a hundred", "Peerless", "Unrivaled",
  "Thanks a bunch", "Cheers", "Top marks", "Full house", "Encore!", "A thousand gold!", "Ten thousand gold!", "Star of the show", "Thank you", "Thank you!", "Thank you so much", "Thanks, always", "Thanks again", "Gratitude", "Heartfelt thanks", "A storm of thanks", "Applause", "Clap clap clap", "Clack, clack!", "Cherry blossoms in bloom",
  "Amazing!", "Wonderful!", "The best!", "Love you", "Well done", "Resting is fine too", "You're enough", "Lovely smile", "So kind", "So reliable", "Glad you're here", "So glad we met", "Thank you for being born", "Take it easy",
  "Good fortune", "Wish granted", "Lucky day", "Treasure ship", "Seven Lucky Gods", "Fuji-sized", "It'll be fine", "You can do it", "Let's go!", "Dreams come true", "Great luck", "Big win", "Ei, ei, ō!", "Tailwind", "Smooth sailing", "On a roll", "Onward and upward", "A hundred victories", "Comeback!", "Bright future", "Better tomorrow", "Good things ahead", "Miracles happen", "Hope", "Only forward", "Every day is a good day", "Fall seven, rise eight", "Sunrise", "Rainbow",
  "Arigatō!", "Appare!", "Banzai!", "Ōkini!",
  "有り難き幸せ", "感謝つかまつる", "かたじけない", "あっぱれ", "天晴れ", "お見事", "日の本一", "ありがとう", "感謝", "おおきに", "千両！", "大吉", "開運", "福が来る", "花まる", "拍手喝采", "七転び八起き"
];

const lists = `const KAMI = ${JSON.stringify(KAMI)};
const SHIMO = ${JSON.stringify(SHIMO)};
const OREI = SHIMO.filter(t => /${SHIMO_THANKS}/.test(t));
const ku = () => { const k = pick(KAMI); return k + ' ' + pick(/${KAMI_THANKS}/.test(k) ? OREI : SHIMO); };
const KOJO = ${JSON.stringify(KOJO)};
const YOKI = ${JSON.stringify(YOKI)};
const CALL = ${JSON.stringify(CALL)};
const WORDS = ${JSON.stringify(WORDS)};
`;

const EN_STYLE = `<style id="kotodama-en">
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.w{font-family:${EN_SERIF};font-style:italic;font-weight:700;letter-spacing:.01em}
.w.jp{font-family:var(--brush);font-style:normal;font-weight:400;letter-spacing:0}
.card h1{white-space:normal}
.card h1 .ja{display:block;font:400 clamp(52px,15vw,68px)/1.15 var(--brush)}
.card h1 .en{display:block;margin-top:6px;font:700 clamp(20px,5.6vw,25px)/1.3 ${EN_SERIF};letter-spacing:.01em;color:var(--shu)}
.card rt{font-family:system-ui,sans-serif;font-size:12px;letter-spacing:.08em}
.sub,.tabs button,.go{font-family:${EN_SERIF};font-weight:700}
.to{font:700 clamp(28px,8vw,38px)/1.3 ${EN_SERIF};font-style:italic}
.mid h2{font:700 clamp(25px,6.6vw,44px)/1.3 ${EN_SERIF};font-style:italic}
.mid h2 .n{font-size:1.32em;line-height:1.2}.mid h2 .n.long{font-size:1.05em}
</style>`;

// [日本語版の文, 英語]。上から順に置き換える
export const KOTODAMA_EN_SWAPS = [
  ['<html lang="ja">', '<html lang="en">'],
  // 日本語版の canonical・hreflang は消す（英語版のものは description の置き換えで入れる）
  ['\n<link rel="canonical" href="https://kyokudominamifuji.com/games/arigato"><link rel="alternate" hreflang="ja" href="https://kyokudominamifuji.com/games/arigato"><link rel="alternate" hreflang="en" href="https://kyokudominamifuji.com/en/games/kotodama"><link rel="alternate" hreflang="x-default" href="https://kyokudominamifuji.com/games/arigato">', ''],
  ["<title>言霊時雨（ことだましぐれ）｜講談師 旭堂南不二</title>", "<title>Kotodama Shigure: A Shower of Kind Words | Kyokudo Minamifuji</title>"],
  ['<meta name="description" content="言霊時雨（ことだましぐれ）。名前を入れると、「有り難き幸せ！」「絶対、うまくいく！」と、あなたの名前を呼ぶ言葉が降りそそぎます。大切な人にも贈れる、無料のウェブアプリ。">', '<meta name="description" content="Kotodama Shigure, a shower of kind words. Enter a name, and samurai-style thanks and words of good fortune rain down, calling that name again and again. Send one to someone you love. Free, no install.">\n<link rel="canonical" href="https://kyokudominamifuji.com/en/games/kotodama"><link rel="alternate" hreflang="ja" href="https://kyokudominamifuji.com/games/arigato"><link rel="alternate" hreflang="en" href="https://kyokudominamifuji.com/en/games/kotodama"><link rel="alternate" hreflang="x-default" href="https://kyokudominamifuji.com/games/arigato">'],
  ['<meta property="og:title" content="言霊時雨（ことだましぐれ）">', '<meta property="og:title" content="Kotodama Shigure: A Shower of Kind Words">'],
  ['<meta property="og:description" content="あなたの名前に、ありがとうが降る。">', '<meta property="og:description" content="Let thank-yous rain down on your name."><meta property="og:locale" content="en_US">'],
  ['content="https://kyokudominamifuji.com/games/arigato"', 'content="https://kyokudominamifuji.com/en/games/kotodama"'],
  ["</style>\n</head>", "</style>\n" + EN_STYLE + "\n</head>"],
  ["JavaScriptを有効にしてください。", "Please turn on JavaScript."],
  ['<h1><ruby>言霊<rt>ことだま</rt></ruby><ruby>時雨<rt>しぐれ</rt></ruby></h1>', '<h1><span class="ja" lang="ja"><ruby>言霊<rt>kotodama</rt></ruby><ruby>時雨<rt>shigure</rt></ruby></span><span class="en">A Shower of Kind Words</span></h1>'],
  ['<p class="sub">あなたの名前に、ありがとうが降る。</p>', '<p class="sub">Let thank-yous rain down on your name.</p>'],
  ['aria-label="だれに"', 'aria-label="Who is it for?"'],
  ['aria-pressed="true">自分に</button>', 'aria-pressed="true">For me</button>'],
  ['aria-pressed="false">誰かに贈る</button>', 'aria-pressed="false">Send to someone</button>'],
  ['<span id="nameLabel">あなたの名前</span>', '<span id="nameLabel">Your name</span>'],
  ['placeholder="あだ名でもOK"', 'placeholder="A nickname is fine"'],
  ['<button type="submit" class="go" id="goButton">浴びる</button>', '<button type="submit" class="go" id="goButton">Shower me</button>'],
  ['<p class="by"><a href="/#apps">旭堂南不二</a></p>', '<p class="by"><a href="/en/apps">Kyokudo Minamifuji</a> · <a href="/games/arigato" lang="ja">日本語</a></p>'],
  ["<p>言霊時雨が届いています。</p>", "<p>A shower of kind words has arrived for you.</p>"],
  ['id="openButton">受け取る</button>', 'id="openButton">Open it</button>'],
  ['id="shareButton">誰かに贈る</button>', 'id="shareButton">Send one to someone</button>'],
  ['aria-pressed="false">止める</button><button type="button" id="audioButton">音：なし</button><button type="button" id="backButton">もどる</button>', 'aria-pressed="false">Pause</button><button type="button" id="audioButton">Sound: off</button><button type="button" id="backButton">Back</button>'],
  // 名前の呼び方：英語では、名前そのものと、講談らしい「-dono」
  ["const HON = /(?:さん|ちゃん|くん|君|様|殿|先生|師匠)$/;", "const HON = /(?:-san|-sama|-dono|-sensei|-chan|-kun)$|^(?:Lord|Lady|Sir|Dame|Dr\\.?|Mr\\.?|Mrs\\.?|Ms\\.?)\\s/i;"],
  ["const dono = n => HON.test(n) ? n : n + '殿';", "const dono = n => HON.test(n) ? n : n + '-dono';"],
  ["const san = n => HON.test(n) ? n : n + 'さん';", "const san = n => n;"],
  // 降る言葉：英語の短い言葉は横書きだけ。日本語は筆文字で
  ["k < 8 && [...t].length < 9 ? ' fuda tate'", "k < 8 && J.test(t) && [...t].length < 9 ? ' fuda tate'"],
  ["  layer.append(e);\n  const w = e.offsetWidth", "  if (J.test(t)) e.classList.add('jp');\n  layer.append(e);\n  const w = e.offsetWidth"],
  ["[...nm].length > 7 ? ' long' : ''); n.textContent = nm + (turn % 4 === 0 ? '！' : '、');", "[...nm].length > 12 ? ' long' : ''); n.textContent = nm + (turn % 4 === 0 ? '!' : ',');"],
  ["body.match(/[^、。！]+[、。！]*\\s*/g) || [body]).reduce((l, t) => { const p = l[l.length - 1]; if (p && [...p, ...t].length < 11)", "body.match(/[^,.!?:]+[,.!?:]*\\s*/g) || [body]).reduce((l, t) => { const p = l[l.length - 1]; if (p && [...p, ...t].length < 22)"],
  ["$('live').textContent = nm + '、' + body;", "$('live').textContent = nm + ', ' + body;"],
  ["clap(); speak(nm + '、' + body);", "clap(); speak(nm + ', ' + body);"],
  ["u.lang = 'ja-JP';", "u.lang = 'en-US';"],
  ["x.lang.toLowerCase().startsWith('ja')", "x.lang.toLowerCase().startsWith('en')"],
  ["toast('このブラウザでは音を出せません。')", "toast('This browser can’t play sound.')"],
  ["['音：なし', '音：張り扇', '音：読み上げ'][audio]", "['Sound: off', 'Sound: fan claps', 'Sound: read aloud'][audio]"],
  ["$('pauseButton').textContent = p ? '続ける' : '止める';", "$('pauseButton').textContent = p ? 'Resume' : 'Pause';"],
  ["$('nameLabel').textContent = g ? '相手の名前' : 'あなたの名前'; $('goButton').textContent = g ? '贈る' : '浴びる';", "$('nameLabel').textContent = g ? 'Their name' : 'Your name'; $('goButton').textContent = g ? 'Send' : 'Shower me';"],
  ["text = san(n) + 'へ、ありがとうの言霊時雨（ことだましぐれ）を贈ります！';", "text = 'A shower of kind words for ' + n + '! (Kotodama Shigure)';"],
  ["navigator.share({ title: '言霊時雨', text, url })", "navigator.share({ title: 'Kotodama Shigure', text, url })"],
  ["toast('リンクをコピーしました。LINEなどに貼り付けて送ってください。')", "toast('Link copied. Paste it into a message to send it.')"],
  ["prompt('このリンクをコピーして送ってください', url)", "prompt('Copy this link and send it', url)"],
  ["$('arrivalTo').textContent = san(n) + 'へ';", "$('arrivalTo').textContent = 'For ' + n;"],
  ["toast(mode === 'gift' ? '相手の名前を入れてください。' : '名前を入れてください。')", "toast(mode === 'gift' ? 'Please enter their name.' : 'Please enter a name.')"]
];

// 言葉の一覧（KAMI〜WORDS）は丸ごと英語に入れ替える
function swapLists(html) {
  const a = html.indexOf("const KAMI = ["), b = html.indexOf("/* ---------- 状態 ---------- */");
  if (a < 0 || b < 0) throw new Error("言霊時雨：言葉の一覧の場所が見つかりません");
  return html.slice(0, a) + "const J = /[\\u3040-\\u9fff]/;\n" + lists + "\n" + html.slice(b);
}

export function buildKotodamaEn() {
  let html = arigatoHtml;
  for (const [from, to] of KOTODAMA_EN_SWAPS) html = html.split(from).join(to);
  return swapLists(html);
}

export const KOTODAMA_EN_PATH = "/en/games/kotodama";
const PAGE = buildKotodamaEn();
export function kotodamaEnResponse() {
  return new Response(PAGE, { status: 200, headers: {
    "content-type": "text/html; charset=utf-8",
    "content-language": "en",
    "cache-control": "no-store, max-age=0, must-revalidate",
    "x-content-type-options": "nosniff"
  } });
}
