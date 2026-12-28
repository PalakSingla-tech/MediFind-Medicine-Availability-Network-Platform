import { useState, useEffect } from "react";
import { LocateFixed, MapPin, SlidersHorizontal, Sparkles, AlertCircle, Edit3 } from "lucide-react";
import { reverseGeocodeCoords } from "@/lib/user-auth";

interface LocationHeaderBarProps {
  userLocation: { lat: number; lng: number; label: string; isGps?: boolean };
  onLocationChange: (loc: { lat: number; lng: number; label: string; isGps?: boolean }) => void;
  radiusKm: number;
  onRadiusChange: (radius: number) => void;
  only24x7: boolean;
  onToggle24x7: (val: boolean) => void;
  onlyInStock: boolean;
  onToggleInStock: (val: boolean) => void;
  onOpenEmergencyModal?: () => void;
  onOpenLocationModal?: () => void;
}

export default function LocationHeaderBar({
  userLocation,
  onLocationChange,
  radiusKm,
  onRadiusChange,
  only24x7,
  onToggle24x7,
  onlyInStock,
  onToggleInStock,
  onOpenEmergencyModal,
  onOpenLocationModal,
}: LocationHeaderBarProps) {
  const [locating, setLocating] = useState(false);
  const [locationName, setLocationName] = useState(userLocation.label);

  useEffect(() => {
    setLocationName(userLocation.label);
  }, [userLocation.label]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const exactLabel = await reverseGeocodeCoords(lat, lng);
        setLocating(false);
        setLocationName(exactLabel);
        onLocationChange({ lat, lng, label: exactLabel, isGps: true });
      },
      (err) => {
        setLocating(false);
        console.warn("Geolocation denied or failed, using Bangalore default:", err.message);
        alert("Could not access precise location. Defaulting to Koramangala, Bengaluru.");
      },
      { timeout: 8000 }
    );
  };

  const presetLocations = [
    { label: "Ludhiana", lat: 30.9010, lng: 75.8573, state: "Punjab" },
    { label: "Chandigarh", lat: 30.7333, lng: 76.7794, state: "Punjab" },
    { label: "Delhi NCR", lat: 28.6139, lng: 77.2090, state: "Delhi" },
    { label: "Mumbai", lat: 19.0760, lng: 72.8777, state: "Maharashtra" },
    { label: "Koramangala, Bengaluru", lat: 12.9352, lng: 77.6245, state: "Karnataka" },
    { label: "Indiranagar, Bengaluru", lat: 12.9719, lng: 77.6412, state: "Karnataka" },
    { label: "HSR Layout, Bengaluru", lat: 12.9116, lng: 77.6389, state: "Karnataka" },
    { label: "Jayanagar, Bengaluru", lat: 12.9298, lng: 77.5833, state: "Karnataka" },
  ];

  return (
    <div className="border-b border-ink/10 bg-white/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-10">
        {/* Left: Location indicator & selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenLocationModal ? (
            <button
              type="button"
              onClick={onOpenLocationModal}
              className="flex items-center gap-2 rounded-full border border-ink/10 bg-cream/80 px-3.5 py-1.5 text-xs font-bold text-ink shadow-sm transition-all hover:border-brand/40 hover:bg-cream"
              title="Click to set or change your location"
            >
              <MapPin className="h-3.5 w-3.5 text-brand shrink-0" />
              <span>Near:</span>
              <span className="font-extrabold text-brand max-w-[160px] truncate sm:max-w-[220px]">
                {locationName}
              </span>
              <span className="rounded-md bg-ink/5 px-1.5 py-0.5 text-[10px] font-bold text-ink/60">
                Change
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-full border border-ink/10 bg-cream/80 px-3 py-1.5 text-xs font-bold text-ink shadow-sm">
              <MapPin className="h-3.5 w-3.5 text-brand" />
              <span>Near:</span>
              <select
                value={locationName}
                onChange={(e) => {
                  const found = presetLocations.find((p) => p.label === e.target.value);
                  if (found) {
                    setLocationName(found.label);
                    onLocationChange({ lat: found.lat, lng: found.lng, label: `${found.label}${found.state ? `, ${found.state}` : ""}` });
                  } else {
                    setLocationName(e.target.value);
                  }
                }}
                className="cursor-pointer bg-transparent font-extrabold text-ink outline-none"
              >
                {presetLocations.map((p) => (
                  <option key={p.label} value={p.label}>
                    {p.label}
                  </option>
                ))}
                <option value="Current Device Location">Current Device Location</option>
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand/5 px-3 py-1.5 text-[11px] font-extrabold text-brand transition-colors hover:bg-brand/10 disabled:opacity-50"
          >
            <LocateFixed className={`h-3 w-3 ${locating ? "animate-spin" : ""}`} />
            {locating ? "Detecting GPS..." : "Detect GPS"}
          </button>
        </div>

        {/* Right: Filters & Urgent Trigger */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Radius selector */}
          <div className="flex items-center gap-1 rounded-full border border-ink/10 bg-white p-1 text-[11px] font-extrabold text-ink/70">
            <span className="px-2 font-semibold text-ink/40">Radius:</span>
            {[
              { km: 3, label: "3 km" },
              { km: 5, label: "5 km" },
              { km: 10, label: "10 km" },
              { km: 0, label: "All" },
            ].map((item) => (
              <button
                key={item.km}
                type="button"
                onClick={() => onRadiusChange(item.km)}
                className={`rounded-full px-2.5 py-0.5 transition-colors ${
                  radiusKm === item.km ? "bg-ink text-cream" : "hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* 24x7 Pill */}
          <button
            type="button"
            onClick={() => onToggle24x7(!only24x7)}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
              only24x7
                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                : "border-ink/10 bg-white text-ink/60 hover:text-ink"
            }`}
          >
            🌙 24x7 Only
          </button>

          {/* In Stock Pill */}
          <button
            type="button"
            onClick={() => onToggleInStock(!onlyInStock)}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
              onlyInStock
                ? "border-brand bg-brand/10 text-brand"
                : "border-ink/10 bg-white text-ink/60 hover:text-ink"
            }`}
          >
            ✓ In Stock Only
          </button>

          {onOpenEmergencyModal && (
            <button
              type="button"
              onClick={onOpenEmergencyModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-red-700"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-white"></span>
              </span>
              Need Urgent Medicine?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
