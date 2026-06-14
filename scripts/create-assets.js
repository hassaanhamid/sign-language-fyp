/** Creates icon + splash PNGs required for Android prebuild (no extra deps). */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ ~0) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function solidPng(width, height, r, g, b) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const off = y * rowSize;
    raw[off] = 0; // filter none
    for (let x = 0; x < width; x++) {
      const px = off + 1 + x * 3;
      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = path.join(__dirname, '..', 'assets', 'images');
const logoPath = path.join(__dirname, '..', 'assets', 'signspeak-logo.png');
fs.mkdirSync(outDir, { recursive: true });

if (fs.existsSync(logoPath)) {
  const { execFileSync } = require('child_process');
  const py = process.env.SIGNPEAK_PYTHON || 'python';
  execFileSync(py, [path.join(__dirname, 'prepare-app-icons.py')], { stdio: 'inherit' });
  console.log('Created assets/images/*.png from signspeak-logo.png');
} else {
  // Fallback placeholder when logo not present yet
  const icon = solidPng(512, 512, 0x21, 0x96, 0xf3);
  fs.writeFileSync(path.join(outDir, 'icon.png'), icon);
  fs.writeFileSync(path.join(outDir, 'splash-icon.png'), icon);
  fs.writeFileSync(path.join(outDir, 'android-icon-foreground.png'), icon);
  fs.writeFileSync(path.join(outDir, 'favicon.png'), solidPng(48, 48, 0x21, 0x96, 0xf3));
  console.log('Created placeholder assets/images/*.png');
}
