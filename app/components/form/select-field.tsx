import type { SelectHTMLAttributes } from "react";
import {
  formControlShellClassName,
  formErrorClassName,
  formLabelClassName,
} from "./input-styles";

type SelectOption = {
  value: string;
  label: string;
};

type SelectFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  placeholder?: string;
  options: readonly SelectOption[];
} & SelectHTMLAttributes<HTMLSelectElement>;

export function SelectField({
  id,
  label,
  required = false,
  error,
  hint,
  placeholder = "Select an option",
  options,
  className = "",
  ...selectProps
}: SelectFieldProps) {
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
        <select
          id={id}
          aria-invalid={hasError}
          className="h-12 w-full cursor-pointer border-0 bg-transparent px-4 text-[15px] text-speed-text outline-none focus:outline-none focus:ring-0"
          {...selectProps}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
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