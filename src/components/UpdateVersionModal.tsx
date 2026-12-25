import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { AlertCircle, Lock, RefreshCw, Upload, X } from 'lucide-react';
import {
  CATEGORY_EXTENSIONS,
  MAX_UPLOAD_SIZE_BYTES,
  type VaultDocument,
} from '../types/vault';
import { formatFileSize, getFileCategoryLabel, parseSupportedFile } from '../utils/format';
import { FileTypeIcon } from './FileTypeIcon';

interface UpdateVersionModalProps {
  document: VaultDocument | null;
  isUpdating: boolean;
  onClose: () => void;
  onSubmit: (doc: VaultDocument, newFile: File, versionNote: string) => Promise<void>;
}

export function UpdateVersionModal({
  document: doc,
  isUpdating,
  onClose,
  onSubmit,
}: UpdateVersionModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [versionNote, setVersionNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!doc) {
      setSelectedFile(null);
      setVersionNote('');
      setIsDragging(false);
      setError(null);
    }
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isUpdating) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, isUpdating, onClose]);

  if (!doc) return null;

  const allowedExtensions = CATEGORY_EXTENSIONS[doc.fileCategory];
  const categoryLabel = getFileCategoryLabel(doc.fileCategory);
  const nextVersion = doc.version + 1;

  const acceptFile = (file: File) => {
    setError(null);
    const parsed = parseSupportedFile(file.name);
    if (!parsed || parsed.category !== doc.fileCategory) {
      setSelectedFile(null);
      setError(
        `Please select a ${categoryLabel} file (${allowedExtensions.join(', ')}) to replace this document.`
      );
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setSelectedFile(null);
      setError(
        `File exceeds maximum allowed size (${formatFileSize(MAX_UPLOAD_SIZE_BYTES)}).`
      );
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) acceptFile(dropped);
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError(`Select an updated ${categoryLabel} file to replace v${doc.version}.`);
      return;
    }
    setError(null);
    try {
      await onSubmit(doc, selectedFile, versionNote.trim());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update file version. Please try again.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-version-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#001830]/45 backdrop-blur-[2px] dark:bg-black/65"
        onClick={() => {
          if (!isUpdating) onClose();
        }}
        aria-hidden="true"
      />

      <div className="neu-card animate-cascade-in relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#D6E4F0] px-6 py-4 dark:border-[#23324D]">
          <div>
            <h2
              id="update-version-modal-title"
              className="text-[17px] font-bold text-[#003262] dark:text-slate-100"
            >
              Update / Replace Version
            </h2>
            <p className="mt-0.5 text-[12px] text-[#4A6582] dark:text-slate-400">
              In-place overwrite (no duplicate row)
              <span aria-hidden="true"> · </span>
              <span className="font-mono font-bold text-[#007FFF] tabular-nums">
                v{doc.version} → v{nextVersion}
              </span>
            </p>
          </div>
          <button
            type="button"
            disabled={isUpdating}
            onClick={onClose}
            className="neu-btn inline-flex h-8 w-8 items-center justify-center disabled:opacity-50"
            aria-label="Close update version dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleFormSubmit} className="space-y-4 overflow-y-auto px-6 py-5">
          {/* Locked Target Metadata */}
          <div className="neu-inset-panel space-y-3 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#007FFF]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Target Record (Locked)
            </div>
            <div>
              <label className="block pl-2 text-[11px] text-[#4A6582] dark:text-slate-400">
                File Display Name
              </label>
              <input
                type="text"
                readOnly
                value={doc.displayName}
                className="neu-input mt-1 h-9 w-full cursor-not-allowed px-3.5 text-[13px] font-semibold opacity-80"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block pl-2 text-[11px] text-[#4A6582] dark:text-slate-400">
                  Academic Session
                </label>
                <input
                  type="text"
                  readOnly
                  value={doc.session}
                  className="neu-input mt-1 h-9 w-full cursor-not-allowed px-3.5 font-mono text-[12px] tabular-nums opacity-80"
                />
              </div>
              <div>
                <label className="block pl-2 text-[11px] text-[#4A6582] dark:text-slate-400">
                  Department
                </label>
                <input
                  type="text"
                  readOnly
                  value={doc.department}
                  className="neu-input mt-1 h-9 w-full cursor-not-allowed px-3.5 text-[12px] opacity-80"
                />
              </div>
            </div>
          </div>

          {/* Dropzone restricted to same fileCategory */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`neu-inset-panel rounded-2xl px-4 py-6 text-center transition-all ${
              isDragging
                ? 'ring-2 ring-[#007FFF]'
                : 'hover:ring-1 hover:ring-[#007FFF]/45'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={allowedExtensions.join(',')}
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) acceptFile(picked);
                e.target.value = '';
              }}
            />

            {selectedFile ? (
              <div className="flex items-center justify-center gap-3 text-left">
                <FileTypeIcon category={doc.fileCategory} size="lg" />
                <div className="min-w-0">
                  <div className="max-w-[340px] truncate text-[13px] font-semibold text-[#003262] dark:text-slate-100">
                    {selectedFile.name}
                  </div>
                  <div className="text-[12px] text-[#4A6582] dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      {formatFileSize(selectedFile.size)}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>Click to choose another {categoryLabel} file</span>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div className="neu-btn mx-auto flex h-11 w-11 items-center justify-center text-[#007FFF]">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="mt-3 text-[13px] font-semibold text-[#003262] dark:text-slate-100">
                  Select updated {categoryLabel} file ({allowedExtensions.join(', ')})
                </p>
                <p className="mt-1 text-[12px] text-[#4A6582] dark:text-slate-400">
                  Drag and drop or click to browse · max 25 MB
                </p>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="neu-alert-error flex items-start gap-2 rounded-full px-4 py-2.5 text-[12px] font-medium"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Version Note */}
          <div>
            <label
              htmlFor="version-note-input"
              className="block pl-2 text-[12px] font-semibold text-[#003262] dark:text-slate-300"
            >
              What changed? (Version Note){' '}
              <span className="font-normal text-[#4A6582] dark:text-slate-500">(Optional)</span>
            </label>
            <input
              id="version-note-input"
              type="text"
              value={versionNote}
              onChange={(e) => setVersionNote(e.target.value)}
              placeholder="e.g., Added November late fee entries"
              className="neu-input mt-1 h-10 w-full px-4 text-[13px] placeholder:text-[#6A829D] dark:placeholder:text-slate-500"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-[#D6E4F0] pt-4 dark:border-[#23324D]">
            <button
              type="button"
              disabled={isUpdating}
              onClick={onClose}
              className="neu-btn inline-flex h-10 items-center px-5 text-[13px] font-semibold disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdating || !selectedFile}
              className="neu-btn-primary inline-flex h-10 items-center gap-2 px-5 text-[13px] font-semibold disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isUpdating ? 'animate-spin' : ''}`} />
              {isUpdating ? 'Updating...' : `Save as v${nextVersion}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
