import { formControlShellClassName, formLabelClassName } from "./input-styles";

type ReadOnlyFieldProps = {
  id: string;
  label: string;
  value: string;
  hint?: string;
  className?: string;
};

export function ReadOnlyField({
  id,
  label,
  value,
  hint,
  className = "",
}: ReadOnlyFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className={formLabelClassName()}>
        {label}
      </label>
      <div className={formControlShellClassName(false)}>
        <input
          id={id}
          type="text"
          readOnly
          tabIndex={-1}
          value={value}
          className="h-12 w-full cursor-default border-0 bg-transparent px-4 text-[15px] text-speed-text-secondary outline-none"
        />
      </div>
      {hint ? (
        <p className="mt-2 text-xs text-speed-text-secondary">{hint}</p>
      ) : null}
    </div>
  );
}