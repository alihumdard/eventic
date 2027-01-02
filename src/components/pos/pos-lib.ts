import { API_URL, getToken } from "@/lib/api";

// Shared types and helpers of the box office screens (33 sell, N3 close and report).

export type PosCategory = { id: number; name: string; description: string | null; price: number; left: number };
export type PosEvent = {
  id: number;
  title: string;
  category: string;
  poster_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  venue: string;
  capacity: number;
  sold: number;
  categories: PosCategory[];
};
export type PosOrder = {
  reference: string;
  status: "paid" | "pending" | "cancelled" | "expired" | string;
  total: number;
  buyer_name: string;
  tickets: number;
  items: { name: string | null; quantity: number; line_total: number }[];
  payment: { provider: string; status: string; phone: string | null; failed: string | null } | null;
  created_at: string;
  paid_at: string | null;
};
export type PosTotals = { orders: number; tickets: number; cash: number; mobile: number; total: number; providers?: { provider: string; count: number; amount: number }[] };
export type PosSession = {
  id: number;
  event: PosEvent;
  opened_at: string | null;
  closed_at: string | null;
  opening_float: number;
  totals: PosTotals;
  counted_cash: number | null;
  recent?: PosOrder[];
  checked_in?: number;
};
export type PosState = {
  session: PosSession | null;
  events: PosEvent[];
  providers: { key: string; available: boolean }[];
  max_tickets: number;
};
export type PosReport = {
  session: number;
  event: string;
  venue: string;
  staff: string;
  opened_at: string | null;
  closed_at: string | null;
  opening_float: number;
  orders: number;
  tickets: number;
  cash: number;
  mobile: number;
  total: number;
  providers: { provider: string; count: number; amount: number }[];
  categories: { name: string; tickets: number; amount: number }[];
  cancelled: number;
  expected_cash: number;
  counted_cash: number | null;
  difference: number | null;
  note: string | null;
};

export const PROVIDER_LABEL: Record<string, string> = { wave: "Wave", airtel: "Airtel Money", nita: "NITA", amana: "AMANA" };

/**
 * Opens a PDF of the API (tickets or till report) in a new tab, where it can be printed on the
 * counter printer. The tab is opened before the download so pop-up blockers let it through.
 * Returns false when the download failed.
 */
export async function openPdf(path: string, locale: string): Promise<boolean> {
  const win = window.open("", "_blank");
  try {
    const res = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${getToken() ?? ""}`, "X-Locale": locale, Accept: "application/pdf" } });
    if (!res.ok) throw new Error(String(res.status));
    const url = URL.createObjectURL(await res.blob());
    if (win) win.location.href = url;
    else window.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return true;
  } catch {
    win?.close();
    return false;
  }
}
