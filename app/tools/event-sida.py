# Detaljsidan till App Store-händelsen (1080×1920 JPEG): två liggande skärmbilder ur spelet (_butik.png överst,
# _samling.png under) på spelets mörka bakgrund. Anropas av app/tools/event-snap.mjs med mappen för ett språk.
import os
import sys
from PIL import Image

d = sys.argv[1]
W, H, BG = 1080, 1920, (14, 16, 30)
ut = Image.new('RGB', (W, H), BG)
bilder = []
for namn in ('_butik.png', '_samling.png'):
    im = Image.open(os.path.join(d, namn)).convert('RGB')
    bilder.append(im.resize((W, round(im.height * W / im.width)), Image.LANCZOS))
GAP = 90
y = (H - sum(b.height for b in bilder) - GAP) // 2   # mitt på sidan
for im in bilder:
    ut.paste(im, (0, y))
    y += im.height + GAP
ut.save(os.path.join(d, 'sida.jpg'), quality=92)
