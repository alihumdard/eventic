import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** Ticket mark + wordmark. `light` for dark backgrounds. */
export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2", className)} aria-label="EvenTIC">
      <svg viewBox="0 0 40 32" className="h-8 w-10 shrink-0" aria-hidden>
        <defs>
          <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a855f7" />
            <stop offset="1" stopColor="#6d28d9" />
          </linearGradient>
        </defs>
        <path
          d="M6 4h28a3 3 0 0 1 3 3v5a4 4 0 0 0 0 8v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-5a4 4 0 0 0 0-8V7a3 3 0 0 1 3-3z"
          fill="url(#logo-g)"
          transform="rotate(-12 20 16)"
        />
        <path d="M15 11.5h11M15 16h8M15 20.5h11" stroke="white" strokeWidth="2.4" strokeLinecap="round" transform="rotate(-12 20 16)" />
      </svg>
      <span className={cn("font-display text-2xl font-extrabold tracking-tight", light ? "text-white" : "text-brand-800")}>
        Even<span className={light ? "text-brand-300" : "text-brand-600"}>TIC</span>
      </span>
    </Link>
  );
}
