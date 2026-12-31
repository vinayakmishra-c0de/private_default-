import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { AcademicSession, Department, UserRole } from '../types/vault';
import { VAULT_FOLDER_NAME, type DriveFileType } from './googleDrive';

const FILES_COLLECTION = 'files';
const SETTINGS_COLLECTION = 'settings';
const DRIVE_CONFIG_DOC_ID = 'driveConfig';

export interface SyncedDriveFileMetadata {
  driveFileId: string;
  name: string;
  fileType: DriveFileType;
  mimeType: string;
  size: number;
  folderId: string;
  webViewLink?: string;
  session?: AcademicSession;
  department?: Department;
  remarks?: string;
  uploadedBy?: string;
  uploadedByRole?: UserRole;
  version?: number;
  trashed: boolean;
  ownerId: string;
  uploadedAt?: Timestamp;
  updatedAt?: Timestamp;
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function isValidIdString(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

/**
 * Loads cached `vaultFolderId` from Firestore `settings/driveConfig` when Firebase Auth is active.
 */
export async function getCachedVaultFolderIdFromFirestore(): Promise<string | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const path = `${SETTINGS_COLLECTION}/${DRIVE_CONFIG_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, SETTINGS_COLLECTION, DRIVE_CONFIG_DOC_ID));
    if (!snap.exists()) return null;
    const data = snap.data() as { vaultFolderId?: string; ownerId?: string };
    if (typeof data.vaultFolderId === 'string' && isValidIdString(data.vaultFolderId)) {
      return data.vaultFolderId;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Saves cached `vaultFolderId` to Firestore `settings/driveConfig` when Firebase Auth is active.
 */
export async function saveCachedVaultFolderIdToFirestore(vaultFolderId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isValidIdString(vaultFolderId)) return;
  const path = `${SETTINGS_COLLECTION}/${DRIVE_CONFIG_DOC_ID}`;
  try {
    await setDoc(
      doc(db, SETTINGS_COLLECTION, DRIVE_CONFIG_DOC_ID),
      {
        vaultFolderId,
        folderName: clampString(VAULT_FOLDER_NAME, 120),
        ownerId: uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Creates or updates metadata record for a Drive file in Firestore `files/{driveFileId}`.
 * Stores strictly metadata (no binaries or base64 content).
 */
export async function upsertDriveFileMetadata(params: {
  driveFileId: string;
  name: string;
  fileType: DriveFileType;
  mimeType: string;
  size: number;
  folderId: string;
  webViewLink?: string;
  session?: AcademicSession;
  department?: Department;
  remarks?: string;
  uploadedBy?: string;
  uploadedByRole?: UserRole;
  version?: number;
  trashed?: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isValidIdString(params.driveFileId) || !isValidIdString(params.folderId)) return;

  const ref = doc(db, FILES_COLLECTION, params.driveFileId);
  const path = `${FILES_COLLECTION}/${params.driveFileId}`;

  try {
    const existing = await getDoc(ref);
    const safeName = clampString(params.name, 255) || 'Document';
    const safeMime = clampString(params.mimeType, 128) || 'application/octet-stream';
    const safeSize = Number.isFinite(params.size) && params.size >= 0 ? Math.min(params.size, 1073741824) : 0;

    if (existing.exists()) {
      const updatePayload: Record<string, unknown> = {
        name: safeName,
        mimeType: safeMime,
        size: safeSize,
        trashed: Boolean(params.trashed ?? false),
        updatedAt: serverTimestamp(),
      };
      if (params.webViewLink) updatePayload.webViewLink = clampString(params.webViewLink, 512);
      if (params.session) updatePayload.session = params.session;
      if (params.department) updatePayload.department = clampString(params.department, 64);
      if (params.remarks !== undefined) updatePayload.remarks = clampString(params.remarks, 500);
      if (typeof params.version === 'number') updatePayload.version = Math.max(1, params.version);
      await updateDoc(ref, updatePayload);
      return;
    }

    const createPayload: Record<string, unknown> = {
      driveFileId: params.driveFileId,
      name: safeName,
      fileType: params.fileType,
      mimeType: safeMime,
      size: safeSize,
      folderId: params.folderId,
      trashed: Boolean(params.trashed ?? false),
      ownerId: uid,
      uploadedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.webViewLink) createPayload.webViewLink = clampString(params.webViewLink, 512);
    if (params.session) createPayload.session = params.session;
    if (params.department) createPayload.department = clampString(params.department, 64);
    if (params.remarks !== undefined) createPayload.remarks = clampString(params.remarks, 500);
    if (params.uploadedBy) createPayload.uploadedBy = clampString(params.uploadedBy, 120);
    if (params.uploadedByRole) createPayload.uploadedByRole = params.uploadedByRole;
    if (typeof params.version === 'number') createPayload.version = Math.max(1, params.version);

    await setDoc(ref, createPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateDriveFileNameMetadata(
  driveFileId: string,
  newName: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isValidIdString(driveFileId)) return;
  const path = `${FILES_COLLECTION}/${driveFileId}`;
  try {
    await updateDoc(doc(db, FILES_COLLECTION, driveFileId), {
      name: clampString(newName, 255) || 'Document',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setDriveFileTrashedMetadata(
  driveFileId: string,
  trashed: boolean
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isValidIdString(driveFileId)) return;
  const path = `${FILES_COLLECTION}/${driveFileId}`;
  try {
    await updateDoc(doc(db, FILES_COLLECTION, driveFileId), {
      trashed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function touchDriveFileUpdatedAt(driveFileId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isValidIdString(driveFileId)) return;
  const path = `${FILES_COLLECTION}/${driveFileId}`;
  try {
    await updateDoc(doc(db, FILES_COLLECTION, driveFileId), {
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-fatal if doc hasn't been synced to Firestore yet
    console.warn('Could not update Firestore updatedAt timestamp:', error);
  }
}

export async function deleteDriveFileMetadata(driveFileId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !isValidIdString(driveFileId)) return;
  const path = `${FILES_COLLECTION}/${driveFileId}`;
  try {
    await deleteDoc(doc(db, FILES_COLLECTION, driveFileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSyncedDriveFiles(): Promise<SyncedDriveFileMetadata[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = FILES_COLLECTION;
  try {
    const q = query(
      collection(db, FILES_COLLECTION),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SyncedDriveFileMetadata);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
