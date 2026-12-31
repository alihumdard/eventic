"use client";

// Screen 14 flow (PDF section 8.1): choose tickets -> 10-minute hold -> buyer details -> mobile money payment.
// The hold, the order and the payment live on the API; sessionStorage only remembers the token and order
// reference so a reload resumes where the buyer was.
import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  Clock,
  Loader2,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Ticket,
  Timer,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { PAYMENT_PROVIDERS } from "@/components/PaymentLogos";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatEventDate, formatEventTime, formatFcfa } from "@/lib/format";
import type { EventSummary } from "@/lib/types";

type Line = { category_id?: number; name: string; quantity: number; unit_price: number; line_total: number };
type CheckoutEvent = { refunds_enabled: boolean; refund_policy: string | null };
type Reservation = {
  token: string;
  status: string;
  seconds_left: number;
  event: CheckoutEvent;
  items: Line[];
  subtotal: number;
  service_fee: number;
  total: number;
  order: { reference: string; status: string; key: string } | null;
};
type Order = {
  reference: string;
  key: string;
  status: string;
  event: CheckoutEvent;
  buyer: { name: string; email: string; phone: string };
  items: Line[];
  subtotal: number;
  service_fee: number;
  total: number;
  seconds_left: number;
  sandbox: boolean;
  /** Latest payment attempt: "pending" while the buyer approves it on the phone. */
  payment: { provider: string; reference: string; status: string; phone: string | null; redirect_url: string | null; failed: boolean } | null;
  /** Providers the API can use now; the others show as "coming soon". */
  providers: { key: string; available: boolean }[];
};
type Saved = { token?: string; ref?: string; key?: string };
type Errors = Partial<Record<"items" | "name" | "email" | "phone" | "provider" | "payPhone" | "general", string>>;

const PHONE = /^\+?[0-9 ]{8,18}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Checkout({ event, initialTicket, initialQty }: { event: EventSummary; initialTicket: number | null; initialQty: number }) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const { user } = useAuth();
  const storageKey = `eventic_checkout_${event.slug}`;
  const categories = useMemo(() => event.ticket_categories ?? [], [event.ticket_categories]);
  const maxPerOrder = event.max_tickets_per_order || 10;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [qty, setQty] = useState<Record<number, number>>(() => {
    const first = categories.find((c) => c.id === initialTicket && !c.sold_out) ?? categories.find((c) => !c.sold_out);
    return first ? { [first.id]: Math.max(1, Math.min(initialQty, maxPerOrder, first.remaining)) } : {};
  });
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [buyer, setBuyer] = useState({ name: "", email: "", phone: "" });
  const [provider, setProvider] = useState<string>("");
  const [payPhone, setPayPhone] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState<"" | "reserve" | "order" | "pay">("");
  const [resuming, setResuming] = useState(true);
  // While a payment waits for the buyer's approval, they may still switch to another method.
  const [changing, setChanging] = useState(false);

  const save = useCallback((s: Saved | null) => {
    if (s) sessionStorage.setItem(storageKey, JSON.stringify(s));
    else sessionStorage.removeItem(storageKey);
  }, [storageKey]);

  const goSuccess = useCallback((o: { reference: string; key: string }) => {
    save(null);
    router.push(`/orders/${o.reference}/success?key=${o.key}`);
  }, [router, save]);

  // Prefill the buyer from the signed-in account.
  useEffect(() => {
    if (!user) return;
    setBuyer((b) => ({ name: b.name || user.name, email: b.email || user.email, phone: b.phone || user.phone || "" }));
  }, [user]);

  // Resume a hold or an unpaid order after a reload.
  useEffect(() => {
    let saved: Saved | null = null;
    try { saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null"); } catch { /* ignore */ }
    if (!saved?.token) { setResuming(false); return; }
    (async () => {
      try {
        if (saved.ref && saved.key) {
          const o = (await api<{ data: Order }>(`/orders/${saved.ref}?key=${saved.key}`, { locale })).data;
          if (o.status === "paid") return goSuccess(o);
          if (o.status === "pending" && o.seconds_left > 0) {
            const r = (await api<{ data: Reservation }>(`/reservations/${saved.token}`, { locale })).data;
            setReservation(r);
            setQtyFrom(r.items);
            setOrder(o);
            setBuyer(o.buyer);
            setPayPhone(o.payment?.phone ?? o.buyer.phone);
            if (o.payment) setProvider(o.payment.provider);
            setDeadline(Date.now() + o.seconds_left * 1000);
            setStep(3);
            return;
          }
        } else {
          const r = (await api<{ data: Reservation }>(`/reservations/${saved.token}`, { locale })).data;
          if (r.status === "active" && r.seconds_left > 0) {
            setReservation(r);
            setQtyFrom(r.items);
            setDeadline(Date.now() + r.seconds_left * 1000);
            setStep(2);
            return;
          }
        }
        save(null);
      } catch {
        save(null);
      } finally {
        setResuming(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setQtyFrom(items: Line[]) {
    setQty(Object.fromEntries(items.filter((l) => l.category_id).map((l) => [l.category_id as number, l.quantity])));
  }

  // Countdown of the 10-minute hold.
  useEffect(() => {
    if (!deadline) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [deadline]);
  const secondsLeft = deadline ? Math.max(0, Math.round((deadline - now) / 1000)) : null;
  const expired = step > 1 && secondsLeft === 0;
  const waiting = step === 3 && order?.payment?.status === "pending" && order.status === "pending";

  // Payment approved on the phone: the API learns it from the provider's callback (or by asking it),
  // and this page asks the API every 3 seconds until the order is paid or the payment fails.
  useEffect(() => {
    if (!waiting || !order) return;
    const { reference, key } = order;
    const id = window.setInterval(async () => {
      try {
        const o = (await api<{ data: Order }>(`/orders/${reference}?key=${key}`, { locale })).data;
        if (o.status === "paid") return goSuccess(o);
        setOrder(o);
        if (o.payment?.failed) setErrors({ general: t("payFailed") });
      } catch { /* network hiccup: try again on the next tick */ }
    }, 3000);
    return () => window.clearInterval(id);
  }, [waiting, order?.reference, order?.payment?.reference]); // eslint-disable-line react-hooks/exhaustive-deps

  const available = (key: string) => order?.providers?.find((p) => p.key === key)?.available ?? true;
  const providerName = (key?: string) => PAYMENT_PROVIDERS.find((p) => p.key === key)?.label ?? key ?? "";

  const count = Object.values(qty).reduce((a, b) => a + b, 0);
  const localLines: Line[] = categories
    .filter((c) => (qty[c.id] ?? 0) > 0)
    .map((c) => ({ category_id: c.id, name: c.name, quantity: qty[c.id], unit_price: c.price, line_total: c.price * qty[c.id] }));
  const summary = order ?? (step > 1 ? reservation : null);
  const lines = summary?.items ?? localLines;
  const subtotal = summary?.subtotal ?? localLines.reduce((a, l) => a + l.line_total, 0);
  const fee = summary?.service_fee ?? 0;
  const total = summary?.total ?? subtotal;
  const policy = (order ?? reservation)?.event;

  function change(id: number, delta: number) {
    setErrors({});
    setQty((q) => ({ ...q, [id]: Math.max(0, (q[id] ?? 0) + delta) }));
  }

  function apiErrors(e: unknown, map: Record<string, keyof Errors> = {}): Errors {
    if (e instanceof ApiError && e.status === 422 && Object.keys(e.errors).length) {
      const out: Errors = {};
      for (const [k, v] of Object.entries(e.errors)) out[map[k.split(".")[0]] ?? "general"] = v[0];
      return out;
    }
    return { general: e instanceof ApiError ? e.message : String(e) };
  }

  async function reserve() {
    if (count === 0) return setErrors({ items: t("errTickets") });
    setBusy("reserve");
    setErrors({});
    try {
      const r = (await api<{ data: Reservation }>("/reservations", {
        method: "POST",
        locale,
        body: {
          event: event.slug,
          items: Object.entries(qty).filter(([, n]) => n > 0).map(([id, n]) => ({ category_id: Number(id), quantity: n })),
          ...(reservation && !order ? { replace: reservation.token } : {}),
        },
      })).data;
      setReservation(r);
      setOrder(null);
      setDeadline(Date.now() + r.seconds_left * 1000);
      save({ token: r.token });
      setStep(2);
    } catch (e) {
      setErrors(apiErrors(e, { items: "items", event: "items" }));
    } finally {
      setBusy("");
    }
  }

  async function createOrder(ev: React.FormEvent) {
    ev.preventDefault();
    const err: Errors = {};
    if (buyer.name.trim().length < 2) err.name = t("errName");
    if (!EMAIL.test(buyer.email.trim())) err.email = t("errEmail");
    if (!PHONE.test(buyer.phone.trim())) err.phone = t("errPhone");
    setErrors(err);
    if (Object.keys(err).length || !reservation) return;
    setBusy("order");
    try {
      const o = (await api<{ data: Order }>("/orders", {
        method: "POST",
        locale,
        body: { reservation: reservation.token, name: buyer.name.trim(), email: buyer.email.trim(), phone: buyer.phone.trim() },
      })).data;
      if (o.status === "paid") return goSuccess(o);
      setOrder(o);
      setPayPhone((p) => p || buyer.phone.trim());
      save({ token: reservation.token, ref: o.reference, key: o.key });
      setStep(3);
    } catch (e) {
      setErrors(apiErrors(e, { name: "name", email: "email", phone: "phone" }));
    } finally {
      setBusy("");
    }
  }

  async function pay(ev: React.FormEvent) {
    ev.preventDefault();
    const err: Errors = {};
    if (!provider || !available(provider)) err.provider = t("errProvider");
    if (!PHONE.test(payPhone.trim())) err.payPhone = t("errPhone");
    setErrors(err);
    if (Object.keys(err).length || !order) return;
    setBusy("pay");
    try {
      const o = (await api<{ data: Order }>(`/orders/${order.reference}/pay?key=${order.key}`, {
        method: "POST",
        locale,
        body: { provider, phone: payPhone.trim() },
      })).data;
      if (o.status === "paid") return goSuccess(o);
      setOrder(o);
      setChanging(false);
      if (o.payment?.failed) setErrors({ general: t("payFailed") });
      // Wave: the buyer approves on Wave's page (or app), which brings them back to the confirmation page.
      else if (o.payment?.status === "pending" && o.payment.redirect_url) window.location.assign(o.payment.redirect_url);
    } catch (e) {
      setErrors(apiErrors(e, { provider: "provider", phone: "payPhone" }));
    } finally {
      setBusy("");
    }
  }

  function restart() {
    // Releasing the hold also stops a pending order from being paid (the API then expires it).
    if (reservation) api(`/reservations/${reservation.token}`, { method: "DELETE" }).catch(() => {});
    save(null);
    setReservation(null);
    setOrder(null);
    setDeadline(null);
    setErrors({});
    setStep(1);
  }

  if (resuming) {
    return (
      <div className="flex justify-center rounded-2xl bg-white p-10 text-ink-400 shadow-sm">
        <Loader2 className="size-6 animate-spin" aria-label={t("working")} />
      </div>
    );
  }

  const steps = [1, 2, 3] as const;

  return (
    <div>
      {/* Stepper */}
        <ol className="mx-auto flex max-w-4xl items-center gap-2 rounded-2xl bg-white px-4 py-3.5 shadow-lg shadow-brand-950/10 ring-1 ring-ink-100 sm:gap-3 sm:px-8 sm:py-4">
          {steps.map((s, i) => {
            const done = step > s;
            const canGo = s === 1 && step > 1 && !busy;
            return (
              <li key={s} className={cn("flex items-center gap-2 sm:gap-3", i < steps.length - 1 && "flex-1")}>
                <button
                  type="button"
                  disabled={!canGo}
                  onClick={() => canGo && (order ? restart() : setStep(1))}
                  className="flex items-center gap-2 disabled:cursor-default"
                  aria-current={step === s ? "step" : undefined}
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                      done ? "bg-brand-600 text-white" : step === s ? "bg-brand-600 text-white ring-4 ring-brand-100" : "bg-ink-100 text-ink-500",
                    )}
                  >
                    {done ? <Check className="size-4" aria-hidden /> : s}
                  </span>
                  <span className={cn("text-sm font-semibold", step === s ? "text-ink-900" : "text-ink-500", step !== s && "hidden sm:inline")}>
                    {t(`steps.${s}`)}
                  </span>
                </button>
                {i < steps.length - 1 && <span className={cn("h-0.5 flex-1 rounded", step > s ? "bg-brand-600" : "bg-ink-200")} aria-hidden />}
              </li>
            );
          })}
        </ol>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
      <div className="min-w-0">

        {expired && (
          <div role="alert" className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
            <AlertTriangle className="size-6 shrink-0 text-amber-600" aria-hidden />
            <div className="flex-1">
              <p className="font-bold text-ink-900">{t("expiredTitle")}</p>
              <p className="text-sm text-ink-700">{t("expiredText")}</p>
            </div>
            <Button onClick={restart}>{t("restart")}</Button>
          </div>
        )}

        {errors.general && (
          <p role="alert" className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {errors.general}
          </p>
        )}

        <section className="rounded-2xl border border-ink-100 bg-white p-5 shadow-sm sm:p-7">
          {step === 1 && (
            <>
              <h2 className="text-lg font-bold text-ink-900">{t("tickets")}</h2>
              <p className="mt-1 text-sm text-ink-500">{t("maxPerOrder", { max: maxPerOrder })}</p>
              <ul className="mt-5 divide-y divide-ink-100 rounded-xl border border-ink-100">
                {categories.map((c) => {
                  const n = qty[c.id] ?? 0;
                  const cap = Math.min(c.remaining, maxPerOrder - (count - n));
                  return (
                    <li key={c.id} className={cn("flex flex-wrap items-center gap-4 p-4", c.sold_out && "opacity-60")}>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink-900">{c.name}</p>
                        {c.description && <p className="mt-0.5 text-sm text-ink-500">{c.description}</p>}
                        <p className="mt-1 text-sm font-bold text-brand-700">{c.price > 0 ? formatFcfa(c.price, locale) : t("free")}</p>
                        {c.sold_out ? (
                          <span className="mt-1 inline-block rounded-md bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-600">{t("soldOut")}</span>
                        ) : c.remaining <= 20 ? (
                          <span className="mt-1 inline-block text-xs font-semibold text-amber-700">{t("left", { count: c.remaining })}</span>
                        ) : null}
                      </div>
                      {!c.sold_out && (
                        <div className="flex items-center gap-1 rounded-lg border border-ink-200 p-1">
                          <button
                            type="button"
                            onClick={() => change(c.id, -1)}
                            disabled={n === 0}
                            aria-label={`${t("decrease")} (${c.name})`}
                            className="flex size-9 items-center justify-center rounded-md text-ink-700 hover:bg-ink-100 disabled:opacity-40"
                          >
                            <Minus className="size-4" aria-hidden />
                          </button>
                          <span className="w-8 text-center font-bold tabular-nums text-ink-900" aria-live="polite">{n}</span>
                          <button
                            type="button"
                            onClick={() => change(c.id, 1)}
                            disabled={n >= cap}
                            aria-label={`${t("increase")} (${c.name})`}
                            className="flex size-9 items-center justify-center rounded-md text-ink-700 hover:bg-ink-100 disabled:opacity-40"
                          >
                            <Plus className="size-4" aria-hidden />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {errors.items && <p className="mt-3 text-sm font-medium text-red-600">{errors.items}</p>}
              <div className="mt-6 flex justify-end">
                <Button size="lg" onClick={reserve} disabled={busy !== "" || count === 0} className="w-full sm:w-auto">
                  {busy === "reserve" && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  {busy === "reserve" ? t("working") : t("continue")}
                </Button>
              </div>
            </>
          )}

          {step === 2 && (
            <form onSubmit={createOrder} noValidate>
              <h2 className="text-lg font-bold text-ink-900">{t("buyer")}</h2>
              <p className="mt-1 text-sm text-ink-500">{t("buyerSub")}</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label={t("name")} error={errors.name} className="sm:col-span-2">
                  <input
                    value={buyer.name}
                    onChange={(e) => setBuyer({ ...buyer, name: e.target.value })}
                    placeholder={t("namePh")}
                    autoComplete="name"
                    maxLength={120}
                    className={inputCls(errors.name)}
                  />
                </Field>
                <Field label={t("email")} error={errors.email}>
                  <input
                    type="email"
                    value={buyer.email}
                    onChange={(e) => setBuyer({ ...buyer, email: e.target.value })}
                    placeholder={t("emailPh")}
                    autoComplete="email"
                    className={inputCls(errors.email)}
                  />
                </Field>
                <Field label={t("phone")} error={errors.phone} hint={t("phoneHint")}>
                  <input
                    type="tel"
                    value={buyer.phone}
                    onChange={(e) => setBuyer({ ...buyer, phone: e.target.value })}
                    placeholder="+227 90 12 34 56"
                    autoComplete="tel"
                    className={inputCls(errors.phone)}
                  />
                </Field>
              </div>
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <Button type="button" variant="ghost" onClick={() => setStep(1)} disabled={busy !== ""}>{t("back")}</Button>
                <Button type="submit" size="lg" disabled={busy !== "" || expired}>
                  {busy === "order" && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  {busy === "order" ? t("working") : total === 0 ? t("confirmFree") : t("toPayment")}
                </Button>
              </div>
            </form>
          )}

          {step === 3 && order && waiting && !changing && (
            <div role="status" aria-live="polite" className="text-center sm:py-4">
              <span className="relative mx-auto flex size-20 items-center justify-center rounded-full bg-brand-50">
                <span className="absolute inset-0 rounded-full border-4 border-brand-100 border-t-brand-600 motion-safe:animate-spin" aria-hidden />
                <Smartphone className="size-9 text-brand-700" aria-hidden />
              </span>
              <h2 className="mt-5 text-lg font-bold text-ink-900">{t("waitTitle", { provider: providerName(order.payment?.provider) })}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-600">
                {order.payment?.redirect_url ? t("waitTextRedirect", { provider: providerName(order.payment?.provider) }) : t("waitText", { phone: order.payment?.phone ?? "" })}
              </p>
              {order.sandbox && (
                <p className="mx-auto mt-4 max-w-md rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-800">{t("sandbox")}</p>
              )}
              <p className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-brand-700">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                {t("waitChecking")}
              </p>
              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                {order.payment?.redirect_url && (
                  <a href={order.payment.redirect_url} className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">
                    {t("waitOpen", { provider: providerName(order.payment?.provider) })}
                  </a>
                )}
                <Button type="button" variant="ghost" onClick={() => { setChanging(true); setErrors({}); }}>{t("waitChange")}</Button>
              </div>
            </div>
          )}

          {step === 3 && order && (!waiting || changing) && (
            <form onSubmit={pay} noValidate>
              <h2 className="text-lg font-bold text-ink-900">{t("payment")}</h2>
              <p className="mt-1 text-sm text-ink-500">{t("paymentSub")}</p>
              {order.sandbox && (
                <p className="mt-4 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-800">{t("sandbox")}</p>
              )}
              <fieldset className="mt-5">
                <legend className="sr-only">{t("payment")}</legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {PAYMENT_PROVIDERS.map((p) => {
                    const on = available(p.key);
                    return (
                    <label
                      key={p.key}
                      className={cn(
                        "relative flex flex-col items-center gap-2 rounded-xl border-2 bg-white p-3 transition-colors",
                        !on ? "cursor-not-allowed border-ink-100 opacity-55 grayscale" : provider === p.key ? "cursor-pointer border-brand-600 ring-4 ring-brand-100" : "cursor-pointer border-ink-100 hover:border-brand-300",
                      )}
                    >
                      <input
                        type="radio"
                        name="provider"
                        value={p.key}
                        checked={provider === p.key}
                        disabled={!on}
                        onChange={() => { setProvider(p.key); setErrors((x) => ({ ...x, provider: undefined })); }}
                        className="sr-only"
                      />
                      {!on && (
                        <span className="absolute right-1.5 top-1.5 rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-600">{t("soon")}</span>
                      )}
                      {provider === p.key && (
                        <span className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-brand-600 text-white">
                          <Check className="size-3" aria-hidden />
                        </span>
                      )}
                      <span className="flex h-10 w-full items-center justify-center">
                        <Image src={p.logo} alt="" sizes="120px" className="h-9 w-full object-contain" />
                      </span>
                      <span className="text-sm font-semibold text-ink-800">{p.label}</span>
                    </label>
                    );
                  })}
                </div>
                {errors.provider && <p className="mt-2 text-sm font-medium text-red-600">{errors.provider}</p>}
              </fieldset>
              <Field label={t("payPhone")} error={errors.payPhone} hint={t("payPhoneHint")} className="mt-5 max-w-sm">
                <input
                  type="tel"
                  value={payPhone}
                  onChange={(e) => setPayPhone(e.target.value)}
                  placeholder="+227 90 12 34 56"
                  autoComplete="tel"
                  className={inputCls(errors.payPhone)}
                />
              </Field>
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button type="button" variant="ghost" onClick={restart} disabled={busy !== ""}>{t("modify")}</Button>
                <Button type="submit" size="lg" disabled={busy !== "" || expired}>
                  {busy === "pay" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Lock className="size-4" aria-hidden />}
                  {busy === "pay" ? t("paying") : t("pay", { amount: formatFcfa(total, locale) })}
                </Button>
              </div>
            </form>
          )}
        </section>

        <ul className="mt-6 grid gap-3 text-sm text-ink-600 sm:grid-cols-2">
          {(t.raw("perks") as string[]).map((p) => (
            <li key={p} className="flex items-center gap-2">
              <ShieldCheck className="size-4 shrink-0 text-brand-600" aria-hidden />
              {p}
            </li>
          ))}
        </ul>
      </div>

      {/* Order summary */}
      <aside className="rounded-2xl border border-ink-100 bg-white p-5 shadow-sm lg:sticky lg:top-24">
        <h2 className="text-lg font-bold text-ink-900">{t("summary")}</h2>
        <div className="mt-4 flex gap-3">
          <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-brand-100">
            {event.poster_url ? (
              <Image src={event.poster_url} alt="" fill sizes="80px" className="object-cover" />
            ) : (
              <Ticket className="absolute inset-0 m-auto size-8 text-brand-400" aria-hidden />
            )}
          </div>
          <div className="min-w-0 text-sm">
            <p className="line-clamp-2 font-bold text-ink-900">{event.title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-ink-600">
              <CalendarDays className="size-4 shrink-0 text-brand-600" aria-hidden />
              {formatEventDate(event.starts_at, locale, false)}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-ink-600">
              <Clock className="size-4 shrink-0 text-brand-600" aria-hidden />
              {formatEventTime(event.starts_at, locale)}
            </p>
            <p className="mt-0.5 flex items-start gap-1.5 text-ink-600">
              <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
              <span className="line-clamp-2">{event.venue_name}, {event.city}</span>
            </p>
          </div>
        </div>

        <dl className="mt-5 space-y-2 border-t border-ink-100 pt-4 text-sm">
          {lines.length === 0 && <p className="text-ink-500">{t("noTickets")}</p>}
          {lines.map((l) => (
            <div key={l.name} className="flex justify-between gap-3">
              <dt className="text-ink-600">{t("ticketsLine", { name: l.name, qty: l.quantity })}</dt>
              <dd className="font-semibold tabular-nums text-ink-900">{formatFcfa(l.line_total, locale)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-3 border-t border-ink-100 pt-2">
            <dt className="text-ink-600">{t("subtotal")}</dt>
            <dd className="tabular-nums text-ink-900">{formatFcfa(subtotal, locale)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-ink-600">{t("fee")}</dt>
            <dd className="tabular-nums text-ink-900">{formatFcfa(fee, locale)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-t border-ink-100 pt-3">
            <dt className="font-bold text-ink-900">{t("total")}</dt>
            <dd className="text-xl font-extrabold tabular-nums text-brand-700">{formatFcfa(total, locale)}</dd>
          </div>
        </dl>

        {step > 1 && secondsLeft !== null && !expired && (
          <div className="mt-5 rounded-xl bg-brand-50 p-4">
            <p className="flex items-center justify-between gap-2 font-bold text-brand-800">
              <span className="flex items-center gap-2"><Timer className="size-5" aria-hidden />{t("holdTitle")}</span>
              <span className={cn("tabular-nums text-lg", secondsLeft < 60 && "text-red-600")} role="timer">
                {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}
              </span>
            </p>
            <p className="mt-1 text-xs text-brand-700">{t("holdText")}</p>
          </div>
        )}

        {policy && (
          <div className="mt-5 text-xs text-ink-500">
            <p className="font-semibold text-ink-700">{t("refunds")}</p>
            <p className="mt-1 whitespace-pre-line">{policy.refunds_enabled && policy.refund_policy ? policy.refund_policy : t("noRefunds")}</p>
          </div>
        )}

        <div className="mt-5 border-t border-ink-100 pt-4">
          <p className="flex items-center gap-2 text-xs font-medium text-ink-500">
            <Lock className="size-3.5" aria-hidden />
            {t("secure")}
          </p>
          <ul className="mt-3 grid grid-cols-4 gap-2">
            {PAYMENT_PROVIDERS.map((p) => (
              <li key={p.key} className="flex h-10 items-center justify-center rounded-lg border border-ink-100 bg-white px-1.5">
                <Image src={p.logo} alt={p.label} sizes="64px" className="h-auto max-h-6 w-full object-contain" />
              </li>
            ))}
          </ul>
        </div>
      </aside>
      </div>
    </div>
  );
}

function inputCls(error?: string) {
  return cn(
    "h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-4",
    error ? "border-red-400 focus:ring-red-100" : "border-ink-200 focus:border-brand-500 focus:ring-brand-100",
  );
}

function Field({ label, error, hint, className, children }: { label: string; error?: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-semibold text-ink-800">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-red-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-ink-500">{hint}</span> : null}
    </label>
  );
}
