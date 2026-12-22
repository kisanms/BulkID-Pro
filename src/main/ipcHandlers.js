const { ipcMain, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { parseSpreadsheet, generateSampleExcel } = require('../engine/excelService');
const { scanPhotosFolder, matchRowsWithPhotos } = require('../engine/photoMatcher');
const { cropPortraitToDataUrl, clearPhotoCache } = require('../engine/imageProcessor');
const { generateCodeDataUrl } = require('../engine/codeGenerator');
const { PrintSheetSession } = require('../engine/pdfGenerator');
const { getSystemFonts } = require('./fontsService');
const {
  getLicenseStatus,
  enableDemoMode,
  registerLicense,
  checkApprovalStatus,
  deactivateLicense,
} = require('../licensing/licenseClient');

let activePdfSession = null;

function fileToDataUrl(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  const buffer = fs.readFileSync(filePath);
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

function registerIpcHandlers(mainWindow) {
  ipcMain.handle('dialog:open-image', async (_event, sideLabel) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: `Select ${sideLabel || 'Card'} Background Image (JPG/PNG)`,
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const filePath = result.filePaths[0];
    return {
      filePath,
      fileName: path.basename(filePath),
      dataUrl: fileToDataUrl(filePath),
    };
  });

  ipcMain.handle('dialog:open-excel', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Student / Employee Excel or CSV File',
      properties: ['openFile'],
      filters: [{ name: 'Spreadsheets', extensions: ['xlsx', 'xls', 'csv'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const filePath = result.filePaths[0];
    const parsed = parseSpreadsheet(filePath);
    return {
      filePath,
      fileName: path.basename(filePath),
      columns: parsed.columns,
      rows: parsed.rows,
    };
  });

  ipcMain.handle('dialog:open-photos-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Folder Containing ID Photos',
      properties: ['openDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const folderPath = result.filePaths[0];
    const scanned = scanPhotosFolder(folderPath);
    return {
      folderPath,
      files: scanned.files,
      count: scanned.count,
    };
  });

  ipcMain.handle('photos:match', (_event, { rows, idColumn, photoFiles }) => {
    return matchRowsWithPhotos(rows || [], idColumn || '', photoFiles || []);
  });

  ipcMain.handle('photo:read-data-url', (_event, filePath) => {
    if (!filePath || !fs.existsSync(filePath)) return null;
    try {
      return fileToDataUrl(filePath);
    } catch {
      return null;
    }
  });

  ipcMain.handle('photo:read-cropped-data-url', async (_event, payload) => {
    if (!payload || !payload.filePath) return null;
    return cropPortraitToDataUrl(payload.filePath, {
      width: payload.width,
      height: payload.height,
      mode: payload.mode || 'smart',
    });
  });

  ipcMain.handle('photo:clear-cache', () => {
    clearPhotoCache();
    return true;
  });

  ipcMain.handle('code:generate-data-url', async (_event, payload) => {
    if (!payload) return null;
    return generateCodeDataUrl({
      codeType: payload.codeType || 'qr',
      text: payload.text || '',
      width: payload.width || 260,
      bcid: payload.bcid || 'code128',
    });
  });

  ipcMain.handle('excel:download-sample', async () => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Save Sample Excel File',
      defaultPath: 'BulkID_Sample_School_Data.xlsx',
      filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }],
    });
    if (result.canceled || !result.filePath) return { canceled: true };

    generateSampleExcel(result.filePath);
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('project:save', async (_event, projectData) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Save BulkID Pro Project',
      defaultPath: 'My_ID_Card_Project.bulkid',
      filters: [{ name: 'BulkID Project', extensions: ['bulkid'] }],
    });
    if (result.canceled || !result.filePath) return { canceled: true };

    fs.writeFileSync(result.filePath, JSON.stringify(projectData, null, 2), 'utf-8');
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('project:load', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Load BulkID Pro Project',
      properties: ['openFile'],
      filters: [{ name: 'BulkID Project', extensions: ['bulkid'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const raw = fs.readFileSync(result.filePaths[0], 'utf-8');
    return {
      filePath: result.filePaths[0],
      data: JSON.parse(raw),
    };
  });

  ipcMain.handle('fonts:list', async () => {
    return getSystemFonts();
  });

  ipcMain.handle('license:status', () => {
    return getLicenseStatus();
  });

  ipcMain.handle('license:demo', () => {
    return enableDemoMode();
  });

  ipcMain.handle('license:register', async (_event, formData) => {
    return registerLicense(formData);
  });

  ipcMain.handle('license:check', async () => {
    return checkApprovalStatus();
  });

  ipcMain.handle('license:deactivate', async (_event, reason) => {
    return deactivateLicense(reason);
  });

  // Phase 3: Streaming 300 DPI PDF Print Sheet Generation
  ipcMain.handle('pdf:start', async (_event, { sheetSettings, totalCards, hasBack }) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Save 300 DPI Print-Ready PDF',
      defaultPath: `BulkID_Print_${sheetSettings.paperSize || 'Sheet'}.pdf`,
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    activePdfSession = new PrintSheetSession({
      outputPath: result.filePath,
      sheetSettings,
      totalCards,
      hasBack,
    });
    await activePdfSession.init();

    return {
      canceled: false,
      outputPath: result.filePath,
      totalSheets: activePdfSession.totalSheets,
      perSheet: activePdfSession.grid.perSheet,
    };
  });

  ipcMain.handle('pdf:add-card', async (_event, payload) => {
    if (!activePdfSession) {
      throw new Error('No active PDF session.');
    }
    await activePdfSession.addCard(payload);
    return { ok: true };
  });

  ipcMain.handle('pdf:finish', async () => {
    if (!activePdfSession) {
      throw new Error('No active PDF session.');
    }
    const res = await activePdfSession.finish();
    activePdfSession = null;
    try {
      shell.showItemInFolder(res.outputPath);
    } catch {
      // Ignore if shell cannot reveal folder
    }
    return res;
  });

  ipcMain.handle('pdf:cancel', () => {
    activePdfSession = null;
    return { ok: true };
  });

  ipcMain.handle('shell:open-folder', (_event, filePath) => {
    if (filePath) shell.showItemInFolder(filePath);
    return true;
  });
}

module.exports = { registerIpcHandlers };
