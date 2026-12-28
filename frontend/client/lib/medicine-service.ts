import { API_ENDPOINTS, medicineApi } from "./api";
import { gatewayFetch } from "./gateway-client";

export interface CentralMedicine {
  id: string; // medicineId
  name: string;
  genericName: string;
  category: string;
  manufacturer: string;
  dosageForm: string; // e.g. "Tablet - 650mg"
}

// Normalized fallback catalog for local testing if the medicine-service backend is offline
export const FALLBACK_CENTRAL_MEDICINES: CentralMedicine[] = [];

/**
 * Normalizes any medicine payload shape from various centralized service formats
 */
export function normalizeCentralMedicine(raw: any): CentralMedicine {
  const strengthStr = raw.strength ? ` - ${raw.strength}` : "";
  const formStr = raw.form || raw.dosageForm || raw.dosage_form || raw.dosage || "Tablet";
  return {
    id: String(raw.medId || raw.id || raw.medicineId || raw._id || ""),
    name: String(raw.name || raw.brandName || raw.medicineName || "Unknown Medicine"),
    genericName: String(
      raw.genericName || raw.generic_name || raw.saltComposition || raw.composition || "N/A"
    ),
    category: String(raw.category || raw.therapeuticCategory || "General Medicine"),
    manufacturer: String(raw.manufacturer || raw.company || raw.mfr || "Standard Pharmaceuticals"),
    dosageForm: String(`${formStr}${strengthStr}`),
  };
}

/**
 * Filter from local fallback catalog (empty when mock data is removed)
 */
export function searchFallbackMedicines(_query: string): CentralMedicine[] {
  return [];
}

/**
 * Search centralized medicine service
 * Fetches from /api/medicines/search?name=:query through API Gateway with auth
 */
export async function searchCentralMedicines(
  query: string,
  options?: { signal?: AbortSignal; allowFallbackOnFailure?: boolean }
): Promise<CentralMedicine[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  try {
    const data = await gatewayFetch<any[]>(
      `${API_ENDPOINTS.medicines.search}?name=${encodeURIComponent(trimmed)}`,
      {
        method: "GET",
        signal: options?.signal,
      }
    );

    let rawList: any[] = [];
    if (Array.isArray(data)) {
      rawList = data;
    } else if (Array.isArray((data as any)?.medicines)) {
      rawList = (data as any).medicines;
    } else if (Array.isArray((data as any)?.results)) {
      rawList = (data as any).results;
    } else if (Array.isArray((data as any)?.data)) {
      rawList = (data as any).data;
    }

    return rawList.map(normalizeCentralMedicine);
  } catch (err: any) {
    if (err.name === "AbortError") {
      throw err;
    }

    if (options?.allowFallbackOnFailure) {
      console.warn("[MedicineService] Failed to reach API, using fallback demo catalog:", err);
      return searchFallbackMedicines(trimmed);
    }

    throw new Error(
      err.message ||
        `Unable to reach centralized medicine-service. Check network connection or API service status.`
    );
  }
}
