/** Same-origin proxy mount (browser never calls the EC2 host directly). */
export const CLIENT_API_PROXY_BASE = "/api/backend";

function getServerBackendBaseUrl(): string | undefined {
  const url = process.env.BACKEND_API_URL?.trim();
  if (!url) return undefined;
  return url.replace(/\/$/, "");
}

/**
 * Base URL for backend API calls from the current runtime.
 * - Browser: `/api/backend` (HTTPS same-origin on Vercel)
 * - Server: `BACKEND_API_URL` when configured (direct hop, avoids proxy loop)
 */
export function getApiBaseUrl(): string | undefined {
  if (typeof window !== "undefined") {
    return CLIENT_API_PROXY_BASE;
  }
  return getServerBackendBaseUrl();
}

export function isApiBaseConfigured(): boolean {
  if (typeof window !== "undefined") {
    return true;
  }
  return Boolean(getServerBackendBaseUrl());
}

export function joinApiUrl(base: string, apiPath: string): string {
  const normalizedPath = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
  return `${base.replace(/\/$/, "")}${normalizedPath}`;
}