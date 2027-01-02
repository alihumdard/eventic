"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Ban, CalendarX2, Loader2, Mail, Ticket, Wallet, X } from "lucide-react";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Dialog, FIELD } from "../list-ui";

/**
 * Cancelling an event (section 10): explains what happens, asks for the reason sent to buyers and a
 * confirmation, then calls `endpoint` (the organizer's own route, or the super admin's).
 */
export function CancelEventDialog({
  title,
  sold,
  endpoint,
  onClose,
  onDone,
}: {
  title: string;
  sold: number;
  endpoint: string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const t = useTranslations("dashboard.events.cancel");
  const locale = useLocale();
  const [reason, setReason] = useState("");
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = reason.trim().length >= 5 && sure && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ message?: string }>(endpoint, { method: "POST", locale, body: { reason: reason.trim() } });
      onDone(res.message ?? t("done"));
    } catch (err) {
      setError(err instanceof ApiError ? (Object.values(err.errors)[0]?.[0] ?? err.message) : err instanceof Error ? err.message : "");
      setBusy(false);
    }
  }

  const effects = [
    { icon: Ban, text: t("stop") },
    { icon: Ticket, text: t("void", { count: sold }) },
    ...(sold > 0 ? [{ icon: Mail, text: t("mail") }, { icon: Wallet, text: t("money") }] : []),
  ];

  return (
    <Dialog labelledBy="cancel-event-title" onClose={busy ? () => {} : onClose}>
      <form onSubmit={submit} className="p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-600">
            <CalendarX2 className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="cancel-event-title" className="font-display text-xl font-extrabold text-ink-900">
              {t("title")}
            </h2>
            <p className="mt-1 text-sm text-ink-600">{t("intro", { title })}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label={t("back")} className="-m-1 p-1 text-ink-400 hover:text-ink-700">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="mt-5 rounded-2xl bg-red-50/60 p-4 ring-1 ring-red-100">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-700">{t("effects")}</p>
          <ul className="mt-2.5 space-y-2 text-sm text-ink-700">
            {effects.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-2.5">
                <Icon className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <label className="mt-5 block">
          <span className="text-sm font-semibold text-ink-800">{t("reason")}</span>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={500}
            required
            className={cn(FIELD, "mt-1.5 h-auto resize-y py-2.5")}
          />
          <span className="mt-1 block text-xs text-ink-500">{t("reasonHint")}</span>
        </label>

        <label className="mt-4 flex items-start gap-2.5 text-sm text-ink-700">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="mt-0.5 size-4 accent-red-600" />
          {t("confirm")}
        </label>

        {error && <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={busy} className="h-11 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50">
            {t("back")}
          </button>
          <button
            type="submit"
            disabled={!ready}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {t("submit")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
