import React, { useCallback, useRef, useState, useEffect } from 'react';
import { GoogleMap as GMap, useJsApiLoader, Marker, Polyline } from '@react-google-maps/api';
import { Loader2, MapPinOff, KeyRound, Navigation } from 'lucide-react';

// ─── Dark-theme map styling (matches the app's navy aesthetic) ───────────────
const DARK_MAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#0d1b2a' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0d1b2a' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#5a7a9a' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#8eaec4' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#5a7a9a' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#0f2b1a' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#3a7d5e' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#162a3e' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#0e1f30' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#1b3a54' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#0e2a40' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#6e9ab8' }],
  },
  {
    featureType: 'transit',
    elementType: 'geometry',
    stylers: [{ color: '#122235' }],
  },
  {
    featureType: 'transit.station',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#5a7a9a' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#061220' }],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#2a5478' }],
  },
];

// ─── Default map options ─────────────────────────────────────────────────────
const DEFAULT_OPTIONS = {
  disableDefaultUI: false,
  zoomControl: true,
  mapTypeControl: false,
  streetViewControl: false,
  fullscreenControl: true,
  styles: DARK_MAP_STYLES,
  gestureHandling: 'greedy',
  clickableIcons: true,
};

const DEFAULT_ZOOM = 15;

// ─── Inline SVG data-URI for the user location marker ────────────────────────
// A pulsing blue dot with outer ring, encoded as SVG so no external assets are needed.
const USER_MARKER_SVG = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
  <circle cx="14" cy="14" r="13" fill="#00b0ff" fill-opacity="0.18" stroke="#00b0ff" stroke-width="1.5" stroke-opacity="0.5"/>
  <circle cx="14" cy="14" r="7" fill="#00b0ff" stroke="#ffffff" stroke-width="2.5"/>
</svg>
`)}`;

/**
 * Reusable Google Maps component.
 *
 * Props:
 *  - coords          {Object|null}  { lat, lng } — user's GPS position (or null while loading)
 *  - locationLoading {boolean}      true while GPS is being acquired
 *  - locationError   {string}       non-empty when GPS failed
 *  - places          {Array}        array of place objects to show as markers (optional)
 *  - selectedPlace   {Object|null}  currently highlighted place (optional)
 *  - onPlaceSelect   {Function}     callback when a place marker is clicked (optional)
 *  - className       {string}       additional CSS classes for the wrapper div
 */
export default function GoogleMapView({
  coords,
  locationLoading = false,
  locationError = '',
  places = [],
  selectedPlace = null,
  onPlaceSelect = () => {},
  routePoints = [],
  className = '',
}) {
  const mapRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // ── Load the Maps JavaScript API via env-var key ──────────────────────────
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const isMissingKey = !apiKey || apiKey === 'your_google_maps_api_key_here';

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: apiKey,
    id: 'wanderai-google-map',
  });

  // ── Map instance callbacks ────────────────────────────────────────────────
  const onMapLoad = useCallback((map) => {
    mapRef.current = map;
    setMapLoaded(true);
  }, []);

  const onMapUnmount = useCallback(() => {
    mapRef.current = null;
    setMapLoaded(false);
  }, []);

  // ── Route Bounds Effect ───────────────────────────────────────────────────
  useEffect(() => {
    if (mapLoaded && mapRef.current && routePoints && routePoints.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      routePoints.forEach(point => bounds.extend(point));
      mapRef.current.fitBounds(bounds);
    }
  }, [routePoints, mapLoaded]);

  // ── Re-center helper (used by the re-center button) ───────────────────────
  const recenterMap = useCallback(() => {
    if (mapRef.current && coords) {
      mapRef.current.panTo({ lat: coords.lat, lng: coords.lng });
      mapRef.current.setZoom(DEFAULT_ZOOM);
    }
  }, [coords]);

  // ── Category → marker color mapping ───────────────────────────────────────
  const categoryColors = {
    attraction: '#f59e0b', // amber
    restaurant: '#ef4444', // red
    hospital:   '#10b981', // green
    police:     '#3b82f6', // blue
  };

  const makePlaceMarkerIcon = (category) => {
    const color = categoryColors[category] || '#a855f7';
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
  <path d="M16 0C7.16 0 0 7.16 0 16c0 12 16 26 16 26s16-14 16-26C32 7.16 24.84 0 16 0z" fill="${color}" stroke="#ffffff" stroke-width="1.5"/>
  <circle cx="16" cy="15" r="6" fill="#ffffff" fill-opacity="0.9"/>
</svg>
    `)}`;
  };

  // ── Render: Missing API key state ─────────────────────────────────────────
  if (isMissingKey) {
    return (
      <div className={`relative w-full h-full rounded-3xl overflow-hidden border border-slate-800/40 shadow-glass ${className}`}>
        <div className="absolute inset-0 bg-travel-navyDark flex flex-col items-center justify-center text-center p-6 space-y-4">
          <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]" />
          <div className="z-10 space-y-3 flex flex-col items-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              <KeyRound className="w-7 h-7 text-amber-400" />
            </div>
            <h4 className="font-bold text-sm text-white">Google Maps API Key Required</h4>
            <p className="text-xs text-slate-450 max-w-xs mx-auto leading-relaxed">
              Add your API key to <code className="px-1.5 py-0.5 rounded bg-slate-800 text-travel-sky text-[10px] font-mono">frontend/.env</code> as
              <code className="px-1.5 py-0.5 rounded bg-slate-800 text-travel-sky text-[10px] font-mono ml-1">VITE_GOOGLE_MAPS_API_KEY</code>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── Render: Google Maps JS API still loading ──────────────────────────────
  if (!isLoaded) {
    return (
      <div className={`relative w-full h-full rounded-3xl overflow-hidden border border-slate-800/40 shadow-glass ${className}`}>
        <div className="absolute inset-0 bg-travel-navyDark flex flex-col items-center justify-center text-center p-6 space-y-3">
          <Loader2 className="w-10 h-10 text-travel-sky animate-spin" />
          <p className="text-xs text-slate-400 font-semibold">Loading Google Maps…</p>
        </div>
      </div>
    );
  }

  // ── Render: Google Maps JS API failed to load ─────────────────────────────
  if (loadError) {
    return (
      <div className={`relative w-full h-full rounded-3xl overflow-hidden border border-slate-800/40 shadow-glass ${className}`}>
        <div className="absolute inset-0 bg-travel-navyDark flex flex-col items-center justify-center text-center p-6 space-y-3">
          <MapPinOff className="w-10 h-10 text-rose-400/60" />
          <h4 className="font-bold text-sm text-white">Map Failed to Load</h4>
          <p className="text-xs text-slate-450 max-w-xs mx-auto leading-relaxed">
            {loadError.message || 'Could not load Google Maps. Check your API key and network connection.'}
          </p>
        </div>
      </div>
    );
  }

  // ── Render: GPS still detecting ───────────────────────────────────────────
  if (locationLoading) {
    return (
      <div className={`relative w-full h-full rounded-3xl overflow-hidden border border-slate-800/40 shadow-glass ${className}`}>
        <div className="absolute inset-0 bg-travel-navyDark flex flex-col items-center justify-center text-center p-6 space-y-3">
          <Loader2 className="w-12 h-12 text-travel-sky animate-spin" />
          <p className="text-sm text-slate-400 font-semibold">Detecting your location…</p>
        </div>
      </div>
    );
  }

  // ── Render: GPS permission denied / unavailable ───────────────────────────
  if (locationError || !coords) {
    return (
      <div className={`relative w-full h-full rounded-3xl overflow-hidden border border-slate-800/40 shadow-glass ${className}`}>
        <div className="absolute inset-0 bg-travel-navyDark flex flex-col items-center justify-center text-center p-6 space-y-3">
          <MapPinOff className="w-12 h-12 text-rose-400/60" />
          <h4 className="font-bold text-sm text-white">Location Access Required</h4>
          <p className="text-xs text-slate-450 max-w-xs mx-auto leading-relaxed">
            {locationError || 'Please allow location access in your browser to see your position on the map.'}
          </p>
        </div>
      </div>
    );
  }

  // ── Render: Full interactive map ──────────────────────────────────────────
  let center = { lat: coords.lat, lng: coords.lng };
  if (selectedPlace?.coordinates) {
    const sLat = selectedPlace.coordinates.latitude ?? selectedPlace.coordinates[1];
    const sLng = selectedPlace.coordinates.longitude ?? selectedPlace.coordinates[0];
    if (sLat != null && sLng != null) {
      center = { lat: sLat, lng: sLng };
    }
  }

  return (
    <div className={`relative w-full h-full rounded-3xl overflow-hidden border border-slate-800/40 shadow-glass ${className}`}>
      <GMap
        mapContainerClassName="w-full h-full"
        center={center}
        zoom={DEFAULT_ZOOM}
        options={DEFAULT_OPTIONS}
        onLoad={onMapLoad}
        onUnmount={onMapUnmount}
      >
        {/* ── User location marker ─────────────────────────────────── */}
        <Marker
          position={center}
          icon={{
            url: USER_MARKER_SVG,
            scaledSize: { width: 28, height: 28 },
            anchor: { x: 14, y: 14 },
          }}
          title="Your location"
          zIndex={1000}
        />

        {/* ── Place markers ────────────────────────────────────────── */}
        {places.map((place, idx) => {
          if (!place.coordinates) return null;
          const lat = place.coordinates.latitude ?? place.coordinates[1];
          const lng = place.coordinates.longitude ?? place.coordinates[0];
          if (lat == null || lng == null) return null;

          const isSelected = selectedPlace?.name === place.name;

          return (
            <Marker
              key={`place-${idx}-${place.name}`}
              position={{ lat, lng }}
              icon={{
                url: makePlaceMarkerIcon(place.category),
                scaledSize: { width: isSelected ? 38 : 30, height: isSelected ? 50 : 40 },
                anchor: { x: isSelected ? 19 : 15, y: isSelected ? 50 : 40 },
              }}
              title={place.name}
              onClick={() => onPlaceSelect(place)}
              zIndex={isSelected ? 999 : idx}
            />
          );
        })}

        {/* ── Route Polyline ─────────────────────────────────────────── */}
        {routePoints && routePoints.length > 0 && (
          <Polyline
            path={routePoints}
            options={{
              strokeColor: '#38bdf8', // travel-sky color
              strokeOpacity: 0.9,
              strokeWeight: 5,
              zIndex: 50,
            }}
          />
        )}
      </GMap>

      {/* ── Floating re-center button ──────────────────────────────── */}
      {mapLoaded && (
        <button
          onClick={recenterMap}
          className="absolute bottom-4 right-4 z-10 w-10 h-10 rounded-xl bg-slate-900/80 backdrop-blur-sm border border-slate-700/50 flex items-center justify-center text-travel-sky hover:bg-slate-800/90 hover:border-travel-sky/30 transition-all duration-200 shadow-lg group"
          title="Re-center on your location"
        >
          <Navigation className="w-4.5 h-4.5 group-hover:scale-110 transition-transform" />
        </button>
      )}

      {/* ── Floating place-count pill ──────────────────────────────── */}
      {mapLoaded && places.length > 0 && (
        <div className="absolute top-4 left-4 z-10 py-1.5 px-3 rounded-full bg-slate-900/80 backdrop-blur-sm border border-white/5 text-[10px] text-travel-trail font-bold tracking-wide shadow-lg">
          {places.length} location{places.length !== 1 ? 's' : ''} in range
        </div>
      )}
    </div>
  );
}
