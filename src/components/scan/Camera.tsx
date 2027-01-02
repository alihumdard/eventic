"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Camera as CameraIcon, CameraOff, Flashlight, ImageUp, Loader2, QrCode } from "lucide-react";
import type { Html5Qrcode } from "html5-qrcode";
import { cn } from "@/lib/cn";

const READER_ID = "eventic-qr-reader";

/**
 * Phone camera QR reader (html5-qrcode, section 4). The camera starts on a tap, as browsers ask for
 * permission only after a user gesture. The same code is not reported twice within 2.5 s.
 */
export function Camera({ onCode, paused }: { onCode: (raw: string) => void; paused: boolean }) {
  const t = useTranslations("dashboard.scan.camera");
  const reader = useRef<Html5Qrcode | null>(null);
  const last = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const cb = useRef(onCode);
  const pausedRef = useRef(paused);
  const [state, setState] = useState<"idle" | "starting" | "on" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [torch, setTorch] = useState<boolean | null>(null); // null: not supported
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    cb.current = onCode;
    pausedRef.current = paused;
  }, [onCode, paused]);

  const emit = (raw: string) => {
    const now = Date.now();
    if (pausedRef.current || (raw === last.current.code && now - last.current.at < 2500)) return;
    last.current = { code: raw, at: now };
    cb.current(raw);
  };

  async function instance(): Promise<Html5Qrcode> {
    if (!reader.current) {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
      reader.current = new Html5Qrcode(READER_ID, { formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE], verbose: false });
    }
    return reader.current;
  }

  async function start() {
    setState("starting");
    setError(null);
    try {
      const r = await instance();
      await r.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: (w, h) => ({ width: Math.floor(Math.min(w, h) * 0.7), height: Math.floor(Math.min(w, h) * 0.7) }), aspectRatio: 1 },
        (text) => emit(text),
        () => {},
      );
      setState("on");
      try {
        const caps = r.getRunningTrackCapabilities() as MediaTrackCapabilities & { torch?: boolean };
        setTorch(caps.torch ? false : null);
      } catch {
        setTorch(null);
      }
    } catch (e) {
      setState("error");
      const msg = String(e instanceof Error ? e.message : e);
      setError(/permission|notallowed/i.test(msg) ? t("denied") : /secure|https/i.test(msg) ? t("https") : t("failed"));
    }
  }

  async function stop() {
    try {
      if (reader.current?.isScanning) await reader.current.stop();
    } catch {
      /* already stopped */
    }
    setState("idle");
    setTorch(null);
  }

  async function toggleTorch() {
    if (torch === null || !reader.current) return;
    try {
      await reader.current.applyVideoConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      setTorch(null);
    }
  }

  async function fromFile(file: File) {
    setError(null);
    try {
      if (reader.current?.isScanning) await stop();
      const r = await instance();
      const text = await r.scanFile(file, false);
      last.current = { code: "", at: 0 };
      emit(text);
    } catch {
      setError(t("noQr"));
    }
  }

  useEffect(
    () => () => {
      const r = reader.current;
      if (r?.isScanning) r.stop().catch(() => {});
    },
    [],
  );

  return (
    <div>
      <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-2xl bg-ink-900">
        <div id={READER_ID} className="absolute inset-0 [&_video]:!h-full [&_video]:!w-full [&_video]:object-cover" />
        {state !== "on" && (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-brand-900 via-ink-900 to-brand-950 p-6 text-center text-white">
            <div>
              {state === "starting" ? <Loader2 className="mx-auto size-10 animate-spin text-brand-300" aria-hidden /> : <QrCode className="mx-auto size-14 text-brand-300" aria-hidden />}
              <p className="mt-3 text-sm text-white/80">{state === "starting" ? t("starting") : t("idle")}</p>
            </div>
          </div>
        )}
        {/* Aiming frame */}
        <div className="pointer-events-none absolute inset-[15%]" aria-hidden>
          <span className="absolute left-0 top-0 size-10 rounded-tl-2xl border-l-4 border-t-4 border-fuchsia-400" />
          <span className="absolute right-0 top-0 size-10 rounded-tr-2xl border-r-4 border-t-4 border-fuchsia-400" />
          <span className="absolute bottom-0 left-0 size-10 rounded-bl-2xl border-b-4 border-l-4 border-fuchsia-400" />
          <span className="absolute bottom-0 right-0 size-10 rounded-br-2xl border-b-4 border-r-4 border-fuchsia-400" />
          {state === "on" && <span className="absolute inset-x-2 top-1/2 h-0.5 animate-pulse rounded-full bg-fuchsia-400 shadow-[0_0_12px_2px] shadow-fuchsia-500" />}
        </div>
      </div>
      {error && (
        <p role="alert" className="mx-auto mt-3 max-w-md rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="mx-auto mt-4 flex max-w-md gap-2">
        <div className="grid flex-1 gap-2">
          {state === "on" ? (
            <button type="button" onClick={stop} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-ink-800 text-sm font-bold text-white hover:bg-ink-900">
              <CameraOff className="size-5" aria-hidden />
              {t("stop")}
            </button>
          ) : (
            <button type="button" onClick={start} disabled={state === "starting"} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
              <CameraIcon className="size-5" aria-hidden />
              {t("start")}
            </button>
          )}
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50">
            <ImageUp className="size-4" aria-hidden />
            {t("upload")}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) fromFile(f);
              e.target.value = "";
            }}
          />
        </div>
        {torch !== null && (
          <button
            type="button"
            onClick={toggleTorch}
            aria-pressed={torch}
            aria-label={t("torch")}
            className={cn("grid w-14 place-items-center rounded-xl ring-1", torch ? "bg-amber-100 text-amber-700 ring-amber-300" : "text-brand-700 ring-brand-300 hover:bg-brand-50")}
          >
            <Flashlight className="size-6" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
