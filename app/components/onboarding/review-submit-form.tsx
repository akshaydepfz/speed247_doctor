"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
} from "lucide-react";
import { OnboardingHeader } from "./onboarding-header";
import { OnboardingMobileActions } from "./onboarding-mobile-actions";
import { OnboardingStepper } from "./onboarding-stepper";
import { CONSULTATION_TYPE_OPTIONS } from "@/lib/validation/practice-details-schema";
import {
  buildDoctorApplicationPayload,
  submitDoctorApplication,
} from "@/lib/api/doctor-application-submission";
import { formatFileSize, type StoredDocumentFile } from "@/lib/documents/stored-document";
import { previewStoredDocument } from "@/lib/documents/preview-document";
import { maskIndianMobile } from "@/lib/phone/mask-mobile";
import {
  formatAddress,
  formatDisplayDate,
  formatGender,
  formatIndianState,
} from "@/lib/onboarding/display-helpers";
import {
  getOnboardingProgress,
  readApplicationSubmission,
  markApplicationSubmitted,
  syncReviewFlowSteps,
  touchOnboardingSaveTimestamp,
  type ApplicationSubmissionRecord,
} from "@/lib/onboarding/onboarding-persistence";
import { validateOnboardingForSubmission } from "@/lib/onboarding/validate-onboarding-submission";

function formatSavedTime(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

type DocumentRow = {
  key: string;
  title: string;
  file: StoredDocumentFile;
};

export function ReviewSubmitForm() {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [progress, setProgress] = useState(
    null as ReturnType<typeof getOnboardingProgress> | null,
  );
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitMessageTone, setSubmitMessageTone] = useState<
    "info" | "error" | "success"
  >("info");
  const [submissionRecord, setSubmissionRecord] =
    useState<ApplicationSubmissionRecord | null>(null);

  const validation = useMemo(() => {
    if (!hydrated) return null;
    return validateOnboardingForSubmission();
  }, [hydrated]);

  useEffect(() => {
    syncReviewFlowSteps();
    const flowProgress = getOnboardingProgress();
    setProgress(flowProgress);
    setLastSavedLabel(
      flowProgress.lastSavedAt ? formatSavedTime(flowProgress.lastSavedAt) : null,
    );
    setSubmissionRecord(readApplicationSubmission());
    setHydrated(true);
  }, []);

  const documentRows: DocumentRow[] = useMemo(() => {
    if (!validation?.ok) return [];
    const docs = validation.documents;
    const rows: DocumentRow[] = [];

    const push = (key: string, title: string, file: StoredDocumentFile | null) => {
      if (file) rows.push({ key, title, file });
    };

    push(
      "medical_registration",
      "Medical Registration Certificate",
      docs.medicalRegistrationCertificate,
    );
    push(
      "primary_qualification",
      "Primary Qualification Certificate",
      docs.primaryQualificationCertificate,
    );
    docs.additionalQualificationCertificates.forEach((file, index) => {
      push(`additional_${index}`, `Additional Qualification ${index + 1}`, file);
    });
    push("government_id", "Government ID Proof", docs.governmentIdProof);
    push(
      "profile_photo_doc",
      "Professional Profile Photograph",
      docs.professionalProfilePhoto,
    );

    return rows;
  }, [validation]);

  const profilePhotoDataUrl = validation?.ok
    ? validation.personal.profilePhotoDataUrl
    : null;

  const alreadySubmitted =
    submissionRecord != null &&
    submissionRecord.status !== "draft" &&
    Boolean(submissionRecord.submittedAt);

  function handleSaveDraft() {
    setSaveStatus("saving");
    try {
      touchOnboardingSaveTimestamp();
      const progress = getOnboardingProgress();
      setLastSavedLabel(
        progress.lastSavedAt ? formatSavedTime(progress.lastSavedAt) : null,
      );
      setSaveStatus("saved");
      window.setTimeout(() => setSaveStatus("idle"), 2500);
    } catch {
      setSaveStatus("error");
    }
  }

  async function handleSubmit() {
    if (alreadySubmitted || isSubmitting) return;

    setSubmitMessage(null);

    if (!declarationAccepted) {
      setSubmitMessageTone("error");
      setSubmitMessage("Accept the declaration before submitting your application.");
      return;
    }

    const currentValidation = validateOnboardingForSubmission();
    if (!currentValidation.ok) {
      setSubmitMessageTone("error");
      setSubmitMessage(
        currentValidation.issues[0]?.message ??
          "Complete all onboarding sections before submitting.",
      );
      return;
    }

    setIsSubmitting(true);

    const payload = buildDoctorApplicationPayload({
      email: currentValidation.account.email,
      mobileE164: currentValidation.account.mobileE164,
      personal: currentValidation.personal,
      medical: currentValidation.medical,
      professional: currentValidation.professional,
      practice: currentValidation.practice,
      documents: currentValidation.documents,
    });

    const result = await submitDoctorApplication(payload);
    setIsSubmitting(false);

    if (result.kind === "error") {
      setSubmitMessageTone(result.code === "not_configured" ? "info" : "error");
      setSubmitMessage(result.message);
      return;
    }

    markApplicationSubmitted(result.status, {
      backendConfirmed: true,
      message: result.message,
    });
    setSubmissionRecord(readApplicationSubmission());
    router.push("/onboarding/confirmation");
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-speed-bg">
        <Loader2
          className="h-6 w-6 animate-spin text-speed-primary"
          aria-label="Loading"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-speed-bg">
      <OnboardingHeader
        saveStatus={saveStatus}
        lastSavedLabel={lastSavedLabel}
      />

      <main className="app-main-wide">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1e3a5f]">
            Doctor registration
          </p>
          <h1 className="mt-2 text-[1.5rem] font-semibold tracking-tight text-speed-text sm:text-[1.75rem] md:text-[2rem]">
            Review your application
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-speed-text-secondary">
            You&apos;re almost there. Review your professional information
            before submitting your application for verification.
          </p>
        </div>

        {progress ? (
          <OnboardingStepper currentStep="reviewSubmit" steps={progress.steps} />
        ) : null}

        {validation && !validation.ok ? (
          <div className="mt-6 rounded-[10px] border border-speed-primary-deep/25 bg-speed-mint/35 px-4 py-3 text-sm text-speed-primary-deep">
            <p className="flex items-start gap-2 font-medium">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Missing information
            </p>
            <ul className="mt-2 space-y-1 pl-6">
              {validation.issues.map((issue) => (
                <li key={`${issue.section}-${issue.message}`}>{issue.message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {validation?.ok ? (
          <div className="mt-8 space-y-5">
            <ReviewSection
              title="Personal information"
              editHref="/onboarding/personal-details"
            >
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                {profilePhotoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profilePhotoDataUrl}
                    alt="Profile photograph"
                    className="h-24 w-24 shrink-0 rounded-full border border-speed-border object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border border-speed-border bg-speed-white text-xs text-speed-text-secondary">
                    No photo
                  </div>
                )}
                <dl className="grid flex-1 gap-3 sm:grid-cols-2">
                  <SummaryItem
                    label="Full name"
                    value={validation.personal.fullLegalName}
                  />
                  <SummaryItem
                    label="Date of birth"
                    value={formatDisplayDate(validation.personal.dateOfBirth)}
                  />
                  <SummaryItem
                    label="Gender"
                    value={formatGender(validation.personal.gender)}
                  />
                  <SummaryItem
                    label="Email address"
                    value={validation.personal.professionalEmail}
                  />
                  <SummaryItem
                    label="Verified mobile"
                    value={
                      validation.account.mobileE164.startsWith("+91")
                        ? maskIndianMobile(validation.account.mobileE164)
                        : validation.account.mobileE164
                    }
                  />
                  <SummaryItem
                    label="Alternate contact"
                    value={
                      validation.personal.alternateContact || "Not provided"
                    }
                  />
                  <SummaryItem
                    label="Address"
                    value={formatAddress(validation.personal)}
                    className="sm:col-span-2"
                  />
                </dl>
              </div>
            </ReviewSection>

            <ReviewSection
              title="Medical registration"
              editHref="/onboarding/medical-registration"
            >
              <dl className="grid gap-3 sm:grid-cols-2">
                <SummaryItem
                  label="Registration number"
                  value={validation.medical.medicalRegistrationNumber}
                />
                <SummaryItem
                  label="Council"
                  value={validation.medical.registrationCouncil}
                />
                <SummaryItem
                  label="State"
                  value={formatIndianState(validation.medical.registrationState)}
                />
                <SummaryItem
                  label="Registration year"
                  value={validation.medical.registrationYear}
                />
                <SummaryItem
                  label="Registration type"
                  value={validation.medical.registrationType}
                  className="sm:col-span-2"
                />
              </dl>
            </ReviewSection>

            <ReviewSection
              title="Professional details"
              editHref="/onboarding/professional-details"
            >
              <dl className="grid gap-3 sm:grid-cols-2">
                <SummaryItem
                  label="Display name"
                  value={validation.professional.professionalDisplayName}
                />
                <SummaryItem
                  label="Primary specialization"
                  value={validation.professional.primarySpecialization}
                />
                <SummaryItem
                  label="Qualifications"
                  value={validation.professional.qualifications.join(", ")}
                  className="sm:col-span-2"
                />
                <SummaryItem
                  label="Medical college"
                  value={validation.professional.medicalCollege}
                  className="sm:col-span-2"
                />
                <SummaryItem
                  label="Years of experience"
                  value={`${validation.professional.yearsOfExperience} years`}
                />
                <SummaryItem
                  label="Professional bio"
                  value={validation.professional.professionalBio}
                  className="sm:col-span-2"
                />
              </dl>
            </ReviewSection>

            <ReviewSection
              title="Practice details"
              editHref="/onboarding/practice-details"
            >
              <dl className="grid gap-3 sm:grid-cols-2">
                <SummaryItem
                  label="Clinic / hospital"
                  value={
                    validation.practice.practicingIndependently
                      ? "Independent practice"
                      : validation.practice.hospitalClinicName
                  }
                />
                <SummaryItem
                  label="Consultation type"
                  value={
                    CONSULTATION_TYPE_OPTIONS.find(
                      (option) =>
                        option.value === validation.practice.consultationType,
                    )?.label ?? validation.practice.consultationType
                  }
                />
                <SummaryItem
                  label="Languages"
                  value={validation.practice.languagesSpoken.join(", ")}
                  className="sm:col-span-2"
                />
                <SummaryItem
                  label="Availability"
                  value={validation.practice.consultationAvailability}
                  className="sm:col-span-2"
                />
              </dl>
            </ReviewSection>

            <ReviewSection title="Documents" editHref="/onboarding/documents">
              <ul className="divide-y divide-speed-border rounded-[10px] border border-speed-border bg-speed-bg">
                {documentRows.map((row) => (
                  <li
                    key={row.key}
                    className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-speed-text">
                        {row.title}
                      </p>
                      <p className="truncate text-xs text-speed-text-secondary">
                        {row.file.fileName} · {formatFileSize(row.file.fileSize)}
                      </p>
                      <p className="mt-1 text-xs text-speed-primary">
                        Saved on this device
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => previewStoredDocument(row.file)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-speed-border bg-speed-white px-3 text-xs font-medium text-speed-text hover:bg-speed-bg"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden />
                      Preview
                    </button>
                  </li>
                ))}
                {profilePhotoDataUrl && !docsHasProfilePhoto(documentRows) ? (
                  <li className="px-4 py-3 text-xs text-speed-text-secondary">
                    Profile photograph was provided in personal details.
                  </li>
                ) : null}
              </ul>
            </ReviewSection>
          </div>
        ) : null}

        <section className="mt-8 rounded-[10px] border border-speed-border bg-speed-white p-5 sm:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-speed-text-secondary">
            Declaration
          </h2>
          <label className="mt-4 flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={declarationAccepted}
              disabled={alreadySubmitted}
              onChange={(event) => setDeclarationAccepted(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-speed-border text-speed-primary accent-speed-primary focus:ring-2 focus:ring-speed-primary/20"
            />
            <span className="text-sm leading-relaxed text-speed-text">
              I confirm that all the information and documents provided in this
              application are accurate and genuine. I authorize Speed 24/7 to
              verify my professional qualifications and medical registration
              credentials.
            </span>
          </label>
        </section>

        <section className="mt-6 rounded-[10px] border border-speed-border bg-speed-white p-5 sm:p-6">
          <h2 className="text-[1.35rem] font-semibold tracking-tight text-speed-text">
            Ready to submit your application?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-speed-text-secondary">
            Once submitted, our verification team will review your professional
            details and documents. You will be notified when your application
            status changes.
          </p>

          {alreadySubmitted ? (
            <p className="mt-4 flex items-start gap-2 rounded-lg border border-speed-border bg-speed-bg px-3 py-2 text-sm text-speed-text">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-speed-primary"
                aria-hidden
              />
              Application submitted
              {submissionRecord?.submittedAt
                ? ` · ${formatSavedTime(submissionRecord.submittedAt)}`
                : ""}
            </p>
          ) : null}

          {submitMessage ? (
            <p
              role="status"
              className={`mt-4 rounded-lg border px-3 py-2 text-sm ${
                submitMessageTone === "success"
                  ? "border-speed-border bg-speed-bg text-speed-text"
                  : submitMessageTone === "error"
                    ? "border-speed-primary-deep/25 bg-speed-mint/35 text-speed-primary-deep"
                    : "border-speed-border bg-speed-bg text-speed-text-secondary"
              }`}
            >
              {submitMessage}
            </p>
          ) : null}

          <OnboardingMobileActions>
            <div className="app-form-footer-primary app-btn-row mt-0 sm:mt-5">
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={saveStatus === "saving" || isSubmitting}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-speed-border bg-speed-white px-5 text-sm font-medium text-speed-text hover:bg-speed-bg disabled:opacity-60"
              >
                {saveStatus === "saving" ? "Saving…" : "Save as Draft"}
              </button>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={
                  alreadySubmitted ||
                  isSubmitting ||
                  !declarationAccepted ||
                  !validation?.ok
                }
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-speed-primary-deep px-5 text-sm font-medium text-speed-white shadow-sm transition-all hover:bg-speed-primary disabled:cursor-not-allowed disabled:opacity-60 sm:flex-initial"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    Submitting…
                  </>
                ) : (
                  "Submit Application"
                )}
              </button>
            </div>
          </OnboardingMobileActions>
        </section>

        <div className="mt-8">
          <Link
            href="/onboarding/documents"
            className="text-sm font-medium text-speed-text-secondary hover:text-speed-text"
          >
            ← Back to documents
          </Link>
        </div>
      </main>
    </div>
  );
}

function docsHasProfilePhoto(rows: DocumentRow[]): boolean {
  return rows.some((row) => row.key === "profile_photo_doc");
}

function ReviewSection({
  title,
  editHref,
  children,
}: {
  title: string;
  editHref: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[10px] border border-speed-border bg-speed-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-speed-text-secondary">
          {title}
        </h2>
        <Link
          href={editHref}
          className="inline-flex items-center gap-1.5 rounded-lg border border-speed-border bg-speed-white px-3 py-1.5 text-xs font-medium text-speed-primary transition-colors hover:bg-speed-bg"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          Edit
        </Link>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SummaryItem({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-speed-text-secondary">{label}</dt>
      <dd className="mt-1 text-sm text-speed-text">{value}</dd>
    </div>
  );
}
