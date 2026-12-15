export function getApiBaseUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!url) return undefined;
  return url.replace(/\/$/, "");
}

export function isApiBaseConfigured(): boolean {
  return Boolean(getApiBaseUrl());
}