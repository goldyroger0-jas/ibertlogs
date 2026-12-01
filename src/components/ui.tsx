import type { ReactNode, SelectHTMLAttributes } from "react";

export const controlClass =
  "control control-focus min-h-11 w-full rounded-md border border-line bg-card px-3 text-sm text-ink outline-none";

export function Field({
  label,
  hint,
  wide,
  children,
}: {
  label: string;
  hint?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-xs font-semibold uppercase tracking-widest text-muted">{label}</span>
      {children}
      {hint ? <span className="text-xs text-pretty text-muted">{hint}</span> : null}
    </label>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  wide,
  placeholder,
  type = "text",
  list,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  wide?: boolean;
  placeholder?: string;
  type?: string;
  list?: string;
  hint?: string;
}) {
  return (
    <Field label={label} wide={wide} hint={hint}>
      <input
        className={controlClass}
        type={type}
        value={value}
        placeholder={placeholder}
        list={list}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

export function AreaInput({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  hint?: string;
}) {
  return (
    <Field label={label} wide hint={hint}>
      <textarea
        className={`${controlClass} min-h-28 py-2`}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

export function SelectInput({
  label,
  value,
  onChange,
  options,
  allowEmpty,
  emptyLabel = "Select",
  wide,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  allowEmpty?: boolean;
  emptyLabel?: string;
  wide?: boolean;
}) {
  return (
    <Field label={label} wide={wide}>
      <select className={controlClass} value={value} onChange={(event) => onChange(event.target.value)}>
        {allowEmpty ? <option value="">{emptyLabel}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function NativeSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${controlClass} ${props.className ?? ""}`} />;
}

export function Button({
  children,
  variant = "primary",
  type = "button",
  disabled,
  onClick,
  className = "",
}: {
  children: ReactNode;
  variant?: "primary" | "line" | "ghost" | "danger";
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const styles = {
    primary: "bg-navy text-card hover:bg-navy/90",
    line: "border border-line bg-card text-ink hover:border-navy",
    ghost: "text-ink hover:bg-ink/5",
    danger: "text-rescue hover:bg-rescue-soft",
  }[variant];
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-md bg-rescue-soft px-3 py-2 text-sm text-rescue">
      {children}
    </p>
  );
}

export function EmptyNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-card px-4 py-8 text-center">
      <p className="font-serif text-xl text-ink">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-pretty text-muted">{children}</p>
    </div>
  );
}
