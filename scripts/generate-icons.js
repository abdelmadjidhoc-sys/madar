/**
 * Builds the site's icon files from the Madar logo mark
 * (public/assets/images/favicon.svg) into /public:
 *
 *   favicon.ico            16, 32 and 48 px inside one file
 *   icon-48.png, icon-96.png, icon-192.png, icon-512.png
 *   apple-touch-icon.png   180 px, solid #0E5C68 background (iOS rounds it itself)
 *
 * Run it again only if the logo mark changes:  node scripts/generate-icons.js
 * Uses sharp, which is installed with Next.js.
 */
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const PUBLIC = path.join(__dirname, "..", "public");
const source = fs.readFileSync(path.join(PUBLIC, "assets", "images", "favicon.svg"), "utf8");
// Same mark on a full square tile, for the Apple icon.
const square = source.replace(/<rect[^>]*\/>/, '<rect width="40" height="40" fill="#0E5C68" />');

function png(svg, size) {
  return sharp(Buffer.from(svg), { density: (72 * size) / 40 * 4 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** An .ico file holding the given PNG images (each stored as PNG, which every current browser reads). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.data)]);
}

async function main() {
  for (const size of [48, 96, 192, 512]) {
    fs.writeFileSync(path.join(PUBLIC, "icon-" + size + ".png"), await png(source, size));
  }
  const apple = await sharp(await png(square, 180)).flatten({ background: "#0E5C68" }).png({ compressionLevel: 9 }).toBuffer();
  fs.writeFileSync(path.join(PUBLIC, "apple-touch-icon.png"), apple);

  const sizes = [16, 32, 48];
  const images = [];
  for (const size of sizes) images.push({ size, data: await png(source, size) });
  fs.writeFileSync(path.join(PUBLIC, "favicon.ico"), ico(images));
  console.log("Icons written to /public");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
