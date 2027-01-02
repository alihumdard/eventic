"use client";

import { useEffect } from "react";
import { startPwa } from "@/lib/pwa";

/** Registers the service worker and starts listening for the install prompt (root layout). */
export function PwaSetup() {
  useEffect(() => startPwa(), []);
  return null;
}

/** Runs before React: keeps an install prompt fired during page load for the install button. */
export const EARLY_INSTALL_SCRIPT =
  "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__eventicInstall=e;});";
