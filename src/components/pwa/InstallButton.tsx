"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { promptInstall, useInstallState } from "@/lib/pwa";

/**
 * "Install the app" (section 14, week 5). Hidden when the app is already installed or the browser
 * cannot install it. On iPhone it opens the two Safari steps, because iOS has no install dialog.
 * variant "bar": the dashboard top bar (tablet and desktop). variant "banner": a strip above the
 * dashboard content on phones, where the top bar has no room; it can be dismissed.
 * variant "footer": the public footer (dark background).
 */
const DISMISS_KEY = "eventic_install_dismissed";

export function InstallButton({ variant = "bar" }: { variant?: "bar" | "footer" | "banner" }) {
  const t = useTranslations("common.pwa");
  const state = useInstallState();
  const [steps, setSteps] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (variant === "banner") setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
  }, [variant]);

  useEffect(() => {
    if (!steps) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setSteps(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [steps]);

  if (state === "none") return null;
  if (variant === "banner" && dismissed) return null;

  const onClick = () => (state === "prompt" ? promptInstall() : setSteps((s) => !s));

  const panel = steps && (
    <div
      role="dialog"
      aria-label={t("iosTitle")}
      className={cn(
        "z-50 w-72 rounded-2xl border border-ink-100 bg-white p-4 text-left text-ink-700 shadow-xl",
        variant === "bar" ? "absolute right-0 top-12" : variant === "banner" ? "absolute left-0 top-full mt-2" : "absolute bottom-12 left-0",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-display text-sm font-bold text-ink-900">{t("iosTitle")}</p>
        <button type="button" onClick={() => setSteps(false)} aria-label={t("close")} className="-m-1 p-1 text-ink-400 hover:text-ink-700">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <ol className="mt-3 space-y-2.5 text-sm">
        <li className="flex items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
            <Share className="size-4" aria-hidden />
          </span>
          {t("iosStep1")}
        </li>
        <li className="flex items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
            <SquarePlus className="size-4" aria-hidden />
          </span>
          {t("iosStep2")}
        </li>
      </ol>
    </div>
  );

  if (variant === "banner") {
    return (
      <div ref={box} className="relative mb-4 sm:hidden">
        <div className="flex items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" className="size-10 shrink-0 rounded-xl bg-white p-1" />
          <p className="min-w-0 flex-1 text-xs leading-snug text-ink-600">
            <span className="block text-sm font-semibold text-ink-900">{t("install")}</span>
            {t("bannerText")}
          </p>
          <button type="button" onClick={onClick} className="shrink-0 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            {t("installShort")}
          </button>
          <button
            type="button"
            onClick={() => {
              window.localStorage.setItem(DISMISS_KEY, "1");
              setDismissed(true);
            }}
            aria-label={t("close")}
            className="-m-1 shrink-0 p-1 text-ink-400 hover:text-ink-700"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        {panel}
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div ref={box} className="relative mt-4">
        <button
          type="button"
          onClick={onClick}
          className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10"
        >
          <Download className="size-4" aria-hidden />
          {t("install")}
        </button>
        {panel}
      </div>
    );
  }

  return (
    <div ref={box} className="relative hidden sm:block">
      <button
        type="button"
        onClick={onClick}
        title={t("hint")}
        aria-label={t("install")}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-100 sm:px-3"
      >
        <Download className="size-[18px]" aria-hidden />
        <span className="hidden sm:inline">{t("installShort")}</span>
      </button>
      {panel}
    </div>
  );
}
