'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Crosshair } from 'lucide-react';
import { sanitizePlainText } from '../lib/sanitize';

interface MapPickerProps {
  currentLocation: string;
  onLocationSelect: (locationText: string, coords?: { lat: number; lng: number }) => void;
  onGpsSuccess?: (msg: string) => void;
  onGpsError?: (msg: string) => void;
}

interface KarachiZone {
  name: string;
  landmark: string;
  lat: number;
  lng: number;
}

const KARACHI_ZONES: KarachiZone[] = [
  {
    name: 'Gulshan-e-Iqbal',
    landmark: 'University Road near Disco Bakery, Block 13-D, Gulshan-e-Iqbal',
    lat: 24.9184,
    lng: 67.0973,
  },
  {
    name: 'Clifton',
    landmark: 'Clifton Block 4 near Boat Basin, Karachi',
    lat: 24.8138,
    lng: 67.0299,
  },
  {
    name: 'DHA Phase 6',
    landmark: 'Khayaban-e-Ittehad, DHA Phase 6, Karachi',
    lat: 24.8045,
    lng: 67.0642,
  },
  {
    name: 'Saddar',
    landmark: 'Preedy Street near Empress Market, Saddar, Karachi',
    lat: 24.8582,
    lng: 67.0254,
  },
  {
    name: 'North Nazimabad',
    landmark: 'Block H near Five Star Chowrangi, North Nazimabad',
    lat: 24.9452,
    lng: 67.0421,
  },
  {
    name: 'Shahrah-e-Faisal',
    landmark: 'Nursery Flyover, Main Shahrah-e-Faisal, Karachi',
    lat: 24.8647,
    lng: 67.0695,
  },
  {
    name: 'Korangi',
    landmark: 'Main Korangi Crossing near Indus Hospital, Karachi',
    lat: 24.8341,
    lng: 67.1265,
  },
  {
    name: 'F.B. Area',
    landmark: 'Block 14 Dastagir near Water Pump Chowrangi, Karachi',
    lat: 24.9256,
    lng: 67.0652,
  },
];

type LeafletModule = typeof import('leaflet');

export const MapPicker: React.FC<MapPickerProps> = ({
  onLocationSelect,
  onGpsSuccess,
  onGpsError,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import('leaflet').Map | null>(null);
  const markerRef = useRef<import('leaflet').Marker | null>(null);
  const leafletRef = useRef<LeafletModule | null>(null);

  const [isLocating, setIsLocating] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number }>({
    lat: 24.9184,
    lng: 67.0973,
  });
  const [selectedLabel, setSelectedLabel] = useState<string>('Gulshan-e-Iqbal');

  const reverseGeocode = async (lat: number, lng: number): Promise<string | null> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17`,
        { headers: { Accept: 'application/json' } }
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { display_name?: string };
      if (!data.display_name) return null;
      const parts = data.display_name.split(',').slice(0, 4).map((s) => s.trim());
      return sanitizePlainText(parts.join(', '), 220, false) || null;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    let cancelled = false;

    const initMap = async () => {
      if (!mapContainerRef.current || mapInstanceRef.current) return;

      // Load Leaflet CSS from CDN once for zero bundler CSS issues
      if (!document.getElementById('leaflet-cdn-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-cdn-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      const L = await import('leaflet');
      if (cancelled || !mapContainerRef.current) return;
      leafletRef.current = L;

      const pinIcon = L.divIcon({
        className: 'mcms-leaflet-pin',
        html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:linear-gradient(135deg,#047857,#059669);border:2.5px solid #f59e0b;box-shadow:0 6px 16px rgba(4,120,87,0.4);display:flex;align-items:center;justify-content:center;"><span style="width:9px;height:9px;border-radius:50%;background:#ffffff;transform:rotate(45deg);display:block;"></span></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
      });

      const map = L.map(mapContainerRef.current, {
        center: [24.892, 67.065],
        zoom: 12,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const marker = L.marker([24.9184, 67.0973], { icon: pinIcon }).addTo(map);
      markerRef.current = marker;
      mapInstanceRef.current = map;

      map.on('click', async (ev: import('leaflet').LeafletMouseEvent) => {
        const lat = Number(ev.latlng.lat.toFixed(4));
        const lng = Number(ev.latlng.lng.toFixed(4));
        marker.setLatLng([lat, lng]);
        setSelectedCoords({ lat, lng });

        const coordLabel = `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
        setSelectedLabel(coordLabel);

        const resolved = await reverseGeocode(lat, lng);
        const finalText = resolved || `Karachi (${coordLabel})`;
        setSelectedLabel(resolved ? resolved.split(',')[0] : coordLabel);
        onLocationSelect(finalText, { lat, lng });
      });
    };

    initMap();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectZone = (zone: KarachiZone) => {
    setSelectedCoords({ lat: zone.lat, lng: zone.lng });
    setSelectedLabel(zone.name);
    onLocationSelect(zone.landmark, { lat: zone.lat, lng: zone.lng });

    if (mapInstanceRef.current && markerRef.current) {
      markerRef.current.setLatLng([zone.lat, zone.lng]);
      mapInstanceRef.current.flyTo([zone.lat, zone.lng], 14, { duration: 0.7 });
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      onGpsError?.('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        setSelectedCoords({ lat, lng });

        if (mapInstanceRef.current && markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapInstanceRef.current.flyTo([lat, lng], 15, { duration: 0.8 });
        }

        const resolved = await reverseGeocode(lat, lng);
        const locationText = resolved || `GPS Pin (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E)`;
        setSelectedLabel(resolved ? resolved.split(',')[0] : 'GPS Location');
        onLocationSelect(locationText, { lat, lng });
        onGpsSuccess?.(`Pinned current location (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        onGpsError?.('Could not access GPS. Please click the map or pick an area below.');
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  return (
    <div className="map-picker-container glass-subpanel">
      <div className="map-picker-header">
        <div className="map-picker-title-group">
          <MapPin size={15} color="#047857" strokeWidth={2.4} />
          <span className="map-picker-title">Pin Incident Location</span>
        </div>
        <button
          type="button"
          className="btn-gps-locate"
          onClick={handleUseGps}
          disabled={isLocating}
        >
          <Navigation size={13} strokeWidth={2.2} />
          <span>{isLocating ? 'Locating...' : 'Use My GPS'}</span>
        </button>
      </div>

      <div ref={mapContainerRef} className="leaflet-map-frame" aria-label="Interactive Karachi Map" />

      <div className="map-coords-bar">
        <span className="map-coord-item">
          <Crosshair size={12} color="#047857" />
          <strong>{selectedLabel}</strong>
        </span>
        <span className="map-coord-mono">
          {selectedCoords.lat.toFixed(4)}° N, {selectedCoords.lng.toFixed(4)}° E
        </span>
      </div>

      <div className="map-hotspots-row">
        {KARACHI_ZONES.map((zone) => (
          <button
            key={zone.name}
            type="button"
            className={`map-hotspot-chip ${selectedLabel === zone.name ? 'active' : ''}`}
            onClick={() => handleSelectZone(zone)}
          >
            {zone.name}
          </button>
        ))}
      </div>
    </div>
  );
};
