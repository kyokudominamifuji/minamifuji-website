"""韻律（アクセント・リズム・抑揚）の比較。

日本語のお手本と、英語の声が英単語を普通に読んだ音声から、
基本周波数（F0）・音の長さ・強さ・休止を測り、0〜1 の近さにする。

- 声の高さの違い：F0 を半音に直し、その人の中央値からの差だけを使う（声の高低は結果に影響しない）
- 読む速さの違い：音色（メル周波数）で時間をそろえてから（DTW）比べる
- 音声は加工しない。英語の声に抑揚の指定も与えない

お手本の高低
  標準（standard）: アクセント辞書の高低型（拍ごとの高・低）を正解にする。時刻・長さ・強さは日本語の合成音声から取る。
                    無料の合成音声は短い語のアクセントを誤る（「雨」が上がって聞こえる）ため、その F0 は使わない
  講談（kodan）   : 講談師本人の録音から測った F0 を、そのまま正解にする

アクセント : となり合う拍の上がり下がりが合っているか。日本語で聞き分けの決め手になる「下がり目」を重く、
             語頭の上がりを軽く見る。1＝合っている、0＝無関係または逆
抑揚       : 全体の高さの流れの相関（7割）と、強さの流れの相関（3割）
リズム     : 時間の割りふりのずれ（5割）、全体の長さの比（3.5割）、途中の休止の差（1.5割）
signed は0で切る前の値（逆向きならマイナス）。探索の手がかりにだけ使う。
"""
import re

import numpy as np
import pyopenjtalk
import pyworld
from numba import njit

SR, HOP = 16000, 160  # 10ミリ秒ごと
_MEL = None


def _mel():
    global _MEL
    if _MEL is None:
        n, f = 24, np.fft.rfftfreq(512, 1 / SR)
        m = np.linspace(2595 * np.log10(1 + 80 / 700), 2595 * np.log10(1 + 7000 / 700), n + 2)
        h = 700 * (10 ** (m / 2595) - 1)
        _MEL = np.maximum(0, np.minimum((f[None] - h[:-2, None]) / (h[1:-1] - h[:-2])[:, None], (h[2:, None] - f[None]) / (h[2:] - h[1:-1])[:, None]))
    return _MEL


def features(x):
    """16kHzの音声 → 前後の無音をのぞいた特徴。声が見つからなければ None"""
    x = np.ascontiguousarray(x, dtype=np.float64)
    if len(x) < SR // 10:
        return None
    pad = np.pad(x, 256)
    frames = np.lib.stride_tricks.sliding_window_view(pad, 512)[::HOP]
    spec = np.abs(np.fft.rfft(frames * np.hanning(512), axis=1)) ** 2
    db = 10 * np.log10(spec.sum(1) + 1e-9)
    loud = db > db.max() - 38
    if loud.sum() < 8:
        return None
    a, b = np.flatnonzero(loud)[[0, -1]]
    f0, t = pyworld.harvest(x, SR, f0_floor=65, f0_ceil=500, frame_period=10)
    f0 = np.pad(f0, (0, max(0, len(db) - len(f0))))[a:b + 1]
    voiced = (f0 > 0) & (db[a:b + 1] > db.max() - 30)
    # 倍音を取り違えた点（中央値から大きく外れた点、前後から急に飛ぶ点）は使わない
    if voiced.sum() >= 8:
        v = np.flatnonzero(voiced)
        q = 12 * np.log2(f0[v])
        near = np.array([np.median(q[max(0, i - 7):i + 8]) for i in range(len(q))])
        voiced[v[(np.abs(q - np.median(q)) > 10) | (np.abs(q - near) > 4)]] = False
    if voiced.sum() < 8:
        return None
    i = np.arange(len(f0))
    st = 12 * np.log2(np.maximum(f0, 1))
    # 無声の区間は、前後の声の高さをつないで補う
    st = np.interp(i, i[voiced], st[voiced])
    st -= np.median(st[voiced])
    k = np.ones(5) / 5
    st = np.convolve(np.pad(st, 2, mode="edge"), k, "valid")
    mel = np.log(spec[a:b + 1] @ _mel().T + 1e-6)
    cep = mel @ np.cos(np.pi * np.outer(np.arange(24) + 0.5, np.arange(1, 14)) / 24)
    cep = (cep - cep.mean(0)) / (cep.std(0) + 1e-6)
    return {"start": a, "st": st, "voiced": voiced, "db": db[a:b + 1], "quiet": ~loud[a:b + 1], "cep": cep, "n": b - a + 1}


@njit(cache=False)
def _path(d):
    n, m = d.shape
    c = np.full((n + 1, m + 1), np.inf)
    c[0, 0] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            c[i, j] = d[i - 1, j - 1] + min(c[i - 1, j - 1], c[i - 1, j] + 0.3, c[i, j - 1] + 0.3)
    # お手本の各時刻に対応する、相手の時刻（複数あるときは平均）
    s, k = np.zeros(n), np.zeros(n)
    i, j = n, m
    while i > 0 and j > 0:
        s[i - 1] += j - 1
        k[i - 1] += 1
        a, b, e = c[i - 1, j - 1], c[i - 1, j], c[i, j - 1]
        if a <= b and a <= e:
            i, j = i - 1, j - 1
        elif b <= e:
            i -= 1
        else:
            j -= 1
    for i in range(n):
        if k[i] == 0:
            s[i], k[i] = (s[i - 1] / k[i - 1] if i else 0), 1
    return s / k


def _cos(a, b, w):
    d = np.sqrt((w * a * a).sum() * (w * b * b).sum())
    return 0.0 if d < 1e-6 else float((w * a * b).sum() / d)


def _corr(a, b, w):
    w = w / w.sum()
    return _cos(a - (w * a).sum(), b - (w * b).sum(), w)


def accent_pattern(labels):
    """拍ごとの高低（H/L）。辞書と規則による自動推定なので、監修で直せるようにしてある"""
    out = []
    for lab in labels:
        ph, at = re.search(r"-(.+?)\+", lab).group(1), re.search(r"/A:(-?\d+)\+(\d+)\+", lab)
        if at and _is_mora(ph):
            fall, pos = int(at.group(1)), int(at.group(2))
            out.append("H" if (fall <= 0 if pos > 1 else fall == 0) else "L")
    return "".join(out)


def _is_mora(ph):
    return ph.lower() in ("a", "i", "u", "e", "o", "cl") or ph == "N"


def japanese(text):
    """日本語の合成音声と、拍の境目（秒）。ラベルを途中まで合成した長さから、各音の終わりの時刻を求める"""
    labels = pyopenjtalk.extract_fullcontext(text)
    x, sr = pyopenjtalk.synthesize(labels)
    ends, begin = [], None
    for k, lab in enumerate(labels, 1):
        ph = re.search(r"-(.+?)\+", lab).group(1)
        t = len(pyopenjtalk.synthesize(labels[:k])[0]) / sr
        if begin is None and ph == "sil":
            begin = t
        if _is_mora(ph):
            ends.append(t)
    return np.asarray(x) / 32768, sr, np.array([begin or 0] + ends), accent_pattern(labels)


def _steps(st, voiced, bounds):
    """拍ごとの高さ（半音）と、声が出ていた割合。拍の頭は前の拍の影響が残るので、はじめの2割をのぞく"""
    level, seen = [], []
    for a, b in zip(bounds[:-1], bounds[1:]):
        a = a + 0.2 * (b - a)
        i = np.arange(int(round(a)), max(int(round(a)) + 1, int(round(b))))
        i = np.clip(i, 0, len(st) - 1)
        w = voiced[i] + 0.05
        level.append((st[i] * w).sum() / w.sum())
        seen.append(voiced[i].mean())
    return np.array(level), np.array(seen)


def standard_reference(f, times, pattern):
    """標準のお手本。f は日本語の合成音声の特徴"""
    bounds = np.clip(times * 100 - f["start"], 0, f["n"])
    high = np.array([2.5 if c == "H" else -2.5 for c in pattern])
    centre = (bounds[:-1] + bounds[1:]) / 2
    # 高低の型に、話し終わりに向かうゆるやかな下降を重ねた形
    target = np.interp(np.arange(f["n"]), centre, high - 0.25 * np.arange(len(high)))
    return {**f, "bounds": bounds, "pattern": pattern, "target": target, "steps": None}


def performer_reference(f, standard):
    """講談師の録音を、そのままお手本にする。拍の境目は標準の音声と時間をそろえて求める"""
    d = np.sqrt(((standard["cep"][:, None] - f["cep"][None]) ** 2).sum(2))
    bounds = np.interp(standard["bounds"], np.arange(standard["n"]), _path(d))
    level, _ = _steps(f["st"], f["voiced"].astype(float), bounds)
    return {**f, "bounds": bounds, "pattern": None, "target": f["st"], "steps": np.diff(level)}


def _accent(ref, level, seen):
    s, score, weight = np.diff(level), [], []
    for k, x in enumerate(s):
        if ref["steps"] is not None:
            score.append(1 - min(2, abs(x - ref["steps"][k]) / 2.5))
            weight.append(1.0)
        elif ref["pattern"][k:k + 2] == "HL":
            score.append(np.clip(-x / 3, -1, 1)); weight.append(1.0)
        elif ref["pattern"][k:k + 2] == "LH":
            score.append(np.clip(x / 2, -1, 1)); weight.append(0.4)
        else:  # 同じ高さが続く所。1.5半音までの動きは平らとみなす
            score.append(1 - min(2, max(0, abs(x + 0.3) - 1.5) / 1.5)); weight.append(0.4)
        weight[-1] *= 0.3 + 0.7 * min(seen[k], seen[k + 1])
    return float(np.dot(score, weight) / np.sum(weight)) if score else None


def compare(ref, other):
    """お手本 ref と other の近さ。{accent, rhythm, intonation}（0〜1）と、もとの測定値"""
    if ref is None or other is None:
        return None
    d = np.sqrt(((ref["cep"][:, None] - other["cep"][None]) ** 2).sum(2))
    at, j = _path(d), np.arange(other["n"])
    st, db = np.interp(at, j, other["st"]), np.interp(at, j, other["db"])
    voiced = np.interp(at, j, other["voiced"].astype(float))
    level, seen = _steps(st, voiced, ref["bounds"])
    accent = _accent(ref, level, seen)
    tone, power = _corr(ref["target"], st, voiced + 0.02), _corr(ref["db"], db, np.ones(ref["n"]))
    u, v = np.linspace(0, 1, ref["n"]), at / max(1, other["n"] - 1)
    share = max(0.0, 1 - np.abs(u - v).mean() / 0.15)
    length = min(ref["n"], other["n"]) / max(ref["n"], other["n"])
    pause = max(0.0, 1 - abs(ref["quiet"].mean() - other["quiet"].mean()) / 0.25)
    signed = 0.7 * tone + 0.3 * power
    return {"accent": max(0.0, accent), "rhythm": 0.5 * share + 0.35 * length + 0.15 * pause, "intonation": 0.7 * max(0.0, tone) + 0.3 * max(0.0, power),
            "signed": {"accent": accent, "intonation": signed}, "moraPitch": [round(float(x - level.mean()), 1) for x in level],
            "raw": {"seconds": other["n"] / 100, "refSeconds": ref["n"] / 100, "f0RangeSemitones": float(np.ptp(other["st"][other["voiced"]])),
                    "pauseShare": float(other["quiet"].mean()), "f0Corr": tone, "powerCorr": power}}
