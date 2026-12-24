// Organizer events (create-event wizard, screens 22–27): API shapes and date helpers.

export type OrgEventStatus = "draft" | "published" | "cancelled" | "ended";

export type OrgTicketCategory = {
  id: number | null;
  name: string;
  description: string | null;
  price: number;
  quota: number;
  sold: number;
  seat_prefix: string | null;
  is_active: boolean;
};

export type OrgEvent = {
  id: number;
  slug: string;
  title: string;
  category: string;
  status: OrgEventStatus;
  visibility: "public" | "unlisted" | "private";
  starts_at: string | null;
  ends_at: string | null;
  venue_name: string;
  venue_address: string | null;
  city: string;
  poster_url: string | null;
  capacity: number;
  sold: number;
  price_from: number | null;
  title_fr: string;
  title_en: string | null;
  description_fr: string | null;
  description_en: string | null;
  sales_start: string | null;
  sales_end: string | null;
  max_tickets_per_order: number;
  published_at: string | null;
  categories: OrgTicketCategory[];
  gallery: { index: number; url: string }[];
  video_url: string | null;
  highlights: string[];
  faqs: { question: string; answer: string; question_en?: string | null; answer_en?: string | null }[];
  speakers: { name: string; role: string | null; role_en: string | null; photo_path: string | null; photo_url: string | null }[];
  refund_policy: string | null;
  options: Record<string, boolean>;
  checklist: Record<string, boolean>;
  organizer_verified: boolean;
  commission_rate: number;
};

export const WIZARD_STEPS = [1, 2, 3, 4, 5] as const;
export type WizardStep = (typeof WIZARD_STEPS)[number];

export const NIGER_CITIES = ["Niamey", "Zinder", "Maradi", "Agadez", "Tahoua", "Dosso", "Tillabéri", "Diffa", "Arlit"];

const TZ = "Africa/Niamey";

/** ISO instant → date ("2027-03-10") and time ("18:00") as shown in Niger. */
export function splitIso(iso: string | null | undefined): { date: string; time: string } {
  if (!iso) return { date: "", time: "" };
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

/** Date + time typed in Niger time → the string the API reads in its own (Niger) timezone. */
export function joinDateTime(date: string, time: string): string | null {
  return date ? `${date} ${time || "00:00"}` : null;
}

/** The same value as a real instant (Niger is UTC+1 all year, no daylight saving). */
export function nigerInstant(date: string, time: string): Date | null {
  return date ? new Date(`${date}T${time || "00:00"}:00+01:00`) : null;
}
