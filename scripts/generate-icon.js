const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const src = process.argv[2];
const insetArg = Number(process.argv[3]);
const insetRatio = !Number.isNaN(insetArg) && insetArg > 0 && insetArg < 0.4 ? insetArg : 0.196;
if (!src || !fs.existsSync(src)) {
  console.error('Usage: node scripts/generate-icon.js <source-image-path>');
  process.exit(1);
}

const outDir = path.join(process.cwd(), 'assets');
const rendererAssets = path.join(process.cwd(), 'src', 'renderer', 'assets');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(rendererAssets, { recursive: true });

function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  const dirSize = 16 * entries.length;
  let offset = 6 + dirSize;
  const dirBuffers = [];
  const dataBuffers = [];

  for (const { size, png } of entries) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirBuffers.push(entry);
    dataBuffers.push(png);
    offset += png.length;
  }

  return Buffer.concat([header, ...dirBuffers, ...dataBuffers]);
}

(async () => {
  const meta = await sharp(src).metadata();
  const trimInset = Math.round(meta.width * insetRatio);
  const badgeSize = meta.width - trimInset * 2;

  const roundedMask = Buffer.from(
    '<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="0" y="0" width="512" height="512" rx="108" ry="108" fill="#ffffff"/>' +
      '</svg>'
  );

  const masterPng = await sharp(src)
    .extract({ left: trimInset, top: trimInset, width: badgeSize, height: badgeSize })
    .resize(512, 512, { fit: 'cover' })
    .composite([{ input: roundedMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  fs.writeFileSync(path.join(outDir, 'icon.png'), masterPng);
  fs.writeFileSync(path.join(rendererAssets, 'icon.png'), masterPng);

  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const entries = [];
  for (const size of sizes) {
    const png = await sharp(masterPng)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    entries.push({ size, png });
  }

  const ico = buildIco(entries);
  fs.writeFileSync(path.join(outDir, 'icon.ico'), ico);
  console.log(
    `Generated assets/icon.png (512x512), src/renderer/assets/icon.png, and assets/icon.ico (${ico.length} bytes, ${sizes.length} sizes)`
  );
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
