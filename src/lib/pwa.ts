"use client";

// PWA install (section 14, week 5): service worker registration and the "Install the app" prompt.
// Chrome/Edge/Android fire beforeinstallprompt, which is kept here so any button can use it later.
// iPhone Safari has no prompt: the button shows the "Share, then Add to Home Screen" steps instead.

import { useSyncExternalStore } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

let started = false;
/** Called once from <PwaSetup/> in the root layout. */
export function startPwa() {
  if (started || typeof window === "undefined") return;
  started = true;

  // The inline script in the root layout catches a prompt fired before React loaded.
  const early = (window as Window & { __eventicInstall?: InstallPromptEvent }).__eventicInstall;
  if (early) deferred = early;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own button
    deferred = e as InstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    emit();
  });

  // Off in `next dev`: a worker there would cache hot-reload files. NEXT_PUBLIC_SW=1 forces it on.
  const enabled = process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_SW === "1";
  if (enabled && "serviceWorker" in navigator) {
    const register = () =>
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* private mode or blocked: the site works without it */
      });
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }
}

export type InstallState = "prompt" | "ios" | "none";

function standalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function iosSafari(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

function snapshot(): InstallState {
  if (installed || standalone()) return "none";
  if (deferred) return "prompt";
  return iosSafari() ? "ios" : "none";
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** What the install button can do on this device: "prompt" (native dialog), "ios" (show steps) or "none". */
export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, snapshot, () => "none");
}

/** Opens the browser's install dialog. Returns true when the user accepted. */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  await e.prompt();
  const { outcome } = await e.userChoice;
  emit();
  return outcome === "accepted";
}
