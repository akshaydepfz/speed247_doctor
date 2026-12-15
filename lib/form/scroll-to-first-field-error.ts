import type { FieldErrors, FieldValues } from "react-hook-form";

export function scrollToFirstFieldError<T extends FieldValues>(
  errors: FieldErrors<T>,
  fieldOrder: Array<keyof T & string>,
): void {
  const firstKey = fieldOrder.find((key) => errors[key]);
  if (!firstKey) return;

  window.requestAnimationFrame(() => {
    document.getElementById(firstKey)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  });
}