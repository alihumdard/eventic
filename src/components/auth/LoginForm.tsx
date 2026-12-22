"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole, LogIn, Mail } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api";
import { homeForRole, useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";

type Field = "email" | "password";

export const authInput =
  "h-11 w-full rounded-xl border bg-white pl-11 pr-4 text-sm text-ink-800 shadow-[0_1px_2px_rgb(16_24_40/0.05)] outline-none transition-colors placeholder:text-ink-400 hover:border-brand-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100";

/** Only same-site paths are accepted as ?next= targets. */
function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

/** Login form → POST /auth/login, then on to ?next= or the home of the user's role. */
export function LoginForm({ next }: { next?: string }) {
  const t = useTranslations("auth.login");
  const te = useTranslations("errors");
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setErrors({});
    setFormError(null);
    try {
      const user = await login(email.trim(), password, remember);
      setState("done");
      router.replace(safeNext(next) ?? homeForRole(user.role));
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setErrors({ email: err.errors.email?.[0], password: err.errors.password?.[0] });
      } else if (err instanceof ApiError && err.status === 429) {
        setFormError(err.message || te("generic"));
      } else {
        setFormError(err instanceof ApiError ? err.message || te("generic") : te("network"));
      }
      setState("idle");
    }
  }

  const label = "mb-1.5 block text-sm font-semibold text-ink-800";
  const required = (
    <span className="text-brand-600" aria-hidden>
      {" "}*
    </span>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {formError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </p>
      )}

      <div>
        <label htmlFor="login-email" className={label}>
          {t("email")}
          {required}
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-600" aria-hidden />
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((x) => ({ ...x, email: undefined }));
            }}
            placeholder={t("emailPlaceholder")}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            className={cn(authInput, errors.email ? "border-red-300 bg-red-50/40" : "border-ink-200")}
          />
        </div>
        {errors.email && (
          <p id="login-email-error" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.email}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="login-password" className={label}>
          {t("password")}
          {required}
        </label>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-600" aria-hidden />
          <input
            id="login-password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((x) => ({ ...x, password: undefined }));
            }}
            placeholder={t("passwordPlaceholder")}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "login-password-error" : undefined}
            className={cn(authInput, "pr-12", errors.password ? "border-red-300 bg-red-50/40" : "border-ink-200")}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? t("hidePassword") : t("showPassword")}
            aria-pressed={show}
            className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink-500 transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
          >
            {show ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
          </button>
        </div>
        {errors.password && (
          <p id="login-password-error" className="mt-1.5 text-xs font-medium text-red-600">
            {errors.password}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-700">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="size-[18px] cursor-pointer rounded border-ink-300 accent-brand-600"
          />
          {t("remember")}
        </label>
        <Link href="/auth/forgot" className="text-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline">
          {t("forgot")}
        </Link>
      </div>

      <button
        type="submit"
        disabled={state !== "idle"}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 text-base font-semibold text-white shadow-[0_10px_24px_rgb(91_33_182/0.28)] transition hover:from-brand-700 hover:to-purple-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {state === "sending" ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : state === "done" ? (
          <CheckCircle2 className="size-5" aria-hidden />
        ) : (
          <LogIn className="size-5" aria-hidden />
        )}
        {state === "sending" ? t("submitting") : state === "done" ? t("success") : t("submit")}
      </button>

      <p className="text-center text-sm text-ink-600">
        {t("noAccount")}{" "}
        <Link href="/auth/register" className="font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800">
          {t("createAccount")}
        </Link>
      </p>
    </form>
  );
}
