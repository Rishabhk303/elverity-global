import { ButtonLink } from "@/components/button";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
export const metadata = { title: "Page not found" };
export default function NotFound() {
  return (<><Header /><main id="main" className="wrap py-28"><h1 className="h-display">We can&apos;t find that page</h1><p className="lead mt-5">The link may be out of date, or the product may have moved.</p><div className="mt-8"><ButtonLink href="/products">Explore Products</ButtonLink></div></main><Footer /></>);
}
