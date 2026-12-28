import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import logo from "../../../public/images/brand/logo.png";
import logoWhite from "../../../public/images/brand/logo-white.png";

/**
 * The client's EvenTIC logo as supplied: the "e" mark above "eventic" and its tagline.
 * `light` uses the white version for dark backgrounds.
 * TODO(client): made from a PNG; replace with the original vector file (SVG/AI/EPS) when it arrives.
 */
export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("flex shrink-0 items-center", className)} aria-label="EvenTIC">
      <Image src={light ? logoWhite : logo} alt="" priority sizes="64px" className="h-12 w-auto lg:h-14" />
    </Link>
  );
}
