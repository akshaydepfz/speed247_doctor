import { NextResponse } from "next/server";
import { loginDoctorWithIdToken } from "@/lib/api/doctor-auth";
import {
  createSessionPayload,
  DOCTOR_SESSION_COOKIE,
  getSessionSecret,
  sealDoctorSession,
} from "@/lib/auth/session-token";

type SessionPostBody = {
  idToken?: string;
};

export async function POST(request: Request) {
  const secret = getSessionSecret();
  if (!secret) {
    return NextResponse.json(
      {
        message:
          "Server session secret is not configured. Set AUTH_SESSION_SECRET.",
      },
      { status: 500 },
    );
  }

  let body: SessionPostBody;
  try {
    body = (await request.json()) as SessionPostBody;
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  const idToken = body.idToken?.trim();
  if (!idToken) {
    return NextResponse.json({ message: "Missing idToken." }, { status: 400 });
  }

  const loginResult = await loginDoctorWithIdToken(idToken);

  if (loginResult.kind === "unauthorized") {
    return NextResponse.json({ message: loginResult.message }, { status: 401 });
  }

  if (loginResult.kind === "forbidden") {
    return NextResponse.json({ message: loginResult.message }, { status: 403 });
  }

  if (loginResult.kind === "error") {
    return NextResponse.json({ message: loginResult.message }, { status: 502 });
  }

  const access =
    loginResult.kind === "active"
      ? "active"
      : loginResult.kind === "not_registered"
        ? "registering"
        : "onboarding";
  const doctorId =
    loginResult.kind === "active"
      ? loginResult.doctor.id
      : loginResult.kind === "registration_required"
        ? loginResult.doctor?.id ?? null
        : null;

  const payload = createSessionPayload(access, doctorId);
  const sealed = await sealDoctorSession(payload, secret);

  const response = NextResponse.json({
    access,
    doctorId,
  });

  response.cookies.set(DOCTOR_SESSION_COOKIE, sealed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor((payload.exp - Date.now()) / 1000),
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(DOCTOR_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}