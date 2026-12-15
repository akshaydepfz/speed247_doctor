"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Loader2, Shield } from "lucide-react";
import {
  DocumentUploadField,
  DocumentUploadListField,
} from "../documents/document-upload-field";
import { OnboardingHeader } from "./onboarding-header";
import { OnboardingMobileActions } from "./onboarding-mobile-actions";
import { OnboardingStepper } from "./onboarding-stepper";
import { REQUIRE_GOVERNMENT_ID_PROOF } from "@/lib/onboarding/verification-policy";
import {
  getEmptyDocumentsDraft,
  getOnboardingProgress,
  markDocumentsCompleted,
  readPersonalDetailsDraft,
  readMedicalRegistrationDraft,
  readProfessionalDetailsDraft,
  saveDocumentsDraft,
  syncDocumentsFlowSteps,
} from "@/lib/onboarding/onboarding-persistence";
import {
  createDocumentsSubmitSchema,
  documentsDraftSchema,
  type DocumentsFormValues,
} from "@/lib/validation/documents-schema";

function formatSavedTime(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function DocumentsOnboardingForm() {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [actionError, setActionError] = useState<string | null>(null);
  const [isContinuing, setIsContinuing] = useState(false);
  const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);
  const [progress, setProgress] = useState(
    null as ReturnType<typeof getOnboardingProgress> | null,
  );

  const medicalDraft = useMemo(
    () => (hydrated ? readMedicalRegistrationDraft() : null),
    [hydrated],
  );
  const professionalDraft = useMemo(
    () => (hydrated ? readProfessionalDetailsDraft() : null),
    [hydrated],
  );
  const personalDraft = useMemo(
    () => (hydrated ? readPersonalDetailsDraft() : null),
    [hydrated],
  );

  const hasPersonalProfilePhoto = Boolean(personalDraft?.profilePhotoDataUrl);

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setError,
    watch,
    formState: { errors },
  } = useForm<DocumentsFormValues>({
    resolver: zodResolver(documentsDraftSchema),
    defaultValues: getEmptyDocumentsDraft(),
  });

  const watchedValues = watch();

  useEffect(() => {
    syncDocumentsFlowSteps();
    const flowProgress = getOnboardingProgress();
    setProgress(flowProgress);
    setLastSavedLabel(
      flowProgress.lastSavedAt ? formatSavedTime(flowProgress.lastSavedAt) : null,
    );
    reset({
      ...getEmptyDocumentsDraft(),
      ...flowProgress.documentsDraft,
    });
    setHydrated(true);
  }, [reset]);

  const registrationLabel = medicalDraft?.medicalRegistrationNumber
    ? `Registration no. ${medicalDraft.medicalRegistrationNumber}`
    : undefined;

  const qualificationLabel = professionalDraft?.qualifications.length
    ? `Primary qualification: ${professionalDraft.qualifications[0]}`
    : undefined;

  const canContinue = useMemo(() => {
    return createDocumentsSubmitSchema({
      hasPersonalProfilePhoto,
    }).safeParse(watchedValues).success;
  }, [watchedValues, hasPersonalProfilePhoto]);

  function persistDraft(markSaved: boolean) {
    setSaveStatus("saving");
    setActionError(null);
    try {
      saveDocumentsDraft(getValues(), { markSaved });
      const progress = getOnboardingProgress();
      setLastSavedLabel(
        progress.lastSavedAt ? formatSavedTime(progress.lastSavedAt) : null,
      );
      setSaveStatus("saved");
      window.setTimeout(() => setSaveStatus("idle"), 2500);
    } catch {
      setSaveStatus("error");
      setActionError("Could not save your documents locally on this device.");
    }
  }

  function handleContinue(values: DocumentsFormValues) {
    setActionError(null);
    const parsed = createDocumentsSubmitSchema({
      hasPersonalProfilePhoto,
    }).safeParse(values);

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") {
          setError(field as keyof DocumentsFormValues, {
            message: issue.message,
          });
        }
      }
      setActionError(
        parsed.error.issues[0]?.message ??
          "Upload all required documents before continuing.",
      );
      return;
    }

    setIsContinuing(true);
    try {
      saveDocumentsDraft(parsed.data, { markSaved: true });
      markDocumentsCompleted();
      router.push("/onboarding/review");
    } catch {
      setActionError("Could not save your documents locally. Please try again.");
      setIsContinuing(false);
    }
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
          <h1 className="text-[1.5rem] font-semibold tracking-tight text-speed-text sm:text-[1.75rem] md:text-[2rem]">
            Verify your professional credentials
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-speed-text-secondary">
            Upload your medical certificates and registration documents. Our
            verification team will review these before activating your doctor
            profile.
          </p>
        </div>

        {progress ? (
          <OnboardingStepper currentStep="documents" steps={progress.steps} />
        ) : null}

        <div className="mt-6 flex gap-3 rounded-[10px] border border-speed-border bg-speed-white px-4 py-3 text-sm leading-relaxed text-speed-text-secondary">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-speed-primary" aria-hidden />
          <p>
            Your documents stay private and are accessible only to authorized
            verification personnel. Files are validated on this device and are
            not published to public URLs. Remote secure upload is used only when
            your backend integration is configured.
          </p>
        </div>

        <form
          className="mt-6 space-y-5 sm:mt-8"
          onSubmit={handleSubmit(handleContinue)}
          noValidate
        >
          <Controller
            name="medicalRegistrationCertificate"
            control={control}
            render={({ field }) => (
              <DocumentUploadField
                title="Medical Registration Certificate"
                required
                description="Upload a clear copy of your current medical registration certificate."
                contextLabel={registrationLabel}
                documentType="medical_registration_certificate"
                value={field.value}
                onChange={field.onChange}
                error={
                  errors.medicalRegistrationCertificate?.message as
                    | string
                    | undefined
                }
              />
            )}
          />

          <Controller
            name="primaryQualificationCertificate"
            control={control}
            render={({ field }) => (
              <DocumentUploadField
                title="Primary Qualification Certificate"
                required
                description="Upload the certificate for your highest qualifying medical degree."
                contextLabel={qualificationLabel}
                documentType="primary_qualification_certificate"
                value={field.value}
                onChange={field.onChange}
                error={
                  errors.primaryQualificationCertificate?.message as
                    | string
                    | undefined
                }
              />
            )}
          />

          <Controller
            name="additionalQualificationCertificates"
            control={control}
            render={({ field }) => (
              <DocumentUploadListField
                title="Additional Qualification Certificates"
                description="Optional supporting degrees, fellowships, or postgraduate certificates."
                documentType="additional_qualification_certificate"
                values={field.value}
                onChange={field.onChange}
              />
            )}
          />

          <Controller
            name="governmentIdProof"
            control={control}
            render={({ field }) => (
              <DocumentUploadField
                title="Government ID Proof"
                required={REQUIRE_GOVERNMENT_ID_PROOF}
                description="Accepted ID types: Aadhaar, PAN, Passport, or Driver’s License."
                documentType="government_id_proof"
                value={field.value}
                onChange={field.onChange}
                error={errors.governmentIdProof?.message as string | undefined}
              />
            )}
          />

          <Controller
            name="professionalProfilePhoto"
            control={control}
            render={({ field }) => (
              <DocumentUploadField
                title="Professional Profile Photograph"
                required={!hasPersonalProfilePhoto}
                description="Upload a professional portrait if you have not added one during personal details."
                documentType="professional_profile_photo"
                value={field.value}
                onChange={field.onChange}
                imagePreview
                externalSatisfiedLabel={
                  hasPersonalProfilePhoto && !field.value
                    ? "Already uploaded in personal details. Upload here only if you want to replace it."
                    : undefined
                }
                error={
                  errors.professionalProfilePhoto?.message as string | undefined
                }
              />
            )}
          />

          {actionError ? (
            <p
              role="alert"
              className="rounded-[10px] border border-speed-primary-deep/25 bg-speed-mint/35 px-4 py-3 text-sm text-speed-primary-deep"
            >
              {actionError}
            </p>
          ) : null}

          <OnboardingMobileActions>
            <div className="app-form-footer">
              <Link
                href="/onboarding/practice-details"
                className="app-form-footer-back inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium text-speed-text transition-colors hover:bg-speed-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 sm:h-11 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                <span className="sm:hidden">Back</span>
                <span className="hidden sm:inline">
                  Back to practice details
                </span>
              </Link>

              <div className="app-form-footer-primary app-btn-row">
                <button
                  type="button"
                  onClick={() => persistDraft(true)}
                  disabled={saveStatus === "saving" || isContinuing}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-speed-border bg-speed-white px-5 text-sm font-medium text-speed-text transition-colors hover:bg-speed-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saveStatus === "saving" ? "Saving…" : "Save as Draft"}
                </button>
                <button
                  type="submit"
                  disabled={!canContinue || isContinuing}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-speed-primary-deep px-5 text-sm font-medium text-speed-white shadow-sm transition-all hover:bg-speed-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isContinuing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      Saving…
                    </>
                  ) : (
                    <>
                      <span className="sm:hidden">Continue</span>
                      <span className="hidden sm:inline">
                        Continue to Review
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </>
                  )}
                </button>
              </div>
            </div>
          </OnboardingMobileActions>
        </form>
      </main>
    </div>
  );
}