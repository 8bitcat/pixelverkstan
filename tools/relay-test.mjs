// Prov av den egna servern pixelverkstan.8bitcat.io: reläet (js/core/relay.js) och kompisarna (js/core/kompis.js).
//   node tools/relay-test.mjs [--bara lokal|rela|kompis|webb] [--webb http://localhost:8781]
// 1) lokal:  kompislogiken (server/src/kompisar.js) i Node med lagring i minnet och en låtsas-APNs: notisens text och
//            topic, högst en per kompis och två timmar, död pushkod bort, «spelar nu».
// 2) rela:   fem klienter mot den LIVE servern: värd + fyra gäster (den femte får «fullt»), meddelanden åt alla håll,
//            utom/en, flyktiga meddelanden, stora meddelanden, gäst och värd tappar uppkopplingen och kommer tillbaka
//            (inget peer-leave, det som skickades under tiden kommer fram), peer-leave, drop, värden stänger.
// 3) kompis: två testidentiteter mot den LIVE servern blir kompisar, status och rum syns, notisvägen till Apple
//            (låtsas-pushkod → BadDeviceToken = Apple tog vår nyckel), inbjudningssidan, ta bort, glöm.
// 4) webb:   relay.js i Chromium (Playwright, två sidor med tools/relay-sida.html) – kräver en http-server
//            (python -m http.server 8781 i repots rot). Skärmdumpar i tools/out/relay-*.png.
import { createRequire } from 'module';
import http from 'node:http';
const ROT = 'D:/GamesProjects/pixelverkstan';
const OUT = ROT + '/tools/out/';
const args = process.argv.slice(2);
const bara = args.includes('--bara') ? args[args.indexOf('--bara') + 1] : null;
const WEBB = args.includes('--webb') ? args[args.indexOf('--webb') + 1] : 'http://localhost:8781';
const SRV = 'https://pixelverkstan.8bitcat.io';
let fel = 0, ok = 0;
const kolla = (c, m) => { if (c) { ok++; console.log('OK   ' + m); } else { fel++; console.log('FEL  ' + m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function vanta(fn, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch { /* igen */ } await sleep(50); } return false; }
const del = (namn) => !bara || bara === namn;

// ------------------------------------------------------------------ 1) lokal logik
if (del('lokal')) {
  console.log('\n== 1) kompislogiken lokalt (minne + låtsas-APNs)');
  const { KompisLogik, NOTIS_MS, SPELAR_MS } = await import('../server/src/kompisar.js');
  const m = new Map(), kopia = (v) => (v === undefined ? undefined : structuredClone(v));
  const lager = {
    async get(k) { return Array.isArray(k) ? new Map(k.filter((x) => m.has(x)).map((x) => [x, kopia(m.get(x))])) : kopia(m.get(k)); },
    async put(k, v) { if (typeof k === 'string') m.set(k, kopia(v)); else for (const [a, b] of Object.entries(k)) m.set(a, kopia(b)); },
    async delete(k) { if (Array.isArray(k)) { for (const x of k) m.delete(x); return; } return m.delete(k); },
  };
  // låtsas-APNs: pushkoder som börjar på 'dead' är döda
  const fatt = [];
  const apns = http.createServer((req, res) => {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
      const tok = req.url.split('/').pop();
      fatt.push({ tok, topic: req.headers['apns-topic'], auth: req.headers.authorization, body: JSON.parse(b) });
      if (tok.startsWith('dead')) { res.writeHead(400, { 'content-type': 'application/json' }); res.end('{"reason":"BadDeviceToken"}'); }
      else { res.writeHead(200); res.end(); }
    });
  });
  await new Promise((r) => apns.listen(0, '127.0.0.1', r));
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const pk = Buffer.from(await crypto.subtle.exportKey('pkcs8', kp.privateKey)).toString('base64');
  const env = { APNS_KEY: `-----BEGIN PRIVATE KEY-----\n${pk}\n-----END PRIVATE KEY-----`, APNS_KEY_ID: 'TESTKEY', TEAM_ID: 'TEAM', TOPIC: 'io.eightbitcat.computerstoretycoon', APNS_HOST: `http://127.0.0.1:${apns.address().port}` };
  let nu = Date.UTC(2026, 11, 13, 12);
  const L = new KompisLogik(lager, env, () => nu);
  const anrop = async (vag, d) => (await L.svara(new Request('https://x' + vag, { method: 'POST', body: JSON.stringify(d) }))).json();
  const A = await anrop('/spelare', { namn: 'Alva', sprak: 'sv', token: 'a'.repeat(64) });
  const B = await anrop('/spelare', { namn: 'Bosse', sprak: 'en', token: 'b'.repeat(64) });
  const C = await anrop('/spelare', { namn: 'Cissi', sprak: 'sv', token: 'dead' + 'c'.repeat(60) });
  const id = (x) => ({ pid: x.pid, hemlig: x.hemlig });
  kolla(A.ok && /^[A-HJ-NP-Z2-9]{6}$/.test(A.kod) && /^[0-9a-f]{32}$/.test(A.hemlig), `ny identitet: kod ${A.kod}, hemlighet 32 hex`);
  await anrop('/bjud', { ...id(B), kod: A.kod });
  kolla(fatt.at(-1)?.body.aps.alert.body === 'Alva är nu din kompis i Computer Store Tycoon' || fatt.at(-1)?.body.aps.alert.body === 'Bosse är nu din kompis i Computer Store Tycoon', `ny kompis → notis: «${fatt.at(-1)?.body.aps.alert.body}»`);
  await anrop('/bjud', { ...id(C), kod: A.kod });
  const fore0 = fatt.length;
  let s = await anrop('/status', { ...id(A), lage: { ar: 1994, lokal: 'Gatuplan', rykte: 7, pengar: 2, spelar: true } });
  const tillB = fatt.slice(fore0).find((f) => f.tok === 'b'.repeat(64));
  kolla(s.notiser.forsok === 2 && s.notiser.skickade === 1, `börjar spela → notis till 2 kompisar, 1 gick fram (Cissis kod död): ${JSON.stringify(s.notiser)}`);
  kolla(tillB?.topic === 'io.eightbitcat.computerstoretycoon' && /^bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(tillB.auth), 'topic = bundle-id, ES256-JWT i authorization');
  kolla(tillB?.body?.aps?.alert?.body === 'Alva is playing Computer Store Tycoon now – help out in the store' && tillB.body.lank === 'kompis' && tillB.body.kod === A.kod, `text på mottagarens språk (en): «${tillB?.body?.aps?.alert?.body}»`);
  const tillC = fatt.slice(fore0).filter((f) => f.tok.startsWith('dead')).length;
  s = await anrop('/oppnat', { ...id(A), rum: 'QWER' });
  kolla(s.notiser.forsok === 0, 'samma kompis inom två timmar: ingen ny notis (och Cissis döda kod är borttagen)');
  kolla(tillC === 1 && !m.has('t:dead' + 'c'.repeat(60)), 'död pushkod borttagen ur lagringen');
  let k = await anrop('/kompisar', { ...id(B) });
  kolla(k.kompisar[0]?.spelarNu && k.kompisar[0].lage.rum === 'QWER' && k.kompisar[0].lage.ar === 1994, 'Bosse ser Alva spela nu i rum QWER, år 1994');
  nu += SPELAR_MS + 1000;
  k = await anrop('/kompisar', { ...id(B) });
  kolla(!k.kompisar[0].spelarNu && k.kompisar[0].lage.rum === null, 'efter 3 min utan livstecken: inte «spelar nu», rummet döljs');
  nu += NOTIS_MS;
  // Bosse spelar själv → får ingen notis
  await anrop('/status', { ...id(B), lage: { ar: 2001, spelar: true } });
  const fore = fatt.length;
  s = await anrop('/status', { ...id(A), lage: { ar: 1995, spelar: true } });
  kolla(s.notiser.forsok === 0 && fatt.length === fore, 'den som själv spelar nu får ingen notis');
  nu += NOTIS_MS + SPELAR_MS;
  s = await anrop('/status', { ...id(A), lage: { ar: 1996, spelar: true } });
  kolla(s.notiser.skickade === 1, 'efter två timmar: notis igen');
  const sv = await anrop('/spelare', { ...id(B), namn: 'Bosse', sprak: 'sv' });
  nu += NOTIS_MS + SPELAR_MS;
  await anrop('/status', { ...id(A), lage: { spelar: true } });
  kolla(fatt.at(-1).body.aps.alert.body === 'Alva spelar Computer Store Tycoon nu – hjälp till i butiken', `svensk text: «${fatt.at(-1).body.aps.alert.body}»`);
  kolla(sv.hemlig === undefined, 'hemligheten lämnas bara ut när identiteten skapas');
  const fel1 = await anrop('/bjud', { ...id(A), kod: A.kod }), fel2 = await anrop('/status', { pid: A.pid, hemlig: '0'.repeat(32), lage: {} });
  kolla(fel1.fel === 'egen' && fel2.fel === 'nyckel', 'egen kod → egen, fel hemlighet → nyckel');
  // namnfiltret (js/core/namnfilter.js) och blockeringen (App Store-riktlinje 1.2)
  const ful = await anrop('/spelare', { namn: 'B1tch', sprak: 'sv' });
  const tecken = await anrop('/spelare', { namn: '<b>Ola</b> 😀!', sprak: 'sv' });
  kolla(ful.namn === 'Kompis' && tecken.namn === 'bOlab', `namnfiltret: «B1tch» → «${ful.namn}», «<b>Ola</b> 😀!» → «${tecken.namn}»`);
  let kb = await anrop('/kompisar', { ...id(B) });
  kolla(kb.kompisar.some((k) => k.pid === A.pid), 'Bosse och Alva är kompisar före blockeringen');
  const blk = await anrop('/blockera', { ...id(A), kompis: B.pid });
  kb = await anrop('/kompisar', { ...id(B) });
  const ka = await anrop('/kompisar', { ...id(A) });
  kolla(blk.ok && !kb.kompisar.some((k) => k.pid === A.pid) && !ka.kompisar.some((k) => k.pid === B.pid), 'Alva blockerar Bosse: borta åt båda hållen');
  const igen = await anrop('/bjud', { ...id(B), kod: A.kod });
  kolla(igen.ok === false && igen.fel === 'kod', `Bosse kan inte lägga till Alva igen (fel ${igen.fel}, som en okänd kod)`);
  const hav = await anrop('/bjud', { ...id(A), kod: B.kod });
  kolla(hav.ok && (await anrop('/kompisar', { ...id(B) })).kompisar.some((k) => k.pid === A.pid), 'Alva bjuder själv in Bosse: spärren hävs och de är kompisar igen');
  kolla((await anrop('/blockera', { ...id(A), kompis: A.pid })).fel === 'kompis', 'man kan inte blockera sig själv');
  apns.close();
}

// ------------------------------------------------------------------ 2) reläet live
if (del('rela')) {
  console.log('\n== 2) reläet mot wss://pixelverkstan.8bitcat.io');
  const { Relay } = await import('../js/core/relay.js');
  const logg = (r, namn) => { r.fick = []; r.handelser = []; for (const t of ['hej', 'cmd', 'tick', 'stor', 'bara', 'medan']) r.on(t, (m, from) => r.fick.push({ t, from, m })); for (const t of ['peer-join', 'peer-leave', 'host-leave']) r.on(t, (m, from) => r.handelser.push(t + (from ? ':' + from : ''))); r.namn = namn; return r; };
  const v = logg(new Relay(), 'värd');
  const t0 = Date.now();
  const kod = await v.host();
  kolla(/^[A-Z]{4}$/.test(kod) && v.role === 'host' && v.id === 'host', `värden öppnade rum ${kod} (${Date.now() - t0} ms)`);
  let ann = await (await fetch(`${SRV}/rum/${kod}`)).json();
  kolla(ann.finns === true && ann.gaster === 0 && ann.max === 4, `rumsannonsen: ${JSON.stringify(ann)}`);
  const fejk = new Relay();
  let felText = ''; try { await fejk.join(kod === 'ZZZZ' ? 'ZZZY' : 'ZZZZ'); } catch (e) { felText = e.message; }
  kolla(/Hittar inget rum/.test(felText), `fel kod: «${felText}»`);
  const g = [];
  for (let i = 1; i <= 4; i++) { const r = logg(new Relay(), 'gäst' + i); await r.join(kod); g.push(r); }
  kolla(await vanta(() => v.handelser.filter((h) => h.startsWith('peer-join')).length === 4), `fyra gäster med: ${v.handelser.join(', ')}`);
  kolla(g.every((r) => r.hostConn && r.role === 'client') && v.conns.size === 4, 'gästerna har hostConn, värden har 4 conns');
  kolla(v.status().broker === 'pixelverkstan.8bitcat.io' && v.status().mode === 'via servern', `status(): ${JSON.stringify(v.status())}`);
  const g5 = new Relay(); felText = ''; try { await g5.join(kod); } catch (e) { felText = e.message; }
  kolla(/fullt/.test(felText), `femte gästen: «${felText}»`);
  // värd → alla, alla utom en, en
  v.broadcast({ t: 'hej', n: 1 });
  v.broadcast({ t: 'hej', n: 2 }, g[0].id);
  v.sendTo(g[1].id, { t: 'bara', n: 3 });
  kolla(await vanta(() => g.every((r, i) => r.fick.filter((f) => f.t === 'hej').length === (i === 0 ? 1 : 2))), 'broadcast till alla, och alla utom gäst1');
  kolla(g.every((r) => r.fick.every((f) => f.from === 'host')), 'gästerna får allt från "host"');
  kolla(g[1].fick.some((f) => f.t === 'bara') && !g[0].fick.some((f) => f.t === 'bara') && !g[2].fick.some((f) => f.t === 'bara'), 'sendTo når bara gäst2');
  // gäst → värd
  g.forEach((r, i) => r.send({ t: 'cmd', i }));
  kolla(await vanta(() => v.fick.filter((f) => f.t === 'cmd').length === 4), 'fyra kommandon gäst → värd');
  kolla(g.every((r, i) => v.fick.find((f) => f.t === 'cmd' && f.m.i === i)?.from === r.id), 'värden ser rätt avsändare (gästens id)');
  kolla(g.every((r) => !r.fick.some((f) => f.t === 'cmd')), 'gästerna ser inte varandras kommandon');
  // flyktiga: många tick i rad slås ihop, det sista kommer fram
  for (let i = 1; i <= 50; i++) v.broadcast({ t: 'tick', i });
  kolla(await vanta(() => g[2].fick.filter((f) => f.t === 'tick').at(-1)?.m.i === 50), `50 tick i rad → ${g[2].fick.filter((f) => f.t === 'tick').length} framme, sista = 50`);
  // stort meddelande (som 'welcome' med många kunder)
  const stor = 'x'.repeat(300000);
  v.sendTo(g[3].id, { t: 'stor', s: stor });
  kolla(await vanta(() => g[3].fick.find((f) => f.t === 'stor')?.m.s.length === 300000), 'meddelande på 300 kB kommer fram');
  kolla(Date.now() - g[0].lastRecv < 15000, 'lastRecv uppdateras');
  // ett viktigt meddelande försvinner på vägen (som när en anslutning dör mitt i): mottagaren ser luckan, ber om det
  // igen och får allt i rätt ordning, en gång
  const riktig = v.ws.send.bind(v.ws);
  let tappade = 0;
  v.ws.send = (ram) => { if (!tappade && String(ram).includes('"tappas"')) { tappade++; return; } return riktig(ram); };
  v.sendTo(g[2].id, { t: 'hej', n: 'tappas' });
  v.sendTo(g[2].id, { t: 'hej', n: 'efter-tappet' });
  v.ws.send = riktig;
  kolla(await vanta(() => g[2].fick.filter((f) => f.t === 'hej').map((f) => f.m.n).slice(-2).join() === 'tappas,efter-tappet'), `tappat meddelande kom fram ändå, i ordning (omsända ${v.stats.resent}, tappade ${tappade})`);
  await sleep(1500);
  kolla(g[2].fick.filter((f) => f.m.n === 'tappas').length === 1 && v.lank(g[2].id).logg.length === 0, 'bara en gång, och värdens logg är tom efter kvittensen');
  // gäst tappar uppkopplingen och kommer tillbaka
  console.log('   … gäst1 tappar uppkopplingen');
  g[0].ws.close(4100, 'prov');
  await sleep(50);
  kolla(g[0].status().mode === 'återansluter …', `gäst1 status under tappet: ${g[0].status().mode}`);
  v.sendTo(g[0].id, { t: 'medan', n: 'värd→gäst1 under tappet' });
  g[0].send({ t: 'medan', n: 'gäst1→värd under tappet' });
  kolla(await vanta(() => g[0].isOpen(), 10000), `gäst1 tillbaka (återanslutningar ${g[0].stats.reconnects})`);
  kolla(await vanta(() => g[0].fick.some((f) => f.t === 'medan') && v.fick.some((f) => f.t === 'medan' && f.from === g[0].id)), 'det som skickades under tappet kom fram åt båda hållen');
  kolla(!v.handelser.some((h) => h.startsWith('peer-leave')), 'värden fick inget peer-leave');
  // värden tappar uppkopplingen och kommer tillbaka
  console.log('   … värden tappar uppkopplingen');
  v.ws.close(4100, 'prov');
  kolla(await vanta(() => g[1].status().mode === 'värden återansluter …', 4000), `gäst2 status: ${g[1].status().mode}`);
  g[1].send({ t: 'medan', n: 'gäst2→värd när värden var borta' });
  kolla(await vanta(() => v.isOpen(), 10000), `värden tillbaka (återanslutningar ${v.stats.reconnects})`);
  kolla(await vanta(() => v.fick.some((f) => f.t === 'medan' && f.from === g[1].id)), 'gäst2:s meddelande kom fram till värden efteråt');
  kolla(await vanta(() => g[1].status().mode === 'via servern'), 'gästerna ser att värden är tillbaka');
  kolla(!v.handelser.some((h) => h.startsWith('peer-leave')) && v.conns.size === 4 && !g.some((r) => r.handelser.includes('host-leave')), 'ingen märkte något: 4 gäster kvar, inget host-leave');
  v.broadcast({ t: 'hej', n: 'efter' });
  kolla(await vanta(() => g.every((r) => r.fick.some((f) => f.m.n === 'efter'))), 'broadcast fungerar efter värdens återanslutning');
  // gäst lämnar
  g[3].close();
  kolla(await vanta(() => v.handelser.includes('peer-leave:' + g[3].id)), 'gäst4 stängde → peer-leave hos värden');
  // värden kopplar bort en gäst
  v.drop(g[2].id);
  kolla(await vanta(() => g[2].handelser.includes('host-leave')), 'drop(gäst3) → gäst3 får host-leave');
  ann = await (await fetch(`${SRV}/rum/${kod}`)).json();
  kolla(ann.gaster === 2, `två gäster kvar enligt servern: ${JSON.stringify(ann)}`);
  // värden stänger
  v.close();
  kolla(await vanta(() => g[0].handelser.includes('host-leave') && g[1].handelser.includes('host-leave')), 'värden stängde → alla gäster får host-leave');
  ann = await (await fetch(`${SRV}/rum/${kod}`)).json();
  kolla(ann.finns === false, 'rummet finns inte längre');
  for (const r of g) r.close();
  // samma kod kan tas av en ny värd, och en upptagen kod ger en ny
  const v2 = new Relay(), v3 = new Relay();
  const k2 = await v2.host(kod), k3 = await v3.host(kod);
  kolla(k2 === kod && k3 !== kod && /^[A-Z]{4}$/.test(k3), `önskad kod ${kod} → ${k2}; samma kod igen → ny kod ${k3}`);
  v2.close(); v3.close();
}

// ------------------------------------------------------------------ 3) kompisar live
if (del('kompis')) {
  console.log('\n== 3) kompisar mot https://pixelverkstan.8bitcat.io');
  const minne = () => { const o = {}; return { getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } }; };
  const A = await import('../js/core/kompis.js?a'), B = await import('../js/core/kompis.js?b');
  A.sattLagring(minne()); B.sattLagring(minne());
  A.installera({ namn: 'Provare A', sprak: 'sv' }); B.installera({ namn: 'Provare B', sprak: 'sv' });
  const a = await A.jag(), b = await B.jag();
  kolla(/^[0-9a-f]{20}$/.test(a.pid) && /^[A-HJ-NP-Z2-9]{6}$/.test(a.kod) && a.kod !== b.kod && A.minKod() === a.kod, `två identiteter: ${a.kod}, ${b.kod}`);
  kolla(A.kompisLank() === `${SRV}/k/${a.kod}` && A.kodUrLank(`computerstoretycoon://kompis/${a.kod}`) === a.kod && A.kodUrLank(A.kompisLank()) === a.kod, 'kompisLank / kodUrLank');
  let e1 = null; try { await A.bjud(a.kod); } catch (e) { e1 = e; }
  let e2 = null; try { await A.bjud('ZZZZZ2'); } catch (e) { e2 = e; }
  kolla(e1?.fel === 'egen' && e2?.fel === 'kod', `egen kod: «${e1?.message}» · okänd kod: «${e2?.message}»`);
  const r = await B.bjud(A.kompisLank());
  kolla(r.ny && r.kompis.kod === a.kod && r.kompis.namn === 'Provare A', 'B bjöd in A med länken → kompisar');
  let la = await A.kompisar();
  kolla(la.length === 1 && la[0].pid === b.pid && la[0].spelarNu === false, 'A ser B (spelar inte än)');
  const st = await B.rapporteraStatus({ ar: 1996, lokal: 'Kvartersbutiken', butik: 'Bs Data', rykte: 9, pengar: B.pengarNiva(250000), spelar: true });
  kolla(st.ok && st.spelarNu, 'B rapporterar läget');
  const hopp = await B.rapporteraStatus({ ar: 1996, lokal: 'Kvartersbutiken', spelar: true });
  kolla(hopp.hoppad === 'nyss', 'en ny status inom en minut hoppas över');
  la = await A.kompisar();
  kolla(la[0].spelarNu && la[0].lage.ar === 1996 && la[0].lage.lokal === 'Kvartersbutiken' && la[0].lage.pengar === 3 && la[0].lage.rykte === 9, `A ser B spela nu: ${JSON.stringify(la[0].lage)}`);
  await B.oppnatRum('PVRT');
  la = await A.kompisar();
  kolla(la[0].lage.rum === 'PVRT', 'A ser B:s öppna rum PVRT');
  // notisvägen till Apple: en påhittad pushkod hos A → Apple svarar BadDeviceToken (det betyder att vår nyckel godtogs)
  await A.registreraPush('ab'.repeat(32));
  await B.rapporteraStatus({ ar: 1996, spelar: false }, { tvinga: true });
  const n = await B.rapporteraStatus({ ar: 1997, spelar: true }, { tvinga: true });
  kolla(n.notiser.forsok === 1 && /BadDeviceToken/.test(String(n.notiser.svar)), `notis till A: ${JSON.stringify(n.notiser)} (BadDeviceToken = Apple godtog JWT:n och topic)`);
  const n2 = await B.oppnatRum('PVRS');
  kolla(n2.notiser.forsok === 0, 'den döda pushkoden togs bort');
  const sida = await fetch(`${SRV}/k/${b.kod}`, { headers: { 'accept-language': 'sv-SE' } }), html = await sida.text();
  kolla(sida.status === 200 && html.includes('Provare B') && html.includes(`computerstoretycoon://kompis/${b.kod}`) && html.includes('id6846566603'), 'inbjudningssidan /k/<kod>: namn, djuplänk, App Store');
  const okand = await fetch(`${SRV}/k/ZZZZZ2`);
  kolla(okand.status === 404, 'okänd kod → 404-sida');
  await A.taBort(b.pid);
  kolla((await A.kompisar()).length === 0 && (await B.kompisar()).length === 0, 'ta bort → borta åt båda hållen');
  A.sattServer('http://127.0.0.1:9'); let e3 = null; try { await A.kompisar(); } catch (e) { e3 = e; } A.sattServer();
  kolla(e3?.fel === 'nat' && /svarar inte/.test(e3.message), `utan nät: «${e3?.message}»`);
  await A.glom(); await B.glom();
  kolla(A.minKod() === null, 'glöm: identiteterna borttagna');
}

// ------------------------------------------------------------------ 4) i webbläsaren
if (del('webb')) {
  console.log(`\n== 4) relay.js i Chromium (${WEBB}/tools/relay-sida.html)`);
  let nar = false; try { nar = (await fetch(WEBB + '/tools/relay-sida.html')).ok; } catch { /* */ }
  if (!nar) { console.log(`HOPPAR ÖVER: ingen http-server på ${WEBB} (python -m http.server 8781)`); }
  else {
    const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    const sidfel = [];
    const sida = async (namn) => {
      const ctx = await browser.newContext({ viewport: { width: 812, height: 640 } });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => sidfel.push(`[${namn}] ${e.message}`));
      p.on('console', (m) => { if (m.type() === 'error') sidfel.push(`[${namn}] ${m.text()}`); });
      await p.goto(WEBB + '/tools/relay-sida.html');
      await p.waitForFunction(() => window.T?.ready);
      return p;
    };
    const pv = await sida('värd'), pg = await sida('gäst');
    const kod = await pv.evaluate(() => T.host());
    const gid = await pg.evaluate((k) => T.join(k), kod);
    kolla(await vanta(() => pv.evaluate((id) => T.r.conns.has(id), gid)), `webbläsare: värd ${kod}, gäst ${gid} med`);
    await pv.evaluate(() => T.r.broadcast({ t: 'hej', fran: 'värdens flik' }));
    await pg.evaluate(() => T.r.send({ t: 'chat', text: 'hej från gästens flik' }));
    kolla(await vanta(() => pg.evaluate(() => T.fick.some((f) => f.t === 'hej' && f.from === 'host'))), 'gästen fick värdens broadcast');
    kolla(await vanta(() => pv.evaluate((id) => T.fick.some((f) => f.t === 'chat' && f.from === id), gid)), 'värden fick gästens meddelande');
    // gästens uppkoppling bryts i webbläsaren
    await pg.evaluate(() => T.r.ws.close(4100, 'prov'));
    await pv.evaluate(() => T.r.broadcast({ t: 'hej', fran: 'under tappet' }));
    kolla(await vanta(() => pg.evaluate(() => T.r.isOpen() && T.fick.some((f) => f.m.fran === 'under tappet')), 10000), 'gästen återansluter i webbläsaren och får det som skickades under tappet');
    kolla(await pv.evaluate(() => !T.logg.some((l) => l.includes('gick') && l.startsWith('←'))), 'värden märkte inget avbrott');
    await pv.screenshot({ path: OUT + 'relay-vard.png' });
    await pg.screenshot({ path: OUT + 'relay-gast.png' });
    await pg.evaluate(() => T.r.close());
    kolla(await vanta(() => pv.evaluate((id) => !T.r.conns.has(id) && T.logg.some((l) => l.includes(id + ' gick')), gid)), 'gästen stängde → peer-leave i värdens flik');
    await pv.screenshot({ path: OUT + 'relay-vard-efter.png' });
    await pv.evaluate(() => T.r.close());
    // inbjudningssidan på en iPhone 13 mini
    const K = await import('../js/core/kompis.js?webb');
    const minne = {}; K.sattLagring({ getItem: (k) => minne[k] ?? null, setItem: (k, v) => { minne[k] = String(v); }, removeItem: (k) => { delete minne[k]; } });
    const jag = await K.jag({ namn: 'Provbutiken', sprak: 'sv' });
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, locale: 'sv-SE', deviceScaleFactor: 2 });
    const pk = await ctx.newPage();
    await pk.goto(K.kompisLank(jag.kod)); await pk.waitForTimeout(800);
    const knapp = await pk.locator('a.knapp').first().boundingBox();
    kolla((await pk.textContent('body')).includes('Provbutiken vill driva datorbutik med dig!') && knapp.height >= 44, `inbjudningssidan: namnet syns, knappen ${Math.round(knapp.height)} pt hög`);
    await pk.screenshot({ path: OUT + 'relay-inbjudan.png' });
    await K.glom();
    kolla(sidfel.length === 0, `inga sidfel${sidfel.length ? ': ' + sidfel.join(' | ') : ''}`);
    console.log('   skärmdumpar: tools/out/relay-vard.png, relay-gast.png, relay-vard-efter.png, relay-inbjudan.png');
    await browser.close();
  }
}

// ------------------------------------------------------------------ 5) det riktiga spelet med relay.js i stället för net.js
// Ingen fil ändras: Playwright byter ut js/core/net.js mot en rad som exporterar Relay som Net (så som main.js ska
// göra när bytet görs). Värd + kompis: lobby, gemensam butik, kompisens köp syns hos värden.
if (del('spel')) {
  console.log(`\n== 5) spelets samarbetsläge med relay.js (${WEBB}/index.html, net.js utbytt i webbläsaren)`);
  let nar = false; try { nar = (await fetch(WEBB + '/index.html')).ok; } catch { /* */ }
  if (!nar) console.log(`HOPPAR ÖVER: ingen http-server på ${WEBB}`);
  else {
    const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    const sidfel = [];
    const spelare = async (namn, farg) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const p = await ctx.newPage();
      await p.route('**/js/core/net.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "export { Relay as Net, cleanCode, makeCode } from './relay.js';" }));
      p.on('pageerror', (e) => sidfel.push(`[${namn}] ${e.message}`));
      await p.goto(WEBB + '/index.html');
      await p.evaluate(() => localStorage.clear());
      await p.evaluate(async ([n, c]) => { const A = await import(new URL('js/core/avatar.js', location.href).href); A.saveAvatar({ ...A.loadAvatar(), name: n, color: c }); }, [namn, farg]);
      await p.reload(); await p.waitForTimeout(600);
      return p;
    };
    try {
      const host = await spelare('Pappa', '#f5c542'), kid = await spelare('Ville', '#ff7ab6');
      await host.click('#m-coop'); await host.click('#c-host'); await host.click('[data-pick="0"]'); await host.click('[data-year="1991"]');
      await host.waitForFunction(() => window.PV?.net?.code, null, { timeout: 20000 });
      const kod = await host.evaluate(() => PV.net.code);
      kolla(await host.evaluate(() => PV.net.constructor.name === 'Relay'), `spelet kör relay.js, rum ${kod}`);
      await kid.click('#m-coop'); await kid.fill('#c-code', kod); await kid.click('#c-join'); await kid.click('[data-pick="0"]');
      await host.waitForFunction(() => document.querySelectorAll('.lobby-player').length === 2, null, { timeout: 20000 });
      await kid.waitForFunction(() => document.querySelectorAll('.lobby-player').length === 2, null, { timeout: 20000 });
      kolla(true, 'båda syns i lobbyn');
      const lobbytext = await host.textContent('#lobby');
      kolla(lobbytext.includes('pixelverkstan.8bitcat.io') && lobbytext.includes('via servern'), 'lobbyn: «Signal via pixelverkstan.8bitcat.io · via servern»');
      await host.screenshot({ path: OUT + 'relay-spel-lobby.png' });
      await host.click('#l-start');
      await host.waitForFunction(() => window.PV?.game && !document.querySelector('#shop').classList.contains('hidden'), null, { timeout: 30000 });
      await kid.waitForFunction(() => window.PV?.game && !document.querySelector('#shop').classList.contains('hidden'), null, { timeout: 30000 });
      await kid.waitForTimeout(1200);
      const m0 = await Promise.all([host.evaluate(() => PV.game.money), kid.evaluate(() => PV.game.money)]);
      kolla(m0[0] === m0[1] && m0[0] > 0, `samma kassa hos båda (${m0})`);
      kolla(await host.evaluate(() => PV.floor.players.length === 2) && await kid.evaluate(() => PV.floor.players.length === 2), 'två avatarer i butiken hos båda');
      await kid.click('[data-h="shop"]'); await kid.waitForSelector('[data-kit]'); await kid.click('[data-kit]');
      kolla(await vanta(() => host.evaluate(() => PV.game.deliveries.length === 1), 10000), 'kompisens köp syns hos värden');
      kolla(await vanta(() => kid.evaluate((m) => PV.game.money < m, m0[0]), 10000), 'kassan uppdateras hos kompisen');
      await kid.keyboard.press('Escape').catch(() => {});
      await kid.waitForTimeout(600);
      await host.screenshot({ path: OUT + 'relay-spel-vard.png' });
      await kid.screenshot({ path: OUT + 'relay-spel-kompis.png' });
      kolla(sidfel.length === 0, `inga sidfel${sidfel.length ? ': ' + sidfel.join(' | ') : ''}`);
      console.log('   skärmdumpar: tools/out/relay-spel-lobby.png, relay-spel-vard.png, relay-spel-kompis.png');
    } catch (e) { kolla(false, 'spelprovet: ' + String(e.message).split('\n')[0]); }
    await browser.close();
  }
}

console.log(`\n${fel ? 'FEL' : 'ALLT GRÖNT'}: ${ok} ok, ${fel} fel`);
process.exit(fel ? 1 : 0);
