import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FileClock } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api";

const SLUGS = ["terms", "privacy"] as const;
type Slug = (typeof SLUGS)[number];
type Props = { params: Promise<{ locale: string; slug: string }> };
type LegalPage = { slug: string; title: string; body: string };

/** The text the super admin wrote in Admin > Content, or null while it is not published. */
async function getPage(slug: Slug, locale: string): Promise<LegalPage | null> {
  try {
    return await api<LegalPage>(`/pages/${slug}`, { locale, revalidate: 60 });
  } catch {
    return null;
  }
}

function slugOf(s: string): Slug {
  if (!SLUGS.includes(s as Slug)) notFound();
  return s as Slug;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  const page = await getPage(slugOf(slug), locale);
  return { title: page?.title ?? t(`names.${slugOf(slug)}`) };
}

type Block = { kind: "h" | "p" | "ul"; lines: string[] };

/** Plain text only (no HTML): blank line = new paragraph, "## " = heading, "- " = list item. */
function parse(text: string): Block[] {
  const out: Block[] = [];
  let cur: Block | null = null;
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      cur = null;
    } else if (line.startsWith("## ")) {
      out.push({ kind: "h", lines: [line.slice(3)] });
      cur = null;
    } else {
      const kind = line.startsWith("- ") ? "ul" : "p";
      if (!cur || cur.kind !== kind) out.push((cur = { kind, lines: [] }));
      cur.lines.push(kind === "ul" ? line.slice(2) : line);
    }
  }
  return out;
}

function Body({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-ink-700">
      {parse(text).map((b, i) =>
        b.kind === "h" ? (
          <h2 key={i} className="pt-4 font-display text-xl font-extrabold text-ink-900">
            {b.lines[0]}
          </h2>
        ) : b.kind === "ul" ? (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {b.lines.map((l, j) => (
              <li key={j}>{l}</li>
            ))}
          </ul>
        ) : (
          <p key={i} className="whitespace-pre-line">
            {b.lines.join("\n")}
          </p>
        ),
      )}
    </div>
  );
}

/** Terms of use and privacy policy (linked from the sign-up form and the footer). The texts are the client's. */
export default async function Page({ params }: Props) {
  const { locale, slug: raw } = await params;
  setRequestLocale(locale);
  const slug = slugOf(raw);
  const t = await getTranslations("legal");
  const page = await getPage(slug, locale);
  const other: Slug = slug === "terms" ? "privacy" : "terms";

  return (
    <div className="bg-ink-50/60 py-10 sm:py-14">
      <article className="container-page max-w-3xl">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink-100 sm:p-10">
          <h1 className="font-display text-3xl font-extrabold leading-tight text-ink-900 text-balance sm:text-4xl">{page?.title ?? t(`names.${slug}`)}</h1>
          <div className="mt-6 border-t border-ink-100 pt-6">
            {page ? (
              <Body text={page.body} />
            ) : (
              <div className="flex flex-col items-center py-8 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                  <FileClock className="size-7" aria-hidden />
                </span>
                <p className="mt-4 font-semibold text-ink-900">{t("pendingTitle")}</p>
                <p className="mt-1 max-w-md text-sm text-ink-500">{t("pendingText")}</p>
                <Link href="/contact" className="mt-5 text-sm font-semibold text-brand-700 hover:underline">
                  {t("contact")}
                </Link>
              </div>
            )}
          </div>
        </div>
        <p className="mt-6 text-center text-sm">
          <Link href={`/legal/${other}`} className="font-semibold text-brand-700 hover:underline">
            {t(`names.${other}`)}
          </Link>
        </p>
      </article>
    </div>
  );
}
