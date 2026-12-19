import { NextRequest, NextResponse } from "next/server";
import {
  BACKEND_API_PATH_PREFIX,
  BACKEND_PROXY_REQUEST_TIMEOUT_MS,
  getBackendApiUrl,
} from "@/lib/api/backend-config";

const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "host",
]);

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
]);

const RESPONSE_HEADERS_TO_FORWARD = new Set([
  "content-type",
  "content-length",
  "etag",
  "last-modified",
  "x-request-id",
  "x-correlation-id",
]);

function buildForwardRequestHeaders(request: NextRequest): Headers {
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_REQUEST_HEADERS.has(lower)) return;
    if (lower === "cookie") return;
    headers.set(key, value);
  });
  if (!headers.has("accept")) {
    headers.set("Accept", "application/json");
  }
  return headers;
}

function buildProxyResponseHeaders(upstream: Response): Headers {
  const headers = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_RESPONSE_HEADERS.has(lower)) return;
    if (RESPONSE_HEADERS_TO_FORWARD.has(lower)) {
      headers.set(key, value);
    }
  });
  headers.set("Cache-Control", "no-store, private");
  headers.set("Pragma", "no-cache");
  return headers;
}

function isAllowedBackendPath(path: string): boolean {
  if (!path.startsWith(BACKEND_API_PATH_PREFIX)) return false;
  if (path.includes("..") || path.includes("//")) return false;
  return true;
}

function backendTargetMatchesConfiguredBase(target: URL, backendBase: string): boolean {
  try {
    const allowed = new URL(backendBase.endsWith("/") ? backendBase : `${backendBase}/`);
    return target.protocol === allowed.protocol && target.host === allowed.host;
  } catch {
    return false;
  }
}

export async function proxyBackendRequest(
  request: NextRequest,
  pathSegments: string[],
): Promise<NextResponse> {
  const backendBase = getBackendApiUrl();
  if (!backendBase) {
    return NextResponse.json(
      { message: "Backend API is not configured on this deployment." },
      {
        status: 503,
        headers: { "Cache-Control": "no-store, private" },
      },
    );
  }

  const path = pathSegments.map((segment) => decodeURIComponent(segment)).join("/");
  if (!isAllowedBackendPath(path)) {
    return NextResponse.json(
      { message: "This API path is not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store, private" } },
    );
  }

  const search = request.nextUrl.search;
  let target: URL;
  try {
    target = new URL(`${path}${search}`, `${backendBase}/`);
  } catch {
    return NextResponse.json(
      { message: "Invalid upstream request." },
      { status: 400, headers: { "Cache-Control": "no-store, private" } },
    );
  }

  if (!backendTargetMatchesConfiguredBase(target, backendBase)) {
    return NextResponse.json(
      { message: "Upstream target is not permitted." },
      { status: 403, headers: { "Cache-Control": "no-store, private" } },
    );
  }

  const method = request.method.toUpperCase();
  const hasBody = !["GET", "HEAD"].includes(method);

  try {
    const upstream = await fetch(target, {
      method,
      headers: buildForwardRequestHeaders(request),
      body: hasBody ? request.body : undefined,
      duplex: hasBody ? "half" : undefined,
      signal: AbortSignal.timeout(BACKEND_PROXY_REQUEST_TIMEOUT_MS),
      cache: "no-store",
    } as RequestInit);

    return new NextResponse(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: buildProxyResponseHeaders(upstream),
    });
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === "TimeoutError";
    return NextResponse.json(
      {
        message: timedOut
          ? "The backend API did not respond in time. Please try again."
          : "Unable to reach the backend API. Please try again later.",
      },
      {
        status: timedOut ? 504 : 502,
        headers: { "Cache-Control": "no-store, private" },
      },
    );
  }
}