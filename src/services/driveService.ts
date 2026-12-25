import type {
  DriveReplaceResponse,
  DriveUploadMetadata,
  DriveUploadResponse,
  StorageProvider,
  UserRole,
  VaultDocument,
} from '../types/vault';
import { sanitizeDownloadFileName } from '../utils/format';
import { buildSampleDocumentBlob } from './sampleFileGenerator';

const STORAGE_KEY_BACKEND_OVERRIDE = 'school_vault_drive_backend_url_v1';
const DB_NAME = 'school_private_vault_blobs';
const STORE_NAME = 'files';

// In-memory cache fallback if IndexedDB is blocked in a restricted browser context
const memoryBlobCache = new Map<string, Blob>();

/**
 * Validates that a backend URL is strictly HTTP or HTTPS (no javascript:/data:).
 */
export function isValidBackendUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getEnvBackendUrl(): string {
  const envVal = (import.meta.env.VITE_DRIVE_BACKEND_URL as string | undefined)?.trim() ?? '';
  return isValidBackendUrl(envVal) ? envVal.replace(/\/+$/, '') : '';
}

export function getStoredBackendOverride(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_BACKEND_OVERRIDE)?.trim() ?? '';
    return isValidBackendUrl(saved) ? saved.replace(/\/+$/, '') : '';
  } catch {
    return '';
  }
}

export function saveBackendOverride(rawUrl: string): void {
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  try {
    if (!cleaned) {
      localStorage.removeItem(STORAGE_KEY_BACKEND_OVERRIDE);
    } else if (isValidBackendUrl(cleaned)) {
      localStorage.setItem(STORAGE_KEY_BACKEND_OVERRIDE, cleaned);
    } else {
      throw new Error('Backend URL must start with http:// or https://');
    }
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error('Unable to save backend URL in browser storage.');
  }
}

export function getActiveBackendUrl(): string {
  return getStoredBackendOverride() || getEnvBackendUrl();
}

export function getStorageMode(): StorageProvider {
  return getActiveBackendUrl() ? 'google-drive' : 'local-preview';
}

export function getStorageModeLabel(): string {
  return getStorageMode() === 'google-drive'
    ? 'Private Google Drive'
    : 'Local Preview Mode';
}

/**
 * IndexedDB helpers so real uploaded Excel/Word/PDF files persist across reloads
 * without overflowing localStorage's 5 MB quota.
 */
function openBlobDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function putLocalBlob(fileId: string, blob: Blob): Promise<void> {
  memoryBlobCache.set(fileId, blob);
  const db = await openBlobDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function getLocalBlob(fileId: string): Promise<Blob | null> {
  const mem = memoryBlobCache.get(fileId);
  if (mem) return mem;
  const db = await openBlobDb();
  if (!db) return null;
  return new Promise<Blob | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(fileId);
      req.onsuccess = () => {
        const result = req.result;
        if (result instanceof Blob) {
          memoryBlobCache.set(fileId, result);
          resolve(result);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function removeLocalBlob(fileId: string): Promise<void> {
  memoryBlobCache.delete(fileId);
  const db = await openBlobDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Tests connectivity against `${backendUrl}/health`.
 */
export async function testDriveConnection(backendUrl: string): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isValidBackendUrl(backendUrl)) {
    return { ok: false, message: 'Enter a valid http:// or https:// backend URL.' };
  }
  const base = backendUrl.trim().replace(/\/+$/, '');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${base}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, message: `Server responded with HTTP ${res.status}.` };
    }
    return { ok: true, message: 'Connected to Private Google Drive proxy backend.' };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, message: 'Connection timed out after 6 seconds.' };
    }
    return {
      ok: false,
      message: 'Could not reach backend. Verify URL and CORS settings.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Uploads a private file.
 * - Live Mode: POST ${BACKEND_URL}/upload (FormData) -> { fileId, name, size, uploadedAt }
 * - Preview Fallback: Persists real File Blob in IndexedDB + metadata in localStorage.
 */
export async function uploadFile(
  file: File,
  metadata: DriveUploadMetadata
): Promise<DriveUploadResponse> {
  const backendUrl = getActiveBackendUrl();

  if (backendUrl) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('displayName', metadata.displayName);
    formData.append('session', metadata.session);
    formData.append('department', metadata.department);
    formData.append('remarks', metadata.remarks);
    formData.append('uploadedBy', metadata.uploadedBy);
    formData.append('role', metadata.uploadedByRole);
    formData.append('visibility', 'private');

    const response = await fetch(`${backendUrl}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Upload failed (HTTP ${response.status}).`);
    }

    const payload = (await response.json()) as Partial<{
      fileId: string;
      name: string;
      size: number;
      uploadedAt: string;
      webViewLink: string;
    }>;

    if (!payload.fileId) {
      throw new Error('Backend response did not include a fileId.');
    }

    return {
      fileId: payload.fileId,
      name: payload.name || metadata.displayName,
      size: typeof payload.size === 'number' ? payload.size : file.size,
      uploadedAt: payload.uploadedAt || new Date().toISOString(),
      webViewLink:
        payload.webViewLink && isValidBackendUrl(payload.webViewLink)
          ? payload.webViewLink
          : undefined,
      provider: 'google-drive',
    };
  }

  // Local Preview Mode fallback: real binary stored locally so user can re-download anytime
  const localFileId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  await putLocalBlob(localFileId, file);

  // Small settle delay for clean upload feedback
  await new Promise((r) => setTimeout(r, 250));

  return {
    fileId: localFileId,
    name: metadata.displayName,
    size: file.size,
    uploadedAt: new Date().toISOString(),
    provider: 'local-preview',
  };
}

/**
 * Returns the Google Sheets / Google Docs edit URL for Excel and Word files.
 * Returns null for PDF files.
 */
export function getOnlineEditUrl(doc: VaultDocument): string | null {
  if (doc.fileCategory === 'pdf') return null;
  if (doc.webViewLink && isValidBackendUrl(doc.webViewLink)) {
    return doc.webViewLink;
  }
  const encodedId = encodeURIComponent(doc.fileId);
  if (doc.fileCategory === 'excel') {
    return `https://docs.google.com/spreadsheets/d/${encodedId}/edit`;
  }
  return `https://docs.google.com/document/d/${encodedId}/edit`;
}

/**
 * Replaces an existing document's file content in-place (zero-duplicate overwrite).
 * - Live Mode: PUT ${BACKEND_URL}/update/${fileId} (FormData)
 * - Local Preview Mode: overwrites the stored Blob under the exact same fileId.
 */
export async function replaceFileVersion(
  fileId: string,
  newFile: File,
  versionNote: string,
  meta?: { updatedBy: string; updatedByRole: UserRole }
): Promise<DriveReplaceResponse> {
  const backendUrl = getActiveBackendUrl();

  if (backendUrl) {
    const formData = new FormData();
    formData.append('file', newFile);
    formData.append('versionNote', versionNote);
    if (meta) {
      formData.append('updatedBy', meta.updatedBy);
      formData.append('role', meta.updatedByRole);
    }

    const response = await fetch(
      `${backendUrl}/update/${encodeURIComponent(fileId)}`,
      {
        method: 'PUT',
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error(`Version update failed (HTTP ${response.status}).`);
    }

    const payload = (await response.json()) as Partial<{
      fileId: string;
      name: string;
      size: number;
      updatedAt: string;
      webViewLink: string;
    }>;

    return {
      fileId: payload.fileId || fileId,
      name: payload.name || newFile.name,
      size: typeof payload.size === 'number' ? payload.size : newFile.size,
      updatedAt: payload.updatedAt || new Date().toISOString(),
      webViewLink:
        payload.webViewLink && isValidBackendUrl(payload.webViewLink)
          ? payload.webViewLink
          : undefined,
      provider: 'google-drive',
    };
  }

  // Local Preview Mode: overwrite Blob under the same fileId without creating a duplicate
  await putLocalBlob(fileId, newFile);
  await new Promise((r) => setTimeout(r, 250));

  return {
    fileId,
    name: newFile.name,
    size: newFile.size,
    updatedAt: new Date().toISOString(),
    provider: 'local-preview',
  };
}

/**
 * Downloads a private file securely via the Drive proxy backend or local preview Blob store.
 * Never generates or exposes a public share URL.
 */
export async function downloadPrivateFile(
  fileId: string,
  fileName: string,
  fallbackDoc?: VaultDocument
): Promise<void> {
  const safeName = sanitizeDownloadFileName(fileName);
  const backendUrl = getActiveBackendUrl();

  if (fallbackDoc?.storageProvider === 'google-drive' && backendUrl) {
    const res = await fetch(`${backendUrl}/download/${encodeURIComponent(fileId)}`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new Error(`Private download failed (HTTP ${res.status}).`);
    }
    const blob = await res.blob();
    triggerBrowserDownload(blob, safeName);
    return;
  }

  const localBlob = await getLocalBlob(fileId);
  if (localBlob) {
    triggerBrowserDownload(localBlob, safeName);
    return;
  }

  if (fallbackDoc) {
    const generated = buildSampleDocumentBlob(fallbackDoc);
    triggerBrowserDownload(generated, safeName);
    return;
  }

  throw new Error('File content is unavailable in local preview storage.');
}

function triggerBrowserDownload(blob: Blob, safeFileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = safeFileName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
