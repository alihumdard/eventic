"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Link2 } from "lucide-react";
import { FacebookIcon, WhatsappIcon, XIcon } from "@/components/icons";

/** Share links for the current page: Facebook, X, WhatsApp and copy link. */
export function ShareButtons({ title }: { title: string }) {
  const t = useTranslations("event");
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => setUrl(window.location.href.split("#")[0]), []);

  const u = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const links = [
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, icon: FacebookIcon },
    { label: "X", href: `https://twitter.com/intent/tweet?url=${u}&text=${text}`, icon: XIcon },
    { label: "WhatsApp", href: `https://wa.me/?text=${text}%20${u}`, icon: WhatsappIcon },
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard refused: nothing to do */
    }
  };

  const btn =
    "grid size-10 place-items-center rounded-full bg-white text-brand-700 ring-1 ring-ink-200 transition hover:bg-brand-50 hover:ring-brand-300";

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {links.map(({ label, href, icon: Icon }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={btn}>
          <Icon className="size-4" />
        </a>
      ))}
      <button type="button" onClick={copy} aria-label={copied ? t("copied") : t("copyLink")} title={copied ? t("copied") : t("copyLink")} className={btn}>
        {copied ? <Check className="size-4 text-emerald-600" /> : <Link2 className="size-4" />}
      </button>
    </div>
  );
}
