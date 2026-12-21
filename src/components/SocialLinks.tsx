import { site, type SocialNetwork } from "@/lib/site";
import { cn } from "@/lib/cn";
import { SOCIAL_ICONS } from "./icons";

/** Social icons; each one becomes a link once its URL is set in lib/site.ts. */
export function SocialLinks({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  return (
    <ul className={cn("flex items-center gap-3", className)}>
      {(Object.keys(SOCIAL_ICONS) as SocialNetwork[]).map((key) => {
        const { icon: Icon, label } = SOCIAL_ICONS[key];
        const url = site.social[key];
        const icon = <Icon className={cn("size-4", iconClassName)} />;
        return (
          <li key={key}>
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className="transition-opacity hover:opacity-75">
                {icon}
              </a>
            ) : (
              <span title={label}>{icon}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
