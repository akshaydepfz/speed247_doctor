"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  formControlShellClassName,
  formErrorClassName,
  formInputClassName,
  formLabelClassName,
} from "./input-styles";

type SearchableComboboxProps = {
  id: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  allowCustom?: boolean;
  disabled?: boolean;
  className?: string;
};

export function SearchableCombobox({
  id,
  label,
  required = false,
  placeholder = "Search or select",
  options,
  value,
  onChange,
  error,
  hint,
  allowCustom = true,
  disabled = false,
  className = "",
}: SearchableComboboxProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [...options];
    return options.filter((option) =>
      option.toLowerCase().includes(normalized),
    );
  }, [options, query]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  function commitValue(next: string) {
    onChange(next);
    setQuery(next);
    setOpen(false);
  }

  function handleBlur() {
    if (!allowCustom) return;
    const trimmed = query.trim();
    if (trimmed && trimmed !== value) {
      onChange(trimmed);
    }
  }

  const hasError = Boolean(error);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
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

      <div className={formControlShellClassName(hasError)}>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          disabled={disabled}
          placeholder={placeholder}
          value={query}
          className={formInputClassName({ withEndAdornment: true })}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={handleBlur}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          className="flex shrink-0 items-center pr-3 text-speed-text-secondary"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setOpen((current) => !current)}
          aria-label={`Toggle ${label} options`}
        >
          <ChevronDown className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {open && !disabled ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-[10px] border border-speed-border bg-speed-white py-1 shadow-[0_12px_30px_-16px_rgba(23,43,41,0.25)]"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-speed-text-secondary">
              {allowCustom
                ? "No matches. Use your typed value or edit the field."
                : "No matches found."}
            </li>
          ) : (
            filtered.map((option) => (
              <li key={option} role="option" aria-selected={option === value}>
                <button
                  type="button"
                  className="flex w-full px-3 py-2 text-left text-sm text-speed-text transition-colors hover:bg-speed-bg"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => commitValue(option)}
                >
                  {option}
                </button>
              </li>
            ))
          )}
        </ul>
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