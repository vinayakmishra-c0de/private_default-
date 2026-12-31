import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  ExternalLink,
  Eye,
  FolderOpen,
  HardDrive,
  LayoutGrid,
  List,
  Lock,
  Pencil,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ACADEMIC_SESSIONS,
  DEPARTMENTS,
  type AcademicSession,
  type Department,
  type FileCategory,
  type StorageProvider,
  type UserRole,
  type VaultDocument,
} from '../types/vault';
import { formatDateIN, formatFileSize, getFileCategoryLabel } from '../utils/format';
import { FileTypeIcon } from './FileTypeIcon';

type SortOption = 'newest' | 'oldest' | 'name' | 'size';

interface VaultViewProps {
  documents: VaultDocument[];
  searchQuery: string;
  sessionFilter: 'all' | AcademicSession;
  onSessionFilterChange: (val: 'all' | AcademicSession) => void;
  departmentFilter: 'all' | Department;
  onDepartmentFilterChange: (val: 'all' | Department) => void;
  activeRole: UserRole;
  storageMode: StorageProvider;
  onOpenUpload: () => void;
  onViewDetails: (doc: VaultDocument) => void;
  onDownload: (doc: VaultDocument) => void;
  onEditOnline: (doc: VaultDocument) => void;
  onRename?: (doc: VaultDocument) => void;
  onUpdateVersion: (doc: VaultDocument) => void;
  onViewHistory: (doc: VaultDocument) => void;
  onMoveToBin: (doc: VaultDocument) => void;
  onOpenSettings: () => void;
  onClearSearch: () => void;
}

export function VaultView({
  documents,
  searchQuery,
  sessionFilter,
  onSessionFilterChange,
  departmentFilter,
  onDepartmentFilterChange,
  activeRole,
  storageMode,
  onOpenUpload,
  onViewDetails,
  onDownload,
  onEditOnline,
  onRename,
  onUpdateVersion,
  onViewHistory,
  onMoveToBin,
  onOpenSettings,
  onClearSearch,
}: VaultViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | FileCategory>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [layoutMode, setLayoutMode] = useState<'table' | 'grid'>('table');

  const isAdmin = activeRole === 'admin';

  const kpis = useMemo(() => {
    const excelCount = documents.filter((d) => d.fileCategory === 'excel').length;
    const wordCount = documents.filter((d) => d.fileCategory === 'word').length;
    const pdfCount = documents.filter((d) => d.fileCategory === 'pdf').length;
    const totalBytes = documents.reduce((sum, d) => sum + d.sizeBytes, 0);
    return {
      total: documents.length,
      excelCount,
      wordCount,
      pdfCount,
      totalBytes,
    };
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = documents.filter((doc) => {
      if (sessionFilter !== 'all' && doc.session !== sessionFilter) return false;
      if (departmentFilter !== 'all' && doc.department !== departmentFilter) return false;
      if (typeFilter !== 'all' && doc.fileCategory !== typeFilter) return false;
      if (q) {
        const haystack = [
          doc.displayName,
          doc.originalFileName,
          doc.department,
          doc.session,
          doc.remarks,
          doc.uploadedBy,
          doc.extension,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
        case 'name':
          return a.displayName.localeCompare(b.displayName);
        case 'size':
          return b.sizeBytes - a.sizeBytes;
        case 'newest':
        default:
          return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
      }
    });
  }, [documents, searchQuery, sessionFilter, departmentFilter, typeFilter, sortBy]);

  const hasActiveFilters =
    sessionFilter !== 'all' ||
    departmentFilter !== 'all' ||
    typeFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const resetAllFilters = () => {
    onSessionFilterChange('all');
    onDepartmentFilterChange('all');
    setTypeFilter('all');
    onClearSearch();
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Primary Action */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#003262] dark:text-slate-100">
            All Documents
          </h1>
          <p className="mt-1 text-[13px] text-[#4A6582] dark:text-slate-400">
            Private school records for Excel, Word, and PDF files
            <span aria-hidden="true"> · </span>
            {isAdmin ? 'Admin access enabled' : 'Staff mode: View & Upload only'}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div
            className="neu-inset-panel inline-flex items-center rounded-full p-1"
            role="group"
            aria-label="View layout"
          >
            <button
              type="button"
              onClick={() => setLayoutMode('table')}
              aria-pressed={layoutMode === 'table'}
              title="Table view"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-all ${
                layoutMode === 'table'
                  ? 'bg-[#007FFF] text-white shadow-[0_3px_10px_rgba(0,127,255,0.34)]'
                  : 'text-[#4A6582] hover:text-[#003262] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              aria-pressed={layoutMode === 'grid'}
              title="Grid view"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-all ${
                layoutMode === 'grid'
                  ? 'bg-[#007FFF] text-white shadow-[0_3px_10px_rgba(0,127,255,0.34)]'
                  : 'text-[#4A6582] hover:text-[#003262] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenUpload}
            className="neu-btn-primary inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap px-5 text-[13px] font-semibold"
          >
            <Upload className="h-4 w-4" strokeWidth={2.2} />
            Upload File
          </button>
        </div>
      </div>

      {/* Tactile 3D KPI Cards */}
      <section
        aria-label="Vault summary metrics"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <div className="neu-card neu-card-hover p-5">
          <div className="text-[12px] font-medium text-[#4A6582] dark:text-slate-400">
            Total Stored Files
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-[28px] font-bold leading-none tracking-tight text-[#003262] tabular-nums dark:text-slate-100">
              {kpis.total}
            </span>
            <span className="text-[12px] font-medium text-[#4A6582] tabular-nums dark:text-slate-400">
              {formatFileSize(kpis.totalBytes)}
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#4A6582]/85 dark:text-slate-500">
            {kpis.pdfCount} PDF archive{kpis.pdfCount === 1 ? '' : 's'} included
          </div>
        </div>

        <div className="neu-card neu-card-hover p-5">
          <div className="text-[12px] font-medium text-[#4A6582] dark:text-slate-400">
            Excel Sheets
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-[28px] font-bold leading-none tracking-tight text-[#10B981] tabular-nums">
              {kpis.excelCount}
            </span>
            <span className="text-[12px] font-medium text-[#4A6582] dark:text-slate-400">
              .xlsx / .xls
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#4A6582]/85 dark:text-slate-500">
            Fee registers &amp; payroll
          </div>
        </div>

        <div className="neu-card neu-card-hover p-5">
          <div className="text-[12px] font-medium text-[#4A6582] dark:text-slate-400">
            Word Documents
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-[28px] font-bold leading-none tracking-tight text-[#007FFF] tabular-nums">
              {kpis.wordCount}
            </span>
            <span className="text-[12px] font-medium text-[#4A6582] dark:text-slate-400">
              .docx / .doc
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#4A6582]/85 dark:text-slate-500">
            Letters &amp; compliance
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="neu-card neu-card-hover p-5 text-left"
        >
          <div className="flex items-center justify-between text-[12px] font-medium text-[#4A6582] dark:text-slate-400">
            <span>Storage Mode</span>
            <HardDrive className="h-4 w-4 text-[#007FFF]" aria-hidden="true" />
          </div>
          <div className="mt-2 text-[15px] font-bold leading-snug text-[#003262] dark:text-slate-100">
            {storageMode === 'google-drive' ? 'Private Google Drive' : 'Local Preview Mode'}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold text-[#007FFF]">
            {storageMode === 'google-drive'
              ? 'Connected via proxy backend'
              : 'Configure backend URL →'}
          </div>
        </button>
      </section>

      {/* Tactile Filter Toolbar */}
      <div className="neu-card flex flex-col gap-3 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[12px] font-semibold text-[#4A6582] dark:text-slate-400">
            <span className="whitespace-nowrap">Session</span>
            <select
              value={sessionFilter}
              onChange={(e) =>
                onSessionFilterChange(e.target.value as 'all' | AcademicSession)
              }
              className="neu-input h-9 px-3.5 pr-7 text-[13px] font-medium"
            >
              <option value="all">All</option>
              {ACADEMIC_SESSIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-[12px] font-semibold text-[#4A6582] dark:text-slate-400">
            <span className="whitespace-nowrap">Department</span>
            <select
              value={departmentFilter}
              onChange={(e) =>
                onDepartmentFilterChange(e.target.value as 'all' | Department)
              }
              className="neu-input h-9 px-3.5 pr-7 text-[13px] font-medium"
            >
              <option value="all">All</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-[12px] font-semibold text-[#4A6582] dark:text-slate-400">
            <span className="whitespace-nowrap">File Type</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | FileCategory)}
              className="neu-input h-9 px-3.5 pr-7 text-[13px] font-medium"
            >
              <option value="all">All</option>
              <option value="excel">Excel (.xlsx/.xls)</option>
              <option value="word">Word (.docx/.doc)</option>
              <option value="pdf">PDF (.pdf)</option>
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="neu-btn inline-flex h-8 items-center gap-1.5 whitespace-nowrap px-3 text-[12px] font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#007FFF]" />
              Clear filters
            </button>
          )}

          <label className="flex items-center gap-1.5 text-[12px] text-[#4A6582] dark:text-slate-400">
            <ArrowUpDown className="h-3.5 w-3.5 text-[#007FFF]" aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort documents"
              className="neu-input h-9 px-3 pr-7 text-[13px] font-medium"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name">Name (A–Z)</option>
              <option value="size">Size (Largest)</option>
            </select>
          </label>
        </div>
      </div>

      {/* Results Count Metadata Line */}
      <div className="flex items-center justify-between px-1 text-[12px] text-[#4A6582] dark:text-slate-400">
        <span className="font-medium tabular-nums">
          Showing {filteredDocs.length} of {documents.length} document
          {documents.length === 1 ? '' : 's'}
          {searchQuery.trim() ? ` matching “${searchQuery.trim()}”` : ''}
        </span>
        <span className="hidden items-center gap-1.5 text-[#4A6582]/85 dark:text-slate-500 sm:inline-flex">
          <Lock className="h-3 w-3 text-[#007FFF]" aria-hidden="true" />
          Private (Restricted Access)
        </span>
      </div>

      {/* Empty State */}
      {filteredDocs.length === 0 ? (
        <div className="neu-card flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="neu-inset-panel flex h-14 w-14 items-center justify-center rounded-full text-[#007FFF]">
            <FolderOpen className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[16px] font-bold text-[#003262] dark:text-slate-100">
            {hasActiveFilters ? 'No matching documents found' : 'Your vault is empty'}
          </h2>
          <p className="mt-1.5 max-w-sm text-[13px] text-[#4A6582] dark:text-slate-400">
            {hasActiveFilters
              ? 'Try clearing your search query or adjusting the Session, Department, or File Type filters.'
              : 'Upload Excel spreadsheets, Word documents, or PDF files to store them privately in the vault.'}
          </p>
          <div className="mt-5 flex items-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetAllFilters}
                className="neu-btn inline-flex h-10 items-center gap-1.5 px-5 text-[13px] font-semibold"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenUpload}
                className="neu-btn-primary inline-flex h-10 items-center gap-2 px-5 text-[13px] font-semibold"
              >
                <Upload className="h-4 w-4" />
                Upload First File
              </button>
            )}
          </div>
        </div>
      ) : layoutMode === 'table' ? (
        /* Soft 3D Neumorphic Ledger Table */
        <div className="neu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#D6E4F0] bg-[#EAF0F6]/70 text-[12px] font-semibold text-[#003262] dark:border-[#23324D] dark:bg-[#0D1524]/70 dark:text-slate-300">
                  <th className="px-4 py-3.5 sm:px-5">File Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Session</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Department</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Uploaded</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Size</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6E4F0]/60 text-[13px] dark:divide-[#23324D]/70">
                {filteredDocs.map((doc) => {
                  const canEditOnline =
                    doc.fileCategory !== 'pdf' || Boolean(doc.isGoogleDriveGis && doc.driveFileId);
                  const displayDate = doc.lastUpdatedAt || doc.uploadedAt;
                  return (
                    <tr
                      key={doc.id}
                      className="group transition-colors hover:bg-[#EAF0F6]/60 dark:hover:bg-[#1A263D]/60"
                    >
                      <td className="px-4 py-3.5 sm:px-5">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => onViewDetails(doc)}
                            className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007FFF]"
                            aria-label={`View details for ${doc.displayName}`}
                          >
                            <FileTypeIcon category={doc.fileCategory} />
                          </button>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onViewDetails(doc)}
                                className="max-w-[300px] truncate text-left font-semibold text-[#003262] group-hover:text-[#007FFF] group-hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007FFF] dark:text-slate-100 dark:group-hover:text-sky-400"
                              >
                                {doc.displayName}
                              </button>
                              <button
                                type="button"
                                onClick={() => onViewHistory(doc)}
                                title={`View version history (v${doc.version})`}
                                aria-label={`View version history for ${doc.displayName}, version ${doc.version}`}
                                className="neu-chip inline-flex shrink-0 items-center px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#007FFF] tabular-nums hover:bg-[#007FFF] hover:text-white"
                              >
                                v{doc.version}
                              </button>
                            </div>
                            <div className="mt-0.5 max-w-[360px] truncate text-[12px] text-[#4A6582] dark:text-slate-400">
                              {getFileCategoryLabel(doc.fileCategory)}
                              <span aria-hidden="true"> · </span>
                              {doc.uploadedBy}
                              {doc.remarks ? (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="opacity-80">{doc.remarks}</span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] font-medium text-[#003262] tabular-nums dark:text-slate-300">
                        {doc.session}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-[#003262] dark:text-slate-300">
                        {doc.department}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="font-mono text-[12px] text-[#4A6582] tabular-nums dark:text-slate-400">
                          {formatDateIN(displayDate)}
                        </div>
                        {doc.lastUpdatedAt && (
                          <div className="text-[10px] font-semibold text-[#007FFF]">
                            Updated
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-[12px] text-[#4A6582] tabular-nums dark:text-slate-400">
                        {formatFileSize(doc.sizeBytes)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canEditOnline && (
                            <button
                              type="button"
                              onClick={() => onEditOnline(doc)}
                              className="neu-btn inline-flex h-8 items-center gap-1.5 px-3 text-[11px] font-semibold"
                              title={
                                doc.fileCategory === 'excel'
                                  ? 'Edit Online in Google Sheets'
                                  : doc.fileCategory === 'word'
                                    ? 'Edit Online in Google Docs'
                                    : 'Preview PDF in App'
                              }
                              aria-label={
                                doc.fileCategory === 'pdf'
                                  ? `Preview ${doc.displayName}`
                                  : `Edit ${doc.displayName} online`
                              }
                            >
                              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#007FFF]" />
                              <span className="hidden xl:inline">
                                {doc.fileCategory === 'pdf' ? 'Preview' : 'Edit Online'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onUpdateVersion(doc)}
                            className="neu-btn inline-flex h-8 items-center gap-1.5 px-3 text-[11px] font-semibold"
                            title="Update / Replace Version"
                            aria-label={`Update version of ${doc.displayName}`}
                          >
                            <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#007FFF]" />
                            <span className="hidden xl:inline">Update Version</span>
                          </button>
                          {onRename && (
                            <button
                              type="button"
                              onClick={() => onRename(doc)}
                              className="neu-btn inline-flex h-8 w-8 items-center justify-center"
                              title="Rename file"
                              aria-label={`Rename ${doc.displayName}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onViewDetails(doc)}
                            className="neu-btn inline-flex h-8 w-8 items-center justify-center"
                            title="View details"
                            aria-label={`View details for ${doc.displayName}`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownload(doc)}
                            className="neu-btn inline-flex h-8 w-8 items-center justify-center text-[#007FFF]"
                            title="Download private file"
                            aria-label={`Download ${doc.displayName}`}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onMoveToBin(doc)}
                              className="neu-btn inline-flex h-8 w-8 items-center justify-center text-[#EF4444] hover:bg-red-50 dark:hover:bg-red-950/60"
                              title="Move to Recycle Bin"
                              aria-label={`Move ${doc.displayName} to Recycle Bin`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Soft 3D Neumorphic Grid View */
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredDocs.map((doc) => {
            const canEditOnline =
              doc.fileCategory !== 'pdf' || Boolean(doc.isGoogleDriveGis && doc.driveFileId);
            const displayDate = doc.lastUpdatedAt || doc.uploadedAt;
            return (
              <div
                key={doc.id}
                className="neu-card neu-card-hover flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <FileTypeIcon category={doc.fileCategory} size="lg" />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewHistory(doc)}
                        title={`View version history (v${doc.version})`}
                        aria-label={`View version history for ${doc.displayName}, version ${doc.version}`}
                        className="neu-chip inline-flex items-center px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#007FFF] tabular-nums hover:bg-[#007FFF] hover:text-white"
                      >
                        v{doc.version}
                      </button>
                      <span className="font-mono text-[11px] font-medium text-[#4A6582] tabular-nums dark:text-slate-400">
                        {doc.session}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onViewDetails(doc)}
                    className="mt-3.5 block w-full text-left focus-visible:outline-none"
                  >
                    <h3 className="truncate text-[14px] font-bold text-[#003262] hover:text-[#007FFF] hover:underline dark:text-slate-100 dark:hover:text-sky-400">
                      {doc.displayName}
                    </h3>
                  </button>

                  <div className="mt-1 text-[12px] text-[#4A6582] dark:text-slate-400">
                    {doc.department}
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">
                      {formatFileSize(doc.sizeBytes)}
                    </span>
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-[12px] leading-relaxed text-[#4A6582] dark:text-slate-400">
                    {doc.remarks || 'No remarks recorded.'}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-[#D6E4F0] pt-3.5 dark:border-[#23324D]">
                  <div className="flex flex-wrap items-center gap-2">
                    {canEditOnline && (
                      <button
                        type="button"
                        onClick={() => onEditOnline(doc)}
                        className="neu-btn inline-flex h-8 flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 text-[12px] font-semibold"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#007FFF]" />
                        {doc.fileCategory === 'pdf' ? 'Preview' : 'Edit Online'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onUpdateVersion(doc)}
                      className="neu-btn inline-flex h-8 flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 text-[12px] font-semibold"
                    >
                      <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[#007FFF]" />
                      Update Version
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="font-mono text-[11px] text-[#4A6582] tabular-nums dark:text-slate-400">
                      {doc.lastUpdatedAt ? 'Updated ' : ''}
                      {formatDateIN(displayDate)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {onRename && (
                        <button
                          type="button"
                          onClick={() => onRename(doc)}
                          className="neu-btn inline-flex h-8 w-8 items-center justify-center"
                          title="Rename file"
                          aria-label={`Rename ${doc.displayName}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onViewDetails(doc)}
                        className="neu-btn inline-flex h-8 w-8 items-center justify-center"
                        title="View details"
                        aria-label={`View details for ${doc.displayName}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownload(doc)}
                        className="neu-btn inline-flex h-8 w-8 items-center justify-center text-[#007FFF]"
                        title="Download private file"
                        aria-label={`Download ${doc.displayName}`}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onMoveToBin(doc)}
                          className="neu-btn inline-flex h-8 w-8 items-center justify-center text-[#EF4444]"
                          title="Move to Recycle Bin"
                          aria-label={`Move ${doc.displayName} to Recycle Bin`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
