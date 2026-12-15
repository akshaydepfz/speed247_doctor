import { getFirebaseAuth } from "@/lib/firebase";
import { getApiBaseUrl } from "./api-config";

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

export async function authenticatedApiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const baseUrl = getApiBaseUrl();
  const isAbsolute = path.startsWith("http");
  if (!isAbsolute && !baseUrl) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured.");
  }

  const token = await getFirebaseIdToken();
  const headers = new Headers(init.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const url = isAbsolute ? path : `${baseUrl}${path}`;
  return fetch(url, { ...init, headers });
}