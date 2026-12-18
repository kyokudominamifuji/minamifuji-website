#!/usr/bin/env python3
"""逆向きの試験：日本語の声を「英語しか知らない耳」に聞かせ、どんな英単語に聞こえるかを記録する。

日本語の声   Open JTalk（pyopenjtalk-plus の標準の声 mei_normal）
英語の耳     OpenAI Whisper base.en（英語だけで学習したモデル。sherpa-onnx の int8 版）
英語だけの耳なので、日本語のかなやローマ字の知識で書き直すことはない。

python3 english_ear.py --whisper-en <sherpa-onnx-whisper-base.en> --out results/english-ear.json
"""
import argparse, json, time
import numpy as np
import pyopenjtalk
import sherpa_onnx
import optimize as O


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--whisper-en", required=True)
    ap.add_argument("--travel", default=str(O.ROOT / "assets/dice-ski/travel.json"))
    ap.add_argument("--results", default=str(O.ROOT / "tools/dice-ski/results/travel.json"))
    ap.add_argument("--speeds", default="1.0,0.85", help="日本語の声の速さ（1.0＝標準、0.85＝ゆっくり）")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    d = a.whisper_en
    ear = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=O.one(d, "*encoder.int8.onnx"), decoder=O.one(d, "*decoder.int8.onnx"),
                                                     tokens=O.one(d, "*tokens.txt"), language="en", task="transcribe", num_threads=2)
    picked = {p["id"]: p for p in json.load(open(a.results))["phrases"]}
    out = []
    for s in json.load(open(a.travel))["scenes"]:
        for item in s["items"]:
            p = picked[item["id"]]
            row = {"id": p["id"], "japanese": p["japanese"], "diceSki": p["top"][0]["guide"], "heard": []}
            for sp in a.speeds.split(","):
                x, sr = pyopenjtalk.tts(p["japanese"], speed=float(sp))
                st = ear.create_stream()
                st.accept_waveform(16000, np.pad(O.to16k(np.asarray(x) / 32768, sr), 4800).astype(np.float32))
                ear.decode_stream(st)
                row["heard"].append({"speed": float(sp), "text": st.result.text.strip()})
            out.append(row)
            print(p["japanese"], "|", row["diceSki"], "|", " / ".join(h["text"] for h in row["heard"]), flush=True)
    json.dump({"date": time.strftime("%Y-%m-%d"), "japaneseVoice": "Open JTalk via pyopenjtalk-plus 0.4.1.post11 (mei_normal)",
               "englishEar": "OpenAI Whisper base.en via sherpa-onnx " + sherpa_onnx.__version__ + " (int8), language=en", "phrases": out},
              open(a.out, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
