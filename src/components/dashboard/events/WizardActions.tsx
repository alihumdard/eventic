"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight, Loader2, Save } from "lucide-react";
import { cn } from "@/lib/cn";

/** Notice line and the three wizard buttons: back, save draft, next (the form's submit). */
export function WizardActions({
  onBack,
  backLabel,
  onSaveDraft,
  nextLabel,
  busy,
  notice,
}: {
  onBack: () => void;
  backLabel: string;
  onSaveDraft: () => void;
  nextLabel: string;
  busy: "draft" | "next" | null;
  notice: { ok: boolean; text: string } | null;
}) {
  const t = useTranslations("dashboard.wizard");
  return (
    <>
      {notice && (
        <p role={notice.ok ? "status" : "alert"} className={cn("rounded-xl px-4 py-3 text-sm font-medium", notice.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>
          {notice.text}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_auto_1fr]">
        <button
          type="button"
          onClick={onBack}
          disabled={!!busy}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white px-5 text-sm font-semibold text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-700 disabled:opacity-60"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {backLabel}
        </button>
        <button
          type="button"
          onClick={onSaveDraft}
          disabled={!!busy}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-brand-600 bg-white px-5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-60"
        >
          {busy === "draft" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
          {busy === "draft" ? t("saving") : t("saveDraft")}
        </button>
        <button
          type="submit"
          disabled={!!busy}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 px-6 text-sm font-semibold text-white shadow-[0_10px_24px_rgb(91_33_182/0.25)] transition hover:shadow-[0_14px_30px_rgb(91_33_182/0.32)] disabled:opacity-60"
        >
          {busy === "next" ? t("saving") : nextLabel}
          {busy === "next" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ArrowRight className="size-4" aria-hidden />}
        </button>
      </div>
    </>
  );
}
