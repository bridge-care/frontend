import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { DataTable, type ColumnDef } from './DataTable';

interface TestItem {
  id: string;
  name: string;
  role: string;
}

const testData: TestItem[] = [
  { id: '1', name: 'Bambang', role: 'Dokter' },
  { id: '2', name: 'Andi', role: 'Perawat' },
];

const testColumns: ColumnDef<TestItem>[] = [
  { header: 'Nama', accessorKey: 'name', sortable: true },
  { header: 'Peran', accessorKey: 'role' },
];

describe('DataTable Component', () => {
  it('renders table headers and rows', () => {
    render(<DataTable data={testData} columns={testColumns} />);
    expect(screen.getByText('Nama')).toBeInTheDocument();
    expect(screen.getByText('Andi')).toBeInTheDocument();
    expect(screen.getByText('Bambang')).toBeInTheDocument();
  });

  it('sorts rows ascending and descending when sortable header clicked', async () => {
    render(<DataTable data={testData} columns={testColumns} />);
    const sortBtn = screen.getByRole('button', { name: /urutkan berdasarkan nama/i });
    await userEvent.click(sortBtn);

    const rowsAsc = screen.getAllByRole('row');
    expect(rowsAsc[1]).toHaveTextContent('Andi');

    await userEvent.click(sortBtn);
    const rowsDesc = screen.getAllByRole('row');
    expect(rowsDesc[1]).toHaveTextContent('Bambang');
  });

  it('renders empty state when data is empty', () => {
    render(<DataTable data={[]} columns={testColumns} emptyMessage="Kosong" />);
    expect(screen.getByText('Kosong')).toBeInTheDocument();
  });

  it('triggers onRowClick when row is clicked', async () => {
    const handleRowClick = vi.fn();
    render(
      <DataTable data={testData} columns={testColumns} onRowClick={handleRowClick} />
    );
    await userEvent.click(screen.getByText('Andi'));
    expect(handleRowClick).toHaveBeenCalledWith(testData[1]);
  });

  it('renders accessible pagination and cursor pagination controls', async () => {
    const onNext = vi.fn();
    const onPrev = vi.fn();
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        cursorPagination={{ hasMore: true, hasPrev: true, onNext, onPrev }}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: /muat data berikutnya/i }));
    await userEvent.click(screen.getByRole('button', { name: /muat data sebelumnya/i }));
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onPrev).toHaveBeenCalledTimes(1);
  });

  it('renders numbered pagination controls and invokes onPageChange', async () => {
    const onPageChange = vi.fn();
    render(
      <DataTable
        data={testData}
        columns={testColumns}
        totalItems={30}
        currentPage={2}
        pageSize={10}
        onPageChange={onPageChange}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: /sebelumnya/i }));
    await userEvent.click(screen.getByRole('button', { name: /berikutnya/i }));
    expect(onPageChange).toHaveBeenCalledWith(1);
    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});
