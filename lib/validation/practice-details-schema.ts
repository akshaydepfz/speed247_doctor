import { z } from "zod";

const consultationTypes = [
  "in_person",
  "video",
  "both",
] as const;

export function practiceRequiresMapLocation(consultationType: string): boolean {
  return consultationType.trim().toLowerCase() !== "video";
}

function parseConsultationFeeINR(value: string): number | null {
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return null;
  const fee = Number(digits);
  if (!Number.isFinite(fee) || fee <= 0) return null;
  return fee;
}

export const practiceDetailsDraftSchema = z.object({
  hospitalClinicName: z.string(),
  currentDesignation: z.string(),
  practiceCity: z.string(),
  practiceAddress: z.string(),
  practicingIndependently: z.boolean(),
  consultationType: z.string(),
  languagesSpoken: z.array(z.string()),
  consultationFee: z.string(),
  practiceLatitude: z.number().nullable(),
  practiceLongitude: z.number().nullable(),
});

export const practiceDetailsSubmitSchema = z
  .object({
    hospitalClinicName: z.string(),
    currentDesignation: z.string(),
    practiceCity: z.string(),
    practiceAddress: z.string(),
    practicingIndependently: z.boolean(),
    consultationType: z
      .string()
      .min(1, "Select a consultation type")
      .refine(
        (value): value is (typeof consultationTypes)[number] =>
          consultationTypes.includes(value as (typeof consultationTypes)[number]),
        { message: "Select a consultation type" },
      ),
    languagesSpoken: z
      .array(z.string().trim().min(1))
      .min(1, "Add at least one language"),
    consultationFee: z
      .string()
      .trim()
      .min(1, "Consultation fee is required")
      .refine((value) => parseConsultationFeeINR(value) != null, {
        message: "Enter a valid consultation fee in INR",
      })
      .refine((value) => {
        const fee = parseConsultationFeeINR(value);
        return fee != null && fee <= 500_000;
      }, "Consultation fee is too high"),
    practiceLatitude: z.number().nullable(),
    practiceLongitude: z.number().nullable(),
  })
  .superRefine((data, ctx) => {
    if (!data.practicingIndependently) {
    if (!data.hospitalClinicName.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hospitalClinicName"],
        message: "Clinic or hospital name is required",
      });
    }
    if (!data.currentDesignation.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["currentDesignation"],
        message: "Current designation is required",
      });
    }
    if (!data.practiceCity.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["practiceCity"],
        message: "Practice city is required",
      });
    }
    if (!data.practiceAddress.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["practiceAddress"],
        message: "Practice address is required",
      });
    }
    }

    if (practiceRequiresMapLocation(data.consultationType)) {
      if (
        data.practiceLatitude == null ||
        data.practiceLongitude == null ||
        !Number.isFinite(data.practiceLatitude) ||
        !Number.isFinite(data.practiceLongitude)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["practiceLatitude"],
          message: "Select your clinic location on the map",
        });
      }
    }
  });

export function consultationFeeToApiValue(value: string): number {
  return parseConsultationFeeINR(value) ?? 0;
}

export type PracticeDetailsFormValues = z.infer<typeof practiceDetailsDraftSchema>;

export const CONSULTATION_TYPE_OPTIONS = [
  { value: "in_person", label: "In-person only" },
  { value: "video", label: "Video consultations only" },
  { value: "both", label: "In-person and video" },
] as const;

export const LANGUAGE_SUGGESTIONS = [
  "English",
  "Hindi",
  "Bengali",
  "Telugu",
  "Marathi",
  "Tamil",
  "Gujarati",
  "Kannada",
  "Malayalam",
  "Punjabi",
  "Urdu",
  "Odia",
] as const;