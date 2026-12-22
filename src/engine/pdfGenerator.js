const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const fs = require('fs');
const path = require('path');

const MM_TO_PT = 72 / 25.4;

const PAPER_PRESETS = {
  '12x18': { widthMm: 304.8, heightMm: 457.2 },
  '13x19': { widthMm: 330.2, heightMm: 482.6 },
  A4: { widthMm: 210, heightMm: 297 },
  A3: { widthMm: 297, heightMm: 420 },
  PVC_10: { widthMm: 210, heightMm: 297, fixedGrid: { cols: 2, rows: 5 } },
};

function computeGrid(sheetSettings) {
  const preset = PAPER_PRESETS[sheetSettings.paperSize] || PAPER_PRESETS['12x18'];
  const paperWidthMm = preset.widthMm;
  const paperHeightMm = preset.heightMm;
  const cardWidthMm = Math.max(10, Number(sheetSettings.cardWidthMm) || 86);
  const cardHeightMm = Math.max(10, Number(sheetSettings.cardHeightMm) || 54);
  const gapXMm = Math.max(0, Number(sheetSettings.gapXMm) || 0);
  const gapYMm = Math.max(0, Number(sheetSettings.gapYMm) || 0);
  const marginMm = Math.max(0, Number(sheetSettings.marginMm ?? 8));

  let cols;
  let rows;
  if (preset.fixedGrid) {
    cols = preset.fixedGrid.cols;
    rows = preset.fixedGrid.rows;
  } else {
    const usableW = Math.max(cardWidthMm, paperWidthMm - marginMm * 2);
    const usableH = Math.max(cardHeightMm, paperHeightMm - marginMm * 2);
    cols = Math.max(1, Math.floor((usableW + gapXMm) / (cardWidthMm + gapXMm)));
    rows = Math.max(1, Math.floor((usableH + gapYMm) / (cardHeightMm + gapYMm)));
  }

  const gridWidthMm = cols * cardWidthMm + (cols - 1) * gapXMm;
  const gridHeightMm = rows * cardHeightMm + (rows - 1) * gapYMm;
  const startXMm = (paperWidthMm - gridWidthMm) / 2;
  const startYMm = (paperHeightMm - gridHeightMm) / 2;

  return {
    paperWidthMm,
    paperHeightMm,
    cardWidthMm,
    cardHeightMm,
    gapXMm,
    gapYMm,
    cols,
    rows,
    perSheet: cols * rows,
    startXMm,
    startYMm,
  };
}

/**
 * Draw crisp vector cutting crop marks around a card rectangle (in PDF points).
 */
function drawCropMarks(page, x, y, w, h, gapXPt, gapYPt) {
  const gapMin = Math.min(gapXPt, gapYPt);
  const offset = gapMin >= 4 ? 1.5 : 0;
  const len = Math.max(5, Math.min(10, gapMin > 0 ? Math.max(6, gapMin * 0.9) : 8));
  const thickness = 0.4;
  const color = rgb(0.05, 0.05, 0.05);

  // Bottom-Left
  page.drawLine({ start: { x: x - offset - len, y }, end: { x: x - offset, y }, thickness, color });
  page.drawLine({ start: { x, y: y - offset - len }, end: { x, y: y - offset }, thickness, color });

  // Bottom-Right
  page.drawLine({ start: { x: x + w + offset, y }, end: { x: x + w + offset + len, y }, thickness, color });
  page.drawLine({ start: { x: x + w, y: y - offset - len }, end: { x: x + w, y: y - offset }, thickness, color });

  // Top-Left
  page.drawLine({ start: { x: x - offset - len, y: y + h }, end: { x: x - offset, y: y + h }, thickness, color });
  page.drawLine({ start: { x, y: y + h + offset }, end: { x, y: y + h + offset + len }, thickness, color });

  // Top-Right
  page.drawLine({ start: { x: x + w + offset, y: y + h }, end: { x: x + w + offset + len, y: y + h }, thickness, color });
  page.drawLine({ start: { x: x + w, y: y + h + offset }, end: { x: x + w, y: y + h + offset + len }, thickness, color });
}

/**
 * Stateful streaming PDF sheet builder supporting 500-1,000+ cards cleanly.
 */
class PrintSheetSession {
  constructor({ outputPath, sheetSettings, totalCards, hasBack }) {
    this.outputPath = outputPath;
    this.sheetSettings = sheetSettings;
    this.totalCards = totalCards;
    this.hasBack = Boolean(hasBack);
    this.duplexMirror = Boolean(sheetSettings.duplexMirror && this.hasBack);
    this.addCropMarks = sheetSettings.addCropMarks !== false;
    this.grid = computeGrid(sheetSettings);
    this.totalSheets = Math.max(1, Math.ceil(totalCards / this.grid.perSheet));
    this.pdfDoc = null;
    this.font = null;
    this.frontPages = [];
    this.backPages = [];
  }

  async init() {
    this.pdfDoc = await PDFDocument.create();
    this.pdfDoc.setTitle('BulkID Pro Print Sheet (300 DPI)');
    this.pdfDoc.setCreator('BulkID Pro');
    this.font = await this.pdfDoc.embedFont(StandardFonts.Helvetica);

    const pageW = this.grid.paperWidthMm * MM_TO_PT;
    const pageH = this.grid.paperHeightMm * MM_TO_PT;

    for (let s = 0; s < this.totalSheets; s++) {
      const fPage = this.pdfDoc.addPage([pageW, pageH]);
      this.frontPages.push(fPage);
      this._drawFooter(
        fPage,
        `BulkID Pro  |  Sheet ${s + 1} of ${this.totalSheets}  |  FRONT  |  ${this.grid.cardWidthMm}x${this.grid.cardHeightMm} mm`
      );

      if (this.hasBack) {
        const bPage = this.pdfDoc.addPage([pageW, pageH]);
        this.backPages.push(bPage);
        this._drawFooter(
          bPage,
          `BulkID Pro  |  Sheet ${s + 1} of ${this.totalSheets}  |  BACK${
            this.duplexMirror ? ' (DUPLEX MIRRORED)' : ''
          }  |  ${this.grid.cardWidthMm}x${this.grid.cardHeightMm} mm`
        );
      }
    }
  }

  _drawFooter(page, text) {
    page.drawText(text, {
      x: 10,
      y: 6,
      size: 6,
      font: this.font,
      color: rgb(0.45, 0.45, 0.45),
    });
  }

  _slotCoords(slotIndex, isMirrored) {
    const { cols, cardWidthMm, cardHeightMm, gapXMm, gapYMm, startXMm, startYMm, paperHeightMm } =
      this.grid;
    const row = Math.floor(slotIndex / cols);
    const colRaw = slotIndex % cols;
    const col = isMirrored ? cols - 1 - colRaw : colRaw;

    const xMm = startXMm + col * (cardWidthMm + gapXMm);
    const yTopMm = startYMm + row * (cardHeightMm + gapYMm);
    const yMm = paperHeightMm - yTopMm - cardHeightMm;

    return {
      x: xMm * MM_TO_PT,
      y: yMm * MM_TO_PT,
      w: cardWidthMm * MM_TO_PT,
      h: cardHeightMm * MM_TO_PT,
      gapXPt: gapXMm * MM_TO_PT,
      gapYPt: gapYMm * MM_TO_PT,
    };
  }

  async _embedDataUrl(dataUrl) {
    const isPng = dataUrl.startsWith('data:image/png');
    const base64 = dataUrl.split(',')[1];
    const bytes = Buffer.from(base64, 'base64');
    return isPng ? this.pdfDoc.embedPng(bytes) : this.pdfDoc.embedJpg(bytes);
  }

  /**
   * Place a single card's Front (and optional Back) image at the correct imposed slot.
   * @param {{ index: number, frontDataUrl: string, backDataUrl?: string }} payload
   */
  async addCard({ index, frontDataUrl, backDataUrl }) {
    const sheetIdx = Math.floor(index / this.grid.perSheet);
    const slotIdx = index % this.grid.perSheet;
    const frontPage = this.frontPages[sheetIdx];
    if (!frontPage) return;

    const fImg = await this._embedDataUrl(frontDataUrl);
    const fPos = this._slotCoords(slotIdx, false);
    frontPage.drawImage(fImg, {
      x: fPos.x,
      y: fPos.y,
      width: fPos.w,
      height: fPos.h,
    });
    if (this.addCropMarks) {
      drawCropMarks(frontPage, fPos.x, fPos.y, fPos.w, fPos.h, fPos.gapXPt, fPos.gapYPt);
    }

    if (this.hasBack && backDataUrl) {
      const backPage = this.backPages[sheetIdx];
      if (backPage) {
        const bImg = await this._embedDataUrl(backDataUrl);
        const bPos = this._slotCoords(slotIdx, this.duplexMirror);
        backPage.drawImage(bImg, {
          x: bPos.x,
          y: bPos.y,
          width: bPos.w,
          height: bPos.h,
        });
        if (this.addCropMarks) {
          drawCropMarks(backPage, bPos.x, bPos.y, bPos.w, bPos.h, bPos.gapXPt, bPos.gapYPt);
        }
      }
    }
  }

  async finish() {
    const dir = path.dirname(this.outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const pdfBytes = await this.pdfDoc.save();
    fs.writeFileSync(this.outputPath, pdfBytes);
    return {
      outputPath: this.outputPath,
      totalPages: this.pdfDoc.getPageCount(),
      totalSheets: this.totalSheets,
    };
  }
}

module.exports = {
  MM_TO_PT,
  PAPER_PRESETS,
  computeGrid,
  PrintSheetSession,
};
