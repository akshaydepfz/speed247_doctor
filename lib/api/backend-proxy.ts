import { NextRequest, NextResponse } from "next/server";
import {
  BACKEND_API_PATH_PREFIX,
  BACKEND_PROXY_REQUEST_TIMEOUT_MS,
  buildBackendUpstreamUrl,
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
  "content-length",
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

function buildForwardRequestHeaders(
  request: NextRequest,
  body: ArrayBuffer | undefined,
): Headers {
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
  if (body && body.byteLength > 0 && !headers.has("content-type")) {
    headers.set("Content-Type", "application/json");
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

function defaultPortForProtocol(protocol: string): string {
  return protocol === "https:" ? "443" : "80";
}

function resolvePort(url: URL): string {
  return url.port || defaultPortForProtocol(url.protocol);
}

function backendTargetMatchesConfiguredBase(target: URL, backendBase: string): boolean {
  try {
    const allowed = new URL(backendBase.endsWith("/") ? backendBase : `${backendBase}/`);
    return (
      target.protocol === allowed.protocol &&
      target.hostname === allowed.hostname &&
      resolvePort(target) === resolvePort(allowed)
    );
  } catch {
    return false;
  }
}

const PROXY_ERROR_HEADER = "X-Speed247-Proxy-Error";

function proxyForbiddenResponse(
  code: "path-not-allowed" | "upstream-not-permitted",
  message: string,
): NextResponse {
  return NextResponse.json(
    { message },
    {
      status: 403,
      headers: {
        "Cache-Control": "no-store, private",
        [PROXY_ERROR_HEADER]: code,
      },
    },
  );
}

function logUpstreamFailure(context: {
  method: string;
  upstreamUrl: string;
  error: unknown;
}): void {
  let host = "unknown";
  let pathname = "";
  try {
    const parsed = new URL(context.upstreamUrl);
    host = parsed.host;
    pathname = parsed.pathname;
  } catch {
    pathname = context.upstreamUrl;
  }

  const err = context.error;
  const errName = err instanceof Error ? err.name : "Error";
  const errCode =
    err && typeof err === "object" && "code" in err
      ? String((err as { code?: string }).code)
      : undefined;
  const errMessage = err instanceof Error ? err.message : String(err);

  console.error("[api/backend] upstream request failed", {
    method: context.method,
    host,
    path: pathname,
    errorName: errName,
    errorCode: errCode,
    errorMessage: errMessage.slice(0, 240),
  });
}

async function readProxyRequestBody(
  request: NextRequest,
  method: string,
): Promise<ArrayBuffer | undefined> {
  if (["GET", "HEAD"].includes(method)) return undefined;
  try {
    return await request.arrayBuffer();
  } catch {
    return undefined;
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

  const restPath = pathSegments.map((segment) => decodeURIComponent(segment)).join("/");
  if (!isAllowedBackendPath(restPath)) {
    return proxyForbiddenResponse(
      "path-not-allowed",
      "This API path is not allowed.",
    );
  }

  const search = request.nextUrl.search;
  const upstreamUrlString = buildBackendUpstreamUrl(backendBase, restPath, search);

  let target: URL;
  try {
    target = new URL(upstreamUrlString);
  } catch {
    return NextResponse.json(
      { message: "Invalid upstream request." },
      { status: 400, headers: { "Cache-Control": "no-store, private" } },
    );
  }

  if (!backendTargetMatchesConfiguredBase(target, backendBase)) {
    console.error("[api/backend] upstream host guard rejected target", {
      configuredHost: backendBase,
      targetHost: target.host,
      path: target.pathname,
    });
    return proxyForbiddenResponse(
      "upstream-not-permitted",
      "Upstream target is not permitted.",
    );
  }

  const method = request.method.toUpperCase();
  const body = await readProxyRequestBody(request, method);
  const headers = buildForwardRequestHeaders(request, body);

  try {
    const upstream = await fetch(target, {
      method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      signal: AbortSignal.timeout(BACKEND_PROXY_REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });

    if (upstream.status === 403) {
      console.error("[api/backend] upstream returned 403", {
        method,
        path: target.pathname,
      });
    }

    return new NextResponse(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: buildProxyResponseHeaders(upstream),
    });
  } catch (error) {
    logUpstreamFailure({ method, upstreamUrl: target.toString(), error });

    const timedOut =
      error instanceof DOMException && error.name === "TimeoutError";
    const connectionRefused =
      error instanceof Error &&
      ("code" in error
        ? (error as NodeJS.ErrnoException).code === "ECONNREFUSED"
        : /ECONNREFUSED|connect ECONNREFUSED/i.test(error.message));
    const connectionTimedOut =
      error instanceof Error &&
      ("code" in error
        ? (error as NodeJS.ErrnoException).code === "ETIMEDOUT"
        : /ETIMEDOUT|timed out/i.test(error.message));

    let message = "Unable to reach the backend API. Please try again later.";
    if (timedOut || connectionTimedOut) {
      message =
        "The backend API did not respond in time. Check BACKEND_API_URL and the server security group.";
    } else if (connectionRefused) {
      message =
        "The backend API refused the connection. Verify BACKEND_API_URL and that the port is open publicly.";
    }

    return NextResponse.json(
      { message },
      {
        status: timedOut || connectionTimedOut ? 504 : 502,
        headers: { "Cache-Control": "no-store, private" },
      },
    );
  }
}