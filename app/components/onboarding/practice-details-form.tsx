"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { TextField } from "../form/text-field";

const ClinicLocationMap = dynamic(
  () =>
    import("./clinic-location-map").then((module) => module.ClinicLocationMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-lg border border-speed-border bg-speed-bg sm:h-72" />
    ),
  },
);
import { SelectField } from "../form/select-field";
import { MultiSelectField } from "../form/multi-select-field";
import { OnboardingHeader } from "./onboarding-header";
import { OnboardingMobileActions } from "./onboarding-mobile-actions";
import { OnboardingStepper } from "./onboarding-stepper";
import { isApiBaseConfigured } from "@/lib/api/api-config";
import { syncPracticeRegistrationStep } from "@/lib/api/doctor-registration-sync";
import {
  CONSULTATION_TYPE_OPTIONS,
  LANGUAGE_SUGGESTIONS,
  practiceRequiresMapLocation,
  practiceDetailsDraftSchema,
  practiceDetailsSubmitSchema,
  type PracticeDetailsFormValues,
} from "@/lib/validation/practice-details-schema";
import {
  getEmptyPracticeDetailsDraft,
  getOnboardingProgress,
  markPracticeDetailsCompleted,
  savePracticeDetailsDraft,
  syncPracticeDetailsFlowSteps,
  type OnboardingPersistenceState,
  type PracticeDetailsDraft,
} from "@/lib/onboarding/onboarding-persistence";

function formatSavedTime(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function valuesToDraft(values: PracticeDetailsFormValues): PracticeDetailsDraft {
  return { ...values };
}

export function PracticeDetailsForm() {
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
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<PracticeDetailsFormValues>({
    resolver: zodResolver(practiceDetailsDraftSchema),
    mode: "onTouched",
    defaultValues: getEmptyPracticeDetailsDraft(),
  });

  const practicingIndependently = watch("practicingIndependently");
  const consultationType = watch("consultationType");
  const practiceLatitude = watch("practiceLatitude");
  const practiceLongitude = watch("practiceLongitude");
  const showMapPicker = practiceRequiresMapLocation(consultationType);

  useEffect(() => {
    syncPracticeDetailsFlowSteps();
    const state = getOnboardingProgress();
    setProgress(state);
    reset({
      ...getEmptyPracticeDetailsDraft(),
      ...state.practiceDetailsDraft,
    });
    setHydrated(true);
  }, [reset]);

  const lastSavedLabel = progress?.lastSavedAt
    ? formatSavedTime(progress.lastSavedAt)
    : null;

  function persistDraft(markSaved: boolean) {
    setSaveStatus("saving");
    try {
      savePracticeDetailsDraft(valuesToDraft(getValues()), { markSaved });
      setProgress(getOnboardingProgress());
      setSaveStatus("saved");
      window.setTimeout(() => setSaveStatus("idle"), 2500);
    } catch {
      setSaveStatus("error");
      setActionError("Could not save your progress locally on this device.");
    }
  }

  async function handleContinue(values: PracticeDetailsFormValues) {
    setActionError(null);
    const parsed = practiceDetailsSubmitSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") {
          setError(field as keyof PracticeDetailsFormValues, {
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
      savePracticeDetailsDraft(draft, { markSaved: true });
      if (isApiBaseConfigured()) {
        const sync = await syncPracticeRegistrationStep(draft);
        if (!sync.ok) {
          setActionError(
            sync.message ?? "Could not save practice details on the server.",
          );
          setIsContinuing(false);
          return;
        }
      }
      markPracticeDetailsCompleted();
      router.push("/onboarding/documents");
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
        <PracticeStepIntro />
        {progress ? (
          <OnboardingStepper
            currentStep="practiceDetails"
            steps={progress.steps}
          />
        ) : null}

        <form
          className="mt-8 max-w-3xl space-y-8"
          onSubmit={handleSubmit(handleContinue)}
          noValidate
        >
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-speed-border accent-speed-primary"
              {...register("practicingIndependently")}
            />
            <span className="text-sm leading-relaxed text-speed-text">
              I currently practice independently (no fixed clinic affiliation)
            </span>
          </label>

          <div className="grid gap-6 sm:grid-cols-2">
            <TextField
              id="hospitalClinicName"
              label="Clinic / hospital name"
              required={!practicingIndependently}
              disabled={practicingIndependently}
              className="sm:col-span-2"
              error={errors.hospitalClinicName?.message}
              {...register("hospitalClinicName")}
            />
            <TextField
              id="currentDesignation"
              label="Current designation"
              required={!practicingIndependently}
              disabled={practicingIndependently}
              error={errors.currentDesignation?.message}
              {...register("currentDesignation")}
            />
            <TextField
              id="practiceCity"
              label="Practice city"
              required={!practicingIndependently}
              disabled={practicingIndependently}
              error={errors.practiceCity?.message}
              {...register("practiceCity")}
            />
            <TextField
              id="practiceAddress"
              label="Practice address"
              required={!practicingIndependently}
              disabled={practicingIndependently}
              className="sm:col-span-2"
              error={errors.practiceAddress?.message}
              {...register("practiceAddress")}
            />

            <Controller
              name="consultationType"
              control={control}
              render={({ field }) => (
                <SelectField
                  id="consultationType"
                  label="Consultation type"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  options={CONSULTATION_TYPE_OPTIONS.map((option) => ({
                    value: option.value,
                    label: option.label,
                  }))}
                  error={errors.consultationType?.message}
                />
              )}
            />

            <TextField
              id="consultationFee"
              label="Consultation fee (INR)"
              required
              inputMode="numeric"
              placeholder="e.g. 800"
              className="sm:col-span-2"
              error={errors.consultationFee?.message}
              {...register("consultationFee")}
            />

            {showMapPicker ? (
              <div className="sm:col-span-2">
                <ClinicLocationMap
                  latitude={practiceLatitude}
                  longitude={practiceLongitude}
                  error={errors.practiceLatitude?.message}
                  onLocationChange={({ latitude, longitude }) => {
                    setValue("practiceLatitude", latitude, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                    setValue("practiceLongitude", longitude, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  }}
                  onAddressResolved={({ city, addressLine }) => {
                    if (!practicingIndependently) {
                      const currentCity = getValues("practiceCity").trim();
                      const currentAddress = getValues("practiceAddress").trim();
                      if (!currentCity) {
                        setValue("practiceCity", city, { shouldDirty: true });
                      }
                      if (!currentAddress) {
                        setValue("practiceAddress", addressLine, {
                          shouldDirty: true,
                        });
                      }
                    }
                  }}
                />
              </div>
            ) : (
              <p className="sm:col-span-2 text-sm text-speed-text-secondary">
                Clinic map location is optional for video-only consultations.
              </p>
            )}

            <Controller
              name="languagesSpoken"
              control={control}
              render={({ field }) => (
                <MultiSelectField
                  id="languagesSpoken"
                  label="Languages spoken"
                  required
                  placeholder="Add language"
                  options={[...LANGUAGE_SUGGESTIONS]}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.languagesSpoken?.message}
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
                href="/onboarding/professional-details"
                className="app-form-footer-back inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium sm:h-11"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Professional details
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

function PracticeStepIntro() {
  return (
    <div className="max-w-3xl">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1e3a5f]">
        Doctor registration
      </p>
      <h1 className="mt-2 text-[1.5rem] font-semibold tracking-tight text-speed-text sm:text-[1.75rem]">
        Practice details
      </h1>
    </div>
  );
}