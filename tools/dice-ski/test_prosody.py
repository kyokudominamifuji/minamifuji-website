"""韻律の物差しの検査： python3 tools/dice-ski/test_prosody.py
日本語の音に、正しい高低・逆の高低をのせた音声を作り、点数が正しく分かれるかを確かめる。"""
import numpy as np
import pyworld

import prosody as P


def to16(x,sr):
    s=np.fft.rfft(x);s[len(s)//3:]=0;return np.ascontiguousarray(np.fft.irfft(s,len(x))[::3])


def ref(t):
    x,sr,b,p=P.japanese(t);return P.standard_reference(P.features(to16(x,sr)),b,p)


def voice(t,pattern=None,shift=0,speed=1):
    """お手本の音に、指定した高低型の声の高さをのせた音声を作る（検査用）"""
    x,sr,b,p=P.japanese(t);x=np.ascontiguousarray(x);p=pattern or p
    f,tt=pyworld.harvest(x,sr,f0_floor=80,f0_ceil=600);sp=pyworld.cheaptrick(x,f,tt,sr);ap=pyworld.d4c(x,f,tt,sr)
    c=(b[:-1]+b[1:])/2;st=np.interp(tt,c,[(2.5 if q=='H' else -2.5)-.25*i for i,q in enumerate(p)])
    g=np.where(f>0,(220 if shift==0 else 220*2**(shift/12))*2**(st/12),0)
    return P.features(to16(pyworld.synthesize(g,sp,ap,sr,frame_period=5/speed),sr))


flip = lambda p: "".join("L" if c == "H" else "H" for c in p)
for t in ["雨", "神社", "お願いします", "私の名前は南不二です", "徳川家康"]:
    r = ref(t)
    good, low, bad = (P.compare(r, f) for f in (voice(t), voice(t, shift=-12, speed=0.8), voice(t, flip(r["pattern"]))))
    print(f'{t} {r["pattern"]}  正 {good["signed"]["accent"]:+.2f}  低い声 {low["signed"]["accent"]:+.2f}  逆 {bad["signed"]["accent"]:+.2f}')
    assert good["accent"] > 0.85 and good["intonation"] > 0.9, "正しい型は高い点"
    assert abs(good["accent"] - low["accent"]) < 0.08, "声の高さと速さが変わっても、アクセントの点は変わらない"
    assert bad["accent"] < good["accent"] - 0.6, "逆の型は低い点"
print("OK")
