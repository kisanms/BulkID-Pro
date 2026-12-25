/**
 * Offscreen 300 DPI Card Face Renderer.
 * Uses Chromium's native DirectWrite/HarfBuzz shaping so Hindi Unicode (Mangal, Nirmala UI),
 * Kruti Dev 010, Bold/Italic, Auto-Shrink Text, Photo clipping, and QR/Barcodes render
 * 100% identically to the Konva Studio preview at true 300 DPI.
 */

import { computeContainRect, removeWhiteBackground } from './signatureUtils';

export function loadImageElement(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function computeFittedFontSize(ctx, text, fontFamily, maxFontSize, maxWidth, bold, italic, autoShrink) {
  if (!autoShrink || !text || maxWidth <= 10) return maxFontSize;
  const stylePrefix = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}`;
  let size = maxFontSize;
  while (size > 6) {
    ctx.font = `${stylePrefix}${size}px "${fontFamily}"`;
    if (ctx.measureText(text).width <= maxWidth - 4) {
      return size;
    }
    size -= 0.5;
  }
  return 6;
}

/**
 * Render one card face (front or back) at true 300 DPI JPEG data URL.
 */
export async function renderCardFaceAt300Dpi({
  designDataUrl,
  preloadedBgImg,
  elements,
  row,
  photoPath,
  stageDims,
  cardWidthMm,
  cardHeightMm,
  isDemo = false,
}) {
  const dpi = 300;
  const outW = Math.max(200, Math.round(((Number(cardWidthMm) || 86) / 25.4) * dpi));
  const outH = Math.max(200, Math.round(((Number(cardHeightMm) || 54) / 25.4) * dpi));

  const scaleX = outW / (stageDims?.width || 500);
  const scaleY = outH / (stageDims?.height || 314);
  const scaleAvg = (scaleX + scaleY) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');

  // 1. White card base
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);

  // 2. Background design
  const bgImg = preloadedBgImg !== undefined ? preloadedBgImg : await loadImageElement(designDataUrl);
  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, outW, outH);
  }

  // 3. Elements
  for (const el of elements || []) {
    const x = el.x * scaleX;
    const y = el.y * scaleY;
    const w = el.width * scaleX;
    const h = el.height * scaleY;

    if (el.type === 'photo') {
      const cornerRadius =
        el.shape === 'circle'
          ? Math.min(w, h) / 2
          : el.shape === 'rounded'
          ? 12 * scaleAvg
          : 0;

      ctx.save();
      drawRoundedRectPath(ctx, x, y, w, h, cornerRadius);
      ctx.clip();

      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x, y, w, h);

      if (photoPath && window.bulkid?.readCroppedPhotoDataUrl) {
        const croppedUrl = await window.bulkid.readCroppedPhotoDataUrl({
          filePath: photoPath,
          width: Math.max(80, Math.round(w)),
          height: Math.max(80, Math.round(h)),
          mode: el.cropMode || 'smart',
        });
        const pImg = await loadImageElement(croppedUrl);
        if (pImg) {
          ctx.drawImage(pImg, x, y, w, h);
        }
      }
      ctx.restore();

      const borderW = (el.strokeWidth ?? 2) * scaleAvg;
      if (borderW > 0) {
        ctx.save();
        drawRoundedRectPath(ctx, x, y, w, h, cornerRadius);
        ctx.lineWidth = borderW;
        ctx.strokeStyle = el.stroke || '#1e293b';
        ctx.stroke();
        ctx.restore();
      }
    } else if (el.type === 'qr') {
      const val =
        row && el.column && row[el.column] !== undefined
          ? String(row[el.column]).trim()
          : el.column || 'ID';

      if (window.bulkid?.generateCodeDataUrl) {
        const codeUrl = await window.bulkid.generateCodeDataUrl({
          codeType: el.codeType || 'qr',
          text: val || '101',
          width: Math.max(200, Math.round(Math.max(w, h))),
          bcid: 'code128',
        });
        const cImg = await loadImageElement(codeUrl);
        if (cImg) {
          ctx.drawImage(cImg, x, y, w, h);
        }
      }
    } else if (el.type === 'text') {
      const text = el.isStatic
        ? el.text || ''
        : row && el.column && row[el.column] !== undefined
        ? String(row[el.column])
        : '';

      if (!text) continue;

      const fontFamily = el.fontFamily || 'Arial';
      const bold = Boolean(el.bold);
      const italic = Boolean(el.italic);
      const maxSize = (el.fontSize || 16) * scaleAvg;
      const fittedSize = computeFittedFontSize(
        ctx,
        text,
        fontFamily,
        maxSize,
        w,
        bold,
        italic,
        el.autoShrink !== false
      );

      ctx.save();
      ctx.font = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}${fittedSize}px "${fontFamily}"`;
      ctx.fillStyle = el.fill || '#111827';
      ctx.textBaseline = 'middle';

      const pad = 2 * scaleAvg;
      const align = el.align || 'left';
      ctx.textAlign = align;

      let drawX = x + pad;
      if (align === 'center') drawX = x + w / 2;
      else if (align === 'right') drawX = x + w - pad;

      ctx.fillText(text, drawX, y + h / 2);
      ctx.restore();
    } else if (el.type === 'signature') {
      const hasLabel = Boolean(el.label && el.label.trim());
      const labelFontPx = (el.labelFontSize || 10) * scaleAvg;
      const labelH = hasLabel ? Math.max(12 * scaleAvg, labelFontPx + 4 * scaleAvg) : 0;
      const imgH = Math.max(10, h - labelH);

      if (el.imageDataUrl) {
        const srcUrl = el.removeWhiteBg
          ? await removeWhiteBackground(el.imageDataUrl)
          : el.imageDataUrl;
        const sImg = await loadImageElement(srcUrl);
        if (sImg) {
          const rect = computeContainRect(
            sImg.naturalWidth || sImg.width,
            sImg.naturalHeight || sImg.height,
            x,
            y,
            w,
            imgH
          );
          ctx.save();
          ctx.globalAlpha = el.opacity ?? 1;
          ctx.drawImage(sImg, rect.x, rect.y, rect.width, rect.height);
          ctx.restore();
        }
      }

      if (hasLabel) {
        ctx.save();
        ctx.font = `bold ${labelFontPx}px Arial`;
        ctx.fillStyle = el.labelColor || '#1e293b';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.label, x + w / 2, y + imgH + labelH / 2);
        ctx.restore();
      }
    }
  }

  // 4. Optional Demo Watermark (used when license is in Demo Mode)
  if (isDemo) {
    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate(-Math.PI / 6);
    ctx.font = `bold ${Math.round(Math.min(outW, outH) * 0.14)}px Arial`;
    ctx.fillStyle = 'rgba(220, 38, 38, 0.28)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DEMO — BulkID Pro', 0, 0);
    ctx.restore();
  }

  return canvas.toDataURL('image/jpeg', 0.92);
}
