import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/admin-forms";
import { TextField } from "@/components/fields";
import { Wordmark } from "@/components/wordmark";
import { currentUser } from "@/lib/auth";
import { loginAction } from "../actions";
export const metadata: Metadata = { title: "Team sign in", robots: { index: false, follow: false } };
export default async function Login() {
  if (await currentUser()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center bg-mist px-5 py-12">
      <div className="w-full max-w-md rounded-card bg-white p-8 shadow-card sm:p-10">
        <Wordmark /><h1 className="mt-9 mb-7 text-2xl">Team sign in</h1>
        <ActionForm action={loginAction} submit="Sign in" className="space-y-5"><TextField label="Email" name="email" type="email" autoComplete="username" /><TextField label="Password" name="password" type="password" autoComplete="current-password" /></ActionForm>
      </div>
    </main>
  );
}
