import { notFound } from "next/navigation";

// Any unknown URL: show the site's 404 page (with header and footer) instead of the bare Next.js one.
export default function CatchAll() {
  notFound();
}
