// Shapes returned by the Laravel API (/api/v1).

export type Role = "buyer" | "organizer" | "box_office" | "gate" | "super_admin";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  locale: "fr" | "en";
  avatar_url?: string | null;
  unread_notifications?: number;
  role: Role;
  status: "active" | "suspended";
  email_verified: boolean;
  organizer?: { id: number; name: string; status: "pending" | "verified" | "suspended" } | null;
}

export interface TicketCategory {
  id: number;
  name: string;
  description: string | null;
  price: number;
  remaining: number;
  sold_out: boolean;
}

export interface EventSummary {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  category: string;
  venue_name: string;
  venue_address: string | null;
  city: string;
  starts_at: string;
  ends_at: string | null;
  poster_url: string | null;
  is_featured: boolean;
  is_on_sale: boolean;
  /** Only on the event page: "cancelled" shows the cancellation notice. */
  status?: string;
  max_tickets_per_order: number;
  price_from: number | null;
  currency: string;
  organizer?: { name: string; slug: string };
  ticket_categories?: TicketCategory[];
  /** Optional page sections filled in by the organizer (empty ones are hidden). */
  details?: EventDetails;
  /** Set when the API was unreachable and the design snapshot is shown (no booking possible). */
  demo?: boolean;
}

export interface EventDetails {
  highlights: string[];
  video_url: string | null;
  gallery: string[];
  speakers: { name: string; role: string | null; photo_url: string | null }[];
  faqs: { question: string; answer: string }[];
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number; per_page: number };
}

/** GET /events: a page of events plus the filter sidebar counts. */
export interface EventList {
  data: EventSummary[];
  meta: Paginated<EventSummary>["meta"] & { facets: { cities: string[]; categories: Record<string, number>; max_price: number } };
}

export interface HomeData {
  featured: EventSummary[];
  upcoming: EventSummary[];
  categories: Record<string, number>;
  cities: string[];
  /** Real platform figures (no invented numbers). */
  stats: { events: number; tickets_sold: number; organizers: number };
  testimonials: { author_name: string; author_role: string | null; quote: string; rating: number; photo_url: string | null }[];
  partners: { name: string; logo_path: string; url: string | null }[];
}
