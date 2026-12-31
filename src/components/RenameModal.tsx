import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Pencil, X } from 'lucide-react';
import type { VaultDocument } from '../types/vault';

interface RenameModalProps {
  document: VaultDocument | null;
  isRenaming: boolean;
  onClose: () => void;
  onSubmit: (doc: VaultDocument, newName: string) => Promise<void>;
}

export function RenameModal({
  document: doc,
  isRenaming,
  onClose,
  onSubmit,
}: RenameModalProps) {
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (doc) {
      setNameInput(doc.displayName);
      setError(null);
    }
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRenaming) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, isRenaming, onClose]);

  if (!doc) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) {
      setError('File name cannot be empty.');
      return;
    }
    if (cleaned === doc.displayName) {
      onClose();
      return;
    }
    setError(null);
    try {
      await onSubmit(doc, cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rename file.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#001830]/45 backdrop-blur-[2px] dark:bg-black/65"
        onClick={() => {
          if (!isRenaming) onClose();
        }}
        aria-hidden="true"
      />

      <div className="neu-card animate-cascade-in relative z-10 w-full max-w-md overflow-hidden p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="rename-modal-title"
              className="text-[16px] font-bold text-[#003262] dark:text-slate-100"
            >
              Rename File
            </h2>
            <p className="mt-0.5 text-[12px] text-[#4A6582] dark:text-slate-400">
              {doc.isGoogleDriveGis
                ? 'Updates the file name in Google Drive first, then syncs metadata.'
                : 'Updates the display name in your vault.'}
            </p>
          </div>
          <button
            type="button"
            disabled={isRenaming}
            onClick={onClose}
            className="neu-btn inline-flex h-8 w-8 shrink-0 items-center justify-center disabled:opacity-50"
            aria-label="Close rename dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="rename-file-input"
              className="block pl-2 text-[12px] font-semibold text-[#003262] dark:text-slate-300"
            >
              New File Name
            </label>
            <input
              id="rename-file-input"
              type="text"
              autoFocus
              required
              maxLength={255}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="neu-input mt-1.5 h-10 w-full px-4 text-[13px]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="neu-alert-error flex items-start gap-2 rounded-full px-4 py-2 text-[12px] font-medium"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              disabled={isRenaming}
              onClick={onClose}
              className="neu-btn inline-flex h-9 items-center px-4 text-[12px] font-semibold disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isRenaming}
              className="neu-btn-primary inline-flex h-9 items-center gap-1.5 px-4 text-[12px] font-semibold disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              {isRenaming ? 'Renaming...' : 'Save Name'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
