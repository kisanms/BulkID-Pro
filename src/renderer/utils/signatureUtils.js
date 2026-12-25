/**
 * Shared helpers for rendering Signature (Image) elements identically
 * on the interactive Konva canvas and inside 300 DPI PDF print sheets.
 */

const cleanedCache = new Map();

/**
 * Compute contain-fit rectangle inside (boxW, boxH) preserving natural aspect ratio.
 */
export function computeContainRect(naturalW, naturalH, boxX, boxY, boxW, boxH) {
  if (!naturalW || !naturalH || !boxW || !boxH) {
    return { x: boxX, y: boxY, width: boxW, height: boxH };
  }
  const imgRatio = naturalW / naturalH;
  const boxRatio = boxW / boxH;

  let drawW = boxW;
  let drawH = boxH;
  if (imgRatio > boxRatio) {
    drawH = boxW / imgRatio;
  } else {
    drawW = boxH * imgRatio;
  }

  return {
    x: boxX + (boxW - drawW) / 2,
    y: boxY + (boxH - drawH) / 2,
    width: drawW,
    height: drawH,
  };
}

/**
 * Convert near-white background pixels of a scanned/photographed signature
 * to transparent PNG data URL with smooth edge feathering.
 */
export function removeWhiteBackground(dataUrl, threshold = 232) {
  if (!dataUrl) return Promise.resolve(null);
  const cacheKey = `${dataUrl.slice(0, 64)}|${dataUrl.length}|${threshold}`;
  if (cleanedCache.has(cacheKey)) {
    return Promise.resolve(cleanedCache.get(cacheKey));
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        const featherLow = Math.max(0, threshold - 38);

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a === 0) continue;

          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum >= threshold) {
            data[i + 3] = 0;
          } else if (lum > featherLow) {
            const ratio = (threshold - lum) / (threshold - featherLow);
            data[i + 3] = Math.round(a * ratio);
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const out = canvas.toDataURL('image/png');
        if (cleanedCache.size > 30) {
          const firstKey = cleanedCache.keys().next().value;
          cleanedCache.delete(firstKey);
        }
        cleanedCache.set(cacheKey, out);
        resolve(out);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
