"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Building2, CalendarPlus, CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole, Mail, Phone, Ticket, UserPlus, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api";
import { homeForRole, useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { authInput } from "./LoginForm";

type AccountType = "buyer" | "organizer";
type Field = "first" | "last" | "organization_name" | "email" | "phone" | "password" | "password_confirmation" | "terms";

const labelClass = "mb-1.5 block text-sm font-semibold text-ink-800";

function Required() {
  return (
    <span className="text-brand-600" aria-hidden>
      {" "}*
    </span>
  );
}

function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} className="mt-1 text-xs font-medium text-red-600">
      {text}
    </p>
  );
}

type InputProps = {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  required?: boolean;
  hint?: React.ReactNode;
  trailing?: React.ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement>;

function Input({ id, label, icon: Icon, error, required, hint, trailing, className, ...rest }: InputProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && <Required />}
        {hint}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-600" aria-hidden />
        <input
          id={id}
          required={required}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(authInput, trailing && "pr-12", error ? "border-red-300 bg-red-50/40" : "border-ink-200")}
          {...rest}
        />
        {trailing}
      </div>
      <FieldError id={`${id}-error`} text={error} />
    </div>
  );
}

/** Registration form → POST /auth/register (buyer or organizer), then on to the role's home. */
export function RegisterForm({ initialType = "buyer" }: { initialType?: AccountType }) {
  const t = useTranslations("auth.register");
  const tl = useTranslations("auth.login");
  const te = useTranslations("errors");
  const locale = useLocale();
  const { register } = useAuth();
  const router = useRouter();

  const [type, setType] = useState<AccountType>(initialType);
  const [v, setV] = useState({ first: "", last: "", organization_name: "", email: "", phone: "", password: "", password_confirmation: "" });
  const [terms, setTerms] = useState(false);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");

  function set(field: keyof typeof v, value: string) {
    setV((x) => ({ ...x, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    // Quick checks before calling the API; the API validates everything again.
    const local: Partial<Record<Field, string>> = {};
    if (v.password && v.password_confirmation && v.password !== v.password_confirmation) local.password_confirmation = t("mismatch");
    if (!terms) local.terms = t("termsRequired");
    if (Object.keys(local).length) {
      setErrors(local);
      return;
    }

    setState("sending");
    setErrors({});
    try {
      const user = await register({
        name: `${v.first.trim()} ${v.last.trim()}`.trim(),
        email: v.email.trim(),
        phone: v.phone.trim() || undefined,
        password: v.password,
        password_confirmation: v.password_confirmation,
        account_type: type,
        organization_name: type === "organizer" ? v.organization_name.trim() : undefined,
        terms,
      });
      setState("done");
      router.replace(homeForRole(user.role));
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        const e = err.errors;
        // The API has one "name" field; show its error under the first name.
        setErrors({
          first: e.name?.[0],
          organization_name: e.organization_name?.[0],
          email: e.email?.[0],
          phone: e.phone?.[0],
          password: e.password?.[0],
          password_confirmation: e.password_confirmation?.[0],
          terms: e.terms?.[0],
        });
      } else {
        setFormError(err instanceof ApiError ? err.message || te("generic") : te("network"));
      }
      setState("idle");
    }
  }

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

  const types: { key: AccountType; icon: LucideIcon }[] = [
    { key: "buyer", icon: Ticket },
    { key: "organizer", icon: CalendarPlus },
  ];

  return (
    <form onSubmit={submit} noValidate className="space-y-3" lang={locale}>
      {formError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {formError}
        </p>
      )}

      <fieldset>
        <legend className={labelClass}>{t("typeLabel")}</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {types.map(({ key, icon: Icon }) => {
            const active = type === key;
            return (
              <label
                key={key}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3 py-1.5 transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-100",
                  active ? "border-brand-500 bg-brand-50" : "border-ink-100 hover:border-brand-200",
                )}
              >
                <input type="radio" name="account_type" value={key} checked={active} onChange={() => setType(key)} className="sr-only" />
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", active ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-600")}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold leading-tight text-ink-900 sm:text-sm">{t(`types.${key}.title`)}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Input id="reg-first" label={t("firstName")} icon={UserRound} required autoComplete="given-name" value={v.first} onChange={(e) => set("first", e.target.value)} placeholder={t("firstNamePlaceholder")} error={errors.first} />
        <Input id="reg-last" label={t("lastName")} icon={UserRound} required autoComplete="family-name" value={v.last} onChange={(e) => set("last", e.target.value)} placeholder={t("lastNamePlaceholder")} error={errors.last} />
      </div>

      {type === "organizer" && (
        <div>
          <Input id="reg-org" label={t("organization")} icon={Building2} required autoComplete="organization" value={v.organization_name} onChange={(e) => set("organization_name", e.target.value)} placeholder={t("organizationPlaceholder")} error={errors.organization_name} />
          <p className="mt-1 text-xs text-ink-500">{t("organizerNote")}</p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Input id="reg-email" label={t("email")} icon={Mail} type="email" inputMode="email" required autoComplete="email" value={v.email} onChange={(e) => set("email", e.target.value)} placeholder={t("emailPlaceholder")} error={errors.email} />
        <Input
          id="reg-phone"
          label={t("phone")}
          hint={<span className="ml-1 font-normal text-ink-400">{t("phoneOptional")}</span>}
          icon={Phone}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={v.phone}
          onChange={(e) => set("phone", e.target.value)}
          placeholder={t("phonePlaceholder")}
          error={errors.phone}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input id="reg-password" label={t("password")} icon={LockKeyhole} type={show ? "text" : "password"} required autoComplete="new-password" value={v.password} onChange={(e) => set("password", e.target.value)} placeholder={t("passwordPlaceholder")} error={errors.password} trailing={eye} />
        <Input id="reg-confirm" label={t("confirm")} icon={LockKeyhole} type={show ? "text" : "password"} required autoComplete="new-password" value={v.password_confirmation} onChange={(e) => set("password_confirmation", e.target.value)} placeholder={t("confirmPlaceholder")} error={errors.password_confirmation} />
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink-700">
          <input
            type="checkbox"
            checked={terms}
            onChange={(e) => {
              setTerms(e.target.checked);
              if (errors.terms) setErrors((x) => ({ ...x, terms: undefined }));
            }}
            aria-invalid={!!errors.terms}
            aria-describedby={errors.terms ? "reg-terms-error" : undefined}
            className="mt-0.5 size-[18px] shrink-0 cursor-pointer rounded border-ink-300 accent-brand-600"
          />
          <span>
            {t.rich("terms", {
              terms: (c) => (
                <Link href="/legal/terms" target="_blank" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
                  {c}
                </Link>
              ),
              privacy: (c) => (
                <Link href="/legal/privacy" target="_blank" className="font-semibold text-brand-700 underline-offset-2 hover:underline">
                  {c}
                </Link>
              ),
            })}
          </span>
        </label>
        <FieldError id="reg-terms-error" text={errors.terms} />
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
          <UserPlus className="size-5" aria-hidden />
        )}
        {state === "sending" ? t("submitting") : state === "done" ? t("success") : t("submit")}
      </button>

      <p className="text-center text-sm text-ink-600">
        {t("haveAccount")}{" "}
        <Link href="/auth/login" className="font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800">
          {t("login")}
        </Link>
      </p>
    </form>
  );
}
