import { useEffect } from 'react';
import { Download, ExternalLink, Lock, Pencil, RefreshCw, Trash2, X } from 'lucide-react';
import type { UserRole, VaultDocument } from '../types/vault';
import {
  formatDateTimeIN,
  formatFileSize,
  getFileCategoryLabel,
} from '../utils/format';
import { FileTypeIcon } from './FileTypeIcon';

interface DocumentDetailsDrawerProps {
  document: VaultDocument | null;
  activeRole: UserRole;
  onClose: () => void;
  onDownload: (doc: VaultDocument) => void;
  onEditOnline: (doc: VaultDocument) => void;
  onRename?: (doc: VaultDocument) => void;
  onUpdateVersion: (doc: VaultDocument) => void;
  onViewHistory: (doc: VaultDocument) => void;
  onMoveToBin: (doc: VaultDocument) => void;
}

export function DocumentDetailsDrawer({
  document: doc,
  activeRole,
  onClose,
  onDownload,
  onEditOnline,
  onRename,
  onUpdateVersion,
  onViewHistory,
  onMoveToBin,
}: DocumentDetailsDrawerProps) {
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, onClose]);

  if (!doc) return null;

  const isAdmin = activeRole === 'admin';
  const canEditOnline = doc.fileCategory !== 'pdf' || Boolean(doc.isGoogleDriveGis && doc.driveFileId);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-doc-title"
    >
      <div
        className="fixed inset-0 bg-[#001830]/40 backdrop-blur-[2px] dark:bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="neu-surface relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#D6E4F0] dark:border-[#23324D]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#D6E4F0] px-6 py-4 dark:border-[#23324D]">
          <span className="text-[14px] font-bold text-[#003262] dark:text-slate-100">
            Document Details
          </span>
          <button
            type="button"
            onClick={onClose}
            className="neu-btn inline-flex h-8 w-8 items-center justify-center"
            aria-label="Close details panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div className="flex items-start gap-3.5">
            <FileTypeIcon category={doc.fileCategory} size="lg" />
            <div className="min-w-0">
              <h2
                id="drawer-doc-title"
                className="break-words text-[16px] font-bold leading-snug text-[#003262] dark:text-slate-100"
              >
                {doc.displayName}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[#4A6582] dark:text-slate-400">
                <span>
                  {getFileCategoryLabel(doc.fileCategory)} ({doc.extension})
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatFileSize(doc.sizeBytes)}</span>
                <button
                  type="button"
                  onClick={() => onViewHistory(doc)}
                  className="neu-chip inline-flex items-center px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#007FFF] tabular-nums"
                >
                  v{doc.version} · History
                </button>
              </div>
            </div>
          </div>

          <div className="neu-inset-panel flex items-center gap-2 rounded-full px-4 py-2.5 text-[12px] font-medium text-[#003262] dark:text-slate-300">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#007FFF]" aria-hidden="true" />
            <span>{doc.accessLevel} — no public link</span>
          </div>

          <dl className="divide-y divide-[#D6E4F0] border-y border-[#D6E4F0] text-[13px] dark:divide-[#23324D] dark:border-[#23324D]">
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[#4A6582] dark:text-slate-400">Academic Session</dt>
              <dd className="font-mono font-semibold text-[#003262] tabular-nums dark:text-slate-100">
                {doc.session}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[#4A6582] dark:text-slate-400">Department</dt>
              <dd className="text-right font-semibold text-[#003262] dark:text-slate-100">
                {doc.department}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[#4A6582] dark:text-slate-400">Uploaded On</dt>
              <dd className="font-mono text-[12px] text-[#003262] tabular-nums dark:text-slate-100">
                {formatDateTimeIN(doc.uploadedAt)}
              </dd>
            </div>
            {doc.lastUpdatedAt && (
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#4A6582] dark:text-slate-400">Last Updated</dt>
                <dd className="font-mono text-[12px] font-semibold text-[#007FFF] tabular-nums">
                  {formatDateTimeIN(doc.lastUpdatedAt)}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[#4A6582] dark:text-slate-400">Uploaded By</dt>
              <dd className="text-right text-[#003262] dark:text-slate-100">
                {doc.uploadedBy} ({doc.uploadedByRole === 'admin' ? 'Admin' : 'Staff'})
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[#4A6582] dark:text-slate-400">Storage Source</dt>
              <dd className="text-right text-[#003262] dark:text-slate-100">
                {doc.storageProvider === 'google-drive'
                  ? 'Private Google Drive'
                  : 'Local Preview Mode'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-[#4A6582] dark:text-slate-400">File ID</dt>
              <dd className="max-w-[200px] truncate font-mono text-[11px] text-[#4A6582] dark:text-slate-400">
                {doc.fileId}
              </dd>
            </div>
          </dl>

          <div>
            <div className="text-[12px] font-semibold text-[#4A6582] dark:text-slate-400">
              Latest Note / Remarks
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#003262] dark:text-slate-200">
              {doc.remarks || 'No remarks recorded for this file.'}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 space-y-2.5 border-t border-[#D6E4F0] px-6 py-4 dark:border-[#23324D]">
          <button
            type="button"
            onClick={() => onDownload(doc)}
            className="neu-btn-primary flex h-10 w-full items-center justify-center gap-2 text-[13px] font-semibold"
          >
            <Download className="h-4 w-4" />
            Download Private File
          </button>

          <div className={`grid gap-2.5 ${canEditOnline ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {canEditOnline && (
              <button
                type="button"
                onClick={() => onEditOnline(doc)}
                className="neu-btn flex h-9 items-center justify-center gap-1.5 text-[12px] font-semibold"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#007FFF]" />
                {doc.fileCategory === 'pdf' ? 'Preview PDF' : 'Edit Online'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onUpdateVersion(doc);
                onClose();
              }}
              className="neu-btn flex h-9 items-center justify-center gap-1.5 text-[12px] font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#007FFF]" />
              Update Version
            </button>
          </div>

          {onRename && (
            <button
              type="button"
              onClick={() => {
                onRename(doc);
                onClose();
              }}
              className="neu-btn flex h-9 w-full items-center justify-center gap-2 text-[12px] font-semibold"
            >
              <Pencil className="h-3.5 w-3.5 text-[#007FFF]" />
              Rename File
            </button>
          )}

          {isAdmin ? (
            <button
              type="button"
              onClick={() => {
                onMoveToBin(doc);
                onClose();
              }}
              className="neu-btn flex h-9 w-full items-center justify-center gap-2 text-[13px] font-semibold text-[#EF4444]"
            >
              <Trash2 className="h-4 w-4" />
              Move to Recycle Bin
            </button>
          ) : (
            <p className="text-center text-[11px] text-[#4A6582] dark:text-slate-400">
              Deleting files requires Admin (Accountant / Principal) role.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
