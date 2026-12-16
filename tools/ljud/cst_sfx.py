"""Computer Store Tycoon – ljudeffekter ur riktiga CC0-inspelningar (freesound.org, LJUDVAL 16 dec).

Carl 16 dec: «låt kunderna ha små egna ljud som människor fast som visslar känslorna», «leverans ska påkalla
uppmärksamhet», «ska vara det gamla ljudet från 28.8 modem». Källorna står i tools/ljud/KALLOR.md och hämtas med
fs_sok.py hamta till C:/tmp/cst-ljud/<mapp>/ (råfilerna ligger inte i git).

  python tools/ljud/cst_sfx.py [namn ...]     bygger tools/ljud/ut/<namn>.m4a och skriver mått (I, TP, längd, SNR)
Använder hjälpfunktionerna i D:/GamesProjects/miljoljud/tools/inspelat_slinga.py (ffmpeg, ebur128, högpass, toning).
"""
import json, os, sys
import numpy as np
sys.path.insert(0, "D:/GamesProjects/miljoljud/tools")
import inspelat_slinga as isl  # noqa: E402

KALLA = "C:/tmp/cst-ljud"
UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ut")
SR = isl.SR

# namn: (delar [fil:a-b | 'tyst:s'], LUFS, högpass Hz, korsövertoning s)
SFX = {
    # 28.8-modemet: kopplingston + knappval → svarston 2100 Hz → handskakningen (piiip-krsch) → brus som tonas ut
    "modem-A": (["modem/thearchiveguy99_658932.ogg:0.0-2.9", "modem/thearchiveguy99_658932.ogg:6.2-7.5",
                 "modem/thearchiveguy99_658932.ogg:8.0-14.2", "modem/thearchiveguy99_658932.ogg:17.0-18.4"], -21, 250, 0.06),
    "modem-B": (["modem/wtermini_546450.ogg:0.9-4.0", "modem/wtermini_546450.ogg:10.0-11.5",
                 "modem/wtermini_546450.ogg:12.0-17.2", "modem/wtermini_546450.ogg:23.0-24.6"], -21, 250, 0.06),
    # leveransen: en liten bil tutar två gånger (tut-tut) – påkallar uppmärksamhet utan att vara en lastbil
    "leverans-A": (["tuta/fartmuffin_721413.ogg:0.0-0.82"], -15, 150, 0.0),
    "leverans-B": (["tuta/deleted_user_2104797_164625.ogg:0.12-0.55", "tyst:0.10",
                    "tuta/deleted_user_2104797_164625.ogg:0.12-0.55"], -15, 150, 0.0),
    # nöjd kund: stigande, glad vissling (tre personer)
    "nojd-1": (["vissla/12064988_449469.ogg:0.08-1.10"], -20, 400, 0.0),
    "nojd-2": (["vissla/soundandmelodies_849527.ogg:17.22-18.22"], -20, 400, 0.0),
    "nojd-3": (["vissla/yin_yang_jake007_411879.ogg:0.55-1.45"], -20, 400, 0.0),
    "nojd-4": (["vissla/soundandmelodies_849527.ogg:20.36-21.32"], -20, 400, 0.0),
    # sur kund: fallande, besviken vissling
    "sur-1": (["vissla/splashdust_84327.ogg:0.0-0.93"], -20, 400, 0.0),
    "sur-2": (["vissla/thearbuzikyt_882210.ogg:0.04-1.08"], -20, 400, 0.0),
    "sur-3": (["vissla/thearbuzikyt_882210.ogg:8.66-9.98"], -20, 400, 0.0),
    "sur-4": (["vissla/ldman165_835856.ogg:0.0-0.93"], -20, 400, 0.0),
    # kunden får sin beställning mottagen: kort «fiit!»
    "kund_ja-1": (["vissla/vrymaa_797586.ogg:9.33-9.66"], -23, 400, 0.0),
    "kund_ja-2": (["vissla/vrymaa_797586.ogg:11.08-11.43"], -23, 400, 0.0),
    "kund_ja-3": (["vissla/cressiecres_498167.ogg:0.12-0.60"], -23, 400, 0.0),
    # teknikern är klar med ett bygge: en liten nöjd vissling
    "personal_klar-1": (["vissla/yin_yang_jake007_411879.ogg:3.00-3.96"], -23, 400, 0.0),
    "personal_klar-2": (["vissla/yin_yang_jake007_411879.ogg:5.50-6.47"], -23, 400, 0.0),
}


def del_ljud(d):
    if d.startswith("tyst:"):
        return np.zeros((int(float(d[5:]) * SR), 2))
    f, ab = d.rsplit(":", 1)
    a, b = (float(v) for v in ab.split("-"))
    x, _ = isl.las_orig(os.path.join(KALLA, f))
    bit = x[int(a * SR):int(b * SR)]
    if bit.shape[1] == 1:
        bit = np.repeat(bit, 2, axis=1)
    return bit


def bygg(namn):
    delar, lufs, hp, cf = SFX[namn]
    z = None
    for d in delar:
        bit = isl.tona(del_ljud(d), SR, 0.008, 0.02)
        if z is None:
            z = bit
        elif cf > 0:
            n = int(cf * SR); t = np.linspace(0, np.pi / 2, n)[:, None]
            z = np.concatenate([z[:-n], z[-n:] * np.cos(t) + bit[:n] * np.sin(t), bit[n:]])
        else:
            z = np.concatenate([z, bit])
    z = isl.hogpass(z, hp)
    z = isl.tona(z, SR, 0.01, 0.12 if len(z) < 2 * SR else 0.6)
    pad = np.zeros((int(0.4 * SR), 2))
    e = isl.ebur_x(np.concatenate([pad, z, pad]), "cst")
    z = z * 10 ** ((lufs - e["I"]) / 20)
    os.makedirs(UT, exist_ok=True)
    ut = os.path.join(UT, namn + ".m4a")
    for _ in range(4):
        wav = isl.skriv_f32(os.path.join(isl.TMP, "cst.wav"), z)
        isl.sh(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "aac", "-b:a", "128k", "-ar", str(SR), "-ac", "2", ut])
        e = isl.ebur(ut)
        if e["TP"] < -1.0:
            break
        z = z * 10 ** ((-1.5 - e["TP"]) / 20)
    # SNR: starkaste 50 ms mot de tystaste 10 % (brus/rum i klippet)
    y = isl.las(ut).mean(axis=1); n = int(0.05 * SR)
    r = np.array([np.sqrt(np.mean(y[i:i + n] ** 2)) + 1e-9 for i in range(0, len(y) - n, n)])
    snr = 20 * np.log10(r.max() / np.percentile(r, 10))
    rad = {"namn": namn, "sek": round(len(y) / SR, 2), "I": e["I"], "TP": e["TP"], "snr": round(float(snr), 1)}
    print(json.dumps(rad, ensure_ascii=False), flush=True)
    return rad


if __name__ == "__main__":
    for n in (sys.argv[1:] or SFX):
        bygg(n)
