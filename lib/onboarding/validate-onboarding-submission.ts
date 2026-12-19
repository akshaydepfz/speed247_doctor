import { personalDetailsSubmitSchema } from "@/lib/validation/personal-details-schema";
import { medicalRegistrationSubmitSchema } from "@/lib/validation/medical-registration-schema";
import { professionalDetailsSubmitSchema } from "@/lib/validation/professional-details-schema";
import { practiceDetailsSubmitSchema } from "@/lib/validation/practice-details-schema";
import { isApiBaseConfigured } from "@/lib/api/api-config";
import { createDocumentsSubmitSchema } from "@/lib/validation/documents-schema";
import { resolveOnboardingAccount } from "@/lib/auth/onboarding-account";
import {
  readDocumentsDraft,
  readMedicalRegistrationDraft,
  readPersonalDetailsDraft,
  readPracticeDetailsDraft,
  readProfessionalDetailsDraft,
} from "./onboarding-persistence";

export type OnboardingValidationIssue = {
  section:
    | "account"
    | "personal"
    | "medical"
    | "professional"
    | "practice"
    | "documents";
  message: string;
};

export type OnboardingValidationResult =
  | {
      ok: true;
      personal: NonNullable<ReturnType<typeof readPersonalDetailsDraft>>;
      medical: NonNullable<ReturnType<typeof readMedicalRegistrationDraft>>;
      professional: NonNullable<ReturnType<typeof readProfessionalDetailsDraft>>;
      practice: NonNullable<ReturnType<typeof readPracticeDetailsDraft>>;
      documents: NonNullable<ReturnType<typeof readDocumentsDraft>>;
      account: NonNullable<ReturnType<typeof resolveOnboardingAccount>>;
    }
  | { ok: false; issues: OnboardingValidationIssue[] };

export function validateOnboardingForSubmission(): OnboardingValidationResult {
  const issues: OnboardingValidationIssue[] = [];

  const personal = readPersonalDetailsDraft();
  const account = resolveOnboardingAccount(personal);

  if (!account?.mobileE164) {
    issues.push({
      section: "account",
      message:
        "Verified mobile identity is required. Sign in with Firebase OTP before submitting.",
    });
  }

  if (!account?.email) {
    issues.push({
      section: "account",
      message: "Add your professional email address in personal details.",
    });
  }

  if (!personal) {
    issues.push({
      section: "personal",
      message: "Personal information has not been saved yet.",
    });
  } else {
    const parsed = personalDetailsSubmitSchema.safeParse({
      ...personal,
      addressLine2: personal.addressLine2 || undefined,
    });
    if (!parsed.success) {
      issues.push({
        section: "personal",
        message:
          parsed.error.issues[0]?.message ??
          "Personal information is incomplete.",
      });
    }
  }

  const medical = readMedicalRegistrationDraft();
  if (!medical) {
    issues.push({
      section: "medical",
      message: "Medical registration details have not been saved yet.",
    });
  } else {
    const parsed = medicalRegistrationSubmitSchema.safeParse(medical);
    if (!parsed.success) {
      issues.push({
        section: "medical",
        message:
          parsed.error.issues[0]?.message ??
          "Medical registration details are incomplete.",
      });
    }
  }

  const professional = readProfessionalDetailsDraft();
  if (!professional) {
    issues.push({
      section: "professional",
      message: "Professional information has not been saved yet.",
    });
  } else {
    const parsed = professionalDetailsSubmitSchema.safeParse(professional);
    if (!parsed.success) {
      issues.push({
        section: "professional",
        message:
          parsed.error.issues[0]?.message ??
          "Professional information is incomplete.",
      });
    }
  }

  const practice = readPracticeDetailsDraft();
  if (!practice) {
    issues.push({
      section: "practice",
      message: "Practice details have not been saved yet.",
    });
  } else {
    const parsed = practiceDetailsSubmitSchema.safeParse(practice);
    if (!parsed.success) {
      issues.push({
        section: "practice",
        message:
          parsed.error.issues[0]?.message ??
          "Practice details are incomplete.",
      });
    }
  }

  const documents =
    readDocumentsDraft() ?? {
      medicalRegistrationCertificate: null,
      primaryQualificationCertificate: null,
      additionalQualificationCertificates: [],
      governmentIdProof: null,
      professionalProfilePhoto: null,
    };

  const hasPersonalProfilePhoto = Boolean(
    personal?.profilePhotoDataUrl ||
      personal?.profilePhotoStorageKey ||
      personal?.profilePhotoUrl,
  );
  const documentsParsed = createDocumentsSubmitSchema({
    hasPersonalProfilePhoto,
    requireSecureUpload: isApiBaseConfigured(),
  }).safeParse(documents);

  if (!documentsParsed.success) {
    issues.push({
      section: "documents",
      message:
        documentsParsed.error.issues[0]?.message ??
        "Required documents are missing.",
    });
  }

  if (
    issues.length > 0 ||
    !account ||
    !personal ||
    !medical ||
    !professional ||
    !practice
  ) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    personal,
    medical,
    professional,
    practice,
    documents,
    account,
  };
}