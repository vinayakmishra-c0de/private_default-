export type UserRole = 'admin' | 'staff';

export type AcademicSession = '2026-27' | '2025-26' | '2024-25';

export type Department =
  | 'Accounts & Fees'
  | 'Staff & Payroll'
  | 'Exams & Results'
  | 'Transport'
  | 'Official Letters';

export type FileCategory = 'excel' | 'word' | 'pdf';

export type FileExtension = '.xlsx' | '.xls' | '.csv' | '.docx' | '.doc' | '.pdf';

export type NavTab = 'vault' | 'audit' | 'bin' | 'settings';

export type AuditAction =
  | 'Uploaded'
  | 'Downloaded'
  | 'Renamed'
  | 'Moved to Bin'
  | 'Restored'
  | 'Permanently Deleted'
  | 'Opened for Online Edit'
  | `Updated to v${number}`;

export type StorageProvider = 'google-drive' | 'local-preview';

export interface VersionHistoryEntry {
  version: number;
  updatedAt: string; // ISO string
  updatedBy: string;
  updatedByRole: UserRole;
  note: string;
  sizeBytes: number;
}

export interface VaultDocument {
  id: string;
  fileId: string;
  displayName: string;
  originalFileName: string;
  extension: FileExtension;
  fileCategory: FileCategory;
  session: AcademicSession;
  department: Department;
  sizeBytes: number;
  uploadedAt: string; // ISO string
  lastUpdatedAt?: string; // ISO string when version was replaced
  uploadedBy: string;
  uploadedByRole: UserRole;
  remarks: string;
  accessLevel: 'Private (Restricted Access)';
  storageProvider: StorageProvider;
  webViewLink?: string;
  driveFileId?: string;
  mimeType?: string;
  folderId?: string;
  isGoogleDriveGis?: boolean;
  version: number;
  versionHistory?: VersionHistoryEntry[];
  isDeleted: boolean;
  deletedAt?: string; // ISO string when moved to Recycle Bin
  deletedBy?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO string
  action: AuditAction;
  fileId: string;
  fileName: string;
  session: AcademicSession;
  department: Department;
  userName: string;
  userRole: UserRole;
  details: string;
}

export interface RoleProfile {
  role: UserRole;
  label: string;
  shortLabel: string;
  personName: string;
  designation: string;
  description: string;
}

export interface DriveUploadMetadata {
  displayName: string;
  session: AcademicSession;
  department: Department;
  remarks: string;
  uploadedBy: string;
  uploadedByRole: UserRole;
}

export interface DriveUploadResponse {
  fileId: string;
  name: string;
  size: number;
  uploadedAt: string;
  webViewLink?: string;
  provider: StorageProvider;
}

export interface DriveReplaceResponse {
  fileId: string;
  name: string;
  size: number;
  updatedAt: string;
  webViewLink?: string;
  provider: StorageProvider;
}

export const ACADEMIC_SESSIONS: AcademicSession[] = ['2026-27', '2025-26', '2024-25'];

export const DEPARTMENTS: Department[] = [
  'Accounts & Fees',
  'Staff & Payroll',
  'Exams & Results',
  'Transport',
  'Official Letters',
];

export const ROLE_PROFILES: Record<UserRole, RoleProfile> = {
  admin: {
    role: 'admin',
    label: 'Admin (Accountant / Principal)',
    shortLabel: 'Admin',
    personName: 'Rajesh Kulkarni',
    designation: 'Chief Accountant',
    description: 'Full access: Upload, View, Download, Soft Delete, Restore & Permanent Delete',
  },
  staff: {
    role: 'staff',
    label: 'Staff (View & Upload Only)',
    shortLabel: 'Staff',
    personName: 'Priya Nair',
    designation: 'Accounts Assistant',
    description: 'Restricted access: Upload, Search, View Details & Download only',
  },
};

export const ALLOWED_EXTENSIONS: FileExtension[] = ['.xlsx', '.xls', '.csv', '.docx', '.doc', '.pdf'];

export const CATEGORY_EXTENSIONS: Record<FileCategory, FileExtension[]> = {
  excel: ['.xlsx', '.xls', '.csv'],
  word: ['.docx', '.doc'],
  pdf: ['.pdf'],
};

export const MAX_UPLOAD_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export const RETENTION_DAYS = 30;
