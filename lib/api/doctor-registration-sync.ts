import { consultationFeeToApiValue } from "@/lib/validation/practice-details-schema";
import {
  readPersonalDetailsDraft,
  type DocumentsDraft,
  type MedicalRegistrationDraft,
  type PersonalDetailsDraft,
  type PracticeDetailsDraft,
  type ProfessionalDetailsDraft,
} from "@/lib/onboarding/onboarding-persistence";
import { authenticatedApiFetch } from "./authenticated-fetch";
import { getApiBaseUrl, isApiBaseConfigured, joinApiUrl } from "./api-config";
import {
  buildDoctorApplicationPayload,
  type DoctorApplicationDocumentSummary,
} from "./doctor-application-submission";

function stepUrl(segment: string): string | undefined {
  const base = getApiBaseUrl();
  if (!base) return undefined;
  return joinApiUrl(base, `/api/v1/doctor/registration/${segment}`);
}

async function putStep(
  segment: string,
  body: unknown,
): Promise<{ ok: boolean; message?: string }> {
  const url = stepUrl(segment);
  if (!url) {
    return { ok: false, message: "API not configured" };
  }
  try {
    const response = await authenticatedApiFetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      let message = "Could not save to server.";
      try {
        const json = (await response.json()) as {
          message?: string;
          error?: { message?: string };
        };
        message = json.error?.message ?? json.message ?? message;
      } catch {
        /* default */
      }
      return { ok: false, message };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: "Network error while saving." };
  }
}

export async function syncPersonalRegistrationStep(
  draft: PersonalDetailsDraft,
): Promise<{ ok: boolean; message?: string }> {
  if (!isApiBaseConfigured()) return { ok: false, message: "API not configured" };
  const { profilePhotoDataUrl: _blob, ...rest } = draft;
  return putStep("personal", {
    ...rest,
    hasProfilePhoto: Boolean(
      draft.profilePhotoDataUrl ||
        draft.profilePhotoStorageKey ||
        draft.profilePhotoUrl,
    ),
  });
}

export async function syncMedicalRegistrationStep(
  draft: MedicalRegistrationDraft,
): Promise<{ ok: boolean; message?: string }> {
  if (!isApiBaseConfigured()) return { ok: false, message: "API not configured" };
  return putStep("medical", draft);
}

export async function syncProfessionalRegistrationStep(
  draft: ProfessionalDetailsDraft,
): Promise<{ ok: boolean; message?: string }> {
  if (!isApiBaseConfigured()) return { ok: false, message: "API not configured" };
  return putStep("professional", draft);
}

export async function syncPracticeRegistrationStep(
  draft: PracticeDetailsDraft,
): Promise<{ ok: boolean; message?: string }> {
  if (!isApiBaseConfigured()) return { ok: false, message: "API not configured" };
  return putStep("practice", {
    ...draft,
    consultationFee: consultationFeeToApiValue(draft.consultationFee),
  });
}

function summarizeDocumentsForSync(
  draft: DocumentsDraft,
  personal?: PersonalDetailsDraft | null,
): DoctorApplicationDocumentSummary[] {
  const personalDraft = personal ?? readPersonalDetailsDraft();
  const payload = buildDoctorApplicationPayload({
    email: "",
    mobileE164: "",
    personal: personalDraft ?? {
      fullLegalName: "",
      professionalEmail: "",
      dateOfBirth: "",
      gender: "",
      alternateContact: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      pinCode: "",
      profilePhotoDataUrl: null,
      profilePhotoName: null,
      profilePhotoStorageKey: null,
      profilePhotoUrl: null,
    },
    medical: {
      medicalRegistrationNumber: "",
      registrationCouncil: "",
      registrationState: "",
      registrationYear: "",
      registrationType: "",
    },
    professional: {
      professionalDisplayName: "",
      primarySpecialization: "",
      additionalSpecializations: [],
      qualifications: [],
      yearsOfExperience: "",
      medicalCollege: "",
      additionalQualifications: [],
      professionalBio: "",
    },
    practice: {
      hospitalClinicName: "",
      currentDesignation: "",
      practiceCity: "",
      practiceAddress: "",
      practicingIndependently: false,
      consultationType: "",
      languagesSpoken: [],
      consultationFee: "",
      practiceLatitude: null,
      practiceLongitude: null,
    },
    documents: draft,
  });
  return payload.documents;
}

export async function syncDocumentsRegistrationStep(
  draft: DocumentsDraft,
): Promise<{ ok: boolean; message?: string }> {
  if (!isApiBaseConfigured()) return { ok: false, message: "API not configured" };
  return putStep("documents", { documents: summarizeDocumentsForSync(draft) });
}