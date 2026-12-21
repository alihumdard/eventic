import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";

// Website screens (01–06): shared header and footer.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
