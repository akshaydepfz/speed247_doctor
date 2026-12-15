export type DoctorSessionAccess = "active" | "onboarding" | "registering";

export type DoctorSessionPayload = {
  v: 1;
  access: DoctorSessionAccess;
  doctorId: string | null;
  exp: number;
};

const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  const base64 =
    typeof btoa !== "undefined"
      ? btoa(binary)
      : Buffer.from(bytes).toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (padded.length % 4)) % 4;
  const base64 = padded + "=".repeat(padLength);
  const binary =
    typeof atob !== "undefined"
      ? atob(base64)
      : Buffer.from(base64, "base64").toString("binary");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function signPayload(
  payloadJson: string,
  secret: string,
): Promise<string> {
  const key = await importHmacKey(secret);
  const data = new TextEncoder().encode(payloadJson);
  const signature = await crypto.subtle.sign("HMAC", key, data);
  return encodeBase64Url(new Uint8Array(signature));
}

export function getSessionSecret(): string | undefined {
  return process.env.AUTH_SESSION_SECRET?.trim() || undefined;
}

export function createSessionPayload(
  access: DoctorSessionAccess,
  doctorId: string | null,
): DoctorSessionPayload {
  return {
    v: 1,
    access,
    doctorId,
    exp: Date.now() + SESSION_MAX_AGE_MS,
  };
}

export async function sealDoctorSession(
  payload: DoctorSessionPayload,
  secret: string,
): Promise<string> {
  const json = JSON.stringify(payload);
  const encoded = encodeBase64Url(new TextEncoder().encode(json));
  const signature = await signPayload(json, secret);
  return `${encoded}.${signature}`;
}

export async function openDoctorSession(
  token: string,
  secret: string,
): Promise<DoctorSessionPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  try {
    const json = new TextDecoder().decode(decodeBase64Url(encoded));
    const key = await importHmacKey(secret);
    const signatureBytes = new Uint8Array(decodeBase64Url(signature));
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      new TextEncoder().encode(json),
    );
    if (!valid) return null;

    const payload = JSON.parse(json) as DoctorSessionPayload;
    if (payload.v !== 1 || typeof payload.exp !== "number") return null;
    if (payload.exp < Date.now()) return null;
    if (
      payload.access !== "active" &&
      payload.access !== "onboarding" &&
      payload.access !== "registering"
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export const DOCTOR_SESSION_COOKIE = "speed247_doctor_session";