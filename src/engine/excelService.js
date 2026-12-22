const XLSX = require('xlsx');
const fs = require('fs');

const SAMPLE_ROWS = [
  { Roll_No: '101', Student_Name: 'Aarav Sharma', Father_Name: 'Rajesh Sharma', Class: '10-A', Blood_Group: 'B+', Mobile: '9876543210', Address: 'Shastri Nagar, Jaipur' },
  { Roll_No: '102', Student_Name: 'Priya Verma', Father_Name: 'Suresh Verma', Class: '10-A', Blood_Group: 'O+', Mobile: '9829011223', Address: 'Civil Lines, Lucknow' },
  { Roll_No: '103', Student_Name: 'RohanPatel', Father_Name: 'Mahesh Patel', Class: '10-B', Blood_Group: 'A+', Mobile: '9898012345', Address: 'Navrangpura, Ahmedabad' },
  { Roll_No: '104', Student_Name: 'Ananya Gupta', Father_Name: 'Vikram Gupta', Class: '9-A', Blood_Group: 'AB+', Mobile: '9811223344', Address: 'Rohini Sec-7, Delhi' },
  { Roll_No: '105', Student_Name: 'Karan Singh', Father_Name: 'Harpreet Singh', Class: '9-B', Blood_Group: 'O-', Mobile: '9815098765', Address: 'Model Town, Ludhiana' },
  { Roll_No: '106', Student_Name: 'Sneha Joshi', Father_Name: 'Prakash Joshi', Class: '8-A', Blood_Group: 'B-', Mobile: '9822334455', Address: 'Kothrud, Pune' },
  { Roll_No: '107', Student_Name: 'Mohammed Zaid', Father_Name: 'Imran Khan', Class: '8-B', Blood_Group: 'A+', Mobile: '9930112233', Address: 'Gomti Nagar, Lucknow' },
  { Roll_No: '108', Student_Name: 'Divya Nair', Father_Name: 'Sreekumar Nair', Class: '12-Sci', Blood_Group: 'O+', Mobile: '9847012345', Address: 'Edappally, Kochi' },
  { Roll_No: '109', Student_Name: 'Aditya Kumar Yadav', Father_Name: 'Ramesh Yadav', Class: '12-Com', Blood_Group: 'B+', Mobile: '9934098765', Address: 'Kankarbagh, Patna' },
  { Roll_No: '110', Student_Name: 'Kavya Deshmukh', Father_Name: 'Nitin Deshmukh', Class: '11-A', Blood_Group: 'AB-', Mobile: '9823054321', Address: 'Dharampeth, Nagpur' },
];

/**
 * Parse an Excel (.xlsx/.xls) or CSV file into columns and normalized row objects.
 * @param {string} filePath
 * @returns {{ columns: string[], rows: Record<string, string>[] }}
 */
function parseSpreadsheet(filePath) {
  const workbook = XLSX.readFile(filePath, { type: 'file', raw: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Spreadsheet contains no sheets.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });

  if (!rawRows || rawRows.length === 0) {
    return { columns: [], rows: [] };
  }

  const columns = Object.keys(rawRows[0]).map((col) => String(col).trim()).filter(Boolean);
  const rows = rawRows.map((row) => {
    const clean = {};
    for (const col of columns) {
      const val = row[col];
      clean[col] = val !== undefined && val !== null ? String(val).trim() : '';
    }
    return clean;
  });

  return { columns, rows };
}

/**
 * Write a ready-to-use Indian school sample Excel file to disk.
 * @param {string} outputPath
 */
function generateSampleExcel(outputPath) {
  const worksheet = XLSX.utils.json_to_sheet(SAMPLE_ROWS);
  worksheet['!cols'] = [
    { wch: 10 },
    { wch: 22 },
    { wch: 20 },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
    { wch: 26 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  fs.writeFileSync(outputPath, buffer);
}

module.exports = {
  parseSpreadsheet,
  generateSampleExcel,
};
