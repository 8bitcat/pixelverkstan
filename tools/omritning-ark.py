# Kontaktkarta: python tools/omritning-ark.py <ut.png> <fore|efter|par> id,id,…
import sys
from PIL import Image, ImageDraw
ut, s, ids = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
B = 'tools/out/omritning/'; W, H = 844, 390
f = [(i, x) for i in ids for x in (['fore', 'efter'] if s == 'par' else [s])]
im = Image.new('RGB', (W * 2, (H + 16) * ((len(f) + 1) // 2)), '#222'); d = ImageDraw.Draw(im)
for k, (i, x) in enumerate(f):
    try: a = Image.open(f'{B}{i}-{x}.png').convert('RGB').resize((W, H), Image.LANCZOS)
    except Exception as e: print(i, e); continue
    im.paste(a, ((k % 2) * W, (k // 2) * (H + 16) + 16)); d.text(((k % 2) * W + 4, (k // 2) * (H + 16) + 2), i + ' ' + x, fill='white')
im.save(ut)
