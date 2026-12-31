import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { AlertCircle, Lock, Upload, X } from 'lucide-react';
import {
  ACADEMIC_SESSIONS,
  ALLOWED_EXTENSIONS,
  DEPARTMENTS,
  MAX_UPLOAD_SIZE_BYTES,
  type AcademicSession,
  type Department,
  type FileCategory,
  type FileExtension,
} from '../types/vault';
import {
  ensureExtension,
  formatFileSize,
  parseSupportedFile,
} from '../utils/format';
import { FileTypeIcon } from './FileTypeIcon';

export interface UploadSubmitPayload {
  file: File;
  displayName: string;
  extension: FileExtension;
  fileCategory: FileCategory;
  session: AcademicSession;
  department: Department;
  remarks: string;
}

interface UploadModalProps {
  open: boolean;
  isUploading: boolean;
  storageModeLabel: string;
  onClose: () => void;
  onSubmit: (payload: UploadSubmitPayload) => Promise<void>;
}

export function UploadModal({
  open,
  isUploading,
  storageModeLabel,
  onClose,
  onSubmit,
}: UploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedMeta, setParsedMeta] = useState<{
    extension: FileExtension;
    category: FileCategory;
  } | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [session, setSession] = useState<AcademicSession>('2026-27');
  const [department, setDepartment] = useState<Department>('Accounts & Fees');
  const [remarks, setRemarks] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSelectedFile(null);
      setParsedMeta(null);
      setDisplayName('');
      setSession('2026-27');
      setDepartment('Accounts & Fees');
      setRemarks('');
      setIsDragging(false);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isUploading) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, isUploading, onClose]);

  if (!open) return null;

  const acceptFile = (file: File) => {
    setError(null);
    const parsed = parseSupportedFile(file.name);
    if (!parsed) {
      setSelectedFile(null);
      setParsedMeta(null);
      setError(
        `Unsupported file type. Please upload ${ALLOWED_EXTENSIONS.join(', ')} files only.`
      );
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setSelectedFile(null);
      setParsedMeta(null);
      setError(
        `File exceeds maximum allowed size (${formatFileSize(MAX_UPLOAD_SIZE_BYTES)}).`
      );
      return;
    }
    setSelectedFile(file);
    setParsedMeta(parsed);
    setDisplayName(file.name);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) acceptFile(dropped);
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !parsedMeta) {
      setError('Select an Excel, Word, or PDF file before uploading.');
      return;
    }
    const cleanName = ensureExtension(displayName, parsedMeta.extension);
    if (!cleanName) {
      setError('File Display Name is required.');
      return;
    }
    setError(null);
    try {
      await onSubmit({
        file: selectedFile,
        displayName: cleanName,
        extension: parsedMeta.extension,
        fileCategory: parsedMeta.category,
        session,
        department,
        remarks: remarks.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#001830]/45 backdrop-blur-[2px] dark:bg-black/65"
        onClick={() => {
          if (!isUploading) onClose();
        }}
        aria-hidden="true"
      />

      <div className="neu-card animate-cascade-in relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#D6E4F0] px-6 py-4 dark:border-[#23324D]">
          <div>
            <h2
              id="upload-modal-title"
              className="text-[17px] font-bold text-[#003262] dark:text-slate-100"
            >
              Upload New File
            </h2>
            <p className="mt-0.5 text-[12px] text-[#4A6582] dark:text-slate-400">
              Destination: <span className="font-medium text-[#007FFF]">{storageModeLabel}</span>
            </p>
          </div>
          <button
            type="button"
            disabled={isUploading}
            onClick={onClose}
            className="neu-btn inline-flex h-8 w-8 items-center justify-center disabled:opacity-50"
            aria-label="Close upload dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleFormSubmit} className="space-y-4 overflow-y-auto px-6 py-5">
          {/* Dropzone */}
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
              accept={ALLOWED_EXTENSIONS.join(',')}
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) acceptFile(picked);
                e.target.value = '';
              }}
            />

            {selectedFile && parsedMeta ? (
              <div className="flex items-center justify-center gap-3 text-left">
                <FileTypeIcon category={parsedMeta.category} size="lg" />
                <div className="min-w-0">
                  <div className="max-w-[340px] truncate text-[13px] font-semibold text-[#003262] dark:text-slate-100">
                    {selectedFile.name}
                  </div>
                  <div className="text-[12px] text-[#4A6582] dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      {formatFileSize(selectedFile.size)}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>Click to replace file</span>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div className="neu-btn mx-auto flex h-11 w-11 items-center justify-center text-[#007FFF]">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="mt-3 text-[13px] font-semibold text-[#003262] dark:text-slate-100">
                  Drag and drop your file here, or click to browse
                </p>
                <p className="mt-1 text-[12px] text-[#4A6582] dark:text-slate-400">
                  Supports .xlsx, .xls, .csv, .docx, .doc, and .pdf (max 25 MB)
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

          {/* Display Name */}
          <div>
            <label
              htmlFor="upload-display-name"
              className="block pl-2 text-[12px] font-semibold text-[#003262] dark:text-slate-300"
            >
              File Display Name <span className="text-[#EF4444]">*</span>
            </label>
            <input
              id="upload-display-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g., Fee_Collection_Oct_2026.xlsx"
              className="neu-input mt-1 h-10 w-full px-4 text-[13px] placeholder:text-[#6A829D] dark:placeholder:text-slate-500"
            />
          </div>

          {/* Session & Department */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="upload-session"
                className="block pl-2 text-[12px] font-semibold text-[#003262] dark:text-slate-300"
              >
                Academic Session <span className="text-[#EF4444]">*</span>
              </label>
              <select
                id="upload-session"
                required
                value={session}
                onChange={(e) => setSession(e.target.value as AcademicSession)}
                className="neu-input mt-1 h-10 w-full px-4 text-[13px]"
              >
                {ACADEMIC_SESSIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="upload-department"
                className="block pl-2 text-[12px] font-semibold text-[#003262] dark:text-slate-300"
              >
                Department <span className="text-[#EF4444]">*</span>
              </label>
              <select
                id="upload-department"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value as Department)}
                className="neu-input mt-1 h-10 w-full px-4 text-[13px]"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label
              htmlFor="upload-remarks"
              className="block pl-2 text-[12px] font-semibold text-[#003262] dark:text-slate-300"
            >
              Short Note / Remarks{' '}
              <span className="font-normal text-[#4A6582] dark:text-slate-500">(Optional)</span>
            </label>
            <textarea
              id="upload-remarks"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g., Updated after October fee audit"
              className="neu-textarea mt-1 w-full px-4 py-2.5 text-[13px] placeholder:text-[#6A829D] dark:placeholder:text-slate-500"
            />
          </div>

          {/* Private Guarantee */}
          <div className="neu-inset-panel flex items-start gap-2 rounded-full px-4 py-2.5 text-[12px] text-[#4A6582] dark:text-slate-400">
            <Lock
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007FFF]"
              aria-hidden="true"
            />
            <span>
              Stored as{' '}
              <strong className="font-semibold text-[#003262] dark:text-slate-100">
                Private (Restricted Access)
              </strong>
              . No public share link is generated.
            </span>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-[#D6E4F0] pt-4 dark:border-[#23324D]">
            <button
              type="button"
              disabled={isUploading}
              onClick={onClose}
              className="neu-btn inline-flex h-10 items-center px-5 text-[13px] font-semibold disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading || !selectedFile}
              className="neu-btn-primary inline-flex h-10 items-center gap-2 px-5 text-[13px] font-semibold disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {isUploading ? 'Uploading...' : 'Upload Private File'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
