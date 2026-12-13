// 🧽 Spelarnamn (App Store-riktlinje 1.2): bara bokstäver, siffror och mellanslag, kort, och en liten lista med fula
// ord på svenska och engelska som gör att namnet byts. Ren data utan importer – servern (server/src/kompisar.js)
// använder samma fil, så namnet rensas både i appen och innan det når kompisarna.
//
//   rensaNamn(text, max = 12, reserv = '')  → namnet: tecken som inte är bokstav/siffra/mellanslag bort, mellanslag
//                                            ihop, max tecken; innehåller det ett fult ord blir det reserv
//   fultNamn(text)                         → true om namnet innehåller ett fult ord

// Hela ordet eller som början/slut på namnet. Skrivs i gemener utan åäö-variant – jämförelsen tvättar namnet först
// (gemener, 0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s, åä→a, ö→o, bara a–z kvar).
const DELAR = [
  // engelska
  'fuck', 'fuk', 'fck', 'shit', 'bitch', 'cunt', 'cock', 'dick', 'pussy', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'rape', 'rapist',
  'nazi', 'nazist', 'hitler', 'porn', 'penis', 'vagina', 'asshole', 'bastard', 'retard', 'wanker', 'twat', 'dildo', 'boob', 'tits',
  // svenska
  'fitta', 'fitt', 'kuk', 'hora', 'horunge', 'knull', 'runk', 'slyna', 'neger', 'javla', 'jaevla', 'helvete', 'satan', 'mongo', 'cp',
  'bog', 'idiot', 'kukhuvud', 'rov', 'skit', 'fan', 'pitt', 'snopp', 'balle', 'porr',
];
// korta ord som bara räknas när de står ensamma (annars Fanny, Bogdan, Skitlöst …)
const ENSAMMA = new Set(['fan', 'bog', 'rov', 'skit', 'cp', 'kuk', 'hora', 'fitt', 'tits', 'boob', 'balle', 'pitt', 'satan', 'idiot', 'rape', 'dick', 'cock', 'fuk', 'fck', 'nazi']);

const tvatta = (s) => String(s || '').toLowerCase()
  .replace(/[åäáàâ@4]/g, 'a').replace(/[öóòô0]/g, 'o').replace(/[éèê3]/g, 'e').replace(/[1íì!|]/g, 'i').replace(/[5$]/g, 's').replace(/7/g, 't')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function fultNamn(text) {
  const t = tvatta(text);
  const ord = t.split(/[^a-z]+/).filter(Boolean);
  const ihop = ord.join('');
  for (const d of DELAR) {
    if (ENSAMMA.has(d)) { if (ord.includes(d)) return true; continue; }
    if (ihop.includes(d)) return true;
  }
  return false;
}

export function rensaNamn(text, max = 12, reserv = '') {
  let s = String(text ?? '').normalize('NFC');
  s = Array.from(s).filter((c) => /[\p{L}\p{N} ]/u.test(c) && !/[\p{M}]/u.test(c)).join('');
  s = s.replace(/\s+/g, ' ').trim();
  s = Array.from(s).slice(0, max).join('').trim();
  if (!s) return reserv;
  return fultNamn(s) ? reserv : s;
}
