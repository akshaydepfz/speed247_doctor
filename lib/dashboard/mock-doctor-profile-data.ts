export type DoctorProfileForm = {
  fullName: string;
  gender: string;
  dob: string;
  phone: string;
  resAddress: string;
  resCity: string;
  resState: string;
  resPin: string;
  experience: string;
  languages: string;
  bio: string;
  clinicName: string;
  consultationFee: string;
  clinicAddress: string;
  clinicCity: string;
  clinicState: string;
  clinicPin: string;
  clinicPhone: string;
  clinicLocation: string;
};

export type DoctorProfileMeta = {
  loginEmail: string;
  specialization: string;
  qualifications: string;
  registrationNumber: string;
  registrationCouncil: string;
  completionPercent: number;
  completionNote: string;
  lastUpdated: string;
  consultationMode: string;
  nextClinicSlot: string;
};

export type ProfileDocument = {
  id: string;
  title: string;
  fileName: string;
  uploadedAt: string;
  status: "verified" | "pending";
};

export const DEFAULT_DOCTOR_PROFILE: DoctorProfileForm = {
  fullName: "Dr. Sarah Jenkins",
  gender: "Female",
  dob: "1984-05-14",
  phone: "+1 (415) 890-3412",
  resAddress: "742 Evergreen Terrace, Apt 4B",
  resCity: "San Francisco",
  resState: "CA",
  resPin: "94107",
  experience: "12",
  languages: "English, Spanish",
  bio: "Board-certified cardiologist with 12 years of clinical experience specializing in preventive cardiology, hypertension management, and in-clinic cardiac diagnostics.",
  clinicName: "Speed247 Heart & Vascular Clinic",
  consultationFee: "180",
  clinicAddress: "450 Sutter Street, Suite 1200",
  clinicCity: "San Francisco",
  clinicState: "CA",
  clinicPin: "94108",
  clinicPhone: "+1 (415) 555-0194",
  clinicLocation: "Building A · Floor 3, Room 3B",
};

export const DOCTOR_PROFILE_META: DoctorProfileMeta = {
  loginEmail: "s.jenkins@speed247.health",
  specialization: "Cardiology",
  qualifications: "MBBS, MD (Cardiology)",
  registrationNumber: "REG-MD-48291",
  registrationCouncil: "California Medical Board",
  completionPercent: 92,
  completionNote:
    "Clinic Practice License (2026) is pending final review.",
  lastUpdated: "Dec 18, 2026 · 07:15 AM",
  consultationMode: "Physical Clinic Visits",
  nextClinicSlot: "Today, 10:30 AM",
};

export const PROFILE_DOCUMENTS: ProfileDocument[] = [
  {
    id: "med-reg",
    title: "Medical Registration Certificate",
    fileName: "med_reg_48291.pdf",
    uploadedAt: "Uploaded Jan 12, 2025",
    status: "verified",
  },
  {
    id: "clinic-license",
    title: "Clinic Practice License (2026)",
    fileName: "clinic_license_2026.pdf",
    uploadedAt: "Uploaded Nov 03, 2026",
    status: "pending",
  },
];

export function getDoctorInitials(fullName: string): string {
  const parts = fullName
    .replace(/^Dr\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function formatConsultationFee(fee: string): string {
  const n = Number(fee);
  if (!Number.isFinite(n) || n < 0) return "$0.00";
  return `$${n.toFixed(2)}`;
}

export function formatClinicFullAddress(profile: DoctorProfileForm): string {
  return `${profile.clinicAddress}, ${profile.clinicCity}, ${profile.clinicState} ${profile.clinicPin}`;
}

export function formatExperienceLabel(years: string): string {
  const n = Number(years);
  if (!Number.isFinite(n) || n <= 0) return "0 years experience";
  const unit = n === 1 ? "year" : "years";
  return `${n} ${unit} experience`;
}

export type ProfileValidationErrors = Partial<
  Record<keyof DoctorProfileForm, string>
>;

export function validateDoctorProfile(
  profile: DoctorProfileForm,
): ProfileValidationErrors {
  const errors: ProfileValidationErrors = {};

  if (!profile.fullName.trim()) {
    errors.fullName = "Full name is required.";
  }
  if (!profile.phone.trim()) {
    errors.phone = "Phone number is required.";
  }
  if (!profile.clinicName.trim()) {
    errors.clinicName = "Clinic name is required.";
  }
  const fee = Number(profile.consultationFee);
  if (!profile.consultationFee.trim() || !Number.isFinite(fee) || fee < 0) {
    errors.consultationFee = "Enter a valid consultation fee.";
  }
  if (!profile.clinicAddress.trim() || !profile.clinicCity.trim()) {
    errors.clinicAddress = "Clinic address is required.";
  }

  return errors;
}

export function formatProfileLastUpdated(date: Date): string {
  const datePart = date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
  const timePart = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

export function cloneDoctorProfile(
  profile: DoctorProfileForm,
): DoctorProfileForm {
  return { ...profile };
}