"""聞き取り結果をかなにそろえ、拍（モーラ）単位の誤り率を出す。"""
import re

import pyopenjtalk

ROMAJI = {}
for head, row in {"": "あいうえお", "k": "かきくけこ", "g": "がぎぐげご", "s": "さしすせそ", "z": "ざじずぜぞ", "t": "たちつてと", "d": "だぢづでど",
                  "n": "なにぬねの", "h": "はひふへほ", "b": "ばびぶべぼ", "p": "ぱぴぷぺぽ", "m": "まみむめも", "r": "らりるれろ"}.items():
    ROMAJI.update({head + v: c for v, c in zip("aiueo", row)})
ROMAJI.update({"shi": "し", "chi": "ち", "tsu": "つ", "fu": "ふ", "ji": "じ", "ya": "や", "yu": "ゆ", "yo": "よ", "wa": "わ", "n": "ん"})
for row, kana_i in (("ky", "き"), ("gy", "ぎ"), ("sh", "し"), ("ch", "ち"), ("j", "じ"), ("ny", "に"), ("hy", "ひ"), ("by", "び"), ("py", "ぴ"), ("my", "み"), ("ry", "り")):
    ROMAJI.update({row + "a": kana_i + "ゃ", row + "u": kana_i + "ゅ", row + "o": kana_i + "ょ"})


def romaji_kana(word):
    """全体がローマ字として読めればかなを、読めなければ空文字を返す"""
    w = word.lower().translate(str.maketrans("āīūēō", "aiueo"))
    out = ""
    while w:
        k = next((w[:n] for n in (3, 2, 1) if w[:n] in ROMAJI), None)
        if not k:
            return ""
        out, w = out + ROMAJI[k], w[len(k):]
    return out


def kana(text):
    """認識結果（漢字かな交じり）→ 発音のかな"""
    text = re.sub(r"[、。！？!?\s・「」『』,.]", "", text)
    # 英字のまま出たところは、ローマ字として読めるものだけ（Sushi → すし）かなにする。
    # 英単語として書かれたものは「日本語としては聞き取れなかった」とみなして除く
    text = re.sub(r"[A-Za-zÀ-ž']+", lambda m: romaji_kana(m.group()), text)
    if not text:
        return ""
    k = pyopenjtalk.g2p(text, kana=True)
    k = "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in k)
    return re.sub(r"[^ぁ-ゖー]", "", k)


VOW = {}
for row, v in (("あかがさざただなはばぱまやらわぁゃゎ", "あ"), ("いきぎしじちぢにひびぴみりぃ", "い"), ("うくぐすずつづぬふぶぷむゆるぅゅゔ", "う"),
               ("えけげせぜてでねへべぺめれぇ", "え"), ("おこごそぞとどのほぼぽもよろをぉょ", "お")):
    for c in row:
        VOW[c] = v


def moras(k):
    """japanese.js の canonicalKana と同じ考え方で、モーラの列にそろえる"""
    out = []
    for c in k:
        prev = out[-1] if out else ""
        if c in "ゃゅょぁぃぅぇぉゎ" and prev and prev != "ー":
            out[-1] += c
            continue
        pv = VOW.get(prev[-1]) if prev and prev != "ー" else None
        if pv and (c == pv or (c == "う" and pv == "お") or (c == "い" and pv == "え")):
            c = "ー"
        out.append({"を": "お", "ぢ": "じ", "づ": "ず"}.get(c, c))
    return out


def mer(target, heard):
    a, b = moras(target), moras(heard)
    if not b:
        return 1.0
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        nxt = [i]
        for j, y in enumerate(b, 1):
            nxt.append(min(row[j] + 1, nxt[j - 1] + 1, row[j - 1] + (x != y)))
        row = nxt
    return min(1.0, row[-1] / len(a))  # 1＝まったく聞き取れなかった
