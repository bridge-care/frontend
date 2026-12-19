import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { DataTablePagination, type CursorPaginationConfig } from './DataTablePagination';
import { sortTableRows } from './dataTableSort';
import { EmptyState } from './EmptyState';
import { Skeleton } from './Skeleton';

export type { CursorPaginationConfig };

export interface ColumnDef<T> {
  header: string;
  accessorKey?: keyof T;
  cell?: (item: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  width?: string;
  sortable?: boolean;
  sortValue?: (item: T) => string | number;
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  isLoading?: boolean;
  totalItems?: number;
  currentPage?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  cursorPagination?: CursorPaginationConfig;
  emptyMessage?: string;
  onRowClick?: (item: T) => void;
  ariaLabel?: string;
}

function getAlignmentClass(align?: 'left' | 'center' | 'right'): string {
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  return 'text-left';
}

export function DataTable<T extends { id?: string | number }>({
  data,
  columns,
  isLoading = false,
  totalItems = 0,
  currentPage = 1,
  pageSize = 10,
  onPageChange,
  cursorPagination,
  emptyMessage = 'Tidak ada data ditemukan',
  onRowClick,
  ariaLabel = 'Tabel data',
}: DataTableProps<T>) {
  const [sortState, setSortState] = useState<{
    columnIndex: number;
    direction: 'asc' | 'desc';
  } | null>(null);

  const sortedData = useMemo(
    () =>
      sortTableRows(
        data,
        sortState ? columns[sortState.columnIndex] : undefined,
        sortState?.direction
      ),
    [columns, data, sortState]
  );

  const toggleSort = (columnIndex: number) => {
    setSortState((prev) => {
      if (!prev || prev.columnIndex !== columnIndex) {
        return { columnIndex, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { columnIndex, direction: 'desc' };
      }
      return null;
    });
  };

  if (isLoading) {
    return (
      <div className="w-full bg-surface-card rounded-container border border-surface-border overflow-hidden">
        <div className="h-11 bg-surface-muted border-b border-surface-border px-4 flex items-center">
          <Skeleton className="h-4 w-1/3" />
        </div>
        <div className="p-4 space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return <EmptyState title={emptyMessage} />;
  }

  return (
    <div className="w-full bg-surface-card rounded-container border border-surface-border overflow-hidden shadow-sm flex flex-col">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse" aria-label={ariaLabel}>
          <thead>
            <tr className="bg-surface-muted border-b border-surface-border h-11">
              {columns.map((col, idx) => {
                const isSortable = Boolean(
                  col.sortable && (col.accessorKey || col.sortValue)
                );
                const isActive = sortState?.columnIndex === idx;
                const ariaSort = isSortable
                  ? isActive
                    ? sortState?.direction === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                  : undefined;
                return (
                  <th
                    key={idx}
                    scope="col"
                    aria-sort={ariaSort}
                    style={{ width: col.width }}
                    className={`px-4 text-xs font-semibold text-text-main ${getAlignmentClass(col.align)}`}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(idx)}
                        aria-label={`Urutkan berdasarkan ${col.header}`}
                        className="inline-flex items-center gap-1.5 hover:text-primary-600 focus:outline-none focus:underline"
                      >
                        <span>{col.header}</span>
                        {isActive ? (
                          sortState?.direction === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown
                            className="w-3.5 h-3.5 text-text-muted"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sortedData.map((item, rowIdx) => (
              <tr
                key={item.id ?? rowIdx}
                onClick={() => onRowClick && onRowClick(item)}
                className={`h-[52px] border-b border-surface-border text-sm text-text-main transition-colors ${
                  onRowClick
                    ? 'cursor-pointer hover:bg-surface-bg'
                    : 'hover:bg-surface-bg/60'
                }`}
              >
                {columns.map((col, colIdx) => (
                  <td key={colIdx} className={`px-4 ${getAlignmentClass(col.align)}`}>
                    {col.cell
                      ? col.cell(item)
                      : col.accessorKey
                        ? String(item[col.accessorKey] ?? '')
                        : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DataTablePagination
        totalItems={totalItems}
        currentPage={currentPage}
        pageSize={pageSize}
        onPageChange={onPageChange}
        cursorPagination={cursorPagination}
      />
    </div>
  );
}
