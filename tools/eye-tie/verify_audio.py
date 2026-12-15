#!/usr/bin/env python3
"""空耳候補の実音声テスト（研究用バッチ・無料・すべて手元のPCで動く）。

英語の合成音声に空耳ガイドを読ませ、日本語専用の音声認識で聞き取り、
かな（モーラ）単位の誤り率で「日本語として聞き取れたか」を測る。

- 生成（発音辞書）と採点（音声認識）は別のしくみ
- 対照として、同じ声にローマ字を読ませた場合と、日本語の合成音声の場合も測る
- 候補を選ぶときに使った声では結果が甘く出るので、選定に使っていない別の話者（holdout）で測り直す
- 途中で止めても、--cache のファイルから続きを再開できる

準備と使い方は docs/eye-tie.md を参照。
"""
import argparse, json, pathlib, re, subprocess, sys, time
import numpy as np
import pyopenjtalk
import sherpa_onnx

ROOT = pathlib.Path(__file__).resolve().parents[2]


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


def to16k(x, sr):
    x = np.asarray(x, dtype=np.float32)
    n = int(len(x) * 16000 / sr)
    if sr > 16000:  # 折り返し雑音を防ぐ簡単なローパス
        spec = np.fft.rfft(x)
        spec[int(len(spec) * 16000 / sr):] = 0
        x = np.fft.irfft(spec, len(x)).astype(np.float32)
    y = np.interp(np.arange(n) * sr / 16000, np.arange(len(x)), x).astype(np.float32)
    pad = np.zeros(4800, dtype=np.float32)
    return np.concatenate([pad, y, pad])


def one(d, pattern):
    f = sorted(pathlib.Path(d).rglob(pattern))
    if not f:
        sys.exit(f"{d} に {pattern} がありません")
    return str(f[0])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tts", required=True, help="vits-piper-en_US-libritts_r-medium のフォルダ")
    ap.add_argument("--asr", required=True, help="sherpa-onnx-zipformer-ja-reazonspeech-2024-08-01 のフォルダ")
    ap.add_argument("--whisper", help="確認用の別の認識モデル（sherpa-onnx-whisper-small）")
    ap.add_argument("--speakers", default="0,100,300,600")
    ap.add_argument("--holdout", default="50,200,450,800", help="選定に使わない、確認専用の話者")
    ap.add_argument("--count", type=int, default=40)
    ap.add_argument("--level", type=int, default=2)
    ap.add_argument("--cache", default="eye-tie-cache.jsonl")
    ap.add_argument("--out", default=str(ROOT / "tools/eye-tie/results/audio-check.json"))
    a = ap.parse_args()

    tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
        vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=one(a.tts, "*.onnx"), tokens=one(a.tts, "tokens.txt"),
            data_dir=str(next(pathlib.Path(a.tts).rglob("espeak-ng-data"))), noise_scale=0.0, noise_scale_w=0.0), num_threads=2)))
    asr = {"reazonspeech": sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=one(a.asr, "encoder*.int8.onnx"), decoder=one(a.asr, "decoder-epoch-99-avg-1.onnx"),
        joiner=one(a.asr, "joiner*.int8.onnx"), tokens=one(a.asr, "tokens.txt"), num_threads=2)}
    if a.whisper:
        asr["whisper-small"] = sherpa_onnx.OfflineRecognizer.from_whisper(
            encoder=one(a.whisper, "*encoder.int8.onnx"), decoder=one(a.whisper, "*decoder.int8.onnx"),
            tokens=one(a.whisper, "*tokens.txt"), language="ja", task="transcribe", num_threads=2)

    cache_file = pathlib.Path(a.cache)
    cache = {}
    if cache_file.exists():
        for line in cache_file.read_text().splitlines():
            r = json.loads(line)
            cache[tuple(r["key"])] = r["text"]
    log = cache_file.open("a")

    def wave(voice, text):
        if voice == "ja":
            x, sr = pyopenjtalk.tts(text)
            return to16k(np.asarray(x) / 32768, sr)
        g = tts.generate(text + ".", sid=int(voice), speed=1.0)
        return to16k(g.samples, g.sample_rate)

    def hear(model, voice, text):
        key = (model, str(voice), text)
        if key not in cache:
            s = asr[model].create_stream()
            s.accept_waveform(16000, wave(voice, text))
            asr[model].decode_stream(s)
            cache[key] = s.result.text.strip()
            log.write(json.dumps({"key": key, "text": cache[key]}, ensure_ascii=False) + "\n")
            log.flush()
        return cache[key]

    def test(model, text, target, voices):
        r = []
        for v in voices:
            t = hear(model, v, text)
            k = kana(t)
            r.append({"voice": str(v), "heard": k, "text": t, "mer": round(mer(target, k), 4)})
        return {"mer": round(float(np.mean([x["mer"] for x in r])), 4), "exact": sum(x["mer"] == 0 for x in r), "voices": len(r), "detail": r}

    speakers, holdout = a.speakers.split(","), a.holdout.split(",")
    plain = lambda g: re.sub(r"[(].*?[)]|[{}]", "", g)
    plan = json.loads(subprocess.check_output(["node", str(ROOT / "tools/eye-tie/candidates.mjs"), str(a.count), str(a.level)]))
    result = []
    t0 = time.time()
    for p in plan["phrases"]:
        rows = []
        for rank, c in enumerate(p["candidates"], 1):
            rows.append({"guide": c["guide"], "similarity": c["similarity"], "dictionaryRank": rank, "tested": len(p["candidates"]),
                         **test("reazonspeech", c["spoken"], p["reading"], speakers)})
        # 仕様書の配点（音素の近さ30：日本語としての認識25）で合わせて選ぶ。
        # ただし3拍までの短い語は、認識モデルが知っている言葉へ直してしまい（key knee でも「きみ」）、
        # 日本語の合成音声でも誤るため、認識の結果は記録だけして、選ぶときには使わない
        short = len(moras(p["reading"])) <= 3
        rows.sort(key=lambda r: -(30 * r["similarity"] + (0 if short else 25 * (1 - r["mer"]))))
        top = rows[:5]
        first = next(r for r in rows if r["dictionaryRank"] == 1)
        checks = {"holdout": "reazonspeech", **({"second": "whisper-small"} if a.whisper else {})}
        for r in top + ([first] if first not in top else []):
            for name, model in checks.items():
                r[name] = test(model, plain(r["guide"]), p["reading"], holdout)
        control = {"romaji": {"text": p["romaji"]}, "japaneseVoice": {}}
        for name, model in checks.items():
            control["romaji"][name] = test(model, p["romaji"], p["reading"], holdout)
            control["japaneseVoice"][name] = test(model, p["japanese"], p["reading"], ["ja"])
        result.append({"id": p["id"], "japanese": p["japanese"], "reading": p["reading"], "control": control, "top": top, "dictionaryFirst": first})
        b = rows[0]
        print(f'{p["japanese"]:12} {time.time()-t0:5.0f}s  ローマ字 {control["romaji"]["holdout"]["mer"]:.2f}  辞書1位 {first["holdout"]["mer"]:.2f}  選定 {b["holdout"]["mer"]:.2f} {b["guide"]} → {"/".join(d["heard"] for d in b["holdout"]["detail"])}', flush=True)

    mean = lambda f: round(float(np.mean([f(r) for r in result])), 4)
    summary = {n: {"japaneseVoice": mean(lambda r: r["control"]["japaneseVoice"][n]["mer"]), "romaji": mean(lambda r: r["control"]["romaji"][n]["mer"]),
                   "dictionaryFirst": mean(lambda r: r["dictionaryFirst"][n]["mer"]), "selected": mean(lambda r: r["top"][0][n]["mer"])} for n in checks}
    out = {"date": time.strftime("%Y-%m-%d"), "lexicon": plan["lexicon"], "accent": plan["accent"], "level": plan["level"],
           "candidatesPerPhrase": a.count,
           "voices": {"model": "vits-piper-en_US-libritts_r-medium", "selection": speakers, "holdout": holdout},
           "recognizers": ["sherpa-onnx-zipformer-ja-reazonspeech-2024-08-01"] + (["sherpa-onnx-whisper-small (int8)"] if a.whisper else []),
           "selectionRule": "30 * phoneme similarity + 25 * (1 - mora error rate); phoneme similarity only for phrases of 3 morae or fewer",
           "metric": "mora error rate (0 = heard exactly as intended, capped at 1)", "summary": summary, "phrases": result}
    pathlib.Path(a.out).write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(json.dumps(summary, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
