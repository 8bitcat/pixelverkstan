// Parodinamn i appen Computer Store Tycoon (Carls beslut 2026-12-12: «parodinamn i appen, webben behåller de riktiga»).
// Märken, produktserier, konsoler och speltitlar byts mot namn som är lätta att känna igen men inte är varumärket:
// Intel → Intol, NVIDIA → NVIDEA, PlayStation → PlayStasion, Super Mario → Super Marco. Modellnummer och årtal står kvar.
//
// Bara i appen (js/core/applage.js). Webben (GitHub Pages) visar de riktiga namnen som förut. Tabellen är ren data och
// körs också i Node (tools/parodi.mjs, tools/parodi-lista.mjs).
//
// Var det läggs på (main.js/parts/index.js anropar, allt bara när APPLAGE = 'app'):
//   parodiDel(p)       varje del och produkt i loadParts(): brand, name, desc, spec … (originalet sparas i p.ekta)
//   parodi(text)       fri text: händelser, kundrepliker, ordermallar, konsolreparationen, DOS/Windows på skärmen …
//   pixeltext          core/pixfont.js setTextFilter(parodi): allt som ritas med pixeltypsnitten (logotyper på delarna,
//                      skyltar, skrivbordets skärm) och canvasens fillText går genom parodi()
//   startDomParodi()   en MutationObserver som byter i all text i DOM:en (dialoger, HUD, toasts) – ett skyddsnät
// Matchningen tar hänsyn till ordgränser och behåller versaler/gemener (NVIDIA → NVIDEA, nvidia → nvidea).
// Förkortningar (AMD, ATI, VIA …) matchas bara med versaler, så att svenska ord som «via» lämnas i fred.
// Märken som också är vanliga ord (Diamond, Delta, Team …) byts bara i fältet brand och först i delens namn.

// [riktigt, parodi] – ALLA märken som förekommer i katalogen (tools/parodi-lista.mjs listar dem)
export const MARKEN = [
  // processorer, grafik och moderkort
  ['Intel', 'Intol'], ['AMD', 'AMB'], ['NVIDIA', 'NVIDEA'], ['ATI', 'AIT'], ['3dfx', '3dfox'], ['Cyrix', 'Cyrex'],
  ['IBM', 'IMB'], ['NEC', 'NEK'], ['Harris', 'Harrys'], ['Siemens', 'Siemenz'], ['Texas Instruments', 'Texaz Instrument'],
  ['UMC', 'UMK'], ['IDT', 'IDF'], ['Rise', 'Rize'], ['VIA', 'VIO'], ['Motorola', 'Motorolla'], ['Mostek', 'Mostec'],
  ['ASUS', 'ASOS'], ['MSI', 'MZI'], ['Gigabyte', 'Gigabite'], ['ASRock', 'ASRack'], ['EVGA', 'EVGO'], ['Sapphire', 'Saffire'],
  ['PowerColor', 'PowerKolor'], ['Zotac', 'Zotak'], ['XFX', 'XFZ'], ['Palit', 'Palitt'], ['Gainward', 'Gainword'],
  ['Inno3D', 'Inno4D'], ['HIS', 'HYS'], ['Abit', 'Abitt'], ['Diamond', 'Diamant'], ['Leadtek', 'Leadtec'], ['Club 3D', 'Klubb 3D'],
  ['Biostar', 'Biostarr'], ['Hercules', 'Herkules'], ['BFG', 'BFQ'], ['Point of View', 'Point of Vy'], ['DFI', 'DFJ'],
  ['ECS', 'EKS'], ['Matrox', 'Matrix'], ['VisionTek', 'VisionTec'], ['Soyo', 'Soya'], ['EPoX', 'EPaX'], ['STB', 'STP'],
  ['Sparkle', 'Sparkel'], ['ELSA', 'ELZA'], ['Foxconn', 'Foxkonn'], ['Micronics', 'Mikronics'], ['Chaintech', 'Chaintek'],
  ['Shuttle', 'Shuttel'], ['Supermicro', 'Supermikro'], ['SuperMicro', 'SuperMikro'], ['AOpen', 'AÖppen'], ['AMI', 'AMJ'],
  ['FIC', 'FIK'], ['Tyan', 'Tyen'], ['Trident', 'Tridant'], ['Paradise', 'Paradis'], ['Orchid', 'Orkid'],
  ['Number Nine', 'Number Nio'], ['Video Seven', 'Video Sju'], ['Guillemot', 'Guillemått'], ['Genoa', 'Genua'],
  ['VideoLogic', 'VideoLogik'], ['Tseng Labs', 'Tseng Labb'], ['Sigma Designs', 'Sigma Dezigns'], ['Real3D', 'Real4D'],
  ['Intergraph', 'Intergraf'], ['Canopus', 'Kanopus'], ['Jetway', 'Jetvej'], ['Albatron', 'Albatross'], ['Commell', 'Kommell'],
  ['Amax', 'Amaxx'], ['Iwill', 'Ewill'], ['Elan Vital', 'Elan Vitale'], ['Quadram', 'Quadrum'], ['iBASE', 'iBAZE'],
  ['DTK', 'DTQ'], ['Codegen', 'Kodegen'], ['YY', 'YZ'], ['SiS', 'SyS'], ['SIS', 'SYS'], ['ALi', 'ALy'], ['ALI', 'ALY'],
  ['Award', 'Awerd'], ['Phoenix', 'Fenix'], ['American Megatrends', 'Amerikansk Megatrend'], ['Texas Instr', 'Texaz Instr'], ['Norton', 'Nortan'],
  // minne och lagring
  ['Corsair', 'Corsar'], ['Kingston', 'Kingstone'], ['Samsung', 'Samsong'], ['G.Skill', 'G.Skil'], ['Crucial', 'Krucial'],
  ['Micron', 'Mikron'], ['GeIL', 'GeIK'], ['Mushkin', 'Muskin'], ['Patriot', 'Patriott'], ['TeamGroup', 'TiimGroup'],
  ['Team', 'Tiim'], ['ADATA', 'ADATO'], ['A-DATA', 'A-DATO'], ['XPG', 'XPQ'], ['PNY', 'PNZ'], ['OCZ', 'OKZ'],
  ['Hynix', 'Hynex'], ['SK hynix', 'SK hynex'], ['Simple Technology', 'Simpel Teknologi'], ['Viking', 'Vikinga'],
  ['TwinMOS', 'TwinMOZ'], ['Infineon', 'Infinion'], ['Qimonda', 'Qimunda'], ['Kingmax', 'Kingmaxx'], ['PQI', 'PQJ'],
  ['Silicon Power', 'Silikon Power'], ['Lexar', 'Lexor'], ['SanDisk', 'SandDisk'], ['Sabrent', 'Sabrant'],
  ['Solidigm', 'Solidigma'], ['Western Digital', 'Western Digit'], ['Seagate', 'Seegate'], ['Toshiba', 'Toshibo'],
  ['Hitachi', 'Hitachu'], ['HGST', 'HGSQ'], ['Maxtor', 'Maxtorr'], ['Quantum', 'Kvantum'], ['Fujitsu', 'Fujitzu'],
  ['Conner', 'Konner'], ['Miniscribe', 'Miniskribe'], ['Micropolis', 'Mikropolis'], ['Rodime', 'Rodim'], ['Kalok', 'Kalokk'],
  ['Control Data', 'Kontroll Data'], ['Shugart', 'Shugard'], ['Tandon', 'Tandom'], ['Plextor', 'Plextorr'],
  ['Lite-On', 'Lajt-On'], ['Pioneer', 'Pionjär'], ['Mitsumi', 'Mitsuma'], ['Sony NEC Optiarc', 'Sonny NEK Optiark'],
  ['TEAC', 'TIAC'], ['Panasonic', 'Panasonik'], ['Chinon', 'Kinon'], ['Aztech', 'Aztek'], ['Goldstar', 'Guldstjärna'],
  ['Ricoh', 'Rikoh'], ['Philips', 'Filips'], ['Mitsubishi', 'Mitsubishu'], ['YE-Data', 'YE-Dato'], ['Alps', 'Alpz'],
  ['Qume', 'Kume'], ['Mylex', 'Mylax'], ['Adaptec', 'Adaptek'], ['Jameco', 'Jamecko'], ['Tecmar', 'Tekmar'],
  ['AST Research', 'AZT Research'], ['Everex', 'Everax'], ['Plantronics', 'Plantronix'], ['Cardex', 'Kardex'], ['CFI', 'CFJ'],
  ['Hyundai', 'Hyundei'], ['LG', 'LQ'], ['Oki', 'Okki'], ['Epson', 'Epsonn'], ['HP', 'HQ'], ['Acer', 'Aser'],
  // ljud
  ['Creative', 'Kreativ'], ['Turtle Beach', 'Turtle Beech'], ['Yamaha', 'Yamahu'], ['Media Vision', 'Media Visjon'],
  ['Advanced Gravis', 'Advanced Gravys'], ['Ensoniq', 'Ensoniqq'], ['HT Omega', 'HT Omegga'], ['Roland', 'Rolland'],
  ['TerraTec', 'TerraTek'], ['M-Audio', 'M-Audjo'], ['AdLib', 'AdLibb'], ['Auzentech', 'Auzentek'], ['ESS', 'EZS'],
  ['Aureal', 'Aureol'], ['Hauppauge', 'Hauppauje'],
  // chassin, nätagg, kylning, fläktar
  ['be quiet!', 'be quite!'], ['Cooler Master', 'Kooler Master'], ['Thermaltake', 'Thermaltejk'], ['Fractal Design', 'Fraktal Design'],
  ['NZXT', 'NZXQ'], ['Antec', 'Antek'], ['Lian Li', 'Lian Lii'], ['Seasonic', 'Seasonik'], ['Enermax', 'Enermaxx'],
  ['SilverStone', 'SilverSten'], ['Noctua', 'Noktua'], ['Phanteks', 'Fanteks'], ['Chieftec', 'Chieftek'], ['FSP', 'FSQ'],
  ['Zalman', 'Zalmann'], ['DeepCool', 'DeepKool'], ['Scythe', 'Sickle'], ['Arctic Cooling', 'Arktik Cooling'],
  ['ARCTIC', 'ARKTIK'], ['Arctic', 'Arktik'], ['PC Power & Cooling', 'PC Power & Kooling'], ['Thermalright', 'Thermalrajt'],
  ['Jonsbo', 'Jonsbu'], ['Montech', 'Montek'], ['Super Flower', 'Super Blomma'], ['In Win', 'In Vinn'], ['HYTE', 'HYTA'],
  ['Delta', 'Delto'], ['Tagan', 'Tagann'], ['Chenbro', 'Chenbru'], ['Evercool', 'Everkool'], ['Astec', 'Astek'],
  ['Compucase', 'Kompucase'], ['Enlight', 'Enlajt'], ['Seventeam', 'Seventiim'], ['Sunon', 'Sunonn'], ['Sharkoon', 'Sharkoonz'],
  ['Globalwin', 'Globalvinn'], ['Alpha', 'Alfa'], ['Cryorig', 'Kryorig'], ['ID-COOLING', 'ID-KOOLING'], ['HiPro', 'HiProo'],
  ['Papst', 'Pabst'], ['ebm-papst', 'ebm-pabst'], ['Vantec', 'Vantek'], ['Addtronics', 'Addtronix'], ['Thermalloy', 'Thermalloj'],
  ['Aavid Thermal Technologies', 'Aavidd Thermal Technologies'], ['Swiftech', 'Swiftek'], ['EK', 'EQ'], ['Xigmatek', 'Xigmatec'],
  ['Juko', 'Jukko'], ['Channel Well', 'Kanal Well'], ['Nexus', 'Nexuz'], ['Yate Loon', 'Yate Lune'], ['Kolink', 'Kolinq'],
  ['J&W', 'J&V'], ['Deer', 'Hjort'],
  // konsoler, spelhus och spelföretag
  ['Nintendo', 'Nintenda'], ['Sega', 'Sego'], ['Sony', 'Sonny'], ['Microsoft', 'Macrosoft'], ['Atari', 'Atori'],
  ['Commodore', 'Commodor'], ['SNK', 'SNQ'], ['Valve', 'Valv'], ['Meta', 'Mita'], ['Namco', 'Namko'], ['Capcom', 'Kapkom'],
  ['Konami', 'Konamu'], ['Taito', 'Taitu'], ['Midway', 'Midvej'], ['Arcade1Up', 'Arcade1Upp'], ['Blizzard', 'Blizzerd'],
  ['Rockstar', 'Rockstjärn'], ['Activision', 'Aktivision'], ['Brøderbund', 'Brödderbund'], ['id Software', 'ib Software'],
  ['Epyx', 'Epix'], ['EA', 'EÅ'], ['Rainbow Arts', 'Regnbåge Arts'], ['Psygnosis', 'Psygnozis'], ['DICE', 'DAJS'],
  ['Maxis', 'Maxiz'], ['CD Projekt', 'CD Projäkt'], ['First Star', 'Första Stjärnan'], ['System 3', 'System 4'],
  ['Acclaim', 'Akklaim'], ['Crytek', 'Krytek'], ['Mojang', 'Mojangg'], ['Firebird', 'Eldfågel'], ['Cinemaware', 'Kinemaware'],
  ['Sensible Software', 'Sensibel Software'], ['Eidos', 'Eidoz'], ['Beat Games', 'Beat Spel'], ['Ubisoft', 'Ubisaft'],
  ['Supergiant', 'Superjätte'], ['poncle', 'ponkle'], ['Bethesda', 'Betesda'], ['Iron Gate', 'Järngrind'], ['Larian', 'Lariann'],
  ['Square', 'Skvär'], ['Rare', 'Sällsynt'], ['Epic', 'Episk'], ['FromSoftware', 'FrånSoftware'], ['Technos', 'Teknos'],
  ['Sierra', 'Sjerra'], ['Apple', 'Äpple'], ['Macintosh', 'Macintush'],
];

// Märken som också är vanliga ord: bara i fältet brand och först i delens namn, aldrig i fri text
export const GENERISKA = new Set(['PC', 'Reservdel', 'Diamond', 'Delta', 'Alpha', 'Team', 'Rise', 'Sparkle', 'Square', 'Rare', 'Epic', 'Deer',
  'Viking', 'Quantum', 'Genoa', 'Orchid', 'Paradise', 'Alps', 'Number Nine', 'Video Seven', 'In Win',
  'Simple Technology', 'Point of View', 'Super Flower', 'Channel Well', 'Control Data', 'First Star', 'System 3', 'Beat Games',
  'Iron Gate', 'Silicon Power', 'Media Vision', 'Nexus', 'Shuttle', 'Midway', 'Firebird', 'Juko', 'Amax', 'Codegen', 'YY',
  'Trident', 'Hercules', 'Meta', 'Acclaim', 'Harris', 'Roland', 'Rodime', 'Kalok', 'Tagan']);

// Produktserier och varumärken i delarnas namn (modellnummer står kvar)
export const SERIER = [
  ['GeForce', 'GeFarce'], ['e-GeForce', 'e-GeFarce'], ['Radeon', 'Radeen'], ['Quadro', 'Kvadro'], ['RIVA', 'RIVO'], ['nForce', 'nFarce'],
  ['Voodoo', 'Vodou'], ['All-in-Wonder', 'All-in-Vonder'], ['Millennium', 'Millenium'], ['Pentium', 'Pentiom'],
  ['Celeron', 'Celerun'], ['Xeon', 'Xion'], ['Athlon', 'Athlun'], ['Duron', 'Durun'], ['Sempron', 'Sempran'],
  ['Phenom', 'Phenomen'], ['Opteron', 'Opteran'], ['Ryzen', 'Ryzon'], ['Threadripper', 'Threadrapper'], ['WinChip', 'VinnChip'],
  ['ROG', 'RIG'], ['STRIX', 'STRYX'], ['Strix', 'Stryx'], ['AORUS', 'AURUS'], ['TUF', 'TAF'], ['SUPRIM', 'SUPRYM'],
  ['Founders Edition', 'Grundarutgåvan'], ['Vapor-X', 'Vapör-X'], ['NITRO+', 'NITRU+'], ['WindForce', 'VindForce'],
  ['WINDFORCE', 'VINDFORCE'], ['iCUE', 'iKUE'], ['Vengeance', 'Vengence'], ['Dominator', 'Dominatorn'], ['HyperX', 'HyperZ'],
  ['Ripjaws', 'Ripjawz'], ['TridentX', 'TridantX'], ['Trident Z', 'Tridant Z'], ['Ballistix', 'Ballistax'], ['T-Force', 'T-Farce'],
  ['ValueRAM', 'VärdeRAM'], ['Barracuda', 'Barrakuda'], ['BarraCuda', 'BarraKuda'], ['FireCuda', 'FireKuda'],
  ['IronWolf', 'IronVarg'], ['SkyHawk', 'SkyHök'], ['Caviar', 'Kaviar'], ['Deskstar', 'Deskstjärna'], ['DiamondMax', 'DiamantMax'],
  ['SpinPoint', 'SpinPunkt'], ['VelociRaptor', 'VelociRaptur'], ['Sound Blaster', 'Sound Blastar'], ['SoundBlaster', 'SoundBlastar'],
  ['Audigy', 'Audigi'], ['X-Fi', 'X-Fy'], ['Xonar', 'Xonor'], ['SuperNOVA', 'SuperNOVO'], ['Toughpower', 'Tuffpower'],
  ['MasterBox', 'MasterLåda'], ['Kraken', 'Krakel'], ['GameCube', 'GameKub'], ['PlayStation', 'PlayStasion'],
  ['Xbox', 'Xbax'], ['Game Boy', 'Game Boi'], ['Mega Drive', 'Mega Drajv'], ['Game Gear', 'Game Gir'], ['Master System', 'Mäster System'],
  ['Dreamcast', 'Dreamkast'], ['Neo Geo', 'Neo Gio'], ['Wii', 'Wee'], ['PSP', 'PZP'], ['Amiga', 'Amigo'], ['Steam Deck', 'Stim Deck'],
  ['Steam', 'Stim'], ['Quest 2', 'Kvest 2'], ['Windows', 'Windoors'], ['MS-DOS', 'MZ-DOS'], ['iPhone', 'iFån'],
];

// Speltitlar och spelfigurer (ordvis, så att alla titlar och ordermallar får samma namn)
export const TITLAR = [
  ['Pitfall', 'Pitfell'], ['Boulder Dash', 'Bowlder Dash'], ['Last Ninja', 'Lost Ninja'], ['Mario', 'Marco'], ['Luigi', 'Luiji'],
  ['Zelda', 'Zelja'], ["Link's", "Lynk's"], ['A Link to the Past', 'A Lynk to the Past'], ['Tetris', 'Tetrix'], ['Sonic', 'Sonik'],
  ['NHL', 'NHX'], ['Donkey Kong', 'Donkey Kang'], ["King's Quest", 'Kings Kwest'], ['Prince of Persia', 'Prins of Persia'],
  ['Wolfenstein', 'Wolfenstone'], ['DOOM', 'DUUM'], ['Doom', 'Duum'], ['Myst', 'Myzt'], ['Quake', 'Kwake'], ['Half-Life', 'Half-Lime'],
  ['Counter-Strike', 'Counter-Strajk'], ['Warcraft', 'Warkraft'], ['Crysis', 'Krysis'], ['Minecraft', 'Mynecraft'],
  ['Jumpman', 'Jumpmann'], ['Lode Runner', 'Load Runner'], ['Ghostbusters', 'Ghostbasters'], ['Giana Sisters', 'Gina Sisters'],
  ['Bubble Bobble', 'Bubble Babble'], ['Turrican', 'Turrikan'], ['River Raid', 'River Rajd'], ['Pac-Man', 'Pack-Man'],
  ['Defender of the Crown', 'Defender of the Krown'], ['Shadow of the Beast', 'Shadow of the Beest'], ['Lemmings', 'Lämlarna'],
  ['Sensible Soccer', 'Sensibel Soccer'], ['Pinball Dreams', 'Pinball Drömmar'], ['Alex Kidd', 'Alex Kid'], ['Wonder Boy', 'Wondr Boy'],
  ['Duck Hunt', 'Duck Hunter'], ['Mega Man', 'Mega Mann'], ['Turtles', 'Turtlez'], ['Altered Beast', 'Altered Beest'],
  ['Golden Axe', 'Golden Yxa'], ['Streets of Rage', 'Streets of Range'], ['FIFA', 'FIFO'], ['Columns', 'Kolumns'],
  ['Fatal Fury', 'Fatal Furi'], ['Metal Slug', 'Metal Slog'], ['Crash Bandicoot', 'Krasch Bandicoot'], ['Tomb Raider', 'Tomb Rajder'],
  ['Tekken', 'Tekkan'], ['Metal Gear', 'Metal Gir'], ['Virtua Fighter', 'Virtuo Fighter'], ['NiGHTS', 'NiGHTZ'], ['Ocarina', 'Okarina'],
  ['Crazy Taxi', 'Krejzi Taxi'], ['Shenmue', 'Shenmu'], ['Gran Turismo', 'Gran Turisto'], ['GTA', 'GTÅ'], ['Grand Theft Auto', 'Grand Theft Bil'],
  ['God of War', 'God of Warr'], ['Gears of War', 'Gears of Warr'], ['Pokémon', 'Pokémån'], ['Pokemon', 'Pokemån'], ['Halo', 'Hallå'],
  ['Forza', 'Forsa'], ['Kawashima', 'Kawahima'], ['Lumines', 'Luminez'], ['Project Gotham', 'Projekt Gotham'],
  ['MotorStorm', 'MotorStorrm'], ['LittleBigPlanet', 'LillaStoraPlaneten'], ['Splatoon', 'Splatun'], ['Killzone', 'Killzon'],
  ['Uncharted', 'Uncharterad'], ["Marvel's", 'Marvells'], ['Marvel', 'Marvell'], ['Spider-Man', 'Spindel-Man'],
  ['Smash Bros', 'Smasj Bros'], ['Animal Crossing', 'Animal Korsning'], ['Beat Saber', 'Beat Sabel'], ['Astro Bot', 'Astro Bott'],
  ["Assassin's Creed", "Assassin's Kreed"], ['Vampire Survivors', 'Vampyr Survivors'], ['SimCity', 'SimStad'], ['The Sims', 'The Simsar'],
  ['Age of Empires', 'Age of Empajrs'], ['StarCraft', 'StarKraft'], ['Battlefield', 'Battlefält'], ['Elder Scrolls', 'Elder Skrolls'],
  ['Skyrim', 'Skyrimm'], ['Overwatch', 'Overwatsch'], ['Valheim', 'Valhem'], ["Baldur's Gate", 'Baldurs Grind'],
  ['Final Fantasy', 'Final Fantasi'], ['GoldenEye', 'GoldenÖga'], ['Soulcalibur', 'Soulkalibur'], ['Nintendogs', 'Nintendoggar'],
  ['Witcher', 'Wiccher'], ['Fortnite', 'Fortnajt'], ['Elden Ring', 'Eldens Ring'], ['Cyberpunk', 'Cyberpunkk'],
  ['Space Invaders', 'Space Inkräktare'], ['Galaga', 'Galago'], ['Out Run', 'Out Runn'], ['OutRun', 'OutRunn'],
  ['Double Dragon', 'Dubbel Dragon'], ['Operation Wolf', 'Operation Varg'], ['Final Fight', 'Final Fajt'], ['Street Fighter', 'Street Fajter'],
  ['Mortal Kombat', 'Mortal Kombatt'], ['NBA Jam', 'NBO Jam'], ['NBA', 'NBO'], ['Daytona', 'Daytuna'], ['Time Crisis', 'Time Krisis'],
  ['House of the Dead', 'House of the Döda'], ['Dancing Stage', 'Dansing Stage'], ['Initial D', 'Initial Q'],
  ['Super Nintendo', 'Super Nintenda'], ['Lara Croft', 'Lara Kroft'], ['Pikachu', 'Pikachö'], ['Space Harrier', 'Space Härrier'],
];

const ESC = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const BOK = 'A-Za-z0-9ÅÄÖåäöÉéØøÆæÜü';
const akronym = (s) => /^[A-Z0-9&.\- ]+$/.test(s) && s.replace(/[^A-Z]/g, '').length <= 4 && !/\s/.test(s);
// versaler/gemener som i texten: NVIDIA → NVIDEA, nvidia → nvidea, annars som i tabellen
function somKallan(kalla, ny) {
  const bok = kalla.replace(/[^A-Za-zÅÄÖåäö]/g, '');
  if (bok.length > 1 && bok === bok.toUpperCase()) return ny.toUpperCase();
  if (bok && bok === bok.toLowerCase()) return ny.toLowerCase();
  return ny;
}

// alla par (märken + serier + titlar), längsta först så att «Western Digital» går före ett kortare ord
const ALLA = [...MARKEN, ...SERIER, ...TITLAR];
const fri = ALLA.filter(([a]) => !GENERISKA.has(a));
function bygg(lista, flaggor) {
  if (!lista.length) return null;
  const alt = [...lista].sort((a, b) => b[0].length - a[0].length).map(([a]) => ESC(a)).join('|');
  // svensk genitiv och en siffra direkt efter räknas som ordslut: «Nintendos skruvar» → «Nintendas skruvar», nForce4 → nFarce4
  return new RegExp(`(?<![${BOK}])(${alt})(?=s?(?![${BOK.replace('0-9', '')}]))`, flaggor);
}
// märken som också är vanliga ord («sega kunder», «en gigabyte») byts bara med versal (Sega, SEGA), som förkortningarna
export const KANSLIGA = new Set(['Sega', 'Gigabyte', 'Patriot', 'Steam', 'Award', 'Phoenix', 'Halo', 'Marvel', 'Creative', 'Valve',
  'Arctic', 'Kraken', 'Columns', 'Turtles', 'Lemmings', 'Pioneer', 'Crucial', 'Phenom', 'Millennium', 'Defender of the Crown']);
const skiftad = (a) => akronym(a) || KANSLIGA.has(a);
const fritS = fri.filter(([a]) => skiftad(a)).flatMap(([a, b]) => (akronym(a) ? [[a, b]] : [[a, b], [a.toUpperCase(), b.toUpperCase()]]));
const KARTA_I = new Map(fri.filter(([a]) => !skiftad(a)).map(([a, b]) => [a.toLowerCase(), b]));
const KARTA_S = new Map(fritS);
const RE_I = bygg(fri.filter(([a]) => !skiftad(a)), 'gi');   // ord: oavsett versaler
const RE_S = bygg(fritS, 'g');                                // förkortningar och vanliga ord: bara med versal
const MARKE = new Map(MARKEN.map(([a, b]) => [a.toLowerCase(), b]));

/** Byter märken, serier och titlar i en text. Idempotent: parodi(parodi(t)) === parodi(t). */
export function parodi(text) {
  if (text == null) return text;
  let s = String(text);
  if (!s || !/[A-Za-z]/.test(s)) return s;
  if (RE_I) s = s.replace(RE_I, (m) => somKallan(m, KARTA_I.get(m.toLowerCase()) || m));
  if (RE_S) s = s.replace(RE_S, (m) => KARTA_S.get(m) || m);
  return s;
}
/** Parodin för ett märke (fältet brand), också de generiska. Okänt märke = samma text genom parodi(). */
export function parodiMarke(brand) {
  if (!brand) return brand;
  const b = MARKE.get(String(brand).toLowerCase());
  return b ? somKallan(String(brand), b) : parodi(brand);
}
// ett objekts fält som visas för spelaren
const FALT = ['name', 'desc', 'title', 'sub', 'text', 'label', 'spec'];   // spec: de färdigbyggda datorernas delar (fardiga.js)
/** En del eller produkt ur katalogen: brand, namn och beskrivning. Originalet sparas i p.ekta (logiken läser det). */
export function parodiDel(p) {
  if (!p || p.ekta) return p;
  const ekta = { name: p.name, brand: p.brand };
  Object.defineProperty(p, 'ekta', { value: ekta, enumerable: false, configurable: true });
  if (p.brand) {
    const nyB = parodiMarke(p.brand);
    const n = String(p.brand).length;
    if (typeof p.name === 'string' && p.name.toLowerCase().startsWith(String(p.brand).toLowerCase() + ' ')) p.name = parodiMarke(p.name.slice(0, n)) + p.name.slice(n);
    p.brand = nyB;
  }
  for (const f of FALT) if (typeof p[f] === 'string') p[f] = parodi(p[f]);
  return p;
}
/** Byter i alla strängar i ett objekt/en lista (data som händelser och ordermallar), på plats. Funktioner lämnas. */
export function parodiData(o, djup = 0) {
  if (!o || typeof o !== 'object' || djup > 6) return o;
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') { if (!/^(id|key|cat|icon|platform|socket|engine|kind|look|brand)$/.test(k) || k === 'brand') o[k] = k === 'brand' ? parodiMarke(v) : parodi(v); }
    else if (v && typeof v === 'object') parodiData(v, djup + 1);
  }
  return o;
}
// det riktiga namnet (logik som tittar på produktnamnet, t.ex. vilken processorfamilj det är)
export const ektaNamn = (p) => p?.ekta?.name ?? p?.name ?? '';
export const ektaMarke = (p) => p?.ekta?.brand ?? p?.brand ?? '';

// För testerna: ord som inte får synas någonstans i appen (de tydliga varumärkena)
export const FORBJUDNA = [...new Set(fri.map(([a]) => a).filter((a) => a.length >= 3 && !/^(The|Doom)$/.test(a)))];

// ---------- DOM: allt som visas (dialoger, HUD, toasts, titlar) ----------
let obs = null;
// element med data-ekta behåller sin text: riktiga namn som måste stå kvar, t.ex. «Apple-konto» i köptexten (App Store)
const ekta = (el) => !!el?.closest?.('[data-ekta]');
function tvatta(n) {
  if (n.nodeType === 3 && ekta(n.parentElement)) return;
  if (n.nodeType === 1 && ekta(n)) return;
  if (n.nodeType === 3) { const v = n.nodeValue, ny = parodi(v); if (ny !== v) n.nodeValue = ny; return; }
  if (n.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.nodeName)) return;
  for (const a of ['title', 'placeholder', 'aria-label']) { const v = n.getAttribute?.(a); if (v) { const ny = parodi(v); if (ny !== v) n.setAttribute(a, ny); } }
  if (n.nodeName === 'INPUT' && n.readOnly && n.value) { const ny = parodi(n.value); if (ny !== n.value) n.value = ny; }
  for (const c of n.childNodes) tvatta(c);
}
export function startDomParodi(rot = typeof document !== 'undefined' ? document.body : null) {
  if (!rot || obs) return;
  tvatta(rot);
  if (typeof document !== 'undefined') document.title = parodi(document.title);
  obs = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') tvatta(m.target);
      else if (m.type === 'attributes') tvatta(m.target);
      else for (const n of m.addedNodes) tvatta(n);
    }
  });
  obs.observe(rot, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] });
}
// canvasens fillText (pratbubblor, etiketter i byggvyn)
let canvasKlar = false;
export function parodiCanvas() {
  if (canvasKlar || typeof CanvasRenderingContext2D === 'undefined') return;
  canvasKlar = true;
  const P = CanvasRenderingContext2D.prototype, fill = P.fillText, stroke = P.strokeText, mat = P.measureText;
  P.fillText = function (t, ...r) { return fill.call(this, parodi(t), ...r); };
  P.strokeText = function (t, ...r) { return stroke.call(this, parodi(t), ...r); };
  P.measureText = function (t) { return mat.call(this, parodi(t)); };
}
