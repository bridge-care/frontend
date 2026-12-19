import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/apiClient';
import {
  AmbulanceTrackingRouteView,
  ConsultationRoomRouteView,
  ConsultationSummaryRouteView,
  PrescriptionRouteView,
} from './RouteViews';

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>();
  return {
    ...actual,
    apiClient: {
      ...actual.apiClient,
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

function renderRoute(path: string, routePattern: string, element: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={routePattern} element={element} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('RouteViews UUID guard', () => {
  it('merender NotFoundPage tanpa memanggil API untuk parameter :id non-UUID', () => {
    const cases: [string, string, React.ReactElement][] = [
      [
        '/consultation/bukan-uuid/room',
        '/consultation/:id/room',
        <ConsultationRoomRouteView />,
      ],
      [
        '/consultation/..%2Fadmin/summary',
        '/consultation/:id/summary',
        <ConsultationSummaryRouteView />,
      ],
      [
        '/consultation/invalid-id/prescription',
        '/consultation/:id/prescription',
        <PrescriptionRouteView />,
      ],
      [
        '/ambulance/tracking/invalid-id',
        '/ambulance/tracking/:id',
        <AmbulanceTrackingRouteView />,
      ],
    ];

    for (const [path, pattern, element] of cases) {
      const view = renderRoute(path, pattern, element);
      expect(screen.getByText(/404|tidak ditemukan/i)).toBeInTheDocument();
      view.unmount();
    }
    expect(apiClient.get).not.toHaveBeenCalled();
    expect(apiClient.post).not.toHaveBeenCalled();
  });
});
