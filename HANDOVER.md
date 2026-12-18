# Överlämning – Computer Store Tycoon (2026-12-19 00:15)

Läs det här först. Mappen är ett eget git-repo.
- App Store-id 6846566603, bundle-id `io.eightbitcat.computerstoretycoon`.
- Besluten (rekommenderade val) står i `BESLUT.md`.

## Läget nu

- **1.2 väntar på App Review** (WAITING_FOR_REVIEW).
  - Bygge 6, inskicket `62c21328`, inskickat 18 dec ca 23:50, AFTER_APPROVAL.
  - Med i samma inskick:
    - Utmaningspaketet och Legendpaketet (nya, 39 kr).
    - Nya språkversioner av de 9 gamla köpen. Inga priser är ändrade.
    - Game Center: 5 nya prestationer och topplistorna Utmaningsstjärnor och **Dagens bygge** (`cst.lb.dagens`, PT24H, lägst tid vinner).
- **1.2 innehåller:**
  - 15 språk (sv en es de fr it pt pl nl nb da tr id vi ja).
  - Utmaningarna (12 banor, legender).
  - Dagens bygge.
  - De framhävda köpen (PurchaseIntent).
  - Den alternativa ikonen AppIconBygget.
  - Allt som släppts över nätet i 1.1.1–1.1.8.
- **Ute hos spelarna:** appen 1.1 + självuppdateringen 1.1.8 (main = `app-1.1.x`, tagg v1.1.8). Ett PPO-test av produktsidan pågår.
- **Koden för 1.2 ligger på grenen `app-1.2-med-113`** (c091be7, pushad). Worktreen är `C:\GamesProjects\pixelverkstan-12`.
  - `app` (den här mappen) ligger efter.
  - **Rör inte** de ocommittade ändringarna i `app/tools/asc-gamecenter.mjs` och `asc-iap.mjs` här. De är en annan sessions 429-försök. Samma sak finns redan i -12:s `asc-gamecenter.mjs`.
- Apprapporten (pixelverkstan): 34/34 klara (p7 hoppades över). `framsteg.mjs` är uppdaterad och klart-notisen skickad.
- Inga jobb i byggkön eller på grafikkortet. Inga vakter eller loopar körs.

## När Apple har godkänt 1.2 (tornet väcker)

1. Kolla läget: `node app/tools/asc-app.mjs koll` ska visa 1.2 READY_FOR_SALE (kör i `-12`).
2. **Merga och släpp till main:**
   - `git switch app && git merge --ff-only origin/app-1.2-med-113` (eller vanlig merge om `app` har egna commits; vid krock i `js/version.js`/`version.json` ta 1.2.0).
   - Merga sedan in i main och pusha som 8bitcat:
     `git -c credential.helper= -c 'credential.helper=!f(){ echo username=8bitcat; echo password=$(gh auth token --user 8bitcat); }; f' push origin app:main`.
   - Tagga v1.2.0, pusha taggen och kör `GH_TOKEN=$(gh auth token --user 8bitcat) node app/paket.mjs`.
   - Kolla att `https://8bitcat.github.io/pixelverkstan/version.json` säger 1.2.0.
   - **Inte före godkännandet**, eftersom 1.1-appen saknar Utmaningarna och PurchaseIntent.
3. **In-App Event «Utmaningarna»** (CHALLENGE) med `app/tools/asc-event.mjs`.
4. **PPO-ikontest:** AppIconBygget mot den nuvarande ikonen (`app/tools/asc-ppo.mjs`).
   - En ny version som släpps avslutar ett test som pågår, så det gamla produktsidetestet är troligen redan slut.
   - Byt inte huvudikonen utan testdata.
5. **Servern** (`server/`, Cloudflare Worker pixelverkstan.8bitcat.io, wrangler deploy) med 1.2-nyheten.
   - **Bara om det inte kostar något.** Annars säg till Carl först (App Store-läget 18 dec).
   - Gratisplanens fem cron-jobb är slut. Nyhetsnotisen körs av ett alarm i Durable Object.
6. Skriv en ny kampanjtext för 1.2 om den behövs (`asc-app.mjs promo`). sv/en är redan skrivna för 1.2.
7. **Skicka en rad till sessionen «App Store-läget»** när 1.2 är ute, och skriv en rad i BESLUT.md.
8. Städa: `git worktree remove ../pixelverkstan-11` och `../pixelverkstan-12` när allt är mergat.

**Om Apple avvisar 1.2:**
- Läs skälet med `asc-app.mjs koll` / Resolution Center.
- Rätta i `-12`, bygg om (`wsl.exe -d Ubuntu -- bash /mnt/c/GamesProjects/pixelverkstan-12/ios-linux/bygg.sh cst 1.2`, via byggkön).
- Kör `asc-testflight.mjs --bundle io.eightbitcat.computerstoretycoon`, `asc-app.mjs bygge` och `skicka`.

## Öppna frågor

- Inga till Carl.
- Små saker att titta på:
  - «Wholesaler» klipps på HUD-knappen på engelska (gammalt fel).
  - Eventkortet visar tomma montrar.
  - Butiksbilderna finns bara på sv och en-US. Övriga språk visar huvudspråkets. Egna bilder per språk kan göras med `app/tools/skarmbilder.mjs` + `asc-app.mjs bilder`.
  - Topplistorna har inga egna bilder på de nya språken. Det är frivilligt hos Apple.

## Bevis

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
