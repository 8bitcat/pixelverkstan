# Överlämning – Computer Store Tycoon (2026-12-15)

Läs detta först. Den här mappen är ett eget git-repo. Grenen `app` är arbetsgrenen och är **inte pushad**. App Store-id:t
är 6846566603 och bundle-id:t `io.eightbitcat.computerstoretycoon`.

## Läget nu

- **1.1 «Framtiden» (bygge 5) väntar på App Review** (WAITING_FOR_REVIEW).
  - Inskickad 2026-12-14 kl. 22:45, inskick 4bb283c6, AFTER_APPROVAL.
  - I samma inskick ligger tre nya köp: framtidspaket 39 kr, robotpaket 39 kr och «Välkomstpaketet» (`startpaket`) 29 kr.
  - Där ligger också Game Center (16 prestationer, 3 topplistor) och eventet «Framtiden öppnar 2027» (id 6847313681,
    publiceras 17 dec, pågår 18 dec–17 jan).
- **Ute hos spelarna:** appen 1.0 plus självuppdateringen 1.0.3 (c533f9c på origin/main, tagg v1.0.3).
  - Den släpptes av sessionen Pixelcity.
  - Delning ger App Store-länken, och Fler spel läser appar.8bitcat.io.
- **1.2 är påbörjad på `app`.** Planen står i `docs/SPRAK-1.2.md`, besluten i `BESLUT.md`.

## Klart för 1.2 (committat på `app`)

| Vad | Commit | Bevis |
|---|---|---|
| Språkstöd för 15 språk (sv en es de fr it pt pl nl nb da tr id vi ja), engelska som reserv, `klar`-flagga i LANGS | 9c2bfa6 | `node tools/sprak-prov.mjs <url> ja de en sv` |
| Japanska i stället för arabiska (rtl-provet gav trasig HUD) | 9c2bfa6 | BESLUT.md 12-14 23:40 |
| Typsnitt: DotGothic16 för ja (`assets/fonts`, size-adjust 66 %), accenter på pixelskyltarna, ja-skyltar visar engelska | f41d6f8 | `tools/out/sprak-ja-start.png` |
| Märkesnamnen ur appens filer: `app/build.mjs` byter inskickskolls ord mot parodinamnen (349 byten, 0 kvar) | 66ad48b | samma testresultat med och utan bytet (BESLUT.md 12-15 00:40) |
| Översättningsverktyg: `tools/i18n-paket.mjs ut\|in\|kolla <språk>` och uppdraget `tools/i18n/UPPDRAG.md` | a26507d | 10 paket per språk, 3 495 nycklar |
| Delning + Fler spel: den släppta 1.0.3 är sammanfogad in i `app` (min 63eadbd är återställd) | da861df | dela-flerspel-test, app-test, framtid (48 OK) |

## Väntar på

- **Apple:** granskningen av 1.1. Tornet väcker när läget ändras.
- **Kontots veckogräns** (nollställs 18 dec kl. 22 Stockholm): översättningen av 13 språk med agenter.
- Byggkön och grafikkortet: inget väntar.

## Nästa steg

1. **När 1.1 är godkänd:**
   - merga `app` → main och pusha;
   - kolla att eventet publicerats;
   - släpp eventuellt 1.1.x som självuppdatering. `app` har version 1.1.0 i `js/version.js` och `version.json`.
2. **Från 18 dec kl. 22: översättningen, ett språk i taget och paket för paket.**
   - Skapa paketen: `node tools/i18n-paket.mjs ut <språk>`.
   - Översättaren läser `tools/i18n/UPPDRAG.md` och tar paketet karna-00 först, vilket ger ordlistan.
   - Översättningen skrivs till `tools/i18n/ut/<språk>/<paket>.json` och läses in med `node tools/i18n-paket.mjs in <språk>`.
   - Klart när `kolla` visar 100 % och 0 fel.
   - Sätt då `klar: true` för språket i `js/core/i18n.js`.
3. Speltesta de och ja med skärmbilder: `tools/sprak-prov.mjs`, `tools/framtid.mjs`, `tools/app-test.mjs`.
4. **App Store på 15 språk:**
   - butikstexter och What's New (`app/tools/asc-app.mjs`);
   - köpen, Game Center (`app/tools/asc-gamecenter.mjs`, LOC) och eventet (`app/tools/asc-event.mjs`).
5. Bygg 1.2 hemma (`wsl … bygg.sh cst 1.2`).
   - Kontrollera att inskickskoll inte längre varnar för 2.3.10.
   - Kör TestFlight och kontrollera att Carl är INSTALLED.
   - Skicka in med AFTER_APPROVAL.

## Öppna frågor

- Inga till Carl.
- Små saker att titta på:
  - «Wholesaler» klipps på HUD-knappen på engelska. Det är ett gammalt fel.
  - Eventkortet visar tomma montrar.
  - Flera parodinamn innehåller originalet (Palitt, Kingstone …). Det gäller inte inskickskolls lista.

## Bra att veta

- **Testservrar:**
  - Starta med `python -m http.server <port> --bind 127.0.0.1 --directory <mapp>` från scratch, annars låses `app/www` vid ombygget.
  - Port 8798 används av workerd (inte vår).
- **Testerna som kör mot källan** tar en bas-URL som argument (`framtid.mjs`, `parodi.mjs`, `kop-test.mjs`, `slutspel.mjs …/index.html`).
- **Servern** (Cloudflare Worker pixelverkstan.8bitcat.io): nyhetsnotisen körs av ett alarm i Durable Object, inte av
  cron. Gratisplanens fem cron-jobb är slut.
