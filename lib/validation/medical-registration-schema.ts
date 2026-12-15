import { z } from "zod";

const currentYear = new Date().getFullYear();

const base = {
  medicalRegistrationNumber: z.string(),
  registrationCouncil: z.string(),
  registrationState: z.string(),
  registrationYear: z.string(),
  registrationType: z.string(),
};

export const medicalRegistrationDraftSchema = z.object(base);

export const medicalRegistrationSubmitSchema = z.object({
  medicalRegistrationNumber: z
    .string()
    .trim()
    .min(1, "Medical registration number is required")
    .min(3, "Enter your registration number as issued by your council")
    .max(64, "Registration number is too long"),
  registrationCouncil: z
    .string()
    .trim()
    .min(1, "Select or enter your medical council"),
  registrationState: z.string().trim().min(1, "Select registration state"),
  registrationYear: z
    .string()
    .trim()
    .min(1, "Registration year is required")
    .refine((value) => /^\d{4}$/.test(value), "Enter a 4-digit year")
    .refine((value) => {
      const year = Number(value);
      return year >= 1950 && year <= currentYear;
    }, `Enter a year between 1950 and ${currentYear}`),
  registrationType: z
    .string()
    .trim()
    .min(1, "Select or enter a registration type"),
});

export type MedicalRegistrationFormValues = z.infer<
  typeof medicalRegistrationDraftSchema
>;