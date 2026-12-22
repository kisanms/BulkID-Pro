import React from 'react';
import { Printer, CheckCircle2, FolderOpen, X, AlertCircle } from 'lucide-react';

export default function PdfProgressModal({
  isOpen,
  status,
  current,
  total,
  totalSheets,
  outputPath,
  errorMessage,
  isDemo,
  onCancel,
  onOpenFolder,
  onClose,
}) {
  if (!isOpen) return null;

  const percent = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {status === 'done' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : status === 'error' ? (
              <AlertCircle className="w-5 h-5 text-rose-600" />
            ) : (
              <Printer className="w-5 h-5 text-blue-600 animate-pulse" />
            )}
            <h2 className="text-sm font-bold text-slate-900">
              {status === 'done'
                ? 'Print PDF Ban Gaya!'
                : status === 'error'
                ? 'PDF Banane Mein Error'
                : '300 DPI Print PDF Ban Raha Hai...'}
            </h2>
          </div>
          {status !== 'generating' && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">
          {status === 'generating' && (
            <>
              <div className="flex items-center justify-between text-xs text-slate-700">
                <span>
                  Card <strong>{current}</strong> / <strong>{total}</strong>
                </span>
                <span className="font-mono font-bold text-emerald-700">{percent}%</span>
              </div>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-150"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="text-xs text-slate-600 text-center">
                {totalSheets} print sheet ban rahe hain — thoda intezaar karein...
                {isDemo && (
                  <div className="text-amber-700 mt-1 font-semibold">
                    Demo Mode: Max 10 cards with watermark
                  </div>
                )}
              </div>
            </>
          )}

          {status === 'done' && (
            <div className="space-y-3">
              <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3 text-xs text-emerald-900">
                <div className="font-bold">
                  {total} ID Cards, {totalSheets} sheet mein ready ho gaye!
                </div>
                <div className="text-[11px] text-emerald-800 mt-1 break-all">
                  {outputPath}
                </div>
              </div>
              <p className="text-xs text-slate-600 text-center">
                Output folder apne-aap khol diya gaya hai.
              </p>
            </div>
          )}

          {status === 'error' && (
            <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 text-xs text-rose-800">
              {errorMessage || 'PDF banate waqt kuch error aa gaya.'}
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          {status === 'generating' && (
            <button
              onClick={onCancel}
              className="px-4 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300"
            >
              Cancel
            </button>
          )}
          {status === 'done' && (
            <>
              <button
                onClick={onOpenFolder}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Folder Kholein
              </button>
              <button
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300"
              >
                Close
              </button>
            </>
          )}
          {status === 'error' && (
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
