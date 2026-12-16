"""Mixprov: miljöslingan (gain G på miljöbussen) mot spelets effekter (ljudbussen 0,8) under en minut.
För varje effekt: högsta momentana loudness (400 ms) med effekten minus slingans momentana loudness just där.
  python tools/ljud/mixprov.py <slinga.m4a> [gain=0.3]
"""
import sys, os, numpy as np
sys.path.insert(0, "D:/GamesProjects/miljoljud/tools")
import inspelat_slinga as isl  # noqa: E402
SR = isl.SR
ROT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
slinga, G = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0.3
SFX_BUS = 0.8
# typisk minut i verkstaden: (tid s, ljud, vol) – samma vol som ljudspel.js använder
SEKV = [(2, "klick", 1), (4, "kortplats", 1), (6, "skruv", 1), (7, "skruv", 1), (8.5, "skruvdragare", 1), (11, "kabel", 1),
        (13, "klick", 1), (15, "kortplats", 1), (18, "kabel", 1), (21, "oppna", 0.8), (23, "stang", 0.8), (26, "start", 1),
        (26.7, "post", 1), (31, "os_start", 1), (36, "kassa", 1), (37, "mynt", 1), (38, "nojd-1", 1), (42, "kund_ja-1", 0.9),
        (45, "lodkolv", 1), (48, "konsol_start", 1), (50, "konsol_ok", 1), (53, "personal_klar-1", 0.9), (55, "sur-1", 1),
        (57, "dorrklocka", 1), (58.5, "leverans", 1)]
bed = isl.las(slinga)[: 60 * SR] * G
mix = bed.copy()
eff = np.zeros_like(bed)
for t, n, v in SEKV:
    x = isl.las(os.path.join(ROT, "assets/audio/sfx", n + ".m4a")) * SFX_BUS * v
    a = int(t * SR); b = min(len(mix), a + len(x))
    eff[a:b] += x[: b - a]
from scipy.signal import lfilter
def kvikt(z):   # ITU-R BS.1770 K-viktning (44,1 kHz-koefficienter räknade från 48 kHz-formeln)
    import math
    f0, G_, Q = 1681.974450955533, 3.999843853973347, 0.7071752369554196
    K = math.tan(math.pi * f0 / SR); Vh = 10 ** (G_ / 20); Vb = Vh ** 0.4996667741545416
    a0 = 1 + K / Q + K * K
    b1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]
    a1 = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
    f0, Q = 38.13547087602444, 0.5003270373238773
    K = math.tan(math.pi * f0 / SR)
    b2 = [1, -2, 1]; a2 = [1, 2 * (K * K - 1) / (1 + K / Q + K * K), (1 - K / Q + K * K) / (1 + K / Q + K * K)]
    return lfilter(b2, a2, lfilter(b1, a1, z, axis=0), axis=0)
def M(z, fon=0.4):   # momentan loudness, 400 ms fönster (50 ms för klick), 100 ms steg (index i = tid i*0,1 s)
    k = kvikt(z); e = (k ** 2).sum(axis=1); n, h = int(fon * SR), int(0.1 * SR)
    c = np.concatenate([[0], np.cumsum(e)])
    return np.array([-0.691 + 10 * np.log10((c[i + n] - c[i]) / n + 1e-12) for i in range(0, len(e) - n, h)])
M_bed, M_eff = M(bed), M(eff)
K_bed, K_eff = M(bed, 0.05), M(eff, 0.05)
print(f"slingan på gain {G}: I {isl.ebur_x(bed, 'bed')['I']:.1f} LUFS, M median {np.median(M_bed):.1f}, M 90 % {np.percentile(M_bed, 90):.1f}")
marg = []
for t, n, v in SEKV:
    i0 = int(t * 10); i1 = i0 + 8
    me = M_eff[i0:i1].max(); mb = np.median(M_bed[max(0, i0 - 10):i1 + 10])
    ke = K_eff[i0:i1].max(); kb = np.median(K_bed[max(0, i0 - 10):i1 + 10])
    marg.append(max(me - mb, ke - kb))
    print(f"  {t:5.1f}s {n:16} 400 ms {me - mb:+5.1f} dB   50 ms {ke - kb:+5.1f} dB")
print(f"MARGINAL (bästa av 400/50 ms) median {np.median(marg):+.1f} dB, minst {min(marg):+.1f} dB ({SEKV[int(np.argmin(marg))][1]})")
