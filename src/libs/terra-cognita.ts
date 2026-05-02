import style from "./style";
import type {StyleSpecificationWithId} from "./definitions";

const TOKEN_STORAGE_KEY = "tc_token";
const DEFAULT_API_BASE = "/api";


export const TERRA_COGNITA_PROJECT_NAME = "Terra Cognita Map Editor";
export const FEATURE_DISABLED_MESSAGE = "Feature disabled. Please contact admin or purchase access.";
export const SESSION_EXPIRED_MESSAGE = "Session expired. Please login again.";
export const SAVE_SUCCESS_MESSAGE = "Style saved successfully";
export const SAVE_FAILED_MESSAGE = "Failed to save style";

type BackendStyleResponse = {
  style?: StyleSpecificationWithId
  mapStyle?: StyleSpecificationWithId
};

function trimTrailingSlash(value: string) {
  return value.replace(/\/+$/, "");
}

export function getApiBaseUrl() {
  const params = new URLSearchParams(window.location.search);
  const configuredBase =
    params.get("tcApiBase") ||
    window.localStorage.getItem("tc_api_base") ||
    import.meta.env.VITE_TC_API_BASE ||
    DEFAULT_API_BASE;

  return trimTrailingSlash(configuredBase);
}

export function createApiUrl(path: string, params?: Record<string, string>) {
 
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const baseUrl = getApiBaseUrl();
  const url = baseUrl.startsWith("http")
    ? new URL(normalizedPath, `${baseUrl}/`)
    : new URL(`${baseUrl}${normalizedPath}`, window.location.origin);

  Object.entries(params || {}).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  return url.toString();
}


export function getMapIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("tcMapId") || params.get("mapId");
}

export function getLoginUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("loginUrl") || window.localStorage.getItem("tc_login_url");
}

export function getAuthToken() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("tcToken") || window.localStorage.getItem(TOKEN_STORAGE_KEY);

  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }

  return token;
}

export function clearAuthToken() {
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function redirectToLoginIfConfigured() {
  const loginUrl = getLoginUrl();

  if (loginUrl) {
    window.location.assign(loginUrl);
  }
}

export function getResponseMessage(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json()
      .then((body: {message?: string; error?: string}) => body.message || body.error || "")
      .catch(() => "");
  }

  if (contentType.includes("text/html")) {
    return Promise.resolve(response.statusText || "Request failed");
  }

  return response.text().catch(() => "");
}
export async function loadBackendStyle(): Promise<StyleSpecificationWithId> {
  const mapId = getMapIdFromUrl();
  const token = getAuthToken();

  if (!mapId) {
    throw new Error("Map ID missing from URL");
  }

  if (!token) {
    redirectToLoginIfConfigured();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }

  // ✅ Use /styles/current (not /styles/load)
  const response = await fetch(createApiUrl("/styles/current", { mapId }), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401) {
    clearAuthToken();
    redirectToLoginIfConfigured();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }

  if (!response.ok) {
    const message = await getResponseMessage(response);
    throw new Error(message || "Failed to load style");
  }

  const body = await response.json() as StyleSpecificationWithId | BackendStyleResponse;
  const mapStyle = "version" in body ? body : (body.style || body.mapStyle);
  return style.ensureStyleValidity(mapStyle || style.emptyStyle);
}

export function notifyStyleSaved(mapId: string, mapStyle: StyleSpecificationWithId) {
  const payload = {
    type: "terra-cognita:style-saved",
    mapId,
    style: mapStyle,
  };

  window.dispatchEvent(new CustomEvent("terra-cognita:style-saved", {detail: payload}));

  if (window.parent && window.parent !== window) {
    window.parent.postMessage(payload, window.location.origin);
  }

  try {
    const channel = new BroadcastChannel("terra-cognita-map-style");
    channel.postMessage(payload);
    channel.close();
  } catch {
    // BroadcastChannel is optional; postMessage and the storage event cover common embeds.
  }

  window.localStorage.setItem("terra-cognita:last-saved-style", JSON.stringify({
    mapId,
    savedAt: new Date().toISOString(),
    style: mapStyle,
  }));
}
