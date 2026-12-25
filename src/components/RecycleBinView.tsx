import { Lock, RotateCcw, Trash2 } from 'lucide-react';
import { RETENTION_DAYS, type UserRole, type VaultDocument } from '../types/vault';
import { formatDateIN, formatFileSize, getRemainingRetentionDays } from '../utils/format';
import { FileTypeIcon } from './FileTypeIcon';

interface RecycleBinViewProps {
  deletedDocuments: VaultDocument[];
  searchQuery: string;
  activeRole: UserRole;
  onRestore: (doc: VaultDocument) => void;
  onPermanentDeleteRequest: (doc: VaultDocument) => void;
  onEmptyBinRequest: () => void;
}

export function RecycleBinView({
  deletedDocuments,
  searchQuery,
  activeRole,
  onRestore,
  onPermanentDeleteRequest,
  onEmptyBinRequest,
}: RecycleBinViewProps) {
  const isAdmin = activeRole === 'admin';
  const q = searchQuery.trim().toLowerCase();

  const filteredDocs = deletedDocuments.filter((doc) => {
    if (!q) return true;
    const hay = [doc.displayName, doc.department, doc.session, doc.remarks, doc.deletedBy ?? '']
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#003262] dark:text-slate-100">
            Recycle Bin
          </h1>
          <p className="mt-1 text-[13px] text-[#4A6582] dark:text-slate-400">
            Deleted files are retained for {RETENTION_DAYS} days before permanent removal
          </p>
        </div>

        {isAdmin && deletedDocuments.length > 0 && (
          <button
            type="button"
            onClick={onEmptyBinRequest}
            className="neu-btn-danger inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap px-5 text-[13px] font-semibold"
          >
            <Trash2 className="h-4 w-4" />
            Empty Recycle Bin
          </button>
        )}
      </div>

      {!isAdmin && (
        <div className="neu-alert-warning flex items-start gap-3 rounded-full px-5 py-3.5 text-[13px]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold">Restricted to Admin role.</span>{' '}
            Staff accounts can view and upload files, but only{' '}
            <span className="font-semibold">Admin (Accountant / Principal)</span> can restore or
            permanently delete items from the Recycle Bin.
          </div>
        </div>
      )}

      {filteredDocs.length === 0 ? (
        <div className="neu-card flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="neu-inset-panel flex h-14 w-14 items-center justify-center rounded-full text-[#007FFF]">
            <Trash2 className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[16px] font-bold text-[#003262] dark:text-slate-100">
            Recycle Bin is empty
          </h2>
          <p className="mt-1 text-[13px] text-[#4A6582] dark:text-slate-400">
            Files removed from the vault stay recoverable here for {RETENTION_DAYS} days.
          </p>
        </div>
      ) : (
        <div className="neu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#D6E4F0] bg-[#EAF0F6]/70 text-[12px] font-semibold text-[#003262] dark:border-[#23324D] dark:bg-[#0D1524]/70 dark:text-slate-300">
                  <th className="px-4 py-3.5 sm:px-5">File Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Session</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Deleted On</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Retention</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Size</th>
                  {isAdmin && (
                    <th className="whitespace-nowrap px-4 py-3.5 text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6E4F0]/60 text-[13px] dark:divide-[#23324D]/70">
                {filteredDocs.map((doc) => {
                  const daysLeft = getRemainingRetentionDays(doc.deletedAt, RETENTION_DAYS);
                  return (
                    <tr
                      key={doc.id}
                      className="transition-colors hover:bg-[#EAF0F6]/55 dark:hover:bg-[#1A263D]/55"
                    >
                      <td className="px-4 py-3.5 sm:px-5">
                        <div className="flex items-center gap-3">
                          <FileTypeIcon category={doc.fileCategory} />
                          <div className="min-w-0">
                            <div className="max-w-[300px] truncate font-semibold text-[#003262] dark:text-slate-100">
                              {doc.displayName}
                            </div>
                            <div className="text-[12px] text-[#4A6582] dark:text-slate-400">
                              {doc.department}
                              {doc.deletedBy ? (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  Deleted by {doc.deletedBy}
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] font-medium text-[#003262] tabular-nums dark:text-slate-300">
                        {doc.session}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] text-[#4A6582] tabular-nums dark:text-slate-400">
                        {doc.deletedAt ? formatDateIN(doc.deletedAt) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[12px]">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold tabular-nums ${
                            daysLeft <= 5
                              ? 'border-red-500/35 bg-red-500/12 text-[#DC2626] dark:text-red-400'
                              : 'border-amber-500/35 bg-amber-500/12 text-[#B45309] dark:text-amber-400'
                          }`}
                        >
                          {daysLeft} day{daysLeft === 1 ? '' : 's'} left
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-[12px] text-[#4A6582] tabular-nums dark:text-slate-400">
                        {formatFileSize(doc.sizeBytes)}
                      </td>
                      {isAdmin && (
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onRestore(doc)}
                              className="neu-btn inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-semibold"
                            >
                              <RotateCcw className="h-3.5 w-3.5 text-[#007FFF]" />
                              Restore
                            </button>
                            <button
                              type="button"
                              onClick={() => onPermanentDeleteRequest(doc)}
                              className="neu-btn inline-flex h-8 items-center gap-1.5 px-3 text-[12px] font-semibold text-[#EF4444]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
