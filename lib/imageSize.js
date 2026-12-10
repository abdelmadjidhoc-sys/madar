/**
 * Pixel size of a PNG or JPEG under /public, read from the file header.
 * Server only (used while building page metadata). Returns null when the file
 * is missing or not one of the two formats, so callers can leave the size out.
 */
import fs from "node:fs";
import path from "node:path";

const cache = new Map();

function readSize(file) {
  const buf = fs.readFileSync(file);
  // PNG: 8-byte signature, then the IHDR chunk holds width and height.
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  // JPEG: walk the segments to the first start-of-frame marker.
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buf[offset + 1];
      const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isFrame) return { width: buf.readUInt16BE(offset + 7), height: buf.readUInt16BE(offset + 5) };
      offset += 2 + buf.readUInt16BE(offset + 2);
    }
  }
  return null;
}

export function imageSize(publicPath) {
  if (cache.has(publicPath)) return cache.get(publicPath);
  let size = null;
  try {
    size = readSize(path.join(process.cwd(), "public", publicPath));
  } catch (e) {
    size = null;
  }
  cache.set(publicPath, size);
  return size;
}
