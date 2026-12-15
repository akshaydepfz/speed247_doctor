import { z } from "zod";

export const professionalDetailsDraftSchema = z.object({
  professionalDisplayName: z.string(),
  primarySpecialization: z.string(),
  additionalSpecializations: z.array(z.string()),
  qualifications: z.array(z.string()),
  yearsOfExperience: z.string(),
  medicalCollege: z.string(),
  additionalQualifications: z.array(z.string()),
  professionalBio: z.string(),
});

export const professionalDetailsSubmitSchema = z.object({
  professionalDisplayName: z
    .string()
    .trim()
    .min(1, "Professional display name is required")
    .min(2, "Enter your professional display name"),
  primarySpecialization: z
    .string()
    .trim()
    .min(1, "Select a primary specialization"),
  additionalSpecializations: z.array(z.string().trim().min(1)),
  qualifications: z
    .array(z.string().trim().min(1))
    .min(1, "Add at least one qualification"),
  yearsOfExperience: z
    .string()
    .trim()
    .min(1, "Years of experience is required")
    .refine((value) => /^\d+$/.test(value), "Enter a whole number")
    .refine((value) => {
      const years = Number(value);
      return years >= 0 && years <= 60;
    }, "Enter experience between 0 and 60 years"),
  medicalCollege: z
    .string()
    .trim()
    .min(1, "Medical college or university is required"),
  additionalQualifications: z.array(z.string().trim().min(1)),
  professionalBio: z
    .string()
    .trim()
    .min(1, "Professional bio is required")
    .max(500, "Bio must be 500 characters or fewer"),
});

export type ProfessionalDetailsFormValues = z.infer<
  typeof professionalDetailsDraftSchema
>;