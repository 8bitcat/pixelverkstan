// Kurser för datorbutikens personal (core/staff.js sköter logiken). Priser i grundårets kronor,
// räknas upp med prisindex. time = sekunder borta från jobbet.
// Månadslönen (core/staff.js salaryFor): [bas, per stat-poäng] × prisindex. Med standardtalen 900/350 kostade en nyanställd
// ~3 500 kr i minuten medan en tekniker tjänar ~2 000 kr i minuten på sina byggen – personalen gick alltid back och
// slutade när lönen inte räckte (tools/balans.mjs). Nu går en tekniker med ett par tusen kronor plus i minuten.
import { $t } from '../../core/i18n.js';
export const LON = [150, 60];
export const COURSES = [
  { id: 'dos', name: $t('MS-DOS, BIOS och jumprar'), stat: 'bygg', cost: 1200, time: 40, year: 1983, desc: $t('Grunderna: sätta ihop en PC utan att något ryker.') },
  { id: 'lod', name: $t('Lödkurs på Komvux'), stat: 'service', cost: 1500, time: 45, year: 1983, desc: $t('Byta kondensatorer utan att bränna kortet.') },
  { id: 'konsol', name: $t('Konsolreparation – från NES till PlayStation'), stat: 'service', unlocks: 'konsol', cost: 2500, time: 50, year: 1986, desc: $t('Teknikern får laga konsoler på konsolbänken (Service +1).') },
  { id: 'salj1', name: $t('Säljkurs: "Har du tänkt på grafikkortet?"'), stat: 'salj', cost: 2000, time: 40, year: 1983, desc: $t('Merförsäljning med ett leende.') },
  { id: 'novell', name: 'Novell CNE', stat: 'service', cost: 6000, time: 60, year: 1990, desc: $t('Nätverk och felsökning på riktigt.') },
  { id: 'aplus', name: 'CompTIA A+', stat: 'bygg', cost: 3500, time: 50, year: 1993, desc: $t('Certifikatet varenda tekniker vill ha.') },
  { id: 'salj2', name: $t('Kundpsykologi'), stat: 'salj', cost: 4000, time: 50, year: 1995, desc: $t('Läsa av vem som vill ha det bästa – och vem som vill ha det billigaste.') },
  { id: 'mcse', name: 'Microsoft MCSE', stat: 'service', cost: 8000, time: 60, year: 1998, desc: $t('Windows-servrar och registerpyssel.') },
  { id: 'cisco', name: 'Cisco CCNA', stat: 'service', cost: 9000, time: 60, year: 2000, desc: $t('Routrar, switchar och kabelskåp.') },
  { id: 'vatten', name: $t('Vattenkylning och kabeldragning'), stat: 'bygg', cost: 5000, time: 50, year: 2008, desc: $t('Snyggt, tyst och läckagefritt.') },
  { id: 'salj3', name: $t('Sociala medier för butiker'), stat: 'salj', cost: 3000, time: 40, year: 2010, desc: $t('Bilder på byggen som folk delar.') },
  // Framtiden 2027–2036
  { id: 'aifel', name: $t('AI-assisterad felsökning'), stat: 'service', cost: 7000, time: 50, year: 2027, desc: $t('Teknikern frågar AI:n – och vet när den har fel.') },
  { id: 'robot', name: $t('Robotunderhåll'), stat: 'bygg', cost: 9000, time: 60, year: 2030, desc: $t('Smörja leder, byta batterier och lugna en orolig dammsugare.') },
  { id: 'kvantnat', name: $t('Kvantsäker nätverksteknik'), stat: 'service', cost: 11000, time: 60, year: 2033, desc: $t('Kryptering som inte ens framtidens datorer knäcker.') },
];
