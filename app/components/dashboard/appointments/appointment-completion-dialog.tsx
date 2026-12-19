"use client";

import { useId, useRef, useState } from "react";
import { AlertCircle, FileText, Loader2, Trash2, Upload, X } from "lucide-react";
import { uploadDocumentViaPresign } from "@/lib/api/secure-presign-upload";

const MAX_FILES = 5;

type StagedFile = {
  id: string;
  file: File;
  url?: string;
  error?: string;
};

type AppointmentCompletionDialogProps = {
  onClose: () => void;
  onSubmit: (payload: {
    doctorCompletionNotes: string;
    prescriptionDocumentUrls: string[];
  }) => Promise<void>;
  submitting: boolean;
};

export function AppointmentCompletionDialog({
  onClose,
  onSubmit,
  submitting,
}: AppointmentCompletionDialogProps) {
  const notesId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notes, setNotes] = useState("");
  const [staged, setStaged] = useState<StagedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const busy = submitting || uploading;

  function removeStaged(id: string) {
    setStaged((current) => current.filter((item) => item.id !== id));
  }

  async function uploadStaged(files: StagedFile[]): Promise<StagedFile[]> {
    const out: StagedFile[] = [];
    for (const item of files) {
      if (item.url) {
        out.push(item);
        continue;
      }
      try {
        const result = await uploadDocumentViaPresign(
          item.file,
          "appointment_prescription",
        );
        const url = result.fileUrl?.trim();
        if (!url) {
          throw new Error("Upload did not return a file URL.");
        }
        out.push({ ...item, url });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Could not upload prescription.";
        out.push({ ...item, error: message });
      }
    }
    return out;
  }

  async function handleSubmit() {
    setFormError(null);
    setUploading(true);
    const uploaded = await uploadStaged(staged);
    setStaged(uploaded);
    setUploading(false);

    const failed = uploaded.find((item) => item.error);
    if (failed) {
      setFormError("Fix upload errors before completing the appointment.");
      return;
    }

    const prescriptionDocumentUrls = uploaded
      .map((item) => item.url?.trim())
      .filter((url): url is string => Boolean(url));

    await onSubmit({
      doctorCompletionNotes: notes.trim(),
      prescriptionDocumentUrls,
    });
  }

  function onFilesSelected(list: FileList | null) {
    if (!list?.length) return;
    setFormError(null);
    const next: StagedFile[] = [];
    for (const file of Array.from(list)) {
      if (staged.length + next.length >= MAX_FILES) break;
      next.push({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
      });
    }
    if (next.length) {
      setStaged((current) => [...current, ...next]);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-teal/40 p-gutter-md">
      <div
        role="dialog"
        aria-modal
        aria-labelledby="completion-dialog-title"
        className="flex max-h-[90vh] w-full max-w-lg flex-col gap-gutter-md overflow-y-auto rounded-md border border-outline bg-surface-container p-gutter-lg shadow-lg"
      >
        <div className="flex items-start gap-gutter-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
            <AlertCircle className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h3
              id="completion-dialog-title"
              className="text-headline-md font-semibold text-on-surface"
            >
              Complete appointment
            </h3>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              Add notes for the patient and optionally upload a prescription.
              The patient will see this in the app after you mark the visit
              complete.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            className="shrink-0 rounded p-1 text-on-surface-variant hover:bg-surface-container-low"
            disabled={busy}
            onClick={onClose}
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor={notesId}
            className="text-label-sm font-semibold text-on-surface"
          >
            Notes for patient (optional)
          </label>
          <textarea
            id={notesId}
            rows={4}
            disabled={busy}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Follow-up instructions, lifestyle advice, or visit summary…"
            className="w-full resize-y rounded border border-outline bg-surface-container-low px-3 py-2 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="text-label-sm font-semibold text-on-surface">
              Prescription (optional)
            </span>
            <span className="text-label-sm text-on-surface-variant tabular-nums">
              {staged.length}/{MAX_FILES} files
            </span>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            multiple
            className="hidden"
            disabled={busy || staged.length >= MAX_FILES}
            onChange={(event) => onFilesSelected(event.target.files)}
          />
          <button
            type="button"
            disabled={busy || staged.length >= MAX_FILES}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded border border-dashed border-outline bg-surface-container-low px-4 py-3 text-label-lg font-medium text-on-surface transition-colors hover:border-primary hover:bg-surface-container disabled:opacity-50"
          >
            <Upload className="h-4 w-4" aria-hidden />
            Upload PDF or image
          </button>
          {staged.length > 0 ? (
            <ul className="divide-y divide-outline rounded border border-outline">
              {staged.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-gutter-sm px-3 py-2"
                >
                  <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-label-md text-on-surface">
                      {item.file.name}
                    </p>
                    {item.error ? (
                      <p className="text-body-sm text-error">{item.error}</p>
                    ) : item.url ? (
                      <p className="text-body-sm text-success">Uploaded</p>
                    ) : (
                      <p className="text-body-sm text-on-surface-variant">
                        Ready to upload
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.file.name}`}
                    disabled={busy}
                    onClick={() => removeStaged(item.id)}
                    className="shrink-0 rounded p-1 text-on-surface-variant hover:bg-surface-container-low"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {formError ? (
          <p className="text-body-sm text-error" role="alert">
            {formError}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-gutter-sm border-t border-outline pt-gutter-sm">
          <button
            type="button"
            className="rounded border border-outline bg-surface-container px-4 py-2 text-label-lg font-medium text-on-surface hover:bg-surface-container-low"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-label-lg font-medium text-on-primary hover:bg-dark-teal disabled:opacity-60"
            disabled={busy}
            onClick={() => void handleSubmit()}
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                {uploading ? "Uploading…" : "Saving…"}
              </>
            ) : (
              "Mark as completed"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}