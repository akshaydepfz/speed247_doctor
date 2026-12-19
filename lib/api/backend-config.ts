/**
 * Server-only backend URL (never use NEXT_PUBLIC_ for the EC2 address).
 * Client code must call `/api/backend/*` instead.
 */
export function getBackendApiUrl(): string | undefined {
  const url = process.env.BACKEND_API_URL?.trim();
  if (!url) return undefined;
  return url.replace(/\/$/, "");
}

export function isBackendConfigured(): boolean {
  return Boolean(getBackendApiUrl());
}

/** Only paths under this prefix may be forwarded through the proxy. */
export const BACKEND_API_PATH_PREFIX = "api/v1/";

export const BACKEND_PROXY_REQUEST_TIMEOUT_MS = 30_000;