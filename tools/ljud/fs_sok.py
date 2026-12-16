"""Sök CC0-ljud på freesound.org (söksidan, ingen nyckel) och hämta HQ-förhandslyssningar.

  python tools/ljud/fs_sok.py sok "dial up modem" [sidor]      -> id, upphov, längd, titel (bara CC0-filtret)
  python tools/ljud/fs_sok.py hamta <mapp> <id> [<id> ...]     -> <mapp>/<upphov>_<id>.ogg (HQ) + licenskoll på ljudsidan
Licensen kontrolleras på ljudsidan (måste vara Creative Commons 0) innan filen sparas.
"""
import html, json, os, re, sys, urllib.parse, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (ljudverktyg)"}
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()


def sok(q, sidor=1):
    ut = []
    for s in range(1, sidor + 1):
        url = "https://freesound.org/search/?" + urllib.parse.urlencode(
            {"q": q, "f": 'license:"Creative Commons 0"', "page": s})
        t = get(url).decode("utf-8", "replace")
        for blk in t.split('data-sound-id="')[1:]:
            sid = blk.split('"', 1)[0]
            m = re.search(r'data-mp3="([^"]+)"', blk)
            ti = re.search(r'data-title="([^"]*)"', blk)
            du = re.search(r'data-duration="([^"]*)"', blk)
            up = re.search(r'/people/([^/]+)/sounds/' + sid, blk)
            if not m:
                continue
            r = {"id": sid, "upphov": up.group(1) if up else "?", "titel": html.unescape(ti.group(1)) if ti else "",
                 "sek": round(float(du.group(1)), 1) if du else None}
            if r not in ut:
                ut.append(r)
    return ut


def hamta(mapp, sid):
    os.makedirs(mapp, exist_ok=True)
    t = get(f"https://freesound.org/s/{sid}/").decode("utf-8", "replace")
    lic = "CC0" if re.search(r"Creative Commons 0|publicdomain/zero", t) else None
    if not lic:
        print(f"{sid}: INTE CC0 – hoppar över"); return None
    m = re.search(r'https://cdn\.freesound\.org/previews/\d+/\d+_\d+-lq\.ogg', t)
    up = re.search(r'/people/([^/]+)/sounds/' + sid, t)
    ti = re.search(r'<title>([^<]*)</title>', t)
    hq = m.group(0).replace("-lq.ogg", "-hq.ogg")
    namn = f"{(up.group(1) if up else 'x').lower()}_{sid}.ogg"
    with open(os.path.join(mapp, namn), "wb") as f:
        f.write(get(hq))
    info = {"id": sid, "fil": namn, "upphov": up.group(1) if up else "?", "titel": html.unescape(ti.group(1)).strip() if ti else "",
            "licens": "CC0 1.0", "lank": f"https://freesound.org/people/{up.group(1) if up else 'x'}/sounds/{sid}/", "hq": hq}
    print(json.dumps(info, ensure_ascii=False))
    return info


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "sok":
        for r in sok(a[1], int(a[2]) if len(a) > 2 else 1):
            print(f'{r["id"]:>7} {r["sek"]!s:>6}s {r["upphov"][:18]:18} {r["titel"][:70]}')
    elif a[0] == "hamta":
        for sid in a[2:]:
            hamta(a[1], sid)
