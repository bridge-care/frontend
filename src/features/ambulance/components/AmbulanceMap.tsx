import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_DKI_SERVICE_POLYGON, DEFAULT_MAP_CENTER } from '../constants';

export interface MapFleetMarker {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  status?: string;
}

interface AmbulanceMapProps {
  center?: [number, number];
  zoom?: number;
  pickupLocation?: { latitude: number; longitude: number; label?: string } | null;
  hospitalLocation?: { latitude: number; longitude: number; label?: string } | null;
  fleets?: MapFleetMarker[];
  coveragePolygon?: [number, number][];
  etaMinutes?: number | null;
  activeStatus?: string;
  activePlateNumber?: string;
  onMapClick?: (lat: number, lng: number) => void;
  heightClassName?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createSafePopupElement(text: string): HTMLElement {
  const el = document.createElement('span');
  el.textContent = text;
  return el;
}

function createPinIcon(text: string, bgHex: string): L.DivIcon {
  const safeText = escapeHtml(text);
  return L.divIcon({
    className: 'bridgecare-map-pin',
    html: `<div style="background:${bgHex};color:#fff;padding:2px 6px;border-radius:9999px;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);">${safeText}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function AmbulanceMap({
  center = DEFAULT_MAP_CENTER,
  zoom = 12,
  pickupLocation,
  hospitalLocation,
  fleets = [],
  coveragePolygon = DEFAULT_DKI_SERVICE_POLYGON,
  etaMinutes,
  activeStatus,
  activePlateNumber,
  onMapClick,
  heightClassName = 'h-80',
}: AmbulanceMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const initialCenterRef = useRef(center);
  const initialZoomRef = useRef(zoom);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  });

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: initialCenterRef.current,
      zoom: initialZoomRef.current,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      onMapClickRef.current?.(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (coveragePolygon.length >= 3) {
      L.polygon(coveragePolygon, {
        color: '#0284c7',
        weight: 2,
        fillOpacity: 0.08,
      }).addTo(group);
    }

    if (pickupLocation) {
      const marker = L.marker([pickupLocation.latitude, pickupLocation.longitude], {
        icon: createPinIcon('Jemput', '#dc2626'),
      });
      marker.bindPopup(
        createSafePopupElement(pickupLocation.label || 'Titik Jemput Pasien')
      );
      marker.addTo(group);
    }

    if (hospitalLocation) {
      const marker = L.marker([hospitalLocation.latitude, hospitalLocation.longitude], {
        icon: createPinIcon('RS', '#059669'),
      });
      marker.bindPopup(
        createSafePopupElement(hospitalLocation.label || 'Rumah Sakit Tujuan')
      );
      marker.addTo(group);
    }

    for (const fleet of fleets) {
      const marker = L.marker([fleet.latitude, fleet.longitude], {
        icon: createPinIcon(fleet.label, '#0f172a'),
      });
      marker.bindPopup(
        createSafePopupElement(
          `${fleet.label}${fleet.status ? ` (${fleet.status})` : ''}`
        )
      );
      marker.addTo(group);
    }
  }, [coveragePolygon, fleets, hospitalLocation, pickupLocation]);

  return (
    <div className="relative rounded-card overflow-hidden border border-surface-border bg-surface-muted">
      <div
        ref={containerRef}
        aria-label="Peta navigasi dan pelacakan ambulans"
        className={`w-full ${heightClassName}`}
      />

      {(etaMinutes !== undefined && etaMinutes !== null) || activeStatus ? (
        <div className="absolute top-3 right-3 z-[400] bg-surface-card/95 border border-surface-border rounded-control px-3 py-2 shadow-sm text-xs space-y-0.5">
          {activePlateNumber && (
            <div className="font-mono font-bold text-text-main">
              Unit: {activePlateNumber}
            </div>
          )}
          {activeStatus && <div className="text-text-muted">Status: {activeStatus}</div>}
          {etaMinutes !== undefined && etaMinutes !== null && (
            <div className="font-semibold text-primary-700">
              Estimasi Tiba: {etaMinutes} Menit
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
