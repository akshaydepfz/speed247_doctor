const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_BYTES = 5 * 1024 * 1024;

export type ProfilePhotoValidationResult =
  | { ok: true; dataUrl: string; fileName: string }
  | { ok: false; message: string };

export function validateProfilePhotoFile(
  file: File,
): Promise<ProfilePhotoValidationResult> {
  if (!ACCEPTED_TYPES.has(file.type)) {
    return Promise.resolve({
      ok: false,
      message: "Use JPG, PNG, or WEBP images only.",
    });
  }

  if (file.size > MAX_BYTES) {
    return Promise.resolve({
      ok: false,
      message: "Image must be 5 MB or smaller.",
    });
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        resolve({ ok: false, message: "Could not read the selected image." });
        return;
      }
      resolve({
        ok: true,
        dataUrl: reader.result,
        fileName: file.name,
      });
    };
    reader.onerror = () => {
      resolve({ ok: false, message: "Could not read the selected image." });
    };
    reader.readAsDataURL(file);
  });
}