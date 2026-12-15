import type { TextareaHTMLAttributes } from "react";
import {
  formControlShellClassName,
  formErrorClassName,
  formLabelClassName,
} from "./input-styles";

type TextareaFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  maxLength?: number;
  value?: string;
} & TextareaHTMLAttributes<HTMLTextAreaElement>;

export function TextareaField({
  id,
  label,
  required = false,
  error,
  hint,
  maxLength,
  value = "",
  className = "",
  ...textareaProps
}: TextareaFieldProps) {
  const hasError = Boolean(error);
  const count = value.length;

  return (
    <div className={className}>
      <div className="mb-2 flex items-end justify-between gap-3">
        <label htmlFor={id} className={formLabelClassName().replace("mb-2 ", "")}>
          <span className="inline-flex items-center gap-1">
            {label}
            {required ? (
              <span
                className="text-[11px] font-normal text-speed-text-secondary"
                aria-hidden
              >
                (required)
              </span>
            ) : null}
          </span>
        </label>
        {maxLength ? (
          <span className="text-xs tabular-nums text-speed-text-secondary">
            {count}/{maxLength}
          </span>
        ) : null}
      </div>
      <div
        className={`${formControlShellClassName(hasError)} items-stretch !min-h-0`}
      >
        <textarea
          id={id}
          aria-invalid={hasError}
          maxLength={maxLength}
          value={value}
          className="min-h-[132px] w-full resize-y border-0 bg-transparent px-4 py-3 text-[15px] leading-relaxed text-speed-text outline-none placeholder:text-speed-text-secondary/50 focus:outline-none focus:ring-0"
          {...textareaProps}
        />
      </div>
      {hint && !error ? (
        <p className="mt-2 text-xs text-speed-text-secondary">{hint}</p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className={formErrorClassName()}>
          {error}
        </p>
      ) : null}
    </div>
  );
}