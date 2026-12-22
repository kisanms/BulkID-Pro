import React from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Trash2,
  Type,
  Printer,
  Scissors,
  FlipHorizontal2,
  UserSquare2,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { PAPER_PRESETS, calculateSheetLayout } from '../constants/presets';

/**
 * Tiny visual diagram of the printed sheet so anyone immediately understands
 * how many cards sit on one sheet (zero math/English reading required!).
 */
function MiniSheetDiagram({ layout, t }) {
  const aspect = layout.paperWidthMm / layout.paperHeightMm;
  const maxW = 108;
  const maxH = 128;
  let w = maxW;
  let h = w / aspect;
  if (h > maxH) {
    h = maxH;
    w = h * aspect;
  }

  const cells = [];
  const total = Math.min(layout.perSheet, 60);
  for (let i = 0; i < total; i++) {
    cells.push(i);
  }

  return (
    <div className="flex items-center gap-3 bg-white border border-emerald-300 rounded-xl p-2.5">
      <div
        className="border-2 border-slate-500 bg-slate-50 rounded-sm p-1 grid gap-[2px] shrink-0 shadow-inner"
        style={{
          width: `${Math.round(w)}px`,
          height: `${Math.round(h)}px`,
          gridTemplateColumns: `repeat(${layout.cols}, 1fr)`,
          gridTemplateRows: `repeat(${layout.rows}, 1fr)`,
        }}
        title="Ek sheet par cards aise print honge"
      >
        {cells.map((idx) => (
          <div
            key={idx}
            className="bg-blue-500/80 rounded-[1px] border border-blue-700/30"
          />
        ))}
      </div>
      <div className="text-xs leading-snug">
        <div className="font-extrabold text-emerald-800 text-sm">
          {layout.perSheet} {t.cardsPerSheet}
        </div>
        <div className="text-[11px] font-semibold text-slate-700">
          {t.perSheetSub}
        </div>
        <div className="text-[11px] text-slate-500 mt-1">
          {t.gridLabel(layout.cols, layout.rows)}
        </div>
        <div className="text-[10px] text-slate-400">
          {layout.paperWidthMm}×{layout.paperHeightMm} mm
        </div>
      </div>
    </div>
  );
}

export default function RightSettingsPanel({
  selectedElement,
  onUpdateElement,
  onDeleteElement,
  fonts,
  columns,
  sheetSettings,
  onUpdateSheetSettings,
  t,
}) {
  const layout = calculateSheetLayout(sheetSettings);

  return (
    <aside className="w-80 bg-white border-l border-slate-300 flex flex-col shrink-0 overflow-y-auto">
      {/* Section 1: Selected Element Styling */}
      <div className="p-3.5 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            {selectedElement?.type === 'photo' ? (
              <UserSquare2 className="w-4 h-4 text-indigo-600" />
            ) : selectedElement?.type === 'qr' ? (
              <QrCode className="w-4 h-4 text-cyan-700" />
            ) : (
              <Type className="w-4 h-4 text-blue-600" />
            )}
            {selectedElement
              ? selectedElement.type === 'photo'
                ? t.photoBoxSetting
                : selectedElement.type === 'qr'
                ? t.qrSetting
                : t.textStyleSetting
              : t.boxSetting}
          </span>

          {selectedElement && (
            <button
              onClick={() => onDeleteElement(selectedElement.id)}
              title="Delete Selected Box (Del)"
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-[11px] font-bold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.deleteBtn}
            </button>
          )}
        </div>

        {!selectedElement && (
          <div className="text-xs text-slate-600 bg-white border-2 border-dashed border-slate-300 rounded-xl p-3 text-center leading-relaxed">
            {t.selectBoxHint}
          </div>
        )}

        {/* TEXT ELEMENT CONTROLS */}
        {selectedElement?.type === 'text' && (
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {selectedElement.isStatic ? t.customTextLabel : t.excelColumnLabel}
              </label>
              {selectedElement.isStatic ? (
                <input
                  type="text"
                  value={selectedElement.text || ''}
                  onChange={(e) => onUpdateElement(selectedElement.id, { text: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                />
              ) : (
                <select
                  value={selectedElement.column || ''}
                  onChange={(e) => onUpdateElement(selectedElement.id, { column: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  {columns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {t.fontLabel}
              </label>
              <select
                value={selectedElement.fontFamily || 'Arial'}
                onChange={(e) =>
                  onUpdateElement(selectedElement.id, { fontFamily: e.target.value })
                }
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {fonts.map((f) => (
                  <option key={f} value={f} style={{ fontFamily: f }}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">{t.sizeLabel}</label>
                <input
                  type="number"
                  min={6}
                  max={120}
                  value={selectedElement.fontSize || 16}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, {
                      fontSize: Math.max(6, Number(e.target.value) || 12),
                    })
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">{t.colorLabel}</label>
                <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-2 py-1">
                  <input
                    type="color"
                    value={selectedElement.fill || '#111827'}
                    onChange={(e) => onUpdateElement(selectedElement.id, { fill: e.target.value })}
                    className="w-6 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                  <span className="text-[11px] text-slate-700 font-mono uppercase">
                    {selectedElement.fill || '#111827'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  onClick={() =>
                    onUpdateElement(selectedElement.id, { bold: !selectedElement.bold })
                  }
                  className={`p-2 rounded-lg border text-xs font-bold ${
                    selectedElement.bold
                      ? 'bg-blue-600 border-blue-700 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                  title="Bold (Mota)"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() =>
                    onUpdateElement(selectedElement.id, { italic: !selectedElement.italic })
                  }
                  className={`p-2 rounded-lg border text-xs ${
                    selectedElement.italic
                      ? 'bg-blue-600 border-blue-700 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                  title="Italic (Tedha)"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                {[
                  { id: 'left', icon: AlignLeft },
                  { id: 'center', icon: AlignCenter },
                  { id: 'right', icon: AlignRight },
                ].map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => onUpdateElement(selectedElement.id, { align: id })}
                    className={`p-2 rounded-lg border text-xs ${
                      (selectedElement.align || 'left') === id
                        ? 'bg-blue-600 border-blue-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                    title={`Align ${id}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  {t.autoFitTitle}
                </div>
                <div className="text-[11px] text-slate-500">
                  {t.autoFitSub}
                </div>
              </div>
              <input
                type="checkbox"
                checked={selectedElement.autoShrink !== false}
                onChange={(e) =>
                  onUpdateElement(selectedElement.id, { autoShrink: e.target.checked })
                }
                className="w-4 h-4 accent-blue-600 rounded"
              />
            </label>
          </div>
        )}

        {/* PHOTO BOX CONTROLS */}
        {selectedElement?.type === 'photo' && (
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                {t.photoShapeLabel}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'square', label: t.shapeSquare },
                  { id: 'rounded', label: t.shapeRounded },
                  { id: 'circle', label: t.shapeCircle },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => onUpdateElement(selectedElement.id, { shape: s.id })}
                    className={`py-1.5 rounded-lg border text-xs font-bold ${
                      (selectedElement.shape || 'square') === s.id
                        ? 'bg-indigo-600 border-indigo-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                {t.cropStyleLabel}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'smart', label: t.cropAuto },
                  { id: 'top', label: t.cropTop },
                  { id: 'center', label: t.cropCenter },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onUpdateElement(selectedElement.id, { cropMode: m.id })}
                    className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                      (selectedElement.cropMode || 'smart') === m.id
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {t.cropHint}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {t.borderWidth}
                </label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={selectedElement.strokeWidth ?? 2}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, {
                      strokeWidth: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {t.borderColor}
                </label>
                <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-2 py-1">
                  <input
                    type="color"
                    value={selectedElement.stroke || '#1e293b'}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, { stroke: e.target.value })
                    }
                    className="w-6 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                  <span className="text-[11px] text-slate-700 font-mono uppercase">
                    {selectedElement.stroke || '#1e293b'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* QR / BARCODE CONTROLS */}
        {selectedElement?.type === 'qr' && (
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                {t.codeTypeLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'qr', label: t.qrCode },
                  { id: 'barcode', label: t.barcode },
                ].map((codeOpt) => (
                  <button
                    key={codeOpt.id}
                    onClick={() => onUpdateElement(selectedElement.id, { codeType: codeOpt.id })}
                    className={`py-1.5 rounded-lg border text-xs font-bold ${
                      (selectedElement.codeType || 'qr') === codeOpt.id
                        ? 'bg-cyan-700 border-cyan-800 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {codeOpt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                {t.codeColumnLabel}
              </label>
              <select
                value={selectedElement.column || ''}
                onChange={(e) => onUpdateElement(selectedElement.id, { column: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-900"
              >
                {columns.length === 0 && <option value="">{t.uploadExcelFirst}</option>}
                {columns.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Print Sheet Setup */}
      <div className="p-3.5 space-y-3">
        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Printer className="w-4 h-4 text-emerald-600" />
          {t.sheetSetupTitle}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {t.paperSizeLabel}
          </label>
          <select
            value={sheetSettings.paperSize}
            onChange={(e) => onUpdateSheetSettings({ paperSize: e.target.value })}
            className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
          >
            {PAPER_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {t.cardWidthLabel}
            </label>
            <input
              type="number"
              min={20}
              max={250}
              value={sheetSettings.cardWidthMm}
              onChange={(e) =>
                onUpdateSheetSettings({ cardWidthMm: Number(e.target.value) || 86 })
              }
              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {t.cardHeightLabel}
            </label>
            <input
              type="number"
              min={20}
              max={250}
              value={sheetSettings.cardHeightMm}
              onChange={(e) =>
                onUpdateSheetSettings({ cardHeightMm: Number(e.target.value) || 54 })
              }
              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {t.gapXLabel}
            </label>
            <input
              type="number"
              min={0}
              max={30}
              value={sheetSettings.gapXMm}
              onChange={(e) => onUpdateSheetSettings({ gapXMm: Number(e.target.value) || 0 })}
              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {t.gapYLabel}
            </label>
            <input
              type="number"
              min={0}
              max={30}
              value={sheetSettings.gapYMm}
              onChange={(e) => onUpdateSheetSettings({ gapYMm: Number(e.target.value) || 0 })}
              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={sheetSettings.addCropMarks}
            onChange={(e) => onUpdateSheetSettings({ addCropMarks: e.target.checked })}
            className="w-4 h-4 accent-emerald-600 rounded"
          />
          <Scissors className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          <span className="text-xs text-slate-800 font-semibold">
            {t.cropMarksLabel}
          </span>
        </label>

        <label className="flex items-center gap-2.5 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={sheetSettings.duplexMirror}
            onChange={(e) => onUpdateSheetSettings({ duplexMirror: e.target.checked })}
            className="w-4 h-4 accent-emerald-600 rounded"
          />
          <FlipHorizontal2 className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          <span className="text-xs text-slate-800 font-semibold">
            {t.duplexLabel}
          </span>
        </label>

        {/* Visual Mini Sheet Preview */}
        <MiniSheetDiagram layout={layout} t={t} />
      </div>
    </aside>
  );
}
