"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatFcfa } from "@/lib/format";

export type SalesPoint = { date: string; revenue: number; orders: number };

function shortDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(iso + "T00:00:00Z"))
    .replace(".", "");
}

function compact(n: number, locale: string) {
  return new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

/** One series (daily sales in FCFA): brand area + 2px line, crosshair tooltip, table view for screen readers. */
export function SalesChart({ series }: { series: SalesPoint[] }) {
  const t = useTranslations("dashboard.organizer");
  const locale = useLocale();
  const [table, setTable] = useState(false);

  return (
    <div>
      <div className="h-56 sm:h-64" role="img" aria-label={t("chartLabel")}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--color-ink-100)" />
            <XAxis
              dataKey="date"
              tickFormatter={(d: string) => shortDate(d, locale)}
              tick={{ fontSize: 12, fill: "var(--color-ink-500)" }}
              tickLine={false}
              axisLine={{ stroke: "var(--color-ink-200)" }}
              minTickGap={24}
            />
            <YAxis
              tickFormatter={(v: number) => compact(v, locale)}
              tick={{ fontSize: 12, fill: "var(--color-ink-500)" }}
              tickLine={false}
              axisLine={false}
              width={44}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ stroke: "var(--color-brand-300)", strokeWidth: 1, strokeDasharray: "4 4" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0]!.payload as SalesPoint;
                return (
                  <div className="rounded-xl bg-white px-3 py-2 text-xs shadow-lg ring-1 ring-ink-100">
                    <p className="font-semibold text-ink-900">{shortDate(p.date, locale)}</p>
                    <p className="mt-1 text-ink-700">
                      {t("revenue")} : <span className="font-semibold text-ink-900">{formatFcfa(p.revenue, locale)}</span>
                    </p>
                    <p className="text-ink-500">{t("ordersLabel", { count: p.orders })}</p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="var(--color-brand-600)"
              strokeWidth={2}
              fill="url(#salesFill)"
              activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2, fill: "var(--color-brand-600)" }}
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <button type="button" onClick={() => setTable((v) => !v)} className="mt-2 text-xs font-semibold text-brand-700 hover:underline" aria-expanded={table}>
        {table ? t("hideTable") : t("showTable")}
      </button>
      {table && (
        <div className="mt-2 max-h-56 overflow-auto rounded-xl ring-1 ring-ink-100">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-ink-50 text-ink-600">
              <tr>
                <th className="px-3 py-2 font-semibold">{t("date")}</th>
                <th className="px-3 py-2 text-right font-semibold">{t("revenue")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {series.map((p) => (
                <tr key={p.date}>
                  <td className="px-3 py-1.5 text-ink-700">{shortDate(p.date, locale)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-ink-900">{formatFcfa(p.revenue, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
