import { z } from "zod";
import { REQUIRE_GOVERNMENT_ID_PROOF } from "@/lib/onboarding/verification-policy";

const storedDocumentSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  fileSize: z.number(),
  mimeType: z.string(),
  dataUrl: z.string(),
  uploadedAt: z.string(),
  status: z.literal("uploaded"),
});

export const documentsDraftSchema = z.object({
  medicalRegistrationCertificate: storedDocumentSchema.nullable(),
  primaryQualificationCertificate: storedDocumentSchema.nullable(),
  additionalQualificationCertificates: z.array(storedDocumentSchema),
  governmentIdProof: storedDocumentSchema.nullable(),
  professionalProfilePhoto: storedDocumentSchema.nullable(),
});

export type DocumentsFormValues = z.infer<typeof documentsDraftSchema>;

export function createDocumentsSubmitSchema(options: {
  hasPersonalProfilePhoto: boolean;
}) {
  return documentsDraftSchema.superRefine((data, ctx) => {
    if (!data.medicalRegistrationCertificate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["medicalRegistrationCertificate"],
        message: "Medical registration certificate is required",
      });
    }
    if (!data.primaryQualificationCertificate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["primaryQualificationCertificate"],
        message: "Primary qualification certificate is required",
      });
    }
    if (!data.professionalProfilePhoto && !options.hasPersonalProfilePhoto) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["professionalProfilePhoto"],
        message: "Professional profile photograph is required",
      });
    }
    if (REQUIRE_GOVERNMENT_ID_PROOF && !data.governmentIdProof) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["governmentIdProof"],
        message: "Government ID proof is required",
      });
    }
  });
}