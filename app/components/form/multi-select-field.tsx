"use client";

import { useId, useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  formControlShellClassName,
  formErrorClassName,
  formLabelClassName,
} from "./input-styles";

type MultiSelectFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  options: readonly string[];
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
  hint?: string;
  allowCustom?: boolean;
  customPlaceholder?: string;
  disabled?: boolean;
  className?: string;
};

export function MultiSelectField({
  id,
  label,
  required = false,
  placeholder = "Select options",
  options,
  value,
  onChange,
  error,
  hint,
  allowCustom = true,
  customPlaceholder = "Add custom entry",
  disabled = false,
  className = "",
}: MultiSelectFieldProps) {
  const customInputId = useId();
  const [customValue, setCustomValue] = useState("");
  const hasError = Boolean(error);

  const availableOptions = useMemo(
    () => options.filter((option) => !value.includes(option)),
    [options, value],
  );

  function addValue(entry: string) {
    const trimmed = entry.trim();
    if (!trimmed || value.includes(trimmed)) return;
    onChange([...value, trimmed]);
    setCustomValue("");
  }

  function removeValue(entry: string) {
    onChange(value.filter((item) => item !== entry));
  }

  return (
    <div className={className}>
      <label htmlFor={id} className={formLabelClassName()}>
        <span className="inline-flex items-center gap-1">
          {label}
          {required ? (
            <span className="text-[11px] font-normal text-speed-text-secondary">
              (required)
            </span>
          ) : null}
        </span>
      </label>

      {value.length > 0 ? (
        <ul className="mb-3 flex flex-wrap gap-2">
          {value.map((item) => (
            <li key={item}>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-speed-border bg-speed-white px-3 py-1 text-sm text-speed-text">
                {item}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeValue(item)}
                  className="rounded-full p-0.5 text-speed-text-secondary transition-colors hover:bg-speed-bg hover:text-speed-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary"
                  aria-label={`Remove ${item}`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className={formControlShellClassName(hasError)}>
        <select
          id={id}
          disabled={disabled || availableOptions.length === 0}
          defaultValue=""
          className="h-12 w-full cursor-pointer border-0 bg-transparent px-4 text-[15px] text-speed-text outline-none"
          onChange={(event) => {
            const selected = event.target.value;
            if (selected) addValue(selected);
            event.currentTarget.value = "";
          }}
        >
          <option value="" disabled>
            {availableOptions.length === 0 ? "All suggestions selected" : placeholder}
          </option>
          {availableOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      {allowCustom ? (
        <div className="mt-3 flex gap-2">
          <div className="flex-1">
            <label htmlFor={customInputId} className="sr-only">
              {customPlaceholder}
            </label>
            <div className={formControlShellClassName(false)}>
              <input
                id={customInputId}
                type="text"
                disabled={disabled}
                value={customValue}
                placeholder={customPlaceholder}
                className="h-12 w-full border-0 bg-transparent px-4 text-[15px] text-speed-text outline-none placeholder:text-speed-text-secondary/50"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addValue(customValue);
                  }
                }}
                onChange={(event) => setCustomValue(event.target.value)}
              />
            </div>
          </div>
          <button
            type="button"
            disabled={disabled || !customValue.trim()}
            onClick={() => addValue(customValue)}
            className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-[10px] border border-speed-border bg-speed-white px-4 text-sm font-medium text-speed-text transition-colors hover:bg-speed-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-speed-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add
          </button>
        </div>
      ) : null}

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