import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import {
  ROLE_PROFILES,
  type AcademicSession,
  type AuditAction,
  type AuditLogEntry,
  type Department,
  type NavTab,
  type StorageProvider,
  type UserRole,
  type VaultDocument,
} from './types/vault';
import { generateId } from './utils/format';
import {
  downloadPrivateFile,
  getOnlineEditUrl,
  getStorageMode,
  getStorageModeLabel,
  removeLocalBlob,
  replaceFileVersion,
  uploadFile,
} from './services/driveService';
import {
  loadActiveRole,
  loadAuditLogs,
  loadDocuments,
  loadTheme,
  resetVaultToSeed,
  saveActiveRole,
  saveAuditLogs,
  saveDocuments,
  saveTheme,
  type ThemeMode,
} from './services/vaultStorage';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { VaultView } from './components/VaultView';
import { AuditLogView } from './components/AuditLogView';
import { RecycleBinView } from './components/RecycleBinView';
import { DriveSettingsView } from './components/DriveSettingsView';
import { UploadModal, type UploadSubmitPayload } from './components/UploadModal';
import { DocumentDetailsDrawer } from './components/DocumentDetailsDrawer';
import { EditOnlineModal } from './components/EditOnlineModal';
import { UpdateVersionModal } from './components/UpdateVersionModal';
import { VersionHistoryModal } from './components/VersionHistoryModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { VaultSecurityGate } from './components/VaultSecurityGate';
import { DocumentEditorModal } from './components/DocumentEditorModal';
import { RenameModal } from './components/RenameModal';
import {
  connectGoogleDrive,
  disconnectDrive,
  downloadDriveFile,
  DriveAuthExpiredError,
  getDriveAuthState,
  getOrCreateVaultFolder,
  initDriveAuth,
  listVaultDriveFiles,
  permanentlyDeleteDriveFile,
  renameDriveFile,
  restoreDriveFile,
  trashDriveFile,
  uploadFileToDrive,
  type DriveAuthState,
} from './services/googleDrive';
import {
  deleteDriveFileMetadata,
  getCachedVaultFolderIdFromFirestore,
  saveCachedVaultFolderIdToFirestore,
  setDriveFileTrashedMetadata,
  touchDriveFileUpdatedAt,
  updateDriveFileNameMetadata,
  upsertDriveFileMetadata,
} from './services/driveMetadataSync';
import {
  signInWithGoogleForCloudSync,
  signOutCloudSync,
  subscribeFirebaseUser,
} from './firebase';

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

type ConfirmActionState =
  | { kind: 'permanent-delete'; doc: VaultDocument }
  | { kind: 'empty-bin' }
  | { kind: 'reset-demo' }
  | null;

export default function App() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [documents, setDocuments] = useState<VaultDocument[]>(() => loadDocuments());
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => loadAuditLogs());
  const [activeRole, setActiveRole] = useState<UserRole>(() => loadActiveRole());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [activeTab, setActiveTab] = useState<NavTab>('vault');
  const [searchQuery, setSearchQuery] = useState('');
  const [sessionFilter, setSessionFilter] = useState<'all' | AcademicSession>('all');
  const [departmentFilter, setDepartmentFilter] = useState<'all' | Department>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [storageMode, setStorageMode] = useState<StorageProvider>(() => getStorageMode());
  const [storageModeLabel, setStorageModeLabel] = useState<string>(() =>
    getStorageModeLabel()
  );

  const [uploadOpen, setUploadOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [editOnlineDocId, setEditOnlineDocId] = useState<string | null>(null);
  const [updateVersionDocId, setUpdateVersionDocId] = useState<string | null>(null);
  const [isUpdatingVersion, setIsUpdatingVersion] = useState(false);
  const [historyDocId, setHistoryDocId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmActionState>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Client-side Google Drive GIS OAuth state (strictly decoupled from local lock screen)
  const [driveAuth, setDriveAuth] = useState<DriveAuthState>(() => getDriveAuthState());
  const [driveBusy, setDriveBusy] = useState(false);
  const [isSyncingDrive, setIsSyncingDrive] = useState(false);
  const [editorDocId, setEditorDocId] = useState<string | null>(null);
  const [renameDocId, setRenameDocId] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);

  // Optional Firebase Auth state for Firestore metadata sync
  const [firebaseUserEmail, setFirebaseUserEmail] = useState<string | null>(null);
  const [firebaseAuthBusy, setFirebaseAuthBusy] = useState(false);

  useEffect(() => {
    const unsubscribeDrive = initDriveAuth((state) => {
      setDriveAuth(state);
    });
    const unsubscribeFirebase = subscribeFirebaseUser((user) => {
      setFirebaseUserEmail(user?.email ?? null);
    });
    return () => {
      unsubscribeDrive();
      unsubscribeFirebase();
    };
  }, []);

  useEffect(() => {
    saveDocuments(documents);
  }, [documents]);

  useEffect(() => {
    saveAuditLogs(auditLogs);
  }, [auditLogs]);

  useEffect(() => {
    saveActiveRole(activeRole);
  }, [activeRole]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3800);
  }, []);

  const appendAudit = useCallback(
    (
      action: AuditAction,
      doc: Pick<VaultDocument, 'fileId' | 'displayName' | 'session' | 'department'>,
      details: string,
      roleOverride?: UserRole
    ) => {
      const role = roleOverride ?? activeRole;
      const profile = ROLE_PROFILES[role];
      const entry: AuditLogEntry = {
        id: generateId('aud'),
        timestamp: new Date().toISOString(),
        action,
        fileId: doc.fileId,
        fileName: doc.displayName,
        session: doc.session,
        department: doc.department,
        userName: profile.personName,
        userRole: role,
        details,
      };
      setAuditLogs((prev) => [entry, ...prev]);
    },
    [activeRole]
  );

  const activeDocuments = useMemo(
    () => documents.filter((d) => !d.isDeleted),
    [documents]
  );

  const deletedDocuments = useMemo(
    () =>
      documents
        .filter((d) => d.isDeleted)
        .sort(
          (a, b) =>
            new Date(b.deletedAt ?? b.uploadedAt).getTime() -
            new Date(a.deletedAt ?? a.uploadedAt).getTime()
        ),
    [documents]
  );

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === selectedDocId && !d.isDeleted) ?? null,
    [documents, selectedDocId]
  );

  const editOnlineDoc = useMemo(
    () => documents.find((d) => d.id === editOnlineDocId && !d.isDeleted) ?? null,
    [documents, editOnlineDocId]
  );

  const updateVersionDoc = useMemo(
    () => documents.find((d) => d.id === updateVersionDocId && !d.isDeleted) ?? null,
    [documents, updateVersionDocId]
  );

  const historyDoc = useMemo(
    () => documents.find((d) => d.id === historyDocId && !d.isDeleted) ?? null,
    [documents, historyDocId]
  );

  const editorDoc = useMemo(
    () => documents.find((d) => d.id === editorDocId && !d.isDeleted) ?? null,
    [documents, editorDocId]
  );

  const renameDoc = useMemo(
    () => documents.find((d) => d.id === renameDocId && !d.isDeleted) ?? null,
    [documents, renameDocId]
  );

  const handleDriveAuthExpired = useCallback(
    (message: string) => {
      setDriveAuth(getDriveAuthState());
      showToast('error', message);
    },
    [showToast]
  );

  const handleConnectDrive = useCallback(async () => {
    setDriveBusy(true);
    try {
      await connectGoogleDrive();
      setDriveAuth(getDriveAuthState());
      showToast('success', 'Connected to Google Drive (My Document Vault).');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to connect Google Drive.'
      );
    } finally {
      setDriveBusy(false);
    }
  }, [showToast]);

  const handleDisconnectDrive = useCallback(() => {
    disconnectDrive();
    setDriveAuth(getDriveAuthState());
    setEditorDocId(null);
    showToast('success', 'Disconnected Google Drive session.');
  }, [showToast]);

  const handleSyncDriveVault = useCallback(async () => {
    if (!driveAuth.connected) {
      showToast('error', 'Connect Google Drive first to sync your vault.');
      return;
    }
    setIsSyncingDrive(true);
    try {
      const folderId = await getOrCreateVaultFolder({
        loadCachedFolderId: getCachedVaultFolderIdFromFirestore,
        saveCachedFolderId: saveCachedVaultFolderIdToFirestore,
      });
      const remoteFiles = await listVaultDriveFiles(folderId);
      const profile = ROLE_PROFILES[activeRole];

      setDocuments((prev) => {
        const byDriveId = new Map<string, VaultDocument>();
        prev.forEach((item) => {
          if (item.driveFileId) byDriveId.set(item.driveFileId, item);
        });

        const next = prev.map((existingItem) => {
          if (!existingItem.driveFileId) return existingItem;
          const match = remoteFiles.find((rf) => rf.id === existingItem.driveFileId);
          if (!match) return existingItem;
          return {
            ...existingItem,
            displayName: match.name,
            sizeBytes: match.size || existingItem.sizeBytes,
            mimeType: match.mimeType,
            webViewLink: match.webViewLink,
            lastUpdatedAt: match.modifiedTime,
            isDeleted: Boolean(match.trashed),
          };
        });

        const added: VaultDocument[] = [];
        for (const rf of remoteFiles) {
          if (byDriveId.has(rf.id)) continue;
          const ext =
            rf.fileType === 'excel'
              ? '.xlsx'
              : rf.fileType === 'word'
                ? '.docx'
                : '.pdf';
          added.push({
            id: generateId('doc'),
            fileId: rf.id,
            driveFileId: rf.id,
            mimeType: rf.mimeType,
            folderId,
            isGoogleDriveGis: true,
            displayName: rf.name,
            originalFileName: rf.name,
            extension: ext,
            fileCategory: rf.fileType,
            session: '2026-27',
            department: 'Accounts & Fees',
            sizeBytes: rf.size,
            uploadedAt: rf.modifiedTime,
            uploadedBy: profile.personName,
            uploadedByRole: activeRole,
            remarks: 'Synced from Google Drive',
            accessLevel: 'Private (Restricted Access)',
            storageProvider: 'google-drive',
            webViewLink: rf.webViewLink,
            version: 1,
            versionHistory: [
              {
                version: 1,
                updatedAt: rf.modifiedTime,
                updatedBy: profile.personName,
                updatedByRole: activeRole,
                note: 'Synced from Google Drive',
                sizeBytes: rf.size,
              },
            ],
            isDeleted: Boolean(rf.trashed),
          });
        }

        return [...added, ...next];
      });

      // Mirror metadata to Firestore (no binaries) when signed in to cloud sync
      await Promise.all(
        remoteFiles.map((rf) =>
          upsertDriveFileMetadata({
            driveFileId: rf.id,
            name: rf.name,
            fileType: rf.fileType,
            mimeType: rf.mimeType,
            size: rf.size,
            folderId,
            webViewLink: rf.webViewLink,
            trashed: Boolean(rf.trashed),
          }).catch(() => {})
        )
      );

      showToast(
        'success',
        `Synced ${remoteFiles.length} file${remoteFiles.length === 1 ? '' : 's'} from Google Drive.`
      );
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired(err.message);
      } else {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Unable to sync with Google Drive.'
        );
      }
    } finally {
      setIsSyncingDrive(false);
    }
  }, [activeRole, driveAuth.connected, handleDriveAuthExpired, showToast]);

  const handleSignInCloudSync = useCallback(async () => {
    setFirebaseAuthBusy(true);
    try {
      const user = await signInWithGoogleForCloudSync();
      setFirebaseUserEmail(user.email ?? 'Signed in');
      showToast('success', 'Cloud Firestore metadata sync enabled.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Cloud sync sign-in was cancelled.'
      );
    } finally {
      setFirebaseAuthBusy(false);
    }
  }, [showToast]);

  const handleSignOutCloudSync = useCallback(async () => {
    setFirebaseAuthBusy(true);
    try {
      await signOutCloudSync();
      setFirebaseUserEmail(null);
      showToast('success', 'Signed out of Cloud Firestore sync.');
    } finally {
      setFirebaseAuthBusy(false);
    }
  }, [showToast]);

  const handleTopBarDriveAction = useCallback(() => {
    if (driveAuth.connected || !driveAuth.configured) {
      setActiveTab('settings');
      return;
    }
    void handleConnectDrive();
  }, [driveAuth.configured, driveAuth.connected, handleConnectDrive]);

  const handleRoleChange = (role: UserRole) => {
    setActiveRole(role);
    showToast(
      'success',
      `Switched to ${ROLE_PROFILES[role].label}`
    );
  };

  const handleRefreshStorageMode = () => {
    setStorageMode(getStorageMode());
    setStorageModeLabel(getStorageModeLabel());
  };

  const handleUploadSubmit = async (payload: UploadSubmitPayload) => {
    setIsUploading(true);
    const profile = ROLE_PROFILES[activeRole];
    try {
      if (driveAuth.connected) {
        const driveRes = await uploadFileToDrive(payload.file, {
          displayName: payload.displayName,
          loadCachedFolderId: getCachedVaultFolderIdFromFirestore,
          saveCachedFolderId: saveCachedVaultFolderIdToFirestore,
        });

        // Drive succeeded first; now mirror metadata to Firestore (if signed in)
        await upsertDriveFileMetadata({
          driveFileId: driveRes.id,
          name: driveRes.name,
          fileType: driveRes.fileType,
          mimeType: driveRes.mimeType,
          size: driveRes.size,
          folderId: driveRes.folderId || '',
          webViewLink: driveRes.webViewLink,
          session: payload.session,
          department: payload.department,
          remarks: payload.remarks,
          uploadedBy: profile.personName,
          uploadedByRole: activeRole,
          version: 1,
          trashed: false,
        }).catch(() => {});

        const newDoc: VaultDocument = {
          id: generateId('doc'),
          fileId: driveRes.id,
          driveFileId: driveRes.id,
          mimeType: driveRes.mimeType,
          folderId: driveRes.folderId,
          isGoogleDriveGis: true,
          displayName: driveRes.name,
          originalFileName: payload.file.name,
          extension: payload.extension,
          fileCategory: driveRes.fileType,
          session: payload.session,
          department: payload.department,
          sizeBytes: driveRes.size,
          uploadedAt: driveRes.modifiedTime,
          uploadedBy: profile.personName,
          uploadedByRole: activeRole,
          remarks: payload.remarks,
          accessLevel: 'Private (Restricted Access)',
          storageProvider: 'google-drive',
          webViewLink: driveRes.webViewLink,
          version: 1,
          versionHistory: [
            {
              version: 1,
              updatedAt: driveRes.modifiedTime,
              updatedBy: profile.personName,
              updatedByRole: activeRole,
              note: payload.remarks || 'Initial Google Drive upload',
              sizeBytes: driveRes.size,
            },
          ],
          isDeleted: false,
        };

        setDocuments((prev) => [newDoc, ...prev]);
        appendAudit(
          'Uploaded',
          newDoc,
          payload.remarks
            ? `Google Drive (My Document Vault) · ${payload.remarks}`
            : 'Uploaded to Google Drive (My Document Vault)'
        );
        setUploadOpen(false);
        setActiveTab('vault');
        showToast('success', `Uploaded “${newDoc.displayName}” to Google Drive.`);
        return;
      }

      const res = await uploadFile(payload.file, {
        displayName: payload.displayName,
        session: payload.session,
        department: payload.department,
        remarks: payload.remarks,
        uploadedBy: profile.personName,
        uploadedByRole: activeRole,
      });

      const newDoc: VaultDocument = {
        id: generateId('doc'),
        fileId: res.fileId,
        displayName: res.name,
        originalFileName: payload.file.name,
        extension: payload.extension,
        fileCategory: payload.fileCategory,
        session: payload.session,
        department: payload.department,
        sizeBytes: res.size,
        uploadedAt: res.uploadedAt,
        uploadedBy: profile.personName,
        uploadedByRole: activeRole,
        remarks: payload.remarks,
        accessLevel: 'Private (Restricted Access)',
        storageProvider: res.provider,
        webViewLink: res.webViewLink,
        version: 1,
        versionHistory: [
          {
            version: 1,
            updatedAt: res.uploadedAt,
            updatedBy: profile.personName,
            updatedByRole: activeRole,
            note: payload.remarks || 'Initial upload',
            sizeBytes: res.size,
          },
        ],
        isDeleted: false,
      };

      setDocuments((prev) => [newDoc, ...prev]);
      appendAudit(
        'Uploaded',
        newDoc,
        payload.remarks ? `Remarks: ${payload.remarks}` : 'Private upload completed'
      );
      setUploadOpen(false);
      setActiveTab('vault');
      showToast('success', `Uploaded “${newDoc.displayName}” privately.`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired(err.message);
      }
      throw err;
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (doc: VaultDocument) => {
    try {
      if (doc.isGoogleDriveGis && doc.driveFileId) {
        await downloadDriveFile(
          doc.driveFileId,
          doc.displayName,
          doc.mimeType || 'application/octet-stream'
        );
      } else {
        await downloadPrivateFile(doc.fileId, doc.displayName, doc);
      }
      appendAudit('Downloaded', doc, 'Private download via vault');
      showToast('success', `Downloaded “${doc.displayName}”.`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired(err.message);
        return;
      }
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to download file.'
      );
    }
  };

  const handleEditOnline = (doc: VaultDocument) => {
    if (doc.isGoogleDriveGis && doc.driveFileId) {
      const editorName =
        doc.fileCategory === 'excel'
          ? 'Google Sheets'
          : doc.fileCategory === 'word'
            ? 'Google Docs'
            : 'PDF Preview';
      appendAudit('Opened for Online Edit', doc, `Opened in-app ${editorName} viewer`);
      setEditorDocId(doc.id);
      return;
    }

    if (doc.fileCategory === 'pdf') return;
    const editorName = doc.fileCategory === 'excel' ? 'Google Sheets' : 'Google Docs';
    appendAudit(
      'Opened for Online Edit',
      doc,
      storageMode === 'google-drive'
        ? `Opened in ${editorName} (new tab)`
        : `Previewed ${editorName} edit modal (Local Preview Mode)`
    );

    if (storageMode === 'google-drive') {
      const targetUrl = getOnlineEditUrl(doc);
      if (targetUrl) {
        const anchor = document.createElement('a');
        anchor.href = targetUrl;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        showToast('success', `Opening “${doc.displayName}” in ${editorName}.`);
        return;
      }
    }

    setEditOnlineDocId(doc.id);
  };

  const handleCloseEditorModal = useCallback(() => {
    const active = editorDoc;
    setEditorDocId(null);
    if (active?.isGoogleDriveGis && active.driveFileId && active.fileCategory !== 'pdf') {
      void touchDriveFileUpdatedAt(active.driveFileId);
    }
  }, [editorDoc]);

  const handleRenameSubmit = async (doc: VaultDocument, newName: string) => {
    setIsRenaming(true);
    try {
      if (doc.isGoogleDriveGis && doc.driveFileId) {
        const updated = await renameDriveFile(doc.driveFileId, newName);
        await updateDriveFileNameMetadata(doc.driveFileId, updated.name).catch(() => {});
        setDocuments((prev) =>
          prev.map((item) =>
            item.id === doc.id
              ? {
                  ...item,
                  displayName: updated.name,
                  lastUpdatedAt: updated.modifiedTime,
                  webViewLink: updated.webViewLink ?? item.webViewLink,
                }
              : item
          )
        );
        appendAudit('Renamed', { ...doc, displayName: updated.name }, `Renamed from “${doc.displayName}”`);
        showToast('success', `Renamed to “${updated.name}” in Google Drive.`);
      } else {
        setDocuments((prev) =>
          prev.map((item) =>
            item.id === doc.id
              ? { ...item, displayName: newName, lastUpdatedAt: new Date().toISOString() }
              : item
          )
        );
        appendAudit('Renamed', { ...doc, displayName: newName }, `Renamed from “${doc.displayName}”`);
        showToast('success', `Renamed to “${newName}”.`);
      }
      setRenameDocId(null);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired(err.message);
      }
      throw err;
    } finally {
      setIsRenaming(false);
    }
  };

  const handleReplaceVersionSubmit = async (
    doc: VaultDocument,
    newFile: File,
    versionNote: string
  ) => {
    setIsUpdatingVersion(true);
    const profile = ROLE_PROFILES[activeRole];
    try {
      const res = await replaceFileVersion(doc.fileId, newFile, versionNote, {
        updatedBy: profile.personName,
        updatedByRole: activeRole,
      });

      const nextVersion = doc.version + 1;
      const existingHistory =
        doc.versionHistory && doc.versionHistory.length > 0
          ? doc.versionHistory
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

      const newHistoryEntry = {
        version: nextVersion,
        updatedAt: res.updatedAt,
        updatedBy: profile.personName,
        updatedByRole: activeRole,
        note: versionNote || `Replaced file with v${nextVersion}`,
        sizeBytes: res.size,
      };

      setDocuments((prev) =>
        prev.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                sizeBytes: res.size,
                lastUpdatedAt: res.updatedAt,
                version: nextVersion,
                storageProvider: res.provider,
                webViewLink: res.webViewLink ?? item.webViewLink,
                remarks: versionNote || item.remarks,
                versionHistory: [...existingHistory, newHistoryEntry],
              }
            : item
        )
      );

      appendAudit(
        `Updated to v${nextVersion}`,
        doc,
        versionNote || `Replaced file content in-place (v${doc.version} → v${nextVersion})`
      );
      setUpdateVersionDocId(null);
      showToast('success', `File updated to v${nextVersion} successfully.`);
    } finally {
      setIsUpdatingVersion(false);
    }
  };

  const handleMoveToBin = async (doc: VaultDocument) => {
    if (activeRole !== 'admin') {
      showToast('error', 'Only Admin accounts can delete files.');
      return;
    }
    try {
      if (doc.isGoogleDriveGis && doc.driveFileId) {
        await trashDriveFile(doc.driveFileId);
        await setDriveFileTrashedMetadata(doc.driveFileId, true).catch(() => {});
      }
      const profile = ROLE_PROFILES[activeRole];
      setDocuments((prev) =>
        prev.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                isDeleted: true,
                deletedAt: new Date().toISOString(),
                deletedBy: profile.personName,
              }
            : item
        )
      );
      appendAudit('Moved to Bin', doc, '30-day soft delete recovery enabled');
      showToast('success', `Moved “${doc.displayName}” to Recycle Bin.`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired(err.message);
      } else {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Unable to move file to Recycle Bin.'
        );
      }
    }
  };

  const handleRestore = async (doc: VaultDocument) => {
    if (activeRole !== 'admin') {
      showToast('error', 'Only Admin accounts can restore files.');
      return;
    }
    try {
      if (doc.isGoogleDriveGis && doc.driveFileId) {
        await restoreDriveFile(doc.driveFileId);
        await setDriveFileTrashedMetadata(doc.driveFileId, false).catch(() => {});
      }
      setDocuments((prev) =>
        prev.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                isDeleted: false,
                deletedAt: undefined,
                deletedBy: undefined,
              }
            : item
        )
      );
      appendAudit('Restored', doc, 'Restored from Recycle Bin to All Documents');
      showToast('success', `Restored “${doc.displayName}” to vault.`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired(err.message);
      } else {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Unable to restore file.'
        );
      }
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    if (confirmState.kind === 'permanent-delete') {
      const target = confirmState.doc;
      if (activeRole !== 'admin') {
        setConfirmState(null);
        return;
      }
      try {
        if (target.isGoogleDriveGis && target.driveFileId) {
          await permanentlyDeleteDriveFile(target.driveFileId);
          await deleteDriveFileMetadata(target.driveFileId).catch(() => {});
        } else {
          await removeLocalBlob(target.fileId);
        }
        setDocuments((prev) => prev.filter((item) => item.id !== target.id));
        appendAudit('Permanently Deleted', target, 'Removed permanently from Recycle Bin');
        showToast('success', `Permanently deleted “${target.displayName}”.`);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          handleDriveAuthExpired(err.message);
        } else {
          showToast(
            'error',
            err instanceof Error ? err.message : 'Unable to delete file permanently.'
          );
        }
      }
    } else if (confirmState.kind === 'empty-bin') {
      if (activeRole !== 'admin') {
        setConfirmState(null);
        return;
      }
      const binItems = documents.filter((d) => d.isDeleted);
      try {
        for (const item of binItems) {
          if (item.isGoogleDriveGis && item.driveFileId) {
            await permanentlyDeleteDriveFile(item.driveFileId);
            await deleteDriveFileMetadata(item.driveFileId).catch(() => {});
          } else {
            await removeLocalBlob(item.fileId);
          }
        }
        setDocuments((prev) => prev.filter((item) => !item.isDeleted));
        binItems.forEach((item) =>
          appendAudit('Permanently Deleted', item, 'Recycle Bin emptied by Admin')
        );
        showToast('success', `Emptied Recycle Bin (${binItems.length} file${binItems.length === 1 ? '' : 's'}).`);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          handleDriveAuthExpired(err.message);
        } else {
          showToast(
            'error',
            err instanceof Error ? err.message : 'Unable to empty Recycle Bin.'
          );
        }
      }
    } else if (confirmState.kind === 'reset-demo') {
      const restored = resetVaultToSeed();
      setDocuments(restored.documents);
      setAuditLogs(restored.auditLogs);
      setSelectedDocId(null);
      setActiveTab('vault');
      showToast('success', 'Restored sample documents and audit logs.');
    }
    setConfirmState(null);
  };

  const confirmDialogProps = (() => {
    if (!confirmState) {
      return {
        open: false,
        title: '',
        description: '',
        confirmLabel: '',
        destructive: false,
      };
    }
    if (confirmState.kind === 'permanent-delete') {
      return {
        open: true,
        title: 'Delete file permanently?',
        description: `“${confirmState.doc.displayName}” will be removed permanently and cannot be recovered.`,
        confirmLabel: 'Delete Permanently',
        destructive: true,
      };
    }
    if (confirmState.kind === 'empty-bin') {
      return {
        open: true,
        title: 'Empty Recycle Bin?',
        description: `All ${deletedDocuments.length} file(s) in the Recycle Bin will be permanently deleted and cannot be recovered.`,
        confirmLabel: 'Empty Recycle Bin',
        destructive: true,
      };
    }
    return {
      open: true,
      title: 'Reset sample data?',
      description:
        'This restores the 8 initial school accounting documents, sample Recycle Bin item, and default audit history in Local Preview Mode.',
      confirmLabel: 'Reset Data',
      destructive: false,
    };
  })();

  const handleUnlockVault = (role: UserRole, keyTitle: string) => {
    setActiveRole(role);
    setIsUnlocked(true);
    setActiveTab('vault');
    showToast('success', `Vault unlocked with ${keyTitle} (${ROLE_PROFILES[role].shortLabel}).`);
  };

  if (!isUnlocked) {
    return <VaultSecurityGate onUnlock={handleUnlockVault} />;
  }

  return (
    <div className="animate-vault-enter min-h-screen bg-[#EAF0F6] text-[#003262] dark:bg-[#0D1524] dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenUpload={() => setUploadOpen(true)}
        onLockVault={() => {
          setIsUnlocked(false);
          setSelectedDocId(null);
          setEditOnlineDocId(null);
          setUpdateVersionDocId(null);
          setHistoryDocId(null);
        }}
        activeDocCount={activeDocuments.length}
        binCount={deletedDocuments.length}
        storageModeLabel={storageModeLabel}
        activeRole={activeRole}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[256px]">
        <TopBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sessionFilter={sessionFilter}
          onSessionFilterChange={(val) => {
            setSessionFilter(val);
            if (activeTab !== 'vault') setActiveTab('vault');
          }}
          departmentFilter={departmentFilter}
          onDepartmentFilterChange={(val) => {
            setDepartmentFilter(val);
            if (activeTab !== 'vault') setActiveTab('vault');
          }}
          activeRole={activeRole}
          onRoleChange={handleRoleChange}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          driveConnected={driveAuth.connected}
          driveExpired={driveAuth.expired}
          driveBusy={driveBusy}
          onDriveAction={handleTopBarDriveAction}
        />

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeTab === 'vault' && (
            <VaultView
              documents={activeDocuments}
              searchQuery={searchQuery}
              sessionFilter={sessionFilter}
              onSessionFilterChange={setSessionFilter}
              departmentFilter={departmentFilter}
              onDepartmentFilterChange={setDepartmentFilter}
              activeRole={activeRole}
              storageMode={driveAuth.connected ? 'google-drive' : storageMode}
              onOpenUpload={() => setUploadOpen(true)}
              onViewDetails={(doc) => setSelectedDocId(doc.id)}
              onDownload={handleDownload}
              onEditOnline={handleEditOnline}
              onRename={(doc) => setRenameDocId(doc.id)}
              onUpdateVersion={(doc) => setUpdateVersionDocId(doc.id)}
              onViewHistory={(doc) => setHistoryDocId(doc.id)}
              onMoveToBin={handleMoveToBin}
              onOpenSettings={() => setActiveTab('settings')}
              onClearSearch={() => setSearchQuery('')}
            />
          )}

          {activeTab === 'audit' && (
            <AuditLogView logs={auditLogs} searchQuery={searchQuery} />
          )}

          {activeTab === 'bin' && (
            <RecycleBinView
              deletedDocuments={deletedDocuments}
              searchQuery={searchQuery}
              activeRole={activeRole}
              onRestore={handleRestore}
              onPermanentDeleteRequest={(doc) =>
                setConfirmState({ kind: 'permanent-delete', doc })
              }
              onEmptyBinRequest={() => setConfirmState({ kind: 'empty-bin' })}
            />
          )}

          {activeTab === 'settings' && (
            <DriveSettingsView
              onBackendChange={handleRefreshStorageMode}
              onResetDemoDataRequest={() => setConfirmState({ kind: 'reset-demo' })}
              driveAuth={driveAuth}
              driveBusy={driveBusy}
              isSyncingDrive={isSyncingDrive}
              onConnectDrive={handleConnectDrive}
              onDisconnectDrive={handleDisconnectDrive}
              onSyncDrive={handleSyncDriveVault}
              firebaseUserEmail={firebaseUserEmail}
              firebaseAuthBusy={firebaseAuthBusy}
              onSignInCloudSync={handleSignInCloudSync}
              onSignOutCloudSync={handleSignOutCloudSync}
            />
          )}
        </main>

        <footer className="border-t border-[#D6E4F0] bg-[#F4F8FC]/85 px-4 py-4 text-center text-[12px] text-[#4A6582] dark:border-[#23324D] dark:bg-[#141E30]/85 dark:text-slate-400 sm:px-6 lg:px-8">
          Built by Vinayak Mishra ( IIT Madras ) <span aria-hidden="true">|</span>{' '}
          <a
            href="tel:+919508355456"
            className="font-mono font-medium text-[#003262] tabular-nums transition-colors hover:text-[#007FFF] dark:text-slate-200 dark:hover:text-sky-400"
          >
            +91 9508355456
          </a>
        </footer>
      </div>

      {/* Upload Modal */}
      <UploadModal
        open={uploadOpen}
        isUploading={isUploading}
        storageModeLabel={
          driveAuth.connected ? 'Google Drive · My Document Vault' : storageModeLabel
        }
        onClose={() => setUploadOpen(false)}
        onSubmit={handleUploadSubmit}
      />

      {/* Details Slide-Over Drawer */}
      <DocumentDetailsDrawer
        document={selectedDoc}
        activeRole={activeRole}
        onClose={() => setSelectedDocId(null)}
        onDownload={handleDownload}
        onEditOnline={handleEditOnline}
        onRename={(doc) => setRenameDocId(doc.id)}
        onUpdateVersion={(doc) => setUpdateVersionDocId(doc.id)}
        onViewHistory={(doc) => setHistoryDocId(doc.id)}
        onMoveToBin={handleMoveToBin}
      />

      {/* In-App Google Sheets / Docs / PDF Editor Modal */}
      <DocumentEditorModal
        open={Boolean(editorDoc?.driveFileId)}
        fileId={editorDoc?.driveFileId ?? ''}
        fileName={editorDoc?.displayName ?? ''}
        fileType={editorDoc?.fileCategory ?? 'pdf'}
        mimeType={editorDoc?.mimeType ?? 'application/pdf'}
        webViewLink={editorDoc?.webViewLink}
        onClose={handleCloseEditorModal}
        onAuthExpired={handleDriveAuthExpired}
        onNotify={showToast}
      />

      {/* Rename Modal */}
      <RenameModal
        document={renameDoc}
        isRenaming={isRenaming}
        onClose={() => setRenameDocId(null)}
        onSubmit={handleRenameSubmit}
      />

      {/* Edit Online Info Modal (Local Preview Mode) */}
      <EditOnlineModal
        document={editOnlineDoc}
        onClose={() => setEditOnlineDocId(null)}
        onDownloadOffline={handleDownload}
        onOpenSettings={() => setActiveTab('settings')}
      />

      {/* Update / Replace Version Modal */}
      <UpdateVersionModal
        document={updateVersionDoc}
        isUpdating={isUpdatingVersion}
        onClose={() => setUpdateVersionDocId(null)}
        onSubmit={handleReplaceVersionSubmit}
      />

      {/* Version History Modal */}
      <VersionHistoryModal
        document={historyDoc}
        onClose={() => setHistoryDocId(null)}
        onOpenUpdateVersion={(doc) => setUpdateVersionDocId(doc.id)}
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmDialogProps.open}
        title={confirmDialogProps.title}
        description={confirmDialogProps.description}
        confirmLabel={confirmDialogProps.confirmLabel}
        destructive={confirmDialogProps.destructive}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />

      {/* 3D Pill Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-cascade-in fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-full px-5 py-3 text-[13px] font-semibold ${
            toast.type === 'success' ? 'neu-alert-success' : 'neu-alert-error'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span className="truncate">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full opacity-75 hover:bg-black/10 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
