import { NextRequest, NextResponse } from "next/server";

/** Vercel serverless request body limit is ~4.5 MB; keep headroom. */
const MAX_PROXY_BYTES = 4 * 1024 * 1024;

function allowedS3Hosts(): string[] {
  const fromEnv = process.env.S3_PRESIGNED_PUT_HOSTS?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (fromEnv?.length) return fromEnv;
  return ["speed24-storage.s3.ap-southeast-2.amazonaws.com"];
}

function isAllowedPresignedPutUrl(uploadUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(uploadUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const hosts = allowedS3Hosts();
  return hosts.some(
    (host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`),
  );
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: { message: "Invalid upload form data." } },
      { status: 400 },
    );
  }

  const uploadUrl = form.get("uploadUrl");
  const contentType = form.get("contentType");
  const file = form.get("file");

  if (
    typeof uploadUrl !== "string" ||
    typeof contentType !== "string" ||
    !(file instanceof File)
  ) {
    return NextResponse.json(
      { error: { message: "Missing uploadUrl, contentType, or file." } },
      { status: 400 },
    );
  }

  if (!isAllowedPresignedPutUrl(uploadUrl)) {
    return NextResponse.json(
      { error: { message: "Upload destination is not allowed." } },
      { status: 403 },
    );
  }

  if (file.size > MAX_PROXY_BYTES) {
    return NextResponse.json(
      {
        error: {
          message:
            "This file is too large for browser proxy upload (max 4 MB). Compress it or configure S3 CORS for direct upload.",
        },
      },
      { status: 413 },
    );
  }

  const body = Buffer.from(await file.arrayBuffer());
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body,
  });

  if (!putRes.ok) {
    const detail = await putRes.text().catch(() => "");
    console.error("S3 presigned PUT failed", putRes.status, detail.slice(0, 500));
    return NextResponse.json(
      { error: { message: "Upload to secure storage failed." } },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}