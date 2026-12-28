/**
 * Centralized API Gateway Client
 * All requests route through the Spring Cloud API Gateway at http://localhost:8080
 */

const TOKEN_KEY = "medifind:jwt-token";
const USER_ID_KEY = "medifind:user-id";
const USER_ROLE_KEY = "medifind:user-role";

export const GATEWAY_BASE_URL =
  import.meta.env.VITE_API_GATEWAY_URL ?? "";

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem(USER_ROLE_KEY);
}

export function getAuthUserId(): number | null {
  const val = localStorage.getItem(USER_ID_KEY);
  return val ? parseInt(val, 10) : null;
}

export function setAuthUserId(id: number | string): void {
  localStorage.setItem(USER_ID_KEY, String(id));
}

export function getAuthRole(): string | null {
  return localStorage.getItem(USER_ROLE_KEY);
}

export function setAuthRole(role: string): void {
  localStorage.setItem(USER_ROLE_KEY, role);
}

export interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
}

/**
 * Standard gateway fetch wrapper
 */
export async function gatewayFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${GATEWAY_BASE_URL}${normalizedPath}`;

  const headers = new Headers(options.headers || {});
  
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  if (options.body && typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!options.skipAuth) {
    const token = getAuthToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    const userId = getAuthUserId();
    if (userId && !headers.has("X-User-Id")) {
      headers.set("X-User-Id", String(userId));
    }
    const role = getAuthRole();
    if (role && !headers.has("X-User-Role")) {
      headers.set("X-User-Role", role);
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const responseText = await response.text().catch(() => "");

  if (!response.ok) {
    let errorMsg = `Gateway responded with ${response.status} ${response.statusText}`;
    if (responseText && responseText.trim()) {
      try {
        const errorJson = JSON.parse(responseText);
        errorMsg =
          errorJson.message ||
          errorJson.error ||
          (typeof errorJson === "string" ? errorJson : responseText.trim());
      } catch {
        errorMsg = responseText.trim();
      }
    }

    // Auto-redirect to appropriate login page on 401 (Unauthorized) or 403 (Forbidden)
    if (response.status === 401 || response.status === 403) {
      clearAuthSession();
      if (typeof window !== "undefined") {
        const currentPath = window.location.pathname;
        if (currentPath.startsWith("/admin")) {
          if (currentPath !== "/admin/login" && currentPath !== "/admin/auth") {
            window.location.href = "/admin/login";
          }
        } else if (currentPath.startsWith("/pharmacy-dashboard")) {
          if (currentPath !== "/pharmacist-auth") {
            window.location.href = "/pharmacist-auth";
          }
        } else if (currentPath.startsWith("/dashboard") || currentPath.startsWith("/user-dashboard")) {
          if (currentPath !== "/auth" && currentPath !== "/login") {
            window.location.href = "/login";
          }
        }
      }
    }

    throw new Error(errorMsg);
  }

  // Handle 204 No Content or empty response body
  if (response.status === 204 || !responseText || !responseText.trim()) {
    return {} as T;
  }

  try {
    return JSON.parse(responseText) as T;
  } catch {
    // If response was 2xx success but returned plain text instead of JSON
    return responseText as unknown as T;
  }
}

