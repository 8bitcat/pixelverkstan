// Händelser ur Sveriges datorhistoria som styr efterfrågan, priser och kundflöde – och
// ställer spelaren inför ett val, som i Game Dev Story. Effekterna gäller i `dur` år.
// Ingen DOM här – körs även i Node (tools/handelser.mjs).
//
// effect-nycklar (game.eventMul / game.eventVal):
//   spawn, patience, products, hi, lo, diag  – faktorer (fler kunder, tålamod, produktkunder,
//                                              dyra/billiga mallar, diagnosavgift)
//   cats: { gpu: 2 }     – kundmallar som kräver kategorin blir vanligare
//   price: { gpu: 1.8 }  – grossistens pris per kategori ('all' = allt)
//   sales: { gamer: 1.5 } – modellförsäljning per användning ('all' = alla)
//   repair: 0.4          – andel kunder med trasig dator (normalt 0,2)
//   bonus: 300           – extra kronor per färdig beställning
//   direkt vid valet: money, stars (rykte), hype { use: +0.3 }, stock { partId: n },
//   stockCat { cat: n } (n av årets billigaste tillåtna), bulk { n, use, name, mul }
import { $t } from '../../core/i18n.js';
export const EVENTS = [
  { id: 'hemdator83', year: 1983, dur: 2, icon: '🏠', title: $t('Hemdatorvågen'), text: $t('Commodore 64 säljer som smör i solsken – varenda unge vill ha en, och föräldrarna tror att de ska lära sig programmera. Grossisten erbjuder ett parti.'),
    effect: { products: 2 }, choices: [
      { id: 'parti', label: $t('Ta partiet: 6 st C64 för 12 000 kr'), cost: 12000, effect: { stock: { 'k-c64': 6 } }, text: $t('Sex Commodore 64 kommer i en låda. Du behöver en TV-hörna för att sälja dem.') },
      { id: 'nej', label: $t('Nej tack, jag säljer PC'), text: $t('Du håller dig till PC-klonerna. Ungarna går till leksaksaffären.') }] },
  { id: 'compis85', year: 1985, dur: 2, icon: '🏫', title: $t('Datorn i skolan'), text: $t('Skolstyrelsen köper in datorer till klassrummen. Anbud tas emot från lokala butiker – om man har en färdig skolmodell att visa upp.'),
    effect: { lo: 1.4 }, choices: [
      { id: 'anbud', label: $t('Lägg anbud: 6 skoldatorer'), need: 'model:skola', effect: { bulk: { n: 6, use: 'skola', name: $t('Skolstyrelsen'), mul: 0.9 } }, text: $t('Anbudet gick igenom! Sex datorer ska levereras – se till att delarna finns i lagret.') },
      { id: 'nej', label: $t('Låt bli'), text: $t('Skolan köper från stan i stället.') }] },
  { id: 'dmz86', year: 1986, dur: 1, icon: '📰', title: $t('Datormagazin startar'), text: $t('Sveriges nya datortidning testar allt som säljs – även småbutikernas egna modeller. Ett bra betyg där märks i kassan.'),
    effect: {}, choices: [
      { id: 'prenumerera', label: $t('Prenumerera och skicka in en modell (400 kr)'), cost: 400, effect: { hype: { all: 0.25 }, stars: 3 }, text: $t('Redaktionen nämner butiken i nästa nummer.') },
      { id: 'nej', label: $t('Tidningar, pyttsan'), text: $t('Du läser den i kiosken i stället.') }] },
  { id: 'amiga87', year: 1987, dur: 2, icon: '🎨', title: $t('Amiga 500 – tonårsrummens kung'), text: $t('4096 färger och samplat ljud. Alla vill se den i skyltfönstret – och sedan köpa en PC ändå, säger du hoppfullt.'),
    effect: { products: 1.8 }, choices: [
      { id: 'demo', label: $t('Ställ en demo i skyltfönstret (1 500 kr)'), cost: 1500, effect: { spawn: 1.3 }, text: $t('Folk stannar utanför och tittar på Juggler-demon. Fler kommer in.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Skyltfönstret förblir som det är.') }] },
  { id: 'nes88', year: 1988, dur: 2, icon: '🍄', title: $t('Nintendomanin'), text: $t('Super Mario Bros. har nått Sverige. Barnen tjatar, Bergsala levererar, och TV-hörnan är butikens bästa hörn.'),
    effect: { products: 2 }, choices: [
      { id: 'turnering', label: $t('Ordna Mario-turnering i butiken (1 500 kr)'), cost: 1500, effect: { spawn: 1.3, stars: 3 }, text: $t('Kön ringlade ut på gatan. Vinnaren fick en kassett.') },
      { id: 'nej', label: $t('Låt Nintendo vara Nintendo'), text: $t('Du säljer datorer, inte leksaker.') }] },
  { id: 'sb89', year: 1989, dur: 2, icon: '🔊', title: 'Sound Blaster', text: $t('Ett ljudkort som spelen faktiskt stöder. Plötsligt vill alla ha ljud i PC:n. Grossisten har ett parti till bra pris.'),
    effect: { cats: { sound: 3 } }, choices: [
      { id: 'parti', label: $t('Ta partiet: ljudkort −30 % i år (3 000 kr)'), cost: 3000, effect: { price: { sound: 0.7 } }, text: $t('Ljudkorten kostar 30 % mindre hos grossisten resten av året.') },
      { id: 'nej', label: $t('Köp vid behov'), text: $t('Du köper in ljudkort som vanligt.') }] },
  { id: 'win30', year: 1990, dur: 2, icon: '🪟', title: 'Windows 3.0', text: $t('Fönster, mus och Solitaire. Kunderna vill ha mer minne och en VGA-skärm – och undrar vad en "mus" är.'),
    effect: { cats: { ram: 2, gpu: 1.4 }, hi: 1.2 }, choices: [
      { id: 'kurs', label: $t('Håll Windows-kurs för kunderna (800 kr)'), cost: 800, effect: { patience: 1.3, stars: 3 }, text: $t('Kunderna litar på dig. De väntar hellre än går.') },
      { id: 'nej', label: $t('Låt dem klicka själva'), text: $t('Musen får de lära sig hemma.') }] },
  { id: 'sonic91', year: 1991, dur: 2, icon: '💨', title: $t('Sonic mot Mario'), text: $t('Mega Drive mot Super Nintendo på skolgården. TV-hörnan blir slagfält.'),
    effect: { products: 1.6 }, choices: [
      { id: 'bada', label: $t('Ställ ut båda i TV-hörnan'), effect: { hype: { all: 0.1 }, spawn: 1.15 }, text: $t('Diplomatiskt. Alla är nöjda – och stannar längre.') },
      { id: 'nej', label: $t('Håll dig utanför'), text: $t('Du låter skolgården avgöra.') }] },
  { id: 'doom93', year: 1993, dur: 2, icon: '👹', title: 'DOOM', text: $t('Ett shareware-spel får hela landet att uppgradera. 486:or, ljudkort och minne flyger ur hyllorna. Killarna vill spela mot varandra över nätverk – i din butik.'),
    effect: { cats: { gpu: 2, sound: 2 }, hi: 1.5, sales: { gamer: 1.5 } }, choices: [
      { id: 'lan', label: $t('Nattöppet DOOM-LAN i butiken (2 000 kr)'), cost: 2000, effect: { spawn: 1.4, stars: 3 }, text: $t('Fyra datorer, en nullmodemkabel och pizza. Alla vill ha en likadan dator.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Du säljer delarna och går hem i tid.') }] },
  { id: 'fdiv94', year: 1994, dur: 1, icon: '🐛', title: $t('Pentium FDIV-buggen'), text: $t('Intels nya processor räknar fel på vissa divisioner. Kunderna som köpt Pentium hos dig kommer tillbaka och undrar.'),
    effect: { repair: 0.35 }, choices: [
      { id: 'byt', label: $t('Byt processor gratis åt kunderna (4 000 kr)'), cost: 4000, effect: { stars: 9 }, text: $t('Dyrt – men alla berättar om butiken som stod för sitt.') },
      { id: 'intel', label: $t('Hänvisa till Intel'), effect: { stars: -6 }, text: $t('Kunderna får ringa Intel själva. Några kommer inte tillbaka.') }] },
  { id: 'win95', year: 1995, dur: 1, icon: '🚀', title: $t('Windows 95-natten'), text: $t('Start-knappen kommer till Sverige vid midnatt. Butiker håller öppet, kön står på gatan. Alla behöver mer minne och större hårddisk.'),
    effect: { spawn: 1.5, cats: { ram: 1.5, storage: 1.5 } }, choices: [
      { id: 'natt', label: $t('Håll öppet till midnatt (1 000 kr)'), cost: 1000, effect: { spawn: 1.35, stars: 3 }, text: $t('Kaffe, kö och Rolling Stones i högtalarna. En natt att minnas.') },
      { id: 'nej', label: $t('Stäng som vanligt'), text: $t('Du sover gott. Konkurrenten fick nattens kunder.') }] },
  { id: 'voodoo96', year: 1996, dur: 2, icon: '🔺', title: '3dfx Voodoo', text: $t('Ett tilläggskort som gör Quake mjukt som smör. "3D-accelerator" blir det nya ordet i annonserna.'),
    effect: { cats: { gpu: 2.5 }, hi: 1.3, sales: { gamer: 1.3 } }, choices: [
      { id: 'demo', label: $t('Demodator med Voodoo i butiken (2 500 kr)'), cost: 2500, effect: { spawn: 1.25, hype: { gamer: 0.3 } }, text: $t('GLQuake i skyltfönstret. Folk står och gapar.') },
      { id: 'nej', label: $t('Avvakta'), text: $t('3D-kort? Det går nog över.') }] },
  { id: 'dreamhack97', year: 1997, dur: 2, icon: '🏟️', title: $t('Dreamhack växer'), text: $t('LAN-partyt i Malung blir störst i Sverige. Killarna släpar sina datorer i bilen – och vill ha snabbare inför nästa.'),
    effect: { sales: { gamer: 1.4 }, cats: { gpu: 1.5 } }, choices: [
      { id: 'sponsra', label: $t('Sponsra LAN-partyt (3 000 kr)'), cost: 3000, effect: { spawn: 1.3, stars: 3, hype: { gamer: 0.3 } }, text: $t('Butikens namn på bannern. Gamers minns.') },
      { id: 'nej', label: $t('Låt bli'), text: $t('Du stannar hemma.') }] },
  { id: 'hempc98', year: 1998, dur: 3, icon: '🏢', title: $t('Hem-PC-reformen'), text: $t('Anställda får hyra en dator av jobbet skattefritt. Företag beställer datorer i klump – till den butik som har en färdig kontorsmodell.'),
    effect: { spawn: 1.3, sales: { kontor: 1.6 } }, choices: [
      { id: 'avtal', label: $t('Teckna avtal: 12 kontorsdatorer'), need: 'model:kontor', effect: { bulk: { n: 12, use: 'kontor', name: $t('Verkstadsbolaget'), mul: 0.92 } }, text: $t('Verkstadsbolaget beställer tolv av din kontorsmodell. Fyll lagret!') },
      { id: 'nej', label: $t('Sälj styckvis'), text: $t('Företagen går till kedjorna. Privatkunderna kommer ändå.') }] },
  { id: 'y2k99', year: 1999, dur: 1, icon: '⏰', title: $t('Y2K-paniken'), text: $t('Ska datorerna stanna vid tolvslaget? Kunderna kommer med gamla burkar och vill ha dem "kontrollerade". Tidningarna eldar på.'),
    effect: { repair: 0.4, spawn: 1.2 }, choices: [
      { id: 'kontroll', label: $t('Sälj Y2K-kontroll (+300 kr per jobb)'), effect: { bonus: 300 }, text: $t('En klisterlapp och en BIOS-titt. Kunderna sover gott.') },
      { id: 'lugna', label: $t('Lugna kunderna gratis'), effect: { stars: 6 }, text: $t('Ärligt – och ryktet växer.') }] },
  { id: 'dotcom00', year: 2000, dur: 1, icon: '📉', title: $t('Dotcom-kraschen'), text: $t('IT-bolagen går omkull och dumpar sina lager. Grossisten säljer billigt – men kunderna håller i plånboken.'),
    effect: { spawn: 0.75 }, choices: [
      { id: 'kop', label: $t('Passa på: allt −30 % hos grossisten i år'), effect: { price: { all: 0.7 } }, text: $t('Du fyller lagret medan andra räds.') },
      { id: 'spara', label: $t('Håll i pengarna'), effect: { stars: 3 }, text: $t('Försiktigt. Kassan står kvar.') }] },
  { id: 'xp01', year: 2001, dur: 2, icon: '🟦', title: 'Windows XP', text: $t('Grönt gräs och blå himmel. XP vill ha minne, och kunderna vill ha XP.'),
    effect: { cats: { ram: 1.6, storage: 1.4 } }, choices: [
      { id: 'ok', label: $t('Uppgraderingspaket: minne + XP'), effect: { spawn: 1.15, hype: { kontor: 0.2 } }, text: $t('Ett färdigt erbjudande i fönstret. Det bet.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Delarna säljer sig själva.') }] },
  { id: 'kondensator02', year: 2002, dur: 3, icon: '💥', title: $t('Kondensatorpesten'), text: $t('Dåligt elektrolyt i asiatiska kondensatorer: moderkort svullnar och dör över hela landet. Reparationskunderna står i kö.'),
    effect: { repair: 0.45 }, choices: [
      { id: 'lod', label: $t('Köp lödstation (2 500 kr): diagnosavgift ×2'), cost: 2500, effect: { diag: 2 }, text: $t('Du byter kondensatorer på löpande band – och tar betalt.') },
      { id: 'nej', label: $t('Laga som vanligt'), text: $t('Du byter hela kort. Det går också.') }] },
  { id: 'cs03', year: 2003, dur: 2, icon: '💣', title: $t('LAN i varje källare'), text: $t('Counter-Strike 1.6. Gymnasieklasser bär ner datorer i källare och spelar tills gryningen. De vill ha mer fps.'),
    effect: { hi: 1.3, cats: { gpu: 1.5 }, sales: { gamer: 1.3 } }, choices: [
      { id: 'lanhyra', label: $t('Hyr ut LAN-utrustning (1 500 kr)'), cost: 1500, effect: { spawn: 1.2, stars: 3 }, text: $t('Switchar och kablar i utlåning. Killarna kommer tillbaka och köper.') },
      { id: 'nej', label: $t('Låt bli'), text: $t('Du säljer, de bär.') }] },
  { id: 'wow04', year: 2004, dur: 2, icon: '⚔️', title: $t('World of Warcraft och Half-Life 2'), text: $t('Två spel samma höst som får alla att uppgradera grafikkortet. Azeroth väntar inte.'),
    effect: { cats: { gpu: 2 }, sales: { gamer: 1.4 } }, choices: [
      { id: 'bundle', label: $t('Sälj spel + grafikkort i paket'), effect: { hype: { gamer: 0.3 }, products: 1.3 }, text: $t('Paketet står vid kassan. Det försvinner.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Grafikkorten går ändå.') }] },
  { id: 'core06', year: 2006, dur: 2, icon: '🧠', title: 'Core 2 Duo', text: $t('Intel slår tillbaka mot Athlon 64 med två kärnor som faktiskt är svala. Alla vill byta processor.'),
    effect: { cats: { cpu: 2 }, hi: 1.3 }, choices: [
      { id: 'ok', label: $t('Uppgraderingskampanj (1 000 kr)'), cost: 1000, effect: { spawn: 1.2 }, text: $t('"Byt hjärna på datorn" står det i fönstret.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Processorerna säljer sig själva.') }] },
  { id: 'crysis07', year: 2007, dur: 2, icon: '🌴', title: '"Can it run Crysis?"', text: $t('Ett spel som ingen dator klarar på max. Kunderna kommer in med frågan – och stora plånböcker.'),
    effect: { hi: 1.6, cats: { gpu: 2.5 }, sales: { gamer: 1.3 } }, choices: [
      { id: 'demo', label: $t('Demodator som kör Crysis (6 000 kr)'), cost: 6000, effect: { spawn: 1.3, hype: { gamer: 0.4 }, stars: 3 }, text: $t('Djungeln på 30 fps i fönstret. Folk stannar.') },
      { id: 'nej', label: $t('Avvakta'), text: $t('Det får de köra hemma.') }] },
  { id: 'kris08', year: 2008, dur: 2, icon: '📉', title: $t('Finanskrisen'), text: $t('Bankerna vacklar och kunderna håller i pengarna. Billigt går, dyrt står kvar.'),
    effect: { spawn: 0.7, patience: 0.85, lo: 1.5, sales: { budget: 1.5, gamer: 0.7 } }, choices: [
      { id: 'rea', label: $t('Rea på hela lagret'), effect: { spawn: 1.3, hype: { budget: 0.3 } }, text: $t('Marginalerna krymper men kunderna kommer.') },
      { id: 'hall', label: $t('Håll ut'), effect: { stars: 3 }, text: $t('Du väntar ut stormen.') }] },
  { id: 'ssd10', year: 2010, dur: 2, icon: '⚡', title: $t('SSD-vågen'), text: $t('Windows startar på tio sekunder. Den som provat en SSD går aldrig tillbaka.'),
    effect: { cats: { storage: 2 } }, choices: [
      { id: 'demo', label: $t('Demo: "starta på 10 sekunder"'), effect: { spawn: 1.2, hype: { kontor: 0.2 } }, text: $t('Stoppuret vid kassan säljer SSD:er.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Diskarna säljer sig själva.') }] },
  { id: 'thailand11', year: 2011, dur: 1, icon: '🌊', title: $t('Översvämningen i Thailand'), text: $t('Fabrikerna som gör halva världens hårddiskar står under vatten. Priserna dubblas på några veckor.'),
    effect: { price: { storage: 2.2 } }, choices: [
      { id: 'kop', label: $t('Köp in hårddiskar innan priset sticker (6 st)'), need: 'money:6000', effect: { stockCat: { storage: 6 } }, text: $t('Sex diskar i lagret till gamla priset.') },
      { id: 'nej', label: $t('Avvakta'), text: $t('Du betalar dubbelt när du behöver.') }] },
  { id: 'nextgen13', year: 2013, dur: 2, icon: '🎮', title: $t('PS4 och Xbox One'), text: $t('Två nya konsoler samma november. TV-hörnan har aldrig varit viktigare.'),
    effect: { products: 1.8 }, choices: [
      { id: 'midnatt', label: $t('Midnattsöppet vid lanseringen (1 500 kr)'), cost: 1500, effect: { spawn: 1.25, stars: 3 }, text: $t('Kön, förköpen, kaffet. Klassiskt.') },
      { id: 'nej', label: $t('Öppna som vanligt'), text: $t('De som vill ha en hittar hit ändå.') }] },
  { id: 'minecraft14', year: 2014, dur: 3, icon: '🧱', title: $t('Minecraft överallt'), text: $t('Varje tioåring vill ha en dator som klarar shaders. Föräldrarna vill ha en som klarar läxor.'),
    effect: { lo: 1.4, sales: { skola: 1.4, budget: 1.3 } }, choices: [
      { id: 'kids', label: $t('Barnhörna med Minecraft i butiken (1 000 kr)'), cost: 1000, effect: { spawn: 1.2, patience: 1.2 }, text: $t('Barnen spelar, föräldrarna handlar i lugn och ro.') },
      { id: 'nej', label: $t('Låt bli'), text: $t('Föräldrarna får hålla i barnen själva.') }] },
  { id: 'vr16', year: 2016, dur: 2, icon: '🥽', title: $t('VR-året'), text: $t('Oculus Rift och HTC Vive kräver GTX 1060 eller bättre. Kunderna vill veta om deras dator "är VR-ready".'),
    effect: { hi: 1.5, cats: { gpu: 2 } }, choices: [
      { id: 'demo', label: $t('VR-demo i butiken (8 000 kr)'), cost: 8000, effect: { spawn: 1.35, hype: { gamer: 0.4 }, stars: 3 }, text: $t('Folk viftar med armarna i skyltfönstret. Alla vill prova.') },
      { id: 'nej', label: $t('Avvakta'), text: $t('VR? Det går nog över. Igen.') }] },
  { id: 'krypto17', year: 2017, dur: 2, icon: '⛏️', title: $t('Kryptobristen'), text: $t('Bitcoin och Ethereum får gruvarbetare att köpa varje grafikkort som finns. Priserna dubblas. Spelarna står utan.'),
    effect: { price: { gpu: 1.8 }, cats: { gpu: 2 } }, choices: [
      { id: 'salj', label: $t('Sälj lagret till gruvarbetarna (+8 000 kr)'), effect: { money: 8000, stars: -6 }, text: $t('Kontanter i handen – och tomma hyllor. Spelarna muttrar.') },
      { id: 'hall', label: $t('Håll korten åt spelarna'), effect: { stars: 6, hype: { gamer: 0.3 } }, text: $t('Ett kort per kund. Ryktet växer.') }] },
  { id: 'fortnite18', year: 2018, dur: 2, icon: '🪂', title: $t('Fortnite-febern'), text: $t('Gratis, på allt, överallt. Barnen vill ha 144 fps och en RGB-tangentbord.'),
    effect: { spawn: 1.3, sales: { gamer: 1.3 } }, choices: [
      { id: 'bygg', label: $t('Färdigbyggd "Fortnite-dator" i fönstret'), effect: { hype: { gamer: 0.3 }, lo: 1.2 }, text: $t('Ett fast pris, ett namn barnen känner igen.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Delarna går ändå.') }] },
  { id: 'pandemi20', year: 2020, dur: 2, icon: '😷', title: $t('Pandemin – alla jobbar hemma'), text: $t('Kontoren stänger och köksborden blir arbetsplatser. Webbkameror, skärmar och kontorsdatorer tar slut. Ingen vågar lämna in något på reparation.'),
    effect: { spawn: 1.4, sales: { kontor: 1.8 }, repair: 0.08, patience: 1.2 }, choices: [
      { id: 'hem', label: $t('Starta hemleverans (3 000 kr)'), cost: 3000, effect: { spawn: 1.3, stars: 6 }, text: $t('Du kör ut datorerna själv. Kunderna vinkar från fönstret.') },
      { id: 'nej', label: $t('Håll butiken öppen som vanligt'), text: $t('Handsprit vid dörren. Folk kommer ändå.') }] },
  { id: 'chip21', year: 2021, dur: 2, icon: '🔌', title: $t('Chipbristen'), text: $t('Fabrikerna hinner inte. Grafikkort och processorer kostar dubbelt – om de finns alls.'),
    effect: { price: { gpu: 2, cpu: 1.4 } }, choices: [
      { id: 'kop', label: $t('Köp in grafikkort medan de finns (4 st)'), need: 'money:12000', effect: { stockCat: { gpu: 4 } }, text: $t('Fyra kort i lagret innan priset sticker.') },
      { id: 'nej', label: $t('Avvakta'), text: $t('Kunderna får vänta – eller betala.') }] },
  { id: 'el22', year: 2022, dur: 1, icon: '💡', title: $t('Elpriserna skenar'), text: $t('Kunderna räknar på watt. Strömsnåla datorer och budgetbyggen är plötsligt moderna.'),
    effect: { sales: { budget: 1.5, gamer: 0.8 }, lo: 1.5, hi: 0.7 }, choices: [
      { id: 'eco', label: $t('Marknadsför "strömsnåla" byggen'), effect: { hype: { budget: 0.3, kontor: 0.2 } }, text: $t('Watt-mätaren står på disken.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Elräkningen får kunderna ta.') }] },
  { id: 'ai23', year: 2023, dur: 3, icon: '🤖', title: $t('AI-vågen'), text: $t('Alla vill träna modeller och rendera med ray tracing. RTX 4090 säljer slut trots priset.'),
    effect: { hi: 1.6, cats: { gpu: 2 }, sales: { media: 1.5 } }, choices: [
      { id: 'ws', label: $t('Profilera butiken mot AI-arbetsstationer (5 000 kr)'), cost: 5000, effect: { spawn: 1.25, hype: { media: 0.4 }, stars: 3 }, text: $t('Företagen ringer.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Korten går ändå.') }] },
  { id: 'switch2', year: 2025, dur: 2, icon: '🔴', title: $t('Switch 2 – köerna ringlar'), text: $t('Nintendos nya konsol lanseras med Mario Kart World. Förbeställningarna tar slut på minuter.'),
    effect: { products: 2 }, choices: [
      { id: 'midnatt', label: $t('Midnattsöppet med förköp (2 000 kr)'), cost: 2000, effect: { spawn: 1.3, stars: 3 }, text: $t('Kön, kaffet, jublet. Sista gången?') },
      { id: 'nej', label: $t('Öppna som vanligt'), text: $t('De som vill ha en hittar hit ändå.') }] },
  // ---- Framtiden 2027–2036 (påhittat, docs/FRAMTIDEN.md) ----
  { id: 'aihem27', year: 2027, dur: 2, icon: '🧠', title: $t('AI:n flyttar hem'), text: $t('Alla vill ha en egen AI-assistent hemma i stället för i molnet. Grafikkort med mycket minne tar slut på en vecka.'),
    effect: { cats: { gpu: 1.8 }, hi: 1.3, price: { gpu: 1.3 } }, choices: [
      { id: 'kurs', label: $t('Kvällskurs i butiken: «Din egen AI» (3 000 kr)'), cost: 3000, effect: { spawn: 1.25, stars: 3, hype: { media: 0.3 } }, text: $t('Fullsatt varje tisdag. Alla går hem med en inköpslista.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Korten går ändå – till den som kommer först.') }] },
  { id: 'fartyg28', year: 2028, dur: 1, icon: '🚢', title: $t('Minnesfartyget på grund'), text: $t('Ett jättefartyg med en halv årsproduktion minne har gått på grund. RAM och SSD:er blir dyra hela året.'),
    effect: { price: { ram: 1.7, storage: 1.4 } }, choices: [
      { id: 'kop', label: $t('Köp in minne innan priset sticker (6 st)'), need: 'money:8000', effect: { stockCat: { ram: 6 } }, text: $t('Sex minneskit i lagret till gamla priset.') },
      { id: 'beg', label: $t('Sälj begagnat minne ur gamla datorer'), effect: { lo: 1.3, stars: 2 }, text: $t('Billiga byggen med begagnat minne. Kunderna tycker att det är smart.') },
      { id: 'nej', label: $t('Avvakta'), text: $t('Kunderna får betala – eller vänta på nästa båt.') }] },
  { id: 'ratt29', year: 2029, dur: 3, icon: '🔧', title: $t('Rätt att reparera'), text: $t('Den nya lagen säger att allt ska gå att laga och att reservdelar ska finnas i tio år. Folk slutar slänga – de lämnar in.'),
    effect: { repair: 0.35, diag: 1.2 }, choices: [
      { id: 'verkstad', label: $t('Bygg ut verkstaden (6 000 kr)'), cost: 6000, effect: { patience: 1.3, stars: 4, bonus: 200 }, text: $t('Två bänkar till och en skylt: «Vi lagar allt.» Kön går fort.') },
      { id: 'nej', label: $t('Fortsätt som vanligt'), text: $t('Reparationerna kommer ändå. Det blir trångt på bänken.') }] },
  { id: 'dronare30', year: 2030, dur: 2, icon: '🚁', title: $t('Drönarleveranserna'), text: $t('Paketen landar på balkongerna inom en timme. Folk beställer delar hem – men vem ska skruva ihop dem?'),
    effect: { spawn: 0.85, lo: 0.8 }, choices: [
      { id: 'bygg', label: $t('Erbjud «Vi bygger det du beställt» (2 000 kr)'), cost: 2000, effect: { spawn: 1.3, stars: 3, bonus: 150 }, text: $t('Kunderna kommer in med sina drönarpaket och går ut med en färdig dator.') },
      { id: 'egen', label: $t('Egen drönarleverans (12 000 kr)'), cost: 12000, effect: { spawn: 1.4, hype: { kontor: 0.2, gamer: 0.2 } }, text: $t('Butikens drönare surrar över taken med logga på magen.') },
      { id: 'nej', label: $t('Låt dem flyga'), text: $t('Några kunder försvinner upp i luften.') }] },
  { id: 'kvant31', year: 2031, dur: 2, icon: '⚛️', title: $t('Kvantdatorn i fickan?'), text: $t('En kvällstidning skriver att kvantdatorer snart finns i mobilen. Ingen vet vad det betyder, men alla vill uppgradera.'),
    effect: { hi: 1.4, spawn: 1.15 }, choices: [
      { id: 'forklara', label: $t('Skylt i fönstret: «Vi förklarar kvant – gratis»'), effect: { stars: 5, patience: 1.2 }, text: $t('Folk kommer in för att fråga och går ut med ett nytt grafikkort.') },
      { id: 'hype', label: $t('Sälj allt som «kvantredo» (+6 000 kr)'), effect: { money: 6000, stars: -5 }, text: $t('Kassan klingar. Några kommer tillbaka och undrar vad «kvantredo» betydde.') }] },
  { id: 'robot32', year: 2032, dur: 3, icon: '🤖', title: $t('Robotåret'), text: $t('Hushållsrobotarna blir billiga nog för vanligt folk. Varje robot vill ha en server hemma – och varje server vill ha service.'),
    effect: { cats: { gpu: 1.4 }, repair: 0.3, sales: { kontor: 1.3 } }, choices: [
      { id: 'avtal', label: $t('Teckna avtal med bostadsrättsföreningen: 8 servrar'), need: 'model:kontor', effect: { bulk: { n: 8, use: 'kontor', name: $t('BRF Robotgården'), mul: 0.9 } }, text: $t('Åtta servrar till robotarna i föreningen. Fyll lagret!') },
      { id: 'nej', label: $t('Låt robotarna sköta sig själva'), text: $t('Det gör de. Nästan.') }] },
  { id: 'holo33', year: 2033, dur: 2, icon: '🌐', title: $t('Hologrammen kommer'), text: $t('Holoskärmar på varje köksbord. Kunderna vill se datorn i 3D innan de köper den.'),
    effect: { products: 1.8, hi: 1.3 }, choices: [
      { id: 'disk', label: $t('Holodisk i skyltfönstret (10 000 kr)'), cost: 10000, effect: { spawn: 1.35, stars: 4, hype: { gamer: 0.3 } }, text: $t('En snurrande dator i naturlig storlek svävar i fönstret. Folk stannar på trottoaren.') },
      { id: 'nej', label: $t('Platta skärmar duger'), text: $t('Kunderna får föreställa sig resten.') }] },
  { id: 'retro35', year: 2035, dur: 2, icon: '📼', title: $t('Retrovågen'), text: $t('Alla tröttnar på hologram. Plötsligt vill tonåringarna ha klickiga tangentbord, beiga lådor och spel på kassett.'),
    effect: { sales: { gamer: 1.3, budget: 1.3 }, lo: 1.3, products: 1.4 }, choices: [
      { id: 'hylla', label: $t('Retrohylla med gamla konsoler (4 000 kr)'), cost: 4000, effect: { spawn: 1.25, stars: 3 }, text: $t('Den gamla 8-bitarskonsolen i fönstret drar fler än hologrammen.') },
      { id: 'nej', label: $t('Bara sälja'), text: $t('Retron går över. Igen.') }] },
];
export const EVENT = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
export const MUL_KEYS = ['spawn', 'patience', 'products', 'hi', 'lo', 'diag'];
export const MAP_KEYS = ['cats', 'price', 'sales'];
export const NOW_KEYS = ['money', 'stars', 'hype', 'stock', 'stockCat', 'bulk'];
export const EFFECT_KEYS = [...MUL_KEYS, ...MAP_KEYS, ...NOW_KEYS, 'repair', 'bonus'];
// nästa händelse som inte setts, i årsordning
export const nextEvent = (year, seen) => EVENTS.filter((e) => e.year <= year && !seen.includes(e.id)).sort((a, b) => a.year - b.year)[0] || null;
// vad ett val kräver: 'model:kontor' = en kontorsmodell som säljs, 'money:6000' = pengar
export function needText(need, game) {
  if (!need) return '';
  const [k, v] = need.split(':');
  if (k === 'model') return (game.models || []).some((m) => m.use === v && m.state === 'sale') ? '' : $t`kräver en ${v === 'kontor' ? $t('kontorsmodell') : v === 'skola' ? $t('skolmodell') : $t`${v}-modell`} som säljs`;
  if (k === 'money') return game.money >= +v ? '' : $t`kräver ${v} kr`;
  return '';
}
