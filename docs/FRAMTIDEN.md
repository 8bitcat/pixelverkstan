# Framtiden 2027–2036 – utbyggnaden i Computer Store Tycoon 1.1 (E1–E6)

Kontrolltornet «Expandera allt» 2026-12-14. Rekommenderade val utan att fråga Carl (rules/appstore.md).
Gäller appen (Datorbutiken i 2D) och webben. 3D och hamburgerbaren rörs inte.

## E1 Ny värld: Framtiden 2027–2036
- `LAST_YEAR` 2026 → **2036**: tio nya år (+23 % tidslinje) och ett nytt kapitel «30-talet» (2030–2036);
  kapitlet «20-talet» går 2020–2029.
- Påhittade framtida delar (delarna är framtid, alltså uppfunna – i appen gör parodinamnen resten):
  - Sockel **AM6** (AMD, 2029–2036) och **LGA2000** (Intel, 2028–2036). AM5 och LGA1851 lever till 2029/2028.
  - Minne **DDR6** (2029–2036); DDR5 säljs till 2031.
  - Grafikkort i två nya generationer per tillverkare (2027/28, 2030/31, 2033/34), PCIe 6.0 x16 är samma «PCIe»-buss
    i spelet. Kontakt 12V-2x6 som förut.
  - Lagring: PCIe 6.0 M.2 och påhittade «holo»-lådor nej – bara M.2-SSD:er, större och snabbare.
  - Delar som säljs 2026 (`until` 2026 = «säljs i dag») säljs till 2028 (CPU/GPU-chip från 2025: 2029).
  - Täckningsreglerna gäller även 2027–2036 (två CPU:er och moderkort per sockel och år, två RAM-kit per typ …).
- Kunder: mallarna som slutar 2026 går till 2036, plus tre nya: «Lokal AI-assistent» (2027), «VR-/holorigg» (2029)
  och «Hemmaserver för robothushållet» (2032).
- Konsoler och spel: fyra påhittade framtida konsoler och ~16 spel (egna påhittade titlar, inga riktiga), konsolreparation
  för dem, två arkadmaskiner.
- Händelser 2027–2035 (åtta st, med val), två nya konkurrenter (Drönarlagret 2029, HoloHörnan 2033), prisindex och
  valutakurs till 2036, märkesprogram och märkesbås till 2036.

## E2 Figurer
- **Robotkollegor** (personal): Skruvis T-1 (tekniker, 2028), Kassa-K2 (säljare, 2031) och Allt-i-Allo X3 (2034).
  Ritas som robotar (metallkropp, antenn, LED-ögon). Blir inte trötta, inget humör, högre lön.
- Två nya konkurrenter i staden (se E1) och framtidskunder (VR-visir, neonkläder) från 2030.

## E3 Föremål och samling
- **Framtidens prototyper**: 12 prototyper (Fickkvantdatorn, Holoskärmen, Tankemusen …). En per nytt år 2027–2036 när
  man levererar första bygget det året, och två för kapitlet 30-talet. Visas med pixelikoner i Karriären → Samlingen.
- Komplett samling: **Holoskylten** i butiken (+2 dragningskraft), 5 ⭐ och pengar.
- Kosmetika för avataren: VR-visir, neonjacka och robotarm, låses upp av samlingen (4/8/12).

## E4 Köp (priser som spelets butik; gamla köp ändras inte)
| id | namn | typ | pris |
|---|---|---|---|
| framtidspaket | Framtidspaketet | engångsköp | 39 kr (som Alla startår) |
| robotpaket | Robotpaketet | engångsköp | 39 kr (som Proffsverkstaden) |
| startpaket | Välkomstpaketet (heter så för att inte förväxlas med Grossistens Startpaket) | engångsköp | 29 kr (som Startkapital liten) |
- Framtidspaketet: startåret 2027 «Framtiden» öppet direkt, Holoskylten direkt och 3 prototyper.
- Robotpaketet: Skruvis T-1 kan anställas från första året, robotarnas lön −30 %.
- Välkomstpaketet (för nya spelare): 8 000 kr (följer året) i början av varje nytt spel + prototypen «Startnyckeln».
- Alla startår (redan ute) öppnar även 2027.

## E5 Mål
- Tre nya dagliga uppdrag för framtiden (bygg en AI-dator, anställ/använd robot, sälj en framtidskonsol) och kapitlet 30-talets mål.
- Game Center: topplistorna «Mest intjänat», «Flest byggda datorer», «Längst i tiden (år)» och ~14 prestationer.
- In-App Event «Framtiden öppnar» (MAJOR_UPDATE).

## E6 Berätta
- NYTT-märke på det nya tills det öppnats (Samlingen, Framtiden i Karriären, robotarna i Personal, nya köpen).
- Notis till den som slutat spela: lokal (id 104, en gång, 5 dagar efter senaste spel) och serverpush (en gång) till
  spelare med push som inte spelat på 7 dagar, efter att 1.1 är godkänd.
- «Nyheter i versionen» på svenska och engelska (appens två språk).

## Översättning
Ny text skrivs på svenska i koden (`$t`) och engelskan läggs i egna ordböcker så att flera kan arbeta samtidigt:
`js/i18n/en/framtid-delar.js` (delar, kunder, konsoler, spel, händelser, konkurrenter) och
`js/i18n/en/framtid-mal.js` (kapitel, samling, robotar, köp, uppdrag, Game Center, notiser).
