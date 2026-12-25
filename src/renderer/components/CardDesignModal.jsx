import React from 'react';
import { X, Upload, CheckCircle2, Trash2, Image as ImageIcon, PenTool } from 'lucide-react';

export default function CardDesignModal({
  isOpen,
  onClose,
  frontDesign,
  backDesign,
  signatureDesign,
  onUploadFront,
  onUploadBack,
  onClearBack,
  onUploadSignature,
  onClearSignature,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-blue-600" />
              Step 1: Blank Card Design Upload Karein
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              CorelDraw ya Photoshop se nikala hua JPG / PNG card background chunein
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Front Card */}
          <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wide text-blue-700">
                  Front Side (Zaroori)
                </span>
                {frontDesign && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </div>
              <div className="aspect-[86/54] bg-white border-2 border-dashed border-slate-300 rounded-lg overflow-hidden flex items-center justify-center">
                {frontDesign ? (
                  <img
                    src={frontDesign.dataUrl}
                    alt="Front Card"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-500 text-center px-3">
                    Front JPG / PNG chunein
                  </span>
                )}
              </div>
              {frontDesign && (
                <div className="text-[11px] text-slate-600 truncate mt-1.5 font-medium">
                  {frontDesign.fileName}
                </div>
              )}
            </div>
            <button
              onClick={onUploadFront}
              className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              {frontDesign ? 'Change Front Design' : 'Upload Front JPG/PNG'}
            </button>
          </div>

          {/* Back Card */}
          <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wide text-purple-700">
                  Back Side (Optional)
                </span>
                {backDesign && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </div>
              <div className="aspect-[86/54] bg-white border-2 border-dashed border-slate-300 rounded-lg overflow-hidden flex items-center justify-center">
                {backDesign ? (
                  <img
                    src={backDesign.dataUrl}
                    alt="Back Card"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-500 text-center px-3">
                    Sirf 2-side card ke liye
                  </span>
                )}
              </div>
              {backDesign && (
                <div className="text-[11px] text-slate-600 truncate mt-1.5 font-medium">
                  {backDesign.fileName}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onUploadBack}
                className="flex-1 py-2 px-3 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                {backDesign ? 'Change Back' : 'Upload Back'}
              </button>
              {backDesign && (
                <button
                  onClick={onClearBack}
                  title="Remove Back Design"
                  className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Signature (Optional) */}
          <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wide text-violet-700 flex items-center gap-1">
                  <PenTool className="w-3.5 h-3.5" />
                  Signature (Optional)
                </span>
                {signatureDesign && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </div>
              <div className="aspect-[86/54] bg-white border-2 border-dashed border-slate-300 rounded-lg overflow-hidden flex items-center justify-center p-2">
                {signatureDesign ? (
                  <img
                    src={signatureDesign.dataUrl}
                    alt="Signature"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-500 text-center px-2">
                    Principal / Office Head Sign (JPG/PNG)
                  </span>
                )}
              </div>
              {signatureDesign && (
                <div className="text-[11px] text-slate-600 truncate mt-1.5 font-medium">
                  {signatureDesign.fileName}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onUploadSignature}
                className="flex-1 py-2 px-3 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-300 text-violet-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                {signatureDesign ? 'Change Sign' : 'Upload Sign'}
              </button>
              {signatureDesign && (
                <button
                  onClick={onClearSignature}
                  title="Remove Signature"
                  className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            Done — Aage Badhein
          </button>
        </div>
      </div>
    </div>
  );
}
