"use client";

import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Lightbulb } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/* Shared pieces of the organizer list screens (28 bookings, 29 attendees). */

export type ListMeta = { current_page: number; last_page: number; total: number; from: number | null; to: number | null };

export const FIELD =
  "h-11 w-full rounded-xl border border-ink-200 bg-white px-3.5 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400 hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:bg-ink-50 disabled:text-ink-400";

export const DATE =
  "h-10 rounded-xl border border-ink-200 bg-white px-3 text-sm text-ink-900 outline-none transition-colors hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100";

/** "2 janv. 2027" and "11:27", in Niger time. */
export const dateTime = (iso: string, locale: string) => {
  const d = new Date(iso);
  const tag = locale === "en" ? "en-GB" : "fr-FR";
  return {
    date: new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Niamey" }).format(d),
    time: new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Niamey" }).format(d),
  };
};

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

export function Select({ label, value, onChange, disabled, children }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={cn(FIELD, "truncate pr-8")}>
        {children}
      </select>
    </label>
  );
}

const TONES = {
  brand: "bg-brand-50 text-brand-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  red: "bg-red-50 text-red-600",
};

export function Stat({ icon: Icon, tone, value, label, sub, hint, className }: { icon: LucideIcon; tone: keyof typeof TONES; value: string; label: string; sub?: string; hint?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100", className)} title={hint}>
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", TONES[tone])}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate font-display text-xl font-extrabold tabular-nums text-ink-900">{value}</p>
        <p className="text-xs leading-tight text-ink-500">
          {label}
          {sub && <span className="ml-1 tabular-nums text-ink-400">{sub}</span>}
        </p>
      </div>
    </div>
  );
}

export function BuyerCell({ name, line }: { name: string; line?: string | null }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700" aria-hidden>
        {initials(name)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink-900">{name}</p>
        {line && <p className="truncate text-xs text-ink-500">{line}</p>}
      </div>
    </div>
  );
}

function PageBtn({ label, on, disabled, onClick, children }: { label: string; on?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-current={on ? "page" : undefined}
      className={cn(
        "grid size-9 place-items-center rounded-lg text-sm font-semibold tabular-nums transition-colors disabled:opacity-40",
        on ? "bg-brand-600 text-white" : "text-ink-700 ring-1 ring-ink-200 hover:bg-brand-50 hover:text-brand-700",
      )}
    >
      {children}
    </button>
  );
}

/** "1–10 of 57" and the page buttons. Texts come from dashboard.list. */
export function Pagination({ meta, page, setPage, showing }: { meta: ListMeta; page: number; setPage: (n: number) => void; showing: string }) {
  const t = useTranslations("dashboard.list");
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 px-5 py-3.5 text-sm">
      <p className="text-ink-500">{showing}</p>
      {meta.last_page > 1 && (
        <div className="flex items-center gap-1.5">
          <PageBtn label={t("prev")} disabled={page <= 1} onClick={() => setPage(page - 1)}>
            <ChevronLeft className="size-4" aria-hidden />
          </PageBtn>
          {Array.from({ length: meta.last_page }, (_, i) => i + 1)
            .filter((n) => n === 1 || n === meta.last_page || Math.abs(n - page) <= 1)
            .map((n, i, arr) => (
              <span key={n} className="flex items-center gap-1.5">
                {i > 0 && n - arr[i - 1]! > 1 && <span className="px-1 text-ink-400">…</span>}
                <PageBtn label={t("page", { n })} on={n === page} onClick={() => setPage(n)}>
                  {n}
                </PageBtn>
              </span>
            ))}
          <PageBtn label={t("next")} disabled={page >= meta.last_page} onClick={() => setPage(page + 1)}>
            <ChevronRight className="size-4" aria-hidden />
          </PageBtn>
        </div>
      )}
    </div>
  );
}

export function Tips({ title, tips }: { title: string; tips: string[] }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-brand-50/70 p-5 ring-1 ring-brand-100 lg:flex-row lg:items-center lg:gap-6">
      <h2 className="flex shrink-0 items-center gap-2 font-display text-base font-extrabold text-brand-800">
        <Lightbulb className="size-5 text-amber-500" aria-hidden />
        {title}
      </h2>
      <ul className="grid flex-1 gap-2 text-sm text-ink-700 md:grid-cols-3">
        {tips.map((tip) => (
          <li key={tip} className="flex gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
            {tip}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Downloads a CSV export of the API with the signed-in token. Returns false on failure. */
export async function downloadCsv(url: string, token: string | null, locale: string, fileName: string): Promise<boolean> {
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token ?? ""}`, "X-Locale": locale } });
    if (!res.ok) return false;
    const href = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement("a"), { href, download: fileName });
    a.click();
    URL.revokeObjectURL(href);
    return true;
  } catch {
    return false;
  }
}

/** Centered dialog on desktop, bottom sheet on phones; Escape and the backdrop close it. */
export function Dialog({ labelledBy, onClose, children }: { labelledBy: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div className="relative max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">{children}</div>
    </div>
  );
}

export function Block({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl p-4 text-sm ring-1 ring-ink-100", className)}>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">{title}</h3>
      {children}
    </section>
  );
}
