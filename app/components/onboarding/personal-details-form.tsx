"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { TextField } from "../form/text-field";
import { SelectField } from "../form/select-field";
import { ReadOnlyField } from "../form/read-only-field";
import { ProfilePhotoUpload } from "../form/profile-photo-upload";
import { OnboardingHeader } from "./onboarding-header";
import { OnboardingMobileActions } from "./onboarding-mobile-actions";
import { OnboardingStepper } from "./onboarding-stepper";
import { resolveOnboardingAccount } from "@/lib/auth/onboarding-account";
import { INDIAN_STATES } from "@/lib/data/indian-states";
import { maskIndianMobile } from "@/lib/phone/mask-mobile";
import {
  getEmptyPersonalDetailsDraft,
  getOnboardingProgress,
  markPersonalInformationCompleted,
  savePersonalDetailsDraft,
  syncOnboardingFlowSteps,
  type PersonalDetailsDraft,
  type OnboardingPersistenceState,
} from "@/lib/onboarding/onboarding-persistence";
import { readRegistrationSession } from "@/lib/registration/registration-session";
import {
  personalDetailsDraftSchema,
  personalDetailsSubmitSchema,
  type PersonalDetailsFormValues,
} from "@/lib/validation/personal-details-schema";

const genderOptions = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

function formatSavedTime(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function PersonalDetailsForm() {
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

  const registrationSession = useMemo(
    () => (hydrated ? readRegistrationSession() : null),
    [hydrated],
  );

  const verifiedAccount = useMemo(
    () => (hydrated ? resolveOnboardingAccount(progress?.personalDetailsDraft) : null),
    [hydrated, progress?.personalDetailsDraft],
  );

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
  } = useForm<PersonalDetailsFormValues>({
    resolver: zodResolver(personalDetailsDraftSchema),
    mode: "onTouched",
    defaultValues: getEmptyPersonalDetailsDraft(),
  });

  const profilePhotoDataUrl = watch("profilePhotoDataUrl");
  const profilePhotoName = watch("profilePhotoName");

  useEffect(() => {
    syncOnboardingFlowSteps();
    const state = getOnboardingProgress();
    setProgress(state);

    const draft = state.personalDetailsDraft;
    const session = readRegistrationSession();
    const account = resolveOnboardingAccount(draft);

    reset({
      ...getEmptyPersonalDetailsDraft(),
      ...draft,
      fullLegalName:
        draft?.fullLegalName ||
        session?.fullName ||
        account?.fullNameHint ||
        "",
      professionalEmail:
        draft?.professionalEmail ||
        account?.email ||
        session?.email ||
        "",
    });

    setHydrated(true);
  }, [reset]);

  const verifiedMobile = verifiedAccount?.mobileE164
    ? verifiedAccount.mobileE164.startsWith("+91")
      ? maskIndianMobile(verifiedAccount.mobileE164)
      : verifiedAccount.mobileE164
    : "";

  const lastSavedLabel = progress?.lastSavedAt
    ? formatSavedTime(progress.lastSavedAt)
    : null;

  function persistDraft(markSaved: boolean) {
    setSaveStatus("saving");
    setActionError(null);

    try {
      const values = getValues();
      const draft: PersonalDetailsDraft = {
        fullLegalName: values.fullLegalName,
        professionalEmail: values.professionalEmail,
        dateOfBirth: values.dateOfBirth,
        gender: values.gender as PersonalDetailsDraft["gender"],
        alternateContact: values.alternateContact,
        addressLine1: values.addressLine1,
        addressLine2: values.addressLine2 ?? "",
        city: values.city,
        state: values.state,
        pinCode: values.pinCode,
        profilePhotoDataUrl: values.profilePhotoDataUrl,
        profilePhotoName: values.profilePhotoName,
      };
      savePersonalDetailsDraft(draft, { markSaved });
      setProgress(getOnboardingProgress());
      setSaveStatus("saved");
      window.setTimeout(() => setSaveStatus("idle"), 2500);
    } catch {
      setSaveStatus("error");
      setActionError("Could not save your progress locally on this device.");
    }
  }

  function handleSaveDraft() {
    persistDraft(true);
  }

  async function handleContinue(values: PersonalDetailsFormValues) {
    setActionError(null);
    const parsed = personalDetailsSubmitSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string") {
          setError(field as keyof PersonalDetailsFormValues, {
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
      savePersonalDetailsDraft(
        {
          fullLegalName: parsed.data.fullLegalName,
          professionalEmail: parsed.data.professionalEmail,
          dateOfBirth: parsed.data.dateOfBirth,
          gender: parsed.data.gender as PersonalDetailsDraft["gender"],
          alternateContact: parsed.data.alternateContact,
          addressLine1: parsed.data.addressLine1,
          addressLine2: parsed.data.addressLine2 ?? "",
          city: parsed.data.city,
          state: parsed.data.state,
          pinCode: parsed.data.pinCode,
          profilePhotoDataUrl: parsed.data.profilePhotoDataUrl,
          profilePhotoName: parsed.data.profilePhotoName,
        },
        { markSaved: true },
      );
      markPersonalInformationCompleted();
      router.push("/onboarding/medical-registration");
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
        {!verifiedAccount?.mobileE164 ? (
          <div className="rounded-[10px] border border-speed-border bg-speed-mint/35 px-4 py-3 text-sm text-speed-text">
            Verified mobile identity is required.{" "}
            <Link href="/login" className="font-medium text-speed-primary hover:underline">
              Sign in with OTP
            </Link>{" "}
            to continue doctor registration.
          </div>
        ) : null}

        {progress ? (
          <OnboardingStepper
            currentStep="personalInformation"
            steps={progress.steps}
          />
        ) : null}

        <div className="mt-8 max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1e3a5f]">
            Doctor registration
          </p>
          <h1 className="mt-2 text-[1.5rem] font-semibold tracking-tight text-speed-text sm:text-[1.75rem] md:text-[2rem]">
            Personal details
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-speed-text-secondary">
            Let&apos;s set up your personal profile. These details help us
            identify you and create your professional doctor profile.
          </p>
        </div>

        <form
          className="mt-6 space-y-8 sm:mt-8 sm:space-y-10"
          onSubmit={handleSubmit(handleContinue)}
          noValidate
        >
          <FormSection title="Profile photo">
            <Controller
              name="profilePhotoDataUrl"
              control={control}
              render={({ field }) => (
                <ProfilePhotoUpload
                  value={field.value}
                  fileName={profilePhotoName}
                  error={errors.profilePhotoDataUrl?.message}
                  disabled={isContinuing}
                  onChange={(dataUrl, name) => {
                    field.onChange(dataUrl);
                    setValue("profilePhotoName", name, { shouldDirty: true });
                  }}
                />
              )}
            />
          </FormSection>

          <FormSection title="Basic information">
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField
                id="fullLegalName"
                label="Full legal name"
                required
                className="sm:col-span-2"
                error={errors.fullLegalName?.message}
                {...register("fullLegalName")}
              />
              <TextField
                id="dateOfBirth"
                label="Date of birth"
                type="date"
                required
                error={errors.dateOfBirth?.message}
                {...register("dateOfBirth")}
              />
              <SelectField
                id="gender"
                label="Gender"
                required
                placeholder="Select gender"
                options={genderOptions}
                error={errors.gender?.message}
                {...register("gender")}
              />
            </div>
          </FormSection>

          <FormSection title="Contact information">
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField
                id="professionalEmail"
                label="Email address"
                type="email"
                required
                autoComplete="email"
                error={errors.professionalEmail?.message}
                hint="Used for registration updates and verification notices"
                {...register("professionalEmail")}
              />
              <ReadOnlyField
                id="verifiedMobile"
                label="Mobile number"
                value={verifiedMobile || "—"}
                hint="Verified with Firebase OTP — identity is confirmed server-side"
              />
              <PhoneOptionalField
                className="sm:col-span-2"
                error={errors.alternateContact?.message}
                register={register}
              />
            </div>
          </FormSection>

          <FormSection title="Address information">
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField
                id="addressLine1"
                label="Address line 1"
                required
                className="sm:col-span-2"
                error={errors.addressLine1?.message}
                {...register("addressLine1")}
              />
              <TextField
                id="addressLine2"
                label="Address line 2"
                className="sm:col-span-2"
                error={errors.addressLine2?.message}
                {...register("addressLine2")}
              />
              <TextField
                id="city"
                label="City"
                required
                error={errors.city?.message}
                {...register("city")}
              />
              <SelectField
                id="state"
                label="State"
                required
                placeholder="Select state"
                options={INDIAN_STATES}
                error={errors.state?.message}
                {...register("state")}
              />
              <TextField
                id="pinCode"
                label="PIN code"
                required
                inputMode="numeric"
                maxLength={6}
                error={errors.pinCode?.message}
                {...register("pinCode")}
              />
            </div>
          </FormSection>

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
                href="/login"
                className="app-form-footer-back inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium text-speed-text transition-colors hover:bg-speed-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 sm:h-11 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Back
              </Link>

              <div className="app-form-footer-primary app-btn-row">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={saveStatus === "saving" || isContinuing}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-speed-border bg-speed-white px-5 text-sm font-medium text-speed-text transition-colors hover:bg-speed-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saveStatus === "saving" ? "Saving…" : "Save as Draft"}
                </button>
                <button
                  type="submit"
                  disabled={isContinuing}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-speed-primary-deep px-5 text-sm font-medium text-speed-white shadow-sm transition-all hover:bg-speed-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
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
                        Continue to Professional Details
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

function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-speed-text-secondary">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function PhoneOptionalField({
  className,
  error,
  register,
}: {
  className?: string;
  error?: string;
  register: ReturnType<typeof useForm<PersonalDetailsFormValues>>["register"];
}) {
  return (
    <TextField
      id="alternateContact"
      className={className}
      label="Alternate contact number"
      type="tel"
      inputMode="numeric"
      placeholder="Optional 10-digit number"
      hint="Optional. Without country code."
      error={error}
      {...register("alternateContact")}
    />
  );
}
