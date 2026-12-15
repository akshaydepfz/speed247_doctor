"use client";

import { useId, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { processDocumentUpload } from "@/lib/api/document-upload-service";
import {
  DOCUMENT_ACCEPT_ATTRIBUTE,
  MAX_DOCUMENT_BYTES,
} from "@/lib/documents/validate-document-file";
import {
  formatFileSize,
  type DocumentUploadUiStatus,
  type StoredDocumentFile,
} from "@/lib/documents/stored-document";
import { formErrorClassName } from "../form/input-styles";

type DocumentUploadFieldProps = {
  title: string;
  required?: boolean;
  description: string;
  contextLabel?: string;
  documentType: string;
  value: StoredDocumentFile | null;
  onChange: (value: StoredDocumentFile | null) => void;
  error?: string;
  imagePreview?: boolean;
  externalSatisfiedLabel?: string;
};

export function DocumentUploadField({
  title,
  required = false,
  description,
  contextLabel,
  documentType,
  value,
  onChange,
  error,
  imagePreview = false,
  externalSatisfiedLabel,
}: DocumentUploadFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uiState, setUiState] = useState<DocumentUploadUiStatus>(
    value ? "uploaded" : "idle",
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = error ?? localError;
  const isImage =
    value?.mimeType.startsWith("image/") ||
    /\.(jpg|jpeg|png)$/i.test(value?.fileName ?? "");

  async function handleFiles(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;

    setLocalError(null);
    setUiState("uploading");
    setProgress(0);

    const result = await processDocumentUpload(
      file,
      { documentType },
      setProgress,
    );

    if (result.kind === "error") {
      setUiState("failed");
      setLocalError(result.message);
      return;
    }

    onChange(result.document);
    setUiState("uploaded");
  }

  function handlePreview() {
    if (!value) return;
    const previewWindow = window.open("", "_blank", "noopener,noreferrer");
    if (!previewWindow) return;
    if (value.mimeType === "application/pdf" || value.fileName.endsWith(".pdf")) {
      previewWindow.document.write(
        `<iframe src="${value.dataUrl}" style="border:0;width:100%;height:100%"></iframe>`,
      );
    } else {
      previewWindow.document.write(
        `<img src="${value.dataUrl}" alt="Document preview" style="max-width:100%;height:auto" />`,
      );
    }
  }

  return (
    <section className="rounded-[10px] border border-speed-border bg-speed-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-speed-text">{title}</h3>
          <p className="mt-1 text-sm text-speed-text-secondary">{description}</p>
          {contextLabel ? (
            <p className="mt-2 text-xs font-medium text-speed-primary">
              {contextLabel}
            </p>
          ) : null}
        </div>
        <RequirementBadge required={required} />
      </div>

      {externalSatisfiedLabel && !value ? (
        <p className="mt-4 flex items-center gap-2 rounded-lg border border-speed-border bg-speed-bg px-3 py-2 text-sm text-speed-text">
          <CheckCircle2 className="h-4 w-4 text-speed-primary" aria-hidden />
          {externalSatisfiedLabel}
        </p>
      ) : null}

      {!value ? (
        <div
          className={`mt-4 rounded-[10px] border border-dashed px-4 py-8 text-center transition-colors ${
            dragActive
              ? "border-speed-primary bg-speed-mint/40"
              : "border-speed-border bg-speed-bg/60"
          }`}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => {
            event.preventDefault();
            setDragActive(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragActive(false);
            void handleFiles(event.dataTransfer.files);
          }}
        >
          <Upload className="mx-auto h-6 w-6 text-speed-primary" aria-hidden />
          <p className="mt-3 text-sm font-medium text-speed-text">
            Drag and drop your file here
          </p>
          <p className="mt-1 text-xs text-speed-text-secondary">
            PDF, JPG, JPEG, PNG · Max {formatFileSize(MAX_DOCUMENT_BYTES)}
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-4 inline-flex h-10 items-center justify-center rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium text-speed-text transition-colors hover:bg-speed-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2"
          >
            Browse files
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {imagePreview && isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value.dataUrl}
              alt={`${title} preview`}
              className="h-28 w-28 rounded-full border border-speed-border object-cover"
            />
          ) : null}

          <FileSummary
            file={value}
            uiState={uiState}
            progress={progress}
            onPreview={handlePreview}
            onReplace={() => inputRef.current?.click()}
            onRemove={() => {
              onChange(null);
              setUiState("idle");
              setLocalError(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
          />
        </div>
      )}

      {uiState === "uploading" ? (
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-speed-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              Processing document…
            </span>
            <span>{progress}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-speed-border">
            <div
              className="h-full bg-speed-primary transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : null}

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={DOCUMENT_ACCEPT_ATTRIBUTE}
        className="sr-only"
        onChange={(event) => void handleFiles(event.target.files)}
      />

      {displayError ? (
        <p role="alert" className={`mt-3 ${formErrorClassName()}`}>
          {displayError}
        </p>
      ) : null}
    </section>
  );
}

type DocumentUploadListFieldProps = {
  title: string;
  description: string;
  documentType: string;
  values: StoredDocumentFile[];
  onChange: (values: StoredDocumentFile[]) => void;
};

export function DocumentUploadListField({
  title,
  description,
  documentType,
  values,
  onChange,
}: DocumentUploadListFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    setError(null);
    setUploading(true);
    const next = [...values];

    for (const file of Array.from(fileList)) {
      setProgress(0);
      const result = await processDocumentUpload(
        file,
        { documentType },
        setProgress,
      );
      if (result.kind === "error") {
        setError(result.message);
        continue;
      }
      next.push(result.document);
    }

    onChange(next);
    setUploading(false);
    setProgress(0);
  }

  return (
    <section className="rounded-[10px] border border-speed-border bg-speed-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-speed-text">{title}</h3>
          <p className="mt-1 text-sm text-speed-text-secondary">{description}</p>
        </div>
        <RequirementBadge required={false} />
      </div>

      {values.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {values.map((file) => (
            <li key={file.id}>
              <FileSummary
                file={file}
                uiState="uploaded"
                progress={100}
                onPreview={() => {
                  const previewWindow = window.open("", "_blank", "noopener,noreferrer");
                  if (!previewWindow) return;
                  previewWindow.document.write(
                    `<iframe src="${file.dataUrl}" style="border:0;width:100%;height:100%"></iframe>`,
                  );
                }}
                onReplace={() => {}}
                onRemove={() =>
                  onChange(values.filter((item) => item.id !== file.id))
                }
                hideReplace
              />
            </li>
          ))}
        </ul>
      ) : null}

      <div
        className={`mt-4 rounded-[10px] border border-dashed px-4 py-6 text-center transition-colors ${
          dragActive
            ? "border-speed-primary bg-speed-mint/40"
            : "border-speed-border bg-speed-bg/60"
        }`}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragActive(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          void handleFiles(event.dataTransfer.files);
        }}
      >
        <p className="text-sm text-speed-text-secondary">
          Add multiple qualification certificates
        </p>
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="mt-3 inline-flex h-10 items-center justify-center rounded-lg border border-speed-border bg-speed-white px-4 text-sm font-medium text-speed-text hover:bg-speed-bg disabled:opacity-60"
        >
          Browse files
        </button>
      </div>

      {uploading ? (
        <p className="mt-3 text-xs text-speed-text-secondary">
          Processing… {progress}%
        </p>
      ) : null}
      {error ? (
        <p role="alert" className={`mt-3 ${formErrorClassName()}`}>
          {error}
        </p>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={DOCUMENT_ACCEPT_ATTRIBUTE}
        className="sr-only"
        onChange={(event) => void handleFiles(event.target.files)}
      />
    </section>
  );
}

function RequirementBadge({ required }: { required: boolean }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
        required
          ? "bg-speed-mint text-speed-primary-deep"
          : "bg-speed-bg text-speed-text-secondary"
      }`}
    >
      {required ? "Required" : "Optional"}
    </span>
  );
}

function FileSummary({
  file,
  uiState,
  progress,
  onPreview,
  onReplace,
  onRemove,
  hideReplace = false,
}: {
  file: StoredDocumentFile;
  uiState: DocumentUploadUiStatus;
  progress: number;
  onPreview: () => void;
  onReplace: () => void;
  onRemove: () => void;
  hideReplace?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-speed-border bg-speed-bg px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-speed-primary" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-speed-text">
            {file.fileName}
          </p>
          <p className="text-xs text-speed-text-secondary">
            {formatFileSize(file.fileSize)} ·{" "}
            {uiState === "uploaded"
              ? "Saved on this device"
              : uiState === "failed"
                ? "Failed"
                : `Processing ${progress}%`}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button
          type="button"
          onClick={onPreview}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-speed-border bg-speed-white px-3 text-xs font-medium text-speed-text hover:bg-speed-bg sm:justify-start"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden />
          Preview
        </button>
        {!hideReplace ? (
          <button
            type="button"
            onClick={onReplace}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-speed-border bg-speed-white px-3 text-xs font-medium text-speed-text hover:bg-speed-bg"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            Replace
          </button>
        ) : null}
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-speed-border bg-speed-white px-3 text-xs font-medium text-speed-text-secondary hover:text-speed-text"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
          Remove
        </button>
      </div>
    </div>
  );
}