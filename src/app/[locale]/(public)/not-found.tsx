import { NotFoundContent } from "@/components/layout/NotFoundContent";

// Website 404: rendered inside the public layout, so the header and footer stay.
export default function PublicNotFound() {
  return <NotFoundContent />;
}
