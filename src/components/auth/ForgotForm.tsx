"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, Mail, MailCheck, RotateCw, Send } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { authInput } from "./LoginForm";

const COOLDOWN = 60;

/**
 * Forgot password → POST /auth/forgot. The API answers the same way whether the address
 * exists or not (no account guessing), so the sent state shows its message as is.
 */
export function ForgotForm({ defaultEmail = "" }: { defaultEmail?: string }) {
  const t = useTranslations("auth.forgot");
  const te = useTranslations("errors");
  const locale = useLocale();
  const [email, setEmail] = useState(defaultEmail);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    setSending(true);
    setError(null);
    setFormError(null);
    try {
      const res = await api<{ message: string }>("/auth/forgot", { method: "POST", locale, body: { email: email.trim() } });
      setMessage(res.message);
      setSent(true);
      setWait(COOLDOWN);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setError(err.errors.email?.[0] ?? err.message);
      else setFormError(err instanceof ApiError ? err.message || te("generic") : te("network"));
    } finally {
      setSending(false);
    }
  }

  const loginLine = (
    <div className="flex items-center gap-3 text-sm text-ink-600">
      <span className="h-px flex-1 bg-ink-100" aria-hidden />
      <span className="text-center">
        {t("remember")}{" "}
        <Link href="/auth/login" className="font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800">
          {t("login")}
        </Link>
      </span>
      <span className="h-px flex-1 bg-ink-100" aria-hidden />
    </div>
  );

  if (sent) {
    return (
      <div className="space-y-5 text-center" role="status">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-5 py-5">
          <MailCheck className="mx-auto size-9 text-emerald-600" aria-hidden />
          <p className="mt-2 font-display text-lg font-extrabold text-ink-900">{t("sentTitle")}</p>
          <p className="mt-1 text-sm text-ink-700">{message}</p>
          <p className="mt-1 break-all text-sm font-semibold text-ink-900">{email.trim()}</p>
          <p className="mt-3 text-xs text-ink-500">{t("sentHint")}</p>
        </div>
        {formError && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {formError}
          </p>
        )}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => send()}
            disabled={wait > 0 || sending}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-brand-600 bg-white text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-600 hover:text-white disabled:cursor-not-allowed disabled:border-ink-200 disabled:text-ink-400 disabled:hover:bg-white"
          >
            {sending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RotateCw className="size-4" aria-hidden />}
            {wait > 0 ? t("resendIn", { seconds: wait }) : t("resend")}
          </button>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setMessage("");
              setWait(0);
            }}
            className="h-11 flex-1 rounded-xl text-sm font-semibold text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            {t("otherEmail")}
          </button>
        </div>
        {loginLine}
      </div>
    );
  }

  return (
    <form onSubmit={send} noValidate className="space-y-5">
      {formError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </p>
      )}
      <div>
        <label htmlFor="forgot-email" className="mb-1.5 block text-left text-sm font-semibold text-ink-800">
          {t("email")}
          <span className="text-brand-600" aria-hidden>
            {" "}*
          </span>
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-600" aria-hidden />
          <input
            id="forgot-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t("emailPlaceholder")}
            aria-invalid={!!error}
            aria-describedby={error ? "forgot-email-error" : undefined}
            className={cn(authInput, error ? "border-red-300 bg-red-50/40" : "border-ink-200")}
          />
        </div>
        {error && (
          <p id="forgot-email-error" className="mt-1.5 text-left text-xs font-medium text-red-600">
            {error}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={sending}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 text-base font-semibold text-white shadow-[0_10px_24px_rgb(91_33_182/0.28)] transition hover:from-brand-700 hover:to-purple-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {sending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Send className="size-5" aria-hidden />}
        {sending ? t("submitting") : t("submit")}
      </button>

      {loginLine}
    </form>
  );
}
