import { INDIAN_STATES } from "@/lib/data/indian-states";

const GENDER_LABELS: Record<string, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
  prefer_not_to_say: "Prefer not to say",
};

export function formatDisplayDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatGender(value: string): string {
  return GENDER_LABELS[value] ?? value;
}

export function formatIndianState(code: string): string {
  return INDIAN_STATES.find((state) => state.value === code)?.label ?? code;
}

export function formatAddress(parts: {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pinCode: string;
}): string {
  return [
    parts.addressLine1,
    parts.addressLine2,
    parts.city,
    formatIndianState(parts.state),
    parts.pinCode,
  ]
    .filter(Boolean)
    .join(", ");
}