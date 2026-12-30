import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/wordmark";
import { requireUser } from "@/lib/auth";
import { logoutAction } from "../actions";
export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const a = "font-semibold underline-offset-8 hover:underline decoration-2 decoration-brown";
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-8 gap-y-3 px-5 py-4 sm:px-8">
          <Link href="/admin" aria-label="Dashboard home"><Wordmark /></Link>
          <nav aria-label="Dashboard" className="flex gap-6"><Link className={a} href="/admin">Sample requests</Link><Link className={a} href="/admin/enquiries">Enquiries</Link></nav>
          <form action={logoutAction} className="ml-auto flex items-center gap-4 text-sm"><span className="text-muted">{user.name} · {user.role === "admin" ? "Admin" : "Reviewer"}</span><button className="font-semibold underline underline-offset-4">Sign out</button></form>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:py-10">{children}</main>
    </>
  );
}
