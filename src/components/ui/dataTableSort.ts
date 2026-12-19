export interface SortableColumnSpec<T> {
  accessorKey?: keyof T;
  sortValue?: (item: T) => string | number;
}

export function sortTableRows<T>(
  data: T[],
  col: SortableColumnSpec<T> | undefined,
  direction: 'asc' | 'desc' | undefined
): T[] {
  if (!col || !direction || (!col.sortValue && !col.accessorKey)) {
    return data;
  }
  const getVal = (item: T): string | number => {
    if (col.sortValue) return col.sortValue(item);
    if (col.accessorKey) {
      const raw = item[col.accessorKey];
      return typeof raw === 'number' ? raw : String(raw ?? '');
    }
    return '';
  };
  return [...data].sort((a, b) => {
    const valA = getVal(a);
    const valB = getVal(b);
    const cmp =
      typeof valA === 'number' && typeof valB === 'number'
        ? valA - valB
        : String(valA).localeCompare(String(valB), 'id');
    return direction === 'asc' ? cmp : -cmp;
  });
}
