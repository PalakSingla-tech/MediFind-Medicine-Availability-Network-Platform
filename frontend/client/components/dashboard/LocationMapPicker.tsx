import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { LocateFixed, MapPin, Search } from "lucide-react";

interface LocationMapPickerProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
  addressQuery?: string;
  hideManualInputs?: boolean;
}

// Fix standard default icon issue in Leaflet with bundlers
const customIcon = L.divIcon({
  className: "custom-map-marker",
  html: `<div style="background-color: #10231F; color: #D4F43C; border: 2px solid white; border-radius: 50%; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(0,0,0,0.3); font-weight: bold; cursor: grab;">
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 10.193 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
  </div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
});

export default function LocationMapPicker({
  latitude,
  longitude,
  onChange,
  addressQuery = "",
  hideManualInputs = false,
}: LocationMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [searchQuery, setSearchQuery] = useState(addressQuery);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");

  // Initial default: Bangalore (12.9716, 77.5946) or provided lat/lng
  const currentLat = latitude || 12.9716;
  const currentLng = longitude || 77.5946;

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [currentLat, currentLng],
        zoom: latitude && longitude ? 15 : 12,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      const marker = L.marker([currentLat, currentLng], {
        icon: customIcon,
        draggable: true,
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      map.on("click", (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onChange(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      });

      mapRef.current = map;
      markerRef.current = marker;

      // Invalidate size after modal render animation
      setTimeout(() => {
        map.invalidateSize();
      }, 250);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  }, []);

  // Update marker position when props change externally
  useEffect(() => {
    if (latitude && longitude && markerRef.current && mapRef.current) {
      const pos = markerRef.current.getLatLng();
      if (Math.abs(pos.lat - latitude) > 0.0001 || Math.abs(pos.lng - longitude) > 0.0001) {
        markerRef.current.setLatLng([latitude, longitude]);
        mapRef.current.panTo([latitude, longitude]);
      }
    }
  }, [latitude, longitude]);

  // Option 1: Current location
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocError("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    setLocError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));

        onChange(lat, lng);

        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapRef.current.setView([lat, lng], 16, { animate: true });
        }
        setLocating(false);
      },
      (error) => {
        setLocating(false);
        setLocError(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. Please pinpoint manually or grant browser access."
            : "Could not fetch current location. Please pinpoint on map."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Option 2: Search and pinpoint
  const handleSearchLocation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    setLocError("");

    try {
      const query = encodeURIComponent(searchQuery.trim());
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1`, {
        headers: { "Accept-Language": "en" },
      });
      const data = await res.json();

      if (data && data.length > 0) {
        const lat = Number(parseFloat(data[0].lat).toFixed(6));
        const lng = Number(parseFloat(data[0].lon).toFixed(6));

        onChange(lat, lng);

        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapRef.current.setView([lat, lng], 15, { animate: true });
        }
      } else {
        setLocError("Location not found. Try searching with city or landmark, or drag the pin directly.");
      }
    } catch {
      setLocError("Search failed. Please drag the pin manually on the map.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Options Bar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center justify-center gap-2 rounded-[13px] bg-brand/10 px-4 py-2.5 text-xs font-extrabold text-brand transition-all hover:bg-brand/20 active:scale-95 disabled:opacity-50"
        >
          <LocateFixed className={`h-4 w-4 ${locating ? "animate-spin" : ""}`} />
          {locating ? "Fetching your location..." : "Option 1 — Use Current Device Location"}
        </button>

        <span className="text-[11px] font-bold text-ink/40 sm:text-right">
          Or drag marker / tap anywhere on map
        </span>
      </div>

      {/* Search Input for Option 2 */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearchLocation(e)}
            placeholder="Search address, landmark, or area to pinpoint..."
            className="h-10 w-full rounded-[12px] border border-ink/10 bg-cream/40 pl-10 pr-3 text-xs font-semibold outline-none focus:border-brand placeholder:text-ink/30"
          />
        </div>
        <button
          type="button"
          onClick={() => handleSearchLocation()}
          disabled={searching}
          className="rounded-[12px] bg-ink px-4 text-xs font-extrabold text-cream transition-colors hover:bg-ink/80 disabled:opacity-50"
        >
          {searching ? "Searching..." : "Search"}
        </button>
      </div>

      {locError ? <p className="text-[11px] font-bold text-red-600">{locError}</p> : null}

      {/* Interactive Map Container */}
      <div className="relative overflow-hidden rounded-[18px] border border-ink/10 shadow-inner">
        <div ref={mapContainerRef} className="h-64 w-full bg-cream/60 z-0" />

        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex items-center gap-2 rounded-[10px] bg-white/90 px-2.5 py-1.5 text-[10px] font-extrabold text-ink shadow-sm backdrop-blur-sm">
          <MapPin className="h-3.5 w-3.5 text-brand" />
          <span>
            Lat: {latitude ? latitude.toFixed(5) : "—"} | Lng: {longitude ? longitude.toFixed(5) : "—"}
          </span>
        </div>
      </div>

      {/* Coordinates Display */}
      {hideManualInputs ? (
        <div className="flex items-center justify-between rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 py-2.5 text-xs font-semibold text-ink/70">
          <span className="flex items-center gap-1.5 font-bold text-ink">
            <MapPin className="h-4 w-4 text-brand" />
            Selected Coordinates:
          </span>
          <span className="font-mono font-extrabold text-brand">
            {latitude ? latitude.toFixed(6) : "—"}, {longitude ? longitude.toFixed(6) : "—"}
          </span>
        </div>
      ) : (
        /* Manual Fine-Tuning Coordinates Inputs */
        <div className="grid grid-cols-2 gap-3 pt-1">
          <label className="block">
            <span className="mb-1 block text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink/40">
              Latitude *
            </span>
            <input
              type="number"
              step="0.000001"
              required
              value={latitude || ""}
              onChange={(e) => onChange(parseFloat(e.target.value) || 0, longitude)}
              className="h-10 w-full rounded-[11px] border border-ink/10 bg-cream/30 px-3 text-xs font-mono font-bold outline-none focus:border-brand"
              placeholder="e.g. 12.9716"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink/40">
              Longitude *
            </span>
            <input
              type="number"
              step="0.000001"
              required
              value={longitude || ""}
              onChange={(e) => onChange(latitude, parseFloat(e.target.value) || 0)}
              className="h-10 w-full rounded-[11px] border border-ink/10 bg-cream/30 px-3 text-xs font-mono font-bold outline-none focus:border-brand"
              placeholder="e.g. 77.5946"
            />
          </label>
        </div>
      )}
    </div>
  );
}
