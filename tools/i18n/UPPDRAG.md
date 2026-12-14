# Översättaruppdraget: Computer Store Tycoon på ett nytt språk (1.2)

Det här läser varje översättare, en agent per språk eller paket, innan arbetet börjar. Planen finns i
`docs/SPRAK-1.2.md`.

## Spelet

Computer Store Tycoon är ett tycoonspel i pixelstil.
- Spelaren driver en datorbutik i Sverige från 1983 till 2036. Hen bygger datorer åt kunder, lagar konsoler och
  bygger ut lokalen.
- Tonen är lekfull, kort och tydlig, för spelare från cirka 10 år och uppåt.
- Varje text har en svensk källa (`k`, nyckeln) och en granskad engelsk översättning (`en`). Engelskan visar tonen och
  längden. Översätt meningen, inte orden.

## Arbetsgång

1. Skapa paketen: `node tools/i18n-paket.mjs ut <språk>`. Ett paket är `tools/i18n/del/<språk>/<paket>.json`, en lista
   med `{ "k": svensk nyckel, "en": engelska }`.
2. **Översätt `karna-00` först.** Där ligger HUD:en, menyerna och knapparna. Skriv sedan ordlistan
   `tools/i18n/ordlista.<språk>.json`: `{ "engelskt begrepp": "översättning" }` med de 60–100 begrepp som återkommer
   (Wholesaler, Stock, Staff, Career, Reward, Models, Store, order, customer, build, repair, the lokalernas namn nedan,
   årtiondenas namn och så vidare). De andra paketen följer ordlistan.
3. Översätt varje paket till `tools/i18n/ut/<språk>/<paket>.json`, ett objekt `{ "svensk nyckel": "översättning" }`.
   Nyckeln kopieras exakt, tecken för tecken.
4. Skriv in översättningen: `node tools/i18n-paket.mjs in <språk>`. Rätta varje FEL-rad i ut-filen och kör igen tills det
   står «0 med fel».
5. Kontrollera till sist: `node tools/i18n-paket.mjs kolla <språk>` ska ge 100 % och 0 fel. Lämna sedan över till den som
   speltestar (`node tools/sprak-prov.mjs <url> <språk>`).

## Regler (kontrolleras av verktyget)

- **Platshållare:**
  - `{0}`, `{1}` … och `{namn}` ska stå kvar exakt. Ordningen får ändras om språket kräver det.
  - `{0}` är det första uttrycket i den svenska meningen, oftast ett tal, ett belopp eller ett namn.
- **HTML-taggar** (`<b>`, `<br>` …) och **emoji** ska vara med, lika många som i engelskan.
- **Mellanslag** i början eller slutet av nyckeln ska finnas på samma plats i översättningen.
- **Valutan är kronor («kr») på alla språk.** Butiken ligger i Sverige. Räkna aldrig om till en annan valuta.
- **Riktiga varumärken:**
  - Produktnamn, modellnummer och märken (Intel 486, GeForce, Commodore 64 …) översätts inte. Låt dem stå som i den
    svenska nyckeln.
  - Appen byter dem själv mot parodinamn.
  - Skriv aldrig in ett varumärke som inte står i källan (ingen Nintendo, PlayStation eller Mario som inte redan finns där).
- **Spelets namn** «Computer Store Tycoon» och «Pixelverkstan» översätts inte.

## Stil

- **Längd:**
  - Knappar och etiketter i HUD:en ska vara högst lika långa som engelskan.
  - Japanska: högst 4 tecken i helbredd på HUD-knapparna (キャリア, スタッフ).
  - Tyska och nederländska blir lätt långa, så välj det kortaste ordet som är vanligt.
- **Versaler:**
  - SKYLTAR med versaler (BESTÄLL, ÖPPET, BYGG UT HÄR) ska ha versaler även i översättningen på latinska språk.
  - På japanska översätts de som vanlig text. Skyltarna i spelet visar engelska där, så översättningen syns bara i
    listor och dialoger.
- **Tilltal:**
  - Använd du-form där språket har det: «du» (sv, nb, da), «du» (de), «tu» (fr, it, es, pt-BR), «ty» (pl), «sen» (tr),
    «kamu» (id), «bạn» (vi).
  - Japanska: neutral, vänlig ます-form utan överdriven artighet.
  - Nederländska: «je».
- **Lokalerna** (engelska → använd samma bild på ditt språk): Basement Hole → Street Level → Neighborhood Store → Corner
  Store → Computer House → Megastore → Department Store → The Chain → The Empire.
- **Årtionden:** «the 80s» och så vidare skrivs på språkets vanliga sätt (die 80er, les années 80, gli anni '80, 80年代 …).

## Språken

| id | språk | locale | anmärkning |
|---|---|---|---|
| es | spanska | es-ES (används också för es-MX) | neutral spanska, undvik ord som bara finns i Spanien |
| de | tyska | de-DE | |
| fr | franska | fr-FR | smalt mellanslag före ! ? : ; går bra |
| it | italienska | it-IT | |
| pt | portugisiska | pt-BR | brasiliansk portugisiska |
| pl | polska | pl-PL | |
| nl | nederländska | nl-NL | |
| nb | norska (bokmål) | nb-NO | |
| da | danska | da-DK | |
| tr | turkiska | tr-TR | |
| id | indonesiska | id-ID | |
| vi | vietnamesiska | vi-VN | |
| ja | japanska | ja-JP | 25 rader är redan översatta (HUD:en och skyltarna) |
