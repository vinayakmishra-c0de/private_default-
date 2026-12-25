import { useEffect } from 'react';
import { History, RefreshCw, X } from 'lucide-react';
import type { VaultDocument } from '../types/vault';
import { formatDateTimeIN, formatFileSize } from '../utils/format';
import { FileTypeIcon } from './FileTypeIcon';

interface VersionHistoryModalProps {
  document: VaultDocument | null;
  onClose: () => void;
  onOpenUpdateVersion: (doc: VaultDocument) => void;
}

export function VersionHistoryModal({
  document: doc,
  onClose,
  onOpenUpdateVersion,
}: VersionHistoryModalProps) {
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, onClose]);

  if (!doc) return null;

  const entries =
    doc.versionHistory && doc.versionHistory.length > 0
      ? [...doc.versionHistory].sort((a, b) => b.version - a.version)
      : [
          {
            version: doc.version,
            updatedAt: doc.lastUpdatedAt || doc.uploadedAt,
            updatedBy: doc.uploadedBy,
            updatedByRole: doc.uploadedByRole,
            note: doc.remarks || 'Initial upload',
            sizeBytes: doc.sizeBytes,
          },
        ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-history-title"
    >
      <div
        className="fixed inset-0 bg-[#001830]/45 backdrop-blur-[2px] dark:bg-black/65"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="neu-card animate-cascade-in relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#D6E4F0] px-6 py-4 dark:border-[#23324D]">
          <div className="flex min-w-0 items-center gap-2.5">
            <History className="h-4 w-4 shrink-0 text-[#007FFF]" />
            <h2
              id="version-history-title"
              className="truncate text-[16px] font-bold text-[#003262] dark:text-slate-100"
            >
              Version History
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="neu-btn inline-flex h-8 w-8 items-center justify-center"
            aria-label="Close version history"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* File Summary */}
        <div className="flex shrink-0 items-center gap-3 border-b border-[#D6E4F0] bg-[#EAF0F6]/65 px-6 py-3.5 dark:border-[#23324D] dark:bg-[#0D1524]/60">
          <FileTypeIcon category={doc.fileCategory} size="sm" />
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-[#003262] dark:text-slate-100">
              {doc.displayName}
            </div>
            <div className="text-[11px] text-[#4A6582] dark:text-slate-400">
              Current version:{' '}
              <span className="font-mono font-bold text-[#007FFF]">v{doc.version}</span>
              <span aria-hidden="true"> · </span>
              {doc.session}
              <span aria-hidden="true"> · </span>
              {doc.department}
            </div>
          </div>
        </div>

        {/* History List */}
        <div className="flex-1 divide-y divide-[#D6E4F0]/70 overflow-y-auto px-6 dark:divide-[#23324D]">
          {entries.map((entry) => {
            const isCurrent = entry.version === doc.version;
            return (
              <div key={`${entry.version}-${entry.updatedAt}`} className="py-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                        isCurrent
                          ? 'bg-[#007FFF] text-white shadow-[0_3px_10px_rgba(0,127,255,0.32)]'
                          : 'bg-[#EAF0F6] text-[#003262] dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      v{entry.version}
                    </span>
                    <span className="text-[13px] font-semibold text-[#003262] dark:text-slate-100">
                      {entry.updatedBy}
                    </span>
                    <span className="text-[11px] text-[#4A6582] dark:text-slate-400">
                      {entry.updatedByRole === 'admin' ? 'Admin' : 'Staff'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#4A6582] tabular-nums dark:text-slate-400">
                    {formatDateTimeIN(entry.updatedAt)}
                  </span>
                </div>

                <p className="mt-1.5 text-[12px] leading-relaxed text-[#4A6582] dark:text-slate-300">
                  {entry.note || 'No version note provided.'}
                </p>

                <div className="mt-1 font-mono text-[11px] text-[#6A829D] tabular-nums dark:text-slate-500">
                  {formatFileSize(entry.sizeBytes)}
                  {isCurrent ? ' · Latest' : ''}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-[#D6E4F0] px-6 py-4 dark:border-[#23324D]">
          <button
            type="button"
            onClick={onClose}
            className="neu-btn inline-flex h-9 items-center px-4 text-[13px] font-semibold"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenUpdateVersion(doc);
            }}
            className="neu-btn-primary inline-flex h-9 items-center gap-2 px-4 text-[13px] font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Update Version
          </button>
        </div>
      </div>
    </div>
  );
}
