import {
  FolderLock,
  History,
  Lock,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ROLE_PROFILES, type NavTab, type UserRole } from '../types/vault';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenUpload: () => void;
  onLockVault: () => void;
  activeDocCount: number;
  binCount: number;
  storageModeLabel: string;
  activeRole: UserRole;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  onOpenUpload,
  onLockVault,
  activeDocCount,
  binCount,
  storageModeLabel,
  activeRole,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const profile = ROLE_PROFILES[activeRole];

  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const handleUploadClick = () => {
    onCloseMobile();
    onOpenUpload();
  };

  const navItemClass = (isActive: boolean) =>
    isActive
      ? 'neu-btn-primary flex w-full items-center justify-between px-4 py-2.5 text-[13px] font-semibold'
      : 'flex w-full items-center justify-between rounded-full px-4 py-2.5 text-[13px] font-medium text-[#003262] transition-all hover:bg-[#EAF0F6] hover:text-[#007FFF] dark:text-slate-300 dark:hover:bg-[#101929] dark:hover:text-white';

  const navContent = (
    <div className="neu-surface flex h-full flex-col border-r border-[#D6E4F0]/80 dark:border-[#23324D]">
      {/* Brand Lockup */}
      <div className="flex h-[69px] shrink-0 items-center justify-between border-b border-[#D6E4F0]/70 px-5 dark:border-[#23324D]">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#007FFF] to-[#003262] text-white shadow-[0_6px_14px_rgba(0,50,98,0.28)]">
            <ShieldCheck className="h-5 w-5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-bold leading-tight tracking-tight text-[#003262] dark:text-slate-100">
              School Vault
            </div>
            <div className="truncate text-[11px] font-medium text-[#4A6582] dark:text-slate-400">
              Private Records
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="neu-btn inline-flex h-8 w-8 items-center justify-center lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-5" aria-label="Vault navigation">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => handleNav('vault')}
            className={navItemClass(activeTab === 'vault')}
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <FolderLock className="h-4 w-4 shrink-0" strokeWidth={2} />
              All Documents
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                activeTab === 'vault'
                  ? 'bg-white/25 text-white'
                  : 'bg-[#EAF0F6] text-[#4A6582] dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {activeDocCount}
            </span>
          </button>

          <button
            type="button"
            onClick={handleUploadClick}
            className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-full px-4 py-2.5 text-[13px] font-medium text-[#003262] transition-all hover:bg-[#EAF0F6] hover:text-[#007FFF] dark:text-slate-300 dark:hover:bg-[#101929] dark:hover:text-white"
          >
            <Upload className="h-4 w-4 shrink-0" strokeWidth={2} />
            Upload New File
          </button>

          <button
            type="button"
            onClick={() => handleNav('audit')}
            className={navItemClass(activeTab === 'audit')}
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <History className="h-4 w-4 shrink-0" strokeWidth={2} />
              Audit Log
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('bin')}
            className={navItemClass(activeTab === 'bin')}
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <Trash2 className="h-4 w-4 shrink-0" strokeWidth={2} />
              Recycle Bin
            </span>
            {binCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                  activeTab === 'bin'
                    ? 'bg-white/25 text-white'
                    : 'bg-[#EAF0F6] text-[#4A6582] dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {binCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNav('settings')}
            className={navItemClass(activeTab === 'settings')}
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <Settings className="h-4 w-4 shrink-0" strokeWidth={2} />
              Drive Settings
            </span>
          </button>
        </div>

        <div className="my-5 border-t border-[#D6E4F0] dark:border-[#23324D]" />

        <div className="neu-inset-panel space-y-1.5 rounded-2xl p-3.5 text-[12px] text-[#4A6582] dark:text-slate-400">
          <div className="font-semibold text-[#003262] dark:text-slate-200">
            Storage Backend
          </div>
          <div className="leading-snug font-medium text-[#007FFF] dark:text-sky-400">
            {storageModeLabel}
          </div>
          <div className="text-[11px] leading-snug">
            Private access only. Public sharing links are disabled.
          </div>
        </div>
      </nav>

      {/* Active Role Summary + Lock Vault */}
      <div className="shrink-0 space-y-2.5 border-t border-[#D6E4F0]/70 px-4 py-4 dark:border-[#23324D]">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#003262] to-[#0055a5] text-[12px] font-bold text-white shadow-sm">
            {profile.personName
              .split(' ')
              .map((p) => p[0])
              .join('')}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-[#003262] dark:text-slate-100">
              {profile.personName}
            </div>
            <div className="truncate text-[11px] text-[#4A6582] dark:text-slate-400">
              {profile.shortLabel} · {profile.designation}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onLockVault();
          }}
          className="neu-btn flex h-9 w-full items-center justify-center gap-1.5 text-[12px] font-semibold"
        >
          <Lock className="h-3.5 w-3.5 text-[#007FFF]" />
          Lock Vault
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[256px] lg:flex-col">
        {navContent}
      </aside>

      {/* Mobile Drawer Backdrop & Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#001830]/45 backdrop-blur-[2px] dark:bg-black/65"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-[274px] max-w-[84vw] flex-col">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
