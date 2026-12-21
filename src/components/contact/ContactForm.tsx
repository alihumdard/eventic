"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, ChevronDown, Mail, PenLine, Send, Tag, UserRound } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { CONTACT_SUBJECTS, type ContactSubject } from "@/lib/contact";


type Field = "name" | "email" | "subject" | "message";

const inputBase =
  "w-full rounded-xl border bg-ink-50 pl-11 pr-4 text-sm text-ink-800 outline-none transition-colors placeholder:text-ink-400 hover:bg-brand-50/50 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-100";

/** Contact form → POST /contact. Laravel validation errors are shown under each field. */
export function ContactForm({ defaultSubject }: { defaultSubject?: ContactSubject }) {
  const t = useTranslations("contact");
  const te = useTranslations("errors");
  const locale = useLocale();
  const [values, setValues] = useState({ name: "", email: "", subject: defaultSubject ?? "", message: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [doneText, setDoneText] = useState("");

  function set(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setFormError(null);
    setErrors({});
    try {
      const res = await api<{ message: string }>("/contact", {
        method: "POST",
        locale,
        body: {
          name: values.name,
          email: values.email,
          subject: t(`subjects.${values.subject as ContactSubject}`),
          message: values.message,
        },
      });
      setDoneText(res.message);
      setState("done");
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        const next: Partial<Record<Field, string>> = {};
        for (const f of ["name", "email", "subject", "message"] as Field[]) if (err.errors[f]) next[f] = err.errors[f][0];
        setErrors(next);
      } else {
        setFormError(err instanceof ApiError ? err.message || te("generic") : te("network"));
      }
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="flex flex-col items-center px-4 py-10 text-center" role="status">
        <span className="grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="size-9" aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-xl font-extrabold text-ink-900">{t("sentTitle")}</h3>
        <p className="mt-2 max-w-sm text-sm text-ink-600">{doneText}</p>
        <button
          type="button"
          onClick={() => {
            setValues({ name: "", email: "", subject: "", message: "" });
            setState("idle");
          }}
          className="mt-6 text-sm font-semibold text-brand-700 hover:underline"
        >
          {t("sendAnother")}
        </button>
      </div>
    );
  }

  const label = (text: string) => (
    <span className="mb-1.5 block text-sm font-semibold text-ink-900">
      {text} <span className="text-brand-600" aria-hidden>*</span>
    </span>
  );
  const fieldError = (f: Field) =>
    errors[f] && (
      <p id={`contact-${f}-error`} className="mt-1.5 text-xs font-medium text-red-600">
        {errors[f]}
      </p>
    );
  const border = (f: Field) => (errors[f] ? "border-red-400 bg-red-50/40" : "border-transparent");
  const aria = (f: Field) => ({ "aria-invalid": errors[f] ? true : undefined, "aria-describedby": errors[f] ? `contact-${f}-error` : undefined });

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <label className="block min-w-0">
        {label(t("name"))}
        <span className="relative block">
          <UserRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-brand-500" aria-hidden />
          <input
            required
            maxLength={120}
            autoComplete="name"
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder={t("namePh")}
            className={cn(inputBase, "h-12", border("name"))}
            {...aria("name")}
          />
        </span>
        {fieldError("name")}
      </label>

      <label className="block min-w-0">
        {label(t("emailLabel"))}
        <span className="relative block">
          <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-brand-500" aria-hidden />
          <input
            type="email"
            required
            maxLength={190}
            autoComplete="email"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder={t("emailPh")}
            className={cn(inputBase, "h-12", border("email"))}
            {...aria("email")}
          />
        </span>
        {fieldError("email")}
      </label>

      <label className="block min-w-0 sm:col-span-2">
        {label(t("subject"))}
        <span className="relative block">
          <Tag className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-brand-500" aria-hidden />
          <select
            required
            value={values.subject}
            onChange={(e) => set("subject", e.target.value)}
            className={cn(inputBase, "h-12 appearance-none pr-10", border("subject"), !values.subject && "text-ink-400")}
            {...aria("subject")}
          >
            <option value="" disabled>
              {t("subjectPh")}
            </option>
            {CONTACT_SUBJECTS.map((s) => (
              <option key={s} value={s} className="text-ink-800">
                {t(`subjects.${s}`)}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
        </span>
        {fieldError("subject")}
      </label>

      <label className="block min-w-0 sm:col-span-2">
        {label(t("message"))}
        <span className="relative block">
          <PenLine className="pointer-events-none absolute left-4 top-4 size-4 text-brand-500" aria-hidden />
          <textarea
            required
            rows={5}
            maxLength={5000}
            value={values.message}
            onChange={(e) => set("message", e.target.value)}
            placeholder={t("messagePh")}
            className={cn(inputBase, "min-h-32 resize-y py-3.5", border("message"))}
            {...aria("message")}
          />
        </span>
        {fieldError("message")}
      </label>

      {formError && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 sm:col-span-2" role="alert">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={state === "sending"}
        className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-fuchsia-600 text-[15px] font-semibold text-white shadow-[0_10px_24px_rgb(124_58_237/0.3)] transition hover:from-brand-700 hover:to-fuchsia-700 disabled:opacity-70 sm:col-span-2"
      >
        <Send className="size-4" aria-hidden />
        {state === "sending" ? t("sending") : t("send")}
      </button>
    </form>
  );
}
