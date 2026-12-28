export interface AppUser {
  id?: number;
  authUserId?: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  address?: string;
  city?: string;
  profileImage?: string;
  phone?: string;
  location?: string;
}

function capitalizeWord(w: string): string {
  if (!w) return "";
  return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
}

export function parseProperFullName(
  rawFirst?: string,
  rawLast?: string,
  rawUsername?: string,
  rawEmail?: string
): { firstName: string; lastName: string } {
  let f = (rawFirst || "").trim();
  let l = (rawLast || "").trim();

  // If first name accidentally concatenated the surname (e.g. "palaksingla" and last name "Singla")
  if (f && l && f.toLowerCase().includes(l.toLowerCase()) && f.length > l.length) {
    f = f.slice(0, f.toLowerCase().indexOf(l.toLowerCase())).trim();
  }

  if (f && l) {
    return {
      firstName: capitalizeWord(f),
      lastName: capitalizeWord(l),
    };
  }

  const candidate = f || (rawUsername || "").trim() || (rawEmail || "").split("@")[0] || "";
  if (!candidate) {
    return { firstName: "", lastName: "" };
  }
  const cleaned = candidate.replace(/[._-]+/g, " ").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);

  if (parts.length > 1) {
    return {
      firstName: capitalizeWord(parts[0]),
      lastName: parts.slice(1).map(capitalizeWord).join(" "),
    };
  }

  const single = parts[0] || "";

  // Check CamelCase (e.g. PalakSingla)
  const camelMatch = single.match(/^([a-z]+|[A-Z][a-z]+)([A-Z][a-z]+)$/);
  if (camelMatch) {
    return {
      firstName: capitalizeWord(camelMatch[1]),
      lastName: capitalizeWord(camelMatch[2]),
    };
  }

  // Check concatenated Indian surnames (e.g. palaksingla -> Palak + Singla)
  const lower = single.toLowerCase();
  const commonSurnames = [
    "singla", "sharma", "gupta", "kumar", "patel", "reddy", "verma",
    "singh", "kaur", "rao", "das", "nair", "joshi", "mehta", "shah",
    "jain", "mishra", "bose", "choudhary", "yadav", "agarwal", "chopra"
  ];

  for (const s of commonSurnames) {
    if (lower.endsWith(s) && lower.length > s.length + 2) {
      const firstPart = lower.slice(0, lower.length - s.length);
      return {
        firstName: capitalizeWord(firstPart),
        lastName: capitalizeWord(s),
      };
    }
  }

  return {
    firstName: capitalizeWord(single),
    lastName: l ? capitalizeWord(l) : "",
  };
}

export function getNormalizedUserProfile(user: AppUser | null) {
  if (!user) {
    return {
      firstName: "",
      lastName: "",
      phoneNumber: "",
      address: "",
      city: "",
      profileImage: "",
      email: "",
    };
  }

  const { firstName, lastName } = parseProperFullName(
    user?.firstName,
    user?.lastName,
    user?.username,
    user?.email
  );

  return {
    firstName: firstName || user?.username || "",
    lastName: lastName || "",
    phoneNumber: user?.phoneNumber || user?.phone || "",
    address: user?.address || user?.location || "",
    city: user?.city || "",
    profileImage: user?.profileImage || "",
    email: user?.email || "",
  };
}

export interface UserLocation {
  lat: number;
  lng: number;
  label: string;
  isGps?: boolean;
}

const CURRENT_USER_KEY = "medifind:current-user";
const USER_LOCATION_KEY = "medifind:user-location";

export function getCurrentUser(): AppUser | null {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCurrentUser(user: AppUser | null): void {
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
}

export function getSavedUserLocation(): UserLocation | null {
  try {
    const raw = localStorage.getItem(USER_LOCATION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveUserLocation(loc: UserLocation): void {
  try {
    localStorage.setItem(USER_LOCATION_KEY, JSON.stringify(loc));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Reverse geocodes latitude & longitude into a human-readable exact neighborhood & city
 * using OpenStreetMap Nominatim with smart Bangalore fallbacks
 */
export async function reverseGeocodeCoords(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`,
      { headers: { "Accept-Language": "en" } }
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address;
      if (addr) {
        const locality =
          addr.suburb ||
          addr.neighbourhood ||
          addr.residential ||
          addr.subdistrict ||
          addr.quarter ||
          addr.city_district ||
          addr.road;
        const city = addr.city || addr.town || addr.municipality || "Bengaluru";
        if (locality && city) {
          return `${locality}, ${city}`;
        } else if (locality) {
          return `${locality}, Bengaluru`;
        } else if (data.name) {
          return `${data.name}, ${city}`;
        }
      }
      if (data.display_name) {
        const parts = data.display_name.split(",");
        return parts.slice(0, 2).join(",").trim();
      }
    }
  } catch (err) {
    console.warn("Reverse geocode failed, using nearest locality fallback:", err);
  }

  // Nearest fallback from known Bangalore hubs if offline/network failure
  const known = [
    { label: "Koramangala, Bengaluru", lat: 12.9352, lng: 77.6245 },
    { label: "Indiranagar, Bengaluru", lat: 12.9719, lng: 77.6412 },
    { label: "HSR Layout, Bengaluru", lat: 12.9116, lng: 77.6389 },
    { label: "Jayanagar, Bengaluru", lat: 12.9298, lng: 77.5833 },
    { label: "Whitefield, Bengaluru", lat: 12.9698, lng: 77.7499 },
    { label: "Malleshwaram, Bengaluru", lat: 13.0031, lng: 77.5643 },
    { label: "BTM Layout, Bengaluru", lat: 12.9166, lng: 77.6101 },
    { label: "Electronic City, Bengaluru", lat: 12.8452, lng: 77.6602 },
  ];

  let closest = known[0];
  let minD = Infinity;
  for (const k of known) {
    const d = Math.hypot(lat - k.lat, lng - k.lng);
    if (d < minD) {
      minD = d;
      closest = k;
    }
  }
  return closest.label;
}

const REGISTERED_USERS_KEY = "medifind:registered-users";

export interface RegisteredUserRecord {
  username: string;
  email: string;
  password?: string;
  createdAt?: string;
}

export function getRegisteredUsers(): RegisteredUserRecord[] {
  try {
    const raw = localStorage.getItem(REGISTERED_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function registerLocalUser(user: RegisteredUserRecord): void {
  try {
    const list = getRegisteredUsers();
    const filtered = list.filter(
      (u) =>
        u.username.toLowerCase() !== user.username.toLowerCase() &&
        u.email.toLowerCase() !== user.email.toLowerCase()
    );
    filtered.push({ ...user, createdAt: new Date().toISOString() });
    localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.warn("Failed to store local user", err);
  }
}

export function findLocalUser(identifier: string): RegisteredUserRecord | undefined {
  try {
    const list = getRegisteredUsers();
    const idLower = identifier.trim().toLowerCase();
    return list.find(
      (u) =>
        u.username.toLowerCase() === idLower ||
        u.email.toLowerCase() === idLower
    );
  } catch {
    return undefined;
  }
}
