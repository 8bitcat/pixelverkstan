# Hämtar ikonerna till «Fler spel från 8bitcat» (js/core/flerspel.js) ur App Store:
# artworkUrl512 från itunes.apple.com/lookup, nedskalad till 144 px, sparad som assets/flerspel/<id>.jpg.
#   python tools/flerspel-hamta.py            (alla id:n i FLERSPEL-listan i js/core/flerspel.js)
import io, json, re, sys, urllib.request
from pathlib import Path
from PIL import Image

ROT = Path(__file__).resolve().parent.parent
UT = ROT / 'assets' / 'flerspel'
UT.mkdir(parents=True, exist_ok=True)
ids = re.findall(r"id: '(\d{9,})'", (ROT / 'js' / 'core' / 'flerspel.js').read_text(encoding='utf-8'))
if not ids:
    sys.exit('hittade inga id:n i js/core/flerspel.js')
def hamta(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'flerspel-ikoner'}), timeout=30) as r:
        return r.read()
for i in ids:
    d = json.loads(hamta(f'https://itunes.apple.com/lookup?id={i}&country=se'))
    if not d.get('results'):
        d = json.loads(hamta(f'https://itunes.apple.com/lookup?id={i}'))
    r = (d.get('results') or [None])[0]
    if not r:
        print('SAKNAS', i); continue
    img = Image.open(io.BytesIO(hamta(r['artworkUrl512']))).convert('RGB').resize((144, 144), Image.LANCZOS)
    img.save(UT / f'{i}.jpg', quality=88)
    print('OK', i, r.get('trackName'))
