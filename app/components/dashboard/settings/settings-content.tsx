"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BellRing,
  Eye,
  EyeOff,
  Laptop,
  Shield,
  SlidersHorizontal,
  Tablet,
  UserCog,
} from "lucide-react";
import { useDoctorAuth } from "@/app/components/auth/doctor-auth-provider";
import {
  cloneNotificationPreferences,
  computePasswordStrength,
  DATE_FORMAT_OPTIONS,
  DEFAULT_ACCOUNT_SETTINGS,
  DEFAULT_ACTIVE_SESSIONS,
  DEFAULT_APP_PREFERENCES,
  DEFAULT_NOTIFICATION_PREFERENCES,
  DEFAULT_PRIVACY_SETTINGS,
  LANGUAGE_OPTIONS,
  SETTINGS_ACCOUNT_META,
  TIMEZONE_OPTIONS,
  type AccountSettingsState,
  type ActiveSession,
  type AppPreferencesState,
  type NotificationChannel,
  type NotificationPreferenceRow,
  type PrivacySettingsState,
  type SettingsSectionId,
} from "@/lib/dashboard/mock-settings-data";

const NAV_ITEMS: {
  id: SettingsSectionId;
  label: string;
  icon: typeof UserCog;
}[] = [
  { id: "account", label: "Account", icon: UserCog },
  { id: "security", label: "Security", icon: Shield },
  { id: "notifications", label: "Notifications", icon: BellRing },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  { id: "privacy", label: "Privacy", icon: EyeOff },
];

const CHANNEL_LABELS: { key: NotificationChannel; label: string }[] = [
  { key: "inApp", label: "In-App" },
  { key: "email", label: "Email" },
  { key: "sms", label: "SMS" },
];

type ConfirmAction = {
  title: string;
  description: string;
  toast: string;
  onConfirm: () => void | Promise<void>;
};

export function SettingsContent() {
  const router = useRouter();
  const { logout } = useDoctorAuth();

  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>("account");
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [accountSaved, setAccountSaved] = useState(DEFAULT_ACCOUNT_SETTINGS);
  const [accountDraft, setAccountDraft] = useState(DEFAULT_ACCOUNT_SETTINGS);

  const [notificationsSaved, setNotificationsSaved] = useState(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );
  const [notificationsDraft, setNotificationsDraft] = useState(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );

  const [preferencesSaved, setPreferencesSaved] = useState(
    DEFAULT_APP_PREFERENCES,
  );
  const [preferencesDraft, setPreferencesDraft] = useState(
    DEFAULT_APP_PREFERENCES,
  );

  const [privacySaved, setPrivacySaved] = useState(DEFAULT_PRIVACY_SETTINGS);
  const [privacyDraft, setPrivacyDraft] = useState(DEFAULT_PRIVACY_SETTINGS);

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [sessions, setSessions] = useState<ActiveSession[]>(
    DEFAULT_ACTIVE_SESSIONS,
  );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPasswordError, setCurrentPasswordError] = useState(false);
  const [confirmPasswordError, setConfirmPasswordError] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null,
  );

  const passwordStrength = useMemo(
    () => computePasswordStrength(newPassword),
    [newPassword],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function markDirty() {
    setHasUnsaved(true);
  }

  function showToast(message: string) {
    setToast(message);
  }

  function saveAccount() {
    setAccountSaved({ ...accountDraft });
    setHasUnsaved(false);
    showToast("Settings saved");
  }

  function cancelAccount() {
    setAccountDraft({ ...accountSaved });
    setHasUnsaved(false);
  }

  function saveNotifications() {
    setNotificationsSaved(cloneNotificationPreferences(notificationsDraft));
    setHasUnsaved(false);
    showToast("Settings saved");
  }

  function savePreferences() {
    setPreferencesSaved({ ...preferencesDraft });
    setHasUnsaved(false);
    showToast("Settings saved");
  }

  function savePrivacy() {
    setPrivacySaved({ ...privacyDraft });
    setHasUnsaved(false);
    showToast("Settings saved");
  }

  function updateNotificationChannel(
    rowId: string,
    channel: NotificationChannel,
    checked: boolean,
  ) {
    setNotificationsDraft((rows) =>
      rows.map((row) =>
        row.id === rowId
          ? { ...row, channels: { ...row.channels, [channel]: checked } }
          : row,
      ),
    );
    markDirty();
  }

  function changePassword() {
    setCurrentPasswordError(false);
    setConfirmPasswordError(false);

    if (!currentPassword || currentPassword === "wrong") {
      setCurrentPasswordError(true);
      return;
    }
    if (!newPassword || newPassword !== confirmPassword) {
      setConfirmPasswordError(true);
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    showToast("Password updated successfully");
  }

  function revokeSession(sessionId: string) {
    setSessions((items) => items.filter((s) => s.id !== sessionId));
    showToast("Session revoked");
  }

  async function handleConfirmProceed() {
    if (!confirmAction) return;
    const action = confirmAction;
    setConfirmAction(null);
    await action.onConfirm();
    showToast(action.toast);
  }

  return (
  <>
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg">
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Settings
          </h1>
          {hasUnsaved ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-container px-2.5 py-0.5 font-label text-label-sm text-on-warning-container">
              <span className="h-1.5 w-1.5 rounded-full bg-warning" />
              <span>Unsaved changes</span>
            </span>
          ) : null}
        </div>
        <p className="font-body text-body-md text-on-surface-variant">
          Manage your account preferences and security settings.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
        <nav
          aria-label="Settings Sections"
          className="flex min-w-0 gap-1 overflow-x-auto rounded-md border border-outline bg-surface-container p-gutter-sm lg:sticky lg:top-24 lg:col-span-3 lg:flex-col"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded px-3 py-2 text-left font-label text-label-lg transition-colors duration-state-change ${
                  active
                    ? "bg-secondary-container text-on-secondary-container"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? "text-secondary" : ""}`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex min-w-0 flex-col gap-gutter-lg lg:col-span-9">
          {activeSection === "account" ? (
            <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
              <SectionHeader
                title="Account Information"
                subtitle="Your registered Speed247 doctor account details."
                trailing={
                  <span className="shrink-0 font-mono text-mono-sm text-on-surface-variant">
                    {SETTINGS_ACCOUNT_META.accountId}
                  </span>
                }
              />
              <div className="grid grid-cols-1 gap-gutter-md p-gutter-lg sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label
                    htmlFor="acc-name"
                    className="font-label text-label-lg text-on-surface"
                  >
                    Account Name
                  </label>
                  <input
                    id="acc-name"
                    type="text"
                    value={accountDraft.accountName}
                    onChange={(e) => {
                      setAccountDraft((s) => ({
                        ...s,
                        accountName: e.target.value,
                      }));
                      markDirty();
                    }}
                    className="w-full rounded border border-outline bg-surface-container px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </div>

                <VerifiedField
                  label="Registered Email Address"
                  id="acc-email"
                  value={SETTINGS_ACCOUNT_META.email}
                  hint="Contact support to re-verify a new primary email."
                />

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="acc-phone"
                      className="font-label text-label-lg text-on-surface"
                    >
                      Registered Phone Number
                    </label>
                    <VerifiedBadge />
                  </div>
                  <input
                    id="acc-phone"
                    type="tel"
                    value={accountDraft.phone}
                    onChange={(e) => {
                      setAccountDraft((s) => ({ ...s, phone: e.target.value }));
                      markDirty();
                    }}
                    className="w-full rounded border border-outline bg-surface-container px-3 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </div>

                <ReadonlyField
                  label="Account ID"
                  id="acc-id"
                  value={SETTINGS_ACCOUNT_META.accountId}
                  mono
                />
                <ReadonlyField
                  label="Account Created"
                  id="acc-created"
                  value={SETTINGS_ACCOUNT_META.createdAt}
                />
              </div>
              <SectionFooter
                onCancel={cancelAccount}
                onSave={saveAccount}
                saveLabel="Save Changes"
                showCancel
              />
            </section>
          ) : null}

          {activeSection === "security" ? (
            <div className="flex flex-col gap-gutter-lg">
              <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
                <SectionHeader
                  title="Change Password"
                  subtitle="Use a strong password with at least 8 characters, including numbers and symbols."
                />
                <div className="flex max-w-lg flex-col gap-gutter-md p-gutter-lg">
                  <PasswordField
                    id="sec-current-pw"
                    label="Current Password"
                    value={currentPassword}
                    onChange={setCurrentPassword}
                    show={showCurrentPassword}
                    onToggleShow={() =>
                      setShowCurrentPassword((v) => !v)
                    }
                    error={
                      currentPasswordError
                        ? "Incorrect current password. Please try again."
                        : undefined
                    }
                  />
                  <PasswordField
                    id="sec-new-pw"
                    label="New Password"
                    value={newPassword}
                    onChange={setNewPassword}
                    show={showNewPassword}
                    onToggleShow={() => setShowNewPassword((v) => !v)}
                    strength={passwordStrength}
                  />
                  <PasswordField
                    id="sec-confirm-pw"
                    label="Confirm New Password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    show={showConfirmPassword}
                    onToggleShow={() =>
                      setShowConfirmPassword((v) => !v)
                    }
                    error={
                      confirmPasswordError
                        ? "Passwords do not match."
                        : undefined
                    }
                  />
                </div>
                <div className="flex justify-end border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md">
                  <button
                    type="button"
                    onClick={changePassword}
                    className="w-full rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:bg-dark-teal sm:w-auto"
                  >
                    Change Password
                  </button>
                </div>
              </section>

              <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
                <div className="flex items-center justify-between gap-2 border-b border-outline px-gutter-lg py-gutter-md">
                  <SecuritySectionIntro />
                  <span className="inline-flex items-center rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                    2FA Enabled
                  </span>
                </div>
                <SecurityPanelBody
                  twoFactorEnabled={twoFactorEnabled}
                  onTwoFactorChange={(checked) => {
                    setTwoFactorEnabled(checked);
                    markDirty();
                  }}
                  sessions={sessions}
                  onRevoke={revokeSession}
                />
              </section>
            </div>
          ) : null}

          {activeSection === "notifications" ? (
            <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
              <SectionHeader
                title="Notification Preferences"
                subtitle="Choose how you receive updates for clinic appointments, patient check-ins, and settlements."
              />
              <NotificationMatrix
                rows={notificationsDraft}
                onChannelChange={updateNotificationChannel}
              />
              <SectionFooter onSave={saveNotifications} saveLabel="Save Preferences" />
            </section>
          ) : null}

          {activeSection === "preferences" ? (
            <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
              <SectionHeader
                title="Application Preferences"
                subtitle="Regional formatting and display settings for your Speed247 panel."
              />
              <PreferencesForm
                value={preferencesDraft}
                onChange={(patch) => {
                  setPreferencesDraft((current) => ({
                    ...current,
                    ...patch,
                  }));
                  markDirty();
                }}
              />
              <SectionFooter onSave={savePreferences} saveLabel="Save Preferences" />
            </section>
          ) : null}

          {activeSection === "privacy" ? (
            <section className="overflow-hidden rounded-md border border-outline bg-surface-container">
              <SectionHeader
                title="Privacy & Data Access"
                subtitle="Control directory visibility and review clinical data handling policies."
              />
              <PrivacyForm
                value={privacyDraft}
                onChange={(patch) => {
                  setPrivacyDraft((current) => ({ ...current, ...patch }));
                  markDirty();
                }}
              />
              <SectionFooter onSave={savePrivacy} saveLabel="Save Privacy Settings" />
            </section>
          ) : null}

          <section
            aria-label="Account Management"
            className="flex flex-col justify-between gap-gutter-md rounded-md border border-outline bg-surface-container p-gutter-lg sm:flex-row sm:items-center"
          >
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-title-md text-on-surface">
                Account Management
              </h2>
              <span className="font-body text-body-sm text-on-surface-variant">
                Sign out of this session or manage account status.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() =>
                  setConfirmAction({
                    title: "Log Out?",
                    description:
                      "You will be signed out of your current Speed247 Doctor Panel session.",
                    toast: "Signed out",
                    onConfirm: async () => {
                      await logout();
                      router.push("/welcome");
                    },
                  })
                }
                className="rounded border border-outline bg-surface-container px-3 py-1.5 font-label text-label-lg text-on-surface hover:bg-surface-container-low"
              >
                Log Out
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirmAction({
                    title: "Deactivate Account?",
                    description:
                      "Your clinic profile will be hidden from patient booking until you reactivate your account. Existing appointments remain visible.",
                    toast: "Account deactivation requested",
                    onConfirm: () => {},
                  })
                }
                className="rounded border border-outline bg-surface-container px-3 py-1.5 font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              >
                Deactivate Account
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirmAction({
                    title: "Delete Account Permanently?",
                    description:
                      "This action cannot be undone. Your account access will be permanently removed in accordance with medical record retention policies.",
                    toast: "Account deletion requested",
                    onConfirm: () => {},
                  })
                }
                className="rounded border border-outline bg-surface-container px-3 py-1.5 font-label text-label-lg text-error hover:bg-error-container"
              >
                Delete Account
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>

    {confirmAction ? (
      <ConfirmModal
        title={confirmAction.title}
        description={confirmAction.description}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmProceed}
      />
    ) : null}

    {toast ? <SettingsToast message={toast} /> : null}
  </>
  );
}

function SecuritySectionIntro() {
  return (
    <div className="flex flex-col">
      <h2 className="font-title text-title-md text-on-surface">
        Account Security
      </h2>
      <span className="font-body text-body-sm text-on-surface-variant">
        Two-factor authentication and active clinic sessions.
      </span>
    </div>
  );
}

function SecurityPanelBody({
  twoFactorEnabled,
  onTwoFactorChange,
  sessions,
  onRevoke,
}: {
  twoFactorEnabled: boolean;
  onTwoFactorChange: (checked: boolean) => void;
  sessions: ActiveSession[];
  onRevoke: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-gutter-md p-gutter-lg">
      <label className="flex cursor-pointer items-start justify-between gap-gutter-md">
        <div className="flex flex-col">
          <span className="font-label text-label-lg text-on-surface">
            Two-Factor Authentication (2FA)
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            Require a verification code from your authenticator app or verified
            phone when signing in.
          </span>
        </div>
        <input
          type="checkbox"
          checked={twoFactorEnabled}
          onChange={(e) => onTwoFactorChange(e.target.checked)}
          className="mt-0.5 rounded border-outline-strong text-primary focus:ring-primary"
        />
      </label>

      <div className="flex flex-col gap-gutter-sm border-t border-outline pt-gutter-md">
        <div className="flex items-center justify-between gap-2">
          <span className="font-label text-label-lg text-on-surface">
            Last Login
          </span>
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {SETTINGS_ACCOUNT_META.lastLogin}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-gutter-sm border-t border-outline pt-gutter-md">
        <span className="font-label text-label-lg text-on-surface">
          Active Sessions
        </span>
        <div className="divide-y divide-outline rounded-md border border-outline">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="flex items-center justify-between gap-gutter-sm p-gutter-sm px-gutter-md"
            >
              <div className="flex min-w-0 items-center gap-gutter-sm">
                {session.deviceLabel.includes("iPad") ? (
                  <Tablet className="h-4 w-4 shrink-0 text-on-surface-variant" />
                ) : (
                  <Laptop className="h-4 w-4 shrink-0 text-secondary" />
                )}
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-label text-label-lg text-on-surface">
                    {session.deviceLabel}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {session.locationLine}
                  </span>
                </div>
              </div>
              {session.status === "current" ? (
                <span className="inline-flex shrink-0 items-center rounded-full bg-secondary-container px-2 py-0.5 font-label text-label-sm text-on-secondary-container">
                  Active
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onRevoke(session.id)}
                  className="shrink-0 rounded border border-outline bg-surface-container px-2.5 py-1 font-label text-label-sm text-error hover:bg-error-container"
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
  trailing,
}: {
  title: string;
  subtitle: string;
  trailing?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-gutter-sm border-b border-outline px-gutter-lg py-gutter-md">
      <div className="flex flex-col">
        <h2 className="font-title text-title-md text-on-surface">{title}</h2>
        <span className="font-body text-body-sm text-on-surface-variant">
          {subtitle}
        </span>
      </div>
      {trailing}
    </div>
  );
}

function SectionFooter({
  onSave,
  onCancel,
  saveLabel,
  showCancel,
}: {
  onSave: () => void;
  saveLabel: string;
  onCancel?: () => void;
  showCancel?: boolean;
}) {
  return (
    <div className="flex justify-end gap-gutter-sm border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md">
      {showCancel ? (
        <button
          type="button"
          onClick={onCancel}
          className="rounded border border-outline bg-surface-container px-3 py-2 font-label text-label-lg text-on-surface hover:bg-surface-container-low"
        >
          Cancel
        </button>
      ) : null}
      <button
        type="button"
        onClick={onSave}
        className="w-full rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:bg-dark-teal sm:w-auto"
      >
        {saveLabel}
      </button>
    </div>
  );
}

function VerifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
      Verified
    </span>
  );
}

function VerifiedField({
  label,
  id,
  value,
  hint,
}: {
  label: string;
  id: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-label text-label-lg text-on-surface">
          {label}
        </label>
        <VerifiedBadge />
      </div>
      <input
        id={id}
        type="email"
        value={value}
        readOnly
        className="w-full cursor-not-allowed rounded border border-outline bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface-variant"
      />
      <span className="font-body text-body-sm text-on-surface-variant">
        {hint}
      </span>
    </div>
  );
}

function ReadonlyField({
  label,
  id,
  value,
  mono,
}: {
  label: string;
  id: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-label-lg text-on-surface">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        readOnly
        className={`w-full cursor-not-allowed rounded border border-outline bg-surface-container-low px-3 py-2 text-on-surface-variant ${
          mono ? "font-mono text-mono-sm" : "font-body text-body-md"
        }`}
      />
    </div>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggleShow,
  error,
  strength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  onToggleShow: () => void;
  error?: string;
  strength?: ReturnType<typeof computePasswordStrength>;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-label-lg text-on-surface">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            id === "sec-current-pw"
              ? "Enter current password"
              : id === "sec-new-pw"
                ? "Enter new password"
                : "Re-enter new password"
          }
          className="w-full rounded border border-outline bg-surface-container py-2 pl-3 pr-10 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <button
          type="button"
          aria-label="Toggle password visibility"
          onClick={onToggleShow}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
        >
          {show ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>
      {strength ? (
        <div className="flex items-center gap-2 pt-0.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container-high">
            <div
              className={`h-full transition-all ${strength.barClass}`}
              style={{ width: strength.width }}
            />
          </div>
          <span className="font-label text-label-sm text-on-surface-variant">
            {strength.label}
          </span>
        </div>
      ) : null}
      {error ? (
        <span className="font-body text-body-sm text-error">{error}</span>
      ) : null}
    </div>
  );
}

function NotificationMatrix({
  rows,
  onChannelChange,
}: {
  rows: NotificationPreferenceRow[];
  onChannelChange: (
    rowId: string,
    channel: NotificationChannel,
    checked: boolean,
  ) => void;
}) {
  return (
    <NotificationTable rows={rows} onChannelChange={onChannelChange} />
  );
}

function NotificationTable({
  rows,
  onChannelChange,
}: {
  rows: NotificationPreferenceRow[];
  onChannelChange: (
    rowId: string,
    channel: NotificationChannel,
    checked: boolean,
  ) => void;
}) {
  return (
    <div className="divide-y divide-outline">
      <NotificationTableHeader />
      {rows.map((row) => (
        <div
          key={row.id}
          className="grid grid-cols-1 items-center gap-3 px-gutter-lg py-gutter-md sm:grid-cols-12"
        >
          <div className="flex flex-col sm:col-span-6">
            <span className="font-label text-label-lg text-on-surface">
              {row.title}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {row.description}
            </span>
          </div>
          {CHANNEL_LABELS.map(({ key, label }) => (
            <div
              key={key}
              className="flex items-center gap-2 sm:col-span-2 sm:justify-center"
            >
              <span className="font-body text-body-sm text-on-surface-variant sm:hidden">
                {label}:
              </span>
              <input
                type="checkbox"
                checked={row.channels[key]}
                onChange={(e) =>
                  onChannelChange(row.id, key, e.target.checked)
                }
                className="rounded border-outline-strong text-primary focus:ring-primary"
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function NotificationTableHeader() {
  return (
    <div className="hidden items-center gap-2 bg-surface-container-low px-gutter-lg py-gutter-sm sm:grid sm:grid-cols-12">
      <span className="col-span-6 font-label text-label-sm uppercase text-on-surface-variant">
        Clinic Event
      </span>
      {CHANNEL_LABELS.map(({ label }) => (
        <span
          key={label}
          className="col-span-2 text-center font-label text-label-sm uppercase text-on-surface-variant"
        >
          {label}
        </span>
      ))}
    </div>
  );
}

function PreferencesForm({
  value,
  onChange,
}: {
  value: AppPreferencesState;
  onChange: (patch: Partial<AppPreferencesState>) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-gutter-md p-gutter-lg sm:grid-cols-2">
      <SelectField
        label="Language"
        id="pref-lang"
        value={value.language}
        options={LANGUAGE_OPTIONS}
        onChange={(language) => onChange({ language })}
      />
      <SelectField
        label="Time Zone"
        id="pref-tz"
        value={value.timezone}
        options={TIMEZONE_OPTIONS}
        onChange={(timezone) => onChange({ timezone })}
      />
      <SelectField
        label="Date Format"
        id="pref-date-fmt"
        value={value.dateFormat}
        options={DATE_FORMAT_OPTIONS}
        onChange={(dateFormat) => onChange({ dateFormat })}
      />
      <div className="flex flex-col gap-1.5">
        <span className="font-label text-label-lg text-on-surface">
          Time Format
        </span>
        <div className="grid grid-cols-2 gap-1 rounded border border-outline bg-surface-container-low p-1">
          <button
            type="button"
            onClick={() => onChange({ timeFormat: "12h" })}
            className={`rounded py-1.5 font-label text-label-sm ${
              value.timeFormat === "12h"
                ? "border border-outline bg-surface-container text-on-surface"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            12-hour (02:30 PM)
          </button>
          <button
            type="button"
            onClick={() => onChange({ timeFormat: "24h" })}
            className={`rounded py-1.5 font-label text-label-sm ${
              value.timeFormat === "24h"
                ? "border border-outline bg-surface-container text-on-surface"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            24-hour (14:30)
          </button>
        </div>
      </div>
    </div>
  );
}

function SelectField({
  label,
  id,
  value,
  options,
  onChange,
}: {
  label: string;
  id: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-label-lg text-on-surface">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded border border-outline bg-surface-container px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function PrivacyForm({
  value,
  onChange,
}: {
  value: PrivacySettingsState;
  onChange: (patch: Partial<PrivacySettingsState>) => void;
}) {
  return (
    <div className="flex flex-col gap-gutter-md p-gutter-lg">
      <ToggleRow
        title="Public Clinic Directory Visibility"
        description="Allow patients to discover your clinic profile and book physical appointments on Speed247."
        checked={value.publicDirectory}
        onChange={(checked) => onChange({ publicDirectory: checked })}
      />
      <div className="border-t border-outline" />
      <ToggleRow
        title="Anonymized Practice Analytics"
        description="Include aggregated, non-identifiable appointment volume metrics in monthly clinic summaries."
        checked={value.anonymizedAnalytics}
        onChange={(checked) => onChange({ anonymizedAnalytics: checked })}
      />
      <PrivacyPolicyCard />
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-gutter-md">
      <div className="flex flex-col">
        <span className="font-label text-label-lg text-on-surface">{title}</span>
        <span className="font-body text-body-sm text-on-surface-variant">
          {description}
        </span>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 rounded border-outline-strong text-primary focus:ring-primary"
      />
    </label>
  );
}

function PrivacyPolicyCard() {
  return (
    <div className="flex items-start gap-2.5 rounded border border-outline bg-surface-container-low p-gutter-md">
      <Shield className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
      <div className="flex flex-col gap-0.5">
        <span className="font-label text-label-lg text-on-surface">
          Patient Data Access Policy
        </span>
        <span className="font-body text-body-sm text-on-surface-variant">
          Your account has role-based clinical access strictly limited to
          patients with scheduled or past visits at your clinic. All record views
          are logged for compliance.
        </span>
      </div>
    </div>
  );
}

function ConfirmModal({
  title,
  description,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/40 p-gutter-md"
    >
      <div className="flex w-full max-w-md flex-col gap-gutter-md rounded-lg border border-outline bg-surface-container p-gutter-lg shadow-sm">
        <div className="flex items-start gap-gutter-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-error-container text-error">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <h2
              id="confirm-modal-title"
              className="font-title text-title-md text-on-surface"
            >
              {title}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {description}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-outline bg-surface-container px-3.5 py-2 font-label text-label-lg text-on-surface hover:bg-surface-container-low"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-error px-3.5 py-2 font-label text-label-lg text-on-error hover:bg-error/90"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingsToast({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="fixed bottom-5 right-5 z-50 rounded-md border border-outline bg-dark-teal px-gutter-md py-3 font-label text-label-lg text-on-primary shadow-sm"
    >
      {message}
    </div>
  );
}