import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/cn";
import wave from "../../public/images/payments/wave.png";
import airtel from "../../public/images/payments/airtel.png";
import nita from "../../public/images/payments/nita.png";
import amana from "../../public/images/payments/amana.png";

// The four mobile money providers of section 9.
// TODO(client): replace with the official logo files from each provider (the NITA file reads "NTA").
export const PAYMENT_PROVIDERS: { key: string; label: string; logo: StaticImageData }[] = [
  { key: "wave", label: "Wave", logo: wave },
  { key: "airtel", label: "Airtel Money", logo: airtel },
  { key: "nita", label: "NITA", logo: nita },
  { key: "amana", label: "AMANA", logo: amana },
];

export function PaymentLogos({ size = "md", className }: { size?: "sm" | "md"; className?: string }) {
  return (
    <ul className={cn("grid gap-3", size === "md" ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-4 gap-2", className)}>
      {PAYMENT_PROVIDERS.map((p) => (
        <li
          key={p.key}
          className={cn(
            "flex items-center justify-center rounded-xl bg-white shadow-sm",
            size === "md" ? "h-14 border border-ink-100 px-6" : "h-12 rounded-lg px-2 lg:h-11 lg:px-1.5",
          )}
        >
          <Image
            src={p.logo}
            alt={p.label}
            sizes={size === "md" ? "120px" : "64px"}
            className={cn("w-auto object-contain", size === "md" ? "h-8" : "h-auto max-h-7 w-full lg:max-h-6")}
          />
        </li>
      ))}
    </ul>
  );
}
