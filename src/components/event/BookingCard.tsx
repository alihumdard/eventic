"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatFcfa } from "@/lib/format";
import type { TicketCategory } from "@/lib/types";

/** Ticket picker on the event page (screen 03). The order itself is placed on the checkout page (screen 14). */
export function BookingCard({
  slug,
  categories,
  maxPerOrder,
  onSale,
  cancelled = false,
}: {
  slug: string;
  categories: TicketCategory[];
  maxPerOrder: number;
  onSale: boolean;
  cancelled?: boolean;
}) {
  const t = useTranslations("event");
  const locale = useLocale();
  const firstAvailable = categories.find((c) => !c.sold_out);
  const [selectedId, setSelectedId] = useState(firstAvailable?.id ?? null);
  const [qty, setQty] = useState(1);

  const selected = categories.find((c) => c.id === selectedId) ?? null;
  const max = Math.max(1, Math.min(maxPerOrder, selected?.remaining ?? maxPerOrder));
  const quantity = Math.min(qty, max);
  const canBuy = onSale && selected !== null && !selected.sold_out;

  return (
    <section
      id="tickets"
      aria-labelledby="tickets-title"
      className="scroll-mt-28 overflow-hidden rounded-3xl bg-white shadow-[0_18px_50px_rgb(46_16_101/0.14)] ring-1 ring-ink-100"
    >
      <div className="bg-brand-gradient px-5 pb-16 pt-5 sm:px-6">
        <h2 id="tickets-title" className="font-display text-2xl font-extrabold text-white">
          {t("bookTitle")}
        </h2>
      </div>

      <div className="-mt-11 px-4 pb-5 sm:px-5">
        {/* Ticket categories */}
        <div role="radiogroup" aria-labelledby="tickets-title" className="divide-y divide-ink-100 overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_rgb(46_16_101/0.12)] ring-1 ring-ink-100">
          {categories.map((c) => {
            const active = c.id === selectedId;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={c.sold_out || !onSale}
                onClick={() => setSelectedId(c.id)}
                className={cn(
                  "flex w-full items-start gap-3 px-4 py-4 text-left transition-colors disabled:cursor-not-allowed",
                  active ? "bg-brand-50/70" : "hover:bg-ink-50",
                  c.sold_out && "opacity-60",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors",
                    active ? "border-brand-600" : "border-ink-300",
                  )}
                  aria-hidden
                >
                  {active && <span className="size-2.5 rounded-full bg-brand-600" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink-900">{c.name}</span>
                  {c.description && <span className="mt-0.5 block text-xs leading-relaxed text-ink-500">{c.description}</span>}
                  <span className={cn("mt-1 block text-xs font-medium", c.sold_out ? "text-rose-600" : "text-ink-400")}>
                    {c.sold_out ? t("soldOut") : t("remaining", { count: c.remaining })}
                  </span>
                </span>
                <span className="shrink-0 whitespace-nowrap font-display text-base font-extrabold text-brand-700">
                  {formatFcfa(c.price, locale)}
                </span>
              </button>
            );
          })}
        </div>

        {onSale ? (
          <>
            {/* Quantity */}
            <div className="mt-5 flex items-center justify-between gap-4">
              <span className="font-semibold text-ink-800">{t("quantity")}</span>
              <div className="flex items-center rounded-xl ring-1 ring-ink-200">
                <button
                  type="button"
                  onClick={() => setQty(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1 || !canBuy}
                  aria-label={t("decrease")}
                  className="grid size-10 place-items-center rounded-l-xl text-ink-700 transition hover:bg-ink-50 disabled:opacity-40"
                >
                  <Minus className="size-4" />
                </button>
                <output aria-live="polite" className="w-10 text-center font-bold text-ink-900">
                  {quantity}
                </output>
                <button
                  type="button"
                  onClick={() => setQty(Math.min(max, quantity + 1))}
                  disabled={quantity >= max || !canBuy}
                  aria-label={t("increase")}
                  className="grid size-10 place-items-center rounded-r-xl text-ink-700 transition hover:bg-ink-50 disabled:opacity-40"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
            <p className="mt-1.5 text-right text-xs text-ink-400">{t("maxPerOrder", { max: maxPerOrder })}</p>

            {/* Total + buy */}
            <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-ink-200 pt-4">
              <span className="text-sm font-medium text-ink-500">{t("total")}</span>
              <span className="font-display text-2xl font-extrabold text-ink-900">
                {formatFcfa(selected ? selected.price * quantity : null, locale)}
              </span>
            </div>
            {canBuy ? (
              <Link
                href={`/checkout/${slug}?ticket=${selected.id}&qty=${quantity}`}
                className={buttonClasses("primary", "lg", "mt-4 w-full bg-brand-gradient shadow-[0_10px_24px_rgb(124_58_237/0.35)] hover:opacity-95")}
              >
                {t("buy")}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-center text-sm font-semibold text-rose-700">{cancelled ? t("cancelled") : t("soldOut")}</p>
            )}
          </>
        ) : (
          <p className="mt-5 rounded-xl bg-ink-50 px-4 py-3 text-center text-sm font-medium text-ink-600">{t("notOnSale")}</p>
        )}
      </div>
    </section>
  );
}
