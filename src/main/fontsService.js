const { execFile } = require('child_process');

const FALLBACK_FONTS = [
  'Arial',
  'Calibri',
  'Cambria',
  'Comic Sans MS',
  'Consolas',
  'Courier New',
  'Georgia',
  'Impact',
  'Mangal',
  'Nirmala UI',
  'Segoe UI',
  'Tahoma',
  'Times New Roman',
  'Trebuchet MS',
  'Verdana',
];

/**
 * Retrieve installed Windows font families via PowerShell InstalledFontCollection.
 * Falls back cleanly to standard + Hindi Unicode fonts on error or non-Windows.
 * @returns {Promise<string[]>}
 */
function getSystemFonts() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve(FALLBACK_FONTS);
      return;
    }

    const psScript =
      'Add-Type -AssemblyName System.Drawing; ' +
      '(New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name }';

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', psScript],
      { timeout: 5000, maxBuffer: 1024 * 1024 },
      (err, stdout) => {
        if (err || !stdout) {
          resolve(FALLBACK_FONTS);
          return;
        }
        const parsed = stdout
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);

        if (parsed.length === 0) {
          resolve(FALLBACK_FONTS);
          return;
        }

        const unique = Array.from(new Set([...parsed])).sort((a, b) => a.localeCompare(b));
        resolve(unique);
      }
    );
  });
}

module.exports = { getSystemFonts };
