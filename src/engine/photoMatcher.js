const fs = require('fs');
const path = require('path');

const SUPPORTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png']);

/**
 * Scan a folder for supported image files and index them by case-insensitive basename.
 * @param {string} folderPath
 * @returns {{ files: { name: string, baseLower: string, fullPath: string }[], count: number }}
 */
function scanPhotosFolder(folderPath) {
  if (!folderPath || !fs.existsSync(folderPath)) {
    return { files: [], count: 0 };
  }

  const entries = fs.readdirSync(folderPath, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(ext)) continue;

    const baseName = path.basename(entry.name, path.extname(entry.name));
    files.push({
      name: entry.name,
      baseLower: baseName.trim().toLowerCase(),
      fullPath: path.join(folderPath, entry.name),
    });
  }

  return { files, count: files.length };
}

/**
 * Match Excel rows against scanned photo files using a chosen ID column.
 * @param {Record<string, string>[]} rows
 * @param {string} idColumn
 * @param {{ name: string, baseLower: string, fullPath: string }[]} photoFiles
 * @returns {{ matchedCount: number, missingIds: { rowIndex: number, idValue: string, label: string }[], photoMap: Record<string, string> }}
 */
function matchRowsWithPhotos(rows, idColumn, photoFiles) {
  const index = new Map();
  for (const file of photoFiles) {
    if (!index.has(file.baseLower)) {
      index.set(file.baseLower, file.fullPath);
    }
  }

  const photoMap = {};
  const missingIds = [];
  let matchedCount = 0;

  rows.forEach((row, idx) => {
    const rawId = idColumn ? String(row[idColumn] || '').trim() : '';
    const key = rawId.toLowerCase();
    const matchedPath = key ? index.get(key) : null;

    if (matchedPath) {
      matchedCount += 1;
      photoMap[idx] = matchedPath;
    } else {
      const nameFallback = row.Student_Name || row.Name || row[Object.keys(row)[1]] || '';
      missingIds.push({
        rowIndex: idx,
        idValue: rawId || `(Row ${idx + 2})`,
        label: nameFallback ? `${rawId || 'No ID'} — ${nameFallback}` : `${rawId || `Row ${idx + 2}`}`,
      });
    }
  });

  return { matchedCount, missingIds, photoMap };
}

module.exports = {
  scanPhotosFolder,
  matchRowsWithPhotos,
};
