import { consultationFeeToApiValue } from "@/lib/validation/practice-details-schema";
import type {
  DocumentsDraft,
  MedicalRegistrationDraft,
  PersonalDetailsDraft,
  PracticeDetailsDraft,
  ProfessionalDetailsDraft,
  RegistrationLifecycleStatus,
} from "@/lib/onboarding/onboarding-persistence";
import { authenticatedApiFetch } from "./authenticated-fetch";
import { getDoctorApplicationSubmitUrl } from "./doctor-api-endpoints";

export type DoctorApplicationDocumentSummary = {
  documentType: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storageKey?: string | null;
  fileUrl?: string | null;
};

export type DoctorApplicationPayload = {
  account: {
    email: string;
    mobileE164: string;
  };
  personal: Omit<PersonalDetailsDraft, "profilePhotoDataUrl"> & {
    hasProfilePhoto: boolean;
    profilePhotoStorageKey?: string | null;
    profilePhotoUrl?: string | null;
  };
  medicalRegistration: MedicalRegistrationDraft;
  professional: ProfessionalDetailsDraft;
  practice: Omit<PracticeDetailsDraft, "consultationFee"> & {
    consultationFee: number;
  };
  documents: DoctorApplicationDocumentSummary[];
};

export type DoctorApplicationSubmitResult =
  | {
      kind: "accepted";
      data: unknown;
      status: RegistrationLifecycleStatus;
      message?: string;
    }
  | {
      kind: "error";
      code: "not_configured" | "request_failed" | "server_rejected" | "duplicate";
      message: string;
    };

function summarizeDocuments(draft: DocumentsDraft): DoctorApplicationDocumentSummary[] {
  const rows: DoctorApplicationDocumentSummary[] = [];

  const push = (
    documentType: string,
    file: {
      fileName: string;
      fileSize: number;
      mimeType: string;
      storageKey?: string | null;
      fileUrl?: string | null;
    } | null,
  ) => {
    if (!file) return;
    rows.push({
      documentType,
      fileName: file.fileName,
      fileSize: file.fileSize,
      mimeType: file.mimeType,
      storageKey: file.storageKey ?? null,
      fileUrl: file.fileUrl ?? null,
    });
  };

  push("medical_registration_certificate", draft.medicalRegistrationCertificate);
  push("primary_qualification_certificate", draft.primaryQualificationCertificate);
  draft.additionalQualificationCertificates.forEach((file, index) => {
    push(`additional_qualification_${index + 1}`, file);
  });
  push("government_id_proof", draft.governmentIdProof);
  push("professional_profile_photo", draft.professionalProfilePhoto);

  return rows;
}

function parseSubmitStatus(data: unknown): {
  status: RegistrationLifecycleStatus;
  message?: string;
} {
  if (!data || typeof data !== "object") {
    return { status: "pending_verification" };
  }
  const payload = data as {
    data?: { status?: string; message?: string };
    status?: string;
    message?: string;
  };
  const rawStatus = payload.data?.status ?? payload.status ?? "pending_verification";
  const normalized = rawStatus.toLowerCase().replace(/\s+/g, "_");
  const allowed: RegistrationLifecycleStatus[] = [
    "draft",
    "submitted",
    "pending_verification",
    "approved",
    "rejected",
  ];
  const status = allowed.includes(normalized as RegistrationLifecycleStatus)
    ? (normalized as RegistrationLifecycleStatus)
    : "submitted";
  return {
    status,
    message: payload.data?.message ?? payload.message,
  };
}

export function buildDoctorApplicationPayload(input: {
  email: string;
  mobileE164: string;
  personal: PersonalDetailsDraft;
  medical: MedicalRegistrationDraft;
  professional: ProfessionalDetailsDraft;
  practice: PracticeDetailsDraft;
  documents: DocumentsDraft;
}): DoctorApplicationPayload {
  const { profilePhotoDataUrl, ...personalWithoutBlob } = input.personal;
  const storageKey =
    personalWithoutBlob.profilePhotoStorageKey?.trim() ||
    input.documents.professionalProfilePhoto?.storageKey?.trim() ||
    null;

  const documents = summarizeDocuments(input.documents);
  const hasDocumentsPhoto = documents.some(
    (d) =>
      d.documentType === "professional_profile_photo" ||
      d.documentType === "personal_profile_photo",
  );
  if (storageKey && !hasDocumentsPhoto) {
    documents.push({
      documentType: "personal_profile_photo",
      fileName: personalWithoutBlob.profilePhotoName || "profile-photo.jpg",
      fileSize: 0,
      mimeType: "image/jpeg",
      storageKey,
      fileUrl: personalWithoutBlob.profilePhotoUrl ?? null,
    });
  }

  return {
    account: {
      email: input.email,
      mobileE164: input.mobileE164,
    },
    personal: {
      ...personalWithoutBlob,
      profilePhotoStorageKey: storageKey,
      profilePhotoUrl: personalWithoutBlob.profilePhotoUrl ?? null,
      hasProfilePhoto: Boolean(
        profilePhotoDataUrl ||
          input.documents.professionalProfilePhoto ||
          storageKey,
      ),
    },
    medicalRegistration: input.medical,
    professional: input.professional,
    practice: {
      ...input.practice,
      consultationFee: consultationFeeToApiValue(input.practice.consultationFee),
    },
    documents,
  };
}

export async function submitDoctorApplication(
  payload: DoctorApplicationPayload,
): Promise<DoctorApplicationSubmitResult> {
  const url = getDoctorApplicationSubmitUrl();

  if (!url) {
    return {
      kind: "error",
      code: "not_configured",
      message:
        "Application submission is not connected yet. Set BACKEND_API_URL on the server.",
    };
  }

  try {
    const response = await authenticatedApiFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let message = "Submission could not be completed. Please try again.";
      try {
        const body = (await response.json()) as {
          message?: string;
          error?: { message?: string; code?: string };
        };
        if (body.error?.message) message = body.error.message;
        else if (body.message) message = body.message;
        if (
          response.status === 503 &&
          body.error?.code === "SCHEMA_OUT_OF_DATE"
        ) {
          return { kind: "error", code: "server_rejected", message };
        }
      } catch {
        /* default */
      }
      if (response.status === 409) {
        return { kind: "error", code: "duplicate", message };
      }
      if (response.status === 503) {
        return {
          kind: "error",
          code: "server_rejected",
          message:
            message ||
            "The registration service needs a database update on the server. Redeploy the latest API so migrations can run.",
        };
      }
      return { kind: "error", code: "server_rejected", message };
    }

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    const parsed = parseSubmitStatus(data);
    return {
      kind: "accepted",
      data,
      status: parsed.status,
      message: parsed.message,
    };
  } catch {
    return {
      kind: "error",
      code: "request_failed",
      message:
        "Unable to reach the submission service. Check your connection and try again.",
    };
  }
}