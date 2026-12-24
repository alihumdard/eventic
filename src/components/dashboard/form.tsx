// Small form kit for the dashboard screens: section cards, labelled fields with errors, input styles.
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export const inputCls = (invalid?: boolean) =>
  cn(
    "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400",
    "focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:bg-ink-50 disabled:text-ink-500",
    invalid ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-ink-200 hover:border-ink-300",
  );

export function FormSection({
  icon: Icon,
  title,
  sub,
  aside,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  sub?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100 sm:p-6", className)}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <Icon className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold leading-tight text-ink-900">{title}</h2>
            {sub && <p className="mt-0.5 text-sm text-ink-500">{sub}</p>}
          </div>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Field({
  id,
  label,
  required,
  optionalLabel,
  hint,
  error,
  counter,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  /** Shown after the label when the field is optional, e.g. "facultatif". */
  optionalLabel?: string;
  hint?: string;
  error?: string;
  counter?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-ink-800">
          {label}
          {required && (
            <span className="ml-0.5 text-red-600" aria-hidden>
              *
            </span>
          )}
          {!required && optionalLabel && <span className="ml-1.5 text-xs font-normal text-ink-400">({optionalLabel})</span>}
        </label>
        {counter && <span className="text-xs tabular-nums text-ink-400">{counter}</span>}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
