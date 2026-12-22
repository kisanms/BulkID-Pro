export const PAPER_PRESETS = [
  { id: '12x18', label: '12×18 inch (Digital Press)', widthMm: 304.8, heightMm: 457.2 },
  { id: '13x19', label: '13×19 inch (Super A3+)', widthMm: 330.2, heightMm: 482.6 },
  { id: 'A4', label: 'A4 (210×297 mm)', widthMm: 210, heightMm: 297 },
  { id: 'A3', label: 'A3 (297×420 mm)', widthMm: 297, heightMm: 420 },
  { id: 'PVC_10', label: 'PVC Tray (10-Card Standard)', widthMm: 210, heightMm: 297, fixedGrid: { cols: 2, rows: 5 } },
];

export const DEFAULT_SHEET_SETTINGS = {
  paperSize: '12x18',
  cardWidthMm: 86,
  cardHeightMm: 54,
  gapXMm: 4,
  gapYMm: 4,
  marginMm: 8,
  addCropMarks: true,
  duplexMirror: false,
};

export function calculateSheetLayout(settings) {
  const preset = PAPER_PRESETS.find((p) => p.id === settings.paperSize) || PAPER_PRESETS[0];
  if (preset.fixedGrid) {
    return {
      cols: preset.fixedGrid.cols,
      rows: preset.fixedGrid.rows,
      perSheet: preset.fixedGrid.cols * preset.fixedGrid.rows,
      paperWidthMm: preset.widthMm,
      paperHeightMm: preset.heightMm,
    };
  }

  const usableW = Math.max(10, preset.widthMm - settings.marginMm * 2);
  const usableH = Math.max(10, preset.heightMm - settings.marginMm * 2);
  const cardW = Math.max(10, Number(settings.cardWidthMm) || 86);
  const cardH = Math.max(10, Number(settings.cardHeightMm) || 54);
  const gapX = Math.max(0, Number(settings.gapXMm) || 0);
  const gapY = Math.max(0, Number(settings.gapYMm) || 0);

  const cols = Math.max(1, Math.floor((usableW + gapX) / (cardW + gapX)));
  const rows = Math.max(1, Math.floor((usableH + gapY) / (cardH + gapY)));

  return {
    cols,
    rows,
    perSheet: cols * rows,
    paperWidthMm: preset.widthMm,
    paperHeightMm: preset.heightMm,
  };
}
