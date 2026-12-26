#!/usr/bin/env python3
"""Dice Ski（だいすき） AI聞き取り試験（販売ページに載せる表のための測り直し）。

旅の10文について、選んだ Dice Ski のつづりとローマ字を、つづり選びに一度も使っていない英語の声に読ませ、
日本語の音声認識2つが何と書き取ったかを数える。声の組を変えて何回か繰り返す。
あわせて逆向きの試験：日本語の合成音声を、英語として書き取らせ、どんな英単語に聞こえるかを記録する。

使った部品（すべて無料・手元で動く。外部のAPIは使わない）
  英語の声   Piper en_US-libritts_r-medium（VITS、LibriTTS-R の904人の話者）を sherpa-onnx で実行
  日本語の声 Open JTalk（pyopenjtalk-plus の標準の声）
  認識1     sherpa-onnx-zipformer-ja-reazonspeech-2024-08-01（日本語）
  認識2     OpenAI Whisper small（sherpa-onnx の int8 版、language=ja）
  逆向き     同じ Whisper small を language=en で使う

python3 evaluate.py --tts … --asr … --whisper … --rounds 3 --per-round 16 --out results/evaluation.json
"""
import argparse, json, random, time
import numpy as np
import sherpa_onnx
import optimize as O

USED = {"0", "100", "300", "600", "50", "200", "450", "800", "20", "150", "250", "350", "500", "550", "700", "850"}
SPEAKERS = 904


def main():
    ap = argparse.ArgumentParser()
    for k in ("tts", "asr", "whisper", "out"):
        ap.add_argument("--" + k, required=True)
    ap.add_argument("--travel", default=str(O.ROOT / "assets/dice-ski/travel.json"))
    ap.add_argument("--results", default=str(O.ROOT / "tools/dice-ski/results/travel.json"))
    ap.add_argument("--rounds", type=int, default=3)
    ap.add_argument("--per-round", type=int, default=16)
    ap.add_argument("--seed", type=int, default=20261218)
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--cache", default="dice-ski-eval-cache.jsonl")
    ap.add_argument("--mode", default="standard")
    ap.add_argument("--only", help="フレーズIDをカンマ区切りで（試し用）")
    a = ap.parse_args()
    ear = O.Ear(a)
    ear.asr["whisper-en"] = sherpa_onnx.OfflineRecognizer.from_whisper(
        encoder=O.one(a.whisper, "*encoder.int8.onnx"), decoder=O.one(a.whisper, "*decoder.int8.onnx"),
        tokens=O.one(a.whisper, "*tokens.txt"), language="en", task="transcribe", num_threads=a.threads)

    free = [str(i) for i in range(SPEAKERS) if str(i) not in USED]
    random.Random(a.seed).shuffle(free)
    rounds = [free[i * a.per_round:(i + 1) * a.per_round] for i in range(a.rounds)]

    ids = [i["id"] for s in json.load(open(a.travel))["scenes"] for i in s["items"]]
    if a.only:
        ids = [i for i in ids if i in a.only.split(",")]
    picked = {p["id"]: p for p in json.load(open(a.results))["phrases"]}
    plan = {p["id"]: p for p in json.loads(O.subprocess.check_output(["node", str(O.ROOT / "tools/dice-ski/candidates.mjs"), "600", "2"]))["phrases"]}

    out = []
    for pid in ids:
        p, t0 = plan[pid], time.time()
        guide = picked[pid]["top"][0]["guide"]
        spoken = next(c["spoken"] for c in p["candidates"] if c["guide"] == guide)
        row = {"id": pid, "japanese": p["japanese"], "reading": p["reading"], "diceSki": guide, "diceSkiSpoken": spoken, "romaji": p["romaji"], "rounds": []}
        for n, voices in enumerate(rounds, 1):
            r = {"round": n, "voices": voices}
            for label, text in (("diceSki", spoken), ("romaji", p["romaji"])):
                for model, short in (("reazonspeech", "r1"), ("whisper-small", "r2")):
                    heard = []
                    for v in voices:
                        t = ear.hear(model, v, text)
                        k = O.kana(t)
                        heard.append({"voice": v, "text": t, "kana": k, "mer": round(O.mer(p["reading"], k), 4)})
                    r[f"{label}_{short}"] = {"exact": sum(h["mer"] == 0 for h in heard), "of": len(heard),
                                            "sounds": round(1 - float(np.mean([h["mer"] for h in heard])), 4), "detail": heard}
            row["rounds"].append(r)
        row["englishEar"] = ear.hear("whisper-en", "ja", p["japanese"])
        out.append(row)
        tot = lambda key: (sum(r[key]["exact"] for r in row["rounds"]), sum(r[key]["of"] for r in row["rounds"]))
        print(f'{p["japanese"]:12}{time.time()-t0:5.0f}s DS 認識1 %d/%d 認識2 %d/%d | ローマ字 %d/%d %d/%d | 英語の耳: {row["englishEar"]}' % (*tot("diceSki_r1"), *tot("diceSki_r2"), *tot("romaji_r1"), *tot("romaji_r2")), flush=True)
        json.dump({"date": time.strftime("%Y-%m-%d"), "seed": a.seed, "rounds": a.rounds, "perRound": a.per_round,
                   "excludedVoices": sorted(USED, key=int),
                   "setup": {"englishVoices": "Piper en_US-libritts_r-medium (VITS, LibriTTS-R speakers), sherpa-onnx " + sherpa_onnx.__version__ + ", noise_scale 0, speed 1.0",
                             "japaneseVoice": "Open JTalk via pyopenjtalk-plus (default voice)",
                             "recognizer1": "sherpa-onnx-zipformer-ja-reazonspeech-2024-08-01 (int8)",
                             "recognizer2": "OpenAI Whisper small via sherpa-onnx-whisper-small (int8), language=ja",
                             "englishEar": "OpenAI Whisper small via sherpa-onnx-whisper-small (int8), language=en",
                             "exact": "the whole phrase written down as the right Japanese (after converting to kana, every mora matches)",
                             "sounds": "share of morae written down correctly (1 - mora error rate), averaged over voices"},
                   "phrases": out}, open(a.out, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
