import * as XLSX from 'xlsx';
import type { VaultDocument } from '../types/vault';
import { formatDateIN } from '../utils/format';

/**
 * Generates realistic, openable binary Blobs for pre-seeded sample files
 * in Local Preview Mode so clicking Download always produces a valid file.
 */
export function buildSampleDocumentBlob(doc: VaultDocument): Blob {
  if (doc.fileCategory === 'excel') {
    const workbook = XLSX.utils.book_new();
    const sheetData = getSampleSpreadsheetRows(doc);
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
    worksheet['!cols'] = [
      { wch: 16 },
      { wch: 28 },
      { wch: 16 },
      { wch: 18 },
      { wch: 18 },
      { wch: 24 },
    ];
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const bookType = doc.extension === '.xls' ? 'biff8' : 'xlsx';
    const out = XLSX.write(workbook, { bookType, type: 'array' }) as ArrayBuffer;
    const mime =
      doc.extension === '.xls'
        ? 'application/vnd.ms-excel'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    return new Blob([out], { type: mime });
  }

  if (doc.fileCategory === 'pdf') {
    const lines = [
      'SCHOOL PRIVATE DOCUMENT VAULT',
      `Document: ${doc.displayName}`,
      `Academic Session: ${doc.session}`,
      `Department: ${doc.department}`,
      `Uploaded: ${formatDateIN(doc.uploadedAt)} by ${doc.uploadedBy}`,
      `Access: ${doc.accessLevel}`,
      '',
      'Summary Notes:',
      doc.remarks || 'No additional remarks recorded.',
      '',
      'Local Preview Sample Export.',
      'Connect VITE_DRIVE_BACKEND_URL to stream original Google Drive PDF files.',
    ];
    return buildMinimalPdfBlob(lines);
  }

  // Word-compatible document content for preview downloads
  const htmlDoc = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${escapeHtml(doc.displayName)}</title></head>
<body style="font-family: Calibri, Arial, sans-serif; line-height: 1.5; color: #111827;">
  <h2 style="margin-bottom: 4px;">${escapeHtml(doc.displayName.replace(/\.(docx|doc)$/i, '').replace(/_/g, ' '))}</h2>
  <p style="color: #475569; margin-top: 0;">Academic Session: ${escapeHtml(doc.session)} | Department: ${escapeHtml(doc.department)} | Access: Private</p>
  <hr/>
  <p><strong>Uploaded On:</strong> ${escapeHtml(formatDateIN(doc.uploadedAt))}</p>
  <p><strong>Uploaded By:</strong> ${escapeHtml(doc.uploadedBy)}</p>
  <p><strong>Remarks:</strong> ${escapeHtml(doc.remarks || '—')}</p>
  <p style="margin-top: 24px;"><em>This sample file was generated in Local Preview Mode. When connected to your private Google Drive backend via VITE_DRIVE_BACKEND_URL, original binary Word files are streamed directly.</em></p>
</body>
</html>`;
  const wordMime =
    doc.extension === '.doc'
      ? 'application/msword'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  return new Blob(['\ufeff', htmlDoc], { type: wordMime });
}

function getSampleSpreadsheetRows(doc: VaultDocument): (string | number)[][] {
  if (doc.displayName.includes('Salary')) {
    return [
      ['Emp Code', 'Staff Name', 'Designation', 'Gross Pay (INR)', 'PF/ESI (INR)', 'Net Payable (INR)'],
      ['EMP-101', 'Sunita Sharma', 'PGT Mathematics', 58500, 3600, 54900],
      ['EMP-102', 'Manoj Tiwari', 'TGT Science', 46200, 2900, 43300],
      ['EMP-103', 'Kavita Joshi', 'PRT English', 34800, 2200, 32600],
      ['EMP-104', 'Ramesh Yadav', 'Bus Driver', 18500, 1450, 17050],
      ['EMP-105', 'Anita Verma', 'Accounts Clerk', 26400, 1800, 24600],
      ['', 'TOTAL (Sample)', '', 184400, 11950, 172450],
    ];
  }
  if (doc.displayName.includes('Expense')) {
    return [
      ['Voucher No', 'Expense Head', 'Date (DD/MM/YYYY)', 'Vendor / Payee', 'Amount (INR)', 'Payment Mode'],
      ['VCH-214', 'Electricity Bill', '04/11/2026', 'MSEDCL Utility', 42850, 'NEFT'],
      ['VCH-215', 'Science Lab Consumables', '09/11/2026', 'Bharat Scientific Co.', 14600, 'Cheque'],
      ['VCH-216', 'Diesel (Bus 01-04)', '12/11/2026', 'IndianOil Depot', 38400, 'UPI / Card'],
      ['VCH-217', 'Printing & Stationery', '15/11/2026', 'Saraswati Printers', 9250, 'Cash'],
      ['', 'TOTAL (Sample)', '', '', 105100, ''],
    ];
  }
  if (doc.displayName.includes('Bus_Route')) {
    return [
      ['Route No', 'Area Covered', 'Students Enrolled', 'Quarterly Fee (INR)', 'Collected (INR)', 'Pending (INR)'],
      ['Route 01', 'Civil Lines - Station Rd', 38, 171000, 159500, 11500],
      ['Route 02', 'Model Town - Sector 4', 42, 189000, 180000, 9000],
      ['Route 03', 'Indira Nagar - Bypass', 35, 168000, 158400, 9600],
      ['', 'TOTAL (Sample)', 115, 528000, 497900, 30100],
    ];
  }
  return [
    ['Receipt No', 'Student / Class', 'Date (DD/MM/YYYY)', 'Tuition Fee (INR)', 'Transport Fee (INR)', 'Remarks'],
    ['REC-4401', 'Aarav Patel (Class 8A)', '02/11/2026', 8400, 1500, 'Paid via UPI'],
    ['REC-4402', 'Diya Gupta (Class 6B)', '02/11/2026', 7800, 1500, 'Paid via Cheque'],
    ['REC-4403', 'Rohan Deshmukh (Class 10A)', '03/11/2026', 9600, 0, 'Self drop - Paid'],
    ['REC-4404', 'Ananya Iyer (Class 4C)', '04/11/2026', 7200, 1500, 'Late fee waived'],
    ['', 'TOTAL (Sample)', '', 33000, 4500, `Session ${doc.session}`],
  ];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a compact, structurally valid single-page PDF 1.4 Blob.
 */
function buildMinimalPdfBlob(lines: string[]): Blob {
  const streamLines = [
    'BT',
    '/F1 12 Tf',
    '50 760 Td',
    '18 TL',
    ...lines.map((line, idx) =>
      idx === 0 ? `(${escapePdfText(line)}) Tj` : `T* (${escapePdfText(line)}) Tj`
    ),
    'ET',
  ];
  const streamContent = streamLines.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}
