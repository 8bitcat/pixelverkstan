# Jämförelsebild: de tre förslagen i 60, 120 och 180 px på en mörk och en ljus «hemskärm»,
# nedskalade som iOS gör (utjämnat från 1024) och med iOS-hörnen (≈22 % radie).
#   python marknad/ikon/jamfor.py  →  marknad/ikon/ikon-jamforelse.png
import os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, 'typsnitt', 'VT323-Regular.ttf')

SIZES = [60, 120, 180]
NAMN = {'a': 'A  Beige PC + markis', 'b': 'B  Butiksfasad «PC»', 'c': 'C  Öppet chassi + mynt'}

def ios(im, s):
    ik = im.resize((s, s), Image.LANCZOS).convert('RGBA')
    k = 4
    m = Image.new('L', (s * k, s * k), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, s * k - 1, s * k - 1], radius=int(s * k * 0.225), fill=255)
    ik.putalpha(m.resize((s, s), Image.LANCZOS))
    return ik

def bakgrund(w, hgt, mork):
    bg = Image.new('RGB', (w, hgt))
    d = ImageDraw.Draw(bg)
    a, b = ((22, 24, 40), (52, 36, 70)) if mork else ((214, 226, 240), (246, 236, 228))
    for y in range(hgt):
        t = y / hgt
        d.line([(0, y), (w, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)))
    return bg

def main():
    keys = sys.argv[1:] or ['a', 'b', 'c']
    ims = {k: Image.open(os.path.join(HERE, f'forslag-{k}.png')).convert('RGB') for k in keys}
    pad, gap = 40, 36
    colw = sum(SIZES) + gap * (len(SIZES) - 1)
    W = max(pad * 2 + 330 + colw, 1180)
    rowh = max(SIZES) + 70
    H = 70 + 2 * (rowh * len(keys) + 30)
    out = Image.new('RGB', (W, H), (12, 12, 16))
    f = ImageFont.truetype(FONT, 30); fs = ImageFont.truetype(FONT, 22)
    d = ImageDraw.Draw(out)
    d.text((pad, 18), 'Computer Store Tycoon – ikonförslag i hemskärmsstorlek (60 / 120 / 180 px)', font=f, fill=(240, 235, 224))
    y = 70
    for mork in (True, False):
        blk = bakgrund(W, rowh * len(keys) + 20, mork)
        out.paste(blk, (0, y))
        ink = (240, 235, 224) if mork else (23, 21, 26)
        d = ImageDraw.Draw(out)
        yy = y + 20
        for k in keys:
            d.text((pad, yy + max(SIZES) // 2 - 14), NAMN[k], font=f, fill=ink)
            x = pad + 330
            for s in SIZES:
                ik = ios(ims[k], s)
                out.paste(ik, (x, yy + (max(SIZES) - s)), ik)
                lbl = 'Computer Sto…' if s == 60 else f'{s} px'
                d.text((x + s // 2, yy + max(SIZES) + 8), lbl, font=fs, fill=ink, anchor='mt')
                x += s + gap
            yy += rowh
        y += rowh * len(keys) + 30
    out.save(os.path.join(HERE, 'ikon-jamforelse.png'))
    print('ikon-jamforelse.png')

if __name__ == '__main__':
    main()
