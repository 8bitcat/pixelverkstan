# Språken i Computer Store Tycoon / Pixelverkstan

Svenskan är källan. Koden skriver texten på svenska och slår upp den i det valda språkets ordböcker
`js/i18n/<språk>/<grupp>.js` (`{ 'svensk text': 'översättning' }`). Saknas en översättning visas svenskan.
Motorn är `js/core/i18n.js` (förlaga: Smartphone Empire, `mobilfabriken/js/core/i18n.js`).

| Funktion | Exempel | Nyckel i ordboken |
|---|---|---|
| `$t('…')` | `$t('Grossist')` | `Grossist` |
| `` $t`…${x}…` `` | `` $t`Lönen dras: ${$kr(lon)}` `` | `Lönen dras: {0}` (uttrycken numreras 0, 1, 2 …) |
| `$tf('…{namn}…', obj)` | `$tf('Hej {namn}!', { namn })` | `Hej {namn}!` |
| `$tc(ctx, '…')` | `$tc('knapp', 'Spara')` | `knapp\|Spara` går före `Spara` |
| `$k('…')` | `kind: $k('lokal butik')` | text som också är ett id: orörd i logiken, `$t(x)` där den visas |
| `$n(x, dec)` | `$n(1234.5, 1)` → `1 234,5` / `1,234.5` | – |
| `$kr(x)` | `$kr(26730)` → `26 730 kr` / `26,730 kr` | – |
| `$ord(n)` | `$ord(3)` → `3:e` / `3rd` | – |

**Valutan:** engelska visar samma **kronor** med «kr». Butiken ligger i Sverige 1983–2026; priser, prisindex, löner,
karriärens mål och det spelaren själv skriver in är kronor. Dollar kräver att varje belopp går genom `$kr` (då räcker
det att ändra `v` för språket i `LANGS`), men texter med belopp i (t.ex. «Möt dem med en kampanj (2 000 kr)») måste då
också göras om till mallar.

**Språket väljs:** `?lang=en` → sparat val (`pixelverkstan_lang`) → testrobotar (`navigator.webdriver`) spelar på
svenska → enhetens språk: `sv*` → svenska, allt annat → engelska. Node (simuleringen, testerna) kör alltid svenska.
Byte: ⚙️ Inställningar → 🌐 Language (appen) eller 🌐-knappen i webbmenyns fot. Sidan laddas om.

## Grupperna (en ordbok per grupp – översättare kan arbeta samtidigt)

| Grupp | Ordbok | Källfiler (exakt lista: `GROUPS` i `tools/i18n-lib.mjs`) |
|---|---|---|
| kärna | `js/i18n/en/karna.js` | `js/core/*.js` utom `apptext.js` och `kompis.js` TEXT, `js/main.js`, `js/shops/index.js`, `index.html` |
| butik | `js/i18n/en/butik.js` | `js/shops/dator/*.js` utom `parts/`, `products.js`, `karriar-text.js`, `parodi.js`; plus `js/games/*.js` |
| delar-och-data | `js/i18n/en/delar.js` | `js/shops/dator/parts/*.js`, `products.js`, `karriar-text.js`, `js/core/apptext.js`, `kompis.js` TEXT, `server/src/texter.js` |

Samma svenska text behöver bara översättas en gång (alla ordböcker slås ihop). Kärnan är klar och är stilförlagan:
kort, spelig engelska; lokalerna heter Basement Hole → Street Level → Neighborhood Store → Corner Store →
Computer House → Megastore → Department Store → The Chain → The Empire.

## Arbetsgång för en grupp (exempel: butik)

1. **Se läget:** `node tools/i18n-lista.mjs butik` – oinslagen svensk text (fil:rad) och nycklar som saknas i ordboken.
   `--alla` visar också id-strängar (jämförelser, `kind:`, `id:` …) som verktyget lämnat i fred med flit.
2. **Slå in automatiskt:** `node tools/i18n-wrap.mjs --diff js/shops/dator/events.js …` (visar), sedan `--skriv`.
   Verktyget byter `${fmt(x)} kr` → `${$kr(x)}`, slår in strängar och mallar, delar HTML-mallar i textstycken
   (inline-taggar `b i small br kbd` följer med i texten) och lägger till importen.
3. **Granska diffen (`git diff`) – viktigast av allt.** Ta bort `$t` där texten är ett id som sparas, jämförs eller
   används som nyckel. Markera sådana med `$k('…')` om de visas någon annanstans och slå in visningen: `$t(x.kind)`.
   Medvetet oöversatt: `// i18n-ok` på raden, eller en kommentar `/* i18n-ok: Pixel | verkstan */` i filen.
   Hela meningar är bättre än bitar: `` $t`${n} st ${namn} såld` `` hellre än `n + ' st ' + namn + ' såld'`
   (listan märker skarvar med `[skarv]`).
4. **Översätt:** `node tools/i18n-lista.mjs butik --saknas > tools/out/butik-saknas.json`, fyll i och klistra in i
   `js/i18n/en/butik.js`. Behåll `{0}`/`{namn}`, HTML-taggar, emoji och mellanslag först/sist i texten.
   Pixeltypsnitten (skyltar på golvet) har bara A–Z, 0–9 och `- ! . : ? + / % ' , =` – skriv skylttext med versaler.
5. **Kontrollera:**
   - `node tools/i18n-lista.mjs butik` → 0 oinslagna, 0 saknas.
   - `python -m http.server <din port> --bind 127.0.0.1` och `BASE=http://127.0.0.1:<port> node tools/i18n-test.mjs --grupp butik`
     (spelar på engelska i appläget, letar svenska i DOM, title/placeholder, canvas och pixeltext; skärmdumpar
     `tools/out/i18n-*.png` – titta på dem). Raderna attribueras till den grupp vars källtext de liknar mest.
   - Gruppens vanliga tester (de kör svenska): t.ex. `node tools/handelser.mjs`, `node tools/staden.mjs <url>`.
6. **Committa bara dina filer:** ordboken + gruppens källfiler (`git add <sökvägar>`).

## Kända saker för översättarna

- **butik:** `upgrades.js` har `LOKAL_NAME` – använd lokalnamnen ovan. `konkurrenter.js`: `kind` visas med
  `$t(r.kind)` i `core/ui-staden.js`, så markera dem `kind: $k('radiohandel')` och översätt. `index.js` (`text`,
  `theme`): skylten `DATORBUTIKEN` ritas med pixeltypsnittet. Kundrepliker i `orders.js`. `events.js` (händelser med val).
  `js/games/*.js`: arkadspelens texter.
- **delar-och-data:** `apptext.js` (`T`): funktioner blir mallar, `spelaFortsatt: (ar, lokal, kr) => $t\`${ar} · …\``.
  `karriar-text.js`: kapitel, mål, belöningar. `products.js`: spel- och konsolnamn är parodinamn – översätt bara
  beskrivningar/genrer. Delarnas namn (`parts/`) är produktnamn och ska inte översättas; markera listor med `i18n-ok`
  om de flaggas. `server/src/texter.js` (push-notiser) körs på servern: den behöver få spelarens språk (`LANG`) från
  `kompis.js` och en engelsk tabell – servern får bara driftsättas med Carls ja.
- Svensk genitiv `${namn}s dator` → `{0}'s computer`. Ensamma ord som byggs ihop (`'del'`/`'delar'`, `'såld'`/`'sålda'`)
  finns i kärnans ordbok.
