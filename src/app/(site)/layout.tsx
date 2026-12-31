import { DemoBanner } from "@/components/demo";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (<><DemoBanner /><Header /><main id="main">{children}</main><Footer /></>);
}
