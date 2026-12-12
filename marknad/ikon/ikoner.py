# Tre ikonförslag för Computer Store Tycoon, 32×32 pixlar (×32 = 1024 utan utjämning).
#   python marknad/ikon/ikoner.py  →  marknad/ikon/forslag-a.png, -b.png, -c.png (1024, RGB)
#                                     och ikon-1024.png (= förslag A, det valda)
# Ljuset kommer uppifrån vänster. Varje föremål ritas i ett eget lager och får spelets
# bläckkontur (#17151a) runt sig, så silhuetten håller även i 60 px på hemskärmen.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pix import Canvas, Layer, P

N = 32
HERE = os.path.dirname(os.path.abspath(__file__))


def markis(L, y0, x0=0, x1=N - 1, w=4, rows=5, first_red=True):
    # rödvit butiksmarkis, randig med bågkant. Varje rand är ett veck: ljus vänsterkant, skuggad högerkant.
    i = 0
    for sx in range(x0, x1 + 1, w):
        red = (i % 2 == 0) == first_red
        hi, base, sh, deep = ('r2', 'r1', 'r0', 'rx') if red else ('w3', 'w2', 'w1', 'w0')
        for k in range(w):
            x = sx + k
            if x > x1: break
            col = hi if k == 0 else sh if k == w - 1 else base
            L.p(x, y0, deep if red else 'w1')                 # vecket under fasaden
            for y in range(y0 + 1, y0 + rows): L.p(x, y, col)
            L.p(x, y0 + rows, sh if k == w - 1 else base)     # bågens överdel
            if 0 < k < w - 1: L.p(x, y0 + rows + 1, sh if k == w - 2 else base)
        i += 1


def gnista(L, x, y, stor=True):
    L.p(x, y, 'g3')
    for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]: L.p(x + dx, y + dy, 'g2')
    if stor:
        for dx, dy in [(2, 0), (-2, 0), (0, 2), (0, -2)]: L.p(x + dx, y + dy, 'g0')


def mynt(L, x, y):
    # ett guldmynt sett lite från sidan (5×3 + kant), stapelbart
    L.hl(x + 1, x + 4, y, 'g2'); L.p(x + 1, y, 'g3')
    L.hl(x, x + 5, y + 1, 'g1'); L.p(x, y + 1, 'g2'); L.p(x + 2, y + 1, 'g3')
    L.hl(x, x + 5, y + 2, 'g0'); L.p(x + 5, y + 2, 'gx')


def crt(L, x0, y0, w, hgt, ansikte=True):
    # beige CRT-skärm: rundade hörn, infälld bildruta, grön fosfor med glatt ansikte
    x1, y1 = x0 + w - 1, y0 + hgt - 1
    L.r(x0, y0, w, hgt, 'b2')
    L.hl(x0, x1, y0, 'b3'); L.vl(x0, y0, y1, 'b3'); L.vl(x1, y0, y1, 'b1'); L.hl(x0, x1, y1, 'b1')
    L.p(x0 + 1, y0 + 1, 'b4')
    for cx, cy in [(x0, y0), (x1, y0), (x0, y1), (x1, y1)]: L.c[cy][cx] = None
    # infälld ruta
    rx0, ry0, rx1, ry1 = x0 + 2, y0 + 1, x1 - 2, y1 - 2
    L.hl(rx0, rx1, ry0, 'b0'); L.vl(rx0, ry0, ry1, 'b0'); L.hl(rx0, rx1, ry1, 'b4'); L.vl(rx1, ry0 + 1, ry1, 'b3')
    sx0, sy0, sx1, sy1 = rx0 + 1, ry0 + 1, rx1 - 1, ry1 - 1
    L.r(sx0, sy0, sx1 - sx0 + 1, sy1 - sy0 + 1, 's1')
    for y in range(sy0, sy1 + 1, 2): L.hl(sx0, sx1, y, 's0' if y in (sy0, sy1) else 's1')
    for y in range(sy0 + 1, sy1 + 1, 2): L.hl(sx0, sx1, y, 's1')
    for cx, cy in [(sx0, sy0), (sx1, sy0), (sx0, sy1), (sx1, sy1)]: L.p(cx, cy, 'bx')
    # glas-reflex uppe till vänster
    L.p(sx0 + 1, sy0 + 1, 's2'); L.p(sx0 + 2, sy0 + 1, 's2'); L.p(sx0 + 1, sy0 + 2, 's2')
    # knappar under rutan
    L.p(x1 - 3, y1 - 1, 's3'); L.p(x0 + 3, y1 - 1, 'b1'); L.p(x0 + 4, y1 - 1, 'b1')
    return sx0, sy0, sx1, sy1


def ansikte(L, sx0, sy0, sx1, sy1, oga_h=2, glod=False):
    # glatt fosforansikte: fyrkantiga ögon och ett brett leende, med en tunn glöd (4-grannar) runt
    cx = (sx0 + sx1) / 2
    ex = [int(cx - 3.5), int(cx + 2.5)]
    ey = sy0 + 1 if oga_h > 2 else sy0 + 2
    ansikt = []
    for x in ex:
        for dy in range(oga_h):
            ansikt += [(x, ey + dy, 's3'), (x + 1, ey + dy, 's3')]
        ansikt[-2 * oga_h] = (x, ey, 's4')
    my = ey + oga_h + 1
    ansikt += [(int(cx - 4.5), my, 's3'), (int(cx + 4.5) + 1, my, 's3')]
    for x in range(int(cx - 3.5), int(cx + 3.5) + 2):
        ansikt.append((x, my + 1, 's4' if abs(x - cx) < 2 else 's3'))
    pts = {(x, y) for x, y, _ in ansikt}
    for x, y, _ in (ansikt if glod else []):
        for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            q = (x + dx, y + dy)
            if q not in pts and sx0 < q[0] < sx1 and sy0 <= q[1] <= sy1: L.p(q[0], q[1], 's2')
    for x, y, c in ansikt: L.p(x, y, c)


def chassi_liggande(L, x0, y0, w, hgt):
    # liggande beige skrivbordslåda: diskettstation, ventiler, grön lampa, röd strömknapp
    x1, y1 = x0 + w - 1, y0 + hgt - 1
    L.r(x0, y0, w, hgt, 'b2')
    L.hl(x0, x1, y0, 'b4'); L.hl(x0, x1, y0 + 1, 'b3'); L.vl(x0, y0, y1, 'b3'); L.vl(x1, y0 + 1, y1, 'b1'); L.hl(x0, x1, y1, 'b1')
    for cx, cy in [(x0, y0), (x1, y0), (x0, y1), (x1, y1)]: L.c[cy][cx] = None
    # 5,25"-station
    fx0, fx1 = x0 + 2, x0 + 11
    L.hl(fx0, fx1, y0 + 2, 'b1'); L.vl(fx0, y0 + 2, y1 - 1, 'b1'); L.hl(fx0, fx1, y1 - 1, 'b3')
    L.hl(fx0 + 1, fx1 - 1, y0 + 3, 'ink'); L.hl(fx0 + 1, fx1 - 1, y0 + 4, 'b0')
    L.p(fx0 + 5, y0 + 5, 'b0'); L.p(fx0 + 6, y0 + 5, 'b0')
    # ventiler
    for x in range(x0 + 14, x0 + 20, 2): L.vl(x, y0 + 2, y1 - 2, 'b1')
    # lampa och knapp
    L.p(x1 - 5, y0 + 3, 's3'); L.p(x1 - 5, y0 + 2, 's4')
    L.r(x1 - 3, y0 + 3, 2, 2, 'r1'); L.p(x1 - 3, y0 + 3, 'r3'); L.p(x1 - 2, y0 + 4, 'r0')


# ------------------------------------------------------------------ A
def forslag_a():
    cv = Canvas(N)
    cv.radial(16, 17, [(11, 'k5'), (14.5, 'k4'), (18, 'k3'), (22, 'k2'), (99, 'k1')], sx=1.1, sy=0.95)
    # golvskugga
    sk = Layer(N)
    for x in range(2, 30): sk.p(x, 30, 'k0')
    for x in range(5, 27): sk.p(x, 31, 'k0')
    cv.put(sk)
    lada = Layer(N); chassi_liggande(lada, 3, 23, 26, 7); lada.outline(); cv.put(lada)
    sk2 = Layer(N); ruta = crt(sk2, 6, 9, 20, 14)
    ansikte(sk2, *ruta, oga_h=3); sk2.outline(); cv.put(sk2)
    m = Layer(N); markis(m, 0, rows=4); m.outline(); cv.put(m)
    g = Layer(N); gnista(g, 28, 12); gnista(g, 3, 14, False); cv.put(g)
    return cv


# ------------------------------------------------------------------ B
def forslag_b():
    cv = Canvas(N)
    # kvällshimmel i band, lila mot mörkt
    cv.radial(16, 30, [(10, 'k5'), (16, 'k4'), (22, 'k3'), (28, 'k2'), (99, 'k1')], sx=1.3)
    st = Layer(N)
    for x, y in [(2, 2), (29, 4), (25, 1), (5, 7)]: st.p(x, y, 'w1')
    cv.put(st)
    # trottoar
    tr = Layer(N)
    tr.r(0, 29, N, 3, 'k3'); tr.hl(0, N - 1, 29, 'k4')
    for x in range(0, N, 6): tr.vl(x, 30, 31, 'k2')
    cv.put(tr)
    # fasaden
    f = Layer(N)
    fx0, fx1, fy0, fy1 = 2, 29, 4, 28
    f.r(fx0, fy0, fx1 - fx0 + 1, fy1 - fy0 + 1, 'u0')
    f.hl(fx0, fx1, fy0, 'u2'); f.hl(fx0, fx1, fy0 + 1, 'u1')    # takfris
    f.vl(fx0, fy0, fy1, 'u1'); f.vl(fx1, fy0 + 1, fy1, 'ux')
    # tegelmönster i fasaden
    for y in range(fy0 + 2, fy1 + 1):
        for x in range(fx0 + 1, fx1):
            if (y % 3 == 0) or ((x + (y // 3) * 3) % 6 == 0 and y % 3 != 0): f.p(x, y, 'ux')
    # skylten: guldram, mörk platta, PC i teal-neon
    sx0, sy0, sx1, sy1 = 7, 6, 24, 13
    f.r(sx0, sy0, sx1 - sx0 + 1, sy1 - sy0 + 1, 'k1')
    f.hl(sx0, sx1, sy0, 'g2'); f.vl(sx0, sy0, sy1, 'g1'); f.vl(sx1, sy0, sy1, 'g0'); f.hl(sx0, sx1, sy1, 'g0')
    f.p(sx0, sy0, 'g3')
    P_ = ['####.', '#...#', '#...#', '####.', '#....', '#....']
    C_ = ['.####', '#....', '#....', '#....', '#....', '.####']
    def glyph(rows, x0, y0):
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch == '#':
                    f.p(x0 + i, y0 + j, 'n2')
    glyph(P_, 10, 7); glyph(C_, 17, 7)
    # neonens glödkant: ljusaste pixeln överst i varje stapel
    for x, y in [(10, 7), (11, 7), (12, 7), (13, 7), (18, 7), (19, 7), (20, 7), (21, 7)]: f.p(x, y, 'n3')
    # skyltfönster med dator
    wx0, wy0, wx1, wy1 = 4, 19, 18, 27
    f.r(wx0, wy0, wx1 - wx0 + 1, wy1 - wy0 + 1, 'g2')
    for y in range(wy0, wy1 + 1):
        for x in range(wx0, wx1 + 1):
            t = (y - wy0) / (wy1 - wy0)
            f.p(x, y, 'g3' if t < 0.25 else 'g2' if t < 0.7 else 'g1')
    f.hl(wx0 - 1, wx1 + 1, wy0 - 1, 'ink'); f.hl(wx0 - 1, wx1 + 1, wy1 + 1, 'ink')
    f.vl(wx0 - 1, wy0, wy1, 'ink'); f.vl(wx1 + 1, wy0, wy1, 'ink')
    # liten PC i fönstret
    f.r(7, 25, 9, 2, 'g0')                 # disken
    f.r(8, 20, 7, 5, 'b2'); f.hl(8, 14, 20, 'b3'); f.vl(14, 20, 24, 'b1')
    f.r(9, 21, 5, 3, 's1'); f.p(10, 22, 's3'); f.p(12, 22, 's3'); f.p(11, 23, 's3')
    f.hl(7, 15, 24, 'ink'); f.hl(8, 14, 24, 'b1')
    # spegling i glaset
    f.p(17, 20, 'g3'); f.p(16, 21, 'g3'); f.p(5, 26, 'g3')
    # dörr
    dx0, dy0, dx1, dy1 = 21, 19, 27, 28
    f.r(dx0, dy0, dx1 - dx0 + 1, dy1 - dy0 + 1, 'r0')
    f.vl(dx0, dy0, dy1, 'r1'); f.hl(dx0, dx1, dy0, 'r1')
    f.r(dx0 + 2, dy0 + 2, 3, 3, 'g2'); f.p(dx0 + 2, dy0 + 2, 'g3')
    f.p(dx1 - 1, dy0 + 6, 'g2')
    f.hl(dx0 - 1, dx1 + 1, dy0 - 1, 'ink'); f.vl(dx0 - 1, dy0, dy1, 'ink'); f.vl(dx1 + 1, dy0, dy1, 'ink')
    f.outline()
    cv.put(f)
    m = Layer(N); markis(m, 14, 1, 30, w=4, rows=2); m.outline(); cv.put(m)
    return cv


# ------------------------------------------------------------------ C
def forslag_c():
    cv = Canvas(N)
    cv.radial(15, 15, [(8, 'n1'), (12, 'n0'), (16, 'u0'), (21, 'ux'), (99, 'k1')], sx=1.1)
    # öppet chassi, sett från sidan (svart plåt, grönt moderkort)
    ch = Layer(N)
    x0, y0, x1, y1 = 4, 3, 23, 28
    ch.r(x0, y0, x1 - x0 + 1, y1 - y0 + 1, 't0')
    ch.hl(x0, x1, y0, 't1'); ch.vl(x0, y0, y1, 't1'); ch.vl(x1, y0, y1, 'k2'); ch.hl(x0, x1, y1, 'k2')
    # moderkort
    ch.r(x0 + 2, y0 + 2, 15, 15, 'p1'); ch.hl(x0 + 2, x0 + 16, y0 + 2, 'p2'); ch.vl(x0 + 2, y0 + 2, y0 + 16, 'p2')
    # processor med kylfläns
    ch.r(x0 + 4, y0 + 4, 5, 5, 't2'); ch.hl(x0 + 4, x0 + 8, y0 + 4, 't3')
    for x in range(x0 + 4, x0 + 9, 2): ch.vl(x, y0 + 5, y0 + 8, 't1')
    # ram-minnen
    for x in (x0 + 11, x0 + 13):
        ch.vl(x, y0 + 3, y0 + 9, 'u2'); ch.vl(x + 1, y0 + 3, y0 + 9, 'u1')
        ch.p(x, y0 + 3, 'u3')
    # grafikkortet: mörk kåpa med röd list och två runda fläktar
    gx0, gy0, gx1, gy1 = x0 + 1, y0 + 12, x0 + 19, y0 + 18
    ch.r(gx0, gy0, gx1 - gx0 + 1, gy1 - gy0 + 1, 'k3')
    ch.hl(gx0, gx1, gy0, 'r2'); ch.hl(gx0, gx1, gy1, 'k1'); ch.vl(gx1, gy0, gy1, 'k1'); ch.vl(gx0, gy0 + 1, gy1, 'k4')
    FL = ['.ooo.', 'obsbo', 'osSso', 'obsbo', '.ooo.']
    for fx in (gx0 + 2, gx0 + 11):
        ch.sprite(fx, gy0 + 1, FL, {'o': 'k1', 'b': 't1', 's': 't0', 'S': 't3'})
    ch.hl(gx0 + 2, gx0 + 7, gy1 + 1, 'g1')   # guldkontakter
    # nätaggregat nere
    ch.r(x0 + 2, y1 - 5, 9, 4, 't1'); ch.hl(x0 + 2, x0 + 10, y1 - 5, 't2')
    for x in range(x0 + 3, x0 + 10, 2): ch.vl(x, y1 - 4, y1 - 2, 't0')
    # kablar
    ch.vl(x0 + 14, y1 - 6, y1 - 2, 'r1'); ch.vl(x0 + 15, y1 - 6, y1 - 2, 'g1'); ch.vl(x0 + 16, y1 - 6, y1 - 2, 'k0')
    ch.outline(); cv.put(ch)
    # skruvmejsel diagonalt över: stålskaft, röd greppkolv med ljus kant
    sm = Layer(N)
    for i in range(7):
        sm.p(16 + i, 16 - i, 't3' if i < 1 else 't2'); sm.p(17 + i, 16 - i, 't1')
    sm.p(15, 17, 't2'); sm.p(15, 16, 't3')
    for i in range(6):
        x, y = 23 + i, 9 - i
        sm.p(x, y, 'r2'); sm.p(x + 1, y, 'r1'); sm.p(x, y + 1, 'r1'); sm.p(x + 1, y + 1, 'r0')
        if i % 2 == 0: sm.p(x + 1, y, 'r3')
    sm.p(22, 10, 'k4'); sm.p(23, 10, 'k3'); sm.p(22, 9, 'k4')
    sm.outline(); cv.put(sm)
    # myntstapel
    mn = Layer(N)
    for k in range(4): mynt(mn, 23, 26 - k * 2)
    mynt(mn, 18, 28)
    mn.outline(); cv.put(mn)
    g = Layer(N); gnista(g, 28, 15); cv.put(g)
    return cv


FORSLAG = {'a': forslag_a, 'b': forslag_b, 'c': forslag_c}

if __name__ == '__main__':
    for k, fn in FORSLAG.items():
        fn().image(32).save(os.path.join(HERE, f'forslag-{k}.png'))
    # valt förslag: A (se ikon-jamforelse.png) → appikonen, RGB utan alfa
    forslag_a().image(32).convert('RGB').save(os.path.join(HERE, 'ikon-1024.png'))
    print('forslag-a/b/c.png + ikon-1024.png skrivna i', HERE)
