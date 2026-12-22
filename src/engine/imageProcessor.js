const sharp = require('sharp');
const fs = require('fs');

// Lightweight in-memory cache keyed by path|width|height|mode|mtime
const previewCache = new Map();
const MAX_CACHE_ENTRIES = 120;

function getCacheKey(filePath, width, height, mode) {
  try {
    const stat = fs.statSync(filePath);
    return `${filePath}|${width}|${height}|${mode}|${stat.mtimeMs}`;
  } catch {
    return `${filePath}|${width}|${height}|${mode}|0`;
  }
}

function setCache(key, value) {
  if (previewCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = previewCache.keys().next().value;
    previewCache.delete(firstKey);
  }
  previewCache.set(key, value);
}

/**
 * Resolve sharp position/strategy for portrait cropping.
 * - 'smart' (default): sharp.strategy.attention (detects high-saliency face/subject region)
 * - 'top': sharp.gravity.north (anchors upper portrait / head area)
 * - 'center': sharp.gravity.center (standard center crop)
 */
function resolvePosition(mode) {
  switch (mode) {
    case 'top':
      return sharp.gravity.north;
    case 'center':
      return sharp.gravity.center;
    case 'smart':
    default:
      return sharp.strategy.attention;
  }
}

/**
 * Auto-rotate (EXIF), smart face/portrait crop, and resize a photo to exact target pixels
 * without stretching. Returns a Buffer (JPEG or PNG).
 * @param {string} filePath
 * @param {{ width?: number, height?: number, mode?: 'smart'|'top'|'center', format?: 'jpeg'|'png', quality?: number }} options
 * @returns {Promise<Buffer>}
 */
async function cropPortraitToBuffer(filePath, options = {}) {
  const width = Math.max(40, Math.round(Number(options.width) || 300));
  const height = Math.max(40, Math.round(Number(options.height) || 360));
  const mode = options.mode || 'smart';
  const format = options.format || 'jpeg';
  const quality = Math.min(100, Math.max(50, Number(options.quality) || 92));

  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error(`Photo file not found: ${filePath}`);
  }

  let pipeline = sharp(filePath)
    .rotate() // Auto-fix smartphone EXIF orientation
    .resize(width, height, {
      fit: 'cover',
      position: resolvePosition(mode),
    });

  if (format === 'png') {
    pipeline = pipeline.png({ compressionLevel: 6 });
  } else {
    pipeline = pipeline.jpeg({ quality, mozjpeg: false });
  }

  return pipeline.toBuffer();
}

/**
 * Crop & resize a portrait photo and return a data URL for live Konva canvas preview.
 * Cached in memory so cycling through students is instant.
 * @param {string} filePath
 * @param {{ width?: number, height?: number, mode?: 'smart'|'top'|'center' }} options
 * @returns {Promise<string|null>}
 */
async function cropPortraitToDataUrl(filePath, options = {}) {
  if (!filePath || !fs.existsSync(filePath)) return null;

  const width = Math.max(40, Math.round(Number(options.width) || 300));
  const height = Math.max(40, Math.round(Number(options.height) || 360));
  const mode = options.mode || 'smart';

  const key = getCacheKey(filePath, width, height, mode);
  if (previewCache.has(key)) {
    return previewCache.get(key);
  }

  try {
    const buf = await cropPortraitToBuffer(filePath, {
      width,
      height,
      mode,
      format: 'jpeg',
      quality: 88,
    });
    const dataUrl = `data:image/jpeg;base64,${buf.toString('base64')}`;
    setCache(key, dataUrl);
    return dataUrl;
  } catch (err) {
    console.error('[imageProcessor] Failed to crop photo:', filePath, err.message);
    return null;
  }
}

/**
 * Clear the in-memory preview cache (e.g. when switching photo folders).
 */
function clearPhotoCache() {
  previewCache.clear();
}

module.exports = {
  cropPortraitToBuffer,
  cropPortraitToDataUrl,
  clearPhotoCache,
};
