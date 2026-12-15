import { z } from "zod";

const consultationTypes = [
  "in_person",
  "video",
  "both",
] as const;

export const practiceDetailsDraftSchema = z.object({
  hospitalClinicName: z.string(),
  currentDesignation: z.string(),
  practiceCity: z.string(),
  practiceAddress: z.string(),
  practicingIndependently: z.boolean(),
  consultationType: z.string(),
  languagesSpoken: z.array(z.string()),
  consultationAvailability: z.string(),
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
    consultationAvailability: z
      .string()
      .trim()
      .min(1, "Describe your consultation availability")
      .max(500, "Availability must be 500 characters or fewer"),
  })
  .superRefine((data, ctx) => {
    if (data.practicingIndependently) return;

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
  });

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