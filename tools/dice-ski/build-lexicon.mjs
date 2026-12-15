// Dice Ski（だいすき）の英単語辞書（assets/dice-ski/lexicon.json）を作り直すためのスクリプト。
// 使い方（リポジトリの外に作業フォルダを作って実行する）:
//   npm i cmu-pronouncing-dictionary@3.0.0 wordlist-english@1.2.1 naughty-words@1.2.0
//   NODE_MODULES=/path/to/node_modules node tools/dice-ski/build-lexicon.mjs
// 出典とライセンスは assets/dice-ski/LICENSES.txt を参照。
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const modules = process.env.NODE_MODULES || path.join(process.cwd(), "node_modules");
const require = createRequire(path.join(modules, "x.js"));
const cmu = (await import(pathToFileURL(path.join(modules, "cmu-pronouncing-dictionary/index.js")).href)).dictionary;
const lists = require("wordlist-english");
const naughty = new Set(require("naughty-words").en.map((w) => w.toLowerCase()));

// 不快・不謹慎に受け取られやすい語。学習者（未成年を含む）に見せないため、辞書に入れない。
const AVOID = new Set(`die dies died dying dead death kill kills killed killer killing murder suicide rape raped rapist nazi nazis
slave slaves corpse corpses gas-chamber hitler terrorist terrorists bomb bombs hell damn damned crap piss pissed puke vomit
drug drugs cocaine heroin whore whores slut sluts nude nudes naked sexy sex sexes sexual sexually anal anus penis vagina breast
breasts boob boobs tit tits ass asses arse butt butts butthole bum bums fag fags gay gays homo homos jap japs negro negroes nigger gook
chink chinks spic coon coons retard retarded cripple crippled idiot idiots moron morons stupid fat ugly loser losers bitch bastard
bloody bugger wanker poo poop pee urine feces semen sperm condom condoms orgasm erotic porn incest molest molested lynch noose hang hanged
cock cocks dick dicks pussy cum screw screwed hooker hookers pimp pimps dyke dykes queer queers midget savage savages fascist fascists fascism titter titters tittered tittering`.split(/\s+/));

// 固有名詞・間投詞（Level 2）。だれでも読める短い名前だけを手で選んだもの。
const NAMES = `Kim Ken Joe Sue Amy Naomi Mia Leo Ray Roy Guy Lee Kay May Moe Bo Sean Shane Shay Anna Nina Lisa Maria Mary Tony Tina Tom Tim
Dan Dean Dee Nick Nicky Mick Mickey Rick Ricky Eric Erica Monica Jessica Sarah Sara Sally Holly Molly Polly Harry Larry Gary Barry Jerry
Terry Kerry Jenny Penny Kenny Danny Johnny Bonnie Connie Ronnie Donna Dana Hannah Ella Emma Ava Eva Ida Ada Otto Oscar Hugo Homer Cairo
Ohio Iowa Tokyo Kyoto Osaka Japan China Korea Asia Africa Rome Rio Nemo Romeo Juliet Cleo Theo Neil Neal Gail Dale Kate Katie Jack Jake Mike Luke
Duke Gene Jean Joan June Joy Jay Jo Josh Jane Jason Casey Tracy Lucy Nancy Stacy Sophie Chloe Zoe Toby Cody Judy Wendy Cindy Andy Sandy Randy
Oh Ah Hey Wow Yay Ooh Aha Yeah Yo Whoa Hmm`.split(/\s+/);

const V = "AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW".split(" ");
const C = "B CH D DH F G HH JH K L M N NG P R S SH T TH V W Y Z ZH".split(" ");
// 1音素を1文字で表す。母音は強勢あり／なしで別の文字にする。
const CODES = {};
let k = 0;
const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
for (const v of V) { CODES[v + "1"] = chars[k++]; CODES[v + "0"] = chars[k++]; }
for (const c of C) CODES[c] = chars[k++];
const encode = (pron) => pron.trim().split(/\s+/).map((p) => CODES[p.replace("2", "1")] ?? "").join("");
const hasVowel = (pron) => /\d/.test(pron);

const variants = new Map();
for (const [key, pron] of Object.entries(cmu)) {
  const word = key.replace(/\(\d+\)$/, "");
  if (!variants.has(word)) variants.set(word, []);
  variants.get(word).push(pron);
}
const stressed = (p) => (p.match(/[A-Z]+[12]/g) || []).join(" ").replace(/\d/g, "");
// 読み方が割れる語（read, lead, live など）。初見の読者がどちらで読むか分からないので印をつける。
const ambiguous = (word) => new Set(variants.get(word).map(stressed)).size > 1;

const seen = new Set();
const tiers = {};
const add = (tier, display, word) => {
  if (seen.has(word) || !variants.has(word)) return;
  const pron = variants.get(word)[0];
  if (!hasVowel(pron)) return;
  seen.add(word);
  (tiers[tier] ||= []).push(display + (ambiguous(word) ? "?" : "") + " " + encode(pron));
};
const ok = (w) => /^[a-z]+$/.test(w) && (w.length > 1 || w === "i") && !naughty.has(w) && !AVOID.has(w);
for (const tier of [10, 20, 35]) {
  for (const raw of [...lists["english/" + tier], ...lists["english/american/" + tier]]) {
    const w = raw.toLowerCase();
    if (ok(w)) add(String(tier), w === "i" ? "I" : w, w);
  }
}
for (const n of NAMES) {
  const w = n.toLowerCase();
  // すでに一般語として入っているもの（ray, may など）は一般語のまま使う
  if (!seen.has(w)) add("name", n, w);
}
// 単語をまたいで不快な語に聞こえる並び（音素で判定）
const taboo = ["F AH1 K", "SH IH1 T", "K AH1 N T", "B IH1 CH", "P EH1 N IH0 S", "D IH1 K HH EH1 D", "AE1 S HH OW1 L", "N IH1 G ER0"].map(encode);

const out = { version: "2026-12-15", codes: CODES, taboo, tiers: Object.fromEntries(Object.entries(tiers).map(([t, l]) => [t, l.sort().join("\n")])) };
const file = path.join(here, "../../assets/dice-ski/lexicon.json");
fs.writeFileSync(file, JSON.stringify(out) + "\n");
console.log(Object.fromEntries(Object.entries(tiers).map(([t, l]) => [t, l.length])), (fs.statSync(file).size / 1024).toFixed(0) + "KB");
