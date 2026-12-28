import { gatewayFetch } from "./gateway-client";

export const API_ENDPOINTS = {
  auth: {
    signIn: "/api/auth/login",
    signUp: "/api/auth/register",
    pharmacySignUp: "/api/auth/pharmacy-owner/register",
    pharmacistRegister: "/api/auth/pharmacy-owner/register",
    pharmacistLogin: "/api/auth/login",
  },
  users: {
    profile: "/api/users/profile",
    emergency: "/api/users/emergency",
    pharmacyReviews: (id: string | number) => `/api/users/pharmacies/${id}/reviews`,
    nearbyPharmacies: "/api/users/pharmacies/nearby",
    medicinesSearch: "/api/users/medicines/search",
    alternativesWithStock: (id: string | number) => `/api/users/medicines/${id}/alternatives-with-stock`,
  },
  medicines: {
    search: "/api/medicines/search",
    byId: (id: string | number) => `/api/medicines/${id}`,
    alternatives: (id: string | number) => `/api/medicines/${id}/alternatives`,
    alternativesWithStock: (id: string | number) => `/api/medicines/${id}/alternatives-with-stock`,
  },
  pharmacy: {
    register: "/api/pharmacy",
    byId: (id: string | number) => `/api/pharmacy/${id}`,
    byOwner: (ownerId: string | number) => `/api/pharmacy/owner/${ownerId}`,
    nearby: "/api/pharmacy/nearby",
    byCity: (city: string) => `/api/pharmacy/city/${city}`,
    inventory: "/api/pharmacy/inventory",
    inventoryItem: (id: string | number) => `/api/pharmacy/inventory/${id}`,
    havingMedicine: (medicineId: string | number) => `/api/pharmacy/inventory/medicine/${medicineId}`,
    ratings: (id: string | number) => `/api/pharmacy/${id}/ratings`,
    rating: (id: string | number) => `/api/pharmacy/${id}/rating`,
    averageRating: (id: string | number) => `/api/pharmacy/${id}/average-rating`,
  },
  emergency: {
    create: "/api/emergency",
    active: "/api/emergency/active",
    nearby: "/api/emergency/nearby",
    respond: (id: string | number) => `/api/emergency/${id}/respond`,
    status: (id: string | number) => `/api/emergency/${id}/status`,
    accept: (id: string | number, respId: string | number) => `/api/emergency/${id}/accept/${respId}`,
    patientRequests: (patientId: string | number) => `/api/emergency/patient/${patientId}`,
    pharmacyResponses: (pharmacyId: string | number) => `/api/emergency/pharmacy/${pharmacyId}`,
  },
  notifications: {
    send: "/api/notifications/send",
    email: "/api/notifications/email",
    sms: "/api/notifications/sms",
    user: "/api/notifications/user",
    markRead: (id: string | number) => `/api/notifications/${id}/read`,
  },
  admin: {
    pendingPharmacies: "/api/admin/pharmacies/pending",
    verifiedPharmacies: "/api/admin/pharmacies/verified",
    verifyPharmacy: (id: string | number) => `/api/admin/pharmacies/${id}/verify`,
    rejectPharmacy: (id: string | number) => `/api/admin/pharmacies/${id}/reject`,
    medicines: "/api/admin/medicines",
    medicineById: (id: string | number) => `/api/admin/medicines/${id}`,
  },
} as const;

// 1. Auth Service APIs (port 8081 via Gateway)
export const authApi = {
  registerUser: (data: { username: string; email: string; password: string; confirmPassword?: string }) =>
    gatewayFetch<{ userId: number; username: string }>(API_ENDPOINTS.auth.signUp, {
      method: "POST",
      body: JSON.stringify(data),
      skipAuth: true,
    }),

  registerPharmacyOwner: (data: {
    username: string;
    email: string;
    password: string;
    confirmPassword?: string;
    fullName?: string;
    pharmacyName?: string;
    licenseNumber?: string;
    phone?: string;
    address?: string;
  }) =>
    gatewayFetch<{ userId: number; username: string }>(API_ENDPOINTS.auth.pharmacySignUp, {
      method: "POST",
      body: JSON.stringify(data),
      skipAuth: true,
    }),

  loginUser: (data: { username: string; password: string }) =>
    gatewayFetch<{ jwt: string; userId: number }>(API_ENDPOINTS.auth.signIn, {
      method: "POST",
      body: JSON.stringify(data),
      skipAuth: true,
    }),
};

// 2. User Service APIs (port 8082 via Gateway)
export const userApi = {
  getProfile: () =>
    gatewayFetch<any>(API_ENDPOINTS.users.profile, { method: "GET" }),

  createProfile: (data: any) =>
    gatewayFetch<string>(API_ENDPOINTS.users.profile, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateProfile: (data: any) =>
    gatewayFetch<any>(API_ENDPOINTS.users.profile, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  createEmergency: (data: any) =>
    gatewayFetch<any>(API_ENDPOINTS.users.emergency, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getMyEmergencies: () =>
    gatewayFetch<any[]>(API_ENDPOINTS.users.emergency, { method: "GET" }),

  acceptEmergency: (requestId: number | string, responseId: number | string) =>
    gatewayFetch<any>(`/api/users/emergency/${requestId}/accept/${responseId}`, {
      method: "POST",
    }),

  ratePharmacy: (pharmacyId: number | string, data: { rating: number; comment?: string }) =>
    gatewayFetch<any>(API_ENDPOINTS.users.pharmacyReviews(pharmacyId), {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getPharmacyRatings: (pharmacyId: number | string) =>
    gatewayFetch<any[]>(API_ENDPOINTS.users.pharmacyReviews(pharmacyId), { method: "GET" }),

  findNearbyPharmacies: (lat: number, lng: number, medicineId: number | string, radius = 5) =>
    gatewayFetch<any[]>(
      `${API_ENDPOINTS.users.nearbyPharmacies}?lat=${lat}&lng=${lng}&medicineId=${medicineId}&radius=${radius}`,
      { method: "GET" }
    ),

  searchMedicines: (name: string) =>
    gatewayFetch<any[]>(
      `${API_ENDPOINTS.users.medicinesSearch}?name=${encodeURIComponent(name)}`,
      { method: "GET" }
    ),

  getAlternativesWithStock: (medicineId: number | string, lat: number, lng: number, radius = 5) =>
    gatewayFetch<any[]>(
      `${API_ENDPOINTS.users.alternativesWithStock(medicineId)}?lat=${lat}&lng=${lng}&radius=${radius}`,
      { method: "GET" }
    ),
};

// 3. Medicine Service APIs (port 8083 via Gateway)
export const medicineApi = {
  searchMedicines: (name: string) =>
    gatewayFetch<any[]>(
      `${API_ENDPOINTS.medicines.search}?name=${encodeURIComponent(name)}`,
      { method: "GET" }
    ),

  getMedicineById: (id: number | string) =>
    gatewayFetch<any>(API_ENDPOINTS.medicines.byId(id), { method: "GET" }),

  getGenericAlternatives: (id: number | string) =>
    gatewayFetch<any[]>(API_ENDPOINTS.medicines.alternatives(id), { method: "GET" }),

  getAlternativesWithStock: (id: number | string, lat: number, lng: number, radius = 5) =>
    gatewayFetch<any[]>(
      `${API_ENDPOINTS.medicines.alternativesWithStock(id)}?lat=${lat}&lng=${lng}&radius=${radius}`,
      { method: "GET" }
    ),
};

// 4. Pharmacy Service APIs (port 8084 via Gateway)
export const pharmacyApi = {
  registerPharmacy: (data: any) =>
    gatewayFetch<string>(API_ENDPOINTS.pharmacy.register, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getPharmacyById: (id: number | string) =>
    gatewayFetch<any>(API_ENDPOINTS.pharmacy.byId(id), { method: "GET" }),

  getMyPharmacy: (ownerId: number | string) =>
    gatewayFetch<any>(API_ENDPOINTS.pharmacy.byOwner(ownerId), { method: "GET" }),

  updatePharmacy: (id: number | string, data: any) =>
    gatewayFetch<any>(API_ENDPOINTS.pharmacy.byId(id), {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deletePharmacy: async (id: number | string) => {
    try {
      return await gatewayFetch<any>(API_ENDPOINTS.pharmacy.byId(id), {
        method: "DELETE",
      });
    } catch {
      // Direct fallback to delete from pharmacy_db
      const res = await fetch(`/direct-api/pharmacy/${id}`, {
        method: "DELETE",
      });
      return await res.json();
    }
  },

  getNearbyPharmacies: (lat: number, lng: number, radius = 5, medicineId?: number | string) => {
    let url = `${API_ENDPOINTS.pharmacy.nearby}?lat=${lat}&lng=${lng}&radius=${radius}`;
    if (medicineId != null) {
      url += `&medicineId=${medicineId}`;
    }
    return gatewayFetch<any[]>(url, { method: "GET" });
  },

  getPharmaciesByCity: (city: string) =>
    gatewayFetch<any[]>(API_ENDPOINTS.pharmacy.byCity(city), { method: "GET" }),

  getPharmaciesHavingMedicine: (medicineId: number | string) =>
    gatewayFetch<any[]>(API_ENDPOINTS.pharmacy.havingMedicine(medicineId), { method: "GET" }),

  getInventory: () =>
    gatewayFetch<any[]>(API_ENDPOINTS.pharmacy.inventory, { method: "GET" }),

  addInventory: (data: {
    medicineId: number | string;
    medicineName?: string;
    quantity?: number;
    stockQuantity?: number;
    price: number;
    minAlertThreshold?: number;
    minThreshold?: number;
  }) =>
    gatewayFetch<any>(API_ENDPOINTS.pharmacy.inventory, {
      method: "POST",
      body: JSON.stringify({
        medicineId: Number(data.medicineId),
        quantity: Number(data.quantity ?? data.stockQuantity ?? 0),
        price: Number(data.price),
        minAlertThreshold: Number(data.minAlertThreshold ?? data.minThreshold ?? 10),
      }),
    }),

  updateInventory: (
    inventoryId: number | string,
    data: {
      price?: number;
      quantity?: number;
      stockQuantity?: number;
      minAlertThreshold?: number;
    }
  ) =>
    gatewayFetch<any>(API_ENDPOINTS.pharmacy.inventoryItem(inventoryId), {
      method: "PUT",
      body: JSON.stringify({
        price: data.price,
        quantity: data.quantity ?? data.stockQuantity ?? 0,
        minAlertThreshold: data.minAlertThreshold,
      }),
    }),

  deleteInventory: (inventoryId: number | string) =>
    gatewayFetch<void>(API_ENDPOINTS.pharmacy.inventoryItem(inventoryId), {
      method: "DELETE",
    }),

  ratePharmacy: (id: number | string, data: { rating: number; comment?: string }) =>
    gatewayFetch<any>(API_ENDPOINTS.pharmacy.rating(id), {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getRatings: (id: number | string) =>
    gatewayFetch<any[]>(API_ENDPOINTS.pharmacy.ratings(id), { method: "GET" }),

  getAverageRating: (id: number | string) =>
    gatewayFetch<any>(API_ENDPOINTS.pharmacy.averageRating(id), { method: "GET" }),
};

// 5. Emergency Service APIs (port 8085 via Gateway)
export const emergencyApi = {
  createEmergencyRequest: (data: any) =>
    gatewayFetch<any>(API_ENDPOINTS.emergency.create, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getActiveRequests: () =>
    gatewayFetch<any[]>(API_ENDPOINTS.emergency.active, { method: "GET" }),

  getNearbyRequests: (lat: number, lng: number, radius = 2) =>
    gatewayFetch<any[]>(
      `${API_ENDPOINTS.emergency.nearby}?lat=${lat}&lng=${lng}&radius=${radius}`,
      { method: "GET" }
    ),

  respondToRequest: (
    id: number | string,
    data: {
      pharmacyId: number | string;
      price: number;
      responseMessage?: string;
      readyInMinutes?: number;
      availableQuantity?: number;
      estimatedDeliveryMinutes?: number;
    }
  ) =>
    gatewayFetch<any>(API_ENDPOINTS.emergency.respond(id), {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateStatus: (id: number | string, status: string) =>
    gatewayFetch<any>(`${API_ENDPOINTS.emergency.status(id)}?status=${status}`, {
      method: "PUT",
    }),

  acceptResponse: (id: number | string, responseId: number | string) =>
    gatewayFetch<any>(API_ENDPOINTS.emergency.accept(id, responseId), {
      method: "POST",
    }),

  getRequestsByPatient: (patientId: number | string) =>
    gatewayFetch<any[]>(API_ENDPOINTS.emergency.patientRequests(patientId), {
      method: "GET",
    }),

  getResponsesByPharmacy: (pharmacyId: number | string) =>
    gatewayFetch<any[]>(API_ENDPOINTS.emergency.pharmacyResponses(pharmacyId), {
      method: "GET",
    }),
};

// 6. Notification Service APIs (port 8086 via Gateway)
export const notificationApi = {
  sendNotification: (data: { type: string; recipient: string; title: string; message: string }) =>
    gatewayFetch<any>(API_ENDPOINTS.notifications.send, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  sendEmail: (data: { recipientEmail: string; subject: string; body: string; sourceService?: string }) =>
    gatewayFetch<any>(API_ENDPOINTS.notifications.email, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  sendSms: (data: { recipientPhone: string; message: string; sourceService?: string }) =>
    gatewayFetch<any>(API_ENDPOINTS.notifications.sms, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getUserNotifications: (userId: string | number) =>
    gatewayFetch<any[]>(`${API_ENDPOINTS.notifications.user}?userId=${userId}`, {
      method: "GET",
    }),

  markAsRead: (id: number | string) =>
    gatewayFetch<any>(API_ENDPOINTS.notifications.markRead(id), {
      method: "PATCH",
    }),
};

// 7. Admin Service APIs (AdminPharmacyController & AdminMedicineController via Gateway)
export interface PharmacyAdminResponse {
  pharmacyId: number;
  name: string;
  pharmacyType?: string;
  licenseNumber: string;
  licenseDocumentUrl?: string;
  licenseExpiryDate?: string;
  contactPersonName?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  gstin?: string;
  pharmacistName?: string;
  pharmacistRegistrationNumber?: string;
  description?: string;
  isVerified?: boolean;
  verified?: boolean;
  verificationStatus?: "PENDING" | "VERIFIED" | "REJECTED" | string;
  rejectionReason?: string;
  averageRating?: number;
  totalRatings?: number;
}

export interface AdminMedicineRequest {
  name: string;
  genericName: string;
  manufacturer: string;
  strength: string;
  form: string;
  barcode?: number;
  requiresPrescription: string;
  search_keywords?: string[];
  category?: string;
  status?: "ACTIVE" | "INACTIVE" | string;
}

export interface AdminMedicineResponse {
  medId: number;
  name: string;
  genericName: string;
  manufacturer: string;
  strength: string;
  form: string;
  barcode?: number;
  requiresPrescription: string;
  search_keywords?: string[];
  category?: string;
  status?: string;
}

export interface AdminPaginatedMedicines {
  content: AdminMedicineResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export const adminApi = {
  getPendingPharmacies: () =>
    gatewayFetch<PharmacyAdminResponse[]>(API_ENDPOINTS.admin.pendingPharmacies, {
      method: "GET",
    }),

  getVerifiedPharmacies: () =>
    gatewayFetch<PharmacyAdminResponse[]>(API_ENDPOINTS.admin.verifiedPharmacies, {
      method: "GET",
    }),

  verifyPharmacy: (id: number | string) =>
    gatewayFetch<PharmacyAdminResponse>(API_ENDPOINTS.admin.verifyPharmacy(id), {
      method: "PUT",
    }),

  rejectPharmacy: (id: number | string, reason?: string) =>
    gatewayFetch<PharmacyAdminResponse>(
      `${API_ENDPOINTS.admin.rejectPharmacy(id)}${reason ? `?reason=${encodeURIComponent(reason)}` : ""}`,
      {
        method: "PUT",
        body: JSON.stringify({ effectiveReason: reason || "Rejected by admin" }),
      }
    ),

  getMedicines: (page = 0, size = 10, sortBy = "medId", sortDir = "asc") =>
    gatewayFetch<AdminPaginatedMedicines>(
      `${API_ENDPOINTS.admin.medicines}?page=${page}&size=${size}&sortBy=${sortBy}&sortDir=${sortDir}`,
      { method: "GET" }
    ),

  createMedicine: (data: AdminMedicineRequest) =>
    gatewayFetch<AdminMedicineResponse>(API_ENDPOINTS.admin.medicines, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateMedicine: (id: number | string, data: AdminMedicineRequest) =>
    gatewayFetch<AdminMedicineResponse>(API_ENDPOINTS.admin.medicineById(id), {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteMedicine: (id: number | string) =>
    gatewayFetch<{ message: string }>(API_ENDPOINTS.admin.medicineById(id), {
      method: "DELETE",
    }),
};

