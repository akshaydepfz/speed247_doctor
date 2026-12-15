export function formLabelClassName() {
  return "mb-2 block text-[13px] font-medium tracking-tight text-speed-text";
}

export function formControlShellClassName(hasError?: boolean) {
  return [
    "flex min-h-12 items-center overflow-hidden rounded-[10px] border bg-speed-white transition-[border-color,box-shadow,background-color] duration-200",
    "hover:border-speed-text-secondary/25",
    "focus-within:border-speed-primary focus-within:bg-speed-white focus-within:ring-[3px] focus-within:ring-speed-primary/12",
    hasError
      ? "border-speed-primary-deep/40 focus-within:border-speed-primary-deep focus-within:ring-speed-primary-deep/12"
      : "border-speed-border",
  ].join(" ");
}

export function formInputClassName(options?: {
  withEndAdornment?: boolean;
}) {
  return [
    "h-12 w-full border-0 bg-transparent px-4 text-[15px] leading-none text-speed-text outline-none ring-0 placeholder:text-speed-text-secondary/50",
    "focus:outline-none focus:ring-0",
    options?.withEndAdornment ? "pr-2" : "",
  ].join(" ");
}

export function formErrorClassName() {
  return "mt-2 text-[13px] leading-snug text-speed-primary-deep";
}