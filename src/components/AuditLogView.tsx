import { useMemo, useState } from 'react';
import { Download, History } from 'lucide-react';
import type { AuditAction, AuditLogEntry, UserRole } from '../types/vault';
import { exportAuditLogToCsv, formatDateTimeIN } from '../utils/format';

interface AuditLogViewProps {
  logs: AuditLogEntry[];
  searchQuery: string;
}

type ActionFilterOption =
  | 'all'
  | 'Uploaded'
  | 'Downloaded'
  | 'Opened for Online Edit'
  | 'version-updated'
  | 'Moved to Bin'
  | 'Restored'
  | 'Permanently Deleted';

const ACTION_FILTER_CHOICES: Array<{ value: ActionFilterOption; label: string }> = [
  { value: 'all', label: 'All Actions' },
  { value: 'Uploaded', label: 'Uploaded' },
  { value: 'Downloaded', label: 'Downloaded' },
  { value: 'Opened for Online Edit', label: 'Opened for Online Edit' },
  { value: 'version-updated', label: 'Updated to vX' },
  { value: 'Moved to Bin', label: 'Moved to Bin' },
  { value: 'Restored', label: 'Restored' },
  { value: 'Permanently Deleted', label: 'Permanently Deleted' },
];

function getActionBadgeClass(action: AuditAction): string {
  if (action.startsWith('Updated to v')) {
    return 'bg-[#007FFF]/12 text-[#007FFF] border-[#007FFF]/30';
  }
  switch (action) {
    case 'Uploaded':
      return 'bg-emerald-500/12 text-[#059669] border-emerald-500/30 dark:text-emerald-400';
    case 'Downloaded':
      return 'bg-sky-500/12 text-[#007FFF] border-sky-500/30 dark:text-sky-400';
    case 'Opened for Online Edit':
      return 'bg-cyan-500/12 text-cyan-700 border-cyan-500/30 dark:text-cyan-400';
    case 'Moved to Bin':
      return 'bg-amber-500/14 text-[#B45309] border-amber-500/35 dark:text-amber-400';
    case 'Restored':
      return 'bg-slate-500/12 text-[#003262] border-[#D6E4F0] dark:text-slate-200 dark:border-slate-700';
    case 'Permanently Deleted':
      return 'bg-red-500/12 text-[#DC2626] border-red-500/35 dark:text-red-400';
    default:
      return 'bg-slate-500/12 text-[#003262] border-[#D6E4F0] dark:text-slate-200';
  }
}

export function AuditLogView({ logs, searchQuery }: AuditLogViewProps) {
  const [actionFilter, setActionFilter] = useState<ActionFilterOption>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      if (actionFilter === 'version-updated') {
        if (!entry.action.startsWith('Updated to v')) return false;
      } else if (actionFilter !== 'all' && entry.action !== actionFilter) {
        return false;
      }
      if (roleFilter !== 'all' && entry.userRole !== roleFilter) return false;
      if (q) {
        const hay = [
          entry.fileName,
          entry.action,
          entry.department,
          entry.session,
          entry.userName,
          entry.details,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, actionFilter, roleFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#003262] dark:text-slate-100">
            Audit Log
          </h1>
          <p className="mt-1 text-[13px] text-[#4A6582] dark:text-slate-400">
            Chronological history of every upload, download, edit, archive, and recovery action
          </p>
        </div>

        <button
          type="button"
          disabled={filteredLogs.length === 0}
          onClick={() => exportAuditLogToCsv(filteredLogs)}
          className="neu-btn inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap px-5 text-[13px] font-semibold disabled:opacity-50"
        >
          <Download className="h-4 w-4 text-[#007FFF]" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="neu-card flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[12px] font-semibold text-[#4A6582] dark:text-slate-400">
            <span>Action</span>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value as ActionFilterOption)}
              className="neu-input h-9 px-3.5 pr-7 text-[13px] font-medium"
            >
              {ACTION_FILTER_CHOICES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-[12px] font-semibold text-[#4A6582] dark:text-slate-400">
            <span>Role</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              className="neu-input h-9 px-3.5 pr-7 text-[13px] font-medium"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
            </select>
          </label>
        </div>

        <span className="font-mono text-[12px] font-semibold text-[#4A6582] tabular-nums dark:text-slate-400">
          {filteredLogs.length} event{filteredLogs.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Audit Table */}
      {filteredLogs.length === 0 ? (
        <div className="neu-card flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="neu-inset-panel flex h-14 w-14 items-center justify-center rounded-full text-[#007FFF]">
            <History className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-[16px] font-bold text-[#003262] dark:text-slate-100">
            No matching audit events
          </h2>
          <p className="mt-1 text-[13px] text-[#4A6582] dark:text-slate-400">
            Actions such as uploads, downloads, edits, and deletions are recorded here automatically.
          </p>
        </div>
      ) : (
        <div className="neu-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#D6E4F0] bg-[#EAF0F6]/70 text-[12px] font-semibold text-[#003262] dark:border-[#23324D] dark:bg-[#0D1524]/70 dark:text-slate-300">
                  <th className="whitespace-nowrap px-4 py-3.5 sm:px-5">Timestamp</th>
                  <th className="whitespace-nowrap px-4 py-3.5">Action</th>
                  <th className="px-4 py-3.5">File Name</th>
                  <th className="whitespace-nowrap px-4 py-3.5">User &amp; Role</th>
                  <th className="px-4 py-3.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6E4F0]/60 text-[13px] dark:divide-[#23324D]/70">
                {filteredLogs.map((entry) => (
                  <tr
                    key={entry.id}
                    className="transition-colors hover:bg-[#EAF0F6]/55 dark:hover:bg-[#1A263D]/55"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] text-[#4A6582] tabular-nums dark:text-slate-400 sm:px-5">
                      {formatDateTimeIN(entry.timestamp)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getActionBadgeClass(
                          entry.action
                        )}`}
                      >
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="max-w-[280px] truncate font-semibold text-[#003262] dark:text-slate-100">
                        {entry.fileName}
                      </div>
                      <div className="text-[11px] text-[#4A6582] dark:text-slate-400">
                        {entry.session}
                        <span aria-hidden="true"> · </span>
                        {entry.department}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="font-medium text-[#003262] dark:text-slate-100">
                        {entry.userName}
                      </div>
                      <div className="text-[11px] text-[#4A6582] dark:text-slate-400">
                        {entry.userRole === 'admin' ? 'Admin' : 'Staff'}
                      </div>
                    </td>
                    <td className="max-w-[260px] px-4 py-3.5 text-[12px] text-[#4A6582] dark:text-slate-400">
                      {entry.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
