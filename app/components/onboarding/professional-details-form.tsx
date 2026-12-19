"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { TextField } from "../form/text-field";
import { TextareaField } from "../form/textarea-field";
import { SearchableCombobox } from "../form/searchable-combobox";
import { MultiSelectField } from "../form/multi-select-field";
import { OnboardingHeader } from "./onboarding-header";
import { OnboardingMobileActions } from "./onboarding-mobile-actions";
import { OnboardingStepper } from "./onboarding-stepper";
import { MEDICAL_SPECIALIZATIONS } from "@/lib/data/medical-specializations";
import { QUALIFICATION_SUGGESTIONS } from "@/lib/data/qualification-suggestions";
import {
  getEmptyProfessionalDetailsDraft,
  getOnboardingProgress,
  markProfessionalDetailsCompleted,
  readPersonalDetailsDraft,
  saveProfessionalDetailsDraft,
  syncProfessionalDetailsFlowSteps,
  type OnboardingPersistenceState,
  type ProfessionalDetailsDraft,
} from "@/lib/onboarding/onboarding-persistence";
import { isApiBaseConfigured } from "@/lib/api/api-config";
import { syncProfessionalRegistrationStep } from "@/lib/api/doctor-registration-sync";
import {
  professionalDetailsDraftSchema,
  professionalDetailsSubmitSchema,
  type ProfessionalDetailsFormValues,
} from "@/lib/validation/professional-details-schema";

function formatSavedTime(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function valuesToDraft(values: ProfessionalDetailsFormValues): ProfessionalDetailsDraft {
  return { ...values };
}

export function ProfessionalDetailsForm() {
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

  const {
    register,
    handleSubmit,
    control,
    reset,
    getValues,
    setError,
    formState: { errors },
  } = useForm<ProfessionalDetailsFormValues>({
    resolver: zodResolver(professionalDetailsDraftSchema),
    mode: "onTouched",
    defaultValues: getEmptyProfessionalDetailsDraft(),
  });

  useEffect(() => {
    syncProfessionalDetailsFlowSteps();
    const state = getOnboardingProgress();
    setProgress(state);
    const personalDraft = readPersonalDetailsDraft();
    reset({
      ...getEmptyProfessionalDetailsDraft(),
      ...state.professionalDetailsDraft,
      professionalDisplayName:
        state.professionalDetailsDraft?.professionalDisplayName ||
        personalDraft?.fullLegalName ||
        "",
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
      saveProfessionalDetailsDraft(valuesToDraft(getValues()), { markSaved });
      setProgress(getOnboardingProgress());
      setSaveStatus("saved");
      window.setTimeout(() => setSaveStatus("idle"), 2500);
    } catch {
      setSaveStatus("error");
      setActionError("Could not save your progress locally on this device.");
    }
  }

  async function handleContinue(values: ProfessionalDetailsFormValues) {
    setActionError(null);
    const parsed = professionalDetailsSubmitSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") {
          setError(field as keyof ProfessionalDetailsFormValues, {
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
      const draft = valuesToDraft(parsed.data);
      saveProfessionalDetailsDraft(draft, {
        markSaved: true,
      });
      if (isApiBaseConfigured()) {
        const sync = await syncProfessionalRegistrationStep(draft);
        if (!sync.ok) {
          setActionError(
            sync.message ??
              "Could not save professional details on the server.",
          );
          setIsContinuing(false);
          return;
        }
      }
      markProfessionalDetailsCompleted();
      router.push("/onboarding/practice-details");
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
        <ProfessionalStepIntro />
        {progress ? (
          <OnboardingStepper
            currentStep="professionalDetails"
            steps={progress.steps}
          />
        ) : null}

        <form
          className="mt-8 max-w-3xl space-y-8"
          onSubmit={handleSubmit(handleContinue)}
          noValidate
        >
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField
              id="professionalDisplayName"
              label="Professional display name"
              required
              className="sm:col-span-2"
              error={errors.professionalDisplayName?.message}
              {...register("professionalDisplayName")}
            />

            <Controller
              name="primarySpecialization"
              control={control}
              render={({ field }) => (
                <SearchableCombobox
                  id="primarySpecialization"
                  label="Primary specialization"
                  required
                  placeholder="Search specialization"
                  options={MEDICAL_SPECIALIZATIONS}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.primarySpecialization?.message}
                  className="sm:col-span-2"
                />
              )}
            />

            <Controller
              name="additionalSpecializations"
              control={control}
              render={({ field }) => (
                <MultiSelectField
                  id="additionalSpecializations"
                  label="Additional specialization"
                  placeholder="Add specialization"
                  options={MEDICAL_SPECIALIZATIONS}
                  value={field.value}
                  onChange={field.onChange}
                  className="sm:col-span-2"
                />
              )}
            />

            <Controller
              name="qualifications"
              control={control}
              render={({ field }) => (
                <MultiSelectField
                  id="qualifications"
                  label="Primary qualification"
                  required
                  placeholder="Add qualification"
                  options={QUALIFICATION_SUGGESTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.qualifications?.message}
                  className="sm:col-span-2"
                />
              )}
            />

            <Controller
              name="additionalQualifications"
              control={control}
              render={({ field }) => (
                <MultiSelectField
                  id="additionalQualifications"
                  label="Additional qualifications"
                  placeholder="Add qualification"
                  options={QUALIFICATION_SUGGESTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  className="sm:col-span-2"
                />
              )}
            />

            <TextField
              id="medicalCollege"
              label="Medical college / university"
              required
              className="sm:col-span-2"
              error={errors.medicalCollege?.message}
              {...register("medicalCollege")}
            />

            <TextField
              id="yearsOfExperience"
              label="Years of experience"
              required
              inputMode="numeric"
              error={errors.yearsOfExperience?.message}
              {...register("yearsOfExperience")}
            />

            <Controller
              name="professionalBio"
              control={control}
              render={({ field }) => (
                <TextareaField
                  id="professionalBio"
                  label="Professional bio"
                  required
                  maxLength={500}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.professionalBio?.message}
                  placeholder="Share your clinical focus and approach to patient care."
                  hint="Maximum 500 characters."
                  className="sm:col-span-2"
                />
              )}
            />
          </div>

          {actionError ? (
            <p role="alert" className="text-sm text-speed-primary-deep">
              {actionError}
            </p>
          ) : null}

          <OnboardingMobileActions>
            <div className="app-form-footer">
              <Link
                href="/onboarding/medical-registration"
                className="app-form-footer-back inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium sm:h-11"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Medical registration
              </Link>
              <div className="app-form-footer-primary app-btn-row">
                <button
                  type="submit"
                  disabled={isContinuing}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1e3a5f] px-5 text-sm font-medium text-speed-white"
                >
                  {isContinuing ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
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

function ProfessionalStepIntro() {
  return (
    <div className="max-w-3xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1e3a5f]">
        Doctor registration
      </p>
      <h1 className="mt-2 text-[1.5rem] font-semibold tracking-tight text-speed-text sm:text-[1.75rem]">
        Professional details
      </h1>
    </div>
  );
}