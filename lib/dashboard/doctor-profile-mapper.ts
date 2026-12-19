import type { DoctorProfileApi } from "@/lib/api/doctor-profile";
import {
  formatProfileLastUpdated,
  type DoctorProfileForm,
  type DoctorProfileMeta,
  type ProfileDocument,
} from "@/lib/dashboard/mock-doctor-profile-data";
import { practiceRequiresMapLocation } from "@/lib/validation/practice-details-schema";

const CONSULTATION_LABELS: Record<string, string> = {
  in_person: "In-person consultations",
  video: "Video consultations",
  both: "In-person and video",
};

export function mapDoctorProfileApiToUi(data: DoctorProfileApi): {
  profile: DoctorProfileForm;
  meta: DoctorProfileMeta;
  documents: ProfileDocument[];
  photoUrl: string | null;
} {
  const qualifications = data.qualifications?.join(", ") ?? "";
  const addSpecs = data.additionalSpecializations?.join(", ") ?? "";
  const addQuals = data.additionalQualifications?.join(", ") ?? "";

  const profile: DoctorProfileForm = {
    fullName: data.fullName,
    gender: data.gender,
    dob: data.dateOfBirth,
    phone: data.phoneNumber,
    resAddress: [data.addressLine1, data.addressLine2].filter(Boolean).join(", "),
    resCity: data.city,
    resState: data.state,
    resPin: data.pinCode,
    experience: data.yearsOfExperience,
    languages: data.languagesSpoken.join(", "),
    bio: data.professionalBio,
    clinicName: data.hospitalClinicName,
    consultationFee: String(data.consultationFee || ""),
    clinicAddress: data.practiceAddress,
    clinicCity: data.practiceCity,
    clinicState: data.practiceState,
    clinicPin: data.practicePinCode,
    clinicPhone: data.alternateContact,
    clinicLocation: data.clinicLocationNotes,
    currentDesignation: data.currentDesignation,
    practiceLatitude: data.practiceLatitude,
    practiceLongitude: data.practiceLongitude,
  };

  const completionNote =
    data.registrationStatus === "approved"
      ? "Your credentialing is approved. Locked fields require support to change."
      : `Registration status: ${data.registrationStatus.replace(/_/g, " ")}`;

  const meta: DoctorProfileMeta = {
    loginEmail: data.professionalEmail,
    specialization: data.primarySpecialization,
    qualifications,
    registrationNumber: data.medicalRegistrationNumber,
    registrationCouncil: data.registrationCouncil,
    completionPercent: computeCompletionPercent(data),
    completionNote,
    lastUpdated: formatProfileLastUpdated(new Date(data.updatedAt)),
    consultationMode:
      CONSULTATION_LABELS[data.consultationType] ?? data.consultationType,
    nextClinicSlot: "Manage in Schedule & Availability",
    registrationState: data.registrationState,
    registrationYear: data.registrationYear,
    registrationType: data.registrationType,
    medicalCollege: data.medicalCollege,
    additionalSpecializations: addSpecs,
    additionalQualifications: addQuals,
    professionalDisplayName: data.professionalDisplayName,
    consultationType: data.consultationType,
    practicingIndependently: data.practicingIndependently,
    currentDesignation: data.currentDesignation,
  };

  const documents: ProfileDocument[] = data.documents.map((doc) => ({
    id: doc.id,
    title: doc.title,
    fileName: doc.fileName,
    uploadedAt: doc.uploadedAt || "On file",
    status: doc.status === "pending" ? "pending" : "verified",
    fileUrl: doc.fileUrl,
  }));

  return {
    profile,
    meta,
    documents,
    photoUrl: data.profilePhotoUrl || null,
  };
}

function computeCompletionPercent(data: DoctorProfileApi): number {
  let score = 40;
  if (data.profilePhotoUrl) score += 10;
  if (data.professionalBio.trim()) score += 10;
  if (data.hospitalClinicName.trim() || data.practicingIndependently) score += 10;
  if (data.consultationFee > 0) score += 10;
  if (
    !practiceRequiresMapLocation(data.consultationType) ||
    (data.practiceLatitude != null && data.practiceLongitude != null)
  ) {
    score += 10;
  }
  if (data.documents.length > 0) score += 10;
  return Math.min(100, score);
}

export function mapDoctorProfileFormToUpdate(
  profile: DoctorProfileForm,
): import("@/lib/api/doctor-profile").DoctorProfileUpdateApi {
  const [line1, ...rest] = profile.resAddress.split(",").map((s) => s.trim());
  const languages = profile.languages
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const feeDigits = profile.consultationFee.replace(/[^\d]/g, "");
  const consultationFee = Number(feeDigits) || 0;

  return {
    addressLine1: line1 ?? "",
    addressLine2: rest.join(", "),
    city: profile.resCity,
    state: profile.resState,
    pinCode: profile.resPin,
    alternateContact: profile.clinicPhone,
    yearsOfExperience: profile.experience,
    languagesSpoken: languages,
    professionalBio: profile.bio,
    hospitalClinicName: profile.clinicName,
    currentDesignation: profile.currentDesignation,
    practiceCity: profile.clinicCity,
    practiceAddress: profile.clinicAddress,
    practiceState: profile.clinicState,
    practicePinCode: profile.clinicPin,
    clinicLocationNotes: profile.clinicLocation,
    consultationFee,
    practiceLatitude: profile.practiceLatitude,
    practiceLongitude: profile.practiceLongitude,
  };
}