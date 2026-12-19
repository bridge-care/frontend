import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AmbulanceMap } from './components/AmbulanceMap';

const {
  mockRemove,
  mockOn,
  mockDivIcon,
  mockBindPopup,
  mockMarker,
  mockPolygon,
  mockTileLayer,
  mockLayerGroup,
  mockMap,
} = vi.hoisted(() => {
  const mockRemove = vi.fn();
  const mockSetView = vi.fn().mockReturnThis();
  const mockFitBounds = vi.fn();
  const mockClearLayers = vi.fn();
  const mockBindPopup = vi.fn().mockReturnThis();
  const mockAddTo = vi.fn().mockReturnThis();
  const mockOn = vi.fn();
  const mockOff = vi.fn();
  const mockDivIcon = vi.fn((opts: { html: string }) => ({ options: opts }));
  const mockMarker = vi.fn(() => ({
    bindPopup: mockBindPopup,
    addTo: mockAddTo,
  }));
  const mockPolygon = vi.fn(() => ({
    addTo: mockAddTo,
    getBounds: vi.fn(() => ({})),
  }));
  const mockTileLayer = vi.fn(() => ({ addTo: mockAddTo }));
  const mockLayerGroup = vi.fn(() => ({
    addTo: mockAddTo,
    clearLayers: mockClearLayers,
  }));
  const mockMap = vi.fn(() => ({
    setView: mockSetView,
    fitBounds: mockFitBounds,
    remove: mockRemove,
    on: mockOn,
    off: mockOff,
  }));
  return {
    mockRemove,
    mockOn,
    mockDivIcon,
    mockBindPopup,
    mockMarker,
    mockPolygon,
    mockTileLayer,
    mockLayerGroup,
    mockMap,
  };
});

vi.mock('leaflet', () => ({
  default: {
    map: mockMap,
    tileLayer: mockTileLayer,
    polygon: mockPolygon,
    layerGroup: mockLayerGroup,
    marker: mockMarker,
    divIcon: mockDivIcon,
  },
}));

vi.mock('leaflet/dist/leaflet.css', () => ({}));

describe('AmbulanceMap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merender poligon, marker, ETA, meng-escape HTML label, dan memanggil map.remove saat unmount', () => {
    const onMapClick = vi.fn();
    const { unmount } = render(
      <AmbulanceMap
        pickupLocation={{ latitude: -6.21, longitude: 106.84, label: 'Titik Jemput' }}
        hospitalLocation={{ latitude: -6.19, longitude: 106.85, label: 'RSCM' }}
        fleets={[
          {
            id: 'f-1',
            label: '<img src=x onerror=alert(1)> B 1234',
            latitude: -6.2,
            longitude: 106.83,
            status: 'DISPATCHED',
          },
        ]}
        etaMinutes={6}
        activeStatus="EN_ROUTE_PICKUP"
        activePlateNumber="B 1234 BC"
        onMapClick={onMapClick}
      />
    );

    expect(mockMap).toHaveBeenCalledTimes(1);
    expect(mockTileLayer).toHaveBeenCalledTimes(1);
    expect(mockPolygon).toHaveBeenCalledTimes(1);
    expect(mockMarker).toHaveBeenCalledTimes(3);
    expect(screen.getByText(/Estimasi Tiba: 6 Menit/i)).toBeInTheDocument();
    expect(screen.getByText(/Unit: B 1234 BC/i)).toBeInTheDocument();

    const escapedCall = mockDivIcon.mock.calls.find(([arg]) =>
      arg.html.includes('B 1234')
    );
    expect(escapedCall?.[0].html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(escapedCall?.[0].html).not.toContain('<img');

    expect(mockBindPopup).toHaveBeenCalledTimes(3);
    for (const [arg] of mockBindPopup.mock.calls) {
      expect(arg).toBeInstanceOf(HTMLElement);
      expect((arg as HTMLElement).children).toHaveLength(0);
    }
    const fleetPopupEl = mockBindPopup.mock.calls[2][0] as HTMLElement;
    expect(fleetPopupEl.textContent).toContain('<img src=x onerror=alert(1)> B 1234');

    const clickCall = mockOn.mock.calls.find(([eventName]) => eventName === 'click');
    expect(clickCall).toBeDefined();
    clickCall?.[1]({ latlng: { lat: -6.205, lng: 106.842 } });
    expect(onMapClick).toHaveBeenCalledWith(-6.205, 106.842);

    unmount();
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });

  it('tidak menampilkan lencana ETA saat nilai null', () => {
    const { unmount } = render(<AmbulanceMap etaMinutes={null} />);
    expect(screen.queryByText(/menit/)).not.toBeInTheDocument();
    unmount();
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });
});
