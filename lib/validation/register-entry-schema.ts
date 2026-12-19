import { z } from "zod";

const indianMobileRegex = /^[6-9]\d{9}$/;

export const registerEntrySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required")
    .min(2, "Enter your full name"),
  email: z
    .string()
    .trim()
    .min(1, "Professional email is required")
    .email("Enter a valid email address"),
  nationalDigits: z
    .string()
    .trim()
    .min(1, "Mobile number is required")
    .regex(indianMobileRegex, "Enter a valid 10-digit mobile number"),
  acceptTerms: z.boolean().refine((value) => value === true, {
    message: "You must accept the Terms of Service and Privacy Policy",
  }),
});

export type RegisterEntryFormValues = z.infer<typeof registerEntrySchema>;