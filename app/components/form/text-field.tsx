import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import {
  formControlShellClassName,
  formErrorClassName,
  formInputClassName,
  formLabelClassName,
} from "./input-styles";

type TextFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  inputClassName?: string;
  endAdornment?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>;

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    {
      id,
      label,
      required = false,
      error,
      hint,
      className = "",
      inputClassName = "",
      endAdornment,
      ...inputProps
    },
    ref,
  ) {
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
          <input
            ref={ref}
            id={id}
            aria-invalid={hasError}
            aria-describedby={
              [hasError ? `${id}-error` : null, hint ? `${id}-hint` : null]
                .filter(Boolean)
                .join(" ") || undefined
            }
            className={[
              formInputClassName({ withEndAdornment: Boolean(endAdornment) }),
              inputClassName,
            ].join(" ")}
            {...inputProps}
          />
          {endAdornment ? (
            <div className="flex shrink-0 items-center pr-1.5">
              {endAdornment}
            </div>
          ) : null}
        </div>
        {hint && !error ? (
          <p
            id={`${id}-hint`}
            className="mt-2 text-xs text-speed-text-secondary"
          >
            {hint}
          </p>
        ) : null}
        {error ? (
          <p id={`${id}-error`} role="alert" className={formErrorClassName()}>
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);