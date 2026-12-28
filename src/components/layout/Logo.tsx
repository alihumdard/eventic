import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import icon from "../../../public/images/brand/logo-icon.png";
import iconWhite from "../../../public/images/brand/logo-icon-white.png";
import word from "../../../public/images/brand/logo-word.png";
import wordWhite from "../../../public/images/brand/logo-word-white.png";

/**
 * The client's EvenTIC logo ("e" mark + "eventic" wordmark), laid out side by side so it fits a header bar.
 * `light` uses the white version for dark backgrounds.
 * TODO(client): cut from a PNG; replace with the original vector file (SVG/AI/EPS) when it arrives.
 */
export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("flex shrink-0 items-center gap-2", className)} aria-label="EvenTIC">
      <Image src={light ? iconWhite : icon} alt="" priority sizes="36px" className="h-9 w-auto" />
      <Image src={light ? wordWhite : word} alt="" priority sizes="130px" className="h-[23px] w-auto" />
    </Link>
  );
}
