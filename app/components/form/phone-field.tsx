import type { InputHTMLAttributes } from "react";
import {
  formControlShellClassName,
  formErrorClassName,
  formInputClassName,
  formLabelClassName,
} from "./input-styles";

type PhoneFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  countryCode?: string;
} & InputHTMLAttributes<HTMLInputElement>;

export function PhoneField({
  id,
  label,
  required = false,
  error,
  countryCode = "+91",
  className = "",
  ...inputProps
}: PhoneFieldProps) {
  const hasError = Boolean(error);

  return (
    <div className={className}>
      <label htmlFor={id} className={formLabelClassName()}>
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
      <div className={formControlShellClassName(hasError)}>
        <span
          className="flex h-12 shrink-0 items-center border-r border-speed-border bg-speed-bg/80 px-3.5 text-sm font-medium tabular-nums text-speed-text-secondary"
          aria-hidden
        >
          {countryCode}
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          aria-invalid={hasError}
          aria-describedby={error ? `${id}-error` : undefined}
          className={formInputClassName()}
          {...inputProps}
        />
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className={formErrorClassName()}>
          {error}
        </p>
      ) : null}
    </div>
  );
}