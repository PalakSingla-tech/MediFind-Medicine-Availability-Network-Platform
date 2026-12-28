import { useState } from "react";
import { LocateFixed, MapPin, X, Check, Search, AlertCircle } from "lucide-react";
import { saveUserLocation, reverseGeocodeCoords, type UserLocation } from "@/lib/user-auth";

export const PRESET_LOCALITIES = [
  { label: "Ludhiana", city: "Punjab", lat: 30.9010, lng: 75.8573, area: "Punjab, North India" },
  { label: "Chandigarh", city: "Punjab / Haryana", lat: 30.7333, lng: 76.7794, area: "Tricity Region" },
  { label: "Delhi NCR", city: "Delhi", lat: 28.6139, lng: 77.2090, area: "National Capital Region" },
  { label: "Mumbai", city: "Maharashtra", lat: 19.0760, lng: 72.8777, area: "Maharashtra, West India" },
  { label: "Koramangala", city: "Bengaluru", lat: 12.9352, lng: 77.6245, area: "South-East Bengaluru" },
  { label: "Indiranagar", city: "Bengaluru", lat: 12.9719, lng: 77.6412, area: "East Bengaluru" },
  { label: "HSR Layout", city: "Bengaluru", lat: 12.9116, lng: 77.6389, area: "South Bengaluru" },
  { label: "Jayanagar", city: "Bengaluru", lat: 12.9298, lng: 77.5833, area: "South Bengaluru" },
  { label: "Whitefield", city: "Bengaluru", lat: 12.9698, lng: 77.7499, area: "East Tech Hub" },
  { label: "Malleshwaram", city: "Bengaluru", lat: 13.0031, lng: 77.5643, area: "North-West Bengaluru" },
  { label: "BTM Layout", city: "Bengaluru", lat: 12.9166, lng: 77.6101, area: "South Bengaluru" },
  { label: "Electronic City", city: "Bengaluru", lat: 12.8452, lng: 77.6602, area: "South Electronic Hub" },
];

interface UserLocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLocation: UserLocation;
  onSelectLocation: (loc: UserLocation) => void;
  isMandatoryPrompt?: boolean;
}

export default function UserLocationModal({
  isOpen,
  onClose,
  currentLocation,
  onSelectLocation,
  isMandatoryPrompt = false,
}: UserLocationModalProps) {
  const [detecting, setDetecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState("");

  if (!isOpen) return null;

  const handleDetectGPS = () => {
    setErrorMsg(null);
    if (!("geolocation" in navigator)) {
      setErrorMsg("Geolocation is not supported by your browser.");
      return;
    }

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const exactLabel = await reverseGeocodeCoords(lat, lng);
        setDetecting(false);
        const newLoc: UserLocation = {
          lat,
          lng,
          label: exactLabel,
          isGps: true,
        };
        saveUserLocation(newLoc);
        onSelectLocation(newLoc);
        onClose();
      },
      (err) => {
        setDetecting(false);
        console.warn("GPS detection failed:", err.message);
        setErrorMsg(
          err.code === 1
            ? "Location permission was denied. Please pick a locality from the list below."
            : "Could not retrieve exact GPS signal. Please pick a locality from the list below."
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSelectPreset = (p: (typeof PRESET_LOCALITIES)[0]) => {
    const newLoc: UserLocation = {
      lat: p.lat,
      lng: p.lng,
      label: p.city ? `${p.label}, ${p.city}` : p.label,
      isGps: false,
    };
    saveUserLocation(newLoc);
    onSelectLocation(newLoc);
    onClose();
  };

  const handleSelectCustomCity = (cityName: string) => {
    const isLudhiana = cityName.toLowerCase().includes("ludhiana");
    const lat = isLudhiana ? 30.9010 : 28.6139;
    const lng = isLudhiana ? 75.8573 : 77.2090;
    const newLoc: UserLocation = {
      lat,
      lng,
      label: cityName.trim(),
      isGps: false,
    };
    saveUserLocation(newLoc);
    onSelectLocation(newLoc);
    onClose();
  };

  const filteredPresets = PRESET_LOCALITIES.filter((p) =>
    p.label.toLowerCase().includes(searchFilter.toLowerCase()) ||
    p.city.toLowerCase().includes(searchFilter.toLowerCase()) ||
    p.area.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative max-h-[92vh] w-full max-w-[540px] overflow-y-auto rounded-[28px] border border-ink/10 bg-cream p-6 text-ink shadow-[0_25px_70px_rgba(16,35,31,0.25)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button (if not forced) */}
        {!isMandatoryPrompt && (
          <button
            onClick={onClose}
            aria-label="Close location modal"
            className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-ink/5 text-ink hover:bg-ink/10"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Header */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold text-ink">Set Your Location</h2>
            <p className="text-xs font-semibold text-ink/60">
              Medicines &amp; pharmacy results adapt strictly to your proximity.
            </p>
          </div>
        </div>

        {/* GPS Button */}
        <div className="mt-5">
          <button
            type="button"
            onClick={handleDetectGPS}
            disabled={detecting}
            className="flex w-full items-center justify-between rounded-[20px] border-2 border-brand bg-brand px-5 py-3.5 text-cream shadow-md transition-all hover:bg-brand/90 hover:shadow-lg disabled:opacity-75"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cream/15 text-lime">
                <LocateFixed className={`h-5 w-5 ${detecting ? "animate-spin" : ""}`} />
              </div>
              <div className="text-left">
                <p className="font-display text-sm font-extrabold text-cream">
                  {detecting ? "Detecting Device Coordinates..." : "Use My Current Location (GPS)"}
                </p>
                <p className="text-[11px] font-semibold text-cream/70">
                  {detecting ? "Please allow browser permission if prompted" : "Fastest, most accurate proximity"}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-lime px-2.5 py-1 text-[10px] font-extrabold text-ink">
              Auto
            </span>
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 flex items-start gap-2 rounded-[14px] border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <p>{errorMsg}</p>
          </div>
        )}

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-ink/10" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink/40">
            Or Choose Popular Locality
          </span>
          <div className="h-px flex-1 bg-ink/10" />
        </div>

        {/* Search localities */}
        <div className="relative mb-3">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search city or locality (e.g. Ludhiana, Chandigarh, Koramangala)..."
            className="w-full rounded-[14px] border border-ink/10 bg-white py-2.5 pl-10 pr-3 text-xs font-bold text-ink outline-none placeholder:text-ink/30 focus:border-brand"
          />
        </div>

        {/* Locality list */}
        <div className="max-h-[220px] space-y-1.5 overflow-y-auto pr-1">
          {searchFilter.trim() && filteredPresets.length === 0 && (
            <button
              type="button"
              onClick={() => handleSelectCustomCity(searchFilter)}
              className="flex w-full items-center justify-between rounded-[14px] border border-brand bg-brand/5 p-3 text-left transition-all hover:bg-brand/10"
            >
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-brand" />
                <div>
                  <p className="text-xs font-bold text-brand">Set location to &ldquo;{searchFilter}&rdquo;</p>
                  <p className="text-[10px] font-semibold text-ink/50">Custom Search Location</p>
                </div>
              </div>
              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-extrabold text-cream">
                Select
              </span>
            </button>
          )}

          {filteredPresets.map((p) => {
            const fullLabel = p.city ? `${p.label}, ${p.city}` : p.label;
            const isCurrent = currentLocation.label.toLowerCase().includes(p.label.toLowerCase());
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => handleSelectPreset(p)}
                className={`flex w-full items-center justify-between rounded-[14px] border p-3 text-left transition-all ${
                  isCurrent
                    ? "border-brand bg-brand/10 font-extrabold text-brand"
                    : "border-ink/10 bg-white hover:border-brand/30 hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <MapPin className={`h-4 w-4 ${isCurrent ? "text-brand" : "text-ink/35"}`} />
                  <div>
                    <p className="text-xs font-bold text-ink">{fullLabel}</p>
                    <p className="text-[10px] font-semibold text-ink/45">{p.area}</p>
                  </div>
                </div>
                {isCurrent && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-cream">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="mt-5 flex items-center justify-between border-t border-ink/10 pt-4 text-xs">
          <div className="flex items-center gap-1.5 text-ink/50">
            <span className="font-semibold text-[11px]">Active:</span>
            <strong className="text-ink text-[11px]">{currentLocation.label}</strong>
          </div>
          {isMandatoryPrompt && (
            <button
              type="button"
              onClick={onClose}
              className="text-[11px] font-bold text-ink/40 hover:text-ink hover:underline"
            >
              Skip for now (use Koramangala) &rarr;
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
