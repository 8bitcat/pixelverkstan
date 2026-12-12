# Liten pixelpensel för ikonerna: lager med genomskinlighet, automatisk kontur, radiell
# bakgrund med Bayer-dither och färgrampar med hue-shift (skuggor drar mot lila, ljus mot gult).
import math
from PIL import Image

BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
def bayer(x, y): return (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16

def h(s):
    s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))

# ---- spelets färger (css/*.css + art-common.js) och ramperna ur dem ----
INK = h('#17151a')
P = {
    # beige plast: ljus drar mot gult, skugga mot rött/lila
    'b4': h('#fbf4dc'), 'b3': h('#e9e0c2'), 'b2': h('#d8cfb4'), 'b1': h('#b5a58e'), 'b0': h('#85707a'), 'bx': h('#58465e'),
    # röd (spelets --red2/--red)
    'r3': h('#ff8466'), 'r2': h('#e0463e'), 'r1': h('#c9323a'), 'r0': h('#9e1b22'), 'rx': h('#5e1032'),
    # gräddvit markisrand (spelets --paper)
    'w3': h('#fffbf2'), 'w2': h('#f1ebe0'), 'w1': h('#d6c9c8'), 'w0': h('#a796a8'),
    # guld (spelets --gold)
    'g3': h('#fff6b8'), 'g2': h('#ffd75a'), 'g1': h('#e8b230'), 'g0': h('#b5701e'), 'gx': h('#6e3a24'),
    # grön fosfor på CRT-skärmen
    's0': h('#0b1f22'), 's1': h('#103229'), 's2': h('#1d6a4a'), 's3': h('#45e07a'), 's4': h('#c9ffb4'),
    # blått (spelets --blue) och teal-neon (skylten DATORBUTIKEN)
    'u3': h('#8fd0ff'), 'u2': h('#4f95e0'), 'u1': h('#2c6fb7'), 'u0': h('#1b3f7a'), 'ux': h('#1a2050'),
    'n3': h('#e6fff8'), 'n2': h('#7ff3e0'), 'n1': h('#2fb8b0'), 'n0': h('#1a5a68'),
    # kretskort
    'p3': h('#6fd88a'), 'p2': h('#45b964'), 'p1': h('#2e6b3c'), 'p0': h('#1b3d34'),
    # stål
    't3': h('#f2f5f8'), 't2': h('#c3c7cc'), 't1': h('#8a9097'), 't0': h('#545a68'),
    # bakgrund (spelets #1c1a22 / #2a2433 / #241f2c)
    'k0': h('#141219'), 'k1': h('#1c1a22'), 'k2': h('#2a2433'), 'k3': h('#3a2f4a'), 'k4': h('#4d3c62'), 'k5': h('#644c7c'),
    'ink': INK,
}

class Layer:
    def __init__(self, n):
        self.n = n; self.c = [[None] * n for _ in range(n)]
    def p(self, x, y, c):
        if 0 <= x < self.n and 0 <= y < self.n:
            self.c[y][x] = P[c] if isinstance(c, str) else c
    def r(self, x, y, w, hh, c):
        for yy in range(y, y + hh):
            for xx in range(x, x + w): self.p(xx, yy, c)
    def hl(self, x0, x1, y, c):
        for x in range(x0, x1 + 1): self.p(x, y, c)
    def vl(self, x, y0, y1, c):
        for y in range(y0, y1 + 1): self.p(x, y, c)
    def get(self, x, y):
        return self.c[y][x] if 0 <= x < self.n and 0 <= y < self.n else None
    def sprite(self, x0, y0, rows, key):
        # rows: strängar, key: tecken → färgnamn ('.' = genomskinligt)
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != '.' and ch != ' ': self.p(x0 + i, y0 + j, key[ch])
    def outline(self, c=INK, diag=False):
        # kontur runt allt som är ritat (4-grannar, valfritt hörn)
        add = []
        for y in range(self.n):
            for x in range(self.n):
                if self.c[y][x] is not None: continue
                nb = [(1, 0), (-1, 0), (0, 1), (0, -1)] + ([(1, 1), (-1, 1), (1, -1), (-1, -1)] if diag else [])
                if any(self.get(x + dx, y + dy) is not None for dx, dy in nb): add.append((x, y))
        for x, y in add: self.c[y][x] = P[c] if isinstance(c, str) else c
        return self

class Canvas:
    def __init__(self, n=32):
        self.n = n; self.base = [[INK] * n for _ in range(n)]
    def put(self, layer):
        for y in range(self.n):
            for x in range(self.n):
                if layer.c[y][x] is not None: self.base[y][x] = layer.c[y][x]
    def radial(self, cx, cy, stops, sx=1.0, sy=1.0, dither=0.6):
        # stops: [(radie, färgnamn)], dithrad övergång mellan banden
        for y in range(self.n):
            for x in range(self.n):
                d = math.hypot((x + 0.5 - cx) / sx, (y + 0.5 - cy) / sy)
                col = stops[-1][1]
                for i, (rr, c) in enumerate(stops):
                    if d < rr:
                        col = c
                        # mjuk dither mot nästa band precis innanför gränsen
                        if i + 1 < len(stops) and rr - d < dither and bayer(x, y) < 0.5: col = stops[i + 1][1]
                        break
                self.base[y][x] = P[col]
    def image(self, scale):
        im = Image.new('RGB', (self.n, self.n))
        im.putdata([c for row in self.base for c in row])
        return im.resize((self.n * scale, self.n * scale), Image.NEAREST) if scale != 1 else im
