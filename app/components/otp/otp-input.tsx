"use client";

import {
  useCallback,
  useId,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  error?: boolean;
  length?: number;
};

const DEFAULT_LENGTH = 6;

export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  error = false,
  length = DEFAULT_LENGTH,
}: OtpInputProps) {
  const groupId = useId();
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const digits = Array.from({ length }, (_, index) => value[index] ?? "");

  const focusInput = useCallback((index: number) => {
    const target = inputRefs.current[index];
    target?.focus();
    target?.select();
  }, []);

  const updateValue = useCallback(
    (nextDigits: string[]) => {
      const sanitized = nextDigits
        .map((digit) => digit.replace(/\D/g, "").slice(-1))
        .join("")
        .slice(0, length);
      onChange(sanitized);
      if (sanitized.length === length) {
        onComplete?.(sanitized);
      }
    },
    [length, onChange, onComplete],
  );

  function handleInput(index: number, inputValue: string) {
    const digit = inputValue.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    updateValue(next);
    if (digit && index < length - 1) {
      focusInput(index + 1);
    }
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = "";
        updateValue(next);
        return;
      }
      if (index > 0) {
        next[index - 1] = "";
        updateValue(next);
        focusInput(index - 1);
      }
      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusInput(index - 1);
      return;
    }

    if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      focusInput(index + 1);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;

    const next = Array.from({ length }, (_, index) => pasted[index] ?? "");
    updateValue(next);

    const lastFilledIndex = Math.min(pasted.length, length) - 1;
    if (lastFilledIndex >= 0) {
      focusInput(Math.min(lastFilledIndex, length - 1));
    }
  }

  return (
    <div
      role="group"
      aria-labelledby={`${groupId}-label`}
      className="flex w-full max-w-sm justify-center gap-1.5 sm:mx-auto sm:max-w-none sm:gap-2.5"
    >
      <span id={`${groupId}-label`} className="sr-only">
        Six digit verification code
      </span>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputRefs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          disabled={disabled}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={error}
          className={[
            "h-11 min-w-0 flex-1 basis-0 rounded-[10px] border bg-speed-white text-center text-base font-semibold tabular-nums text-speed-text transition-[border-color,box-shadow] duration-200 sm:h-14 sm:w-12 sm:min-w-[3rem] sm:flex-none sm:basis-auto sm:text-xl",
            "focus:border-speed-primary focus:outline-none focus:ring-[3px] focus:ring-speed-primary/12",
            error
              ? "border-speed-primary-deep/40 focus:border-speed-primary-deep focus:ring-speed-primary-deep/12"
              : "border-speed-border hover:border-speed-text-secondary/25",
            disabled ? "cursor-not-allowed opacity-60" : "",
          ].join(" ")}
          onChange={(event) => handleInput(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.currentTarget.select()}
        />
      ))}
    </div>
  );
}