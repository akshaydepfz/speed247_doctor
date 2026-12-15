import { z } from "zod";

const indianPinRegex = /^[1-9]\d{5}$/;
const optionalIndianMobileRegex = /^$|^[6-9]\d{9}$/;

export const genderValues = [
  "male",
  "female",
  "other",
  "prefer_not_to_say",
] as const;

function parseAgeYears(dateOfBirth: string): number | null {
  const birth = new Date(dateOfBirth);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birth.getDate())
  ) {
    age -= 1;
  }
  return age;
}

const baseFields = {
  fullLegalName: z.string(),
  professionalEmail: z.string(),
  dateOfBirth: z.string(),
  gender: z.string(),
  alternateContact: z.string(),
  addressLine1: z.string(),
  addressLine2: z.string().optional(),
  city: z.string(),
  state: z.string(),
  pinCode: z.string(),
  profilePhotoDataUrl: z.string().nullable(),
  profilePhotoName: z.string().nullable(),
};

export const personalDetailsDraftSchema = z.object(baseFields);

export const personalDetailsSubmitSchema = z.object({
  fullLegalName: z
    .string()
    .trim()
    .min(1, "Full legal name is required")
    .min(2, "Enter your full legal name"),
  professionalEmail: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .email("Enter a valid email address"),
  dateOfBirth: z
    .string()
    .min(1, "Date of birth is required")
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: "Enter a valid date of birth",
    })
    .refine((value) => {
      const birth = new Date(value);
      return birth < new Date();
    }, "Date of birth must be in the past")
    .refine((value) => {
      const age = parseAgeYears(value);
      return age !== null && age >= 21;
    }, "You must be at least 21 years old"),
  gender: z
    .string()
    .min(1, "Select a gender")
    .refine(
      (value): value is (typeof genderValues)[number] =>
        genderValues.includes(value as (typeof genderValues)[number]),
      { message: "Select a gender" },
    ),
  alternateContact: z
    .string()
    .trim()
    .regex(
      optionalIndianMobileRegex,
      "Enter a valid 10-digit alternate number or leave blank",
    ),
  addressLine1: z.string().trim().min(1, "Address line 1 is required"),
  addressLine2: z.string().trim().optional(),
  city: z.string().trim().min(1, "City is required"),
  state: z.string().min(1, "Select a state"),
  pinCode: z
    .string()
    .trim()
    .min(1, "PIN code is required")
    .regex(indianPinRegex, "Enter a valid 6-digit Indian PIN code"),
  profilePhotoDataUrl: z
    .string()
    .min(1, "Add a professional profile photo to continue"),
  profilePhotoName: z.string().nullable(),
});

export type PersonalDetailsFormValues = z.infer<typeof personalDetailsDraftSchema>;