import React from 'react';
import {
  UserSquare2,
  QrCode,
  Type,
  AlertTriangle,
  CheckCircle2,
  GripVertical,
  Columns3,
  Plus,
  PenTool,
} from 'lucide-react';

export default function LeftDataPanel({
  columns,
  rows,
  idColumn,
  onChangeIdColumn,
  photosCount,
  matchedCount,
  missingIds,
  onAddTextElement,
  onAddPhotoBox,
  onAddQrBox,
  onAddSignatureBox,
  onAddStaticText,
  t,
}) {
  const handleDragStart = (e, colName) => {
    e.dataTransfer.setData('application/bulkid-column', colName);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside className="w-72 bg-white border-r border-slate-300 flex flex-col shrink-0 overflow-hidden">
      {/* Quick Add Elements */}
      <div className="p-3 border-b border-slate-200 bg-slate-50">
        <div className="text-xs font-bold text-slate-800 mb-2">
          {t.addBoxesTitle}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onAddPhotoBox}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-800 text-xs font-bold transition-colors"
          >
            <UserSquare2 className="w-4 h-4 text-indigo-600" />
            {t.photoBox}
          </button>
          <button
            onClick={onAddQrBox}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-300 text-cyan-900 text-xs font-bold transition-colors"
          >
            <QrCode className="w-4 h-4 text-cyan-700" />
            {t.qrBarcode}
          </button>
        </div>
        <button
          onClick={onAddSignatureBox}
          className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-300 text-violet-800 text-xs font-bold transition-colors"
        >
          <PenTool className="w-3.5 h-3.5 text-violet-600" />
          {t.signatureBox} (Optional)
        </button>
        <button
          onClick={onAddStaticText}
          className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-semibold transition-colors"
        >
          <Type className="w-3.5 h-3.5 text-slate-600" />
          {t.customText}
        </button>
      </div>

      {/* Excel Columns */}
      <div className="p-3 border-b border-slate-200 flex-1 overflow-y-auto min-h-0">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Columns3 className="w-4 h-4 text-blue-600" />
            {t.excelColumns} ({columns.length})
          </span>
        </div>

        {columns.length === 0 ? (
          <div className="text-xs text-slate-600 bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-3 text-center leading-relaxed">
            {t.excelEmptyHint}
          </div>
        ) : (
          <>
            <p className="text-[11px] text-slate-600 mb-2">
              {t.dragHint}
            </p>
            <div className="space-y-1.5">
              {columns.map((col) => (
                <button
                  key={col}
                  draggable
                  onDragStart={(e) => handleDragStart(e, col)}
                  onClick={() => onAddTextElement(col)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-300 hover:border-blue-500 text-left text-xs font-semibold text-slate-800 transition-all group cursor-grab active:cursor-grabbing"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <GripVertical className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                    <span className="truncate">{col}</span>
                  </span>
                  <span className="flex items-center gap-0.5 text-[10px] font-bold text-blue-600 shrink-0">
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </span>
                </button>
              ))}
            </div>

            {/* Photo Match ID Column Selector */}
            <div className="mt-4 pt-3 border-t border-slate-200">
              <label className="block text-xs font-bold text-slate-800 mb-1">
                {t.matchByLabel}
              </label>
              <select
                value={idColumn}
                onChange={(e) => onChangeIdColumn(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {columns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                {t.matchByHint}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Photo & Data Check Box */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 shrink-0 max-h-56 flex flex-col">
        <div className="text-xs font-bold text-slate-800 mb-2 flex items-center justify-between">
          <span>{t.photoCheck}</span>
          {rows.length > 0 && missingIds.length === 0 && photosCount > 0 && (
            <span className="text-emerald-700 flex items-center gap-1 text-[11px] font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" /> {t.allReady}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 mb-2">
          <div className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5">
            <div className="text-[11px] text-slate-500">{t.totalCards}</div>
            <div className="text-base font-extrabold text-slate-900">{rows.length}</div>
          </div>
          <div className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5">
            <div className="text-[11px] text-slate-500">{t.matchedPhotos}</div>
            <div className="text-base font-extrabold text-emerald-700">{matchedCount}</div>
          </div>
        </div>

        {rows.length > 0 && photosCount > 0 && missingIds.length > 0 && (
          <div className="bg-rose-50 border border-rose-300 rounded-lg p-2 overflow-y-auto flex-1">
            <div className="text-[11px] font-bold text-rose-700 flex items-center gap-1 mb-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {t.missingPhotos} ({missingIds.length})
            </div>
            <ul className="space-y-0.5 text-[11px] text-rose-800">
              {missingIds.slice(0, 50).map((item) => (
                <li key={item.rowIndex} className="truncate">
                  • {item.label}
                </li>
              ))}
              {missingIds.length > 50 && (
                <li className="text-rose-600 italic">
                  {t.andMore(missingIds.length - 50)}
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}
