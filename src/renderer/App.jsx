import React, { useEffect, useState, useCallback, useRef } from 'react';
import TopActionBar from './components/TopActionBar';
import CardDesignModal from './components/CardDesignModal';
import LeftDataPanel from './components/LeftDataPanel';
import CardCanvas from './components/CardCanvas';
import RightSettingsPanel from './components/RightSettingsPanel';
import PdfProgressModal from './components/PdfProgressModal';
import LicenseModal from './components/LicenseModal';
import LicenseSettingsModal from './components/LicenseSettingsModal';
import { renderCardFaceAt300Dpi, loadImageElement } from './utils/cardRenderer';
import { DEFAULT_SHEET_SETTINGS } from './constants/presets';
import { TRANSLATIONS } from './constants/i18n';

const makeId = () => `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export default function App() {
  // Step 1: Card Designs & Optional Signature
  const [frontDesign, setFrontDesign] = useState(null);
  const [backDesign, setBackDesign] = useState(null);
  const [signatureDesign, setSignatureDesign] = useState(null);
  const [isDesignModalOpen, setIsDesignModalOpen] = useState(false);
  const [activeSide, setActiveSide] = useState('front');

  // Step 2: Excel Data
  const [excelInfo, setExcelInfo] = useState({
    filePath: '',
    fileName: '',
    columns: [],
    rows: [],
  });
  const [idColumn, setIdColumn] = useState('');
  const [currentRowIndex, setCurrentRowIndex] = useState(0);

  // Step 3: Photos Folder & Matching
  const [photosInfo, setPhotosInfo] = useState({
    folderPath: '',
    files: [],
    count: 0,
  });
  const [matchResult, setMatchResult] = useState({
    matchedCount: 0,
    missingIds: [],
    photoMap: {},
  });
  const [currentPhotoDataUrl, setCurrentPhotoDataUrl] = useState(null);

  // Canvas Elements per side
  const [elementsBySide, setElementsBySide] = useState({
    front: [],
    back: [],
  });
  const [selectedId, setSelectedId] = useState(null);

  // System Fonts & Sheet Settings & License
  const [fonts, setFonts] = useState(['Arial', 'Nirmala UI', 'Mangal', 'Times New Roman']);
  const [sheetSettings, setSheetSettings] = useState(DEFAULT_SHEET_SETTINGS);
  const [license, setLicense] = useState({ status: 'loading', plan: 'Checking...' });
  const [isLicenseModalOpen, setIsLicenseModalOpen] = useState(false);
  const [isLicenseSettingsOpen, setIsLicenseSettingsOpen] = useState(false);

  // Language (English / Hinglish / Hindi) persisted in localStorage
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('bulkid_lang');
      return saved && TRANSLATIONS[saved] ? saved : 'hinglish';
    } catch {
      return 'hinglish';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('bulkid_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.hinglish;

  // Light / Dark Theme (persisted in localStorage)
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('bulkid_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('bulkid_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Canvas stage dimensions for exact 300 DPI scaling
  const stageDimsRef = useRef({ width: 500, height: 314 });
  const cancelPdfRef = useRef(false);

  // Phase 3 PDF Progress Modal state
  const [pdfModal, setPdfModal] = useState({
    isOpen: false,
    status: 'generating',
    current: 0,
    total: 0,
    totalSheets: 0,
    outputPath: '',
    errorMessage: '',
    isDemo: false,
  });

  // Simple toast notification
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3800);
  }, []);

  // Load installed Windows fonts & license status on startup (with background online sync if active)
  useEffect(() => {
    if (!window.bulkid) return;
    window.bulkid.listFonts().then((list) => {
      if (Array.isArray(list) && list.length > 0) setFonts(list);
    });
    window.bulkid.getLicenseStatus().then((status) => {
      if (!status) return;
      setLicense(status);
      if (['unactivated', 'pending', 'blocked', 'expired', 'sync_required'].includes(status.status)) {
        setIsLicenseModalOpen(true);
      }
      // If active or sync_required, run a background online verification (respects 7-day offline grace)
      if (['active', 'sync_required'].includes(status.status) && window.bulkid.checkLicenseStatus) {
        window.bulkid.checkLicenseStatus().then((synced) => {
          if (!synced) return;
          setLicense(synced);
          if (['blocked', 'expired', 'sync_required'].includes(synced.status)) {
            setIsLicenseModalOpen(true);
          }
        });
      }
    });
  }, []);

  // Auto-poll every 30 seconds while Waiting for Admin Approval
  useEffect(() => {
    if (!window.bulkid?.checkLicenseStatus || license.status !== 'pending') return;
    const timer = setInterval(() => {
      window.bulkid.checkLicenseStatus().then((res) => {
        if (!res) return;
        setLicense(res);
        if (res.status === 'active') {
          setIsLicenseModalOpen(false);
          showToast('License approved! BulkID Pro unlocked.', 'success');
        }
      });
    }, 30000);
    return () => clearInterval(timer);
  }, [license.status, showToast]);

  // Re-run photo matching whenever rows, idColumn, or photoFiles change
  useEffect(() => {
    if (!window.bulkid) return;
    if (excelInfo.rows.length === 0 || photosInfo.files.length === 0 || !idColumn) {
      setMatchResult({ matchedCount: 0, missingIds: [], photoMap: {} });
      return;
    }
    window.bulkid
      .matchPhotos({
        rows: excelInfo.rows,
        idColumn,
        photoFiles: photosInfo.files,
      })
      .then((res) => {
        if (res) setMatchResult(res);
      });
  }, [excelInfo.rows, idColumn, photosInfo.files]);

  // Load current student's matched photo for live canvas preview
  useEffect(() => {
    if (!window.bulkid) return;
    const matchedPath = matchResult.photoMap?.[currentRowIndex];
    if (!matchedPath) {
      setCurrentPhotoDataUrl(null);
      return;
    }
    window.bulkid.readPhotoDataUrl(matchedPath).then((dataUrl) => {
      setCurrentPhotoDataUrl(dataUrl);
    });
  }, [currentRowIndex, matchResult.photoMap]);

  // Handlers: Step 1
  const handleUploadFront = async () => {
    const res = await window.bulkid.openImage('Front');
    if (res) {
      setFrontDesign(res);
      setActiveSide('front');
      showToast('Front card design loaded!', 'success');
    }
  };

  const handleUploadBack = async () => {
    const res = await window.bulkid.openImage('Back');
    if (res) {
      setBackDesign(res);
      setActiveSide('back');
      showToast('Back card design loaded!', 'success');
    }
  };

  const handleUploadSignature = async () => {
    const res = await window.bulkid.openImage('Signature');
    if (!res) return;
    setSignatureDesign(res);

    // Update existing signature box on active side, or add one at bottom-right
    const existing = (elementsBySide[activeSide] || []).find((el) => el.type === 'signature');
    if (existing) {
      setElementsBySide((prev) => ({
        ...prev,
        [activeSide]: (prev[activeSide] || []).map((el) =>
          el.id === existing.id
            ? { ...el, imageDataUrl: res.dataUrl, fileName: res.fileName }
            : el
        ),
      }));
      setSelectedId(existing.id);
    } else {
      const stageDims = stageDimsRef.current || { width: 500, height: 314 };
      const boxW = 120;
      const boxH = 54;
      const newEl = {
        id: makeId(),
        type: 'signature',
        imageDataUrl: res.dataUrl,
        fileName: res.fileName,
        label: 'Principal',
        labelFontSize: 10,
        labelColor: '#1e293b',
        removeWhiteBg: true,
        opacity: 1,
        x: Math.max(12, Math.round(stageDims.width - boxW - 18)),
        y: Math.max(12, Math.round(stageDims.height - boxH - 14)),
        width: boxW,
        height: boxH,
      };
      setElementsBySide((prev) => ({
        ...prev,
        [activeSide]: [...(prev[activeSide] || []), newEl],
      }));
      setSelectedId(newEl.id);
    }
    showToast('Signature image loaded!', 'success');
  };

  const handleClearSignature = () => {
    setSignatureDesign(null);
    setElementsBySide((prev) => ({
      ...prev,
      front: (prev.front || []).filter((el) => el.type !== 'signature'),
      back: (prev.back || []).filter((el) => el.type !== 'signature'),
    }));
    showToast('Signature removed.', 'info');
  };

  const handleUploadSignatureForElement = async (elementId) => {
    const res = await window.bulkid.openImage('Signature');
    if (!res) return;
    setSignatureDesign(res);
    handleUpdateElement(elementId, {
      imageDataUrl: res.dataUrl,
      fileName: res.fileName,
    });
    showToast('Signature image updated!', 'success');
  };

  // Handler: Step 2
  const handleUploadExcel = async () => {
    try {
      const res = await window.bulkid.openExcel();
      if (!res) return;
      setExcelInfo({
        filePath: res.filePath,
        fileName: res.fileName,
        columns: res.columns,
        rows: res.rows,
      });
      setCurrentRowIndex(0);
      if (res.columns.length > 0) {
        const preferred =
          res.columns.find((c) => /roll|id|reg|adm/i.test(c)) || res.columns[0];
        setIdColumn(preferred);
      }
      showToast(`Loaded ${res.rows.length} rows from ${res.fileName}`, 'success');
    } catch (err) {
      showToast(`Excel Error: ${err.message}`, 'error');
    }
  };

  // Handler: Step 3
  const handleSelectPhotosFolder = async () => {
    const res = await window.bulkid.openPhotosFolder();
    if (!res) return;
    if (window.bulkid.clearPhotoCache) {
      await window.bulkid.clearPhotoCache();
    }
    setPhotosInfo(res);
    showToast(`Found ${res.count} photos in folder`, 'success');
  };

  // Handler: Step 4 (Phase 3: True 300 DPI Print-Ready PDF Generation)
  const handleGeneratePdf = async () => {
    if (!frontDesign) {
      showToast('Pehle Step 1 me Front Card Design upload karein.', 'error');
      setIsDesignModalOpen(true);
      return;
    }
    if (excelInfo.rows.length === 0) {
      showToast('Step 2 me Excel file upload karein.', 'error');
      return;
    }

    const isDemo = license.status !== 'active';
    const maxCards = isDemo ? Math.min(10, excelInfo.rows.length) : excelInfo.rows.length;
    const hasBack = Boolean(backDesign && sheetSettings.duplexMirror);

    try {
      const startRes = await window.bulkid.pdfStart({
        sheetSettings,
        totalCards: maxCards,
        hasBack,
      });
      if (!startRes || startRes.canceled) return;

      cancelPdfRef.current = false;
      setPdfModal({
        isOpen: true,
        status: 'generating',
        current: 0,
        total: maxCards,
        totalSheets: startRes.totalSheets,
        outputPath: startRes.outputPath,
        errorMessage: '',
        isDemo,
      });

      // Preload background images once for blazing-fast bulk generation
      const frontBgImg = await loadImageElement(frontDesign.dataUrl);
      const backBgImg = hasBack ? await loadImageElement(backDesign.dataUrl) : null;
      const frontElements = elementsBySide.front || [];
      const backElements = elementsBySide.back || [];
      const stageDims = stageDimsRef.current;

      for (let i = 0; i < maxCards; i++) {
        if (cancelPdfRef.current) {
          await window.bulkid.pdfCancel();
          setPdfModal((prev) => ({ ...prev, isOpen: false }));
          showToast('PDF generation cancelled.', 'info');
          return;
        }

        const row = excelInfo.rows[i];
        const photoPath = matchResult.photoMap?.[i] || null;

        const frontDataUrl = await renderCardFaceAt300Dpi({
          preloadedBgImg: frontBgImg,
          elements: frontElements,
          row,
          photoPath,
          stageDims,
          cardWidthMm: sheetSettings.cardWidthMm,
          cardHeightMm: sheetSettings.cardHeightMm,
          isDemo,
        });

        let backDataUrl = null;
        if (hasBack) {
          backDataUrl = await renderCardFaceAt300Dpi({
            preloadedBgImg: backBgImg,
            elements: backElements,
            row,
            photoPath,
            stageDims,
            cardWidthMm: sheetSettings.cardWidthMm,
            cardHeightMm: sheetSettings.cardHeightMm,
            isDemo,
          });
        }

        await window.bulkid.pdfAddCard({
          index: i,
          frontDataUrl,
          backDataUrl,
        });

        setPdfModal((prev) => ({ ...prev, current: i + 1 }));
        // Yield briefly so UI progress bar paints smoothly for 500-1,000+ cards
        if (i % 2 === 0) {
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      const doneRes = await window.bulkid.pdfFinish();
      setPdfModal((prev) => ({
        ...prev,
        status: 'done',
        outputPath: doneRes.outputPath,
        totalSheets: doneRes.totalSheets,
      }));
    } catch (err) {
      try {
        await window.bulkid.pdfCancel();
      } catch {
        // ignore
      }
      setPdfModal((prev) => ({
        ...prev,
        isOpen: true,
        status: 'error',
        errorMessage: err.message,
      }));
    }
  };

  // Secondary actions
  const handleDownloadSample = async () => {
    const res = await window.bulkid.downloadSampleExcel();
    if (res && !res.canceled) {
      showToast('Sample Excel saved! Ab Step 2 se upload karke test karein.', 'success');
    }
  };

  const handleSaveProject = async () => {
    const payload = {
      version: 1,
      frontDesign,
      backDesign,
      signatureDesign,
      elementsBySide,
      sheetSettings,
      idColumn,
    };
    const res = await window.bulkid.saveProject(payload);
    if (res && !res.canceled) {
      showToast('Project (.bulkid) saved successfully!', 'success');
    }
  };

  const handleLoadProject = async () => {
    try {
      const res = await window.bulkid.loadProject();
      if (!res || !res.data) return;
      const d = res.data;
      if (d.frontDesign) setFrontDesign(d.frontDesign);
      if (d.backDesign) setBackDesign(d.backDesign);
      if (d.signatureDesign) setSignatureDesign(d.signatureDesign);
      if (d.elementsBySide) setElementsBySide(d.elementsBySide);
      if (d.sheetSettings) setSheetSettings(d.sheetSettings);
      if (d.idColumn) setIdColumn(d.idColumn);
      setSelectedId(null);
      showToast('Project loaded!', 'success');
    } catch (err) {
      showToast(`Could not load project: ${err.message}`, 'error');
    }
  };

  // Element manipulation
  const currentElements = elementsBySide[activeSide] || [];
  const selectedElement = currentElements.find((el) => el.id === selectedId) || null;

  const addElement = (el) => {
    setElementsBySide((prev) => ({
      ...prev,
      [activeSide]: [...(prev[activeSide] || []), el],
    }));
    setSelectedId(el.id);
  };

  const handleAddTextElement = (column, x = 36, y = 40) => {
    addElement({
      id: makeId(),
      type: 'text',
      isStatic: false,
      column,
      x,
      y,
      width: 170,
      height: 28,
      fontFamily: 'Arial',
      fontSize: 16,
      fill: '#111827',
      bold: false,
      italic: false,
      align: 'left',
      autoShrink: true,
    });
  };

  const handleAddStaticText = () => {
    addElement({
      id: makeId(),
      type: 'text',
      isStatic: true,
      text: 'Label Text',
      x: 40,
      y: 30,
      width: 160,
      height: 28,
      fontFamily: 'Arial',
      fontSize: 16,
      fill: '#111827',
      bold: true,
      italic: false,
      align: 'left',
      autoShrink: true,
    });
  };

  const handleAddPhotoBox = () => {
    addElement({
      id: makeId(),
      type: 'photo',
      x: 24,
      y: 50,
      width: 90,
      height: 110,
      shape: 'square',
      cropMode: 'smart',
      stroke: '#1e293b',
      strokeWidth: 2,
    });
  };

  const handleAddQrBox = () => {
    addElement({
      id: makeId(),
      type: 'qr',
      codeType: 'qr',
      column: idColumn || excelInfo.columns[0] || '',
      x: 200,
      y: 120,
      width: 68,
      height: 68,
    });
  };

  const handleAddSignatureBox = () => {
    const stageDims = stageDimsRef.current || { width: 500, height: 314 };
    const boxW = 120;
    const boxH = 54;
    addElement({
      id: makeId(),
      type: 'signature',
      imageDataUrl: signatureDesign?.dataUrl || null,
      fileName: signatureDesign?.fileName || '',
      label: 'Principal',
      labelFontSize: 10,
      labelColor: '#1e293b',
      removeWhiteBg: true,
      opacity: 1,
      x: Math.max(12, Math.round(stageDims.width - boxW - 18)),
      y: Math.max(12, Math.round(stageDims.height - boxH - 14)),
      width: boxW,
      height: boxH,
    });
  };

  const handleUpdateElement = (id, patch) => {
    setElementsBySide((prev) => ({
      ...prev,
      [activeSide]: (prev[activeSide] || []).map((el) =>
        el.id === id ? { ...el, ...patch } : el
      ),
    }));
  };

  const handleDeleteElement = (id) => {
    setElementsBySide((prev) => ({
      ...prev,
      [activeSide]: (prev[activeSide] || []).filter((el) => el.id !== id),
    }));
    if (selectedId === id) setSelectedId(null);
  };

  const currentRow = excelInfo.rows[currentRowIndex] || null;

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-100 text-slate-900 overflow-hidden">
      <TopActionBar
        hasFrontDesign={Boolean(frontDesign)}
        hasBackDesign={Boolean(backDesign)}
        excelInfo={excelInfo}
        photosInfo={photosInfo}
        matchedCount={matchResult.matchedCount}
        license={license}
        theme={theme}
        onToggleTheme={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
        lang={lang}
        onChangeLang={setLang}
        t={t}
        onOpenDesignModal={() => setIsDesignModalOpen(true)}
        onUploadExcel={handleUploadExcel}
        onSelectPhotosFolder={handleSelectPhotosFolder}
        onGeneratePdf={handleGeneratePdf}
        onDownloadSample={handleDownloadSample}
        onSaveProject={handleSaveProject}
        onLoadProject={handleLoadProject}
        onOpenLicenseSettings={() => setIsLicenseSettingsOpen(true)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftDataPanel
          columns={excelInfo.columns}
          rows={excelInfo.rows}
          idColumn={idColumn}
          onChangeIdColumn={setIdColumn}
          photosCount={photosInfo.count}
          matchedCount={matchResult.matchedCount}
          missingIds={matchResult.missingIds}
          onAddTextElement={(col) => handleAddTextElement(col)}
          onAddPhotoBox={handleAddPhotoBox}
          onAddQrBox={handleAddQrBox}
          onAddSignatureBox={handleAddSignatureBox}
          onAddStaticText={handleAddStaticText}
          t={t}
        />

        <CardCanvas
          activeSide={activeSide}
          onChangeSide={(side) => {
            setActiveSide(side);
            setSelectedId(null);
          }}
          frontDesign={frontDesign}
          backDesign={backDesign}
          elements={currentElements}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onUpdateElement={handleUpdateElement}
          onDeleteElement={handleDeleteElement}
          onDropColumn={(col, x, y) => handleAddTextElement(col, x, y)}
          cardWidthMm={sheetSettings.cardWidthMm}
          cardHeightMm={sheetSettings.cardHeightMm}
          currentRow={currentRow}
          currentRowIndex={currentRowIndex}
          totalRows={excelInfo.rows.length}
          onPrevStudent={() =>
            setCurrentRowIndex((i) => (i > 0 ? i - 1 : Math.max(0, excelInfo.rows.length - 1)))
          }
          onNextStudent={() =>
            setCurrentRowIndex((i) =>
              excelInfo.rows.length > 0 ? (i + 1) % excelInfo.rows.length : 0
            )
          }
          currentPhotoDataUrl={currentPhotoDataUrl}
          currentPhotoPath={matchResult.photoMap?.[currentRowIndex] || null}
          onOpenDesignModal={() => setIsDesignModalOpen(true)}
          onStageDimsChange={(dims) => {
            stageDimsRef.current = dims;
          }}
          t={t}
        />

        <RightSettingsPanel
          selectedElement={selectedElement}
          onUpdateElement={handleUpdateElement}
          onDeleteElement={handleDeleteElement}
          onUploadSignatureForElement={handleUploadSignatureForElement}
          fonts={fonts}
          columns={excelInfo.columns}
          sheetSettings={sheetSettings}
          onUpdateSheetSettings={(patch) =>
            setSheetSettings((prev) => ({ ...prev, ...patch }))
          }
          t={t}
        />
      </div>

      <CardDesignModal
        isOpen={isDesignModalOpen}
        onClose={() => setIsDesignModalOpen(false)}
        frontDesign={frontDesign}
        backDesign={backDesign}
        signatureDesign={signatureDesign}
        onUploadFront={handleUploadFront}
        onUploadBack={handleUploadBack}
        onClearBack={() => {
          setBackDesign(null);
          if (activeSide === 'back') setActiveSide('front');
        }}
        onUploadSignature={handleUploadSignature}
        onClearSignature={handleClearSignature}
      />

      <PdfProgressModal
        isOpen={pdfModal.isOpen}
        status={pdfModal.status}
        current={pdfModal.current}
        total={pdfModal.total}
        totalSheets={pdfModal.totalSheets}
        outputPath={pdfModal.outputPath}
        errorMessage={pdfModal.errorMessage}
        isDemo={pdfModal.isDemo}
        onCancel={() => {
          cancelPdfRef.current = true;
        }}
        onOpenFolder={() => window.bulkid.openFolder(pdfModal.outputPath)}
        onClose={() => setPdfModal((prev) => ({ ...prev, isOpen: false }))}
      />

      <LicenseModal
        isOpen={isLicenseModalOpen}
        license={license}
        allowClose={license.status === 'demo' || license.status === 'active'}
        onClose={() => setIsLicenseModalOpen(false)}
        onRegister={async (formData) => {
          const res = await window.bulkid.registerLicense(formData);
          setLicense(res);
          if (res.status === 'active') {
            setIsLicenseModalOpen(false);
            showToast('License activated! BulkID Pro unlocked.', 'success');
          } else {
            showToast('Registration submitted! Waiting for admin approval.', 'info');
          }
        }}
        onCheckStatus={async () => {
          const res = await window.bulkid.checkLicenseStatus();
          setLicense(res);
          if (res.status === 'active') {
            setIsLicenseModalOpen(false);
            showToast('License active! BulkID Pro unlocked.', 'success');
          } else if (res.message) {
            showToast(res.message, 'info');
          }
        }}
        onTryDemo={async () => {
          const res = await window.bulkid.enableDemoMode();
          setLicense(res);
          setIsLicenseModalOpen(false);
          showToast('Demo Mode enabled (Max 10 cards with watermark).', 'info');
        }}
      />

      <LicenseSettingsModal
        isOpen={isLicenseSettingsOpen}
        license={license}
        onClose={() => setIsLicenseSettingsOpen(false)}
        onOpenActivation={() => setIsLicenseModalOpen(true)}
        onCheckStatus={async () => {
          const res = await window.bulkid.checkLicenseStatus();
          setLicense(res);
          if (res.status === 'active') {
            showToast('License verified & active!', 'success');
          } else {
            showToast(res.message || `Status: ${res.status}`, 'info');
          }
        }}
        onDeactivate={async (reason) => {
          const res = await window.bulkid.deactivateLicense(reason);
          setLicense(res);
          setIsLicenseModalOpen(true);
          showToast('License deactivated & local cache cleared.', 'info');
        }}
      />

      {toast && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-xs font-bold shadow-xl border transition-all ${
            toast.type === 'error'
              ? 'bg-rose-600 border-rose-700 text-white'
              : toast.type === 'success'
              ? 'bg-emerald-600 border-emerald-700 text-white'
              : 'bg-slate-800 border-slate-900 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
