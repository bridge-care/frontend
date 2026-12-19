export const DEFAULT_MAP_CENTER: [number, number] = [-6.2088, 106.8456];

const FALLBACK_DKI_POLYGON: [number, number][] = [
  [-6.3, 106.75],
  [-6.3, 106.9],
  [-6.15, 106.9],
  [-6.15, 106.75],
];

function resolveCoveragePolygon(): [number, number][] {
  const raw = import.meta.env.VITE_AMBULANCE_COVERAGE_POLYGON;
  if (!raw || typeof raw !== 'string') {
    return FALLBACK_DKI_POLYGON;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (
      Array.isArray(parsed) &&
      parsed.length >= 3 &&
      parsed.every(
        (pt) =>
          Array.isArray(pt) &&
          pt.length === 2 &&
          typeof pt[0] === 'number' &&
          typeof pt[1] === 'number'
      )
    ) {
      return parsed as [number, number][];
    }
  } catch {
    return FALLBACK_DKI_POLYGON;
  }
  return FALLBACK_DKI_POLYGON;
}

export const DEFAULT_DKI_SERVICE_POLYGON = resolveCoveragePolygon();

export const JAKARTA_SIMULATOR_ROUTE: [number, number][] = [
  [-6.2241, 106.8095],
  [-6.2182, 106.8204],
  [-6.2115, 106.8312],
  [-6.2044, 106.8398],
  [-6.1976, 106.8469],
];

export function isPointInPolygon(
  lat: number,
  lng: number,
  polygon: [number, number][] = DEFAULT_DKI_SERVICE_POLYGON
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const intersect =
      yi > lng !== yj > lng &&
      lat < ((xj - xi) * (lng - yi)) / (yj - yi || Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
