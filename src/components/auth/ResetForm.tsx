"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, Check, CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole, LogIn, Mail, Save } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { authInput } from "./LoginForm";

const submitClass =
  "flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 text-base font-semibold text-white shadow-[0_10px_24px_rgb(91_33_182/0.28)] transition hover:from-brand-700 hover:to-purple-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-70";

/** Reset password → POST /auth/reset with the token and email from the emailed link. */
export function ResetForm({ token, email }: { token: string; email: string }) {
  const t = useTranslations("auth.reset");
  const tl = useTranslations("auth.login");
  const te = useTranslations("errors");
  const locale = useLocale();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [linkError, setLinkError] = useState<string | null>(token && email ? null : t("invalidLink"));
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (confirm && password !== confirm) {
      setErrors({ confirm: t("mismatch") });
      return;
    }
    setSending(true);
    setErrors({});
    try {
      const res = await api<{ message: string }>("/auth/reset", {
        method: "POST",
        locale,
        body: { token, email, password, password_confirmation: confirm },
      });
      setDone(res.message);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        // A bad or expired token comes back as an "email" error.
        if (err.errors.email) setLinkError(err.errors.email[0]);
        setErrors({ password: err.errors.password?.[0], confirm: err.errors.password_confirmation?.[0] });
      } else {
        setFormError(err instanceof ApiError ? err.message || te("generic") : te("network"));
      }
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-5 text-center" role="status">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-5 py-5">
          <CheckCircle2 className="mx-auto size-9 text-emerald-600" aria-hidden />
          <p className="mt-2 font-display text-lg font-extrabold text-ink-900">{t("doneTitle")}</p>
          <p className="mt-1 text-sm text-ink-700">{done}</p>
          <p className="mt-2 text-xs text-ink-500">{t("doneText")}</p>
        </div>
        <Link href="/auth/login" className={submitClass}>
          <LogIn className="size-5" aria-hidden />
          {t("goLogin")}
        </Link>
      </div>
    );
  }

  if (linkError) {
    return (
      <div className="space-y-5 text-center" role="alert">
        <div className="rounded-2xl border border-amber-100 bg-amber-50 px-5 py-5">
          <AlertTriangle className="mx-auto size-9 text-amber-600" aria-hidden />
          <p className="mt-2 text-sm font-semibold text-ink-900">{linkError}</p>
          {linkError !== t("invalidLink") && <p className="mt-1 text-xs text-ink-600">{t("invalidLink")}</p>}
        </div>
        <Link href={email ? `/auth/forgot?email=${encodeURIComponent(email)}` : "/auth/forgot"} className={submitClass}>
          <Mail className="size-5" aria-hidden />
          {t("newLink")}
        </Link>
      </div>
    );
  }

  const rules = [
    { ok: password.length >= 8, label: t("rules.length") },
    { ok: password.length > 0 && password === confirm, label: t("rules.match") },
  ];

  const eye = (
    <button
      type="button"
      onClick={() => setShow((s) => !s)}
      aria-label={show ? tl("hidePassword") : tl("showPassword")}
      aria-pressed={show}
      className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-ink-500 transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
    >
      {show ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
    </button>
  );

  const label = "mb-1.5 block text-left text-sm font-semibold text-ink-800";

  return (
    <form onSubmit={submit} noValidate className="space-y-4 text-left">
      {formError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </p>
      )}

      <div>
        <span className={label}>{t("email")}</span>
        <div className="flex h-11 items-center gap-3 rounded-xl bg-ink-50 px-4 text-sm text-ink-700">
          <Mail className="size-[18px] shrink-0 text-brand-600" aria-hidden />
          <span className="truncate">{email}</span>
        </div>
      </div>

      <div>
        <label htmlFor="reset-password" className={label}>
          {t("password")}
          <span className="text-brand-600" aria-hidden>
            {" "}*
          </span>
        </label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-600" aria-hidden />
          <input
            id="reset-password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((x) => ({ ...x, password: undefined }));
            }}
            placeholder={t("passwordPlaceholder")}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "reset-password-error" : undefined}
            className={cn(authInput, "pr-12", errors.password ? "border-red-300 bg-red-50/40" : "border-ink-200")}
          />
          {eye}
        </div>
        {errors.password && (
          <p id="reset-password-error" className="mt-1 text-xs font-medium text-red-600">
            {errors.password}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="reset-confirm" className={label}>
          {t("confirm")}
          <span className="text-brand-600" aria-hidden>
            {" "}*
          </span>
        </label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-600" aria-hidden />
          <input
            id="reset-confirm"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              if (errors.confirm) setErrors((x) => ({ ...x, confirm: undefined }));
            }}
            placeholder={t("confirmPlaceholder")}
            aria-invalid={!!errors.confirm}
            aria-describedby={errors.confirm ? "reset-confirm-error" : undefined}
            className={cn(authInput, errors.confirm ? "border-red-300 bg-red-50/40" : "border-ink-200")}
          />
        </div>
        {errors.confirm && (
          <p id="reset-confirm-error" className="mt-1 text-xs font-medium text-red-600">
            {errors.confirm}
          </p>
        )}
      </div>

      <ul className="space-y-1.5">
        {rules.map(({ ok, label: text }) => (
          <li key={text} className={cn("flex items-center gap-2 text-xs transition-colors", ok ? "text-emerald-700" : "text-ink-500")}>
            <span className={cn("grid size-4 place-items-center rounded-full", ok ? "bg-emerald-500 text-white" : "bg-ink-100")}>
              {ok && <Check className="size-3" strokeWidth={3} aria-hidden />}
            </span>
            {text}
          </li>
        ))}
      </ul>

      <button type="submit" disabled={sending} className={submitClass}>
        {sending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
        {sending ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
