// Vilken form spelet körs i (Carl 2026-12-12/13: Pixelverkstan blir iOS-appen «Computer Store Tycoon»):
//   'app' = App Store-appen – bara Datorbutiken i 2D (ingen Hamburgerbar, inget 3D), anonym statistik, självuppdatering
//   null  = webben (8bitcat.github.io/pixelverkstan): allt som förut
// app/build.mjs skriver window.PV_APPLAGE = 'app' i appens index.html. ?applage=app i adressen gör samma sak, för
// tester och skärmbilder på webben (Hamburgerbaren och 3D-koden finns ju kvar där, så det är bara en förhandsvisning).
const fran = () => {
  if (typeof window === 'undefined') return null;
  try { if (new URLSearchParams(location.search).get('applage') === 'app') return 'app'; } catch { /* ok */ }
  return window.PV_APPLAGE === 'app' ? 'app' : null;
};
export const APPLAGE = fran();

// appens namn och id:n – samlade här så att resten av koden (och översättningar) har ett ställe att läsa från
export const APP = {
  namn: 'Computer Store Tycoon',
  bundle: 'io.eightbitcat.computerstoretycoon',
  appleId: '6846566603',
  statistik: 'computer-store-tycoon',   // appnamnet i stats.8bitcat.io
  sparPrefix: 'pixelverkstan_dator',    // sparningar i Datorbutiken: pixelverkstan_dator[_<startår>]
};
