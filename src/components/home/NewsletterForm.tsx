"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/Button";

/**
 * Newsletter sign-up. There is no newsletter module in the spec yet, so the request is stored
 * as a contact message (POST /contact) that the team can export.
 */
export function NewsletterForm() {
  const t = useTranslations("home");
  const te = useTranslations("errors");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError(null);
    try {
      await api("/contact", {
        method: "POST",
        locale,
        body: { name: email, email, subject: "Newsletter", message: `Newsletter subscription (${locale})` },
      });
      setState("done");
    } catch (err) {
      setError(err instanceof ApiError ? (err.errors.email?.[0] ?? err.message) : te("network"));
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <p className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-3 text-sm font-medium text-white">
        <CheckCircle2 className="size-5 text-emerald-300" aria-hidden />
        {t("newsDone")}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="w-full">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">{t("newsPlaceholder")}</span>
          <Mail className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-brand-500" aria-hidden />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("newsPlaceholder")}
            className="h-12 w-full rounded-lg border-0 bg-white pl-11 pr-4 text-sm text-ink-800 outline-none placeholder:text-ink-400 focus:ring-2 focus:ring-brand-300"
          />
        </label>
        <Button type="submit" variant="white" size="lg" disabled={state === "sending"} className="h-12 text-brand-700">
          {t("newsButton")}
          <ArrowRight className="size-4" aria-hidden />
        </Button>
      </div>
      {error && <p className="mt-2 text-sm text-red-200">{error}</p>}
    </form>
  );
}
