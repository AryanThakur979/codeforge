const fs = require("fs");
const zlib = require("zlib");
const path = require("path");

function createPng(width, height) {
  // 1. Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // 2. IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type: RGB
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  const ihdr = makeChunk("IHDR", ihdrData);

  // 3. Raw image scanlines
  // Filter byte 0 at start of each scanline + (width * 3 bytes RGB)
  const rowSize = 1 + width * 3;
  const rawData = Buffer.alloc(height * rowSize);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter: None

    for (let x = 0; x < width; x++) {
      const px = rowOffset + 1 + x * 3;

      // Dark cyber background #070A13
      let r = 7;
      let g = 10;
      let b = 19;

      // Radial glow top-left: purple (#9D00FF)
      const distTL = Math.hypot(x - 300, y - 160);
      if (distTL < 450) {
        const factor = Math.cos((distTL / 450) * (Math.PI / 2));
        r = Math.min(255, Math.floor(r + 157 * factor * 0.35));
        g = Math.min(255, Math.floor(g + 0 * factor));
        b = Math.min(255, Math.floor(b + 255 * factor * 0.45));
      }

      // Radial glow bottom-right: cyan (#00F0FF)
      const distBR = Math.hypot(x - 900, y - 460);
      if (distBR < 500) {
        const factor = Math.cos((distBR / 500) * (Math.PI / 2));
        r = Math.min(255, Math.floor(r + 0 * factor));
        g = Math.min(255, Math.floor(g + 240 * factor * 0.35));
        b = Math.min(255, Math.floor(b + 255 * factor * 0.45));
      }

      // Outer border glow
      if (x < 6 || x >= width - 6 || y < 6 || y >= height - 6) {
        r = 0;
        g = 240;
        b = 255;
      }

      rawData[px] = r;
      rawData[px + 1] = g;
      rawData[px + 2] = b;
    }
  }

  const compressed = zlib.deflateSync(rawData, { level: 9 });
  const idat = makeChunk("IDAT", compressed);
  const iend = makeChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);

  const typeBuf = Buffer.from(type, "ascii");
  const crcPayload = Buffer.concat([typeBuf, data]);

  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcPayload), 0);

  return Buffer.concat([len, crcPayload, crcBuf]);
}

// CRC32 table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

const outDir = path.join(__dirname, "..", "public");
const outFile = path.join(outDir, "og-image.png");
const pngBuffer = createPng(1200, 630);
fs.writeFileSync(outFile, pngBuffer);
console.log(`Successfully generated 1200x630 OG image at ${outFile} (${pngBuffer.length} bytes)`);
