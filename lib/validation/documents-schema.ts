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
  storageKey: z.string().nullable().optional(),
  fileUrl: z.string().nullable().optional(),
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
    const requireUploaded = (
      file: {
        storageKey?: string | null;
        fileUrl?: string | null;
      } | null,
      path: string[],
      message: string,
    ) => {
      if (!file) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
        return;
      }
      if (!file.storageKey?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path,
          message: `${message} Finish the upload for this file before submitting.`,
        });
        return;
      }
      if (!file.fileUrl?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path,
          message: `${message} Could not resolve the storage URL; re-upload this file.`,
        });
      }
    };

    requireUploaded(
      data.medicalRegistrationCertificate,
      ["medicalRegistrationCertificate"],
      "Medical registration certificate is required.",
    );
    requireUploaded(
      data.primaryQualificationCertificate,
      ["primaryQualificationCertificate"],
      "Primary qualification certificate is required.",
    );
    if (!data.professionalProfilePhoto && !options.hasPersonalProfilePhoto) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["professionalProfilePhoto"],
        message: "Professional profile photograph is required",
      });
    }
    if (REQUIRE_GOVERNMENT_ID_PROOF) {
      requireUploaded(
        data.governmentIdProof,
        ["governmentIdProof"],
        "Government ID proof is required.",
      );
    }
  });
}