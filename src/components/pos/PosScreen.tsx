"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Printer,
  Receipt,
  ShoppingCart,
  Smartphone,
  Store,
  Ticket,
  Trash2,
  UserCheck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { formatFcfa } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Dialog, FIELD, Tips, dateTime } from "@/components/dashboard/list-ui";
import { PROVIDER_LABEL, openPdf } from "./pos-lib";
import type { PosEvent, PosOrder, PosSession, PosState } from "./pos-lib";

/** Screen 33: box office. Open a till on an assigned event, sell, take cash or mobile money, print. */
export function PosScreen() {
  return (
    <DashboardShell role={["box_office", "organizer"]}>
      <PosBody />
    </DashboardShell>
  );
}

function Hero() {
  const t = useTranslations("dashboard.pos");
  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-brand-950 px-5 py-6 text-white sm:px-8 sm:py-7">
      <Image
        src="/images/event-hero-concert.jpg"
        alt=""
        fill
        priority
        sizes="(min-width: 1024px) 75vw, 100vw"
        className="-z-10 object-cover object-[70%_center] opacity-70"
      />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950 from-30% via-brand-950/80 to-brand-900/30"
        aria-hidden
      />
      <h1 className="font-display text-[26px] font-extrabold leading-tight sm:text-4xl">
        {t("titleA")} <span className="text-fuchsia-300">{t("titleB")}</span>
      </h1>
      <p className="mt-1.5 max-w-xl text-sm text-white/85 sm:text-base">
        {t("sub")}
      </p>
    </section>
  );
}

function PosBody() {
  const t = useTranslations("dashboard.pos");
  const td = useTranslations("dashboard");
  const locale = useLocale();
  const [state, setState] = useState<PosState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setState(await api<PosState>("/pos", { locale }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : td("retry"));
    }
  }, [locale, td]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <Hero />
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200"
        >
          {error}
          <button
            type="button"
            onClick={load}
            className="font-semibold underline"
          >
            {td("retry")}
          </button>
        </div>
      )}
      {!state ? (
        <div className="grid h-48 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
          <Loader2 className="size-6 animate-spin text-brand-500" aria-hidden />
        </div>
      ) : state.session ? (
        <Till state={state} session={state.session} reload={load} />
      ) : (
        <OpenTill events={state.events} onOpened={load} />
      )}
      <Tips
        title={t("tips.title")}
        tips={[t("tips.a"), t("tips.b"), t("tips.c")]}
      />
    </div>
  );
}

// ---- Open a till ---------------------------------------------------------------------------------

function EventThumb({
  event,
  className,
}: {
  event: PosEvent;
  className?: string;
}) {
  const cat = categoryStyle(event.category);
  return (
    <span
      className={cn(
        "relative shrink-0 overflow-hidden rounded-lg bg-gradient-to-br",
        cat.bg,
        className,
      )}
    >
      {event.poster_url ? (
        <Image
          src={event.poster_url}
          alt=""
          fill
          sizes="96px"
          className="object-cover"
          unoptimized
        />
      ) : cat.image ? (
        <Image
          src={cat.image}
          alt=""
          fill
          sizes="96px"
          className="object-cover opacity-70"
        />
      ) : null}
    </span>
  );
}

function OpenTill({
  events,
  onOpened,
}: {
  events: PosEvent[];
  onOpened: () => void;
}) {
  const t = useTranslations("dashboard.pos");
  const locale = useLocale();
  const [picked, setPicked] = useState<number | null>(events[0]?.id ?? null);
  const [float, setFloat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      await api("/pos/session", {
        method: "POST",
        locale,
        body: {
          event_id: picked,
          opening_float: Number(float.replace(/\s/g, "")) || 0,
        },
      });
      onOpened();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error"));
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
        <h2 className="font-display text-lg font-extrabold text-ink-900">
          {t("open.title")}
        </h2>
        <p className="mt-1 text-sm text-ink-500">{t("open.sub")}</p>
        {events.length === 0 ? (
          <div className="mt-5 rounded-xl bg-ink-50 px-5 py-10 text-center">
            <Store className="mx-auto size-10 text-brand-300" aria-hidden />
            <p className="mt-3 font-semibold text-ink-900">
              {t("open.noneTitle")}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink-500">
              {t("open.noneText")}
            </p>
          </div>
        ) : (
          <ul
            className="mt-5 grid gap-3 md:grid-cols-2"
            role="radiogroup"
            aria-label={t("open.event")}
          >
            {events.map((e) => {
              const d = e.starts_at ? dateTime(e.starts_at, locale) : null;
              const left = e.categories.reduce((a, c) => a + c.left, 0);
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={picked === e.id}
                    onClick={() => setPicked(e.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 transition-colors",
                      picked === e.id
                        ? "bg-brand-50 ring-2 ring-brand-500"
                        : "ring-ink-200 hover:bg-ink-50",
                    )}
                  >
                    <EventThumb event={e} className="h-14 w-20" />
                    <span className="min-w-0">
                      <span className="line-clamp-2 block font-semibold leading-snug text-ink-900">
                        {e.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-500">
                        {d ? `${d.date} · ${d.time}` : "—"}
                      </span>
                      <span className="block text-xs text-ink-500">
                        {t("open.left", { count: left })}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
        <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
          <Wallet className="size-5 text-brand-600" aria-hidden />
          {t("open.float")}
        </h2>
        <p className="mt-1 text-xs text-ink-500">{t("open.floatHint")}</p>
        <div className="relative mt-3">
          <input
            inputMode="numeric"
            value={float}
            onChange={(e) => setFloat(e.target.value.replace(/[^\d\s]/g, ""))}
            placeholder="0"
            className={cn(FIELD, "pr-16 text-lg font-semibold tabular-nums")}
            aria-label={t("open.float")}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-sm font-semibold text-ink-500">
            FCFA
          </span>
        </div>
        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={open}
          disabled={!picked || busy}
          className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-bold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-ink-200 disabled:text-ink-500"
        >
          {busy ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <Store className="size-5" aria-hidden />
          )}
          {t("open.go")}
        </button>
        <Link
          href="/pos/close"
          className="mt-3 block text-center text-sm font-semibold text-brand-700 hover:underline"
        >
          {t("open.history")}
        </Link>
      </section>
    </div>
  );
}

// ---- Selling -------------------------------------------------------------------------------------

type Pay = "cash" | "wave" | "airtel" | "nita" | "amana";

function Till({
  state,
  session,
  reload,
}: {
  state: PosState;
  session: PosSession;
  reload: () => Promise<void>;
}) {
  const t = useTranslations("dashboard.pos");
  const locale = useLocale();
  const ev = session.event;
  const [cart, setCart] = useState<Record<number, number>>({});
  const [pay, setPay] = useState<Pay>("cash");
  const [received, setReceived] = useState("");
  const [payerPhone, setPayerPhone] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<PosOrder | null>(null);
  const [printError, setPrintError] = useState(false);

  const lines = useMemo(
    () =>
      ev.categories
        .filter((c) => (cart[c.id] ?? 0) > 0)
        .map((c) => ({ ...c, qty: cart[c.id]! })),
    [cart, ev.categories],
  );
  const count = lines.reduce((a, l) => a + l.qty, 0);
  const total = lines.reduce((a, l) => a + l.qty * l.price, 0);
  const got = Number(received.replace(/\s/g, "")) || 0;
  const change = got - total;
  const fc = (n: number) => formatFcfa(n, locale);
  const nf = (n: number) =>
    n.toLocaleString(locale === "en" ? "en-US" : "fr-FR");
  const d = ev.starts_at ? dateTime(ev.starts_at, locale) : null;
  const end = ev.ends_at ? dateTime(ev.ends_at, locale) : null;

  const setQty = (id: number, q: number, left: number) => {
    const others = count - (cart[id] ?? 0);
    const next = Math.max(0, Math.min(q, left, state.max_tickets - others));
    setCart((c) => ({ ...c, [id]: next }));
    setError(null);
  };
  const reset = () => {
    setCart({});
    setReceived("");
    setPayerPhone("");
    setBuyerName("");
    setError(null);
  };

  async function sell() {
    if (!count) return;
    if (pay !== "cash" && !/^\+?[0-9 ]{8,18}$/.test(payerPhone.trim())) {
      setError(t("sale.errPhone"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ data: PosOrder }>("/pos/orders", {
        method: "POST",
        locale,
        body: {
          items: Object.fromEntries(lines.map((l) => [l.id, l.qty])),
          payment: pay,
          payer_phone: pay === "cash" ? null : payerPhone,
          buyer_name: buyerName || null,
        },
      });
      setCurrent(r.data);
      reset();
      reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("error"));
      reload();
    } finally {
      setBusy(false);
    }
  }

  async function print(ref: string, format: "thermal" | "a4" = "thermal") {
    setPrintError(false);
    const ok = await openPdf(
      `/pos/orders/${ref}/tickets.pdf?format=${format}`,
      locale,
    );
    if (!ok) setPrintError(true);
  }

  const providers = state.providers;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <PosStat
          icon={Ticket}
          tone="brand"
          value={nf(session.totals.tickets)}
          label={t("stats.tickets")}
        />
        <PosStat
          icon={Receipt}
          tone="emerald"
          value={fc(session.totals.total)}
          label={t("stats.total")}
        />
        <PosStat
          icon={Banknote}
          tone="amber"
          value={fc(session.totals.cash)}
          label={t("stats.cash")}
        />
        <PosStat
          icon={Smartphone}
          tone="brand"
          value={fc(session.totals.mobile)}
          label={t("stats.mobile")}
        />
        <PosStat
          icon={UserCheck}
          tone="emerald"
          value={nf(session.checked_in ?? 0)}
          label={t("stats.checkedIn")}
          className="col-span-2 lg:col-span-1"
        />
      </div>

      {/* Event of the open till */}
      <section
        className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink-100 md:flex-row md:items-center sm:p-5"
        aria-label={t("event.title")}
      >
        <div className="flex min-w-0 flex-1 gap-3">
          <EventThumb event={ev} className="h-16 w-24" />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-600">
              <CalendarDays className="size-3.5" aria-hidden />
              {t("event.title")}
            </p>
            <p className="font-semibold leading-snug text-ink-900">
              {ev.title}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-3.5 text-brand-600" aria-hidden />
                {d
                  ? `${d.date} · ${d.time}${end ? ` – ${end.time}` : ""}`
                  : "—"}
              </span>
              {ev.venue && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-brand-600" aria-hidden />
                  {ev.venue}
                </span>
              )}
            </p>
          </div>
        </div>
        <dl className="grid shrink-0 grid-cols-2 gap-2 text-sm md:flex">
          <div className="rounded-xl bg-ink-50 px-3 py-2">
            <dt className="text-xs text-ink-500">{t("event.sold")}</dt>
            <dd className="whitespace-nowrap font-semibold tabular-nums text-ink-900">
              {nf(ev.sold)} / {nf(ev.capacity)}
            </dd>
          </div>
          <div className="rounded-xl bg-ink-50 px-3 py-2">
            <dt className="text-xs text-ink-500">{t("event.float")}</dt>
            <dd className="whitespace-nowrap font-semibold tabular-nums text-ink-900">
              {fc(session.opening_float)}
            </dd>
          </div>
        </dl>
        <div className="shrink-0 md:text-right">
          <Link
            href="/pos/close"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-brand-700 ring-1 ring-brand-300 hover:bg-brand-50 md:w-auto"
          >
            <ClipboardCheck className="size-4" aria-hidden />
            {t("event.close")}
          </Link>
          {session.opened_at && (
            <p className="mt-1.5 text-center text-xs text-ink-500 md:text-right">
              {t("event.opened", {
                time: dateTime(session.opened_at, locale).time,
              })}
            </p>
          )}
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Ticket types */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
          <h2 className="mb-4 flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
            <Ticket className="size-5 text-brand-600" aria-hidden />
            {t("types.title")}
          </h2>
          <ul className="space-y-2.5">
            {ev.categories.map((c) => {
              const q = cart[c.id] ?? 0;
              const out = c.left === 0;
              return (
                <li
                  key={c.id}
                  className={cn(
                    "flex items-center gap-3 rounded-xl p-3 ring-1",
                    q > 0 ? "bg-brand-50/70 ring-brand-300" : "ring-ink-200",
                    out && "opacity-60",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink-900">{c.name}</p>
                    <p className="text-sm font-bold tabular-nums text-brand-700">
                      {fc(c.price)}
                    </p>
                    <p
                      className={cn(
                        "text-xs",
                        out
                          ? "font-semibold text-red-600"
                          : c.left <= 10
                            ? "font-semibold text-amber-600"
                            : "text-ink-500",
                      )}
                    >
                      {out
                        ? t("types.soldOut")
                        : t("types.left", { count: c.left })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQty(c.id, q - 1, c.left)}
                      disabled={q === 0}
                      aria-label={t("types.less", { name: c.name })}
                      className="grid size-11 place-items-center rounded-xl text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-40"
                    >
                      <Minus className="size-4" aria-hidden />
                    </button>
                    <span
                      className="w-9 text-center text-lg font-bold tabular-nums text-ink-900"
                      aria-live="polite"
                    >
                      {q}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty(c.id, q + 1, c.left)}
                      disabled={
                        out || q >= c.left || count >= state.max_tickets
                      }
                      aria-label={t("types.more", { name: c.name })}
                      className="grid size-11 place-items-center rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:bg-ink-200 disabled:text-ink-400"
                    >
                      <Plus className="size-4" aria-hidden />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Current sale */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
              <ShoppingCart className="size-5 text-brand-600" aria-hidden />
              {t("sale.title", { count })}
            </h2>
            {count > 0 && (
              <button
                type="button"
                onClick={reset}
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                {t("sale.clear")}
              </button>
            )}
          </div>
          {lines.length === 0 ? (
            <p className="rounded-xl bg-ink-50 px-4 py-6 text-center text-sm text-ink-500">
              {t("sale.empty")}
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {lines.map((l) => (
                <li key={l.id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-ink-800">
                    {l.name} <span className="text-ink-400">× {l.qty}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-ink-900">
                    {fc(l.qty * l.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty(l.id, 0, l.left)}
                    aria-label={t("sale.remove", { name: l.name })}
                    className="grid size-8 place-items-center rounded-lg text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3">
            <span className="font-display text-lg font-extrabold text-brand-800">
              {t("sale.total")}
            </span>
            <span className="font-display text-xl font-extrabold tabular-nums text-brand-800">
              {fc(total)}
            </span>
          </div>

          <fieldset className="mt-4">
            <legend className="mb-2 text-sm font-semibold text-ink-800">
              {t("sale.method")}
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(["cash", ...providers.map((p) => p.key)] as Pay[]).map((k) => {
                const available =
                  k === "cash" || providers.find((p) => p.key === k)?.available;
                return (
                  <label
                    key={k}
                    className={cn(
                      "flex h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-center text-xs font-semibold ring-1 transition-colors",
                      !available
                        ? "cursor-not-allowed text-ink-400 ring-ink-100"
                        : pay === k
                          ? "cursor-pointer bg-brand-50 text-brand-700 ring-2 ring-brand-500"
                          : "cursor-pointer text-ink-700 ring-ink-200 hover:bg-ink-50",
                    )}
                  >
                    <input
                      type="radio"
                      name="pay"
                      value={k}
                      checked={pay === k}
                      disabled={!available}
                      onChange={() => setPay(k)}
                      className="sr-only"
                    />
                    {k === "cash" ? (
                      <Banknote className="size-4" aria-hidden />
                    ) : (
                      <Smartphone className="size-4" aria-hidden />
                    )}
                    {k === "cash" ? t("sale.cash") : PROVIDER_LABEL[k]}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {pay === "cash" ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-ink-700">
                  {t("sale.received")}
                </span>
                <input
                  inputMode="numeric"
                  value={received}
                  onChange={(e) =>
                    setReceived(e.target.value.replace(/[^\d\s]/g, ""))
                  }
                  placeholder={String(total || "")}
                  className={cn(FIELD, "tabular-nums")}
                />
              </label>
              <div>
                <span className="mb-1 block text-xs font-semibold text-ink-700">
                  {t("sale.change")}
                </span>
                <p
                  className={cn(
                    "grid h-11 place-items-center rounded-xl text-base font-bold tabular-nums",
                    !got
                      ? "bg-ink-50 text-ink-400"
                      : change >= 0
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700",
                  )}
                >
                  {!got
                    ? "—"
                    : change >= 0
                      ? fc(change)
                      : t("sale.missing", { amount: fc(-change) })}
                </p>
              </div>
            </div>
          ) : (
            <label className="mt-3 block">
              <span className="mb-1 block text-xs font-semibold text-ink-700">
                {t("sale.payerPhone")}
              </span>
              <input
                type="tel"
                value={payerPhone}
                onChange={(e) => setPayerPhone(e.target.value)}
                placeholder="+227 90 00 00 00"
                className={FIELD}
              />
              <span className="mt-1 block text-xs text-ink-500">
                {t("sale.payerHint")}
              </span>
            </label>
          )}

          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-semibold text-ink-700">
              {t("sale.buyer")}
            </span>
            <input
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              maxLength={120}
              placeholder={t("sale.buyerPlaceholder")}
              className={FIELD}
            />
          </label>

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={sell}
            disabled={
              !count || busy || (pay === "cash" && got > 0 && change < 0)
            }
            className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-bold text-white shadow-sm hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-ink-200 disabled:text-ink-500"
          >
            {busy ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : (
              <Check className="size-5" aria-hidden />
            )}
            {pay === "cash"
              ? t("sale.goCash", { total: fc(total) })
              : t("sale.goMobile", { total: fc(total) })}
          </button>
        </section>
      </div>

      <RecentSales
        orders={session.recent ?? []}
        onPrint={print}
        onOpen={setCurrent}
      />
      {printError && <p className="text-sm text-red-600">{t("printError")}</p>}

      {current && (
        <SaleDialog
          order={current}
          providers={providers}
          onChange={(o) => {
            setCurrent(o);
            reload();
          }}
          onPrint={print}
          onClose={() => setCurrent(null)}
        />
      )}
    </>
  );
}

const TONES = {
  brand: "bg-brand-50 text-brand-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
};

/** Compact KPI for the till: on phones the icon hides so the FCFA amount fits two per row. */
export function PosStat({
  icon: Icon,
  tone,
  value,
  label,
  className,
}: {
  icon: typeof Ticket;
  tone: keyof typeof TONES;
  value: string;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-ink-100 sm:p-4",
        className,
      )}
    >
      <span
        className={cn(
          "hidden size-11 shrink-0 place-items-center rounded-xl sm:grid",
          TONES[tone],
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="whitespace-nowrap font-display text-base font-extrabold tabular-nums text-ink-900 sm:text-xl">
          {value}
        </p>
        <p className="text-xs leading-tight text-ink-500">{label}</p>
      </div>
    </div>
  );
}

function PayBadge({ order }: { order: PosOrder }) {
  const t = useTranslations("dashboard.pos");
  const p = order.payment?.provider;
  const label =
    p === "cash" ? t("sale.cash") : p ? (PROVIDER_LABEL[p] ?? p) : "—";
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ring-1",
        p === "cash"
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : "bg-sky-50 text-sky-700 ring-sky-200",
      )}
    >
      {label}
    </span>
  );
}

function RecentSales({
  orders,
  onPrint,
  onOpen,
}: {
  orders: PosOrder[];
  onPrint: (ref: string) => void;
  onOpen: (o: PosOrder) => void;
}) {
  const t = useTranslations("dashboard.pos");
  const locale = useLocale();
  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
      <h2 className="flex items-center gap-2 border-b border-ink-100 px-5 py-4 font-display text-base font-extrabold text-ink-900">
        <Receipt className="size-5 text-brand-600" aria-hidden />
        {t("recent.title")}
      </h2>
      {orders.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-ink-500">
          {t("recent.empty")}
        </p>
      ) : (
        <>
          <ul className="divide-y divide-ink-100 md:hidden">
            {orders.map((o) => (
              <li
                key={o.reference}
                className="flex items-center gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onOpen(o)}
                    className="text-sm font-semibold text-brand-700 hover:underline"
                  >
                    {o.reference}
                  </button>
                  <p className="truncate text-xs text-ink-600">
                    {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-xs text-ink-500">
                    <PayBadge order={o} />
                    <span className="tabular-nums">
                      {dateTime(o.created_at, locale).time}
                    </span>
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="whitespace-nowrap text-sm font-semibold tabular-nums text-ink-900">
                    {formatFcfa(o.total, locale)}
                  </p>
                  {o.status === "paid" ? (
                    <button
                      type="button"
                      onClick={() => onPrint(o.reference)}
                      className="mt-1 inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Printer className="size-3.5" aria-hidden />
                      {t("recent.print")}
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-amber-600">
                      {t("recent.pending")}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="bg-ink-50/70 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-5 py-3">{t("recent.ref")}</th>
                  <th className="px-3 py-3">{t("recent.tickets")}</th>
                  <th className="px-3 py-3 text-right">{t("recent.amount")}</th>
                  <th className="px-3 py-3">{t("recent.payment")}</th>
                  <th className="px-3 py-3">{t("recent.time")}</th>
                  <th className="px-5 py-3 text-right">
                    <span className="sr-only">{t("recent.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {orders.map((o) => (
                  <tr key={o.reference}>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => onOpen(o)}
                        className="font-semibold text-brand-700 hover:underline"
                      >
                        {o.reference}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-ink-700">
                      {o.items
                        .map((i) => `${i.name} × ${i.quantity}`)
                        .join(", ")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-ink-900">
                      {formatFcfa(o.total, locale)}
                    </td>
                    <td className="px-3 py-3">
                      <PayBadge order={o} />
                    </td>
                    <td className="px-3 py-3 tabular-nums text-ink-600">
                      {dateTime(o.created_at, locale).time}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {o.status === "paid" ? (
                        <button
                          type="button"
                          onClick={() => onPrint(o.reference)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-brand-50 hover:text-brand-700"
                        >
                          <Printer className="size-3.5" aria-hidden />
                          {t("recent.print")}
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-amber-600">
                          {t("recent.pending")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

/** Result of a sale: tickets to print, or the mobile money prompt waiting on the buyer's phone. */
function SaleDialog({
  order,
  providers,
  onChange,
  onPrint,
  onClose,
}: {
  order: PosOrder;
  providers: { key: string; available: boolean }[];
  onChange: (o: PosOrder) => void;
  onPrint: (ref: string, format?: "thermal" | "a4") => void;
  onClose: () => void;
}) {
  const t = useTranslations("dashboard.pos");
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [retryWith, setRetryWith] = useState<string>(
    providers.find((p) => p.available)?.key ?? "wave",
  );
  const pending = order.status === "pending";
  const failed = pending && order.payment?.status === "failed";
  const waiting = pending && !failed;

  useEffect(() => {
    if (!waiting) return;
    const id = window.setInterval(async () => {
      try {
        const r = await api<{ data: PosOrder }>(
          `/pos/orders/${order.reference}`,
          { locale },
        );
        if (
          r.data.status !== order.status ||
          r.data.payment?.status !== order.payment?.status
        )
          onChange(r.data);
      } catch {
        /* next tick */
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [waiting, order, locale, onChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && !waiting && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [waiting, onClose]);

  async function act(path: string, body?: unknown) {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ data: PosOrder }>(path, {
        method: "POST",
        locale,
        body,
      });
      onChange(r.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog labelledBy="sale-title" onClose={waiting ? () => {} : onClose}>
      <div className="p-5 sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "grid size-12 shrink-0 place-items-center rounded-full",
                order.status === "paid"
                  ? "bg-emerald-100 text-emerald-600"
                  : failed || order.status === "cancelled"
                    ? "bg-red-100 text-red-600"
                    : "bg-amber-100 text-amber-600",
              )}
            >
              {order.status === "paid" ? (
                <CheckCircle2 className="size-7" aria-hidden />
              ) : failed || order.status === "cancelled" ? (
                <XCircle className="size-7" aria-hidden />
              ) : (
                <Loader2 className="size-7 animate-spin" aria-hidden />
              )}
            </span>
            <div>
              <h2
                id="sale-title"
                className="font-display text-xl font-extrabold text-ink-900"
              >
                {order.status === "paid"
                  ? t("done.paid")
                  : order.status === "cancelled"
                    ? t("done.cancelled")
                    : failed
                      ? t("done.failed")
                      : t("done.waiting")}
              </h2>
              <p className="text-sm text-ink-500">
                {order.reference} · {formatFcfa(order.total, locale)}
              </p>
            </div>
          </div>
          {!waiting && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="grid size-9 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-ink-100"
            >
              <X className="size-5" aria-hidden />
            </button>
          )}
        </div>

        <ul className="rounded-xl bg-ink-50 px-4 py-3 text-sm">
          {order.items.map((i) => (
            <li key={i.name} className="flex justify-between gap-2 py-0.5">
              <span className="text-ink-700">
                {i.name} × {i.quantity}
              </span>
              <span className="font-semibold tabular-nums text-ink-900">
                {formatFcfa(i.line_total, locale)}
              </span>
            </li>
          ))}
        </ul>

        {waiting && (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
            {t("done.waitText", {
              provider: PROVIDER_LABEL[order.payment?.provider ?? ""] ?? "",
              phone: order.payment?.phone ?? "",
            })}
          </p>
        )}
        {failed && (
          <div className="mt-4 space-y-3">
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
              {t("done.failedText")}
            </p>
            <div className="grid gap-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
              <select
                value={retryWith}
                onChange={(e) => setRetryWith(e.target.value)}
                className={FIELD}
                aria-label={t("sale.method")}
              >
                {providers
                  .filter((p) => p.available)
                  .map((p) => (
                    <option key={p.key} value={p.key}>
                      {PROVIDER_LABEL[p.key]}
                    </option>
                  ))}
              </select>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+227 90 00 00 00"
                className={FIELD}
                aria-label={t("sale.payerPhone")}
              />
            </div>
          </div>
        )}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          {order.status === "paid" && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-xl px-5 text-sm font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50"
              >
                {t("done.next")}
              </button>
              <button
                type="button"
                onClick={() => onPrint(order.reference, "a4")}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-brand-700 ring-1 ring-brand-300 hover:bg-brand-50"
              >
                {t("done.printA4")}
              </button>
              <button
                type="button"
                onClick={() => onPrint(order.reference)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700"
              >
                <Printer className="size-4" aria-hidden />
                {t("done.print", { count: order.tickets })}
              </button>
            </>
          )}
          {pending && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => act(`/pos/orders/${order.reference}/cancel`)}
                className="h-11 rounded-xl px-5 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50"
              >
                {t("done.cancel")}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  act(`/pos/orders/${order.reference}/pay`, { payment: "cash" })
                }
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-300 hover:bg-emerald-50 disabled:opacity-50"
              >
                <Banknote className="size-4" aria-hidden />
                {t("done.takeCash")}
              </button>
              {failed && (
                <button
                  type="button"
                  disabled={busy || !/^\+?[0-9 ]{8,18}$/.test(phone.trim())}
                  onClick={() =>
                    act(`/pos/orders/${order.reference}/pay`, {
                      payment: retryWith,
                      payer_phone: phone,
                    })
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Smartphone className="size-4" aria-hidden />
                  )}
                  {t("done.retry")}
                </button>
              )}
            </>
          )}
          {order.status === "cancelled" && (
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white hover:bg-brand-700"
            >
              {t("done.next")}
            </button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
