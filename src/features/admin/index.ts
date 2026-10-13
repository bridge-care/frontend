export interface AuditLedgerItem {
  id: string;
  orderId: string;
  amount: number;
  entryType: 'PAYMENT' | 'REFUND';
  createdAt: string;
}
