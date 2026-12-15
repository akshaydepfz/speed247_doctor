"use client";

import { useId, useRef, useState } from "react";
import { Camera, Trash2, UserRound } from "lucide-react";
import { validateProfilePhotoFile } from "@/lib/profile-photo";
import { formErrorClassName, formLabelClassName } from "./input-styles";

type ProfilePhotoUploadProps = {
  value: string | null;
  fileName: string | null;
  onChange: (dataUrl: string | null, fileName: string | null) => void;
  error?: string;
  disabled?: boolean;
};

export function ProfilePhotoUpload({
  value,
  fileName,
  onChange,
  error,
  disabled = false,
}: ProfilePhotoUploadProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = error ?? localError;

  async function handleFileChange(file: File | undefined) {
    if (!file) return;
    setLocalError(null);

    const result = await validateProfilePhotoFile(file);
    if (!result.ok) {
      setLocalError(result.message);
      return;
    }

    onChange(result.dataUrl, result.fileName);
  }

  return (
    <div className="space-y-3">
      <label className={formLabelClassName()}>
        Professional profile photo
        <span className="ml-1 text-[11px] font-normal text-speed-text-secondary">
          (required)
        </span>
      </label>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div
          className={`relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-speed-white ${
            displayError ? "border-speed-primary-deep/40" : "border-speed-border"
          }`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt="Profile preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <UserRound
              className="h-10 w-10 text-speed-text-secondary/50"
              strokeWidth={1.5}
              aria-hidden
            />
          )}
        </div>

        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium text-speed-text transition-colors hover:border-speed-primary/30 hover:bg-speed-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Camera className="h-4 w-4 text-speed-primary" aria-hidden />
              Upload photo
            </button>
            {value ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setLocalError(null);
                  onChange(null, null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium text-speed-text-secondary transition-colors hover:border-speed-primary-deep/25 hover:text-speed-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
                Remove
              </button>
            ) : null}
          </div>
          <p className="text-xs leading-relaxed text-speed-text-secondary">
            Use a clear professional photograph. JPG, PNG, or WEBP up to 5 MB.
            {fileName ? (
              <span className="mt-1 block truncate text-speed-text">{fileName}</span>
            ) : null}
          </p>
        </div>
      </div>

      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        disabled={disabled}
        onChange={(event) => void handleFileChange(event.target.files?.[0])}
      />

      {displayError ? (
        <p role="alert" className={formErrorClassName()}>
          {displayError}
        </p>
      ) : null}
    </div>
  );
}