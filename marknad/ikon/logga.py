# Loggan «COMPUTER STORE TYCOON» i spelets rubriktypsnitt Jersey 10 (OFL), ritad på typsnittets
# eget pixelrutnät (1 typsnittspixel = 75 enheter) så att varje bokstav blir skarp, och sedan
# förstorad utan utjämning. Röd skylt med gräddvit text (som spelets dialogrubriker), under den
# TYCOON i guld med bläckkontur och hård skugga, och spelets dator med glada ansiktet ovanför.
#   python marknad/ikon/logga.py  →  logga.png (genomskinlig, bred), logga-med-dator.png,
#                                   splash-2732.png (2732×2732, spelets botten #1c1a22)
import os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pix import P, INK, Layer
import ikoner

JERSEY = os.path.join(HERE, 'typsnitt', 'Jersey10-Regular.ttf')
UNIT = 75; UPM = 1400; ASC = 1125 // UNIT


def text_bitmap(s, track=0):
    # → lista av rader med 0/1, en rad per typsnittspixel (versaler: 10 rader höga)
    U = 12
    f = ImageFont.truetype(JERSEY, UPM * U / UNIT)
    w = int(f.getlength(s) / U) + 4 + track * len(s)
    im = Image.new('L', (w * U, 18 * U), 0)
    d = ImageDraw.Draw(im)
    x = 2 * U
    for ch in s:
        d.text((x, (2 + ASC) * U), ch, font=f, fill=255, anchor='ls')
        x += round(f.getlength(ch) / U) * U + track * U
    g = [[1 if im.getpixel((i * U + U // 2, j * U + U // 2)) > 127 else 0 for i in range(w)] for j in range(18)]
    ys = [j for j in range(18) if any(g[j])]; xs = [i for i in range(w) if any(g[j][i] for j in range(18))]
    return [row[xs[0]:xs[-1] + 1] for row in g[ys[0]:ys[-1] + 1]]


def scale_bm(bm, k):
    return [[v for v in row for _ in range(k)] for row in bm for _ in range(k)]


class Bild:
    # större duk än ikonens Layer: dict med (x,y) → färg, None = genomskinligt
    def __init__(self, w, h): self.w, self.h, self.c = w, h, {}
    def p(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h: self.c[(x, y)] = P[c] if isinstance(c, str) else c
    def r(self, x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w): self.p(xx, yy, c)
    def mask(self, bm, x0, y0, fn):
        for j, row in enumerate(bm):
            for i, v in enumerate(row):
                if v: self.p(x0 + i, y0 + j, fn(i, j))
    def image(self, k, bg=None):
        im = Image.new('RGBA', (self.w, self.h), bg or (0, 0, 0, 0))
        for (x, y), c in self.c.items(): im.putpixel((x, y), c + (255,))
        return im.resize((self.w * k, self.h * k), Image.NEAREST)


def kontur(bm, diag=True, tjock=1):
    # ny bitmap med ram runt (bredare än bm med 'tjock' åt varje håll)
    h, w = len(bm), len(bm[0]); t = tjock
    out = [[0] * (w + 2 * t) for _ in range(h + 2 * t)]
    for j in range(h):
        for i in range(w):
            if not bm[j][i]: continue
            for dy in range(-t, t + 1):
                for dx in range(-t, t + 1):
                    if not diag and abs(dx) + abs(dy) > t: continue
                    out[j + t + dy][i + t + dx] = 1
    return out


def bygg_logga(med_dator=False):
    top = text_bitmap('COMPUTER STORE', track=0)
    ty = scale_bm(text_bitmap('TYCOON', track=2), 2)
    tw, th = len(ty[0]), len(ty)
    bw = len(top[0])
    # skylten: röd platta runt COMPUTER STORE
    padx, pady = 5, 3
    sw, sh = bw + 2 * padx, len(top) + 2 * pady
    W = max(sw, tw + 2) + 24   # luft åt gnistorna; beskärs sist
    dator_h = 0
    if med_dator: dator_h = 23
    H = dator_h + sh + th + 10
    B = Bild(W, H)
    sx0 = (W - sw) // 2 - 1; sy0 = dator_h + 1
    # hård skugga (spelets box-shadow), ram, platta med ljus överkant och mörk underkant
    B.r(sx0 + 2, sy0 + 2, sw + 2, sh + 2, 'ink')
    B.r(sx0, sy0, sw + 2, sh + 2, 'ink')
    B.r(sx0 + 1, sy0 + 1, sw, sh, 'r1')
    B.r(sx0 + 1, sy0 + 1, sw, 1, 'r3'); B.r(sx0 + 1, sy0 + 2, sw, 1, 'r2')
    B.r(sx0 + 1, sy0 + sh, sw, 1, 'r0')
    # nitar i hörnen
    for x, y in [(sx0 + 2, sy0 + 3), (sx0 + sw - 1, sy0 + 3), (sx0 + 2, sy0 + sh - 2), (sx0 + sw - 1, sy0 + sh - 2)]:
        B.p(x, y, 'g2')
    tx0, ty0 = sx0 + 1 + padx, sy0 + 1 + pady
    B.mask(top, tx0 + 1, ty0 + 1, lambda i, j: 'rx')                     # textskugga
    B.mask(top, tx0, ty0, lambda i, j: 'w3' if j < 2 else 'w2' if j < 8 else 'w1')
    # TYCOON: hård skugga, kontur, guldtoning uppifrån (ljus mot gult, skugga mot rött)
    gx0 = (W - tw) // 2; gy0 = sy0 + sh + 2
    ram = kontur(ty, diag=True, tjock=1)
    B.mask(ram, gx0 - 1 + 2, gy0 - 1 + 2, lambda i, j: 'ink')
    B.mask(ram, gx0 - 1 + 1, gy0 - 1 + 1, lambda i, j: 'ink')
    B.mask(ram, gx0 - 1, gy0 - 1, lambda i, j: 'ink')
    def guld(i, j):
        up = j == 0 or not ty[j - 1][i]
        dn = j == th - 1 or not ty[j + 1][i]
        if up: return 'g3'
        if dn: return 'g0'
        t = j / th
        return 'g2' if t < 0.45 else 'g1'
    B.mask(ty, gx0, gy0, guld)
    # ljusglimt i bokstävernas övre vänstra hörn
    for j in range(th):
        for i in range(tw):
            if ty[j][i] and (j == 0 or not ty[j - 1][i]) and (i == 0 or not ty[j][i - 1]): B.p(gx0 + i, gy0 + j, (255, 255, 240))
    # gnistor vid TYCOON
    for (x, y, stor) in [(gx0 - 5, gy0 + 3, True), (gx0 + tw + 4, gy0 + th - 4, True), (gx0 + tw + 2, gy0 + 1, False)]:
        L = Layer(1)  # bara för färgnamnen
        B.p(x, y, 'g3')
        for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]: B.p(x + dx, y + dy, 'g2')
        if stor:
            for dx, dy in [(2, 0), (-2, 0), (0, 2), (0, -2)]: B.p(x + dx, y + dy, 'g0')
    if med_dator:
        # spelets dator ur ikonen (utan markis och bakgrund), mitt ovanför skylten
        lada = Layer(32); ikoner.chassi_liggande(lada, 3, 23, 26, 7); lada.outline()
        sk = Layer(32); ruta = ikoner.crt(sk, 6, 9, 20, 14); ikoner.ansikte(sk, *ruta, oga_h=3); sk.outline()
        ox = (W - 32) // 2; oy = -8
        for L in (lada, sk):
            for y in range(32):
                for x in range(32):
                    if L.c[y][x] is not None and 0 <= y + oy < dator_h + 2: B.p(ox + x, y + oy, L.c[y][x])
    # beskär till innehållet
    xs = [x for x, _ in B.c]; ys = [y for _, y in B.c]
    C = Bild(max(xs) - min(xs) + 1, max(ys) - min(ys) + 1)
    for (x, y), c in B.c.items(): C.c[(x - min(xs), y - min(ys))] = c
    return C


if __name__ == '__main__':
    lg = bygg_logga()
    k = 1200 // lg.w
    lg.image(k).save(os.path.join(HERE, 'logga.png'))
    ld = bygg_logga(med_dator=True)
    kd = 1200 // ld.w
    ld.image(kd).save(os.path.join(HERE, 'logga-med-dator.png'))
    # startbilden: spelets botten, loggan med datorn mitt i (håller sig inom ~1200 px så att den syns
    # både stående och liggande när iOS beskär den kvadratiska bilden)
    S = 2732
    sp = Image.new('RGB', (S, S), (0x1c, 0x1a, 0x22))
    im = ld.image(kd)
    sp.paste(im, ((S - im.width) // 2, (S - im.height) // 2), im)
    sp.save(os.path.join(HERE, 'splash-2732.png'), optimize=True)
    print('logga.png', lg.w, 'x', lg.h, 'k', k, '| logga-med-dator.png k', kd, im.size, '| splash-2732.png')
