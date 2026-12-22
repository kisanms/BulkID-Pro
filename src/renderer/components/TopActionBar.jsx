import React from 'react';
import {
  Image as ImageIcon,
  FileSpreadsheet,
  FolderOpen,
  Printer,
  Download,
  Save,
  FolderInput,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Settings,
  Sun,
  Moon,
  Languages,
} from 'lucide-react';
import appIcon from '../assets/icon.png';
import { LANGUAGE_OPTIONS } from '../constants/i18n';

export default function TopActionBar({
  hasFrontDesign,
  hasBackDesign,
  excelInfo,
  photosInfo,
  matchedCount,
  license,
  theme,
  onToggleTheme,
  lang,
  onChangeLang,
  t,
  onOpenDesignModal,
  onUploadExcel,
  onSelectPhotosFolder,
  onGeneratePdf,
  onDownloadSample,
  onSaveProject,
  onLoadProject,
  onOpenLicenseSettings,
}) {
  const step1Done = hasFrontDesign;
  const step2Done = excelInfo.rows.length > 0;
  const step3Done = photosInfo.count > 0;

  return (
    <header className="bg-white border-b border-slate-300 shrink-0 shadow-sm">
      {/* Row 1: Brand + Clear Text Utility Buttons + License Button */}
      <div className="px-4 py-1.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
        <div className="flex items-center gap-2">
          <img
            src={appIcon}
            alt="BulkID Pro"
            className="w-7 h-7 rounded-lg shadow-sm object-contain"
          />
          <div className="flex items-baseline gap-2">
            <span className="font-extrabold text-sm tracking-tight text-slate-900">
              BulkID Pro
            </span>
            <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
              {t.appSubtitle}
            </span>
          </div>
        </div>

        {/* Always-visible utility buttons with full labels */}
        <div className="flex items-center gap-2">
          <button
            onClick={onDownloadSample}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-900 text-xs font-semibold border border-slate-300 transition-colors"
            title="Test karne ke liye ready Excel file download karein"
          >
            <Download className="w-3.5 h-3.5 text-amber-600" />
            <span>{t.sampleExcel}</span>
          </button>

          <button
            onClick={onSaveProject}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-900 text-xs font-semibold border border-slate-300 transition-colors"
            title="Save .bulkid project"
          >
            <Save className="w-3.5 h-3.5 text-blue-600" />
            <span>{t.saveProject}</span>
          </button>

          <button
            onClick={onLoadProject}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-900 text-xs font-semibold border border-slate-300 transition-colors"
            title="Open .bulkid project"
          >
            <FolderInput className="w-3.5 h-3.5 text-indigo-600" />
            <span>{t.openProject}</span>
          </button>

          <div className="w-px h-5 bg-slate-300 mx-0.5" />

          {/* Language Selector (English / Hinglish / Hindi) */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-300">
            <Languages className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <select
              value={lang}
              onChange={(e) => onChangeLang(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
              title="Change Language / Bhasha Badlein"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Light / Dark Theme Toggle */}
          <button
            onClick={onToggleTheme}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-300 transition-colors"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>{t.light}</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-600" />
                <span>{t.dark}</span>
              </>
            )}
          </button>

          {/* Obvious clickable License & Settings button */}
          <button
            onClick={onOpenLicenseSettings}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border transition-colors ${
              license.status === 'active'
                ? 'bg-emerald-50 border-emerald-400 hover:bg-emerald-100 text-emerald-800'
                : 'bg-amber-50 border-amber-400 hover:bg-amber-100 text-amber-900'
            }`}
            title="License & Account Settings"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{license.status === 'active' ? t.proActive : t.demoMode}</span>
            <Settings className="w-3 h-3 opacity-70" />
          </button>
        </div>
      </div>

      {/* Row 2: Guided 4-Step Workflow Bar */}
      <div className="px-4 py-2 flex items-center gap-2 overflow-x-auto bg-white">
        {/* Step 1 */}
        <button
          onClick={onOpenDesignModal}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border-2 text-left transition-all flex-1 min-w-[175px] ${
            step1Done
              ? 'bg-emerald-50 border-emerald-500 hover:bg-emerald-100 text-slate-900'
              : 'bg-blue-50/70 border-blue-400 hover:bg-blue-100/70 text-slate-900'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0 ${
              step1Done ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white'
            }`}
          >
            {step1Done ? <CheckCircle2 className="w-5 h-5" /> : '1'}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold flex items-center gap-1.5 text-slate-900">
              <ImageIcon className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="truncate">{t.step1Title}</span>
            </div>
            <div className="text-[11px] text-slate-600 truncate">
              {hasFrontDesign
                ? hasBackDesign
                  ? t.step1SubBoth
                  : t.step1SubFront
                : t.step1SubEmpty}
            </div>
          </div>
        </button>

        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

        {/* Step 2 */}
        <button
          onClick={onUploadExcel}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border-2 text-left transition-all flex-1 min-w-[175px] ${
            step2Done
              ? 'bg-emerald-50 border-emerald-500 hover:bg-emerald-100 text-slate-900'
              : 'bg-white border-slate-300 hover:border-blue-400 hover:bg-slate-50 text-slate-900'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0 ${
              step2Done ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white'
            }`}
          >
            {step2Done ? <CheckCircle2 className="w-5 h-5" /> : '2'}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold flex items-center gap-1.5 text-slate-900">
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="truncate">{t.step2Title}</span>
            </div>
            <div className="text-[11px] text-slate-600 truncate">
              {step2Done ? t.step2SubDone(excelInfo.rows.length) : t.step2SubEmpty}
            </div>
          </div>
        </button>

        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

        {/* Step 3 */}
        <button
          onClick={onSelectPhotosFolder}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border-2 text-left transition-all flex-1 min-w-[175px] ${
            step3Done
              ? 'bg-emerald-50 border-emerald-500 hover:bg-emerald-100 text-slate-900'
              : 'bg-white border-slate-300 hover:border-blue-400 hover:bg-slate-50 text-slate-900'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0 ${
              step3Done ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-white'
            }`}
          >
            {step3Done ? <CheckCircle2 className="w-5 h-5" /> : '3'}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold flex items-center gap-1.5 text-slate-900">
              <FolderOpen className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="truncate">{t.step3Title}</span>
            </div>
            <div className="text-[11px] text-slate-600 truncate">
              {step3Done
                ? t.step3SubDone(matchedCount, excelInfo.rows.length || photosInfo.count)
                : t.step3SubEmpty}
            </div>
          </div>
        </button>

        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

        {/* Step 4 - Prominent Green Primary Button */}
        <button
          onClick={onGeneratePdf}
          className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md transition-all active:scale-[0.99] shrink-0 min-w-[205px]"
        >
          <div className="w-8 h-8 rounded-full bg-white/25 flex items-center justify-center font-extrabold text-sm shrink-0">
            4
          </div>
          <div className="text-left">
            <div className="text-xs font-extrabold tracking-wide flex items-center gap-1.5">
              <Printer className="w-4 h-4" />
              <span>{t.step4Title}</span>
            </div>
            <div className="text-[11px] text-emerald-100 font-medium">
              {t.step4Sub}
            </div>
          </div>
        </button>
      </div>
    </header>
  );
}
