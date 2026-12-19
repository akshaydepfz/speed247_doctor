"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BadgeCheck,
  BriefcaseMedical,
  Eye,
  FileBadge,
  Info,
  Lock,
  Pencil,
  Save,
  ShieldCheck,
  X,
} from "lucide-react";
import { useDoctorAuth } from "@/app/components/auth/doctor-auth-provider";
import {
  fetchDoctorProfile,
  saveDoctorProfile,
} from "@/lib/api/doctor-profile";
import {
  mapDoctorProfileApiToUi,
  mapDoctorProfileFormToUpdate,
} from "@/lib/dashboard/doctor-profile-mapper";
import {
  cloneDoctorProfile,
  DEFAULT_DOCTOR_PROFILE,
  DOCTOR_PROFILE_META,
  formatClinicFullAddress,
  formatConsultationFee,
  formatExperienceLabel,
  getDoctorInitials,
  validateDoctorProfile,
  type DoctorProfileForm,
  type DoctorProfileMeta,
  type ProfileDocument,
  type ProfileValidationErrors,
} from "@/lib/dashboard/mock-doctor-profile-data";
import { practiceRequiresMapLocation } from "@/lib/validation/practice-details-schema";

const ClinicLocationMap = dynamic(
  () =>
    import("@/app/components/onboarding/clinic-location-map").then(
      (module) => module.ClinicLocationMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 animate-pulse rounded-md border border-outline bg-surface-container-high sm:h-72" />
    ),
  },
);

export function ProfileContent() {
  const { refreshShellIdentity } = useDoctorAuth();
  const [meta, setMeta] = useState<DoctorProfileMeta>(DOCTOR_PROFILE_META);
  const [profile, setProfile] = useState<DoctorProfileForm>(DEFAULT_DOCTOR_PROFILE);
  const [draft, setDraft] = useState<DoctorProfileForm>(DEFAULT_DOCTOR_PROFILE);
  const [isEditing, setIsEditing] = useState(false);
  const [errors, setErrors] = useState<ProfileValidationErrors>({});
  const [lastUpdated, setLastUpdated] = useState(meta.lastUpdated);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [documents, setDocuments] = useState<ProfileDocument[]>([]);
  const [publicPreviewOpen, setPublicPreviewOpen] = useState(false);
  const [docPreview, setDocPreview] = useState<ProfileDocument | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const active = isEditing ? draft : profile;

  const initials = useMemo(
    () => getDoctorInitials(active.fullName),
    [active.fullName],
  );

  const showMapPicker = practiceRequiresMapLocation(meta.consultationType);

  const applyProfilePayload = useCallback(
    (payload: ReturnType<typeof mapDoctorProfileApiToUi>) => {
      setProfile(payload.profile);
      setDraft(cloneDoctorProfile(payload.profile));
      setMeta(payload.meta);
      setDocuments(payload.documents);
      setPhotoUrl(payload.photoUrl);
      setLastUpdated(payload.meta.lastUpdated);
    },
    [],
  );

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchDoctorProfile();
    if (result.kind === "success") {
      applyProfilePayload(mapDoctorProfileApiToUi(result.data));
      setLoading(false);
      return;
    }
    setLoadError(result.message);
    setLoading(false);
  }, [applyProfilePayload]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const hasUnsaved = isEditing && JSON.stringify(draft) !== JSON.stringify(profile);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function startEdit() {
    setDraft(cloneDoctorProfile(profile));
    setErrors({});
    setIsEditing(true);
  }

  function cancelEdit() {
    setDraft(cloneDoctorProfile(profile));
    setErrors({});
    setIsEditing(false);
  }

  async function saveProfile() {
    const nextErrors = validateDoctorProfile(draft, meta.consultationType);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    const result = await saveDoctorProfile(mapDoctorProfileFormToUpdate(draft));
    setSaving(false);

    if (result.kind !== "success") {
      setToast(result.message);
      return;
    }

    applyProfilePayload(mapDoctorProfileApiToUi(result.data));
    setIsEditing(false);
    setToast("Profile saved successfully.");
    void refreshShellIdentity();
  }

  function patchDraft(patch: Partial<DoctorProfileForm>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  const feeLabel = formatConsultationFee(active.consultationFee);
  const experienceLabel = formatExperienceLabel(active.experience);
  const clinicAddressFull = formatClinicFullAddress(active);

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <div className="h-10 w-48 animate-pulse rounded bg-surface-container-high" />
        <div className="h-64 animate-pulse rounded-md border border-outline bg-surface-container" />
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
        <section className="rounded-md border border-outline bg-surface-container p-gutter-lg">
          <h1 className="font-headline text-headline-lg text-on-surface">My Profile</h1>
          <p className="mt-2 font-body text-body-md text-on-surface-variant">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadProfile()}
            className="mt-4 rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary"
          >
            Retry
          </button>
        </section>
      </main>
    );
  }

  return (
  <>
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
      <header className="flex flex-col gap-gutter-sm sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-on-surface">
              My Profile
            </h1>
            {hasUnsaved ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-container px-2.5 py-0.5 font-label text-label-sm text-on-warning-container">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                <span>Unsaved changes</span>
              </span>
            ) : null}
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            Manage your professional information and clinic profile.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setPublicPreviewOpen(true)}
            className="inline-flex items-center gap-gutter-xs rounded border border-outline bg-surface-container px-3 py-2 font-label text-label-lg text-on-surface transition-colors duration-state-change hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Eye className="h-4 w-4 text-on-surface-variant" />
            <span>Preview Public Profile</span>
          </button>

          {!isEditing ? (
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-gutter-xs rounded bg-primary px-3.5 py-2 font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-dark-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit Profile</span>
            </button>
          ) : (
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={cancelEdit}
                className="inline-flex items-center gap-gutter-xs rounded border border-outline bg-surface-container px-3 py-2 font-label text-label-lg text-on-surface transition-colors duration-state-change hover:bg-surface-container-low"
              >
                <span>Cancel</span>
              </button>
              <button
                type="button"
                onClick={() => void saveProfile()}
                disabled={saving}
                className="inline-flex items-center gap-gutter-xs rounded bg-secondary px-3.5 py-2 font-label text-label-lg text-on-secondary transition-colors duration-state-change hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? "Saving…" : "Save Changes"}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-gutter-lg xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-gutter-lg">
          <section
            aria-label="Profile Overview"
            className="flex flex-col justify-between gap-gutter-lg rounded-md border border-outline bg-surface-container p-gutter-lg sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 items-start gap-gutter-md sm:items-center">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-outline bg-primary font-headline text-headline-md text-on-primary">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoUrl}
                    alt={active.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate font-headline text-headline-md text-on-surface">
                    {active.fullName}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                    <BadgeCheck className="h-3.5 w-3.5 text-success" />
                    <span>Verified</span>
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface-variant">
                  {meta.specialization} · {meta.qualifications}
                </p>
                <div className="flex flex-wrap items-center gap-gutter-md pt-0.5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-on-surface-variant">
                    <ShieldCheck className="h-3.5 w-3.5 text-secondary" />
                    <span>{meta.registrationNumber}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-body text-body-sm text-on-surface-variant tabular-nums">
                    <BriefcaseMedical className="h-3.5 w-3.5 text-on-surface-variant" />
                    <span>{experienceLabel}</span>
                  </span>
                </div>
              </div>
            </div>

          </section>

          <ProfileSection
            title="Personal Information"
            subtitle="Private contact and residential details (not shown on your public clinic profile)."
            badge="Private"
          >
            <div className="grid grid-cols-1 gap-gutter-md p-gutter-lg sm:grid-cols-2">
              <LockedField
                label="Full Name"
                value={active.fullName}
                id="profile-full-name"
              />

              <Field
                label="Email Address"
                locked
                hint="Account login email cannot be changed here."
                htmlFor="profile-email"
              >
                <input
                  id="profile-email"
                  type="email"
                  value={meta.loginEmail}
                  readOnly
                  disabled
                  className="w-full cursor-not-allowed rounded border border-outline bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface-variant"
                />
              </Field>

              <LockedField
                label="Date of Birth"
                value={active.dob || "—"}
                id="profile-dob"
              />

              <LockedField
                label="Gender"
                value={active.gender || "—"}
                id="profile-gender"
              />

              <LockedField
                label="Phone Number"
                value={active.phone}
                id="profile-phone"
              />

              <Field label="Residential Address" htmlFor="profile-res-address" className="sm:col-span-2">
                <EditableControl
                  id="profile-res-address"
                  editing={isEditing}
                  value={active.resAddress}
                  onChange={(v) => patchDraft({ resAddress: v })}
                />
              </Field>

              <Field label="City" htmlFor="profile-res-city">
                <EditableControl
                  id="profile-res-city"
                  editing={isEditing}
                  value={active.resCity}
                  onChange={(v) => patchDraft({ resCity: v })}
                />
              </Field>

              <div className="grid grid-cols-2 gap-gutter-md">
                <Field label="State" htmlFor="profile-res-state">
                  <EditableControl
                    id="profile-res-state"
                    editing={isEditing}
                    value={active.resState}
                    onChange={(v) => patchDraft({ resState: v })}
                  />
                </Field>
                <Field label="PIN / ZIP" htmlFor="profile-res-pin">
                  <EditableControl
                    id="profile-res-pin"
                    editing={isEditing}
                    value={active.resPin}
                    onChange={(v) => patchDraft({ resPin: v })}
                    className="tabular-nums"
                  />
                </Field>
              </div>
            </div>
          </ProfileSection>

          <ProfileSection
            title="Professional Information"
            subtitle="Medical credentials and clinical biography displayed to patients."
            badge={
              <span className="inline-flex shrink-0 items-center gap-1 rounded bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                <ShieldCheck className="h-3.5 w-3.5 text-secondary" />
                <span>Credentials Verified</span>
              </span>
            }
          >
            <div className="flex flex-col gap-gutter-md p-gutter-lg">
              <ProfileInfoBanner />

              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <LockedField
                  label="Medical Specialization"
                  value={meta.specialization}
                  id="profile-specialization"
                />
                <LockedField
                  label="Qualifications"
                  value={meta.qualifications}
                  id="profile-qualifications"
                />
                <LockedField
                  label="Medical Registration Number"
                  value={meta.registrationNumber}
                  id="profile-reg"
                  mono
                />
                <LockedField
                  label="Registration Council"
                  value={meta.registrationCouncil}
                  id="profile-council"
                />
                <LockedField
                  label="Registration State"
                  value={meta.registrationState}
                  id="profile-reg-state"
                />
                <LockedField
                  label="Registration Year / Type"
                  value={`${meta.registrationYear || "—"} · ${meta.registrationType || "—"}`}
                  id="profile-reg-meta"
                />
                <LockedField
                  label="Professional Display Name"
                  value={meta.professionalDisplayName || active.fullName}
                  id="profile-display-name"
                />
                <LockedField
                  label="Medical College"
                  value={meta.medicalCollege}
                  id="profile-college"
                />
                <LockedField
                  label="Additional Specializations"
                  value={meta.additionalSpecializations || "—"}
                  id="profile-add-spec"
                  className="sm:col-span-2"
                />
                <LockedField
                  label="Additional Qualifications"
                  value={meta.additionalQualifications || "—"}
                  id="profile-add-qual"
                  className="sm:col-span-2"
                />

                <Field label="Years of Experience" htmlFor="profile-experience">
                  <EditableControl
                    id="profile-experience"
                    editing={isEditing}
                    type="number"
                    value={active.experience}
                    onChange={(v) => patchDraft({ experience: v })}
                    className="tabular-nums"
                  />
                </Field>

                <Field label="Languages Spoken" htmlFor="profile-languages">
                  <EditableControl
                    id="profile-languages"
                    editing={isEditing}
                    value={active.languages}
                    onChange={(v) => patchDraft({ languages: v })}
                  />
                </Field>

                <Field label="Professional Bio" htmlFor="profile-bio" className="sm:col-span-2">
                  <textarea
                    id="profile-bio"
                    rows={4}
                    disabled={!isEditing}
                    value={active.bio}
                    onChange={(e) => patchDraft({ bio: e.target.value })}
                    className={`${editableClass(isEditing)} resize-y`}
                  />
                </Field>
              </div>
            </div>
          </ProfileSection>

          <ProfileSection
            title="Clinic Information"
            subtitle="Physical clinic details shown to patients during clinic appointment booking."
            badge={
              <span className="inline-flex shrink-0 items-center gap-1 rounded bg-primary-container px-2 py-0.5 font-label text-label-sm text-on-primary-container">
                In-Clinic Only
              </span>
            }
          >
            <div className="grid grid-cols-1 gap-gutter-md p-gutter-lg sm:grid-cols-2">
              <Field
                label="Clinic Name"
                required
                error={errors.clinicName}
                htmlFor="profile-clinic-name"
              >
                <EditableControl
                  id="profile-clinic-name"
                  editing={isEditing}
                  value={active.clinicName}
                  onChange={(v) => patchDraft({ clinicName: v })}
                />
              </Field>

              <Field
                label="Current Designation"
                htmlFor="profile-designation"
              >
                <EditableControl
                  id="profile-designation"
                  editing={isEditing}
                  value={active.currentDesignation}
                  onChange={(v) => patchDraft({ currentDesignation: v })}
                />
              </Field>

              <Field
                label="Consultation Fee (INR)"
                required
                error={errors.consultationFee}
                htmlFor="profile-fee"
              >
                <EditableControl
                  id="profile-fee"
                  editing={isEditing}
                  type="number"
                  value={active.consultationFee}
                  onChange={(v) => patchDraft({ consultationFee: v })}
                  className="tabular-nums"
                />
              </Field>

              <Field
                label="Clinic Address"
                error={errors.clinicAddress}
                htmlFor="profile-clinic-address"
                className="sm:col-span-2"
              >
                <EditableControl
                  id="profile-clinic-address"
                  editing={isEditing}
                  value={active.clinicAddress}
                  onChange={(v) => patchDraft({ clinicAddress: v })}
                />
              </Field>

              <Field label="City" htmlFor="profile-clinic-city">
                <EditableControl
                  id="profile-clinic-city"
                  editing={isEditing}
                  value={active.clinicCity}
                  onChange={(v) => patchDraft({ clinicCity: v })}
                />
              </Field>

              <div className="grid grid-cols-2 gap-gutter-md">
                <Field label="State" htmlFor="profile-clinic-state">
                  <EditableControl
                    id="profile-clinic-state"
                    editing={isEditing}
                    value={active.clinicState}
                    onChange={(v) => patchDraft({ clinicState: v })}
                  />
                </Field>
                <Field label="PIN / ZIP" htmlFor="profile-clinic-pin">
                  <EditableControl
                    id="profile-clinic-pin"
                    editing={isEditing}
                    value={active.clinicPin}
                    onChange={(v) => patchDraft({ clinicPin: v })}
                    className="tabular-nums"
                  />
                </Field>
              </div>

              <Field label="Clinic Phone" htmlFor="profile-clinic-phone">
                <EditableControl
                  id="profile-clinic-phone"
                  editing={isEditing}
                  value={active.clinicPhone}
                  onChange={(v) => patchDraft({ clinicPhone: v })}
                />
              </Field>

              <Field label="Clinic Location Notes" htmlFor="profile-clinic-location">
                <EditableControl
                  id="profile-clinic-location"
                  editing={isEditing}
                  value={active.clinicLocation}
                  onChange={(v) => patchDraft({ clinicLocation: v })}
                />
              </Field>

              {showMapPicker ? (
                <div className="sm:col-span-2">
                  <ClinicLocationMap
                    latitude={active.practiceLatitude}
                    longitude={active.practiceLongitude}
                    disabled={!isEditing}
                    error={errors.clinicLocation}
                    onLocationChange={({ latitude, longitude }) =>
                      patchDraft({
                        practiceLatitude: latitude,
                        practiceLongitude: longitude,
                      })
                    }
                  />
                </div>
              ) : (
                <p className="sm:col-span-2 font-body text-body-sm text-on-surface-variant">
                  Map location is optional for video-only consultations.
                </p>
              )}
            </div>
          </ProfileSection>

          <section
            aria-label="Profile Documents"
            className="overflow-hidden rounded-md border border-outline bg-surface-container"
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline px-gutter-lg py-gutter-md">
              <div className="flex flex-col">
                <h2 className="font-title text-title-md text-on-surface">
                  Profile Documents
                </h2>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Registration documents are read-only. Contact credentialing support to update files.
                </span>
              </div>
            </div>

            <DocumentsList documents={documents} onPreview={setDocPreview} />
          </section>
        </div>

        <aside className="flex flex-col gap-gutter-lg">
          <section className="flex flex-col gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-on-surface">
                Profile Status
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                <BadgeCheck className="h-3.5 w-3.5 text-success" />
                <span>Verified</span>
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-lg text-on-surface">
                  Profile Completion
                </span>
                <span className="font-label text-label-lg text-secondary tabular-nums">
                  {meta.completionPercent}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
                <div
                  className="h-full rounded-full bg-secondary"
                  style={{ width: `${meta.completionPercent}%` }}
                />
              </div>
              <span className="font-body text-body-sm text-on-surface-variant">
                {meta.completionNote}
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm border-t border-outline pt-gutter-md">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface-variant">
                  Last Updated
                </span>
                <span className="font-body text-body-sm text-on-surface tabular-nums">
                  {lastUpdated}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface-variant">
                  Consultation Mode
                </span>
                <span className="font-label text-label-sm text-on-surface">
                  {meta.consultationMode}
                </span>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
            <div className="flex items-center justify-between gap-2 border-b border-outline bg-surface-container-low/50 px-gutter-lg py-gutter-md">
              <h2 className="font-title text-title-md text-on-surface">
                Patient-Facing Card
              </h2>
              <span className="font-label text-label-sm text-secondary">
                Live Preview
              </span>
            </div>

            <div className="flex flex-col gap-gutter-md p-gutter-lg">
              <div className="flex min-w-0 items-center gap-gutter-sm">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-label text-label-lg text-on-primary">
                  {photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-title text-title-md text-on-surface">
                    {active.fullName}
                  </span>
                  <span className="truncate font-body text-body-sm text-on-surface-variant">
                    {meta.specialization} · {active.experience} yrs exp.
                  </span>
                </div>
              </div>

              <MiniPreviewCard
                clinicName={active.clinicName}
                feeLabel={feeLabel}
                nextSlot={meta.nextClinicSlot}
              />

              <button
                type="button"
                onClick={() => setPublicPreviewOpen(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-outline bg-surface-container px-3 py-2 font-label text-label-lg text-on-surface transition-colors duration-state-change hover:bg-surface-container-low"
              >
                <Eye className="h-4 w-4 text-on-surface-variant" />
                <span>Open Full Preview</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </main>

    {publicPreviewOpen ? (
      <PublicPreviewModal
        profile={active}
        meta={meta}
        photoUrl={photoUrl}
        initials={initials}
        feeLabel={feeLabel}
        clinicAddressFull={clinicAddressFull}
        experienceLabel={experienceLabel}
        onClose={() => setPublicPreviewOpen(false)}
      />
    ) : null}

    {docPreview ? (
      <DocPreviewModal
        document={docPreview}
        onClose={() => setDocPreview(null)}
      />
    ) : null}

    {toast ? (
      <ProfileToast message={toast} />
    ) : null}
  </>
  );
}

function ProfileInfoBanner() {
  return (
    <div className="flex items-start gap-2.5 rounded border border-outline bg-surface-container-low p-gutter-sm">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <span className="font-body text-body-sm text-on-surface-variant">
        Verified medical specialization, qualifications, and registration numbers
        are locked. Contact Speed 24/7 Credentialing Support to request
        re-verification.
      </span>
    </div>
  );
}

function DocumentsList({
  documents,
  onPreview,
}: {
  documents: ProfileDocument[];
  onPreview: (doc: ProfileDocument) => void;
}) {
  if (documents.length === 0) {
    return (
      <p className="p-gutter-lg font-body text-body-sm text-on-surface-variant">
        No registration documents on file yet.
      </p>
    );
  }

  return (
    <div className="divide-y divide-outline">
      {documents.map((doc) => (
        <div
          key={doc.id}
          className="flex flex-col justify-between gap-gutter-md p-gutter-md px-gutter-lg sm:flex-row sm:items-center"
        >
          <div className="flex min-w-0 items-start gap-gutter-sm">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-primary-container text-on-primary-container">
              <FileBadge className="h-4 w-4" />
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-label text-label-lg text-on-surface">
                {doc.title}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {doc.fileName}
                </span>
                <span className="text-outline-strong">·</span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {doc.uploadedAt}
                </span>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-gutter-sm">
            <DocStatusBadge status={doc.status} />
            <button
              type="button"
              onClick={() => onPreview(doc)}
              className="rounded border border-outline bg-surface-container px-2.5 py-1 font-label text-label-sm text-on-surface hover:bg-surface-container-low"
            >
              Preview
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function MiniPreviewCard({
  clinicName,
  feeLabel,
  nextSlot,
}: {
  clinicName: string;
  feeLabel: string;
  nextSlot: string;
}) {
  return (
    <div className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container-low p-gutter-md">
      <div className="flex items-start justify-between gap-2">
        <span className="font-label text-label-sm text-on-surface-variant">
          Clinic
        </span>
        <span className="text-right font-label text-label-sm text-on-surface">
          {clinicName}
        </span>
      </div>
      <div className="border-t border-outline" />
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-on-surface-variant">
          Clinic Fee
        </span>
        <span className="font-label text-label-lg text-on-surface tabular-nums">
          {feeLabel}
        </span>
      </div>
      <div className="border-t border-outline" />
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-on-surface-variant">
          Next Clinic Slot
        </span>
        <span className="font-label text-label-sm text-secondary tabular-nums">
          {nextSlot}
        </span>
      </div>
    </div>
  );
}

function ProfileToast({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="fixed bottom-gutter-lg left-1/2 z-[60] -translate-x-1/2 rounded-md border border-outline bg-dark-teal px-gutter-md py-3 font-label text-label-lg text-on-primary shadow-sm"
    >
      {message}
    </div>
  );
}

function ProfileSection({
  title,
  subtitle,
  badge,
  children,
}: {
  title: string;
  subtitle: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
      <div className="flex items-center justify-between gap-gutter-sm border-b border-outline px-gutter-lg py-gutter-md">
        <div className="flex flex-col">
          <h2 className="font-title text-title-md text-on-surface">{title}</h2>
          <span className="font-body text-body-sm text-on-surface-variant">
            {subtitle}
          </span>
        </div>
        {typeof badge === "string" ? (
          <span className="shrink-0 font-label text-label-sm text-on-surface-variant">
            {badge}
          </span>
        ) : (
          badge
        )}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  htmlFor,
  required,
  locked,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  locked?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-1.5 font-label text-label-lg text-on-surface"
      >
        <span>
          {label}
          {required ? <span className="text-error"> *</span> : null}
        </span>
        {locked ? (
          <Lock className="h-3.5 w-3.5 text-on-surface-variant" />
        ) : null}
      </label>
      {children}
      {error ? (
        <span className="font-body text-body-sm text-error">{error}</span>
      ) : null}
      {hint && !error ? (
        <span className="font-body text-body-sm text-on-surface-variant">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

function LockedField({
  label,
  value,
  id,
  mono,
  className,
}: {
  label: string;
  value: string;
  id: string;
  mono?: boolean;
  className?: string;
}) {
  return (
    <Field label={label} htmlFor={id} locked className={className}>
      <input
        id={id}
        type="text"
        value={value}
        readOnly
        disabled
        className={`w-full cursor-not-allowed rounded border border-outline bg-surface-container-low px-3 py-2 text-on-surface-variant disabled:text-on-surface-variant ${
          mono ? "font-mono text-mono-sm" : "font-body text-body-md"
        }`}
      />
    </Field>
  );
}

function EditableControl({
  id,
  editing,
  value,
  onChange,
  type = "text",
  className,
}: {
  id: string;
  editing: boolean;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  className?: string;
}) {
  return (
    <input
      id={id}
      type={type}
      disabled={!editing}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${editableClass(editing)} ${className ?? ""}`}
    />
  );
}

function editableClass(editing: boolean): string {
  return `w-full rounded border border-outline px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:text-on-surface-variant ${
    editing
      ? "bg-surface-container"
      : "bg-surface-container-low disabled:cursor-default"
  }`;
}

function DocStatusBadge({ status }: { status: ProfileDocument["status"] }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
        Verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-warning-container px-2 py-0.5 font-label text-label-sm text-on-warning-container">
      Pending
    </span>
  );
}

function PublicPreviewModal({
  profile,
  meta,
  photoUrl,
  initials,
  feeLabel,
  clinicAddressFull,
  experienceLabel,
  onClose,
}: {
  profile: DoctorProfileForm;
  meta: typeof DOCTOR_PROFILE_META;
  photoUrl: string | null;
  initials: string;
  feeLabel: string;
  clinicAddressFull: string;
  experienceLabel: string;
  onClose: () => void;
}) {
  return (
    <form
      role="dialog"
      aria-modal="true"
      aria-labelledby="public-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/40 p-gutter-md"
      onSubmit={(e) => e.preventDefault()}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-hidden overflow-y-auto rounded-lg border border-outline bg-surface-container shadow-sm">
        <div className="flex items-center justify-between border-b border-outline bg-surface-container-low/50 px-gutter-lg py-gutter-md">
          <div className="flex flex-col">
            <h2
              id="public-preview-title"
              className="font-title text-title-md text-on-surface"
            >
              Patient-Facing Profile Preview
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant">
              Only public clinic and credential details are visible to patients.
            </span>
          </div>
          <button
            type="button"
            aria-label="Close preview"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-gutter-md p-gutter-lg">
          <div className="flex items-start gap-gutter-md">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-headline text-headline-md text-on-primary">
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-headline text-headline-md text-on-surface">
                  {profile.fullName}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                  Verified
                </span>
              </div>
              <span className="font-body text-body-md text-on-surface-variant">
                {meta.specialization} · {meta.qualifications}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {experienceLabel} · {profile.languages}
              </span>
            </div>
          </div>

          <p className="font-body text-body-md text-on-surface">{profile.bio}</p>

          <div className="flex flex-col gap-gutter-sm rounded-md border border-outline bg-surface-container-low p-gutter-md">
            <div className="flex items-start justify-between gap-2">
              <span className="font-label text-label-sm text-on-surface-variant">
                Clinic Name
              </span>
              <span className="text-right font-label text-label-lg text-on-surface">
                {profile.clinicName}
              </span>
            </div>
            <div className="border-t border-outline" />
            <div className="flex items-start justify-between gap-2">
              <span className="font-label text-label-sm text-on-surface-variant">
                Clinic Address
              </span>
              <span className="text-right font-body text-body-sm text-on-surface">
                {clinicAddressFull}
              </span>
            </div>
            <div className="border-t border-outline" />
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-on-surface-variant">
                Consultation Fee
              </span>
              <span className="font-label text-label-lg text-on-surface tabular-nums">
                {feeLabel} (In-Clinic)
              </span>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function DocPreviewModal({
  document,
  onClose,
}: {
  document: ProfileDocument;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/40 p-gutter-md"
    >
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-outline bg-surface-container shadow-sm">
        <div className="flex items-center justify-between border-b border-outline px-gutter-lg py-gutter-md">
          <h2 className="font-title text-title-md text-on-surface">
            Document Preview
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-low"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-col gap-gutter-md p-gutter-lg">
          <div className="flex items-start gap-gutter-sm">
            <FileBadge className="mt-0.5 h-5 w-5 text-primary" />
            <div>
              <p className="font-label text-label-lg text-on-surface">
                {document.title}
              </p>
              <p className="font-mono text-mono-sm text-on-surface-variant">
                {document.fileName}
              </p>
            </div>
          </div>
          {document.fileUrl ? (
            <a
              href={document.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded bg-primary px-3 py-2 font-label text-label-lg text-on-primary hover:bg-dark-teal"
            >
              Open Document
            </a>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">
              This file is on record with credentialing. Contact support if you
              need a copy.
            </p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-outline bg-surface-container px-3 py-2 font-label text-label-lg text-on-surface hover:bg-surface-container-low"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}