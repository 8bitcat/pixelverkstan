// Omritningen (2026-12-23): spelets varma palett. Varje material är en ramp ljus → bas → skugga → mörk.
// Ljuset kommer uppifrån vänster, konturen är en mörkare ton av grannfärgen (sel-out) och aldrig svart.
export const INK = 0x2a1c1e;
export const M = {
  tra: [0xf0c890, 0xd09a5c, 0xa8703e, 0x7c4c2c, 0x54301f],
  valnot: [0xb87a50, 0x8a5536, 0x6a3e2a, 0x4e2c22, 0x38201c],
  ek: [0xf6e2ba, 0xe9cd9b, 0xd6b47c, 0xb8925c, 0x8c6a40],
  sten: [0xf0e8d8, 0xd8ccb8, 0xb8aa96, 0x8e8272, 0x645a52],
  betong: [0xc4b8a6, 0xaa9e8e, 0x8e8276, 0x6e645c, 0x4e4644],
  stal: [0xe8e6e4, 0xb8b6bc, 0x8c8a96, 0x625f70, 0x423e50],
  massing: [0xfff0a8, 0xf0c650, 0xc89632, 0x8e6424, 0x5e3e1c],
  svart: [0x6e6478, 0x463e50, 0x322b3a, 0x241d2a, 0x1c1620],
  papper: [0xfff8ec, 0xf4e8d0, 0xdccbac, 0xb8a284, 0x86705a],
  rod: [0xf08470, 0xcc4038, 0xa42c34, 0x7c2430, 0x501a26],
  orange: [0xffc890, 0xf09044, 0xc8682c, 0x944624, 0x60301e],
  gul: [0xfff2ac, 0xf8d458, 0xd8a434, 0xa87024, 0x6c441c],
  gron: [0xb4e488, 0x68bc58, 0x429248, 0x2c6c40, 0x1e4a34],
  lov: [0xb0dc6c, 0x74b24c, 0x4a8c40, 0x32683a, 0x224a32],
  turkos: [0xa4ecdc, 0x4cbcb4, 0x32908e, 0x266a70, 0x1e484e],
  bla: [0xb0d8f8, 0x5c98dc, 0x3e70b4, 0x2e5088, 0x22365e],
  natt: [0x6a80b0, 0x46598a, 0x35456e, 0x283454, 0x1e263e],
  lila: [0xdcb8f0, 0xa678d0, 0x7c50a8, 0x56367c, 0x382452],
  lera: [0xf0a878, 0xcc7448, 0xa05034, 0x743826, 0x4c241c],
  kartong: [0xf0cc94, 0xd6a668, 0xb08048, 0x865c34, 0x5c3c26],
  beige: [0xfaf0d8, 0xe6d8b8, 0xc6b492, 0x988668, 0x6c5c48],
};
const kl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
export const blanda = (a, b, t) => (kl(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t) << 16) | (kl(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t) << 8) | kl((a & 255) + ((b & 255) - (a & 255)) * t);
const ganga = (c, f) => (kl(((c >> 16) & 255) * f) << 16) | (kl(((c >> 8) & 255) * f) << 8) | kl((c & 255) * f);
// ramp ur en enda färg: ljuset drar mot varmt gult, skuggan mot blåviolett
export const rampAv = (c) => [blanda(ganga(c, 1.14), 0xfff0c8, 0.3), c, blanda(ganga(c, 0.76), 0x4a2c50, 0.14), blanda(ganga(c, 0.54), 0x34204a, 0.2), blanda(ganga(c, 0.36), INK, 0.3)];
export const selout = (c) => blanda(ganga(c, 0.42), INK, 0.4);
