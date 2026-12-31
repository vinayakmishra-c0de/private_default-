import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  Cloud,
  CloudOff,
  FolderTree,
  Menu,
  Moon,
  Search,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import {
  ACADEMIC_SESSIONS,
  DEPARTMENTS,
  type AcademicSession,
  type Department,
  type UserRole,
} from '../types/vault';
import type { ThemeMode } from '../services/vaultStorage';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  sessionFilter: 'all' | AcademicSession;
  onSessionFilterChange: (val: 'all' | AcademicSession) => void;
  departmentFilter: 'all' | Department;
  onDepartmentFilterChange: (val: 'all' | Department) => void;
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  driveConnected?: boolean;
  driveExpired?: boolean;
  driveBusy?: boolean;
  onDriveAction?: () => void;
}

export function TopBar({
  searchQuery,
  onSearchChange,
  sessionFilter,
  onSessionFilterChange,
  departmentFilter,
  onDepartmentFilterChange,
  activeRole,
  onRoleChange,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  driveConnected = false,
  driveExpired = false,
  driveBusy = false,
  onDriveAction,
}: TopBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [yearConfirmed, setYearConfirmed] = useState(
    sessionFilter !== 'all' || departmentFilter !== 'all'
  );

  // Keep step 2 revealed whenever a filter is set from outside
  useEffect(() => {
    if (sessionFilter !== 'all' || departmentFilter !== 'all') {
      setYearConfirmed(true);
    }
  }, [sessionFilter, departmentFilter]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (e.key === '/' && !isEditable) {
        e.preventDefault();
        inputRef.current?.focus();
        setDropdownOpen(true);
      }
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelectYear = (year: 'all' | AcademicSession) => {
    onSessionFilterChange(year);
    setYearConfirmed(true);
  };

  const handleSelectDepartment = (dept: 'all' | Department) => {
    onDepartmentFilterChange(dept);
    setDropdownOpen(false);
  };

  const hasChips = sessionFilter !== 'all' || departmentFilter !== 'all';
  const yearLabel = sessionFilter === 'all' ? 'All Years' : sessionFilter;

  return (
    <header className="sticky top-0 z-20 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8 bg-[#EAF0F6]/88 dark:bg-[#0D1524]/88 border-b border-[#D6E4F0]/70 dark:border-[#23324D]/70">
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Left: Mobile Menu + Recessed Cascading Search Box */}
        <div
          ref={containerRef}
          className="relative flex min-w-0 max-w-2xl flex-1 items-center gap-2.5 sm:gap-3"
        >
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="neu-btn inline-flex h-10 w-10 shrink-0 items-center justify-center lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#007FFF]"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setDropdownOpen(true)}
              onClick={() => setDropdownOpen(true)}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search documents, click to filter by year & department..."
              aria-label="Search documents and cascade filter"
              aria-expanded={dropdownOpen}
              className="neu-input h-11 w-full pl-10 pr-20 text-[13px] placeholder:text-[#6A829D] dark:placeholder:text-slate-500"
            />
            <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#4A6582] hover:bg-[#D6E4F0]/60 hover:text-[#003262] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="hidden rounded-full border border-[#D6E4F0] bg-[#F4F8FC] px-2 py-0.5 font-mono text-[10px] text-[#4A6582] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 sm:inline-block">
                  /
                </kbd>
              )}
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#4A6582] transition-transform hover:bg-[#D6E4F0]/60 hover:text-[#007FFF] dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Toggle cascading filters"
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    dropdownOpen ? 'rotate-180 text-[#007FFF]' : ''
                  }`}
                />
              </button>
            </div>

            {/* Cascading Animated Floating Dropdown */}
            {dropdownOpen && (
              <div
                className="neu-card animate-cascade-in absolute left-0 right-0 top-[calc(100%+10px)] z-40 p-4 sm:p-5"
                role="region"
                aria-label="Smart cascading document filters"
              >
                {/* Step 1: Academic Years */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#003262] dark:text-slate-100">
                      <Calendar className="h-3.5 w-3.5 text-[#007FFF]" aria-hidden="true" />
                      Step 1 · Select Academic Year
                    </span>
                    {hasChips && (
                      <button
                        type="button"
                        onClick={() => {
                          onSessionFilterChange('all');
                          onDepartmentFilterChange('all');
                          setYearConfirmed(false);
                        }}
                        className="text-[11px] font-semibold text-[#007FFF] hover:underline"
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['all', ...ACADEMIC_SESSIONS] as const).map((yr) => {
                      const active = sessionFilter === yr && yearConfirmed;
                      const label = yr === 'all' ? 'All Years' : yr;
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => handleSelectYear(yr)}
                          className={`inline-flex h-8 items-center gap-1.5 px-3.5 text-[12px] font-medium whitespace-nowrap ${
                            active ? 'neu-chip-active' : 'neu-chip'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          <span className={yr !== 'all' ? 'font-mono tabular-nums' : ''}>
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Progressive Reveal — Departments */}
                {yearConfirmed && (
                  <div className="animate-cascade-in mt-4 border-t border-[#D6E4F0] pt-4 dark:border-[#23324D]">
                    <div className="mb-2.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#003262] dark:text-slate-100">
                      <FolderTree className="h-3.5 w-3.5 text-[#007FFF]" aria-hidden="true" />
                      <span>
                        Step 2 · Select Department for{' '}
                        <span className="text-[#007FFF]">{yearLabel}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(['all', ...DEPARTMENTS] as const).map((dept) => {
                        const active = departmentFilter === dept;
                        const label = dept === 'all' ? 'All Departments' : dept;
                        return (
                          <button
                            key={dept}
                            type="button"
                            onClick={() => handleSelectDepartment(dept)}
                            className={`inline-flex h-8 items-center gap-1.5 px-3.5 text-[12px] font-medium whitespace-nowrap ${
                              active ? 'neu-chip-active' : 'neu-chip'
                            }`}
                          >
                            {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Drive Status Pill + Theme Toggle + Sliding Tactile Pill RBAC Switcher */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {onDriveAction && (
            <button
              type="button"
              disabled={driveBusy}
              onClick={onDriveAction}
              title={
                driveConnected
                  ? 'Google Drive Connected — click to view Drive settings or sync'
                  : driveExpired
                    ? 'Google Drive session expired — click to reconnect'
                    : 'Connect Google Drive (OAuth 2.0)'
              }
              aria-label={
                driveConnected
                  ? 'Google Drive Connected'
                  : driveExpired
                    ? 'Reconnect Google Drive'
                    : 'Connect Google Drive'
              }
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-[12px] font-semibold disabled:opacity-60 ${
                driveConnected ? 'neu-chip-active' : 'neu-btn'
              }`}
            >
              {driveConnected ? (
                <Cloud className="h-3.5 w-3.5 shrink-0 text-[#007FFF]" aria-hidden="true" />
              ) : (
                <CloudOff
                  className={`h-3.5 w-3.5 shrink-0 ${
                    driveExpired ? 'text-[#F59E0B]' : 'text-[#4A6582] dark:text-slate-400'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span className="hidden md:inline">
                {driveBusy
                  ? 'Connecting...'
                  : driveConnected
                    ? 'Drive Connected'
                    : driveExpired
                      ? 'Reconnect Drive'
                      : 'Connect Drive'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="neu-btn inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-[12px] font-semibold"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[#003262] shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          <div
            className="neu-inset-panel inline-flex items-center rounded-full p-1"
            role="group"
            aria-label="Switch active role for RBAC testing"
          >
            <button
              type="button"
              onClick={() => onRoleChange('admin')}
              aria-pressed={activeRole === 'admin'}
              title="Admin (Accountant / Principal) — Full access including Delete & Restore"
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all ${
                activeRole === 'admin'
                  ? 'bg-[#007FFF] text-white shadow-[0_3px_10px_rgba(0,127,255,0.36)]'
                  : 'text-[#4A6582] hover:text-[#003262] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Admin</span>
            </button>
            <button
              type="button"
              onClick={() => onRoleChange('staff')}
              aria-pressed={activeRole === 'staff'}
              title="Staff (View & Upload Only) — Cannot Delete or Empty Recycle Bin"
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all ${
                activeRole === 'staff'
                  ? 'bg-[#007FFF] text-white shadow-[0_3px_10px_rgba(0,127,255,0.36)]'
                  : 'text-[#4A6582] hover:text-[#003262] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Staff</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Removable Filter Chips Bar */}
      {hasChips && (
        <div className="animate-cascade-in mt-2.5 flex flex-wrap items-center gap-2 pl-0 sm:pl-1">
          <span className="text-[11px] font-medium text-[#4A6582] dark:text-slate-400">
            Active Filters:
          </span>
          {sessionFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onSessionFilterChange('all')}
              className="neu-chip-active inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold"
              aria-label={`Remove session filter ${sessionFilter}`}
            >
              <span className="font-mono tabular-nums">{sessionFilter}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          {departmentFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onDepartmentFilterChange('all')}
              className="neu-chip-active inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold"
              aria-label={`Remove department filter ${departmentFilter}`}
            >
              <span>{departmentFilter}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onSessionFilterChange('all');
              onDepartmentFilterChange('all');
              setYearConfirmed(false);
            }}
            className="text-[11px] font-semibold text-[#4A6582] hover:text-[#007FFF] dark:text-slate-400"
          >
            Clear all
          </button>
        </div>
      )}
    </header>
  );
}
