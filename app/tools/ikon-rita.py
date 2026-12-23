# Appikonen och startbilden (omritningen 2026-12-23): samma motiv som förut – den glada datorn under butikens markis –
# med fyra gånger så många bildpunkter (64 × 64 i stället för 32 × 32), varm palett, ljus uppifrån vänster och konturer i
# grannfärgens mörka ton i stället för svart. Förstoras ×16 utan utjämning till 1024 × 1024 utan alfa.
#   python app/tools/ikon-rita.py     → AppIcon-512@2x.png, splash-*.png och app/store/ikon/ikon-1024.png
import math, os
from PIL import Image

ROT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
XC = os.path.join(ROT, 'ios', 'App', 'App', 'Assets.xcassets')
N = 64
h = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
im = Image.new('RGB', (N, N), h('#5a3474'))


def p(x, y, c):
    if 0 <= x < N and 0 <= y < N: im.putpixel((x, y), h(c) if isinstance(c, str) else c)
def r(x, y, w, hh, c):
    for j in range(hh):
        for i in range(w): p(x + i, y + j, c)
def mix(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def dim(x, y, c, t): p(x, y, mix(im.getpixel((x, y)), h(c), t)) if 0 <= x < N and 0 <= y < N else None


# bakgrund: varmt sken bakom datorn i fyra steg, trägolv längst ner
B = ['#8c4c8c', '#74407f', '#5e3572', '#482a60']
for y in range(N):
    for x in range(N):
        d = math.hypot((x - 31.5) / 1.02, y - 34) + ((x + y) % 2) * 1.6
        p(x, y, B[0] if d < 19 else B[1] if d < 26 else B[2] if d < 33 else B[3])
for y in range(56, N):
    for x in range(N): p(x, y, '#e0a468' if y == 56 else '#7c4630' if y in (60,) or (x + (y > 60) * 9) % 21 == 0 else '#b06c40' if y < 60 else '#9c5c38')

# markis: röda och gräddvita våder med veck, volang i bågar och skugga på väggen
for k in range(8):
    x0 = k * 8
    c = ['#f07060', '#dc4840', '#b83440', '#982c38'] if k % 2 == 0 else ['#fffaf0', '#fcf0dc', '#ecd8bc', '#d4b898']
    for x in range(8):
        t = c[0] if x == 1 else c[2] if x == 6 else c[3] if x == 7 else c[1]
        for y in range(12): p(x0 + x, y, t)
        if x == 0: r(x0, 0, 1, 12, c[1])
        p(x0 + x, 0, c[3]); p(x0 + x, 1, c[2])
        djup = [0, 2, 3, 4, 4, 3, 2, 0][x]
        p(x0 + x, 12, c[3])
        for y in range(13, 13 + djup): p(x0 + x, y, c[2] if x > 4 else c[1])
        p(x0 + x, 13 + djup, '#5c2030' if k % 2 == 0 else '#8c6458')
        for y in range(14 + djup, 17 + djup): dim(x0 + x, y, '#24102c', 0.35)

# datorn: skärm (bildrör) och låda, beige ramp
L, M1, S, D, K = '#fff4d8', '#ecdcb8', '#ccb48c', '#a48864', '#4c3030'
r(12, 21, 40, 28, K); r(13, 20, 38, 30, K)                              # kontur, rundade hörn
r(13, 21, 38, 28, M1); r(13, 21, 38, 2, L); r(13, 21, 2, 28, L); r(49, 22, 2, 27, S); r(13, 47, 38, 2, S)
r(16, 24, 32, 21, '#6c5058'); r(17, 24, 30, 1, '#503840'); r(16, 44, 32, 1, L)   # nedsänkt ram
G = ['#0c3c34', '#125446', '#187058']
for y in range(26, 43):
    for x in range(18, 46):
        hx = min(x - 18, 45 - x); hy = min(y - 26, 42 - y)
        if hx + hy < 2: continue
        d = math.hypot((x - 31.5) / 1.5, y - 34)
        p(x, y, G[2] if d < 6 else G[1] if d < 9.5 else G[0])
for x in range(18, 46):
    for y in range(27, 43, 2):
        if min(x - 18, 45 - x) + min(y - 26, 42 - y) >= 2: dim(x, y, '#04201c', 0.13)
# ansiktet
for ex in (24, 36): r(ex, 29, 4, 6, '#6cf08c'); r(ex, 29, 4, 1, '#c8ffc8'); r(ex, 29, 1, 5, '#c8ffc8'); r(ex + 3, 30, 1, 5, '#3cc070')
for x, y in [(22, 36), (23, 37), (24, 38), (39, 38), (40, 37), (41, 36)]: r(x, y, 2 if x not in (22, 41) else 1, 2, '#6cf08c')
r(25, 39, 14, 1, '#c8ffc8'); r(26, 40, 12, 1, '#6cf08c')
for x, y in [(20, 36), (42, 36)]: r(x, y, 2, 1, '#f49cac')
for i in range(5): dim(20 + i, 31 - i, '#ffffff', 0.4); dim(21 + i, 31 - i, '#ffffff', 0.25)      # glans
r(45, 46, 3, 1, '#58e07c'); r(17, 46, 6, 1, D)
# lådan
r(6, 50, 52, 9, K); r(7, 49, 50, 11, K)
r(7, 50, 50, 9, M1); r(7, 50, 50, 1, L); r(7, 50, 1, 9, L); r(56, 51, 1, 8, S); r(7, 57, 50, 2, S)
r(11, 52, 18, 3, '#3c2c34'); r(11, 55, 18, 1, L); r(18, 53, 4, 1, D); r(12, 56, 3, 1, '#58e07c')       # diskettstationen
for x in range(33, 43, 3): r(x, 52, 1, 4, D); r(x + 1, 52, 1, 4, L)
r(45, 52, 3, 2, '#58e07c'); p(45, 52, '#d0ffd0')
r(50, 51, 5, 5, '#982c38'); r(50, 51, 4, 4, '#dc4840'); r(50, 51, 3, 1, '#ffa088')
# skugga under
for x in range(5, 60): p(x, 60, '#5c3026'); p(x, 61, mix(h('#9c5c38'), h('#4c2824'), 0.5) if 7 < x < 57 else im.getpixel((x, 61)))


def stjarna(x, y, s=3):
    for i in range(1, s + 1):
        c = '#fff0a0' if i == 1 else '#f8cc48' if i < s else '#d89438'
        for dx, dy in ((i, 0), (-i, 0), (0, i), (0, -i)): p(x + dx, y + dy, c)
    p(x, y, '#ffffff')
stjarna(57, 25, 4); stjarna(6, 29, 3); stjarna(56, 39, 2); stjarna(8, 41, 1)

ut = im.resize((1024, 1024), Image.NEAREST)
ut.save(os.path.join(XC, 'AppIcon.appiconset', 'AppIcon-512@2x.png'))
os.makedirs(os.path.join(ROT, 'store', 'ikon'), exist_ok=True)
ut.save(os.path.join(ROT, 'store', 'ikon', 'ikon-1024.png'))

# startbilden: loggan på startskärmens kvällshimmel (samma färg som #menu.app-meny)
sp = Image.new('RGB', (2732, 2732), h('#3c2450'))
lo = Image.open(os.path.join(ROT, '..', 'assets', 'app', 'logga.png')).convert('RGBA')
b = 1170
lo = lo.resize((b, round(lo.height * b / lo.width)), Image.NEAREST)
sp.paste(lo, ((2732 - b) // 2, (2732 - lo.height) // 2), lo)
for n in ('', '-1', '-2'): sp.save(os.path.join(XC, 'Splash.imageset', f'splash-2732x2732{n}.png'))
print('ikon och startbild klara')
