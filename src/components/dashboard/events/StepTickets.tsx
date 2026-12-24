"use client";

import { useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, ChevronDown, Coins, Lightbulb, Plus, Ticket, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import type { OrgEvent } from "@/lib/organizer-events";
import { Field, FormSection, inputCls } from "../form";
import { WizardActions } from "./WizardActions";

const MAX = 10;
const MAX_PRICE = 10_000_000;
const MAX_QUOTA = 100_000;
const PRESETS = [
  { key: "standard", price: "" },
  { key: "vip", price: "" },
  { key: "vvip", price: "" },
  { key: "student", price: "" },
  { key: "free", price: "0" },
] as const;

type Row = {
  key: string;
  id: number | null;
  name: string;
  description: string;
  price: string;
  quota: string;
  seat_prefix: string;
  is_active: boolean;
  sold: number;
  more: boolean;
};
type RowField = "name" | "price" | "quota" | "seat_prefix" | "description";
type RowErrors = Partial<Record<RowField, string>>;

let uid = 0;
const newKey = () => `row-${++uid}`;

function fromEvent(e: OrgEvent): Row[] {
  return e.categories.map((c) => ({
    key: newKey(),
    id: c.id,
    name: c.name,
    description: c.description ?? "",
    price: String(c.price),
    quota: String(c.quota),
    seat_prefix: c.seat_prefix ?? "",
    is_active: c.is_active,
    sold: c.sold,
    more: !!c.seat_prefix,
  }));
}

/** What is compared to know if there are unsaved changes (no UI-only fields). */
const stateOf = (rs: Row[]) =>
  JSON.stringify(rs.map((r) => [r.id, r.name, r.description, r.price, r.quota, r.seat_prefix, r.is_active]));

const digits = (v: string) => v.replace(/\D/g, "").slice(0, 9);
const toInt = (v: string) => (v === "" ? NaN : Number(v));

/** Step 2: ticket categories (name, price in FCFA, seats, what is included), synced in one call. */
export function StepTickets({
  event,
  onSaved,
  onBack,
}: {
  event: OrgEvent;
  onSaved: (e: OrgEvent, next: boolean) => void;
  onBack: () => void;
}) {
  const t = useTranslations("dashboard.wizard");
  const tt = useTranslations("dashboard.wizard.tickets");
  const locale = useLocale();
  const [rows, setRows] = useState<Row[]>(() => fromEvent(event));
  const [errors, setErrors] = useState<Record<string, RowErrors>>({});
  const [listError, setListError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"draft" | "next" | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const saved = useRef(stateOf(fromEvent(event)));
  const rate = event.commission_rate ?? 3;

  const dirty = stateOf(rows) !== saved.current;

  const update = (key: string, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    if (notice && !("more" in patch)) setNotice(null);
    const fields = Object.keys(patch) as RowField[];
    if (fields.some((f) => errors[key]?.[f])) {
      setErrors((e) => ({ ...e, [key]: Object.fromEntries(Object.entries(e[key] ?? {}).filter(([f]) => !fields.includes(f as RowField))) }));
    }
  };

  function add(name = "", price = "") {
    if (rows.length >= MAX) return;
    const key = newKey();
    setRows((rs) => [...rs, { key, id: null, name, description: "", price, quota: "", seat_prefix: "", is_active: true, sold: 0, more: false }]);
    setListError(null);
    window.setTimeout(() => document.getElementById(`${key}-${name ? "price" : "name"}`)?.focus(), 50);
  }

  function remove(row: Row) {
    if (row.sold > 0) {
      update(row.key, { is_active: false });
      return;
    }
    setRows((rs) => rs.filter((r) => r.key !== row.key));
  }

  function move(i: number, dir: -1 | 1) {
    setRows((rs) => {
      const j = i + dir;
      if (j < 0 || j >= rs.length) return rs;
      const copy = [...rs];
      [copy[i], copy[j]] = [copy[j]!, copy[i]!];
      return copy;
    });
  }

  function validate(): Record<string, RowErrors> {
    const all: Record<string, RowErrors> = {};
    const names = new Map<string, number>();
    rows.forEach((r) => {
      const n = r.name.trim().toLowerCase();
      if (n) names.set(n, (names.get(n) ?? 0) + 1);
    });
    for (const r of rows) {
      const e: RowErrors = {};
      if (!r.name.trim()) e.name = t("errRequired");
      else if ((names.get(r.name.trim().toLowerCase()) ?? 0) > 1) e.name = tt("errDup");
      const price = toInt(r.price);
      if (Number.isNaN(price)) e.price = t("errRequired");
      else if (price > MAX_PRICE) e.price = tt("errPrice");
      const quota = toInt(r.quota);
      if (Number.isNaN(quota)) e.quota = t("errRequired");
      else if (quota < 1 || quota > MAX_QUOTA) e.quota = tt("errQuota");
      else if (quota < r.sold) e.quota = tt("errQuotaSold", { sold: r.sold });
      if (r.seat_prefix && !/^[A-Za-z0-9-]*$/.test(r.seat_prefix)) e.seat_prefix = tt("errPrefix");
      if (Object.keys(e).length) all[r.key] = e;
    }
    return all;
  }

  function focusFirst(all: Record<string, RowErrors>) {
    const row = rows.find((r) => all[r.key]);
    if (!row) return;
    const field = (["name", "price", "quota", "description", "seat_prefix"] as RowField[]).find((f) => all[row.key]?.[f]);
    if (field === "seat_prefix") update(row.key, { more: true });
    window.setTimeout(() => {
      const el = document.getElementById(`${row.key}-${field}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    }, 60);
  }

  async function save(next: boolean) {
    setNotice(null);
    setListError(null);
    if (!rows.length) {
      if (!next && !event.categories.length) {
        // Nothing to save yet.
        setNotice({ ok: true, text: t("saved") });
        return;
      }
      setListError(tt("errMin"));
      setNotice({ ok: false, text: tt("errMin") });
      return;
    }
    const all = validate();
    setErrors(all);
    if (Object.keys(all).length) {
      setNotice({ ok: false, text: t("fixErrors") });
      focusFirst(all);
      return;
    }
    setBusy(next ? "next" : "draft");
    try {
      const body = {
        categories: rows.map((r) => ({
          id: r.id,
          name: r.name.trim(),
          description: r.description.trim() || null,
          price: toInt(r.price),
          quota: toInt(r.quota),
          seat_prefix: r.seat_prefix.trim() || null,
          is_active: r.is_active,
        })),
      };
      const res = await api<{ data: OrgEvent }>(`/organizer/events/${event.id}/categories`, { method: "PUT", body, locale });
      const fresh = fromEvent(res.data).map((r, i) => ({ ...r, key: rows[i]?.key ?? r.key, more: rows[i]?.more ?? r.more }));
      setRows(fresh);
      saved.current = stateOf(fresh);
      if (!next) setNotice({ ok: true, text: t("saved") });
      onSaved(res.data, next);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) {
        const mapped: Record<string, RowErrors> = {};
        for (const [k, v] of Object.entries(err.errors)) {
          const m = k.match(/^categories\.(\d+)\.(\w+)$/);
          const row = m ? rows[Number(m[1])] : undefined;
          if (row && m) mapped[row.key] = { ...mapped[row.key], [m[2] as RowField]: v[0] };
          else if (k === "categories") setListError(v[0] ?? null);
        }
        setErrors(mapped);
        focusFirst(mapped);
      }
      setNotice({ ok: false, text: err instanceof Error && err.message ? err.message : t("fixErrors") });
    } finally {
      setBusy(null);
    }
  }

  function back() {
    if (dirty && !window.confirm(t("leaveUnsaved"))) return;
    onBack();
  }

  // Summary of what is on sale
  const summary = useMemo(() => {
    const active = rows.filter((r) => r.is_active && !Number.isNaN(toInt(r.price)) && !Number.isNaN(toInt(r.quota)));
    const prices = active.map((r) => toInt(r.price));
    const capacity = active.reduce((s, r) => s + toInt(r.quota), 0);
    const gross = active.reduce((s, r) => s + toInt(r.price) * toInt(r.quota), 0);
    return {
      count: rows.filter((r) => r.is_active).length,
      capacity,
      min: prices.length ? Math.min(...prices) : null,
      max: prices.length ? Math.max(...prices) : null,
      gross,
      net: gross - Math.round((gross * rate) / 100),
    };
  }, [rows, rate]);

  const fcfa = (n: number) => (n === 0 ? tt("free") : formatFcfa(n, locale));
  const usedNames = new Set(rows.map((r) => r.name.trim().toLowerCase()));

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(true);
      }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <FormSection icon={Ticket} title={tt("title")} sub={tt("sub")}>
            {/* Quick add */}
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-ink-400">{tt("quick")}</span>
              {PRESETS.map((p) => {
                const label = tt(`presets.${p.key}`);
                const used = usedNames.has(label.toLowerCase());
                return (
                  <button
                    key={p.key}
                    type="button"
                    disabled={used || rows.length >= MAX}
                    onClick={() => add(label, p.price)}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-brand-200 bg-brand-50/60 px-3 text-xs font-semibold text-brand-700 outline-none transition-colors hover:border-brand-400 hover:bg-brand-50 disabled:cursor-not-allowed disabled:border-ink-100 disabled:bg-ink-50 disabled:text-ink-400"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {label}
                  </button>
                );
              })}
            </div>

            {rows.length === 0 ? (
              <div className={cn("flex flex-col items-center rounded-2xl border-2 border-dashed px-4 py-10 text-center", listError ? "border-red-300 bg-red-50/40" : "border-ink-200")}>
                <span className="grid size-12 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <Ticket className="size-6" aria-hidden />
                </span>
                <p className="mt-3 font-semibold text-ink-800">{tt("empty")}</p>
                <p className={cn("mt-1 max-w-sm text-sm", listError ? "font-medium text-red-600" : "text-ink-500")}>{listError ?? tt("emptyHint")}</p>
              </div>
            ) : (
              <ol className="space-y-4">
                {rows.map((r, i) => {
                  const e = errors[r.key] ?? {};
                  const price = toInt(r.price);
                  const net = Number.isNaN(price) ? null : price - Math.round((price * rate) / 100);
                  const id = (f: RowField) => `${r.key}-${f}`;
                  const aria = (f: RowField) => ({ "aria-invalid": !!e[f] || undefined, "aria-describedby": e[f] ? `${id(f)}-error` : undefined });
                  return (
                    <li
                      key={r.key}
                      className={cn(
                        "rounded-2xl border p-4 transition-colors sm:p-5",
                        r.is_active ? "border-ink-200 bg-white" : "border-dashed border-ink-200 bg-ink-50/60",
                        Object.keys(e).length > 0 && "border-red-200",
                      )}
                    >
                      {/* Row header */}
                      <div className="mb-4 flex flex-wrap items-center gap-2">
                        <span className="grid size-7 place-items-center rounded-lg bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
                        <span className="font-semibold text-ink-900">{r.name.trim() || tt("item", { n: i + 1 })}</span>
                        {r.sold > 0 && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{tt("sold", { count: r.sold })}</span>}
                        <div className="ml-auto flex items-center gap-1">
                          <label className="mr-1 flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-600">
                            <span className="hidden sm:inline">{r.is_active ? tt("onSale") : tt("hidden")}</span>
                            <span className="relative inline-flex">
                              <input
                                type="checkbox"
                                checked={r.is_active}
                                onChange={(ev) => update(r.key, { is_active: ev.target.checked })}
                                className="peer sr-only"
                                aria-label={tt("onSale")}
                              />
                              <span className="h-6 w-11 rounded-full bg-ink-200 transition-colors peer-checked:bg-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-100" />
                              <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                            </span>
                          </label>
                          <IconBtn label={tt("moveUp")} disabled={i === 0} onClick={() => move(i, -1)}>
                            <ArrowUp className="size-4" aria-hidden />
                          </IconBtn>
                          <IconBtn label={tt("moveDown")} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                            <ArrowDown className="size-4" aria-hidden />
                          </IconBtn>
                          <IconBtn label={tt("remove")} danger onClick={() => remove(r)} title={r.sold > 0 ? tt("removeSold") : tt("remove")}>
                            <Trash2 className="size-4" aria-hidden />
                          </IconBtn>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
                        <Field id={id("name")} label={tt("name")} required error={e.name} className="col-span-2 lg:col-span-1">
                          <input id={id("name")} value={r.name} onChange={(ev) => update(r.key, { name: ev.target.value })} maxLength={60} placeholder={tt("namePh")} className={inputCls(!!e.name)} {...aria("name")} />
                        </Field>
                        <Field id={id("price")} label={tt("price")} required error={e.price}>
                          <div className="relative">
                            <input
                              id={id("price")}
                              inputMode="numeric"
                              autoComplete="off"
                              value={r.price}
                              onChange={(ev) => update(r.key, { price: digits(ev.target.value) })}
                              placeholder="5000"
                              className={cn(inputCls(!!e.price), "pr-16 tabular-nums")}
                              {...aria("price")}
                            />
                            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-400">FCFA</span>
                          </div>
                        </Field>
                        <Field id={id("quota")} label={tt("quota")} required error={e.quota}>
                          <input
                            id={id("quota")}
                            inputMode="numeric"
                            autoComplete="off"
                            value={r.quota}
                            onChange={(ev) => update(r.key, { quota: digits(ev.target.value) })}
                            placeholder="100"
                            className={cn(inputCls(!!e.quota), "tabular-nums")}
                            {...aria("quota")}
                          />
                        </Field>
                      </div>

                      {net !== null && !e.price && (
                        <p className="mt-2 text-xs text-ink-500">
                          {price === 0 ? tt("freeNote") : tt("youGet", { net: formatFcfa(net, locale), rate })}
                        </p>
                      )}

                      <Field id={id("description")} label={tt("desc")} optionalLabel={t("optional")} error={e.description} className="mt-4">
                        <input
                          id={id("description")}
                          value={r.description}
                          onChange={(ev) => update(r.key, { description: ev.target.value })}
                          maxLength={160}
                          placeholder={tt("descPh")}
                          className={inputCls(!!e.description)}
                        />
                      </Field>

                      <button
                        type="button"
                        onClick={() => update(r.key, { more: !r.more })}
                        aria-expanded={r.more}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 outline-none hover:text-brand-800"
                      >
                        {tt("more")}
                        <ChevronDown className={cn("size-3.5 transition-transform", r.more && "rotate-180")} aria-hidden />
                      </button>
                      <div className={cn("grid transition-[grid-template-rows] duration-200", r.more ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                        <div className="overflow-hidden" inert={!r.more}>
                          <Field id={id("seat_prefix")} label={tt("prefix")} optionalLabel={t("optional")} hint={tt("prefixHint")} error={e.seat_prefix} className="mt-3 max-w-xs">
                            <input
                              id={id("seat_prefix")}
                              value={r.seat_prefix}
                              onChange={(ev) => update(r.key, { seat_prefix: ev.target.value.toUpperCase().slice(0, 10) })}
                              placeholder="VIP-"
                              className={inputCls(!!e.seat_prefix)}
                              {...aria("seat_prefix")}
                            />
                          </Field>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => add()}
                disabled={rows.length >= MAX}
                className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-dashed border-brand-300 px-5 text-sm font-semibold text-brand-700 outline-none transition-colors hover:border-brand-500 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="size-4" aria-hidden />
                {tt("add")}
              </button>
              <span className="text-xs text-ink-400">{tt("max", { max: MAX })}</span>
            </div>
          </FormSection>
        </div>

        {/* Summary and tips */}
        <aside className="min-w-0 space-y-6 xl:sticky xl:top-24 xl:self-start">
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink-100">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
              <Coins className="size-5 text-brand-600" aria-hidden />
              {tt("summary")}
            </h2>
            <p className="mt-1 text-sm text-ink-500">{tt("count", { count: summary.count })}</p>
            <dl className="mt-4 divide-y divide-ink-100 text-sm">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-ink-600">{tt("capacity")}</dt>
                <dd className="font-semibold tabular-nums text-ink-900">{tt("places", { count: summary.capacity })}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-ink-600">{tt("range")}</dt>
                <dd className="text-right font-semibold tabular-nums text-ink-900">
                  {summary.min === null ? "—" : summary.min === summary.max ? fcfa(summary.min) : `${fcfa(summary.min)} – ${fcfa(summary.max!)}`}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-ink-600">{tt("potential")}</dt>
                <dd className="font-semibold tabular-nums text-ink-900">{formatFcfa(summary.gross, locale)}</dd>
              </div>
            </dl>
            <div className="mt-2 rounded-xl bg-emerald-50 px-4 py-3">
              <p className="text-xs font-medium text-emerald-800">{tt("potentialNet")}</p>
              <p className="font-display text-xl font-extrabold tabular-nums text-emerald-700">{formatFcfa(summary.net, locale)}</p>
              <p className="text-[11px] text-emerald-700/80">{tt("afterCommission", { rate })}</p>
            </div>
          </section>

          <section className="rounded-2xl bg-brand-50/70 p-5 ring-1 ring-brand-100">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
              <Lightbulb className="size-5 text-amber-500" aria-hidden />
              {t("tips")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-ink-700">
              {(tt.raw("tips") as string[]).map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <WizardActions
        onBack={back}
        backLabel={t("prev", { step: t("steps.1") })}
        onSaveDraft={() => save(false)}
        nextLabel={t("next", { step: t("steps.3") })}
        busy={busy}
        notice={notice}
      />
    </form>
  );
}

function IconBtn({
  label,
  title,
  disabled,
  danger,
  onClick,
  children,
}: {
  label: string;
  title?: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={title ?? label}
      className={cn(
        "grid size-8 place-items-center rounded-lg text-ink-500 outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-30",
        danger ? "hover:bg-red-50 hover:text-red-600 focus-visible:bg-red-50" : "hover:bg-brand-50 hover:text-brand-700 focus-visible:bg-brand-50",
      )}
    >
      {children}
    </button>
  );
}
