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
  { id: '1', name: 'Andi', role: 'Perawat' },
  { id: '2', name: 'Bambang', role: 'Dokter' },
];

const testColumns: ColumnDef<TestItem>[] = [
  { header: 'Nama', accessorKey: 'name' },
  { header: 'Peran', accessorKey: 'role' },
];

describe('DataTable Component', () => {
  it('renders table headers and rows', () => {
    render(<DataTable data={testData} columns={testColumns} />);
    expect(screen.getByText('Nama')).toBeInTheDocument();
    expect(screen.getByText('Andi')).toBeInTheDocument();
    expect(screen.getByText('Bambang')).toBeInTheDocument();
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
    expect(handleRowClick).toHaveBeenCalledWith(testData[0]);
  });
});
