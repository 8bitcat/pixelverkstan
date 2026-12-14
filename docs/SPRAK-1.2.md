# 1.2: Computer Store Tycoon på 15 språk, och inga riktiga märkesnamn i appens filer

Beslut 2026-12-14: Kontrolltornet (grundregel 0, Carl 7 dec: «Gör spelet på alla 15 språk som vi brukar göra»).
Inskick med AFTER_APPROVAL när 1.1 är godkänd.

## Språken

Vi använder Imperiums 15 språk med ett byte, **japanska i stället för arabiska** (beslut 2026-12-14, se BESLUT.md):

sv, en, es (es-ES + es-MX), de, fr, it, pt (pt-BR), pl, nl, nb (no), da, tr, id, vi, ja.

## Hur mycket det är

- 3 507 nycklar och cirka 110 000 tecken svensk källtext per språk.
- 13 nya språk ger cirka 1,4 miljoner tecken översättning.

## Steg

1. **Språkstödet** (`js/core/i18n.js`)
   - `LANGS` får alla 15 språk med locale, tusentals- och decimaltecken. Valutan är fortfarande kronor, se beslutet i i18n.js.
   - Enhetens språk väljer rätt språk.
   - Saknas en översättning i ett nytt språk visas engelskan, inte svenskan.
   - Ett språk är `klar` först när det är översatt. Innan dess syns det inte i språkvalet och nås bara med `?lang=xx`.
   - Stödet för höger–vänster (`rtl`) finns kvar i i18n.js, men inget av de 15 språken använder det.
   - **Klart 2026-12-14:**
     - `LANGS` har de 15 språken.
     - Engelskan är reserv.
     - Enhetens språk väljs, och no/nn ger norska.
     - Språkvalet listar de klara språken.
     - Alla 13 nya språk har tomma ordböcker (`js/i18n/<språk>/`).
     - `tools/sprak-prov.mjs` provar språken med skärmbilder.
2. **Typsnitten** (klart 2026-12-14)
   - **HTML:**
     - VT323 täcker redan latin-ext och vietnamesiska, och Jersey 10 faller tillbaka på VT323.
     - Japanskan får DotGothic16 (pixelstil, OFL), som ligger lokalt i `assets/fonts/` för både webben och appen.
     - Typsnittet är nedbantat till kana, CJK och helbredd, 419 kB, och laddas bara när japanska tecken visas.
     - `size-adjust: 66%` ger samma höjd som den latinska texten.
     - Etiketterna i HUD:en får radbrytas på japanska.
   - **Canvas:** `FONT`/`HEAD` och alla typsnittsrader har DotGothic16 som reserv. Typsnittet laddas direkt på japanska.
   - **Pixelskyltarna** (`floor-pix.js`, `pixfont.js`):
     - Accenterna byggs ur Unicodes uppdelning, alltså grundbokstaven med accenten ovanför (É Ü Ñ Ş Ő Ấ). Accenter under bokstaven ritas inte.
     - Æ blir AE, Œ blir OE, Ł blir L och ß blir SS. Ø, parenteser, ¿ och ¡ har egna glyfer.
     - På japanska visar skyltarna engelska: `skylt()` i i18n.js slår upp den engelska texten baklänges. Det som ändå är japanska ritas med DotGothic16.
   - **Skrivregel för den japanska översättningen:** HUD-knapparna får ha högst 4 tecken i helbredd (キャリア, スタッフ).
   - Bevis: `node tools/sprak-prov.mjs <url> ja de en sv` är grön. Skärmbilden finns i `tools/out/sprak-ja-start.png`.
3. **Översättningen** sker i paket, som i Imperium (`imperium/app/tools/i18n-paket.mjs`, ordlista per språk först).
   - Paket 00 (kärnan) översätts först och ger språkets ordlista. Sedan karna, butik, delar och framtid-*.
   - Agenter eller ett workflow, ett språk eller paket per agent.
   - Körs efter 18 dec kl. 22. Varför väntan:
     - Kontots veckogräns för användning är nådd. Agenterna i 1.1 stoppades av den.
     - 13 språk × cirka 3 560 nycklar (`i18n-lista --lang de` säger «saknas» 1 100 + 2 074 + 388) får inte plats före dess.
     - Arbetet har alltså inte fastnat.
     - Fram till dess görs det som inte kräver översättning: typsnitt, pixelglyfer och märkesnamnen.
   - **Verktyget är klart (2026-12-14):** `tools/i18n-paket.mjs ut|in|kolla <språk>`. Översättarnas uppdrag och regler står i
     `tools/i18n/UPPDRAG.md`. Det blir 10 paket per språk, cirka 10–12 000 tecken svenska vardera. `in` stoppar rader där
     platshållare, taggar eller emoji skiljer sig, rader som är tomma och rader med riktiga varumärken.
   - Kontroll per språk:
     - `node tools/i18n-lista.mjs --lang <id>` ska ge «saknas 0».
     - Platshållarna `{0}` ska vara kvar.
     - Inga riktiga märken i texterna.
4. **Speltest** på två språk med skärmbilder (de och ja), plus `tools/framtid.mjs` och `tools/app-test.mjs` per språk.
5. **App Store**
   - Namn, undertitel, beskrivning, nyckelord, kampanjtext och What's New på alla 15 språk (asc-app.mjs: LOC och textfilerna).
   - Köpen (`app/iap/sprak.json`), Game Center (asc-gamecenter.mjs LOC) och eventet.
   - Skärmbilder per språk.

## Märkesnamnen (APPLE-FEL 2.3.10, tornet 12-14)

- **Varför ett sök-och-ersätt i `app/www` inte räcker:**
  - Spelet parodierar redan allt som visas, när det kör (`js/shops/dator/parodi.js`). `tools/parodi.mjs` hittar inga riktiga märken bland 27 614 texter i appläget.
  - Logiken läser de riktiga namnen (`p.ekta`, kompatibilitet och id:n). Byter man ut dem i filerna går spelet sönder.
- **Hur det gjordes (2026-12-14):** `app/build.mjs` byter de ord som inskickskoll letar efter mot spelets egna parodinamn ur `parodi.js` (Nintendo → Nintenda, PlayStation → PlayStasion, Mario → Marco …).
  - Bytet görs i hela kopian `app/www` på en gång: kod, data, ordböcker och kommentarer.
  - Det är samma byte överallt. En nyckel i koden och samma nyckel i ordboken förblir därför lika, och konsolreparationens «Sony PlayStation» pekar fortfarande på konsolen med samma namn.
  - Bytet skiljer på stora och små bokstäver. Logikens id:n är gemener (`k-playstation`, `nintendo`) och lämnas orörda.
  - Ingen logik jämför med märket skrivet med stor bokstav, och inget reguljärt uttryck letar efter dem (genomsökt 12-14).
  - Spelaren ser ingen skillnad, för det är samma parodinamn som spelet redan visade.
  - Bygget stoppar om något av orden står kvar. Webben behåller de riktiga namnen.
  - `Marvell` innehöll «Marvel». Parodin heter nu `Marwel`.
