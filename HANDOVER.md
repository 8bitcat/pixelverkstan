# Överlämning – Computer Store Tycoon (2026-12-15)

Läs detta först. Den här mappen är ett eget git-repo. Grenen `app` är arbetsgrenen och är **inte pushad**. App Store-id:t
är 6846566603 och bundle-id:t `io.eightbitcat.computerstoretycoon`.

## 🏠 När Carl har tryckt OK på verkstadsslingorna (LJUDVAL 16 dec)

Verkstadsmusiken ska bli miljöljud. Slingorna `smaverkstad-1/2` ligger i `D:\GamesProjects\miljoljud\inspelat`, och koden är
klar på `app` (e799611): miljöbuss, knappen 🏠 Miljöljud, gain 0,25. **Släpp dem inte förrän Carl tryckt OK** (App Store-läget 16 dec).
Godkänner han bara en av dem, ta bara den.
1. `node tools/ljud/aktivera-miljo.mjs smaverkstad-1 smaverkstad-2`. Det kopierar slingorna till `assets/audio/miljo/`, skriver manifestet och tar bort `musik/verkstad.m4a`.
2. Kör `node tools/ljud-test.mjs <url>` (54 OK) och `node tools/app-test.mjs`, och committa.
3. **Ut till spelarna:**
   - 1.0-appen och 1.1-appen: gör det i en worktree från main, eller från `app-1.1.x` om 1.1 är ute.
   - Ta med `js/core/ljud.js`, `ui-app.js` (knappen), `apptext.js`, `js/i18n/en/delar.js` ur e799611 plus manifestet och slingorna.
   - Höj versionen och släpp med `app/paket.mjs` som för 1.0.5.
   - 1.2 får det med `app`.

## ⚡ Först när Apple har godkänt 1.1: släpp ljudfixen 1.1.1 (LJUDFIX 16 dec)

Bygge 5 (1.1) är tyst på iPhone. 1.1.1 med rättningen ligger klar på grenen `app-1.1.x`. Den är nu c0ec975, pushad, och main
(1.0.5, «Nya ljud») är redan sammanfogad in, så 1.1.1 har också kundernas visslingar, tutan och modemet. Steg 2 nedan blir då en tom merge.
Släpp den inte före godkännandet, för då hämtar 1.0-appen ett 1.1-paket. Se också till att 1.1 är READY_FOR_SALE (`node app/tools/asc-app.mjs koll`).

1. `git worktree add <tmp> app-1.1.x` och `cd <tmp>`.
2. `git merge origin/main` (där ligger 1.0.4). Vid krock i `js/version.js`/`version.json`: ta 1.1.1. `ljud.js` innehåller samma rättning.
3. `node tools/ljud-test.mjs <url>` (41 OK, avsnittet status 0 också) och `node tools/app-test.mjs <port>` (ALLT GRÖNT).
4. Pusha som 8bitcat: `git -c credential.helper= -c 'credential.helper=!f(){ echo username=8bitcat; echo password=$(gh auth token --user 8bitcat); }; f' push origin app-1.1.x:main`.
5. `git tag -a v1.1.1 -m "1.1.1 – Ljudet spelas nu på iPhone"` och pusha taggen på samma sätt.
6. `GH_TOKEN=$(gh auth token --user 8bitcat) node app/paket.mjs`.
7. Kolla att `https://8bitcat.github.io/pixelverkstan/version.json` säger 1.1.1 och att releasens `digest` är samma som `sha256sum app/out/computerstoretycoon-1.1.1.zip`.
8. Skriv en rad i BESLUT.md, ta bort worktreen och fortsätt med «Nästa steg» 1 nedan (merga `app` → main osv.).

## Läget nu

- **1.1 «Framtiden» (bygge 5) väntar på App Review** (WAITING_FOR_REVIEW).
  - Inskickad 2026-12-14 kl. 22:45, inskick 4bb283c6, AFTER_APPROVAL.
  - I samma inskick ligger tre nya köp: framtidspaket 39 kr, robotpaket 39 kr och «Välkomstpaketet» (`startpaket`) 29 kr.
  - Där ligger också Game Center (16 prestationer, 3 topplistor) och eventet «Framtiden öppnar 2027» (id 6847313681,
    publiceras 17 dec, pågår 18 dec–17 jan).
- **Ute hos spelarna:** appen 1.0 plus självuppdateringen **1.0.5 «Nya ljud»** (920d166 på origin/main, tagg v1.0.5, 16 dec
  15:00).
  - 1.0.5: kunderna visslar (nöjd, sur, beställning mottagen), teknikern visslar när den är klar, budbilen tutar och
    internetdatorn ringer upp med 28.8-modemet.
  - Allt är riktiga CC0-inspelningar (`tools/ljud/KALLOR.md`, BESLUT.md 16 dec 15:00).
- Självuppdateringen **1.0.4** (20e5078, tagg v1.0.4, 16 dec):
  - 1.0.4 = «Ljudet spelas nu på iPhone»: Capacitors filserver svarar ljudfiler med status 0 och `ljud.js` kastade bort
    dem. Rättat i `js/core/ljud.js` (LJUDFIX 16 dec), provat med `tools/ljud-test.mjs` avsnitt 3 (status 0).
  - 1.0.3 (c533f9c) släpptes av sessionen Pixelcity.
  - Den släpptes av sessionen Pixelcity.
  - Delning ger App Store-länken, och Fler spel läser appar.8bitcat.io.
- **1.2 är påbörjad på `app`:** 15 språk (`docs/SPRAK-1.2.md`) och utbyggnaden **Utmaningarna** (`docs/UTMANINGAR.md`).
  Besluten står i `BESLUT.md`.

## Klart för 1.2 (committat på `app`)

| Vad | Commit | Bevis |
|---|---|---|
| Språkstöd för 15 språk (sv en es de fr it pt pl nl nb da tr id vi ja), engelska som reserv, `klar`-flagga i LANGS | 9c2bfa6 | `node tools/sprak-prov.mjs <url> ja de en sv` |
| Japanska i stället för arabiska (rtl-provet gav trasig HUD) | 9c2bfa6 | BESLUT.md 12-14 23:40 |
| Typsnitt: DotGothic16 för ja (`assets/fonts`, size-adjust 66 %), accenter på pixelskyltarna, ja-skyltar visar engelska | f41d6f8 | `tools/out/sprak-ja-start.png` |
| Märkesnamnen ur appens filer: `app/build.mjs` byter inskickskolls ord mot parodinamnen (349 byten, 0 kvar) | 66ad48b | samma testresultat med och utan bytet (BESLUT.md 12-15 00:40) |
| Översättningsverktyg: `tools/i18n-paket.mjs ut\|in\|kolla <språk>` och uppdraget `tools/i18n/UPPDRAG.md` | a26507d | 10 paket per språk, 3 495 nycklar |
| Delning + Fler spel: den släppta 1.0.3 är sammanfogad in i `app` (min 63eadbd är återställd) | da861df | dela-flerspel-test, app-test, framtid (48 OK) |
| PPO-testet av produktsidan (A Framtiden / B Bygg datorn) skapat i ASC, inte startat | 5a0b16b | `node app/tools/asc-ppo.mjs lage` |
| Framhävda köp: PurchaseIntent i pluginet och `KOP.startFramhavda`; de tre framhävda köpen avstängda tills 1.2 skickas | 3fb3359 | kop-test avsnitt 7 |
| E1/E2 Utmaningarna: 12 banor, stjärnor på tid, legenderna | b7c0c18 | `node tools/utmaning.mjs <url>` 33 OK |
| E3/E4: Mästarpokalen, lagerkrans/guldjacka, Utmaningspaketet + Legendpaketet (39 kr) | se `git log` | kop-test, kop-bilder (10 köp), `tools/out/utmaning-pokal.png` |
| E5/E6: 5 Game Center-prestationer + topplistan Utmaningsstjärnor, notis 105, djuplänk `utmaningar`, serverns nyhetspush för flera versioner | se `git log` | `node tools/nyhet-test.mjs` 8 OK, app-test |

## Läget 17 dec kväll (apprapportens val, se BESLUT.md)

- 1.1 är ute. 1.1.1 (ljudet), 1.1.2 och 1.1.3 (apprapportens UX, animationer, köpen där de behövs) har släppts
  över nätet från grenen `app-1.1.x` (= main, tagg v1.1.3). PPO-testet är startat (`asc-ppo.mjs starta`).
- **Ta 1.2 från grenen `app-1.2-med-113` (pushad), inte från `app`.** Grenen är `app` + main (1.1.3) sammanslagna
  (bara versionsfilerna krockade, `app`:s versioner behölls) + **Dagens bygge** (s2, `js/core/dagens.js`) + rättningen
  av «Topplistan». Testat: app-test, utmaning 33, kop-test, e2e, framtid 48, ljud 54, karriar 95, i18n.
  Gör `git switch app && git merge --ff-only origin/app-1.2-med-113` när du tar upp 1.2.
- **Lägg till topplistan för Dagens bygge** i `app/tools/asc-gamecenter.mjs` innan `skapa`:
  - id `cst.lb.dagens`, med namnet «Dagens bygge» på svenska och «Daily Build» på engelska;
  - `defaultFormatter: 'ELAPSED_TIME_CENTISECOND'` och `scoreSortType: 'ASC'` (lägst vinner);
  - återkommande varje dag (`recurrenceStartDate`, `recurrenceDuration: 'P1D'`).
  Spelet skickar hundradelar (`gamecenter.js dagensTid`), bara från byggen utan hjälp. Den här sessionen har inte rört
  `asc-gamecenter.mjs`, eftersom filen har ocommittade ändringar från en annan session.
- **Senare samma dag släpptes 1.1.4–1.1.8 över nätet** (main = `app-1.1.x`, tagg v1.1.8). Det var Månadens händelse,
  Samlaralbumet, Felsökningsdisken, Kompisbeställningar (servern driftsatt) och köpet Tidsmaskinen. Allt är sammanslaget
  in i `app-1.2-med-113` (ccfdd27) och testat där.
- **Översätt också 1.1.4–1.1.8 till de 13 språken.** De nya texterna finns bara på svenska och engelska
  (`js/i18n/en/karna.js`, `butik.js`). Tidsmaskinens namn och beskrivning ska också in i `app/iap/sprak.json`.
- **Tidsmaskinen** (`…computerstoretycoon.tidsmaskin`, 39 kr) är inskickad för sig (WAITING_FOR_REVIEW). Den syns i
  Extra först när Apple har ett pris för den. Det behövs inget för 1.2, bara `asc-iap.mjs lista` för att se läget.
- **Ikontest efter 1.2 (rapporten p3):** `app/store/ikon/ikon-bygget-1024.png` (`app/tools/ikon-bygget.mjs`) ska med
  i 1.2-bygget som alternativ ikon (CFBundleAlternateIcons) och testas mot den nuvarande i ett nytt PPO-test när 1.2 är
  ute. Byt inte huvudikonen utan testdata. Går inte alternativa ikoner att få in med xtool: skriv det i BESLUT och
  hoppa över testet.
- Kampanjtexten pekar på decembers nyheter (`asc-app.mjs promo`, går att byta utan granskning). Skriv en ny till 1.2.

## Väntar på

- **Apple: granskningen av 1.2** (bygge 6, inskicket 62c21328, inskickat 18 dec ca 23:50). Grenen är `app-1.2-med-113` (worktree `C:\GamesProjects\pixelverkstan-12`, pushad). **När 1.2 är godkänd:**
  1. Merga `app-1.2-med-113` till `app` och till main, och pusha. Webben och självuppdateringen får då 1.2.0. Släpp inte paketet till main innan 1.2 är ute, eftersom 1.1-appen saknar Utmaningarna och PurchaseIntent.
  2. Skapa In-App Event «Utmaningarna» (CHALLENGE) med `app/tools/asc-event.mjs`.
  3. Starta PPO-ikontestet med AppIconBygget mot den nuvarande ikonen.
  4. Driftsätt servern (bara om det inte kostar något, annars säg till Carl först – App Store-läget 18 dec) (`server/`, wrangler deploy) med 1.2-nyheten.
  5. Skicka en rad till sessionen «App Store-läget» när 1.2 är ute.
  6. Ta bort worktrees `-11` och `-12` när allt är mergat.

- **Apple:** granskningen av 1.1. Tornet väcker när läget ändras.
- **Kontots veckogräns** (nollställs 18 dec kl. 22 Stockholm): översättningen av 13 språk med agenter.
- Byggkön och grafikkortet: inget väntar.
- **App Store Connect-kvoten (429):** nyckeln delas med andra sessioner. Kör när den släpper:
  - `node app/tools/asc-iap.mjs allt` skapar Utmaningspaketet och Legendpaketet (bilder i `app/iap/`);
  - `node app/tools/asc-gamecenter.mjs skapa` och `bilder` lägger in de fem nya prestationerna och topplistan.

## Nästa steg

1. **När 1.1 är godkänd:**
   - merga `app` → main och pusha;
   - kolla att eventet publicerats;
   - släpp eventuellt 1.1.x som självuppdatering. `app` har version 1.1.0 i `js/version.js` och `version.json`.
   - **Ljudfixen för 1.1 är redan förberedd: grenen `app-1.1.x` (c448488, pushad) = 5a0b16b + ljudrättningen, version
     1.1.1.** 1.1-bygget 5 har ljudfelet (tyst på iPhone). Så fort 1.1 är godkänd: `git worktree add <tmp> app-1.1.x`,
     merga main in i den (krocken i `js/version.js`/`version.json`: ta 1.1.1; ljud.js är samma rättning), pusha till
     main (`git push origin app-1.1.x:main`), tagga v1.1.1, pusha taggen och kör `node app/paket.mjs` (gh som 8bitcat: `GH_TOKEN=$(gh auth token --user 8bitcat)`).
     Släpp den **inte** innan 1.1 är ute: 1.0-appen skulle då hämta ett 1.1-paket.
   - Vid merge av `app` → main krockar `js/version.js`/`version.json` (1.0.4 på main, 1.1.x på `app`): ta `app`:s.
   - **Obs:** `app` innehåller nu Utmaningarna och de framhävda köpen, som kräver 1.2-binären. **En 1.1.x-självuppdatering
     tas från commit `5a0b16b`.** Den har samma spelkod som b0926bf, och 5a0b16b ändrar bara verktyg och bilder i `app/`.
     Gör så här: `git switch -c app-1.1.x 5a0b16b`, rätta där och släpp.
     - Inte 3fb3359 eller senare: `KOP.startFramhavda` anropar `promoted()`, som 1.1-pluginet saknar.
     - Inte b7c0c18 eller senare: Utmaningarna och köpen finns inte i 1.1.
   - Starta PPO-testet: `node app/tools/asc-ppo.mjs starta`.
   - Driftsätt servern (`server/`, wrangler deploy) med 1.2-nyheten. Den skickas först när App Store visar 1.2.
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
   - Den nya i18n-gruppen `utmaning` (`js/i18n/<språk>/utmaning.js`) ska med i översättningspaketen.
   - In-App Event «Utmaningarna» (CHALLENGE) skapas när 1.2 är godkänd.
   - Slå på de framhävda köpen igen (`asc-ppo.mjs kop`) när 1.2 skickas in.
5. Bygg 1.2 hemma (`wsl … bygg.sh cst 1.2`). Ljudrättningen finns redan på `app` (76bb45d).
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
