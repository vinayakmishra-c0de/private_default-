import { useState, type FormEvent } from 'react';
import { CheckCircle2, AlertCircle, RotateCcw, Server } from 'lucide-react';
import {
  getActiveBackendUrl,
  getEnvBackendUrl,
  getStoredBackendOverride,
  isValidBackendUrl,
  saveBackendOverride,
  testDriveConnection,
} from '../services/driveService';

interface DriveSettingsViewProps {
  onBackendChange: () => void;
  onResetDemoDataRequest: () => void;
}

export function DriveSettingsView({
  onBackendChange,
  onResetDemoDataRequest,
}: DriveSettingsViewProps) {
  const envUrl = getEnvBackendUrl();
  const [urlInput, setUrlInput] = useState(getStoredBackendOverride() || envUrl);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const activeUrl = getActiveBackendUrl();
  const isLiveMode = Boolean(activeUrl);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = urlInput.trim();
    if (cleaned && !isValidBackendUrl(cleaned)) {
      setFeedback({
        type: 'error',
        message: 'Backend URL must start with http:// or https://',
      });
      return;
    }
    try {
      saveBackendOverride(cleaned);
      onBackendChange();
      setFeedback({
        type: 'success',
        message: cleaned
          ? 'Backend URL saved. Uploads and downloads will use Private Google Drive mode.'
          : 'Switched back to Local Preview Mode (browser IndexedDB & localStorage).',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save settings.',
      });
    }
  };

  const handleClearOverride = () => {
    saveBackendOverride('');
    setUrlInput(envUrl);
    onBackendChange();
    setFeedback({
      type: 'success',
      message: envUrl
        ? 'Override cleared. Reverted to VITE_DRIVE_BACKEND_URL from environment.'
        : 'Backend URL cleared. Now running in Local Preview Mode.',
    });
  };

  const handleTestConnection = async () => {
    const target = urlInput.trim() || activeUrl;
    if (!target) {
      setFeedback({
        type: 'error',
        message: 'Enter a backend URL first to test connectivity.',
      });
      return;
    }
    setTesting(true);
    setFeedback(null);
    const result = await testDriveConnection(target);
    setTesting(false);
    setFeedback({
      type: result.ok ? 'success' : 'error',
      message: result.message,
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-[24px] font-bold tracking-tight text-[#003262] dark:text-slate-100">
          Drive Settings
        </h1>
        <p className="mt-1 text-[13px] text-[#4A6582] dark:text-slate-400">
          Connect your private Node.js Google Drive proxy backend or stay in Local Preview Mode
        </p>
      </div>

      {/* Current Mode Card */}
      <section className="neu-card p-6">
        <div className="flex items-start gap-3.5">
          <div className="neu-inset-panel flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[#007FFF]">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-[#003262] dark:text-slate-100">
              Active Storage Mode:{' '}
              <span className="text-[#007FFF]">
                {isLiveMode ? 'Private Google Drive' : 'Local Preview Mode'}
              </span>
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#4A6582] dark:text-slate-400">
              {isLiveMode
                ? `Requests are routed to ${activeUrl}. Files remain private in Drive and stream through your backend proxy.`
                : 'VITE_DRIVE_BACKEND_URL is not configured. Uploaded files are stored locally in your browser (IndexedDB + localStorage) so you can upload, search, and download immediately.'}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="mt-5 space-y-4 border-t border-[#D6E4F0] pt-5 dark:border-[#23324D]"
        >
          <div>
            <label
              htmlFor="backend-url-input"
              className="block pl-2 text-[12px] font-semibold text-[#003262] dark:text-slate-300"
            >
              Drive Backend Proxy URL
            </label>
            <input
              id="backend-url-input"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://your-drive-proxy.example.com"
              className="neu-input mt-1.5 h-11 w-full px-4 font-mono text-[13px] placeholder:text-[#6A829D] dark:placeholder:text-slate-500"
            />
            <p className="mt-1.5 pl-2 text-[11px] text-[#4A6582] dark:text-slate-400">
              Environment default (<code className="font-mono">VITE_DRIVE_BACKEND_URL</code>):{' '}
              <span className="font-mono font-medium text-[#003262] dark:text-slate-200">
                {envUrl || 'Not set'}
              </span>
            </p>
          </div>

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-full px-4 py-2.5 text-[12px] font-medium ${
                feedback.type === 'success' ? 'neu-alert-success' : 'neu-alert-error'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="neu-btn-primary inline-flex h-10 items-center px-5 text-[13px] font-semibold"
            >
              Save Backend URL
            </button>
            <button
              type="button"
              disabled={testing}
              onClick={handleTestConnection}
              className="neu-btn inline-flex h-10 items-center px-5 text-[13px] font-semibold disabled:opacity-50"
            >
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
            {activeUrl && (
              <button
                type="button"
                onClick={handleClearOverride}
                className="inline-flex h-9 items-center rounded-full px-3 text-[12px] font-semibold text-[#4A6582] hover:text-[#007FFF] dark:text-slate-400"
              >
                Use Local Preview Mode
              </button>
            )}
          </div>
        </form>
      </section>

      {/* API Adapter Contract */}
      <section className="neu-card space-y-3 p-6">
        <h2 className="text-[15px] font-bold text-[#003262] dark:text-slate-100">
          Backend API Contract
        </h2>
        <p className="text-[13px] text-[#4A6582] dark:text-slate-400">
          Your Node.js Google Drive proxy service should expose these private endpoints:
        </p>
        <div className="neu-inset-panel divide-y divide-[#D6E4F0] rounded-2xl text-[12px] dark:divide-[#23324D]">
          <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <code className="font-mono font-semibold text-[#007FFF]">POST /upload</code>
            <span className="text-[#4A6582] dark:text-slate-400">
              Accepts FormData, returns{' '}
              <code className="font-mono">{'{ fileId, name, size, uploadedAt, webViewLink }'}</code>
            </span>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <code className="font-mono font-semibold text-[#007FFF]">PUT /update/:fileId</code>
            <span className="text-[#4A6582] dark:text-slate-400">
              Replaces file content in-place (FormData with <code className="font-mono">file</code> &amp; <code className="font-mono">versionNote</code>)
            </span>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <code className="font-mono font-semibold text-[#007FFF]">GET /download/:fileId</code>
            <span className="text-[#4A6582] dark:text-slate-400">
              Streams the private file binary directly through your proxy
            </span>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <code className="font-mono font-semibold text-[#007FFF]">GET /health</code>
            <span className="text-[#4A6582] dark:text-slate-400">
              Returns HTTP 200 OK for connection verification
            </span>
          </div>
        </div>
      </section>

      {/* Reset Local Preview Data */}
      <section className="neu-card flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[15px] font-bold text-[#003262] dark:text-slate-100">
            Reset Local Preview Data
          </h2>
          <p className="mt-0.5 text-[12px] text-[#4A6582] dark:text-slate-400">
            Restores the 8 pre-loaded Indian school sample documents, Recycle Bin item, and audit logs.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDemoDataRequest}
          className="neu-btn inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap px-5 text-[13px] font-semibold"
        >
          <RotateCcw className="h-4 w-4 text-[#007FFF]" />
          Reset Sample Data
        </button>
      </section>
    </div>
  );
}
