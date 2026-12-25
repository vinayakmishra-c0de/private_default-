import { FileSpreadsheet, FileText, FileType2 } from 'lucide-react';
import type { FileCategory } from '../types/vault';

interface FileTypeIconProps {
  category: FileCategory;
  size?: 'sm' | 'md' | 'lg';
}

export function FileTypeIcon({ category, size = 'md' }: FileTypeIconProps) {
  const containerClasses =
    size === 'sm'
      ? 'h-8 w-8 rounded-xl'
      : size === 'lg'
        ? 'h-11 w-11 rounded-2xl'
        : 'h-9 w-9 rounded-xl';

  const iconClasses =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]';

  if (category === 'excel') {
    return (
      <div
        className={`${containerClasses} flex shrink-0 items-center justify-center border border-emerald-200/80 bg-emerald-50 text-[#10B981] shadow-[-2px_-2px_6px_#FFFFFF,2px_3px_8px_rgba(16,185,129,0.16)] dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-400 dark:shadow-none`}
        title="Microsoft Excel Spreadsheet"
        aria-hidden="true"
      >
        <FileSpreadsheet className={iconClasses} strokeWidth={2} />
      </div>
    );
  }

  if (category === 'word') {
    return (
      <div
        className={`${containerClasses} flex shrink-0 items-center justify-center border border-sky-200/80 bg-sky-50 text-[#007FFF] shadow-[-2px_-2px_6px_#FFFFFF,2px_3px_8px_rgba(0,127,255,0.16)] dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-400 dark:shadow-none`}
        title="Microsoft Word Document"
        aria-hidden="true"
      >
        <FileText className={iconClasses} strokeWidth={2} />
      </div>
    );
  }

  return (
    <div
      className={`${containerClasses} flex shrink-0 items-center justify-center border border-red-200/80 bg-red-50 text-[#EF4444] shadow-[-2px_-2px_6px_#FFFFFF,2px_3px_8px_rgba(239,68,68,0.16)] dark:border-red-800/70 dark:bg-red-950/60 dark:text-red-400 dark:shadow-none`}
      title="PDF Document"
      aria-hidden="true"
    >
      <FileType2 className={iconClasses} strokeWidth={2} />
    </div>
  );
}
