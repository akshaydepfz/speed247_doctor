import { getFirebaseAuth } from "@/lib/firebase";
import { getApiBaseUrl, joinApiUrl } from "./api-config";

export async function getFirebaseIdToken(
  forceRefresh = false,
): Promise<string | null> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

function resolveRequestUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    throw new Error(
      "Direct backend URLs are not allowed from the browser. Use /api/backend paths.",
    );
  }
  if (path.startsWith("/")) {
    return path;
  }
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error(
      "API proxy is not available. Set BACKEND_API_URL on the server.",
    );
  }
  return joinApiUrl(baseUrl, path);
}

export async function authenticatedApiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const url = resolveRequestUrl(path);
  const token = await getFirebaseIdToken();
  const headers = new Headers(init.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  return fetch(url, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });
}