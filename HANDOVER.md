# Överlämning – Computer Store Tycoon (2026-12-24, 1.2.2)

Läs det här först. Mappen är ett eget git-repo.
- App Store-id 6846566603, bundle-id `io.eightbitcat.computerstoretycoon`.
- Besluten (rekommenderade val) står i `BESLUT.md`.

## Läget nu

- **1.2.2 är ute som självuppdatering** (24 dec, tagg v1.2.2, main = `omritning`): balansen med Huvudkontoret, köpskyddet och mätningen av köp. Detaljer i BESLUT.md. Inget väntar hos Apple.
  - Nästa App Store-bygge ska vara 1.2.2 eller senare. Köpen är inte provade med ett testköp hos Apple än.

- **Omritningen (Opus 5.6) är ute som självuppdatering 1.2.1** sedan 23 dec (tagg v1.2.1, main = `omritning`).
  - Appversionen **1.2.1 (bygge 7)** är ute i App Store sedan 24 dec. Den innehåller nya appikonen, App Store-bilderna (sv + en-US) och 21 Game Center-bilder. Följ med `node app/tools/asc-app.mjs koll`.
  - Före och efter: https://kingensdator.taildec823.ts.net/rapport/pixelverkstan-omritning/
  - Arbetsmappen är worktreen `C:\GamesProjects\pixelverkstan-omr` (grenen `omritning`). Nya scenbilder: `node app/build.mjs` och `node tools/omritning.mjs app/www efter <scen,scen>`.
  - Nya ikoner ritas i `js/core/pixikon-form.js`, bakgrunder i `js/core/bakgrund.js`, appikonen med `app/tools/ikon-rita.py` och prestationsbilderna med `app/tools/gamecenter-rita.mjs`.

- **1.2 är ute** (READY_FOR_SALE sedan 19 dec, bygge 6). Alla 11 köp är APPROVED.
  - main = `app-1.2-med-113` (tagg **v1.2.0**). Spelpaketet ligger på GitHub-releasen v1.2.0, och Pages version.json säger 1.2.0. Appen 1.1 hämtar 1.2-spelet själv.
  - 1.2 innehåller 15 språk, Utmaningarna (12 banor, legender), Dagens bygge (topplistan `cst.lb.dagens`), de framhävda köpen (PurchaseIntent), alternativa ikonen AppIconBygget och allt från 1.1.1–1.1.8.
- **In-App Event «Utmaningarna»** (CHALLENGE, id 6849397769, 20 dec–19 jan) är PUBLISHED. Följ med `node app/tools/asc-event.mjs lage`. «LAN-partyt» (27 dec–6 jan) är APPROVED och «Framtiden öppnar» PUBLISHED.
- **Servern:** inget att göra. 1.2-nyheten ligger i den driftsatta servern och skickas 48 h efter att App Store visar 1.2.
- **Worktrees:** `-11` är borttagen. `-12` står kvar (grenen är = main). `app` i huvudmappen ligger efter main.
  - **Rör inte** de ocommittade ändringarna i `app/tools/asc-gamecenter.mjs` och `asc-iap.mjs` i huvudmappen. De är en annan sessions 429-försök. När de är borta: `git switch app && git merge --ff-only origin/main` där, och sedan `git worktree remove ../pixelverkstan-12`.
- Inga jobb i byggkön eller på grafikkortet. Inga vakter eller loopar körs.

## När tornet väcker mig

- Eventet «Utmaningarna» godkänt: inget att göra. Avvisat: se punkt 2 nedan.
- Skärmbildstestet slut (COMPLETED/STOPPED): punkt 1 nedan.
- Inget väntar i byggkön eller på grafikkortet, och inga vakter, loopar eller bakgrundsskal körs.

## Kvar att göra

1. **PPO-ikontestet** (AppIconBygget mot nuvarande ikonen) när skärmbildstestet «Framtiden och bygget först» är slut.
   - Det pågår fortfarande (APPROVED, 66 %, till 17 mars). Släppet av 1.2 avslutade det inte, och Apple vägrar skapa ett nytt test medan det pågår (409).
   - När `node app/tools/asc-ppo.mjs lage` visar det som COMPLETED/STOPPED: `asc-ppo.mjs ikon` och sedan `asc-ppo.mjs ikonstart`.
   - Stoppa inte skärmbildstestet för att komma åt ikontestet: data går förlorad och testet kan inte startas igen.
   - Huvudikonen byttes i 1.2.1 (omritningen, samma motiv). `AppIconBygget` och testets varianter är kvar i den gamla stilen till 17 mars 2027. Rita om `AppIconBygget` i nya stilen i nästa bygge, innan ikontestet startas mot den nya ikonen.
2. När eventet är godkänt behövs inget mer. Avvisas det: rätta texten eller bilderna (`event-snap-utm.mjs`), `asc-event.mjs skapa utmaningar`, `bilder utmaningar app/store/event/utmaningar` och `skicka utmaningar`.

## Öppna frågor

- Inga till Carl.
- Små saker att titta på:
  - Eventkortet visar tomma montrar.
  - Butiksbilderna finns bara på sv och en-US. Övriga språk visar huvudspråkets. Egna bilder per språk kan göras med `app/tools/skarmbilder.mjs` + `asc-app.mjs bilder`.
  - Topplistorna har inga egna bilder på de nya språken. Det är frivilligt hos Apple.

## Bevis

- 19 dec: `asc-app.mjs koll` visade 1.2 READY_FOR_SALE och 11/11 köp APPROVED. `asc-event.mjs lage` visade Utmaningarna med bilderna COMPLETE (2 + 2). Apples 409 för ikontestet står i BESLUT.md 2026-12-19 02:50. Commits e432153 (eventet), 7e7920c (ikontestet), cc513c7 (beslut).

- `BESLUT.md` 2026-12-18 23:55: alla kontroller.
  - likhetskoll 0 % / 2 %.
  - inskickskoll 0 fel.
  - i18n `kolla` 3 672/3 672 och 0 fel × 13 språk.
  - sprak-prov grönt.
  - kop-test, utmaning 33, framtid 48, e2e, karriar 95 och i18n-test gröna.
  - TestFlight: bygge 6 IN_BETA_TESTING, Carl INSTALLED.
- Commits på `app-1.2-med-113`:
  - bb028c3/69eeecf: översättningsverktyget.
  - df41346: butikstexterna.
  - 13cb0f2: de 13 språken.
  - da04709: den alternativa ikonen.
  - ffdcb26: 1.2.0.
  - 7034ebb/c091be7: Dagens bygge-topplistan.

## Bra att veta

- **Översättning:** `node tools/i18n-paket.mjs ut|in|kolla|prova <språk>` med uppdraget i `tools/i18n/UPPDRAG.md`. Ny text i spelet ska översättas till de 13 språken innan den släpps.
- **App Store-verktygen** (`app/tools/`):
  - `asc-app.mjs` läser `app/appstore-<xx>.md`.
  - `asc-iap.mjs` läser `app/iap/sprak.json`.
  - `asc-gamecenter.mjs` läser `app/store/gamecenter-sprak.json`. `GC_BARA=<id,…>` begränsar `skapa`, som annars tar ~10 min.
- **Testservrar:** `python -m http.server <port> --bind 127.0.0.1 --directory <mapp>`. Port 8798 används av workerd (inte vår).
- **Testerna som kör mot källan** tar en bas-URL som argument (`framtid.mjs`, `kop-test.mjs`, `utmaning.mjs`, `app-test.mjs` …).
