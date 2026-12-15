import { z } from "zod";

const indianMobileRegex = /^[6-9]\d{9}$/;

export const registerDoctorSchema = z
  .object({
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
    mobile: z
      .string()
      .trim()
      .min(1, "Mobile number is required")
      .regex(
        indianMobileRegex,
        "Enter a valid 10-digit mobile number (without country code)",
      ),
    password: z
      .string()
      .min(1, "Password is required")
      .min(8, "Use at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    acceptTerms: z.boolean().refine((value) => value === true, {
      message: "You must accept the Terms of Service and Privacy Policy",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterDoctorFormValues = z.infer<typeof registerDoctorSchema>;

export function toRegistrationPayload(values: RegisterDoctorFormValues) {
  return {
    fullName: values.fullName.trim(),
    email: values.email.trim().toLowerCase(),
    mobile: `+91${values.mobile.trim()}`,
    password: values.password,
  };
}