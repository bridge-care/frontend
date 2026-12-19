import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface CursorPaginationConfig {
  hasMore: boolean;
  hasPrev: boolean;
  isLoading?: boolean;
  onNext: () => void;
  onPrev: () => void;
}

interface DataTablePaginationProps {
  totalItems: number;
  currentPage: number;
  pageSize: number;
  onPageChange?: (page: number) => void;
  cursorPagination?: CursorPaginationConfig;
}

export function DataTablePagination({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  cursorPagination,
}: DataTablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  if (cursorPagination) {
    if (!cursorPagination.hasPrev && !cursorPagination.hasMore) {
      return null;
    }
    return (
      <div className="h-12 px-4 border-t border-surface-border bg-surface-bg flex items-center justify-between text-xs text-text-muted">
        <span>Navigasi riwayat bertahap</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Muat data sebelumnya"
            disabled={!cursorPagination.hasPrev || cursorPagination.isLoading}
            onClick={cursorPagination.onPrev}
            className="px-2.5 py-1 rounded border border-surface-border bg-surface-card disabled:opacity-40 inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Sebelumnya
          </button>
          <button
            type="button"
            aria-label="Muat data berikutnya"
            disabled={!cursorPagination.hasMore || cursorPagination.isLoading}
            onClick={cursorPagination.onNext}
            className="px-2.5 py-1 rounded border border-surface-border bg-surface-card disabled:opacity-40 inline-flex items-center gap-1"
          >
            Berikutnya
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (totalItems <= pageSize || !onPageChange) {
    return null;
  }

  return (
    <div className="h-12 px-4 border-t border-surface-border bg-surface-bg flex items-center justify-between text-xs text-text-muted">
      <span>
        Halaman {currentPage} dari {totalPages} ({totalItems} total)
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="p-1.5 rounded border border-surface-border bg-surface-card disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Halaman berikutnya"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="p-1.5 rounded border border-surface-border bg-surface-card disabled:opacity-40"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
