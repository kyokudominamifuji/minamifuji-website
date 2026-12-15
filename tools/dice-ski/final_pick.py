#!/usr/bin/env python3
"""実用フレーズの最終選考。

optimize.py の結果（上位5つずつ）を集め、8人の声 × 2つの音声認識で、正しく聞き取られた割合がいちばん高いものを選ぶ。
点数は、選考に一度も使っていない別の8人の声で測り直した値を載せる。

python3 final_pick.py --tts … --asr … --whisper … --inputs results/standard.json,results/travel.json --ids jp-000002,… --out results/travel.json
"""
import argparse, json, time
import numpy as np
import optimize as O
import prosody


def main():
    ap = argparse.ArgumentParser()
    for k in ("tts", "asr", "whisper", "inputs", "ids", "out"):
        ap.add_argument("--" + k, required=True)
    ap.add_argument("--speakers", default="0,100,300,600,50,200,450,800")
    ap.add_argument("--holdout", default="20,150,250,350,500,550,700,850")
    ap.add_argument("--cache", default="dice-ski-cache.jsonl")
    ap.add_argument("--threads", type=int, default=2)
    ap.add_argument("--mode", default="standard")
    ap.add_argument("--finalists", type=int, default=5, help="2つ目の認識にもかける数")
    a = ap.parse_args()
    ear, sel, hold = O.Ear(a), a.speakers.split(","), a.holdout.split(",")
    files = [json.load(open(f)) for f in a.inputs.split(",")]
    plan = {p["id"]: p for p in json.loads(O.subprocess.check_output(["node", str(O.ROOT / "tools/dice-ski/candidates.mjs"), "600", "2"]))["phrases"]}
    out = []
    for pid in a.ids.split(","):
        p, t0 = plan[pid], time.time()
        olds = [x for f in files for x in f["phrases"] if x["id"] == pid]
        x, sr, times, pattern = prosody.japanese(p["japanese"])
        ear.refs[pid] = prosody.standard_reference(prosody.features(O.to16k(x, sr)), times, p.get("accent") or pattern)
        pool = {c["guide"]: c for c in p["candidates"]}
        names = list(dict.fromkeys(t["guide"] for o in olds for t in o["top"]))

        def second(text, voices):
            r = [{"voice": v, "text": ear.hear("whisper-small", v, text)} for v in voices]
            for y in r:
                y["heard"] = O.kana(y["text"]); y["mer"] = round(O.mer(p["reading"], y["heard"]), 4)
            return r
        rows = []
        for g in names:
            if g in pool:
                c = pool[g]
                s = O.summarise(c, ear.test(p, c["spoken"], sel))
                rows.append((c, s))
        rows.sort(key=lambda r: (-r[1]["items"]["recognition"], -r[1]["total"]))
        ranked = []
        for c, s in rows[:a.finalists]:
            w = 1 - float(np.mean([y["mer"] for y in second(c["spoken"], sel)]))
            ranked.append(((s["items"]["recognition"] + w) / 2, c, s))
        ranked.sort(key=lambda r: (-round(r[0], 2), -r[2]["total"]))
        top = [{"guide": c["guide"], "fit": round(100 * h, 2), "selection": {k: v for k, v in s.items() if k != "detail"}, "holdout": O.summarise(c, ear.test(p, c["spoken"], hold)), "second": second(c["spoken"], hold)} for h, c, s in ranked]
        r = {"phoneme": None, "readability": None}
        romaji = {"guide": p["romaji"], "fit": 0, "holdout": O.summarise(r, ear.test(p, p["romaji"], hold)), "second": second(p["romaji"], hold)}
        last = olds[-1]
        out.append({**{k: last[k] for k in ("id", "japanese", "reading", "moras", "accentPattern", "accentSource", "rounds", "tested", "stopped", "history", "dictionaryFirst")}, "top": top, "romaji": romaji})
        ok = lambda l: sum(y["mer"] == 0 for y in l)
        b = top[0]
        print(f'{p["japanese"]:12}{time.time()-t0:5.0f}s {b["guide"]:34} 新しい8人：認識1 {b["holdout"]["exact"]}/8 認識2 {ok(b["second"])}/8 | ローマ字 {romaji["holdout"]["exact"]}/8 {ok(romaji["second"])}/8', flush=True)
        base = files[-1]
        json.dump({**{k: v for k, v in base.items() if k != "phrases"}, "date": time.strftime("%Y-%m-%d"), "voices": {**base["voices"], "selection": sel, "holdout": hold}, "pickedBy": "share of sounds heard correctly, mean of two recognisers, 8 voices", "phrases": out}, open(a.out, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
