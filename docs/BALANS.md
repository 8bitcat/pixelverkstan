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

## Slutspelet och andra balansrundan (dec 2026)

Efter Imperiet fanns inget att köpa och kassan växte till 1,45 milj. Nu finns slutspelet (fliken 👑 Imperiet i
Karriären, `core/slutspel.js`, data i `shops/dator/slutspel.js`): filialnivå 2–3 (80 000 / 170 000, ×1,5 / ×2,1 i
intäkt), två nya stadsdelar (Flygplatsen och Tech-parken, filial 7–8) när alla sex har nivå 2, datormuseet
(16 klassiker i fyra salar, 14 000–60 000 kr, entré varje månad), galan «Årets butik» varje år från Datorhuset
(guld/silver/brons, ribba som höjs, galakampanj 30 000 kr), e-sport i arkadrummet (LAN-kväll → Stadsmästerskapet →
Grand Final, 20 000 / 70 000 / 200 000 kr) och titeln Legend när sex mål är klara. Allt köpbart kräver Imperiet;
galan börjar tidigare men kostar inget. Simuleringen köper slutspelet och räknar galans pokaler, filialnivåer,
museipjäser och e-sport som milstolpar (de bryter väggar).

| Vanlig spelare (3 körningar) | Före | Efter |
|---|---|---|
| 80-, 90-, 00-, 10-, 20-talet (min) | 92 / 73 / 59 / 58 / 32 | **81 / 75 / 60 / 56 / 33** |
| Hela karriären | 5,2 h | 5,1 h |
| Väggar > 15 min | 2,7 per körning, längsta 35 min | **0** |
| Lokalerna (min) | … Kedjan 169, Imperiet 216 | … Kedjan 179, Imperiet 231 |
| Kassa på slutet | 1,45 milj kr | 152 000 kr (1,24 milj köpt i slutspelet) |
| Slutspel till 2026 | – | museet 12/16, 25 pokaler (10 guld), Legend 0/3 – med `--efter 300` Legend i alla tre vid ~335 min |
| Slarvig / skicklig / startkapital | 6,6 / 4,5 / 4,8 h | 6,4 / 4,3 / 4,7 h; Legend 3/3 / 0/3 / 1/3 |
| Väggar slarvig / skicklig | – | 1,3 (21 min) / 0,7 (26 min) |
| Mål i `--mal` | 2 missade | **alla 20 nådda** |

Ändringar för tempot: jobb från före 1988 ger +1 XP (`orders.XP_TIDIG`, 80-talsbyggena är långsamma), Imperiet
kostar 320 000 i stället för 400 000 (`upgrades.js`), och galans pokaler och slutspelets köp fyller tiden
Kedjan → Imperiet → 2026. `BALANS_UTAN_SLUTSPEL=1` kör simuleringen utan slutspelet, `--efter N` spelar N minuter
efter 2026 (eller tills Legend).

## Före och efter, första balansrundan (3 körningar per spelare, samma simulering)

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

## 1.2.2 (2026-12-23, balansagenten)

Mätt med tre pass om dagen (`C:/GamesProjects/balansagenten/adaptrar/computerstoretycoon.mjs`, mål i `mal.json` där).

- **Guiden:** «Ställ ut fler varor» (mål 4) kommer före «Bygg din första dator» (mål 5), så att den första uppgraderingen kommer
  inom en minut. När första beställningen är mottagen stannar spelaren i butiken tills montern är köpt (`lara.monterForst`, `main.js
  onAccept`), och sedan pekar guiden på Bygg. Första kunden väntar hur länge som helst. `game.lara.o = 2` märker den nya ordningen;
  äldre sparningar på mål 5 och 6 flyttas till montern i `game.js load`, så inget mål går förlorat.
- **Huvudkontoret** (`dator/upgrades.js HK`, Karriären → 👑 Imperiet, kräver Imperiet): fyra avdelningar med 20 nivåer var, 80 saker att köpa.
  Regionkontoret (filialerna +3 % per nivå, 60 000), Museibutiken (museets entré +10 %, 50 000), Reklambyrån (+1 poäng på galan,
  70 000) och Budcentralen (lådorna 3 % fortare, 55 000). Grundpriserna är i 1990 års kronor och varje nivå kostar 13 % mer.
  Prov: `tools/slutspel.mjs`.
- **Årens takt** (`orders.XP_TEMPO`): personalens jobb och försäljningen över disk ger en tiondel av sin XP 2000–2005 och hälften
  2006–2035. Efter 2005 fanns förut bara galakampanjen och turneringen att köpa, så längre år gav bara väntan. Nu fyller Huvudkontoret
  dem. Det spelaren bygger själv ger lika mycket som förut. Utmaningarna och den som köpte Tidsmaskinen före 1.2.2 har den gamla
  takten (`game.xpFull`).
- **Erbjudanden:** Välkomstpaketet först, sedan Proffsverkstaden, minst tre timmar emellan. Startkapitalets knapp vid flytten visas när
  Välkomstpaketet har visats. Prov: `tools/erbj-test.mjs`.

## Kvar och osäkert

- Marginalen är liten: vanlig hela karriären 5,1 h mot gränsen 5 h (en enskild körning gav 4,9 h). Simuleringen är
  kaotisk – små ändringar flyttar Imperiet 15–20 min åt båda hållen. Bedöm alltid med `alla 3 --mal`.
- Skicklig har kvar en vägg på upp till 26 min (Kedjan → Imperiet); målet gäller vanlig.
- Legend nås före 2026 bara av slarvig (korta pass, mycket «medan du var borta», 25 %) och ibland startkapital;
  vanlig blir Legend runt en halvtimme efter 2026 – spelet fortsätter efter 2026, och galan hålls varje år.
- Slarvig slutar ändå med 3,7 milj: «borta»-intäkterna är större än slutspelets köp.
- Artiondenas kapitel blir sällan helt klara (0,7–1,7 av 5): målen kräver bestämda kundbeställningar.
- Simuleringen är en modell: byggtiderna (130–200 s per dator), hur ofta spelaren tittar runt och hur mycket som
  köps in är uppskattningar. Kör om `tools/balans.mjs` efter större ändringar.
