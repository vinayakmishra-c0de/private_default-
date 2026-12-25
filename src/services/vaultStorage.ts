import type { AuditLogEntry, UserRole, VaultDocument } from '../types/vault';
import { createSeedAuditLogs, createSeedDocuments } from '../data/seedData';

const KEY_DOCS = 'school_vault_documents_v1';
const KEY_AUDIT = 'school_vault_audit_logs_v1';
const KEY_ROLE = 'school_vault_active_role_v1';

function normalizeDocument(doc: VaultDocument): VaultDocument {
  const version = typeof doc.version === 'number' && doc.version >= 1 ? doc.version : 1;
  const versionHistory =
    Array.isArray(doc.versionHistory) && doc.versionHistory.length > 0
      ? doc.versionHistory
      : [
          {
            version,
            updatedAt: doc.lastUpdatedAt || doc.uploadedAt,
            updatedBy: doc.uploadedBy,
            updatedByRole: doc.uploadedByRole,
            note: doc.remarks || 'Initial upload',
            sizeBytes: doc.sizeBytes,
          },
        ];
  return {
    ...doc,
    version,
    versionHistory,
  };
}

export function loadDocuments(): VaultDocument[] {
  try {
    const raw = localStorage.getItem(KEY_DOCS);
    if (!raw) {
      const seed = createSeedDocuments().map(normalizeDocument);
      localStorage.setItem(KEY_DOCS, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createSeedDocuments().map(normalizeDocument);
    return (parsed as VaultDocument[]).map(normalizeDocument);
  } catch {
    return createSeedDocuments().map(normalizeDocument);
  }
}

export function saveDocuments(docs: VaultDocument[]): void {
  try {
    localStorage.setItem(KEY_DOCS, JSON.stringify(docs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadAuditLogs(): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(KEY_AUDIT);
    if (!raw) {
      const seed = createSeedAuditLogs();
      localStorage.setItem(KEY_AUDIT, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createSeedAuditLogs();
    return parsed as AuditLogEntry[];
  } catch {
    return createSeedAuditLogs();
  }
}

export function saveAuditLogs(entries: AuditLogEntry[]): void {
  try {
    localStorage.setItem(KEY_AUDIT, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveRole(): UserRole {
  try {
    const raw = localStorage.getItem(KEY_ROLE);
    return raw === 'staff' ? 'staff' : 'admin';
  } catch {
    return 'admin';
  }
}

export function saveActiveRole(role: UserRole): void {
  try {
    localStorage.setItem(KEY_ROLE, role);
  } catch {
    // Ignore
  }
}

export type ThemeMode = 'light' | 'dark';

const KEY_THEME = 'school_vault_theme_v1';

export function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(KEY_THEME);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEY_THEME, theme);
  } catch {
    // Ignore
  }
}

export function resetVaultToSeed(): {
  documents: VaultDocument[];
  auditLogs: AuditLogEntry[];
} {
  const documents = createSeedDocuments().map(normalizeDocument);
  const auditLogs = createSeedAuditLogs();
  saveDocuments(documents);
  saveAuditLogs(auditLogs);
  return { documents, auditLogs };
}
