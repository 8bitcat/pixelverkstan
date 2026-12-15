# Prestationsbilderna för Game Center (1024×1024 PNG utan alfa) i Computer Store Tycoons pixelstil: mörk butiksnatt,
# cyan ram (spelets accent #7ee8fa) och en pixelsymbol per prestation, ritad på ett rutnät 32×32 och förstorad ×32.
# Ingen text, så samma bild passar båda språken; siffror ritas med ett eget pixeltypsnitt 3×5. Mönster: imperium.
#   python app/tools/gamecenter-bilder.py      → app/store/gamecenter/<id>.png (id = sista delen av vendorIdentifier)
import os
from PIL import Image, ImageDraw

UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'store', 'gamecenter')
N, S = 32, 32
BG, PANEL, CYAN, MORK = (10, 12, 24), (24, 30, 52), (126, 232, 250), (40, 90, 110)
GUL, VIT, ROD, GRON, BLA, BRUN, GRA, LILA, HUD = (255, 214, 90), (240, 240, 232), (226, 59, 74), (80, 200, 110), (70, 140, 230), (140, 90, 50), (150, 160, 175), (181, 140, 255), (240, 190, 150)

SIFFROR = {
    '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'], '4': ['101', '101', '111', '001', '001'], '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'],
}


def ny():
    im = Image.new('RGB', (N, N), BG)
    d = ImageDraw.Draw(im)
    d.rectangle([1, 1, 30, 30], fill=CYAN)
    d.rectangle([2, 2, 29, 29], fill=MORK)
    d.rectangle([3, 3, 28, 28], fill=PANEL)
    for x, y in [(1, 1), (30, 1), (1, 30), (30, 30)]:
        im.putpixel((x, y), BG)
    return im, d


def ruta(d, x, y, w, h, f):
    if w > 0 and h > 0:
        d.rectangle([x, y, x + w - 1, y + h - 1], fill=f)


def tal(d, text, x, y, f=VIT):
    for c in text:
        for r, rad in enumerate(SIFFROR[c]):
            for k, b in enumerate(rad):
                if b == '1':
                    ruta(d, x + k, y + r, 1, 1, f)
        x += 4


def gubbe(d, x, y, troja=BLA):
    ruta(d, x + 1, y, 4, 4, HUD)          # huvud
    ruta(d, x + 1, y, 4, 1, BRUN)         # hår
    ruta(d, x, y + 4, 6, 5, troja)        # kropp
    ruta(d, x + 1, y + 9, 1, 3, GRA)      # ben
    ruta(d, x + 4, y + 9, 1, 3, GRA)


def butik(d, x, y, w, h, tak=ROD):
    ruta(d, x, y + 3, w, h - 3, (200, 190, 170))
    ruta(d, x - 1, y, w + 2, 3, tak)
    ruta(d, x + 2, y + 6, 4, h - 6, BRUN)                 # dörr
    for wx in range(x + 8, x + w - 3, 5):
        ruta(d, wx, y + 6, 3, 3, CYAN)                    # fönster


def pokal(d, x=10, y=8, f=GUL):
    ruta(d, x, y, 12, 2, f)
    ruta(d, x + 1, y + 2, 10, 5, f)
    ruta(d, x + 3, y + 7, 6, 2, f)
    ruta(d, x - 2, y + 1, 2, 4, f); ruta(d, x + 12, y + 1, 2, 4, f)
    ruta(d, x + 5, y + 9, 2, 3, f)
    ruta(d, x + 2, y + 12, 8, 2, BRUN)


def stjarna(d, cx, cy, f=GUL):
    ruta(d, cx - 1, cy - 4, 2, 9, f)
    ruta(d, cx - 4, cy - 1, 9, 2, f)
    ruta(d, cx - 2, cy - 2, 5, 5, f)


def robot(d, x=9, y=7):
    ruta(d, x + 6, y, 1, 3, GRA); ruta(d, x + 5, y - 1, 3, 1, ROD)   # antenn
    ruta(d, x, y + 3, 13, 9, (168, 178, 190))                        # huvud
    ruta(d, x + 2, y + 5, 9, 3, (30, 40, 50))                        # visir
    ruta(d, x + 3, y + 6, 2, 1, CYAN); ruta(d, x + 8, y + 6, 2, 1, CYAN)
    ruta(d, x + 4, y + 9, 5, 1, (90, 100, 110))                      # mun
    ruta(d, x + 1, y + 12, 11, 5, (95, 107, 120))                    # kropp
    ruta(d, x + 5, y + 13, 3, 2, CYAN)                               # lampa


BILDER = {}
def bild(namn):
    def reg(fn):
        BILDER[namn] = fn
        return fn
    return reg


@bild('forsta_kunden')
def _(d):
    ruta(d, 6, 18, 20, 3, BRUN)                           # disk
    gubbe(d, 13, 6, GRON)
    ruta(d, 20, 15, 4, 3, CYAN)                           # kassa


@bild('kunder_100')
def _(d):
    gubbe(d, 5, 5, GRON); gubbe(d, 13, 5, BLA); gubbe(d, 21, 5, ROD)
    tal(d, '100', 10, 21, GUL)


@bild('kunder_1000')
def _(d):
    for i, f in enumerate([GRON, BLA, ROD, LILA]):
        gubbe(d, 4 + i * 6, 4 + (i % 2) * 2, f)
    tal(d, '1000', 8, 21, GUL)


@bild('ur_kallaren')
def _(d):
    for i in range(5):                                    # trappa upp
        ruta(d, 6 + i * 4, 24 - i * 3, 4, 3 + i * 3, GRA)
    gubbe(d, 21, 4, GRON)


@bild('megastore')
def _(d):
    butik(d, 5, 8, 22, 17, BLA)
    ruta(d, 8, 5, 16, 2, CYAN)


@bild('imperiet')
def _(d):
    butik(d, 4, 13, 24, 13, LILA)
    ruta(d, 10, 8, 12, 5, (200, 190, 170)); ruta(d, 12, 10, 2, 2, CYAN); ruta(d, 18, 10, 2, 2, CYAN)
    ruta(d, 11, 6, 10, 2, GUL); ruta(d, 11, 4, 1, 2, GUL); ruta(d, 15, 4, 2, 2, GUL); ruta(d, 20, 4, 1, 2, GUL)


@bild('artionde')
def _(d):
    pokal(d)
    ruta(d, 14, 11, 4, 2, BRUN)


@bild('alla_artionden')
def _(d):
    pokal(d, 10, 6, GUL)
    tal(d, '6', 14, 22, CYAN)


@bild('ar_2000')
def _(d):
    ruta(d, 6, 6, 20, 14, (220, 215, 200))                # skärm
    ruta(d, 8, 8, 16, 10, BLA)
    tal(d, '2000', 8, 10, VIT)
    ruta(d, 13, 20, 6, 2, GRA); ruta(d, 9, 22, 14, 2, GRA)
    ruta(d, 22, 24, 3, 3, ROD)                            # buggen


@bild('framtiden')
def _(d):
    ruta(d, 9, 13, 14, 4, GRA)                            # UFO
    ruta(d, 12, 9, 8, 4, CYAN)
    for x in (10, 15, 20):
        ruta(d, x, 15, 2, 1, GUL)
    for i in range(4):
        ruta(d, 13 - i, 18 + i * 2, 6 + i * 2, 1, (90, 200, 220))   # ljuskägla
    stjarna(d, 8, 8, VIT); stjarna(d, 23, 23, LILA)


@bild('ar_2036')
def _(d):
    ruta(d, 7, 5, 18, 3, BRUN); ruta(d, 7, 24, 18, 3, BRUN)        # timglas
    for i in range(7):
        ruta(d, 9 + i, 8 + i, 14 - i * 2, 1, CYAN)
        ruta(d, 9 + i, 23 - i, 14 - i * 2, 1, CYAN)
    ruta(d, 12, 19, 8, 3, GUL)


@bild('robot')
def _(d):
    robot(d)


@bild('samlingen')
def _(d):
    for i, f in enumerate([CYAN, LILA, GRON, GUL, ROD, BLA, VIT, (255, 154, 77), GRA]):
        x, y = 6 + (i % 3) * 7, 6 + (i // 3) * 7
        ruta(d, x, y, 6, 6, MORK); ruta(d, x + 1, y + 1, 4, 4, f)


@bild('legend')
def _(d):
    stjarna(d, 16, 13, GUL)
    stjarna(d, 8, 21, CYAN); stjarna(d, 24, 21, CYAN)
    ruta(d, 10, 25, 12, 2, GUL)


@bild('miljonar')
def _(d):
    for i in range(5):
        ruta(d, 7, 22 - i * 3, 10, 3, GUL); ruta(d, 7, 22 - i * 3, 10, 1, (200, 160, 40))
    for i in range(3):
        ruta(d, 18, 22 - i * 3, 9, 3, GRON); ruta(d, 18, 22 - i * 3, 9, 1, (40, 140, 70))
    tal(d, '1', 20, 5, VIT)


@bild('svit_7')
def _(d):
    ruta(d, 7, 7, 18, 18, VIT)                            # kalender
    ruta(d, 7, 7, 18, 4, ROD)
    ruta(d, 10, 5, 2, 4, GRA); ruta(d, 20, 5, 2, 4, GRA)
    tal(d, '7', 15, 15, (30, 30, 40))



# ---- 1.2 Utmaningarna (docs/UTMANINGAR.md, E5) ----
def flagga(d, x=8, y=5):
    ruta(d, x, y, 1, 21, GRA)                                     # stången
    for r in range(4):
        for k in range(6):
            ruta(d, x + 1 + k * 2, y + r * 2, 2, 2, VIT if (r + k) % 2 == 0 else (30, 30, 40))


def medalj(d, cx, cy, f=GUL):
    ruta(d, cx - 4, cy - 10, 3, 6, ROD); ruta(d, cx + 1, cy - 10, 3, 6, BLA)   # bandet
    ruta(d, cx - 3, cy - 4, 7, 7, f); ruta(d, cx - 4, cy - 3, 9, 5, f)
    ruta(d, cx - 2, cy - 3, 2, 2, VIT)


@bild('utm_forsta')
def _(d):
    flagga(d)
    ruta(d, 6, 25, 20, 2, BRUN)


@bild('utm_guld')
def _(d):
    medalj(d, 16, 17, GUL)
    stjarna(d, 8, 24, CYAN); stjarna(d, 24, 24, CYAN)


@bild('utm_alla')
def _(d):
    for i, f in enumerate([(205, 127, 50), (192, 200, 210), GUL] * 4):
        x, y = 6 + (i % 4) * 6, 6 + (i // 4) * 7
        ruta(d, x, y, 4, 4, f); ruta(d, x + 1, y + 1, 1, 1, VIT)
    ruta(d, 6, 26, 21, 1, GUL)


@bild('utm_36')
def _(d):
    stjarna(d, 9, 10, GUL); stjarna(d, 22, 10, GUL); stjarna(d, 16, 16, GUL)
    tal(d, '36', 12, 23, CYAN)


@bild('utm_legend')
def _(d):
    gubbe(d, 13, 9, GUL)
    ruta(d, 13, 8, 6, 1, GRON); ruta(d, 12, 9, 1, 1, GRON); ruta(d, 19, 9, 1, 1, GRON)   # lagerkransen
    stjarna(d, 8, 8, CYAN); stjarna(d, 24, 8, CYAN)
    ruta(d, 8, 23, 16, 2, BRUN)


def main():
    os.makedirs(UT, exist_ok=True)
    for namn, fn in BILDER.items():
        im, d = ny()
        fn(d)
        im.resize((N * S, N * S), Image.NEAREST).save(os.path.join(UT, namn + '.png'))
    print(f'{len(BILDER)} bilder i {os.path.abspath(UT)}')


if __name__ == '__main__':
    main()
