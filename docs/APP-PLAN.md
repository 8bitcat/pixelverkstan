# Pixelverkstan som iOS-app – plan (2026-12-12)

Carl: «titta på det som ett spel vi ska tjäna pengar på – progression och spela med en kompis». Följer de tio
grundreglerna (`memory/feedback_ios-appar-grundregler.md`), `D:\GamesProjects\SPELMENYER.md`,
`APPSTORE-AUTOMATION.md`, `SERVER-OCH-NOTISER.md` och `RETENTION.md`. Förlaga: Smartphone Empire (`mobilfabriken`).

## Carls beslut 2026-12-12

| Fråga | Beslut |
|---|---|
| Namn | Arbetsnamn **Computer Store Tycoon** (ledigt bland live-appar i SE/US 12-12; bekräftas när appen skapas i ASC) |
| Märkesnamn | **Parodinamn i appen** (Intel → Intol …), webben behåller de riktiga. Modellnummer/epoker kvar |
| Kompis | **Båda**: spela ihop i samma butik via egen server + kompislista med kod/länk, «din kompis spelar nu»-notis, se varandras butik/år |
| Innehåll 1.0 | **Datorbutiken i 2D**. Hamburgerbaren senare (version eller köp). Inget 3D i appen |
| Köp 1.0 | Startkapital 29/99 kr (consumable) · Proffsverkstaden 39 kr · Alla startår 39 kr · Supporter 49 kr (non-consumable) |

## Carls tillägg 2026-12-13

- Namnet reserverat: **Computer Store Tycoon**, Apple ID 6846566603, bundle `io.eightbitcat.computerstoretycoon`.
- «Man ska jobba, åren ska gå och nya saker släppas»: beställa, felsöka, bygga datorer **och reparera konsoler**.
  Tydliga progressioner.
- «Så man kan köra två» (samarbetsläget i samma butik, etapp 6) och **konkurrerande datorbutiker**: flera rivaler i
  staden (i dag en i `core/rival.js`) med marknadsandel, topplista i Karriären, drag som priskrig/öppnar filial,
  och man kan gå om dem en i taget (mål i progressionen).

## Carls tillägg 2026-12-13 (kväll)

- «Rita allt du behöver»: all ny grafik ritas i pixelstil (skillen pixel-fable), inget lånat.
- «Skapa musik, ställ dig i kön»: AI-musik och -ljud (`ai-ljud/gen_cst_*.py`, kön i `_lock/KO.md`), ljudsystemet `js/core/ljud.js`.
- «Tydliga progressioner så man arbetar sig igenom flera årtionden»: varje årtionde ska ha egna mål och upplåsningar.
- «Gör så att du kan ha en större affär»: fler och större lokaler efter Megastore (t.ex. varuhus, kedja med filialer).
- «Man ska inte behöva skruva ihop varje dator längre fram – man ska kunna sälja färdigbyggda, men då tjänar man mycket mindre»:
  färdigbyggda datorer (påhittade märken i OEM-stil) köps hos grossisten och säljs över disk med låg marginal. De låses upp
  längre fram i progressionen, och personal kan sköta flödet.

## Progressionsbanorna (det spelaren alltid ser)

1. **Tidslinjen** 1983 → 2026: år för år, med «släpps nästa år» (nya delar, konsoler, Windows-versioner) så man
   vet vad som kommer.
2. **Lokalen**: Källarhålan → Gatuplan → Kvartersbutiken → Hörnbutiken → Datorhuset → Megastore, med krav.
3. **Verkstadsbrevet** (färdigheter): Datorbygge, Felsökning och Konsolreparation, nivå 1–5. Varje nivå låser
   upp nya ordertyper (dyrare byggen, svårare fel, nya konsoler att laga).
4. **Staden**: konkurrenterna i en topplista – gå om dem en efter en.
5. **Dagens belöning, tre dagliga uppdrag och intäkt medan man var borta.**

## Konsolreparation (nytt spelmoment)

Kunden lämnar in en trasig konsol, tidsenlig för året: NES-blinkande lampa, Mega Drive utan ljud, PS1 som inte
läser skivor, N64 utan bild, GameBoy med döda pixelrader, Xbox 360 med röda ringen, PS3 med gula lampan, Wii,
PS4 som brummar, Switch med drivande spak … Man skruvar upp, mäter och tittar, beställer reservdelen hos grossisten
(eller har den i lager), byter, skruvar ihop och provar på TV:n. Fel diagnos kostar tid och rykte.

## Etapper (varje etapp committas och testas för sig)

1. **Appskal** – `app/` med Capacitor 8.6.2+ (som mobilfabriken), `www` byggs ur repot utan `js/3d/` och
   `js/shops/restaurang/`, OTA-uppdatering, iPhone liggande + iPad. Pekskärm: 44 pt, safe-area, iPhone 13 mini.
2. **Statistik** (`stats-server/INBYGGNAD-BRIEF.md`) – tidigt så första testarna mäts. Egna steg: första kunden,
   första bygget klart, första datorn startar, första nya året.
3. **Parodinamn** – en namntabell (märke → parodi) som appbygget lägger på delar, spel och konsoler.
4. **Progressionsbanan** – en egen skärm «Karriären»: epokerna 1983→2026 som en karta med lokalerna (Källarhålan →
   Megastore), vad nästa år/lokal/bås kräver, låsta steg med lås. Plus dagens belöning (7 kort, förlåtande streak),
   dagliga uppdrag (3 st) och intäkt medan man var borta (personalen och postordern jobbar, med tak).
5. **Butiken + köpen** – `kop.js` från Moon Dust/Mobilfabriken (`@capgo/native-purchases`), lås i spelet öppnar butiken.
6. **Egen server `pixelverkstan.8bitcat.io`** (Cloudflare Worker + Durable Objects) – reläet för samarbetsläget
   ersätter de publika MQTT-mäklarna i `js/core/net.js`; kompisar (kod, länk, vem spelar nu, butikens år/lokal),
   APNs-notiser «din kompis spelar nu – hjälp till», djuplänk till rummet.
7. **Notiser** – egen ruta efter första lyckade bygget, sedan iOS; påminnelse kl 18 + 3/7 dagar.
8. **Betygsfråga** (betyg.js) vid nytt år/ny lokal/gala-pris och **«Fler spel»**-rutan i pixelstil.
9. **Ljud** från lokal AI (`D:\GamesProjects\ai-ljud`), **språk** (minst sv/en till 1.0, sedan 14).
10. **ASC** – `ny-app.mjs`, texter, skärmbilder, köp, TestFlight. **Inskick bara på Carls ja.**
