import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  downloadDriveFile,
  DriveAuthExpiredError,
  getDriveEmbedUrl,
  getDriveOpenUrl,
  type DriveFileType,
} from '../services/googleDrive';
import { FileTypeIcon } from './FileTypeIcon';

interface DocumentEditorModalProps {
  open: boolean;
  fileId: string;
  fileName: string;
  fileType: DriveFileType;
  mimeType: string;
  webViewLink?: string;
  onClose: () => void;
  onAuthExpired?: (message: string) => void;
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

export function DocumentEditorModal({
  open,
  fileId,
  fileName,
  fileType,
  mimeType,
  webViewLink,
  onClose,
  onAuthExpired,
  onNotify,
}: DocumentEditorModalProps) {
  const [iframeKey, setIframeKey] = useState(0);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !fileId) return null;

  const embedUrl = getDriveEmbedUrl(fileId, fileType);
  const openUrl = getDriveOpenUrl(fileId, fileType, webViewLink);
  const typeLabel =
    fileType === 'excel' ? 'Google Sheets' : fileType === 'word' ? 'Google Docs' : 'PDF Preview';
  const statusNote =
    fileType === 'pdf' ? 'PDF Preview' : 'Changes auto-save to Google Drive';

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadDriveFile(fileId, fileName, mimeType);
      onNotify?.('success', `Downloaded “${fileName}”.`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        onAuthExpired?.(err.message);
      } else {
        onNotify?.(
          'error',
          err instanceof Error ? err.message : 'Unable to download file from Google Drive.'
        );
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-editor-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#001830]/55 backdrop-blur-[2px] dark:bg-black/75"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="neu-card animate-cascade-in relative z-10 flex h-[92vh] w-full max-w-[1360px] flex-col overflow-hidden">
        {/* Header & Toolbar */}
        <header className="flex shrink-0 flex-col gap-3 border-b border-[#D6E4F0] bg-[#F4F8FC] px-4 py-3 dark:border-[#23324D] dark:bg-[#141E30] sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <FileTypeIcon category={fileType} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="drive-editor-modal-title"
                  className="max-w-[420px] truncate text-[15px] font-bold text-[#003262] dark:text-slate-100"
                >
                  {fileName}
                </h2>
                <span className="neu-chip inline-flex shrink-0 items-center px-2.5 py-0.5 text-[11px] font-semibold text-[#007FFF]">
                  {typeLabel}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-[#4A6582] dark:text-slate-400">
                {statusNote}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIframeKey((k) => k + 1)}
              className="neu-btn inline-flex h-9 items-center gap-1.5 whitespace-nowrap px-3 text-[12px] font-semibold"
              title="Refresh editor frame"
              aria-label="Refresh editor frame"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#007FFF]" />
              <span className="hidden md:inline">Refresh</span>
            </button>

            <button
              type="button"
              disabled={downloading}
              onClick={handleDownload}
              className="neu-btn inline-flex h-9 items-center gap-1.5 whitespace-nowrap px-3 text-[12px] font-semibold disabled:opacity-50"
              title="Download file from Google Drive"
              aria-label="Download file from Google Drive"
            >
              <Download className="h-3.5 w-3.5 text-[#007FFF]" />
              <span className="hidden md:inline">{downloading ? 'Downloading...' : 'Download'}</span>
            </button>

            <a
              href={openUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="neu-btn-primary inline-flex h-9 items-center gap-1.5 whitespace-nowrap px-3.5 text-[12px] font-semibold"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open in Google Drive</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="neu-btn inline-flex h-9 w-9 items-center justify-center"
              title="Close editor"
              aria-label="Close editor"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Full-Height Responsive Iframe */}
        <div className="relative flex-1 bg-white dark:bg-[#0D1524]">
          <iframe
            key={iframeKey}
            src={embedUrl}
            title={fileName}
            allow="clipboard-read; clipboard-write"
            className="h-full w-full border-0"
          />
        </div>

        {/* Unobtrusive Iframe Sign-in / Cookie Fallback Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#D6E4F0] bg-[#EAF0F6] px-4 py-2 text-[11px] text-[#4A6582] dark:border-[#23324D] dark:bg-[#0D1524] dark:text-slate-400 sm:px-5">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#007FFF]" aria-hidden="true" />
            <span>
              If the frame appears blank or asks you to sign in (common in Incognito or when third-party cookies are blocked), open the file directly in a new tab.
            </span>
          </div>
          <a
            href={openUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 font-semibold text-[#007FFF] hover:underline"
          >
            Open directly →
          </a>
        </div>
      </div>
    </div>
  );
}
