"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { TextField } from "../form/text-field";
import { SearchableCombobox } from "../form/searchable-combobox";
import { DocumentUploadField } from "../documents/document-upload-field";
import { OnboardingHeader } from "./onboarding-header";
import { OnboardingMobileActions } from "./onboarding-mobile-actions";
import { OnboardingStepper } from "./onboarding-stepper";
import { INDIAN_STATES } from "@/lib/data/indian-states";
import {
  REGISTRATION_COUNCIL_SUGGESTIONS,
  REGISTRATION_TYPES,
} from "@/lib/data/registration-councils";
import {
  getEmptyDocumentsDraft,
  getEmptyMedicalRegistrationDraft,
  getOnboardingProgress,
  markMedicalRegistrationCompleted,
  readDocumentsDraft,
  saveDocumentsDraft,
  saveMedicalRegistrationDraft,
  syncMedicalRegistrationFlowSteps,
  type OnboardingPersistenceState,
  type MedicalRegistrationDraft,
} from "@/lib/onboarding/onboarding-persistence";
import {
  syncDocumentsRegistrationStep,
  syncMedicalRegistrationStep,
} from "@/lib/api/doctor-registration-sync";
import { isApiBaseConfigured } from "@/lib/api/api-config";
import {
  medicalRegistrationDraftSchema,
  medicalRegistrationSubmitSchema,
  type MedicalRegistrationFormValues,
} from "@/lib/validation/medical-registration-schema";

function formatSavedTime(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function valuesToDraft(values: MedicalRegistrationFormValues): MedicalRegistrationDraft {
  return { ...values };
}

export function MedicalRegistrationForm() {
  const router = useRouter();
  const [progress, setProgress] = useState<OnboardingPersistenceState | null>(
    null,
  );
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [actionError, setActionError] = useState<string | null>(null);
  const [isContinuing, setIsContinuing] = useState(false);
  const [medicalCertificate, setMedicalCertificate] = useState(
    getEmptyDocumentsDraft().medicalRegistrationCertificate,
  );

  const {
    register,
    handleSubmit,
    control,
    reset,
    getValues,
    setError,
    formState: { errors },
  } = useForm<MedicalRegistrationFormValues>({
    resolver: zodResolver(medicalRegistrationDraftSchema),
    mode: "onTouched",
    defaultValues: getEmptyMedicalRegistrationDraft(),
  });

  useEffect(() => {
    syncMedicalRegistrationFlowSteps();
    const state = getOnboardingProgress();
    setProgress(state);
    const docs = readDocumentsDraft();
    setMedicalCertificate(docs?.medicalRegistrationCertificate ?? null);
    reset({
      ...getEmptyMedicalRegistrationDraft(),
      ...state.medicalRegistrationDraft,
    });
    setHydrated(true);
  }, [reset]);

  const lastSavedLabel = progress?.lastSavedAt
    ? formatSavedTime(progress.lastSavedAt)
    : null;

  function persistDraft(markSaved: boolean) {
    setSaveStatus("saving");
    setActionError(null);
    try {
      saveMedicalRegistrationDraft(valuesToDraft(getValues()), { markSaved });
      const docs = readDocumentsDraft() ?? getEmptyDocumentsDraft();
      saveDocumentsDraft(
        { ...docs, medicalRegistrationCertificate: medicalCertificate },
        { markSaved },
      );
      setProgress(getOnboardingProgress());
      setSaveStatus("saved");
      window.setTimeout(() => setSaveStatus("idle"), 2500);
    } catch {
      setSaveStatus("error");
      setActionError("Could not save your progress locally on this device.");
    }
  }

  async function handleContinue(values: MedicalRegistrationFormValues) {
    setActionError(null);
    const parsed = medicalRegistrationSubmitSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") {
          setError(field as keyof MedicalRegistrationFormValues, {
            message: issue.message,
          });
        }
      }
      setActionError(
        parsed.error.issues[0]?.message ??
          "Please complete all required fields before continuing.",
      );
      return;
    }

    setIsContinuing(true);
    try {
      const medicalDraft = valuesToDraft(parsed.data);
      saveMedicalRegistrationDraft(medicalDraft, {
        markSaved: true,
      });
      const docs = readDocumentsDraft() ?? getEmptyDocumentsDraft();
      const docsDraft = {
        ...docs,
        medicalRegistrationCertificate: medicalCertificate,
      };
      saveDocumentsDraft(docsDraft);

      if (isApiBaseConfigured()) {
        const medSync = await syncMedicalRegistrationStep(medicalDraft);
        if (!medSync.ok) {
          setActionError(
            medSync.message ??
              "Could not save medical registration on the server.",
          );
          setIsContinuing(false);
          return;
        }
        const docSync = await syncDocumentsRegistrationStep(docsDraft);
        if (!docSync.ok) {
          setActionError(
            docSync.message ?? "Could not save certificate upload on the server.",
          );
          setIsContinuing(false);
          return;
        }
      }

      markMedicalRegistrationCompleted();
      router.push("/onboarding/professional-details");
    } catch {
      setActionError("Could not save your details locally. Please try again.");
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
    <div className="min-h-screen bg-speed-white">
      <OnboardingHeader
        saveStatus={saveStatus}
        lastSavedLabel={lastSavedLabel}
      />

      <main className="app-main-wide">
        <MedicalStepIntro />
        {progress ? (
          <OnboardingStepper
            currentStep="medicalRegistration"
            steps={progress.steps}
          />
        ) : null}

        <form
          className="mt-8 max-w-3xl space-y-8"
          onSubmit={handleSubmit(handleContinue)}
          noValidate
        >
          <p className="text-[15px] leading-relaxed text-speed-text-secondary">
            Enter your council registration exactly as shown on your certificate.
            You can upload the certificate here and confirm it again in the
            documents step.
          </p>

          <div className="grid gap-6 sm:grid-cols-2">
            <TextField
              id="medicalRegistrationNumber"
              label="Medical registration number"
              required
              className="sm:col-span-2"
              error={errors.medicalRegistrationNumber?.message}
              {...register("medicalRegistrationNumber")}
            />

            <Controller
              name="registrationCouncil"
              control={control}
              render={({ field }) => (
                <SearchableCombobox
                  id="registrationCouncil"
                  label="Medical council"
                  required
                  placeholder="Search council"
                  options={REGISTRATION_COUNCIL_SUGGESTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.registrationCouncil?.message}
                  className="sm:col-span-2"
                />
              )}
            />

            <Controller
              name="registrationState"
              control={control}
              render={({ field }) => (
                <SearchableCombobox
                  id="registrationState"
                  label="Registration state"
                  required
                  placeholder="Select state"
                  options={INDIAN_STATES.map((state) => state.label)}
                  value={
                    INDIAN_STATES.find((s) => s.value === field.value)?.label ??
                    field.value
                  }
                  onChange={(label) => {
                    const match = INDIAN_STATES.find((s) => s.label === label);
                    field.onChange(match?.value ?? label);
                  }}
                  error={errors.registrationState?.message}
                />
              )}
            />

            <TextField
              id="registrationYear"
              label="Registration year"
              required
              inputMode="numeric"
              maxLength={4}
              error={errors.registrationYear?.message}
              {...register("registrationYear")}
            />

            <Controller
              name="registrationType"
              control={control}
              render={({ field }) => (
                <SearchableCombobox
                  id="registrationType"
                  label="Registration type"
                  required
                  placeholder="Search registration type"
                  options={REGISTRATION_TYPES}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.registrationType?.message}
                  className="sm:col-span-2"
                />
              )}
            />
          </div>

          <DocumentUploadField
            title="Medical registration certificate"
            description="Upload a clear scan or photo of your valid medical registration certificate (PDF, JPG, or PNG, max 10 MB)."
            documentType="medical_registration_certificate"
            value={medicalCertificate}
            onChange={setMedicalCertificate}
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
                href="/onboarding/personal-details"
                className="app-form-footer-back inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium text-speed-text transition-colors hover:bg-speed-bg sm:h-11 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Personal details
              </Link>
              <div className="app-form-footer-primary app-btn-row">
                <button
                  type="submit"
                  disabled={isContinuing}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-[#1e3a5f] px-5 text-sm font-medium text-speed-white shadow-sm"
                >
                  {isContinuing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      Saving…
                    </>
                  ) : (
                    <>
                      Continue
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

function MedicalStepIntro() {
  return (
    <div className="max-w-3xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1e3a5f]">
        Doctor registration
      </p>
      <h1 className="mt-2 text-[1.5rem] font-semibold tracking-tight text-speed-text sm:text-[1.75rem] md:text-[2rem]">
        Medical registration
      </h1>
    </div>
  );
}