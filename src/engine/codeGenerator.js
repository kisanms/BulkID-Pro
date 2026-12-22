const QRCode = require('qrcode');
const bwipjs = require('bwip-js');

/**
 * Generate a crisp QR code PNG Buffer.
 * @param {string} text
 * @param {{ width?: number, dark?: string, light?: string }} options
 * @returns {Promise<Buffer>}
 */
async function generateQrBuffer(text, options = {}) {
  const value = String(text || '').trim() || 'BulkID Pro';
  const width = Math.max(64, Math.round(Number(options.width) || 300));
  return QRCode.toBuffer(value, {
    type: 'png',
    width,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: options.dark || '#000000',
      light: options.light || '#FFFFFF',
    },
  });
}

/**
 * Generate a crisp QR code data URL for live canvas preview.
 * @param {string} text
 * @param {{ width?: number, dark?: string, light?: string }} options
 * @returns {Promise<string>}
 */
async function generateQrDataUrl(text, options = {}) {
  const buf = await generateQrBuffer(text, options);
  return `data:image/png;base64,${buf.toString('base64')}`;
}

/**
 * Generate a crisp Barcode PNG Buffer (Code128 default).
 * @param {string} text
 * @param {{ bcid?: string, height?: number, includetext?: boolean, scale?: number }} options
 * @returns {Promise<Buffer>}
 */
async function generateBarcodeBuffer(text, options = {}) {
  const value = String(text || '').trim() || '101';
  const bcid = options.bcid || 'code128';
  const scale = Math.max(1, Math.min(6, Math.round(Number(options.scale) || 3)));
  const height = Math.max(6, Math.min(40, Math.round(Number(options.height) || 12)));
  const includetext = options.includetext !== false;

  return bwipjs.toBuffer({
    bcid,
    text: value,
    scale,
    height,
    includetext,
    textxalign: 'center',
    backgroundcolor: 'FFFFFF',
    paddingwidth: 4,
    paddingheight: 2,
  });
}

/**
 * Generate a crisp Barcode data URL for live canvas preview.
 * @param {string} text
 * @param {{ bcid?: string, height?: number, includetext?: boolean, scale?: number }} options
 * @returns {Promise<string>}
 */
async function generateBarcodeDataUrl(text, options = {}) {
  const buf = await generateBarcodeBuffer(text, options);
  return `data:image/png;base64,${buf.toString('base64')}`;
}

/**
 * Unified helper for QR or Barcode generation returning a PNG data URL.
 */
async function generateCodeDataUrl({ codeType = 'qr', text = '', width = 260, bcid = 'code128' }) {
  try {
    if (codeType === 'barcode') {
      return await generateBarcodeDataUrl(text, { bcid });
    }
    return await generateQrDataUrl(text, { width });
  } catch (err) {
    console.error('[codeGenerator] Error generating code:', err.message);
    return null;
  }
}

/**
 * Unified helper for QR or Barcode generation returning a PNG Buffer (for Phase 3 PDF).
 */
async function generateCodeBuffer({ codeType = 'qr', text = '', width = 300, bcid = 'code128' }) {
  if (codeType === 'barcode') {
    return generateBarcodeBuffer(text, { bcid });
  }
  return generateQrBuffer(text, { width });
}

module.exports = {
  generateQrBuffer,
  generateQrDataUrl,
  generateBarcodeBuffer,
  generateBarcodeDataUrl,
  generateCodeDataUrl,
  generateCodeBuffer,
};
