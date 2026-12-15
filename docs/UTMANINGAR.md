# Utmaningarna – utbyggnaden i Computer Store Tycoon 1.2 (E1–E6)

Kontrolltornet «Bygg om och skicka in» 2026-12-15. 1.1 «Framtiden» ligger hos Apple, så den här utbyggnaden går i
1.2 tillsammans med de 15 språken. Rekommenderade val utan att fråga Carl (rules/appstore.md). Gäller appen och webben.

## E1 Ny värld: Utmaningarna – 12 banor med stigande svårighet
- En egen värld bredvid karriären: 12 utmaningar i olika epoker (1983–2033), var och en ett eget spel med eget
  startår, egna startvillkor (kassa, lokal, personal) och 2–3 mål som ska nås före ett visst år.
- Svårigheten stiger: tidsgränsen blir kortare och målen större. Målen sätts med den riktiga spelmotorn
  (`node tools/utmaning-sim.mjs --prov`): en slarvig spelare klarar de första, en vanlig spelare klarar alla på
  1–2 stjärnor och en skicklig spelare får 3 stjärnor.
- Stjärnor: 3 om målen nås två år före gränsen, 2 om ett år före, 1 annars. Missar man gränsen kan man börja om.
- Utmaning 1 är öppen; nästa öppnas när den förra är klarad. Utmaningspaketet öppnar alla.
- Sparning per utmaning (plats 9001–9012), så karriärens startår påverkas inte.
- Nås från startskärmen (knappen «🏁 Utmaningar» med NYTT-märke) och från webbens meny.

## E2 Figurer: legenderna
Tre legendkollegor som kan anställas i alla spel när man har samlat stjärnor: Lödar-Lena (tekniker, 6 ⭐),
Kassa-Kalle (säljare, 15 ⭐) och Doktor Diod (konsoler och felsökning, 27 ⭐). De har högre stats och lön, och
ritas med egna kläder. Legendpaketet gör dem anställningsbara direkt.

## E3 Föremål: medaljsamlingen
- En medalj per klarad utmaning (brons/silver/guld efter stjärnorna) i fliken Utmaningar.
- Kosmetika: lagerkransen (6 medaljer) och guldjackan (12 medaljer) i avatarredigeraren.
- Hela samlingen (12 medaljer): **Mästarpokalen** står i skyltfönstret i alla spel (+1 rykte).

## E4 Köp (spelbutikens priser, gamla köp oförändrade)
| id | namn | typ | pris |
|---|---|---|---|
| utmaningspaket | Utmaningspaketet | engångsköp | 39 kr (som Alla startår) |
| legendpaket | Legendpaketet | engångsköp | 39 kr (som Robotpaketet) |
- Utmaningspaketet: alla 12 utmaningar öppna direkt och +1 års tidsgräns på dem (stjärnorna räknas som vanligt).
- Legendpaketet: alla tre legenderna kan anställas direkt, i alla spel, med 30 % lägre lön.

## E5 Mål
- Två nya dagliga uppdrag (klara en utmaning, ta 3 stjärnor) i Karriären.
- Game Center: prestationerna «Första utmaningen», «Alla utmaningar», «36 stjärnor», «Alla legender» och topplistan
  «Utmaningsstjärnor».
- In-App Event «Utmaningarna» (CHALLENGE) när 1.2 är godkänd.

## E6 Berätta
- NYTT-märke på knappen Utmaningar och på de nya köpen.
- Notis «🏁 Nya utmaningar!» till den som slutat spela (lokal, en gång) och serverpush efter att 1.2 är ute.
- «Nyheter i versionen» på alla 15 språk.
