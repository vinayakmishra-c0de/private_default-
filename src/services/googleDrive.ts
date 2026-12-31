/**
 * Client-side Google Drive API v3 service using Google Identity Services (GIS) OAuth 2.0.
 *
 * Security notes:
 * - Reads OAuth Client ID exclusively from `import.meta.env.VITE_GOOGLE_CLIENT_ID`.
 * - Uses least-privilege scope `https://www.googleapis.com/auth/drive.file` only.
 * - Stores OAuth access tokens strictly in memory (never localStorage/sessionStorage).
 * - Completely decoupled from the local Lock & Keys security gate.
 */

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const VAULT_FOLDER_NAME = 'My Document Vault';
const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';
const SHEET_MIME_TYPE = 'application/vnd.google-apps.spreadsheet';
const DOC_MIME_TYPE = 'application/vnd.google-apps.document';
const XLSX_EXPORT_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const DOCX_EXPORT_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const PDF_MIME_TYPE = 'application/pdf';
const TOKEN_EXPIRY_BUFFER_MS = 60_000;
const LOCAL_FOLDER_CACHE_KEY = 'school_vault_drive_folder_id_v1';

export type DriveFileType = 'excel' | 'word' | 'pdf';

export interface DriveFileResult {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  modifiedTime: string;
  webViewLink: string;
  fileType: DriveFileType;
  folderId?: string;
  trashed?: boolean;
}

export interface DriveAuthState {
  connected: boolean;
  expired: boolean;
  configured: boolean;
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
  scope?: string;
}

interface GisTokenError {
  type?: string;
  message?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GisTokenResponse) => void;
            error_callback?: (error: GisTokenError) => void;
          }) => GisTokenClient;
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Your Google Drive session has expired. Please reconnect Drive.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export class DriveNotConfiguredError extends Error {
  constructor(
    message = 'Google Drive OAuth is not configured. Set VITE_GOOGLE_CLIENT_ID in your .env file.'
  ) {
    super(message);
    this.name = 'DriveNotConfiguredError';
  }
}

// --- In-memory token store ONLY (never persisted to browser storage) ---
let accessToken: string | null = null;
let tokenExpiresAt = 0;
let hadTokenBeforeExpiry = false;
let tokenClient: GisTokenClient | null = null;
let pendingAuthResolve: ((token: string) => void) | null = null;
let pendingAuthReject: ((err: Error) => void) | null = null;
const authListeners = new Set<(state: DriveAuthState) => void>();

export function getGoogleClientId(): string {
  return ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '').trim();
}

export function isGoogleClientIdConfigured(): boolean {
  return getGoogleClientId().length > 0;
}

export function isDriveConnected(): boolean {
  if (!accessToken) return false;
  if (Date.now() >= tokenExpiresAt - TOKEN_EXPIRY_BUFFER_MS) {
    clearInMemoryToken(true);
    return false;
  }
  return true;
}

export function getDriveAuthState(): DriveAuthState {
  const connected = isDriveConnected();
  return {
    connected,
    expired: !connected && hadTokenBeforeExpiry,
    configured: isGoogleClientIdConfigured(),
  };
}

export function getAccessToken(): string | null {
  return isDriveConnected() ? accessToken : null;
}

function notifyAuthListeners(): void {
  const snapshot = getDriveAuthState();
  authListeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // Never break auth state notifications due to listener error
    }
  });
}

function clearInMemoryToken(markExpired: boolean): void {
  accessToken = null;
  tokenExpiresAt = 0;
  if (markExpired) {
    hadTokenBeforeExpiry = true;
  }
  notifyAuthListeners();
}

export function subscribeDriveAuth(listener: (state: DriveAuthState) => void): () => void {
  authListeners.add(listener);
  listener(getDriveAuthState());
  return () => {
    authListeners.delete(listener);
  };
}

function formatGisError(err: GisTokenError | GisTokenResponse): string {
  const code = 'type' in err ? err.type : 'error' in err ? err.error : undefined;
  const desc =
    'message' in err ? err.message : 'error_description' in err ? err.error_description : undefined;
  const combined = `${code ?? ''} ${desc ?? ''}`.toLowerCase();

  if (code === 'popup_closed' || combined.includes('popup_closed')) {
    return 'Google sign-in popup was closed before completing authorization.';
  }
  if (code === 'popup_failed_to_open' || combined.includes('popup_blocked')) {
    return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
  }
  if (combined.includes('origin_mismatch') || combined.includes('redirect_uri_mismatch')) {
    return `Origin mismatch: add ${window.location.origin} to Authorized JavaScript origins in Google Cloud Console.`;
  }
  if (combined.includes('access_denied')) {
    return 'Google Drive access was denied. Please grant Drive file permission to continue.';
  }
  return desc || code || 'Unable to connect Google Drive. Please try again.';
}

function ensureTokenClient(): GisTokenClient | null {
  const clientId = getGoogleClientId();
  if (!clientId) return null;
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) return null;

  if (!tokenClient) {
    tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (response: GisTokenResponse) => {
        if (response.error || !response.access_token) {
          const reject = pendingAuthReject;
          pendingAuthResolve = null;
          pendingAuthReject = null;
          reject?.(new Error(formatGisError(response)));
          return;
        }
        const expiresInSec =
          typeof response.expires_in === 'number' && response.expires_in > 0
            ? response.expires_in
            : 3600;
        accessToken = response.access_token;
        tokenExpiresAt = Date.now() + expiresInSec * 1000;
        hadTokenBeforeExpiry = false;
        notifyAuthListeners();

        const resolve = pendingAuthResolve;
        pendingAuthResolve = null;
        pendingAuthReject = null;
        resolve?.(accessToken);
      },
      error_callback: (error: GisTokenError) => {
        const reject = pendingAuthReject;
        pendingAuthResolve = null;
        pendingAuthReject = null;
        reject?.(new Error(formatGisError(error)));
      },
    });
  }

  return tokenClient;
}

async function waitForGisReady(timeoutMs = 4500): Promise<boolean> {
  if (window.google?.accounts?.oauth2?.initTokenClient) return true;
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve) => {
    const timer = window.setInterval(() => {
      if (window.google?.accounts?.oauth2?.initTokenClient) {
        window.clearInterval(timer);
        resolve(true);
      } else if (Date.now() >= deadline) {
        window.clearInterval(timer);
        resolve(false);
      }
    }, 100);
  });
}

export function initDriveAuth(listener?: (state: DriveAuthState) => void): () => void {
  ensureTokenClient();
  if (listener) {
    return subscribeDriveAuth(listener);
  }
  return () => {};
}

/**
 * Triggers interactive GIS OAuth popup. Must be called from a user click handler.
 */
export async function connectGoogleDrive(): Promise<string> {
  if (!isGoogleClientIdConfigured()) {
    throw new DriveNotConfiguredError();
  }

  const ready = await waitForGisReady();
  if (!ready) {
    throw new Error(
      'Google Identity Services script is still loading or blocked. Please check your internet connection and retry.'
    );
  }

  const client = ensureTokenClient();
  if (!client) {
    throw new Error('Could not initialize Google Drive OAuth client.');
  }

  if (pendingAuthReject) {
    pendingAuthReject(new Error('Superseded by a new Google Drive connection attempt.'));
    pendingAuthResolve = null;
    pendingAuthReject = null;
  }

  return new Promise<string>((resolve, reject) => {
    pendingAuthResolve = resolve;
    pendingAuthReject = reject;
    try {
      client.requestAccessToken({ prompt: hadTokenBeforeExpiry ? '' : 'consent' });
    } catch (err) {
      pendingAuthResolve = null;
      pendingAuthReject = null;
      reject(
        err instanceof Error
          ? err
          : new Error('Unable to open Google sign-in popup. Please allow popups and try again.')
      );
    }
  });
}

export function disconnectDrive(): void {
  const current = accessToken;
  clearInMemoryToken(false);
  hadTokenBeforeExpiry = false;
  notifyAuthListeners();
  try {
    if (current && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(current);
    }
  } catch {
    // Ignore revoke errors
  }
}

/**
 * Authenticated Drive API v3 fetch wrapper.
 * Automatically clears in-memory token and throws DriveAuthExpiredError on HTTP 401
 * without modifying the local vault lock screen state.
 */
export async function driveFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getAccessToken();
  if (!token) {
    throw new DriveAuthExpiredError();
  }

  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearInMemoryToken(true);
    throw new DriveAuthExpiredError();
  }

  return response;
}

// --- Folder Management (My Document Vault) ---

function readLocalFolderCache(): string | null {
  try {
    const val = localStorage.getItem(LOCAL_FOLDER_CACHE_KEY)?.trim() ?? '';
    return /^[a-zA-Z0-9_-]+$/.test(val) ? val : null;
  } catch {
    return null;
  }
}

function writeLocalFolderCache(folderId: string): void {
  try {
    localStorage.setItem(LOCAL_FOLDER_CACHE_KEY, folderId);
  } catch {
    // Ignore storage quota errors
  }
}

export async function getOrCreateVaultFolder(options?: {
  loadCachedFolderId?: () => Promise<string | null>;
  saveCachedFolderId?: (folderId: string) => Promise<void>;
}): Promise<string> {
  const verifyFolder = async (folderId: string): Promise<boolean> => {
    const res = await driveFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}?fields=id,name,trashed,mimeType`
    );
    if (!res.ok) return false;
    const data = (await res.json()) as {
      id?: string;
      trashed?: boolean;
      mimeType?: string;
    };
    return Boolean(data.id && !data.trashed && data.mimeType === FOLDER_MIME_TYPE);
  };

  // 1. Check Firestore/local cache first
  const cachedRemote = options?.loadCachedFolderId
    ? await options.loadCachedFolderId().catch(() => null)
    : null;
  const cachedId = cachedRemote || readLocalFolderCache();

  if (cachedId) {
    const valid = await verifyFolder(cachedId);
    if (valid) {
      writeLocalFolderCache(cachedId);
      if (options?.saveCachedFolderId && !cachedRemote) {
        await options.saveCachedFolderId(cachedId).catch(() => {});
      }
      return cachedId;
    }
  }

  // 2. Search existing non-trashed folder named "My Document Vault"
  const escapedName = VAULT_FOLDER_NAME.replace(/'/g, "\\'");
  const query = encodeURIComponent(
    `mimeType='${FOLDER_MIME_TYPE}' and name='${escapedName}' and trashed=false`
  );
  const searchRes = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&pageSize=5`
  );

  if (!searchRes.ok) {
    throw new Error(`Failed to search Google Drive folders (HTTP ${searchRes.status}).`);
  }

  const searchJson = (await searchRes.json()) as { files?: Array<{ id: string; name: string }> };
  const existingFolder = searchJson.files?.[0];
  if (existingFolder?.id) {
    writeLocalFolderCache(existingFolder.id);
    if (options?.saveCachedFolderId) {
      await options.saveCachedFolderId(existingFolder.id).catch(() => {});
    }
    return existingFolder.id;
  }

  // 3. Create dedicated vault folder
  const createRes = await driveFetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: VAULT_FOLDER_NAME,
        mimeType: FOLDER_MIME_TYPE,
      }),
    }
  );

  if (!createRes.ok) {
    throw new Error(`Failed to create "${VAULT_FOLDER_NAME}" folder (HTTP ${createRes.status}).`);
  }

  const created = (await createRes.json()) as { id?: string };
  if (!created.id) {
    throw new Error('Google Drive did not return a folder ID.');
  }

  writeLocalFolderCache(created.id);
  if (options?.saveCachedFolderId) {
    await options.saveCachedFolderId(created.id).catch(() => {});
  }
  return created.id;
}

// --- File Type & Conversion Helpers ---

export function detectDriveFileType(mimeType: string, fileName = ''): DriveFileType {
  const m = mimeType.toLowerCase();
  const n = fileName.toLowerCase();
  if (
    m === SHEET_MIME_TYPE ||
    m.includes('spreadsheet') ||
    m.includes('excel') ||
    m === 'text/csv' ||
    /\.(xlsx|xls|csv)$/.test(n)
  ) {
    return 'excel';
  }
  if (
    m === DOC_MIME_TYPE ||
    m.includes('wordprocessing') ||
    m === 'application/msword' ||
    /\.(docx|doc)$/.test(n)
  ) {
    return 'word';
  }
  return 'pdf';
}

function getUploadConversionSpec(fileName: string): {
  driveName: string;
  targetMimeType: string | null;
  fileType: DriveFileType;
} {
  const lower = fileName.trim().toLowerCase();
  if (/\.(xlsx|xls|csv)$/.test(lower)) {
    return {
      driveName: fileName.trim().replace(/\.(xlsx|xls|csv)$/i, '') || 'Spreadsheet',
      targetMimeType: SHEET_MIME_TYPE,
      fileType: 'excel',
    };
  }
  if (/\.(docx|doc)$/.test(lower)) {
    return {
      driveName: fileName.trim().replace(/\.(docx|doc)$/i, '') || 'Document',
      targetMimeType: DOC_MIME_TYPE,
      fileType: 'word',
    };
  }
  if (lower.endsWith('.pdf')) {
    return {
      driveName: fileName.trim(),
      targetMimeType: null, // Keep native application/pdf
      fileType: 'pdf',
    };
  }
  throw new Error(
    'Unsupported file format. Please upload Excel (.xlsx, .xls, .csv), Word (.docx, .doc), or PDF (.pdf) files.'
  );
}

// --- Multipart Upload with Auto-Conversion ---

export async function uploadFileToDrive(
  file: File,
  options?: {
    displayName?: string;
    folderId?: string;
    loadCachedFolderId?: () => Promise<string | null>;
    saveCachedFolderId?: (folderId: string) => Promise<void>;
  }
): Promise<DriveFileResult> {
  const requestedName = options?.displayName?.trim() || file.name;
  const spec = getUploadConversionSpec(requestedName);
  const folderId =
    options?.folderId ||
    (await getOrCreateVaultFolder({
      loadCachedFolderId: options?.loadCachedFolderId,
      saveCachedFolderId: options?.saveCachedFolderId,
    }));

  const metadata: {
    name: string;
    parents: string[];
    mimeType?: string;
  } = {
    name: spec.driveName,
    parents: [folderId],
  };

  if (spec.targetMimeType) {
    metadata.mimeType = spec.targetMimeType;
  }

  const formData = new FormData();
  formData.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  formData.append('file', file);

  // Note: Do NOT manually set Content-Type so the browser attaches multipart boundary.
  const res = await driveFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink',
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Google Drive upload failed (HTTP ${res.status})${errText ? `: ${errText.slice(0, 140)}` : '.'}`
    );
  }

  const json = (await res.json()) as {
    id?: string;
    name?: string;
    mimeType?: string;
    size?: string | number;
    modifiedTime?: string;
    webViewLink?: string;
  };

  if (!json.id) {
    throw new Error('Google Drive upload succeeded but returned no file ID.');
  }

  const resolvedMime = json.mimeType || spec.targetMimeType || file.type || PDF_MIME_TYPE;
  const resolvedSize =
    typeof json.size === 'string'
      ? Number.parseInt(json.size, 10) || file.size
      : typeof json.size === 'number'
        ? json.size
        : file.size;

  return {
    id: json.id,
    name: json.name || spec.driveName,
    mimeType: resolvedMime,
    size: resolvedSize,
    modifiedTime: json.modifiedTime || new Date().toISOString(),
    webViewLink: json.webViewLink || getDriveOpenUrl(json.id, spec.fileType),
    fileType: spec.fileType,
    folderId,
    trashed: false,
  };
}

// --- Rename / Trash / Restore / Delete / List ---

export async function renameDriveFile(
  fileId: string,
  newName: string
): Promise<{ id: string; name: string; modifiedTime: string; webViewLink?: string }> {
  const cleaned = newName.trim();
  if (!cleaned) {
    throw new Error('New file name cannot be empty.');
  }
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,modifiedTime,webViewLink`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: cleaned }),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to rename file in Google Drive (HTTP ${res.status}).`);
  }
  const json = (await res.json()) as {
    id?: string;
    name?: string;
    modifiedTime?: string;
    webViewLink?: string;
  };
  return {
    id: json.id || fileId,
    name: json.name || cleaned,
    modifiedTime: json.modifiedTime || new Date().toISOString(),
    webViewLink: json.webViewLink,
  };
}

export async function trashDriveFile(fileId: string): Promise<void> {
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true }),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to move file to Google Drive Trash (HTTP ${res.status}).`);
  }
}

export async function restoreDriveFile(fileId: string): Promise<void> {
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: false }),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to restore file from Google Drive Trash (HTTP ${res.status}).`);
  }
}

export async function permanentlyDeleteDriveFile(fileId: string): Promise<void> {
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
    }
  );
  if (!res.ok && res.status !== 404) {
    throw new Error(`Failed to delete file from Google Drive (HTTP ${res.status}).`);
  }
}

export async function listVaultDriveFiles(folderId: string): Promise<DriveFileResult[]> {
  const q = encodeURIComponent(
    `'${folderId.replace(/'/g, "\\'")}' in parents and mimeType!='${FOLDER_MIME_TYPE}' and trashed=false`
  );
  const res = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType,size,modifiedTime,webViewLink,trashed)&orderBy=modifiedTime%20desc&pageSize=100`
  );
  if (!res.ok) {
    throw new Error(`Failed to list Google Drive vault files (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
      trashed?: boolean;
    }>;
  };
  return (data.files ?? []).map((f) => {
    const fileType = detectDriveFileType(f.mimeType, f.name);
    return {
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      size: f.size ? Number.parseInt(f.size, 10) || 0 : 0,
      modifiedTime: f.modifiedTime || new Date().toISOString(),
      webViewLink: f.webViewLink || getDriveOpenUrl(f.id, fileType),
      fileType,
      folderId,
      trashed: Boolean(f.trashed),
    };
  });
}

// --- Iframe Embed & External URL Builders ---

export function getDriveEmbedUrl(fileId: string, fileType: DriveFileType): string {
  const id = encodeURIComponent(fileId);
  if (fileType === 'excel') {
    return `https://docs.google.com/spreadsheets/d/${id}/edit?rm=minimal`;
  }
  if (fileType === 'word') {
    return `https://docs.google.com/document/d/${id}/edit?rm=minimal`;
  }
  return `https://drive.google.com/file/d/${id}/preview`;
}

export function getDriveOpenUrl(
  fileId: string,
  fileType: DriveFileType,
  webViewLink?: string
): string {
  if (webViewLink && /^https:\/\//i.test(webViewLink)) {
    return webViewLink;
  }
  const id = encodeURIComponent(fileId);
  if (fileType === 'excel') {
    return `https://docs.google.com/spreadsheets/d/${id}/edit`;
  }
  if (fileType === 'word') {
    return `https://docs.google.com/document/d/${id}/edit`;
  }
  return `https://drive.google.com/file/d/${id}/view`;
}

// --- Authenticated Downloads (Sheets -> .xlsx, Docs -> .docx, PDF -> binary) ---

function ensureExportExtension(fileName: string, ext: string): string {
  const trimmed = fileName.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, '_') || 'document';
  if (trimmed.toLowerCase().endsWith(ext)) return trimmed;
  return `${trimmed.replace(/\.(xlsx|xls|csv|docx|doc|pdf)$/i, '')}${ext}`;
}

export async function downloadDriveFile(
  fileId: string,
  fileName: string,
  mimeType: string
): Promise<void> {
  const id = encodeURIComponent(fileId);
  let url = `https://www.googleapis.com/drive/v3/files/${id}?alt=media`;
  let targetFileName = fileName;

  if (mimeType === SHEET_MIME_TYPE) {
    url = `https://www.googleapis.com/drive/v3/files/${id}/export?mimeType=${encodeURIComponent(XLSX_EXPORT_MIME_TYPE)}`;
    targetFileName = ensureExportExtension(fileName, '.xlsx');
  } else if (mimeType === DOC_MIME_TYPE) {
    url = `https://www.googleapis.com/drive/v3/files/${id}/export?mimeType=${encodeURIComponent(DOCX_EXPORT_MIME_TYPE)}`;
    targetFileName = ensureExportExtension(fileName, '.docx');
  } else if (mimeType === PDF_MIME_TYPE || fileName.toLowerCase().endsWith('.pdf')) {
    targetFileName = ensureExportExtension(fileName, '.pdf');
  }

  const res = await driveFetch(url, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Google Drive download failed (HTTP ${res.status}).`);
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = targetFileName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
