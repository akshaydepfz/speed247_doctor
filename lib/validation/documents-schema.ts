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
  /** When true, each required file must have completed presign upload (storageKey). */
  requireSecureUpload?: boolean;
}) {
  const requireSecureUpload = options.requireSecureUpload ?? false;

  return documentsDraftSchema.superRefine((data, ctx) => {
    const requireUploaded = (
      file: {
        dataUrl?: string;
        storageKey?: string | null;
      } | null,
      path: string[],
      message: string,
    ) => {
      if (!file) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
        return;
      }
      const hasKey = Boolean(file.storageKey?.trim());
      const hasLocal = Boolean(file.dataUrl?.trim());

      if (requireSecureUpload) {
        if (!hasKey) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path,
            message: `${message} Finish the secure upload for this file before continuing.`,
          });
        }
        return;
      }

      if (!hasKey && !hasLocal) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path,
          message,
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