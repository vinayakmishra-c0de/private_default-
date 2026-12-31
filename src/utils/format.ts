import type { FileCategory, FileExtension } from '../types/vault';

/**
 * Formats an ISO date string into Indian DD/MM/YYYY format.
 */
export function formatDateIN(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Formats an ISO timestamp into Indian DD/MM/YYYY, hh:mm A format.
 */
export function formatDateTimeIN(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  const datePart = formatDateIN(isoDate);
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, '0');
  return `${datePart}, ${hh}:${minutes} ${ampm}`;
}

/**
 * Formats byte count into a crisp human-readable label.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

/**
 * Computes remaining retention days in Recycle Bin (30-day policy).
 */
export function getRemainingRetentionDays(deletedAtIso: string | undefined, retentionDays = 30): number {
  if (!deletedAtIso) return retentionDays;
  const deletedMs = new Date(deletedAtIso).getTime();
  if (Number.isNaN(deletedMs)) return retentionDays;
  const elapsedDays = Math.floor((Date.now() - deletedMs) / (1000 * 60 * 60 * 24));
  return Math.max(0, retentionDays - elapsedDays);
}

/**
 * Detects extension and semantic category for supported office & PDF files.
 */
export function parseSupportedFile(fileName: string): {
  extension: FileExtension;
  category: FileCategory;
} | null {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith('.xlsx')) return { extension: '.xlsx', category: 'excel' };
  if (lower.endsWith('.xls')) return { extension: '.xls', category: 'excel' };
  if (lower.endsWith('.csv')) return { extension: '.csv', category: 'excel' };
  if (lower.endsWith('.docx')) return { extension: '.docx', category: 'word' };
  if (lower.endsWith('.doc')) return { extension: '.doc', category: 'word' };
  if (lower.endsWith('.pdf')) return { extension: '.pdf', category: 'pdf' };
  return null;
}

/**
 * Ensures display name preserves a valid extension matching the uploaded file.
 */
export function ensureExtension(name: string, ext: FileExtension): string {
  const trimmed = name.trim();
  if (!trimmed) return `Document${ext}`;
  const lower = trimmed.toLowerCase();
  if (lower.endsWith(ext)) return trimmed;
  // Strip any mismatched trailing supported extension before appending canonical one
  const stripped = trimmed.replace(/\.(xlsx|xls|csv|docx|doc|pdf)$/i, '');
  return `${stripped}${ext}`;
}

/**
 * Strips potentially unsafe characters from a downloaded file name.
 */
export function sanitizeDownloadFileName(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'document';
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function getFileCategoryLabel(category: FileCategory): string {
  switch (category) {
    case 'excel':
      return 'Excel';
    case 'word':
      return 'Word';
    case 'pdf':
      return 'PDF';
  }
}

export function exportAuditLogToCsv(
  entries: Array<{
    timestamp: string;
    action: string;
    fileName: string;
    session: string;
    department: string;
    userName: string;
    userRole: string;
    details: string;
  }>
): void {
  const escapeCsv = (val: string) => {
    const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = [
    'Timestamp (DD/MM/YYYY)',
    'Action',
    'File Name',
    'Academic Session',
    'Department',
    'User Name',
    'Role',
    'Details',
  ].join(',');

  const rows = entries.map((e) =>
    [
      formatDateTimeIN(e.timestamp),
      e.action,
      e.fileName,
      e.session,
      e.department,
      e.userName,
      e.userRole === 'admin' ? 'Admin' : 'Staff',
      e.details,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = [header, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Vault_Audit_Log_${formatDateIN(new Date().toISOString()).replace(/\//g, '-')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
