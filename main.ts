// The World in One Day — 5 December 2026.
// A deterministic newspaper front page ("THE WORLD TODAY") rendered entirely in code:
// a hand-written 5x7 bitmap font, shape drawing, and a hand-rolled PNG encoder.
// Node 22+, standard library only, no network, no external assets, no fonts from disk.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Writes entry.png (1024x1024) into MAKEFUN_OUTPUT_DIR (default /output, per the kit
// starter convention). Deterministic: identical bytes on every run.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---- colours ----
const PAPER = [247, 243, 232];
const INK = [17, 17, 17];
const RED = [139, 26, 26];
const GREY = [90, 88, 82];
const SKY = [196, 214, 226];
const BLUE = [44, 62, 120];
const FLAG_RED = [178, 34, 52];
const FLAG_BLUE = [60, 59, 110];
const SUN = [232, 178, 60];
const GROUND = [186, 168, 128];
const WALL = [120, 110, 96];
const SILH = [38, 38, 40];
const ORANGE = [224, 110, 30];
const STEEL = [96, 104, 116];

// ---- canvas ----
const px = new Uint8Array(W * H * 3);
function fill(r: number, g: number, b: number): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = r;
    px[i * 3 + 1] = g;
    px[i * 3 + 2] = b;
  }
}
function setPixel(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]!;
  px[i + 1] = c[1]!;
  px[i + 2] = c[2]!;
}
function rect(x: number, y: number, w: number, h: number, c: number[]): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
}
function hline(x: number, y: number, w: number, c: number[], t = 1): void {
  rect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: number[], t = 1): void {
  rect(x, y, t, h, c);
}
function circle(cx: number, cy: number, r: number, c: number[]): void {
  for (let yy = cy - r; yy <= cy + r; yy++)
    for (let xx = cx - r; xx <= cx + r; xx++) {
      const dx = xx - cx;
      const dy = yy - cy;
      if (dx * dx + dy * dy <= r * r) setPixel(xx, yy, c);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[], t = 1): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + (dx * i) / steps);
    const y = Math.round(y0 + (dy * i) / steps);
    rect(x, y, t, t, c);
  }
}
function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const d = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number =>
    (cx - bx) * (ay - by) - (ax - bx) * (cy - by);
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const d0 = d(x0, y0, x1, y1, x, y);
      const d1 = d(x1, y1, x2, y2, x, y);
      const d2 = d(x2, y2, x0, y0, x, y);
      const neg = d0 < 0 || d1 < 0 || d2 < 0;
      const pos = d0 > 0 || d1 > 0 || d2 > 0;
      if (!(neg && pos)) setPixel(x, y, c);
    }
}

// ---- 5x7 bitmap font (uppercase; lowercase is folded to uppercase) ----
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '"': ['01010', '01010', '01010', '00000', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '*': ['00000', '00100', '10101', '01110', '10101', '00100', '00000'],
};

const CHAR_W = 5;
const CHAR_H = 7;
function textWidth(s: string, scale: number): number {
  if (s.length === 0) return 0;
  return s.length * (CHAR_W + 1) * scale - scale;
}
function drawChar(ch: string, x: number, y: number, scale: number, c: number[]): void {
  const g = FONT[ch] ?? FONT['?']!;
  for (let r = 0; r < CHAR_H; r++)
    for (let col = 0; col < CHAR_W; col++)
      if (g[r]![col] === '1') rect(x + col * scale, y + r * scale, scale, scale, c);
}
function drawText(s: string, x: number, y: number, scale: number, c: number[]): void {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    drawChar(ch, cx, y, scale, c);
    cx += (CHAR_W + 1) * scale;
  }
}
function drawTextCentered(s: string, cx: number, y: number, scale: number, c: number[]): void {
  drawText(s, cx - Math.floor(textWidth(s.toUpperCase(), scale) / 2), y, scale, c);
}
function wrapText(s: string, maxWidth: number, scale: number): string[] {
  const up = s.toUpperCase();
  const words = up.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (textWidth(trial, scale) <= maxWidth) {
      cur = trial;
    } else {
      if (cur !== '') lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function drawPara(s: string, x: number, y: number, maxWidth: number, scale: number, c: number[], leading: number): number {
  const lines = wrapText(s, maxWidth, scale);
  let yy = y;
  for (const ln of lines) {
    drawText(ln, x, yy, scale, c);
    yy += leading;
  }
  return yy;
}

// ---- lead-scene: Fort Hood at dawn ----
function drawLeadScene(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  circle(x + 60, y + 48, 28, SUN);
  circle(x + 60, y + 48, 20, [240, 196, 90]);
  // distant base building
  rect(x + 30, y + h - 150, 190, 90, [150, 138, 116]);
  triangle(x + 30, y + h - 150, x + 125, y + h - 185, x + 220, y + h - 150, [96, 88, 76]);
  rect(x + 60, y + h - 128, 26, 34, [70, 64, 56]);
  rect(x + 110, y + h - 128, 26, 34, [70, 64, 56]);
  rect(x + 160, y + h - 128, 26, 34, [70, 64, 56]);
  // ground
  rect(x, y + h - 60, w, 60, GROUND);
  // flagpole and flag
  vline(x + w - 120, y + 30, h - 90, INK, 4);
  const fx = x + w - 116;
  const fy = y + 34;
  const fw = 96;
  const fh = 52;
  for (let i = 0; i < 13; i++) rect(fx, fy + Math.floor((i * fh) / 13), fw, Math.ceil(fh / 13), i % 2 === 0 ? FLAG_RED : [255, 255, 255]);
  rect(fx, fy, 40, 28, FLAG_BLUE);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) setPixel(fx + 4 + c * 7, fy + 4 + r * 6, [255, 255, 255]);
  // low wall
  rect(x + 24, y + h - 118, w - 48, 58, WALL);
  rect(x + 24, y + h - 118, w - 48, 6, [96, 88, 76]);
  // three silhouettes standing at attention
  const baseY = y + h - 60;
  for (let i = 0; i < 3; i++) {
    const sx = x + 90 + i * 78;
    circle(sx + 9, baseY - 96, 9, SILH);
    rect(sx, baseY - 88, 18, 46, SILH);
    rect(sx - 2, baseY - 42, 6, 42, SILH);
    rect(sx + 14, baseY - 42, 6, 42, SILH);
  }
}

// ---- small column illustrations ----
function drawJet(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  rect(x, y + h - 18, w, 18, [52, 96, 140]);
  triangle(x + 20, y + 34, x + 150, y + 26, x + 150, y + 44, STEEL);
  triangle(x + 150, y + 26, x + 196, y + 34, x + 150, y + 44, STEEL);
  triangle(x + 60, y + 44, x + 84, y + 58, x + 100, y + 44, STEEL);
  triangle(x + 120, y + 26, x + 132, y + 12, x + 140, y + 26, STEEL);
  circle(x + 170, y + 34, 3, [220, 230, 240]);
  circle(x + 26, y + 18, 4, [255, 255, 255]);
  circle(x + 46, y + 12, 3, [255, 255, 255]);
}
function drawTunnel(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [52, 48, 44]);
  // tunnel mouth
  for (let r = 0; r < 34; r++) {
    const half = Math.floor(Math.sqrt(Math.max(0, 34 * 34 - r * r)) * 1.9);
    rect(x + w / 2 - half, y + h - 10 - r, half * 2, 1, [12, 12, 12]);
  }
  // flames
  triangle(x + 78, y + h - 12, x + 92, y + h - 52, x + 106, y + h - 12, ORANGE);
  triangle(x + 96, y + h - 12, x + 112, y + h - 44, x + 128, y + h - 12, [240, 160, 40]);
  triangle(x + 120, y + h - 12, x + 132, y + h - 38, x + 146, y + h - 12, ORANGE);
  circle(x + 104, y + h - 16, 5, [250, 200, 60]);
  rect(x, y + h - 8, w, 8, [30, 28, 26]);
}
function drawMine(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [214, 196, 160]);
  triangle(x + 8, y + h, x + w / 2, y + 8, x + w - 8, y + h, [146, 110, 72]);
  triangle(x + 60, y + h, x + w / 2, y + 30, x + w - 60, y + h, [120, 88, 56]);
  // headframe
  line(x + 150, y + 66, x + 170, y + 20, INK, 3);
  line(x + 190, y + 66, x + 170, y + 20, INK, 3);
  line(x + 150, y + 66, x + 190, y + 66, INK, 3);
  line(x + 158, y + 46, x + 182, y + 46, INK, 2);
  circle(x + 170, y + 16, 4, INK);
  rect(x, y + h - 10, w, 10, [96, 76, 52]);
}
function drawKyiv(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [206, 198, 182]);
  const bw = [42, 58, 74, 52, 66];
  let bx = x + 8;
  for (let i = 0; i < 5; i++) {
    const bh = Math.floor((bw[i]! * (h - 12)) / 74);
    rect(bx, y + h - 12 - bh, 34, bh, [64, 64, 70]);
    for (let wy = 0; wy < 3; wy++)
      for (let wx = 0; wx < 3; wx++) setPixel(bx + 6 + wx * 9, y + h - 12 - bh + 8 + wy * 12, [250, 210, 90]);
    bx += 42;
  }
  // smoke plume and burst over the second building
  circle(x + 66, y + 14, 10, [120, 118, 112]);
  circle(x + 82, y + 8, 12, [140, 138, 132]);
  circle(x + 100, y + 14, 9, [120, 118, 112]);
  triangle(x + 58, y + 30, x + 72, y + 52, x + 86, y + 30, ORANGE);
  triangle(x + 66, y + 30, x + 72, y + 44, x + 78, y + 30, [250, 200, 60]);
  rect(x, y + h - 12, w, 12, [90, 84, 72]);
}

// ---- page ----
fill(PAPER[0]!, PAPER[1]!, PAPER[2]!);
const M = 36;
const CW = W - 2 * M;

// masthead
hline(M, 26, CW, INK, 3);
drawTextCentered('THE WORLD TODAY', W / 2, 42, 9, INK);
hline(M, 118, CW, INK, 5);
drawTextCentered('SATURDAY, 5 DECEMBER 2026', W / 2, 132, 3, RED);
hline(M, 158, CW, INK, 2);

// lead story
drawTextCentered('FORT HOOD, TEXAS', W / 2, 176, 3, GREY);
drawTextCentered('FIRST U.S. MILITARY EXECUTION', W / 2, 204, 5, INK);
drawTextCentered('IN 65 YEARS', W / 2, 240, 5, INK);
drawLeadScene(M, 286, 464, 252);
drawText('FORT HOOD, TEXAS', M, 546, 2, GREY);
const leadX = M + 488;
const leadY = 292;
drawPara(
  'NIDAL HASAN WAS EXECUTED BY FIRING SQUAD, THE FIRST U.S. MILITARY EXECUTION IN 65 YEARS, THE ASSOCIATED PRESS REPORTED.',
  leadX,
  leadY,
  CW - 488,
  2,
  INK,
  20,
);
drawPara(
  'THE EXECUTION WAS CARRIED OUT AT FORT HOOD. IT IS THE FIRST TIME THE U.S. MILITARY HAS CARRIED OUT A DEATH SENTENCE IN MORE THAN SIX DECADES.',
  leadX,
  leadY + 128,
  CW - 488,
  2,
  INK,
  20,
);
drawText('BY THE ASSOCIATED PRESS', leadX, leadY + 224, 2, RED);
hline(M, 566, CW, INK, 2);

// four stories in columns
const colW = 220;
const colGap = 24;
const colY = 580;
const colH = 336;
const stories = [
  {
    kicker: 'MIDDLE EAST',
    head: 'JET DOWN NEAR HORMUZ',
    deck: 'A U.S. F-16 FIGHTER JET CRASHED NEAR THE STRAIT OF HORMUZ AND ITS PILOT WAS RESCUED. SAUDI ARABIA ANNOUNCED A MILITARY RESPONSE AGAINST THE HOUTHIS. A TANKER WAS ATTACKED NEAR FUJAIRAH.',
    art: drawJet,
  },
  {
    kicker: 'CHINA',
    head: 'TUNNEL FIRE KILLS 26 IN FUJIAN',
    deck: 'A TRUCK FIRE IN A HIGHWAY TUNNEL IN FUJIAN, CHINA, KILLED 26 PEOPLE.',
    art: drawTunnel,
  },
  {
    kicker: 'PAKISTAN',
    head: '30 HOSTAGES SEIZED AT REKO DIQ MINE',
    deck: 'SEPARATISTS TOOK 30 HOSTAGES AT THE REKO DIQ COPPER-GOLD MINE IN PAKISTAN.',
    art: drawMine,
  },
  {
    kicker: 'UKRAINE',
    head: 'KYIV STRUCK AS WAR TOLL PASSES 1.6 MILLION',
    deck: 'A RUSSIAN STRIKE KILLED TWO IN KYIV AS THE UKRAINE WAR TOLL PASSED 1.6 MILLION CASUALTIES. MARKETS FELL: S&P 500 -1.47%, NASDAQ -2.37%.',
    art: drawKyiv,
  },
];
for (let i = 0; i < stories.length; i++) {
  const s = stories[i]!;
  const x = M + i * (colW + colGap);
  drawText(s.kicker, x, colY, 2, RED);
  const headEnd = drawPara(s.head, x, colY + 22, colW, 3, INK, 24);
  const artY = headEnd + 8;
  s.art(x, artY, colW, 56);
  drawPara(s.deck, x, artY + 68, colW, 2, INK, 15);
  if (i < stories.length - 1) vline(x + colW + 12, colY, colH, GREY, 1);
}
hline(M, 924, CW, INK, 2);

// market ticker
rect(M, 936, CW, 62, INK);
drawText('S&P 500  7,297.07  -1.47%      NASDAQ  24,186.78  -2.37%', M + 16, 946, 2, [255, 255, 255]);
drawText('BRENT  $91.63  -1.41%      GOLD  $3,783.3  +0.33%', M + 16, 972, 2, [255, 255, 255]);

// ---- hand-rolled PNG encoder (colour type 2, 8-bit, filter 0) ----
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
console.error(`wrote ${join(outDir, 'entry.png')}: ${png.length} bytes, ${W}x${H}`);
