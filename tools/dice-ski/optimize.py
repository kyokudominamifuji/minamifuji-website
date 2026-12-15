#!/usr/bin/env python3
"""Dice Ski（だいすき） 反復探索（研究用バッチ・無料・すべて手元のPCで動く）。

英単語の並びを変えながら、英語の声に普通に読ませ、日本語のお手本にいちばん近くなる並びを探す。
声には抑揚や速さの指定を与えない。自然に読むだけで日本語に近づく候補だけが高い点になる。

1回の反復： 英語の声で読む → 測る → 上位を残す → 単語や区切りを少し変えた候補を作る → 次へ

評価（100点）： 音素30（辞書からの推定）、高低アクセント20、モーラと発話リズム15、抑揚10、
               日本語としての聞き取りやすさ15（日本語の音声認識）、英単語の読みやすさ10（推定）

- 選ぶときに使う話者と、最後に確かめる話者（holdout）を分ける
- 話者によって結果がばらつく候補は下げる（平均 − ばらつきの半分 で選ぶ）
- 途中で止めても、--cache のファイルから続きを再開できる
- --mode kodan ： 講談師の録音（--reference のフォルダに <フレーズID>.wav）をお手本にする

準備と使い方は docs/dice-ski.md を参照。
"""
import argparse, json, pathlib, random, subprocess, sys, time
import numpy as np
import pyopenjtalk
import sherpa_onnx
from japanese_ear import kana, mer, moras
import prosody

ROOT = pathlib.Path(__file__).resolve().parents[2]
WEIGHTS = {"phoneme": 30, "accent": 20, "rhythm": 15, "intonation": 10, "recognition": 15, "readability": 10}
AUDIO = ["accent", "rhythm", "intonation", "recognition"]


def to16k(x, sr):
    x = np.asarray(x, dtype=np.float64)
    n = int(len(x) * 16000 / sr)
    if sr > 16000:  # 折り返し雑音を防ぐ簡単なローパス
        spec = np.fft.rfft(x)
        spec[int(len(spec) * 16000 / sr):] = 0
        x = np.fft.irfft(spec, len(x))
    return np.interp(np.arange(n) * sr / 16000, np.arange(len(x)), x)


def read_wav(path):
    import soundfile
    x, sr = soundfile.read(path)
    return to16k(x.mean(1) if x.ndim > 1 else x, sr)


def one(d, pattern):
    f = sorted(pathlib.Path(d).rglob(pattern))
    if not f:
        sys.exit(f"{d} に {pattern} がありません")
    return str(f[0])


class Ear:
    def __init__(self, a):
        n = a.threads
        self.tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
            vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=one(a.tts, "*.onnx"), tokens=one(a.tts, "tokens.txt"),
                data_dir=str(next(pathlib.Path(a.tts).rglob("espeak-ng-data"))), noise_scale=0.0, noise_scale_w=0.0), num_threads=n)))
        self.asr = {"reazonspeech": sherpa_onnx.OfflineRecognizer.from_transducer(
            encoder=one(a.asr, "encoder*.int8.onnx"), decoder=one(a.asr, "decoder-epoch-99-avg-1.onnx"),
            joiner=one(a.asr, "joiner*.int8.onnx"), tokens=one(a.asr, "tokens.txt"), num_threads=n)}
        if a.whisper:
            self.asr["whisper-small"] = sherpa_onnx.OfflineRecognizer.from_whisper(
                encoder=one(a.whisper, "*encoder.int8.onnx"), decoder=one(a.whisper, "*decoder.int8.onnx"),
                tokens=one(a.whisper, "*tokens.txt"), language="ja", task="transcribe", num_threads=n)
        self.file = pathlib.Path(a.cache)
        self.cache = {}
        if self.file.exists():
            for line in self.file.read_text().splitlines():
                r = json.loads(line)
                self.cache[tuple(r["key"])] = r["value"]
        self.log = self.file.open("a")
        self.mode, self.waves, self.refs = a.mode, {}, {}
        self.spoken = 0

    def keep(self, key, make):
        key = tuple(map(str, key))
        if key not in self.cache:
            self.cache[key] = make()
            self.log.write(json.dumps({"key": key, "value": self.cache[key]}, ensure_ascii=False) + "\n")
            self.log.flush()
        return self.cache[key]

    def wave(self, voice, text):
        k = (str(voice), text)
        if k not in self.waves:
            if len(self.waves) > 40:
                self.waves.clear()
            if voice == "ja":
                x, sr = pyopenjtalk.tts(text)
                self.waves[k] = to16k(np.asarray(x) / 32768, sr)
            else:
                g = self.tts.generate(text + ".", sid=int(voice), speed=1.0)
                self.waves[k] = to16k(g.samples, g.sample_rate)
                self.spoken += 1
        return self.waves[k]

    def hear(self, model, voice, text):
        def run():
            s = self.asr[model].create_stream()
            s.accept_waveform(16000, np.pad(self.wave(voice, text), 4800).astype(np.float32))
            self.asr[model].decode_stream(s)
            return s.result.text.strip()
        return self.keep(("hear", model, voice, text), run)

    def test(self, p, text, voices, model="reazonspeech"):
        """1つの並びを、複数の話者で測る"""
        rows = []
        for v in voices:
            t = self.hear(model, v, text)
            k = kana(t)
            r = {"voice": str(v), "text": t, "heard": k, "mer": mer(p["reading"], k)}
            r["recognition"] = 1 - r["mer"]
            c = self.keep(("prosody", self.mode, p["id"], v, text), lambda: rounded(prosody.compare(self.refs[p["id"]], prosody.features(self.wave(v, text)))))
            # 声の高さが取れなかったときは、0点ではなく「測れなかった」として平均から外す
            r.update(c or {"accent": None, "rhythm": None, "intonation": None, "signed": None, "raw": None})
            rows.append(r)
        return rows


def rounded(r):
    return r and {k: rounded(v) if isinstance(v, dict) else v if isinstance(v, list) or v is None else round(float(v), 4) for k, v in r.items()}


def mean(rows, k):
    v = [r[k] for r in rows if r[k] is not None]
    return float(np.mean(v)) if v else None


def total(items, skip=()):
    """測れた項目だけの得点率（0〜100）。skip の項目は使わない"""
    use = [k for k in WEIGHTS if items.get(k) is not None and k not in skip]
    return 100 * sum(items[k] * WEIGHTS[k] for k in use) / sum(WEIGHTS[k] for k in use)


def summarise(c, rows):
    items = {"phoneme": c["phoneme"], "readability": c["readability"], **{k: mean(rows, k) for k in AUDIO}}
    return {"items": {k: None if v is None else round(v, 4) for k, v in items.items()}, "total": round(total(items), 2),
            "exact": sum(r["mer"] == 0 for r in rows), "voices": len(rows), "detail": rows}


def optimise(ear, p, a):
    rng = random.Random(p["id"])
    # 音が別の言葉に化ける候補は、韻律がどれだけ良くても使わない（愛 → why など）
    floor = max(c["phoneme"] for c in p["candidates"]) - a.floor
    voices, pool = a.speakers.split(","), [c for c in p["candidates"] if c["phoneme"] >= floor]
    # 3拍までの短い語は、認識モデルが知っている言葉へ直してしまい、日本語の合成音声でも誤る。記録はするが、選ぶときには使わない
    skip = ("recognition",) if p["moras"] <= 3 else ()
    done, history, best, stale = {}, [], -1, 0

    def run(cands):
        for c in cands:
            rows = ear.test(p, c["spoken"], voices)
            # 探索では、逆向きのアクセントをマイナスのまま使う（0で切ると、どちらへ直せばよいか分からなくなる）
            each = [total({**c, **{k: r[k] for k in AUDIO}, **(r["signed"] or {})}, skip) for r in rows]
            done[c["guide"]] = {"c": c, "rows": rows, "fit": float(np.mean(each) - 0.5 * np.std(each))}

    run(sorted(pool, key=lambda c: -(30 * c["phoneme"] + 10 * c["readability"]))[:a.first])
    reason = "max-rounds"
    for g in range(a.rounds + 1):
        elite = sorted(done.values(), key=lambda d: -d["fit"])[:6]
        history.append({"round": g, "tested": len(done), "best": round(elite[0]["fit"], 2), "guide": elite[0]["c"]["guide"]})
        stale = 0 if elite[0]["fit"] > best + 0.05 else stale + 1
        best = max(best, elite[0]["fit"])
        rest = [c for c in pool if c["guide"] not in done]
        if best >= a.target: reason = "target"
        elif stale > a.patience: reason = "no-improvement"
        elif not rest: reason = "no-more-candidates"
        else: reason = "max-rounds"
        if reason != "max-rounds" or g == a.rounds:
            break
        # 変異：上位の並びから、単語の置きかえや区切り方の変更が少ないものを優先し、2割ほどは離れた並びも試す
        sets = [set(d["c"]["words"]) for d in elite]
        near = sorted(rest, key=lambda c: (min(len(s ^ set(c["words"])) + 2 * i / 6 for i, s in enumerate(sets)), -c["phoneme"]))[:a.batch - 2]
        far = [c for c in rest if c not in near]
        run(near + rng.sample(far, min(2, len(far))))
    ranked = sorted(done.values(), key=lambda d: -d["fit"])
    return ranked, history, reason


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tts", required=True, help="vits-piper-en_US-libritts_r-medium のフォルダ")
    ap.add_argument("--asr", required=True, help="sherpa-onnx-zipformer-ja-reazonspeech-2024-08-01 のフォルダ")
    ap.add_argument("--whisper", help="確認用の別の認識モデル（sherpa-onnx-whisper-small）")
    ap.add_argument("--mode", choices=["standard", "kodan"], default="standard")
    ap.add_argument("--reference", help="kodan のお手本（<フレーズID>.wav）のフォルダ")
    ap.add_argument("--speakers", default="0,100,300,600", help="候補を選ぶときの話者")
    ap.add_argument("--holdout", default="50,200,450,800", help="選定に使わない、確認専用の話者")
    ap.add_argument("--pool", type=int, default=600, help="候補の山の大きさ")
    ap.add_argument("--floor", type=float, default=0.06, help="音素の近さが、最良の候補からこれ以上離れたものは使わない")
    ap.add_argument("--first", type=int, default=24, help="最初に測る候補の数")
    ap.add_argument("--rounds", type=int, default=10, help="反復回数の上限")
    ap.add_argument("--batch", type=int, default=8, help="1回の反復で新しく測る候補の数")
    ap.add_argument("--patience", type=int, default=10, help="これだけ改善がなければ終わる")
    ap.add_argument("--target", type=float, default=95, help="この点に届いたら終わる")
    ap.add_argument("--level", type=int, default=2)
    ap.add_argument("--pick", choices=["total", "heard"], default="total", help="heard：合計点の上位から、2つの音声認識にいちばん正しく聞き取られたものを選ぶ（実用フレーズ向け）")
    ap.add_argument("--finalists", type=int, default=14, help="--pick heard で比べる上位の数")
    ap.add_argument("--only", help="フレーズIDをカンマ区切りで指定")
    ap.add_argument("--threads", type=int, default=2)
    ap.add_argument("--cache", default="dice-ski-cache.jsonl")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    if a.mode == "kodan" and not a.reference:
        sys.exit("講談モードには、講談師の録音が必要です（--reference）")
    if a.pick == "heard" and not a.whisper:
        sys.exit("--pick heard には --whisper が必要です")
    ear = Ear(a)
    plan = json.loads(subprocess.check_output(["node", str(ROOT / "tools/dice-ski/candidates.mjs"), str(a.pool), str(a.level)]))
    result, t0, hold = [], time.time(), a.holdout.split(",")
    for p in plan["phrases"]:
        if a.only and p["id"] not in a.only.split(","):
            continue
        x, sr, times, pattern = prosody.japanese(p["japanese"])
        if len(pattern) != p["moras"]:
            print(p["japanese"], "読みと高低の拍の数が合わないので飛ばします", len(pattern), p["moras"])
            continue
        ref = prosody.standard_reference(prosody.features(to16k(x, sr)), times, p.get("accent") or pattern)
        if a.mode == "kodan":
            f = pathlib.Path(a.reference) / (p["id"] + ".wav")
            if not f.exists():
                print(p["japanese"], "録音がないので飛ばします")
                continue
            ref = prosody.performer_reference(prosody.features(read_wav(f)), ref)
        ear.refs[p["id"]] = ref
        ranked, history, reason = optimise(ear, p, a)

        def final(d, second):
            c = d["c"]
            r = {"guide": c["guide"], "fit": round(d["fit"], 2), "selection": {k: v for k, v in summarise(c, d["rows"]).items() if k != "detail"}, "holdout": summarise(c, ear.test(p, c["spoken"], hold))}
            if second and a.whisper:
                r["second"] = [{"voice": str(v), "text": ear.hear("whisper-small", v, c["spoken"])} for v in hold]
                for x in r["second"]:
                    x["heard"] = kana(x["text"])
                    x["mer"] = round(mer(p["reading"], x["heard"]), 4)
            return r
        if a.pick == "heard":
            # 旅先でまず大切なのは通じること。選定用の話者だけを使い、2つの認識の平均で並べ直す（同点なら合計点の順）
            def heard(d):
                v = a.speakers.split(",")
                second = [1 - mer(p["reading"], kana(ear.hear("whisper-small", x, d["c"]["spoken"]))) for x in v]
                return (mean(d["rows"], "recognition") + float(np.mean(second))) / 2
            ranked = sorted(ranked[:a.finalists], key=lambda d: (-round(heard(d), 3), -d["fit"]))
        top = [final(d, a.pick == "heard" or i == 0) for i, d in enumerate(ranked[:5])]
        first = p["candidates"][0]["guide"]
        fd = next((d for d in ranked if d["c"]["guide"] == first), None)
        romaji = final({"c": {"guide": p["romaji"], "spoken": p["romaji"], "phoneme": None, "readability": None}, "rows": ear.test(p, p["romaji"], a.speakers.split(",")), "fit": 0}, True)
        result.append({"id": p["id"], "japanese": p["japanese"], "reading": p["reading"], "moras": p["moras"], "accentPattern": p.get("accent") or pattern, "accentSource": "supervisor" if p.get("accent") else "Open JTalk (automatic)",
                       "rounds": len(history) - 1, "tested": history[-1]["tested"], "stopped": reason, "history": history, "top": top, "dictionaryFirst": fd and final(fd, True), "romaji": romaji})
        pathlib.Path(a.out).write_text(json.dumps({"date": time.strftime("%Y-%m-%d"), "mode": a.mode, "lexicon": plan["lexicon"], "accent": plan["accent"], "weights": WEIGHTS,
            "settings": {k: getattr(a, k) for k in ("pick", "finalists", "pool", "floor", "first", "rounds", "batch", "patience", "target", "level")},
            "voices": {"model": "vits-piper-en_US-libritts_r-medium", "selection": a.speakers.split(","), "holdout": hold},
            "reference": "performer recording" if a.mode == "kodan" else "accent dictionary (Open JTalk) with timing from its synthetic voice",
            "recognizers": ["sherpa-onnx-zipformer-ja-reazonspeech-2024-08-01"] + (["sherpa-onnx-whisper-small (int8)"] if a.whisper else []),
            "phrases": result}, ensure_ascii=False, indent=1) + "\n")
        h, i = history, top[0]["holdout"]["items"]
        print(f'{p["japanese"]:12}{time.time()-t0:6.0f}s 反復{len(h)-1} {h[0]["best"]:.0f}→{h[-1]["best"]:.0f}点 {top[0]["guide"]} | 確認用の声 計{top[0]["holdout"]["total"]:.0f} ' + " ".join(f"{k[:4]}{v:.2f}" for k, v in i.items() if v is not None), flush=True)


if __name__ == "__main__":
    main()
