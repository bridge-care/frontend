export const wholeRupiahMessage = 'Masukkan tarif dalam rupiah bulat, minimal Rp1.';

export function parseWholeRupiah(value: string): number | null {
  const amount = Number(value);
  return /^\d+$/.test(value.trim()) && Number.isSafeInteger(amount) && amount > 0
    ? amount
    : null;
}
