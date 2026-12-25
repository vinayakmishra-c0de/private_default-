import { useEffect } from 'react';
import { Download, ExternalLink, Lock, Settings, X } from 'lucide-react';
import type { VaultDocument } from '../types/vault';
import { formatFileSize } from '../utils/format';
import { FileTypeIcon } from './FileTypeIcon';

interface EditOnlineModalProps {
  document: VaultDocument | null;
  onClose: () => void;
  onDownloadOffline: (doc: VaultDocument) => void;
  onOpenSettings: () => void;
}

export function EditOnlineModal({
  document: doc,
  onClose,
  onDownloadOffline,
  onOpenSettings,
}: EditOnlineModalProps) {
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, onClose]);

  if (!doc) return null;

  const editorName = doc.fileCategory === 'excel' ? 'Google Sheets' : 'Google Docs';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-online-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#001830]/45 backdrop-blur-[2px] dark:bg-black/65"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="neu-card animate-cascade-in relative z-10 w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#D6E4F0] px-6 py-4 dark:border-[#23324D]">
          <div className="flex items-center gap-3">
            <div className="neu-inset-panel flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#007FFF]">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="edit-online-modal-title"
                className="text-[16px] font-bold text-[#003262] dark:text-slate-100"
              >
                Edit Online in {editorName}
              </h2>
              <p className="text-[12px] text-[#4A6582] dark:text-slate-400">
                Local Preview Mode
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="neu-btn inline-flex h-8 w-8 items-center justify-center"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-5">
          <div className="neu-inset-panel flex items-center gap-3 rounded-2xl p-3.5">
            <FileTypeIcon category={doc.fileCategory} size="md" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold text-[#003262] dark:text-slate-100">
                {doc.displayName}
              </div>
              <div className="mt-0.5 text-[12px] text-[#4A6582] dark:text-slate-400">
                <span className="font-mono font-semibold text-[#007FFF] tabular-nums">
                  v{doc.version}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{doc.session}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">{formatFileSize(doc.sizeBytes)}</span>
              </div>
            </div>
          </div>

          <p className="text-[13px] leading-relaxed text-[#4A6582] dark:text-slate-300">
            In production—once <code className="rounded bg-[#EAF0F6] px-1.5 py-0.5 font-mono text-[12px] text-[#003262] dark:bg-slate-800 dark:text-slate-200">VITE_DRIVE_BACKEND_URL</code> is connected to your private Node.js Google Drive backend—this button opens the private file directly inside{' '}
            <strong className="font-semibold text-[#003262] dark:text-slate-100">
              {editorName}
            </strong>{' '}
            in a new tab with automatic cloud save.
          </p>

          <div className="neu-inset-panel flex items-start gap-2 rounded-2xl px-4 py-3 text-[12px] text-[#4A6582] dark:text-slate-400">
            <Lock
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007FFF]"
              aria-hidden="true"
            />
            <span>
              Until the backend is linked, download the file to edit locally in Microsoft{' '}
              {doc.fileCategory === 'excel' ? 'Excel' : 'Word'}, then use{' '}
              <strong className="font-semibold text-[#003262] dark:text-slate-100">
                Update Version
              </strong>{' '}
              to replace it cleanly without creating duplicates.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#D6E4F0] px-6 py-4 dark:border-[#23324D]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-[#4A6582] hover:text-[#007FFF] dark:text-slate-400"
          >
            <Settings className="h-3.5 w-3.5" />
            Drive Settings
          </button>

          <div className="flex items-center gap-2.5">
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
                onDownloadOffline(doc);
                onClose();
              }}
              className="neu-btn-primary inline-flex h-9 items-center gap-2 px-4 text-[13px] font-semibold"
            >
              <Download className="h-4 w-4" />
              Download to Edit Offline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
