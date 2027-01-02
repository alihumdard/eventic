"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  Ban,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  CloudDownload,
  Hash,
  History,
  Keyboard,
  Loader2,
  QrCode,
  RefreshCw,
  ScanLine,
  Settings2,
  ShieldCheck,
  Ticket,
  UserCheck,
  UserRound,
  WifiOff,
  XCircle,
} from "lucide-react";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FIELD, Tips, dateTime } from "@/components/dashboard/list-ui";
import { Camera } from "./Camera";
import { REFUSED, beep, offlineCheck, store } from "./scan-lib";
import type { Outcome, Queued, RecentScan, ScanEvent, ScanResult, ScanStats, Settings } from "./scan-lib";

/** Screen 34: QR scanner and ticket verification at the entrance (section 8.3). */
export function ScanScreen() {
  return (
    <DashboardShell role={["gate", "organizer"]}>
      <ScanBody />
    </DashboardShell>
  );
}

const TONE: Record<ScanResult, { box: string; icon: typeof CheckCircle2; iconCls: string }> = {
  valid: { box: "bg-emerald-50 ring-emerald-300", icon: CheckCircle2, iconCls: "bg-emerald-500 text-white" },
  verified: { box: "bg-sky-50 ring-sky-300", icon: ShieldCheck, iconCls: "bg-sky-500 text-white" },
  already_used: { box: "bg-amber-50 ring-amber-300", icon: AlertTriangle, iconCls: "bg-amber-500 text-white" },
  wrong_event: { box: "bg-red-50 ring-red-300", icon: XCircle, iconCls: "bg-red-500 text-white" },
  void: { box: "bg-red-50 ring-red-300", icon: XCircle, iconCls: "bg-red-500 text-white" },
  invalid: { box: "bg-red-50 ring-red-300", icon: XCircle, iconCls: "bg-red-500 text-white" },
};

function ScanBody() {
  const t = useTranslations("dashboard.scan");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const [events, setEvents] = useState<ScanEvent[] | null>(null);
  const [eventId, setEventId] = useState<number | null>(null);
  const [stats, setStats] = useState<ScanStats | null>(null);
  const [recent, setRecent] = useState<RecentScan[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"camera" | "manual">("camera");
  const [settings, setSettings] = useState<Settings>({ autoCheckIn: true, sound: true, details: true });
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(true);
  const [queue, setQueue] = useState<Queued[]>([]);
  const [manifestInfo, setManifestInfo] = useState<{ at: string; count: number } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    setSettings(store.settings());
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    const pick = (list: ScanEvent[]) => {
      setEvents(list);
      const saved = Number(window.localStorage.getItem("eventic_scan_event"));
      setEventId(list.find((e) => e.id === saved)?.id ?? list[0]?.id ?? null);
    };
    api<{ data: ScanEvent[] }>("/scan", { locale })
      .then((r) => {
        window.localStorage.setItem("eventic_scan_events", JSON.stringify(r.data));
        pick(r.data);
      })
      .catch((e) => {
        // Opened without network (installed app at the gate): use the last list.
        const cached = e instanceof ApiError ? null : (JSON.parse(window.localStorage.getItem("eventic_scan_events") ?? "null") as ScanEvent[] | null);
        if (cached) pick(cached);
        else setError(e instanceof Error ? e.message : td("retry"));
      });
  }, [locale, td]);

  const refresh = useCallback(async () => {
    if (!eventId) return;
    try {
      const r = await api<{ stats: ScanStats; recent: RecentScan[] }>(`/scan/${eventId}`, { locale });
      setStats(r.stats);
      setRecent(r.recent);
    } catch {
      /* offline: keep what is shown */
    }
  }, [eventId, locale]);

  useEffect(() => {
    if (!eventId) return;
    window.localStorage.setItem("eventic_scan_event", String(eventId));
    setOutcome(null);
    setQueue(store.queue(eventId));
    const m = store.manifest(eventId);
    setManifestInfo(m ? { at: m.generated_at, count: m.count } : null);
    refresh();
    const id = window.setInterval(refresh, 15000); // other gates scan too
    return () => window.clearInterval(id);
  }, [eventId, refresh]);

  const sync = useCallback(async () => {
    if (!eventId) return;
    const q = store.queue(eventId);
    if (!q.length) return;
    setSyncing(true);
    try {
      const r = await api<{ results: { result: ScanResult }[]; stats: ScanStats; recent: RecentScan[] }>("/scan/sync", {
        method: "POST",
        locale,
        body: { event_id: eventId, device_id: store.device(), scans: q.slice(0, 500) },
      });
      const rest = store.queue(eventId).slice(q.slice(0, 500).length);
      store.setQueue(eventId, rest);
      setQueue(rest);
      setStats(r.stats);
      setRecent(r.recent);
      const conflicts = r.results.filter((x) => x.result === "already_used").length;
      setNote(t("offline.synced", { count: r.results.length, conflicts }));
    } catch {
      setNote(t("offline.syncFailed"));
    } finally {
      setSyncing(false);
    }
  }, [eventId, locale, t]);

  // Upload the offline queue as soon as the connection is back.
  useEffect(() => {
    if (online && queue.length && !syncing) sync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, eventId]);

  async function downloadManifest() {
    if (!eventId) return;
    setNote(null);
    try {
      const r = await api<{ generated_at: string; tickets: [string, string, string | null, string | null, string | null][] }>(`/scan/${eventId}/manifest`, { locale });
      store.saveManifest(eventId, r.generated_at, r.tickets);
      setManifestInfo({ at: r.generated_at, count: r.tickets.length });
      setNote(t("offline.ready", { count: r.tickets.length }));
    } catch (e) {
      setNote(e instanceof Error ? e.message : t("offline.syncFailed"));
    }
  }

  const show = useCallback(
    (o: Outcome) => {
      setOutcome(o);
      if (settings.sound) beep(o.result === "valid" || o.result === "verified");
      setRecent((r) =>
        [
          { id: `local-${Date.now()}`, result: o.result, holder: o.ticket?.holder_name ?? null, category: o.ticket?.category ?? null, code: o.ticket?.code ?? null, by: null, offline: !!o.offline, scanned_at: o.scanned_at },
          ...r,
        ].slice(0, 10),
      );
    },
    [settings.sound],
  );

  const check = useCallback(
    async (raw: string, checkIn = settings.autoCheckIn) => {
      if (!eventId || busyRef.current || !raw.trim()) return;
      busyRef.current = true;
      setBusy(true);
      setNote(null);
      try {
        const r = await api<Omit<Outcome, "raw"> & { stats: ScanStats }>("/scan/validate", {
          method: "POST",
          locale,
          body: { event_id: eventId, code: raw, check_in: checkIn, device_id: store.device() },
        });
        setStats(r.stats);
        show({ ...r, raw });
      } catch (e) {
        if (e instanceof ApiError) {
          setError(e.message);
        } else {
          // No connection: check against the downloaded list and queue the scan.
          const o = await offlineCheck(eventId, raw);
          if (o) {
            setQueue(store.queue(eventId));
            show(o);
          } else setError(t("offline.noList"));
        }
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [eventId, locale, settings.autoCheckIn, show, t],
  );

  const saveSettings = (s: Settings) => {
    setSettings(s);
    store.saveSettings(s);
  };

  const event = events?.find((e) => e.id === eventId) ?? null;
  const pct = (n: number) => (stats && stats.tickets ? Math.round((n / stats.tickets) * 1000) / 10 : 0);
  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-5 py-6 text-white sm:px-8 sm:py-7">
        <Image src="/images/event-hero-concert.jpg" alt="" fill priority sizes="(min-width: 1024px) 75vw, 100vw" className="-z-10 object-cover object-[70%_center] opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-30% via-brand-950/80 to-brand-900/30" aria-hidden />
        <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">
          {t("titleA")} <span className="text-fuchsia-300">{t("titleB")}</span>
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">{t("sub")}</p>
      </section>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          {error}
          <button type="button" onClick={() => setError(null)} className="font-semibold underline">
            {t("dismiss")}
          </button>
        </div>
      )}

      {events?.find((e) => e.id === eventId)?.cancelled && (
        <div role="alert" className="flex items-center gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200">
          <Ban className="size-5 shrink-0" aria-hidden />
          {t("cancelledEvent")}
        </div>
      )}

      {!online && (
        <div className="flex items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <WifiOff className="size-5 shrink-0" aria-hidden />
          {manifestInfo ? t("offline.banner") : t("offline.bannerNoList")}
        </div>
      )}

      {!events ? (
        <div className="grid h-48 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
          <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl bg-white px-5 py-10 text-center shadow-sm ring-1 ring-ink-100">
          <ScanLine className="mx-auto size-10 text-brand-300" aria-hidden />
          <p className="mt-3 font-semibold text-ink-900">{t("noneTitle")}</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-ink-500">{t("noneText")}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Kpi icon={Ticket} tone="bg-brand-50 text-brand-600" value={stats ? nf(stats.tickets) : "—"} label={t("stats.tickets")} />
            <Kpi icon={UserCheck} tone="bg-emerald-50 text-emerald-600" value={stats ? nf(stats.checked_in) : "—"} label={t("stats.checkedIn")} sub={stats ? `${pct(stats.checked_in)} %` : undefined} />
            <Kpi icon={History} tone="bg-amber-50 text-amber-600" value={stats ? nf(stats.pending) : "—"} label={t("stats.pending")} sub={stats ? `${pct(stats.pending)} %` : undefined} />
            <Kpi icon={XCircle} tone="bg-red-50 text-red-600" value={stats ? nf(stats.refused) : "—"} label={t("stats.refused")} />
          </div>

          {/* Phones: event, scanner, result, then settings. Desktop: settings under the event, on the left. */}
          <div className="grid items-start gap-6 lg:grid-cols-2 xl:grid-cols-[20rem_minmax(0,1fr)_minmax(0,1fr)]">
              <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100 lg:col-start-1 lg:row-start-1">
                <h2 className="mb-3 flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
                  <CalendarDays className="size-5 text-brand-600" aria-hidden />
                  {t("event")}
                </h2>
                <select value={eventId ?? ""} onChange={(e) => setEventId(Number(e.target.value))} className={FIELD} aria-label={t("event")}>
                  {events.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.title}
                    </option>
                  ))}
                </select>
                {event && (
                  <p className="mt-2 text-xs text-ink-500">
                    {event.starts_at ? `${dateTime(event.starts_at, locale).date} · ${dateTime(event.starts_at, locale).time}` : "—"}
                    {event.venue ? ` · ${event.venue}` : ""}
                  </p>
                )}
                <h3 className="mb-2 mt-5 text-sm font-semibold text-ink-800">{t("mode.title")}</h3>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("mode.title")}>
                  {(["camera", "manual"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={mode === m}
                      onClick={() => setMode(m)}
                      className={cn(
                        "flex h-16 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold ring-1",
                        mode === m ? "bg-brand-600 text-white ring-brand-600" : "text-ink-700 ring-ink-200 hover:bg-ink-50",
                      )}
                    >
                      {m === "camera" ? <QrCode className="size-5" aria-hidden /> : <Keyboard className="size-5" aria-hidden />}
                      {t(`mode.${m}`)}
                    </button>
                  ))}
                </div>
              </section>

              <div className="order-last grid gap-6 sm:grid-cols-2 lg:col-span-2 xl:order-none xl:col-span-1 xl:col-start-1 xl:row-start-2 xl:grid-cols-1">
                <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
                  <h2 className="mb-3 flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
                    <Settings2 className="size-5 text-brand-600" aria-hidden />
                    {t("settings.title")}
                  </h2>
                  {(["autoCheckIn", "sound", "details"] as const).map((k) => (
                    <label key={k} className="flex cursor-pointer items-center justify-between gap-3 py-2">
                      <span className="text-sm text-ink-700">{t(`settings.${k}`)}</span>
                      <input type="checkbox" role="switch" checked={settings[k]} onChange={(e) => saveSettings({ ...settings, [k]: e.target.checked })} className="peer sr-only" />
                      <span className="relative h-6 w-11 shrink-0 rounded-full bg-ink-200 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400" aria-hidden />
                    </label>
                  ))}
                  <p className="mt-1 text-xs text-ink-500">{t("settings.single")}</p>
                </section>

                <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
                  <h2 className="mb-1 flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
                    <WifiOff className="size-5 text-brand-600" aria-hidden />
                    {t("offline.title")}
                  </h2>
                  <p className="text-xs text-ink-500">
                    {manifestInfo ? t("offline.have", { count: manifestInfo.count, time: dateTime(manifestInfo.at, locale).time }) : t("offline.none")}
                  </p>
                  <button type="button" onClick={downloadManifest} disabled={!online} className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-brand-700 ring-1 ring-brand-300 hover:bg-brand-50 disabled:opacity-50">
                    <CloudDownload className="size-4" aria-hidden />
                    {manifestInfo ? t("offline.update") : t("offline.download")}
                  </button>
                  {queue.length > 0 && (
                    <button type="button" onClick={sync} disabled={!online || syncing} className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60">
                      <RefreshCw className={cn("size-4", syncing && "animate-spin")} aria-hidden />
                      {t("offline.sync", { count: queue.length })}
                    </button>
                  )}
                  {note && <p className="mt-2 text-xs font-medium text-ink-700">{note}</p>}
                </section>
              </div>

            {/* Scanner */}
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100 lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:row-span-2">
              <h2 className="mb-4 flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
                {mode === "camera" ? <QrCode className="size-5 text-brand-600" aria-hidden /> : <Keyboard className="size-5 text-brand-600" aria-hidden />}
                {mode === "camera" ? t("scanTitle") : t("manual.title")}
              </h2>
              {mode === "camera" ? <Camera onCode={(raw) => check(raw)} paused={busy} /> : <ManualEntry busy={busy} onSubmit={(c) => check(c)} />}
            </section>

            {/* Result + recent */}
            <div className="space-y-6 lg:col-start-1 lg:row-start-2 xl:col-start-3 xl:row-span-2 xl:row-start-1">
              <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100" aria-live="polite">
                <h2 className="mb-4 flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
                  <ShieldCheck className="size-5 text-brand-600" aria-hidden />
                  {t("result.title")}
                </h2>
                {busy ? (
                  <div className="grid h-40 place-items-center rounded-2xl bg-ink-50">
                    <Loader2 className="size-7 animate-spin text-brand-500" aria-hidden />
                  </div>
                ) : outcome ? (
                  <ResultCard outcome={outcome} details={settings.details} onCheckIn={() => check(outcome.raw, true)} />
                ) : (
                  <div className="grid h-40 place-items-center rounded-2xl bg-ink-50 px-6 text-center text-sm text-ink-500">{t("result.empty")}</div>
                )}
              </section>

              <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
                <h2 className="flex items-center gap-2 border-b border-ink-100 px-5 py-4 font-display text-base font-extrabold text-ink-900">
                  <History className="size-5 text-brand-600" aria-hidden />
                  {t("recent.title")}
                </h2>
                {recent.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-ink-500">{t("recent.empty")}</p>
                ) : (
                  <ul className="divide-y divide-ink-100">
                    {recent.map((s) => {
                      const ok = s.result === "valid" || s.result === "verified";
                      return (
                        <li key={s.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                          {ok ? <CheckCircle2 className="size-5 shrink-0 text-emerald-500" aria-hidden /> : s.result === "already_used" ? <CircleAlert className="size-5 shrink-0 text-amber-500" aria-hidden /> : <XCircle className="size-5 shrink-0 text-red-500" aria-hidden />}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-ink-900">{s.holder ?? t("recent.unknown")}</p>
                            <p className="truncate text-xs text-ink-500">
                              {REFUSED.includes(s.result) || s.result === "verified" ? t(`results.${s.result}.short`) : (s.category ?? "")}
                              {s.offline ? ` · ${t("recent.offline")}` : ""}
                            </p>
                          </div>
                          <span className="shrink-0 tabular-nums text-xs text-ink-500">{dateTime(s.scanned_at, locale).time}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </>
      )}

      <Tips title={t("tips.title")} tips={[t("tips.a"), t("tips.b"), t("tips.c"), t("tips.d")]} />
    </div>
  );
}

function Kpi({ icon: Icon, tone, value, label, sub }: { icon: typeof Ticket; tone: string; value: string; label: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-ink-100 sm:p-4">
      <span className={cn("hidden size-11 shrink-0 place-items-center rounded-xl sm:grid", tone)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="whitespace-nowrap font-display text-xl font-extrabold tabular-nums text-ink-900">{value}</p>
        <p className="text-xs leading-tight text-ink-500">
          {label}
          {sub && <span className="ml-1 tabular-nums text-ink-400">({sub})</span>}
        </p>
      </div>
    </div>
  );
}

function ManualEntry({ busy, onSubmit }: { busy: boolean; onSubmit: (code: string) => void }) {
  const t = useTranslations("dashboard.scan.manual");
  const [code, setCode] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) onSubmit(code);
        setCode("");
      }}
      className="mx-auto max-w-md"
    >
      <p className="text-sm text-ink-600">{t("hint")}</p>
      <label className="mt-4 block">
        <span className="mb-1 block text-sm font-semibold text-ink-800">{t("label")}</span>
        <div className="relative">
          <Hash className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-400" aria-hidden />
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={24}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="ABCDE23456"
            className={cn(FIELD, "h-14 pl-11 font-mono text-xl tracking-[0.2em]")}
            autoFocus
          />
        </div>
      </label>
      <button type="submit" disabled={busy || !code.trim()} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-ink-200 disabled:text-ink-500">
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ShieldCheck className="size-5" aria-hidden />}
        {t("go")}
      </button>
    </form>
  );
}

function ResultCard({ outcome, details, onCheckIn }: { outcome: Outcome; details: boolean; onCheckIn: () => void }) {
  const t = useTranslations("dashboard.scan");
  const locale = useLocale();
  const tone = TONE[outcome.result];
  const Icon = tone.icon;
  const tk = outcome.ticket;
  const when = dateTime(outcome.scanned_at, locale);
  return (
    <div className={cn("rounded-2xl p-4 ring-2", tone.box)}>
      <div className="flex items-start gap-3">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", tone.iconCls)}>
          <Icon className="size-7" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-extrabold text-ink-900">{t(`results.${outcome.result}.title`)}</p>
          <p className="text-sm text-ink-700">{t(`results.${outcome.result}.text`)}</p>
        </div>
        <span className="shrink-0 text-right text-xs tabular-nums text-ink-600">
          {when.date}
          <br />
          {when.time}
        </span>
      </div>
      {outcome.offline && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
          <WifiOff className="size-3.5" aria-hidden />
          {t("result.offline")}
        </p>
      )}
      {tk && details && (
        <dl className="mt-4 space-y-1.5 rounded-xl bg-white/70 p-3 text-sm">
          <Row icon={UserRound} label={t("result.holder")} value={tk.holder_name ?? "—"} />
          <Row icon={Ticket} label={t("result.category")} value={[tk.category, tk.seat_no].filter(Boolean).join(" · ") || "—"} />
          {tk.order && <Row icon={Hash} label={t("result.order")} value={tk.order} />}
          <Row icon={QrCode} label={t("result.code")} value={tk.code} mono />
          {outcome.result === "already_used" && tk.checked_in_at && (
            <Row icon={History} label={t("result.usedAt")} value={`${dateTime(tk.checked_in_at, locale).date} · ${dateTime(tk.checked_in_at, locale).time}${tk.checked_in_by ? ` · ${tk.checked_in_by}` : ""}`} />
          )}
        </dl>
      )}
      {outcome.result === "verified" && (
        <button type="button" onClick={onCheckIn} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700">
          <UserCheck className="size-5" aria-hidden />
          {t("result.checkIn")}
        </button>
      )}
    </div>
  );
}

function Row({ icon: Icon, label, value, mono }: { icon: typeof Ticket; label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-4 shrink-0 text-ink-400" aria-hidden />
      <dt className="w-24 shrink-0 text-ink-500">{label}</dt>
      <dd className={cn("min-w-0 break-words font-medium text-ink-900", mono && "font-mono tracking-wider")}>{value}</dd>
    </div>
  );
}
