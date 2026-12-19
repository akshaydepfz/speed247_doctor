import type { StoredDocumentFile } from "@/lib/documents/stored-document";
import type { OnboardingWizardStepKey } from "./onboarding-steps";

const STORAGE_KEY = "speed247.doctor.onboarding.progress";
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type OnboardingStepKey =
  | OnboardingWizardStepKey
  | "accountCreation"
  | "mobileVerification";

export type StepStatus = "completed" | "active" | "upcoming";

export type PersonalDetailsDraft = {
  fullLegalName: string;
  professionalEmail: string;
  dateOfBirth: string;
  gender: "" | "male" | "female" | "other" | "prefer_not_to_say";
  alternateContact: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pinCode: string;
  profilePhotoDataUrl: string | null;
  profilePhotoName: string | null;
  /** S3 key from presign upload when API is configured. */
  profilePhotoStorageKey: string | null;
  /** HTTPS URL from presign confirm (saved on doctors.profile_photo_url). */
  profilePhotoUrl: string | null;
};

export type MedicalRegistrationDraft = {
  medicalRegistrationNumber: string;
  registrationCouncil: string;
  registrationState: string;
  registrationYear: string;
  registrationType: string;
};

export type ProfessionalDetailsDraft = {
  professionalDisplayName: string;
  primarySpecialization: string;
  additionalSpecializations: string[];
  qualifications: string[];
  yearsOfExperience: string;
  medicalCollege: string;
  additionalQualifications: string[];
  professionalBio: string;
};

export type PracticeDetailsDraft = {
  hospitalClinicName: string;
  currentDesignation: string;
  practiceCity: string;
  practiceAddress: string;
  practicingIndependently: boolean;
  consultationType: string;
  languagesSpoken: string[];
  consultationFee: string;
  practiceLatitude: number | null;
  practiceLongitude: number | null;
};

/** @deprecated Legacy combined draft — migrated on read. */
type LegacyProfessionalDetailsDraft = {
  professionalDisplayName?: string;
  primarySpecialization?: string;
  additionalSpecializations?: string[];
  qualifications?: string[];
  yearsOfExperience?: string;
  professionalBio?: string;
  medicalRegistrationNumber?: string;
  registrationCouncil?: string;
  registrationYear?: string;
  registrationType?: string;
  hospitalClinicName?: string;
  currentDesignation?: string;
  practiceCity?: string;
  practiceAddress?: string;
  practicingIndependently?: boolean;
};

export type DocumentsDraft = {
  medicalRegistrationCertificate: StoredDocumentFile | null;
  primaryQualificationCertificate: StoredDocumentFile | null;
  additionalQualificationCertificates: StoredDocumentFile[];
  governmentIdProof: StoredDocumentFile | null;
  professionalProfilePhoto: StoredDocumentFile | null;
};

export type RegistrationLifecycleStatus =
  | "draft"
  | "submitted"
  | "pending_verification"
  | "approved"
  | "rejected";

export type ApplicationSubmissionRecord = {
  status: RegistrationLifecycleStatus;
  submittedAt: string | null;
  backendConfirmed: boolean;
  backendStatusMessage?: string | null;
  lastSyncedAt?: string | null;
};

export type OnboardingPersistenceState = {
  version: 2;
  steps: Record<OnboardingStepKey, StepStatus>;
  personalDetailsDraft: PersonalDetailsDraft | null;
  medicalRegistrationDraft: MedicalRegistrationDraft | null;
  professionalDetailsDraft: ProfessionalDetailsDraft | null;
  practiceDetailsDraft: PracticeDetailsDraft | null;
  documentsDraft: DocumentsDraft | null;
  applicationSubmission: ApplicationSubmissionRecord | null;
  lastSavedAt: string | null;
  updatedAt: string;
};

const defaultPersonalDraft = (): PersonalDetailsDraft => ({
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
});

function defaultSteps(): Record<OnboardingStepKey, StepStatus> {
  return {
    accountCreation: "upcoming",
    mobileVerification: "upcoming",
    personalInformation: "upcoming",
    medicalRegistration: "upcoming",
    professionalDetails: "upcoming",
    practiceDetails: "upcoming",
    documents: "upcoming",
    reviewSubmit: "upcoming",
  };
}

function defaultState(): OnboardingPersistenceState {
  return {
    version: 2,
    steps: defaultSteps(),
    personalDetailsDraft: null,
    medicalRegistrationDraft: null,
    professionalDetailsDraft: null,
    practiceDetailsDraft: null,
    documentsDraft: null,
    applicationSubmission: null,
    lastSavedAt: null,
    updatedAt: new Date().toISOString(),
  };
}

const defaultMedicalDraft = (): MedicalRegistrationDraft => ({
  medicalRegistrationNumber: "",
  registrationCouncil: "",
  registrationState: "",
  registrationYear: "",
  registrationType: "",
});

const defaultProfessionalDraft = (): ProfessionalDetailsDraft => ({
  professionalDisplayName: "",
  primarySpecialization: "",
  additionalSpecializations: [],
  qualifications: [],
  yearsOfExperience: "",
  medicalCollege: "",
  additionalQualifications: [],
  professionalBio: "",
});

const defaultPracticeDraft = (): PracticeDetailsDraft => ({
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
});

function isBrowser() {
  return typeof window !== "undefined";
}

function isExpired(updatedAt: string): boolean {
  const time = Date.parse(updatedAt);
  if (Number.isNaN(time)) return true;
  return Date.now() - time > TTL_MS;
}

function migrateLegacyState(raw: Record<string, unknown>): OnboardingPersistenceState {
  const state = defaultState();
  const legacy = raw as Partial<OnboardingPersistenceState> & {
    version?: number;
    steps?: Record<string, StepStatus>;
    professionalDetailsDraft?: LegacyProfessionalDetailsDraft | ProfessionalDetailsDraft | null;
  };

  if (legacy.steps) {
    for (const key of Object.keys(state.steps) as OnboardingStepKey[]) {
      const status = legacy.steps[key];
      if (status) state.steps[key] = status;
    }
    if (!legacy.steps.medicalRegistration && legacy.steps.professionalDetails === "completed") {
      state.steps.medicalRegistration = "completed";
    }
    if (!legacy.steps.practiceDetails && legacy.steps.professionalDetails === "completed") {
      state.steps.practiceDetails = "completed";
    }
  }

  state.personalDetailsDraft = legacy.personalDetailsDraft
    ? {
        ...defaultPersonalDraft(),
        ...(legacy.personalDetailsDraft as PersonalDetailsDraft),
        professionalEmail:
          (legacy.personalDetailsDraft as PersonalDetailsDraft).professionalEmail ??
          "",
      }
    : null;

  const legacyProfessional = legacy.professionalDetailsDraft as
    | LegacyProfessionalDetailsDraft
    | ProfessionalDetailsDraft
    | null;

  if (legacyProfessional && "medicalRegistrationNumber" in legacyProfessional) {
    state.medicalRegistrationDraft = {
      medicalRegistrationNumber: legacyProfessional.medicalRegistrationNumber ?? "",
      registrationCouncil: legacyProfessional.registrationCouncil ?? "",
      registrationState:
        (legacyProfessional as MedicalRegistrationDraft).registrationState ?? "",
      registrationYear: legacyProfessional.registrationYear ?? "",
      registrationType: legacyProfessional.registrationType ?? "",
    };
    state.professionalDetailsDraft = {
      ...defaultProfessionalDraft(),
      professionalDisplayName: legacyProfessional.professionalDisplayName ?? "",
      primarySpecialization: legacyProfessional.primarySpecialization ?? "",
      additionalSpecializations:
        legacyProfessional.additionalSpecializations ?? [],
      qualifications: legacyProfessional.qualifications ?? [],
      yearsOfExperience: legacyProfessional.yearsOfExperience ?? "",
      professionalBio: legacyProfessional.professionalBio ?? "",
    };
    state.practiceDetailsDraft = {
      ...defaultPracticeDraft(),
      hospitalClinicName: legacyProfessional.hospitalClinicName ?? "",
      currentDesignation: legacyProfessional.currentDesignation ?? "",
      practiceCity: legacyProfessional.practiceCity ?? "",
      practiceAddress: legacyProfessional.practiceAddress ?? "",
      practicingIndependently:
        legacyProfessional.practicingIndependently ?? false,
    };
  } else if (legacyProfessional) {
    state.professionalDetailsDraft = {
      ...defaultProfessionalDraft(),
      ...(legacyProfessional as ProfessionalDetailsDraft),
    };
  }

  state.medicalRegistrationDraft =
    legacy.medicalRegistrationDraft ?? state.medicalRegistrationDraft;
  state.practiceDetailsDraft =
    legacy.practiceDetailsDraft ?? state.practiceDetailsDraft;
  state.professionalDetailsDraft =
    (legacy.professionalDetailsDraft as ProfessionalDetailsDraft | null) ??
    state.professionalDetailsDraft;
  state.documentsDraft = legacy.documentsDraft ?? null;

  if (legacy.applicationSubmission) {
    const record = legacy.applicationSubmission as ApplicationSubmissionRecord & {
      status?: string;
    };
    const legacyStatus = record.status as string | undefined;
    const migratedStatus: RegistrationLifecycleStatus =
      legacyStatus === "accepted"
        ? "pending_verification"
        : legacyStatus === "draft" ||
            legacyStatus === "submitted" ||
            legacyStatus === "pending_verification" ||
            legacyStatus === "approved" ||
            legacyStatus === "rejected"
          ? legacyStatus
          : "draft";
    state.applicationSubmission = {
      status: migratedStatus,
      submittedAt: record.submittedAt,
      backendConfirmed: record.backendConfirmed,
      backendStatusMessage: record.backendStatusMessage ?? null,
      lastSyncedAt: record.lastSyncedAt ?? null,
    };
  }

  state.lastSavedAt = legacy.lastSavedAt ?? null;
  state.updatedAt =
    typeof legacy.updatedAt === "string" ? legacy.updatedAt : new Date().toISOString();

  return state;
}

function isValidState(value: unknown): value is { version?: number; steps: object; updatedAt: string } {
  if (!value || typeof value !== "object") return false;
  const state = value as { version?: number; steps?: unknown; updatedAt?: string };
  return (
  typeof state.steps === "object" &&
  state.steps != null &&
  typeof state.updatedAt === "string"
  );
}

function readState(): OnboardingPersistenceState {
  if (!isBrowser()) return defaultState();

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidState(parsed) || isExpired((parsed as { updatedAt: string }).updatedAt)) {
      localStorage.removeItem(STORAGE_KEY);
      return defaultState();
    }

    const state =
      (parsed as { version?: number }).version === 2
        ? {
            ...(parsed as OnboardingPersistenceState),
            personalDetailsDraft: (parsed as OnboardingPersistenceState).personalDetailsDraft
              ? {
                  ...defaultPersonalDraft(),
                  ...(parsed as OnboardingPersistenceState).personalDetailsDraft!,
                }
              : null,
          }
        : migrateLegacyState(parsed as Record<string, unknown>);

    if (!state.applicationSubmission) {
      state.applicationSubmission = {
        status: "draft",
        submittedAt: null,
        backendConfirmed: false,
      };
    }

    return state;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return defaultState();
  }
}

function writeState(state: OnboardingPersistenceState): void {
  if (!isBrowser()) return;
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...state,
      version: 2,
      updatedAt: new Date().toISOString(),
    }),
  );
}

export function getOnboardingProgress(): OnboardingPersistenceState {
  return readState();
}

export function markOnboardingStep(
  step: OnboardingStepKey,
  status: StepStatus,
): void {
  const state = readState();
  state.steps[step] = status;
  writeState(state);
}

function markAccountVerified(): void {
  const state = readState();
  state.steps.accountCreation = "completed";
  state.steps.mobileVerification = "completed";
  writeState(state);
}

export function syncOnboardingFlowSteps(): void {
  markAccountVerified();
  const state = readState();
  state.steps.personalInformation = "active";
  for (const key of [
    "medicalRegistration",
    "professionalDetails",
    "practiceDetails",
    "documents",
    "reviewSubmit",
  ] as const) {
    if (state.steps[key] !== "completed") state.steps[key] = "upcoming";
  }
  if (!state.applicationSubmission) {
    state.applicationSubmission = {
      status: "draft",
      submittedAt: null,
      backendConfirmed: false,
    };
  }
  writeState(state);
}

function activateStep(active: OnboardingWizardStepKey): void {
  const state = readState();
  markAccountVerified();
  const order: OnboardingWizardStepKey[] = [
    "personalInformation",
    "medicalRegistration",
    "professionalDetails",
    "practiceDetails",
    "documents",
    "reviewSubmit",
  ];
  const activeIndex = order.indexOf(active);
  order.forEach((key, index) => {
    if (index < activeIndex) state.steps[key] = "completed";
    else if (index === activeIndex) state.steps[key] = "active";
    else if (state.steps[key] !== "completed") state.steps[key] = "upcoming";
  });
  writeState(state);
}

export function syncMedicalRegistrationFlowSteps(): void {
  activateStep("medicalRegistration");
}

export function syncProfessionalDetailsFlowSteps(): void {
  activateStep("professionalDetails");
}

export function syncPracticeDetailsFlowSteps(): void {
  activateStep("practiceDetails");
}

export function syncDocumentsFlowSteps(): void {
  activateStep("documents");
}

export function syncReviewFlowSteps(): void {
  activateStep("reviewSubmit");
}

export function savePersonalDetailsDraft(
  draft: PersonalDetailsDraft,
  options?: { markSaved?: boolean },
): void {
  const state = readState();
  state.personalDetailsDraft = draft;
  if (options?.markSaved) state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function readPersonalDetailsDraft(): PersonalDetailsDraft | null {
  return readState().personalDetailsDraft;
}

export function markPersonalInformationCompleted(): void {
  const state = readState();
  state.steps.personalInformation = "completed";
  state.steps.medicalRegistration = "active";
  state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function saveMedicalRegistrationDraft(
  draft: MedicalRegistrationDraft,
  options?: { markSaved?: boolean },
): void {
  const state = readState();
  state.medicalRegistrationDraft = draft;
  if (options?.markSaved) state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function readMedicalRegistrationDraft(): MedicalRegistrationDraft | null {
  return readState().medicalRegistrationDraft;
}

export function markMedicalRegistrationCompleted(): void {
  const state = readState();
  state.steps.medicalRegistration = "completed";
  state.steps.professionalDetails = "active";
  state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function getEmptyMedicalRegistrationDraft(
  overrides?: Partial<MedicalRegistrationDraft>,
): MedicalRegistrationDraft {
  return { ...defaultMedicalDraft(), ...overrides };
}

export function saveProfessionalDetailsDraft(
  draft: ProfessionalDetailsDraft,
  options?: { markSaved?: boolean },
): void {
  const state = readState();
  state.professionalDetailsDraft = draft;
  if (options?.markSaved) state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function readProfessionalDetailsDraft(): ProfessionalDetailsDraft | null {
  return readState().professionalDetailsDraft;
}

export function markProfessionalDetailsCompleted(): void {
  const state = readState();
  state.steps.professionalDetails = "completed";
  state.steps.practiceDetails = "active";
  state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function getEmptyProfessionalDetailsDraft(
  overrides?: Partial<ProfessionalDetailsDraft>,
): ProfessionalDetailsDraft {
  return { ...defaultProfessionalDraft(), ...overrides };
}

export function savePracticeDetailsDraft(
  draft: PracticeDetailsDraft,
  options?: { markSaved?: boolean },
): void {
  const state = readState();
  state.practiceDetailsDraft = draft;
  if (options?.markSaved) state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function readPracticeDetailsDraft(): PracticeDetailsDraft | null {
  return readState().practiceDetailsDraft;
}

export function markPracticeDetailsCompleted(): void {
  const state = readState();
  state.steps.practiceDetails = "completed";
  state.steps.documents = "active";
  state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function getEmptyPracticeDetailsDraft(
  overrides?: Partial<PracticeDetailsDraft>,
): PracticeDetailsDraft {
  return { ...defaultPracticeDraft(), ...overrides };
}

export function clearOnboardingPersistence(): void {
  if (!isBrowser()) return;
  localStorage.removeItem(STORAGE_KEY);
}

export function getEmptyPersonalDetailsDraft(
  overrides?: Partial<PersonalDetailsDraft>,
): PersonalDetailsDraft {
  return { ...defaultPersonalDraft(), ...overrides };
}

const defaultDocumentsDraft = (): DocumentsDraft => ({
  medicalRegistrationCertificate: null,
  primaryQualificationCertificate: null,
  additionalQualificationCertificates: [],
  governmentIdProof: null,
  professionalProfilePhoto: null,
});

export function getEmptyDocumentsDraft(
  overrides?: Partial<DocumentsDraft>,
): DocumentsDraft {
  return { ...defaultDocumentsDraft(), ...overrides };
}

export function saveDocumentsDraft(
  draft: DocumentsDraft,
  options?: { markSaved?: boolean },
): void {
  const state = readState();
  state.documentsDraft = draft;
  if (options?.markSaved) state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function readDocumentsDraft(): DocumentsDraft | null {
  return readState().documentsDraft;
}

export function markDocumentsCompleted(): void {
  const state = readState();
  state.steps.documents = "completed";
  state.steps.reviewSubmit = "active";
  state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function readApplicationSubmission(): ApplicationSubmissionRecord | null {
  return readState().applicationSubmission;
}

export function markApplicationSubmitted(
  status: RegistrationLifecycleStatus,
  options?: { backendConfirmed?: boolean; message?: string },
): void {
  const state = readState();
  state.applicationSubmission = {
    status,
    submittedAt: new Date().toISOString(),
    backendConfirmed: options?.backendConfirmed ?? false,
    backendStatusMessage: options?.message ?? null,
    lastSyncedAt: new Date().toISOString(),
  };
  state.steps.reviewSubmit = "completed";
  state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

export function updateApplicationStatusFromServer(
  status: RegistrationLifecycleStatus,
  message?: string,
): void {
  const state = readState();
  const current = state.applicationSubmission ?? {
    status: "draft",
    submittedAt: null,
    backendConfirmed: false,
  };
  state.applicationSubmission = {
    ...current,
    status,
    backendStatusMessage: message ?? current.backendStatusMessage ?? null,
    backendConfirmed: true,
    lastSyncedAt: new Date().toISOString(),
  };
  writeState(state);
}

export function touchOnboardingSaveTimestamp(): void {
  const state = readState();
  state.lastSavedAt = new Date().toISOString();
  writeState(state);
}

/** @deprecated Use markApplicationSubmitted */
export function markApplicationSubmissionAccepted(): void {
  markApplicationSubmitted("pending_verification", { backendConfirmed: true });
}