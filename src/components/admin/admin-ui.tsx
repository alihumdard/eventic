"use client";

import Image from "next/image";
import { cn } from "@/lib/cn";

/** Page banner shared by the super admin screens (same look as the organizer screens). */
export function AdminHero({ a, b, sub, children }: { a: string; b: string; sub: string; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-5 py-6 text-white sm:px-8 sm:py-7">
      <Image src="/images/event-hero-concert.jpg" alt="" fill priority sizes="(min-width: 1024px) 75vw, 100vw" className="-z-10 object-cover object-[70%_center] opacity-70" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-30% via-brand-950/80 to-brand-900/30" aria-hidden />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">
            {a} <span className="text-fuchsia-300">{b}</span>
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{sub}</p>
        </div>
        {children}
      </div>
    </section>
  );
}

const PILL: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  requested: "bg-amber-50 text-amber-700 ring-amber-200",
  verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  approved: "bg-sky-50 text-sky-700 ring-sky-200",
  suspended: "bg-red-50 text-red-700 ring-red-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  draft: "bg-amber-50 text-amber-700 ring-amber-200",
  ended: "bg-ink-100 text-ink-600 ring-ink-200",
  cancelled: "bg-ink-100 text-ink-600 ring-ink-200",
};

export function Pill({ status, children }: { status: string; children: React.ReactNode }) {
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", PILL[status] ?? PILL.cancelled)}>{children}</span>;
}

export function Card({ title, icon: Icon, action, children, className }: { title: string; icon?: React.ComponentType<{ className?: string }>; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100", className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
          {Icon && <Icon className="size-5 text-brand-600" aria-hidden />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
