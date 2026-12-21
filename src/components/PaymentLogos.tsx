import { cn } from "@/lib/cn";

// The four mobile money providers of section 9, drawn as wordmarks until the official logo files are supplied.
const PROVIDERS = [
  { key: "wave", label: "Wave", className: "text-sky-500", mark: "≋" },
  { key: "airtel", label: "airtel", sub: "money", className: "text-red-600", mark: "◖" },
  { key: "nita", label: "NITA", className: "text-emerald-700", mark: "◉" },
  { key: "amana", label: "AMANA", className: "text-blue-800", mark: "▲" },
] as const;

export function PaymentLogos({ size = "md", className }: { size?: "sm" | "md"; className?: string }) {
  return (
    <ul className={cn("grid gap-3", size === "md" ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-4", className)}>
      {PROVIDERS.map((p) => (
        <li
          key={p.key}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-xl border border-ink-100 bg-white font-display font-extrabold shadow-sm",
            size === "md" ? "h-14 text-xl" : "h-11 text-xs",
            p.className,
          )}
        >
          <span aria-hidden className={size === "md" ? "text-lg" : "text-[10px]"}>{p.mark}</span>
          <span className="flex flex-col items-center leading-none">
            {p.label}
            {"sub" in p && <span className="text-[0.55em] font-semibold italic">{p.sub}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
