export * from './ServiceCatalogPage';
export * from './ProviderDirectory';
export * from './SlotBookingWizard';

export interface BookingItem {
  id: string;
  booking_code?: string;
  providerId?: string;
  providerName?: string;
  serviceName?: string;
  startTime?: string;
  endTime?: string;
  status: string;
  totalAmount?: number;
  total_price?: number;
}
