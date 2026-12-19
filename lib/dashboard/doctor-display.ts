export function getInitials(fullName: string | null | undefined): string {
  if (!fullName?.trim()) return "DR";
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function getGreeting(hour = new Date().getHours()): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function formatDoctorShortName(fullName: string | null | undefined): string {
  if (!fullName?.trim()) return "Doctor";
  const parts = fullName.trim().split(/\s+/);
  const last = parts[parts.length - 1] ?? "";
  if (/^dr\.?$/i.test(parts[0] ?? "")) {
    return `Dr. ${last}`.trim();
  }
  if (fullName.toLowerCase().startsWith("dr")) return fullName;
  return `Dr. ${last || fullName}`;
}

export function resolveDoctorDisplayName(options: {
  fullName?: string | null;
  professionalDisplayName?: string | null;
}): string {
  const display = options.professionalDisplayName?.trim();
  if (display) return display;
  const full = options.fullName?.trim();
  if (full) return full;
  return "Doctor";
}

export function formatDoctorRoleSubtitle(options: {
  primarySpecialization?: string | null;
  currentDesignation?: string | null;
}): string {
  const parts = [
    options.primarySpecialization?.trim(),
    options.currentDesignation?.trim(),
  ].filter((value): value is string => Boolean(value));
  if (parts.length === 0) return "Speed 24/7 Doctor";
  return parts.join(" · ");
}