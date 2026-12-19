import { authenticatedApiFetch } from "./authenticated-fetch";
import { getApiBaseUrl, joinApiUrl } from "./api-config";

export type DoctorProfileDocumentApi = {
  id: string;
  title: string;
  fileName: string;
  uploadedAt: string;
  status: "verified" | "pending";
  fileUrl?: string;
};

export type DoctorProfileApi = {
  fullName: string;
  professionalEmail: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  alternateContact: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pinCode: string;
  medicalRegistrationNumber: string;
  registrationCouncil: string;
  registrationState: string;
  registrationYear: string;
  registrationType: string;
  professionalDisplayName: string;
  primarySpecialization: string;
  additionalSpecializations: string[];
  qualifications: string[];
  yearsOfExperience: string;
  medicalCollege: string;
  additionalQualifications: string[];
  professionalBio: string;
  hospitalClinicName: string;
  currentDesignation: string;
  practiceCity: string;
  practiceAddress: string;
  practiceState: string;
  practicePinCode: string;
  clinicLocationNotes: string;
  practicingIndependently: boolean;
  consultationType: string;
  languagesSpoken: string[];
  consultationFee: number;
  practiceLatitude: number | null;
  practiceLongitude: number | null;
  profilePhotoUrl: string;
  accountStatus: string;
  registrationStatus: string;
  documents: DoctorProfileDocumentApi[];
  updatedAt: string;
};

export type DoctorProfileUpdateApi = {
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pinCode: string;
  alternateContact: string;
  yearsOfExperience: string;
  languagesSpoken: string[];
  professionalBio: string;
  hospitalClinicName: string;
  currentDesignation: string;
  practiceCity: string;
  practiceAddress: string;
  practiceState: string;
  practicePinCode: string;
  clinicLocationNotes: string;
  consultationFee: number;
  practiceLatitude: number | null;
  practiceLongitude: number | null;
};

export type DoctorProfileResult =
  | { kind: "success"; data: DoctorProfileApi }
  | {
      kind: "error";
      code:
        | "not_configured"
        | "request_failed"
        | "forbidden"
        | "not_found"
        | "validation"
        | "server_rejected";
      message: string;
    };

function profileUrl(): string | undefined {
  const base = getApiBaseUrl();
  if (!base) return undefined;
  return joinApiUrl(base, "/api/v1/doctor/profile");
}

function parseEnvelope(body: unknown): DoctorProfileApi | null {
  const envelope = body as { data?: DoctorProfileApi };
  const data = envelope?.data;
  if (!data) return null;
  const hasIdentity =
    Boolean(data.fullName?.trim()) ||
    Boolean(data.professionalDisplayName?.trim()) ||
    Boolean(data.phoneNumber?.trim());
  if (!hasIdentity) return null;
  return {
    ...data,
    fullName: data.fullName ?? "",
    professionalDisplayName: data.professionalDisplayName ?? "",
    practiceLatitude: data.practiceLatitude ?? null,
    practiceLongitude: data.practiceLongitude ?? null,
    languagesSpoken: data.languagesSpoken ?? [],
    documents: data.documents ?? [],
  };
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      message?: string;
      error?: { message?: string };
    };
    if (body.error?.message) return body.error.message;
    if (body.message) return body.message;
  } catch {
    /* default */
  }
  return "Request failed.";
}

export async function fetchDoctorProfile(): Promise<DoctorProfileResult> {
  const url = profileUrl();
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Profile API is not configured.",
    };
  }
  try {
    const response = await authenticatedApiFetch(url, { method: "GET" });
    if (response.status === 403) {
      return {
        kind: "error",
        code: "forbidden",
        message: await readErrorMessage(response),
      };
    }
    if (response.status === 404) {
      return {
        kind: "error",
        code: "not_found",
        message: await readErrorMessage(response),
      };
    }
    if (!response.ok) {
      return {
        kind: "error",
        code: "server_rejected",
        message: await readErrorMessage(response),
      };
    }
    const parsed = parseEnvelope(await response.json());
    if (!parsed) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Profile response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not load your profile.",
    };
  }
}

export async function saveDoctorProfile(
  input: DoctorProfileUpdateApi,
): Promise<DoctorProfileResult> {
  const url = profileUrl();
  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message: "Profile API is not configured.",
    };
  }
  try {
    const response = await authenticatedApiFetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (response.status === 400) {
      return {
        kind: "error",
        code: "validation",
        message: await readErrorMessage(response),
      };
    }
    if (!response.ok) {
      return {
        kind: "error",
        code: "server_rejected",
        message: await readErrorMessage(response),
      };
    }
    const parsed = parseEnvelope(await response.json());
    if (!parsed) {
      return {
        kind: "error",
        code: "request_failed",
        message: "Save response was missing expected fields.",
      };
    }
    return { kind: "success", data: parsed };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message: "Could not save profile changes.",
    };
  }
}