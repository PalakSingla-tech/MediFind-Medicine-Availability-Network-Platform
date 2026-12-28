export type PharmacyType = "Retail Pharmacy" | "Wholesale Pharmacy" | "Retail + Wholesale";

export interface RegisteredPharmacy {
  id: string;
  name: string;
  pharmacyType: PharmacyType;
  drugLicenceNumber: string;
  drugLicenceDocName?: string;
  licenceExpiryDate?: string;
  gstin?: string;
  contactPersonName: string;
  phone: string;
  email?: string;
  responsiblePersonName?: string;
  pharmacistRegNumber?: string;
  description?: string;
  shopAddress: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  stateCouncil: string;
  location: string;
  registrationNumber: string;
  ownerEmail?: string;
  status: "Under verification" | "Active";
  createdAt?: string;
  isOpen24x7?: boolean;
  averageRating?: number;
  totalRatings?: number;
}

export interface PharmacyOwner {
  fullName: string;
  email: string;
  username: string;
  phone?: string;
}

export interface InventoryAlternative {
  name: string;
  manufacturer: string;
  price: number;
  inStock: boolean;
  genericName?: string;
  id?: string;
}

export interface InventoryItem {
  id: string;
  medicineId?: string;
  pharmacyId: string;
  name: string;
  genericName: string;
  category: string;
  dosageForm: string;
  manufacturer?: string;
  price: number;

  stockQuantity: number;
  minThreshold: number;
  status: "In Stock" | "Low Stock" | "Out of Stock";
  alternatives: InventoryAlternative[];
  lastUpdated: string;
}

export interface EmergencyRequest {
  id: string;
  pharmacyId: string;
  patientName: string;
  patientPhone: string;
  medicineNeeded: string;
  dosage: string;
  quantity: number;
  urgency: "Critical" | "Urgent" | "High";
  distance: string;
  address: string;
  requestedAt: string;
  prescriptionAttached: boolean;
  status: "Pending" | "Accepted" | "Fulfilled" | "Declined";
}

export interface CustomerReview {
  id: string;
  pharmacyId: string;
  customerName: string;
  rating: number;
  date: string;
  verified: boolean;
  comment: string;
  pharmacistReply?: string;
  repliedAt?: string;
}

export interface OwnerSettings {
  smsEmergencyAlerts: boolean;
  whatsappOrders: boolean;
  emailDigest: boolean;
  soundAlerts: boolean;
  isEmergencyOpen: boolean;
  acceptingOrders: boolean;
}

const PHARMACY_STORAGE_KEY = "medifind:registered-pharmacies";
const OWNERS_STORAGE_KEY = "medifind:owners";
const CURRENT_OWNER_KEY = "medifind:current-owner";
const INVENTORY_STORAGE_KEY = "medifind:inventory";
const EMERGENCY_STORAGE_KEY = "medifind:emergency-requests";
const REVIEWS_STORAGE_KEY = "medifind:reviews";
const SETTINGS_STORAGE_KEY = "medifind:settings";

export const STATE_COUNCILS = [
  "Andhra Pradesh Pharmacy Council",
  "Assam Pharmacy Council",
  "Bihar State Pharmacy Council",
  "Delhi Pharmacy Council",
  "Goa State Pharmacy Council",
  "Gujarat State Pharmacy Council",
  "Haryana State Pharmacy Council",
  "Karnataka State Pharmacy Council",
  "Kerala State Pharmacy Council",
  "Madhya Pradesh Pharmacy Council",
  "Maharashtra State Pharmacy Council",
  "Odisha State Pharmacy Council",
  "Punjab State Pharmacy Council",
  "Rajasthan Pharmacy Council",
  "Tamil Nadu Pharmacy Council",
  "Telangana State Pharmacy Council",
  "Uttar Pradesh Pharmacy Council",
  "West Bengal Pharmacy Council",
];

export function getCouncilForState(stateName?: string): string {
  if (!stateName) return "State Pharmacy Council";
  const trimmed = stateName.trim().toLowerCase();
  const match = STATE_COUNCILS.find((c) => c.toLowerCase().includes(trimmed));
  if (match) return match;
  return `${stateName.trim()} State Pharmacy Council`;
}

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export const defaultSamplePharmacies: RegisteredPharmacy[] = [];

// Helper to get pharmacies
export function getRegisteredPharmacies(ownerEmail?: string): RegisteredPharmacy[] {
  try {
    const raw = localStorage.getItem(PHARMACY_STORAGE_KEY);
    let list: RegisteredPharmacy[] = raw ? JSON.parse(raw) : [];

    // Filter out legacy mock pharmacies
    const mockIds = new Set([
      "default",
      "pharm-medplus-indiranagar",
      "pharm-greencross-hsr",
      "pharm-care-jayanagar",
    ]);
    list = list.filter((p) => !mockIds.has(p.id));

    // Sanitize coordinates to prevent any undefined or NaN LatLng errors in maps
    const sanitized = list.map((p) => {
      const lat = typeof p.latitude === "number" && !isNaN(p.latitude) && p.latitude !== 0 ? p.latitude : 12.9716;
      const lng = typeof p.longitude === "number" && !isNaN(p.longitude) && p.longitude !== 0 ? p.longitude : 77.5946;
      return {
        ...p,
        latitude: lat,
        longitude: lng,
      };
    });

    if (ownerEmail) {
      return sanitized.filter((p) => !p.ownerEmail || p.ownerEmail.toLowerCase() === ownerEmail.toLowerCase());
    }
    return sanitized;
  } catch {
    return [];
  }
}

export function getPharmacyById(id: string): RegisteredPharmacy | undefined {
  const list = getRegisteredPharmacies();
  return list.find((p) => p.id === id);
}

// Distance Calculation Helpers
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  if (
    typeof lat1 !== "number" ||
    typeof lon1 !== "number" ||
    typeof lat2 !== "number" ||
    typeof lon2 !== "number" ||
    isNaN(lat1) ||
    isNaN(lon1) ||
    isNaN(lat2) ||
    isNaN(lon2)
  ) {
    return 1.5;
  }
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m away`;
  }
  return `${km.toFixed(1)} km away`;
}

export function addRegisteredPharmacy(
  pharmacy: Omit<RegisteredPharmacy, "id" | "status" | "createdAt">
): RegisteredPharmacy {
  const allPharmacies: RegisteredPharmacy[] = JSON.parse(localStorage.getItem(PHARMACY_STORAGE_KEY) ?? "[]");
  const nextPharmacy: RegisteredPharmacy = {
    ...pharmacy,
    id: `${Date.now()}`,
    status: "Under verification",
    createdAt: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
  };
  localStorage.setItem(PHARMACY_STORAGE_KEY, JSON.stringify([...allPharmacies, nextPharmacy]));
  return nextPharmacy;
}

export function updateRegisteredPharmacy(updated: RegisteredPharmacy): void {
  const allPharmacies: RegisteredPharmacy[] = JSON.parse(localStorage.getItem(PHARMACY_STORAGE_KEY) ?? "[]");
  const next = allPharmacies.map((p) => (p.id === updated.id ? updated : p));
  localStorage.setItem(PHARMACY_STORAGE_KEY, JSON.stringify(next));
}

export function upsertRegisteredPharmacy(ph: RegisteredPharmacy): void {
  try {
    const allPharmacies: RegisteredPharmacy[] = JSON.parse(localStorage.getItem(PHARMACY_STORAGE_KEY) ?? "[]");
    const index = allPharmacies.findIndex((p) => String(p.id) === String(ph.id));
    if (index >= 0) {
      allPharmacies[index] = { ...allPharmacies[index], ...ph };
    } else {
      allPharmacies.push(ph);
    }
    localStorage.setItem(PHARMACY_STORAGE_KEY, JSON.stringify(allPharmacies));
  } catch {}
}

export function removeRegisteredPharmacy(id: string): void {
  const allPharmacies: RegisteredPharmacy[] = JSON.parse(localStorage.getItem(PHARMACY_STORAGE_KEY) ?? "[]");
  const filtered = allPharmacies.filter((p) => p.id !== id);
  localStorage.setItem(PHARMACY_STORAGE_KEY, JSON.stringify(filtered));
}

// Owners
export function registerOwner(owner: PharmacyOwner): void {
  try {
    const owners: PharmacyOwner[] = JSON.parse(localStorage.getItem(OWNERS_STORAGE_KEY) ?? "[]");
    const existingIndex = owners.findIndex((o) => o.email.toLowerCase() === owner.email.toLowerCase());
    if (existingIndex >= 0) {
      owners[existingIndex] = owner;
    } else {
      owners.push(owner);
    }
    localStorage.setItem(OWNERS_STORAGE_KEY, JSON.stringify(owners));
  } catch (e) {
    console.error("Failed to save owner", e);
  }
}

export function findOwner(emailOrUsername: string): PharmacyOwner | undefined {
  try {
    const owners: PharmacyOwner[] = JSON.parse(localStorage.getItem(OWNERS_STORAGE_KEY) ?? "[]");
    const search = emailOrUsername.trim().toLowerCase();
    return owners.find((o) => o.email.toLowerCase() === search || o.username.toLowerCase() === search);
  } catch {
    return undefined;
  }
}

export function setCurrentOwner(owner: PharmacyOwner | null): void {
  if (owner) {
    localStorage.setItem(CURRENT_OWNER_KEY, JSON.stringify(owner));
  } else {
    localStorage.removeItem(CURRENT_OWNER_KEY);
  }
}

export function getCurrentOwner(): PharmacyOwner | null {
  try {
    const data = localStorage.getItem(CURRENT_OWNER_KEY);
    return data ? (JSON.parse(data) as PharmacyOwner) : null;
  } catch {
    return null;
  }
}

// Inventory
const defaultSampleInventory: InventoryItem[] = [];

export function getInventory(pharmacyId?: string): InventoryItem[] {
  try {
    const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
    let list: InventoryItem[] = raw ? JSON.parse(raw) : [];

    // Filter out legacy mock inventory if previously cached
    list = list.filter(
      (item) =>
        item.pharmacyId !== "default" &&
        !item.id.startsWith("inv-sample-") &&
        !item.id.startsWith("inv-med-") &&
        !item.id.startsWith("inv-gc-") &&
        !item.id.startsWith("inv-care-") &&
        !item.id.match(/^inv-[1-9]$|^inv-1[0-2]$/)
    );

    if (pharmacyId && pharmacyId !== "all") {
      return list.filter((i) => i.pharmacyId === pharmacyId);
    }
    return list;
  } catch {
    return [];
  }
}

export function addInventoryItem(item: Omit<InventoryItem, "id" | "status" | "lastUpdated">): InventoryItem {
  const all = getInventory();
  const status: InventoryItem["status"] =
    item.stockQuantity <= 0 ? "Out of Stock" : item.stockQuantity <= item.minThreshold ? "Low Stock" : "In Stock";
  const newItem: InventoryItem = {
    ...item,
    id: `inv-${Date.now()}`,
    status,
    lastUpdated: "Just now",
  };
  localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify([newItem, ...all]));
  return newItem;
}

export function updateInventoryItem(updated: InventoryItem): void {
  const all = getInventory();
  const status: InventoryItem["status"] =
    updated.stockQuantity <= 0
      ? "Out of Stock"
      : updated.stockQuantity <= updated.minThreshold
      ? "Low Stock"
      : "In Stock";
  const next = all.map((i) => (i.id === updated.id ? { ...updated, status, lastUpdated: "Just now" } : i));
  localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(next));
}

export function removeInventoryItem(id: string): void {
  const all = getInventory();
  const next = all.filter((i) => i.id !== id);
  localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(next));
}

// Emergency Requests
const defaultEmergencyRequests: EmergencyRequest[] = [];

export function getEmergencyRequests(pharmacyId?: string): EmergencyRequest[] {
  try {
    const raw = localStorage.getItem(EMERGENCY_STORAGE_KEY);
    let list: EmergencyRequest[] = raw ? JSON.parse(raw) : [];

    // Filter out legacy mock emergency requests
    list = list.filter((e) => !["emg-1", "emg-2", "emg-3"].includes(e.id));

    if (pharmacyId && pharmacyId !== "all") {
      return list.filter((e) => e.pharmacyId === pharmacyId);
    }
    return list;
  } catch {
    return [];
  }
}

export function updateEmergencyStatus(id: string, status: EmergencyRequest["status"]): void {
  const all = getEmergencyRequests();
  const next = all.map((e) => (e.id === id ? { ...e, status } : e));
  localStorage.setItem(EMERGENCY_STORAGE_KEY, JSON.stringify(next));
}

export function addEmergencyRequest(
  req: Omit<EmergencyRequest, "id" | "requestedAt" | "status">
): EmergencyRequest {
  const all = getEmergencyRequests();
  const newReq: EmergencyRequest = {
    ...req,
    id: `emg-${Date.now()}`,
    requestedAt: "Just now",
    status: "Pending",
  };
  localStorage.setItem(EMERGENCY_STORAGE_KEY, JSON.stringify([newReq, ...all]));
  return newReq;
}

export function getUserEmergencyRequests(patientPhone?: string): EmergencyRequest[] {
  const all = getEmergencyRequests();
  if (patientPhone && patientPhone.trim()) {
    const digits = patientPhone.replace(/\D/g, "");
    if (digits.length >= 4) {
      return all.filter((r) => r.patientPhone.replace(/\D/g, "").includes(digits));
    }
  }
  return all;
}

// Reviews
const defaultReviews: CustomerReview[] = [];

export function getCustomerReviews(pharmacyId?: string): CustomerReview[] {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    let list: CustomerReview[] = raw ? JSON.parse(raw) : [];

    // Filter out legacy mock reviews
    list = list.filter((r) => !["rev-1", "rev-2", "rev-3", "rev-4", "rev-5"].includes(r.id));

    if (pharmacyId && pharmacyId !== "all") {
      return list.filter((r) => r.pharmacyId === pharmacyId);
    }
    return list;
  } catch {
    return [];
  }
}

export function replyToReview(id: string, replyText: string): void {
  const all = getCustomerReviews();
  const next = all.map((r) =>
    r.id === id
      ? {
          ...r,
          pharmacistReply: replyText,
          repliedAt: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
        }
      : r
  );
  localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(next));
}

export function addCustomerReview(
  review: Omit<CustomerReview, "id" | "date" | "verified">
): CustomerReview {
  const all = getCustomerReviews();
  const newRev: CustomerReview = {
    ...review,
    id: `rev-${Date.now()}`,
    date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    verified: true,
  };
  localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify([newRev, ...all]));
  return newRev;
}

// Settings
export function getOwnerSettings(): OwnerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      const defaults: OwnerSettings = {
        smsEmergencyAlerts: true,
        whatsappOrders: true,
        emailDigest: false,
        soundAlerts: true,
        isEmergencyOpen: true,
        acceptingOrders: true,
      };
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(raw);
  } catch {
    return {
      smsEmergencyAlerts: true,
      whatsappOrders: true,
      emailDigest: false,
      soundAlerts: true,
      isEmergencyOpen: true,
      acceptingOrders: true,
    };
  }
}

export function saveOwnerSettings(settings: OwnerSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

// Interaction & Calls Analytics
const ANALYTICS_STORAGE_KEY = "medifind:pharmacy-interactions";

export interface PharmacyInteraction {
  pharmacyId: string;
  type: "call" | "view" | "direction";
  timestamp: number;
}

export function recordPharmacyInteraction(pharmacyId: string | number, type: "call" | "view" | "direction"): void {
  try {
    const pid = String(pharmacyId);
    if (!pid || pid === "undefined" || pid === "null") return;
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    const list: PharmacyInteraction[] = raw ? JSON.parse(raw) : [];
    list.push({ pharmacyId: pid, type, timestamp: Date.now() });
    // Keep last 1000 interactions
    if (list.length > 1000) list.shift();
    localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

export function getPharmacyInteractions(pharmacyId: string | number): {
  calls: number;
  views: number;
  directions: number;
  history: PharmacyInteraction[];
} {
  try {
    const pid = String(pharmacyId);
    const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
    const list: PharmacyInteraction[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter((i) => i.pharmacyId === pid);
    const calls = filtered.filter((i) => i.type === "call").length;
    const views = filtered.filter((i) => i.type === "view").length;
    const directions = filtered.filter((i) => i.type === "direction").length;
    return { calls, views, directions, history: filtered };
  } catch {
    return { calls: 0, views: 0, directions: 0, history: [] };
  }
}
