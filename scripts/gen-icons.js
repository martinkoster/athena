#!/usr/bin/env node
// Generates minimal valid placeholder icons for development.
// Run: node scripts/gen-icons.js
// For production, replace with proper branded icons.
const fs = require('fs');
const zlib = require('zlib');

function crc32(buf) {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c;
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  return (~crc) >>> 0;
}

function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const crc = crc32(Buffer.concat([t, data]));
  const out = Buffer.alloc(4 + 4 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  t.copy(out, 4);
  data.copy(out, 8);
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}

function makePng(w, h, r, g, b) {
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter: None
    for (let x = 0; x < w; x++) {
      const o = y * (1 + w * 3) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function makeIco(pngBuf) {
  const dir = Buffer.alloc(6);
  dir.writeUInt16LE(0, 0); dir.writeUInt16LE(1, 2); dir.writeUInt16LE(1, 4);
  const entry = Buffer.alloc(16);
  entry[0] = 32; entry[1] = 32; // 32x32
  entry.writeUInt16LE(1, 4); entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12); // offset = 6 + 16
  return Buffer.concat([dir, entry, pngBuf]);
}

function makeIcns(pngBuf) {
  // Minimal ICNS: 'icns' header + 'icp5' (32x32 PNG) image type
  const typeTag = Buffer.from('icp5', 'ascii'); // 32x32 PNG atom
  const atomSize = 8 + pngBuf.length;
  const atom = Buffer.alloc(atomSize);
  typeTag.copy(atom, 0);
  atom.writeUInt32BE(atomSize, 4);
  pngBuf.copy(atom, 8);
  const total = 8 + atomSize;
  const icns = Buffer.alloc(8);
  icns.write('icns', 0, 'ascii');
  icns.writeUInt32BE(total, 4);
  return Buffer.concat([icns, atom]);
}

fs.mkdirSync('src-tauri/icons', { recursive: true });

// Athena indigo: #6366F1 = rgb(99, 102, 241)
const [r, g, b] = [99, 102, 241];

const png32 = makePng(32, 32, r, g, b);
const png128 = makePng(128, 128, r, g, b);
const png256 = makePng(256, 256, r, g, b);

fs.writeFileSync('src-tauri/icons/32x32.png', png32);
fs.writeFileSync('src-tauri/icons/128x128.png', png128);
fs.writeFileSync('src-tauri/icons/128x128@2x.png', png256);
fs.writeFileSync('src-tauri/icons/icon.ico', makeIco(png32));
fs.writeFileSync('src-tauri/icons/icon.icns', makeIcns(png32));

console.log('Icons generated in src-tauri/icons/');
