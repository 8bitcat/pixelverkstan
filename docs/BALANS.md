# Ekonomi och tempo – simulerad balans

`node tools/balans.mjs alla 3 --mal` spelar hela karriären 1983–2026 headless (riktiga `Game`, datorbutiken, staden,
karriären, artiondena) med fyra spelartyper och tre körningar var. Spelarna tar kunder, köper in delar, bygger
(tid och fel efter skicklighet), lagar datorer och konsoler, säljer konsoler, spel och färdigbyggda, köper lokaler,
prylar, bås, personal och filialer, hämtar dagens belöning och uppdragen och spelar i dagliga pass.

| Spelare | Bygge (s/del) | Fel/bygge | Pass | Sparar |
|---|---|---|---|---|
| Slarvig | 21 | 2,2 | 25 min | lägger mycket på annat |
| Vanlig | 15 | 0,9 | 40 min | lagom |
| Skicklig | 10,5 | 0,35 | 60 min | snål |
| Vanlig + Startkapital | 15 | 0,9 | 40 min | köper Startkapital (stor) vid start och lilla vid Hörnbutiken |

`--mal` prövar målen nedan, och `BALANS_ROOT=<mapp>` kör samma simulering mot en annan kodversion (så togs «före»
fram: `git archive HEAD js`).

## Före och efter (3 körningar per spelare, samma simulering)

| | Före | Efter |
|---|---|---|
| Vanlig: hela karriären | 2,2 h | **5,2 h** |
| Vanlig: 80-, 90-, 00-, 10-, 20-talet (min) | 36 / 27 / 27 / 27 / 16 | **92 / 73 / 59 / 58 / 32** |
| Slarvig / skicklig / startkapital | 2,8 / 1,7 / 2,0 h | 6,6 / 4,5 / 4,8 h |
| Vanlig: lokalerna (min) | Gatuplan 5, Kvarter 9, Hörn 25, Datorhuset 37 (1 av 3), sedan stopp | 5, 21, 49, 80, Megastore 109, Varuhuset 151, Kedjan 169, Imperiet 216 |
| Vanlig: högsta lokal på slutet | 4,3 | 9 (alla körningar) |
| Slarvig: högsta lokal | 4 (fast i Hörnbutiken hela spelet) | 9 |
| Startkapital | Datorhuset 28 min, sedan stopp | Datorhuset 21 min, Imperiet 163 min – snabbare, men karriären tar ändå 4,8 h |
| Vanlig: väggar > 15 min utan något nytt | 2,0 per körning, längsta 27 min (på 2,2 h) | 2,7 per körning, längsta 35 min (på 5,2 h) |
| Färdigbyggd mot eget bygge (vinst/st) | −180 kr mot 1 400 kr, 0 sålda | 1 392 kr mot 3 906 kr, 17 sålda |
| Konkurrenter öppna | 2–6 | 4–5 |
| Konkurser under karriären | 5,7 (staden töms till två) | 7,3 (fyra reserver kommer in när det blir glest) |
| Gåva + uppdrag, andel av intäkterna | 6,8 % (av en liten omsättning) | 2,8 % (av en större) |
| Kassa på slutet, vanlig | 21 600 kr | 1,45 milj kr (filialerna) |
| Mål i `--mal` | 14 missade | 2 missade |

«Väggar» = mer än 15 minuter utan något nytt: lokal, större köp, anställd, filial, färdighet eller artiondemål.

## Vad som var fel och vad som ändrades

1. **Tempot (2,2 h för 43 år).** Ett år är 30 XP (ändras inte – sparningarna räknar år ur XP), men ett 2020-bygge gav
   40+ XP. Jobbets XP skalas nu: `orders.xpScale` = rå XP × 0,14 + 1, mellan 2 och 6; personalens jobb knappt en
   tredjedel; försäljning över disk 1. Ungefär sex jobb per år i alla epoker. (`game.xpOf`, `orders.js XP_*`)
2. **Mjuklås 1988.** Två händelser med `products` ×1,8 och ×2 gjorde 100 % av kunderna till konsolkunder; utan pengar
   till konsoler kom ingen XP, året gick aldrig och händelserna tog aldrig slut. Produktandelen är nu högst 60 %.
3. **Prisnivån följde inflationen, inte vad ett bygge tjänar.** En 80-talsdator gav 8 000 kr i vinst, en
   kontorsdator 2005 2 000 kr. Med den gamla kurvan (0,62 → 1,95) var lokalerna gratis på 80-talet (första kunden
   betalade 34 000 kr, Gatuplan kostade 5 000) och en vägg på 00-talet. `upgrades.priceIndex` följer nu bygg­vinsten:
   2,0 (1983) → 1 (1990) → 0,6 (2004) → 1,2 (2026). Lokaler, bås, löner, belöningar och avgifter följer den.
4. **Monteringen och lagningarna var fasta kronor** (en lagning 2020 gav 540 kr för två minuter). Monteringen är
   mallens avgift × 2,5 och lagningen (700 + 350 per stjärna), båda × prisnivån; konsollagning 600 + 250 per
   svårighet. (`orders.MONTERING`, `LAGNING`, `konsolrep.konFee`)
5. **Personalen gick alltid back.** En nyanställd kostade ~3 500 kr/min men drog in ~2 000; alla sa upp sig.
   Lönen är nu (150 + 60 per stat-poäng) × prisnivån (`dator/staff.js LON`), och varje tekniker gör att kunderna
   kommer 20 % tätare (`shop.staffDrag`), annars tog teknikern bara spelarens jobb.
6. **Lokalerna 6–9 var 150 000 – 1,2 milj** och gick inte att nå: nu 8, 26, 35, 60, 100, 130, 200 och 400 tusen
   (1990 års kronor).
7. **Filialerna** gav 9 000 kr/min var och miljoner som inte gick att använda: nu 2 500 kr/min, kostar 120 000.
8. **Döda delar.** Delar som slutat säljas låg kvar för evigt. Vid årsskiftet köps byggdelar som inte hör till
   något jobb upp för 40 % (`game.clearDeadStock`, `shop.restlager`); bokslutet visar raden «Restlager».
   Färdiga datorer ingår inte – en fjolårsmodell i montern kan nu säljas för 85 % (`fardiga.fardigOrder`).
9. **Färdigbyggda** gav en femtedel av ett eget bygge och gick back på lagret: påslaget är nu pal × 2 (16–30 %),
   ungefär en tredjedel av ett eget bygge. 00-talets mål är «Sälj 8 färdigbyggda» (20 hann ingen).
10. **Staden tömdes.** Konkurs kräver nu att minst fyra andra butiker finns kvar och chansen är 8 % per kvartal efter
    fyra år bakom dig; sex reservbutiker (Datakällaren, Kretsen Data, PC-Lagret, Klick.nu, Respawn, TechTorget)
    öppnar när staden har färre än fyra. (`rival.js MIN_OPEN`, `KONKURS_KVAR`, `KONKURS_CHANS`)
11. **Dagens belöning och uppdragen** blev 1 % av intäkterna när monteringen steg: × 2,5 (`karriar-text.BELONING`).

## Kvar och osäkert

- 80-talet tar 92 min för en vanlig spelare (målet 45–90), mest för att 80-talsbyggena är långsamma.
- Väggarna: 2–3 per karriär på 20–35 min, oftast medan man sparar till Varuhuset eller Imperiet.
- Efter Imperiet (vanlig ~216 min av 314) finns inget mer att köpa; filialerna ger då pengar utan mål. Slarvig
  (korta pass) får dessutom mycket «medan du var borta» (24 % av intäkterna) och slutar med 3 milj.
- Artiondenas kapitel blir sällan helt klara (0,7–1,7 av 5): målen kräver bestämda kundbeställningar.
- Simuleringen är en modell: byggtiderna (130–200 s per dator), hur ofta spelaren tittar runt och hur mycket som
  köps in är uppskattningar. Kör om `tools/balans.mjs` efter större ändringar.
