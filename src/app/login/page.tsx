import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OtpLoginForm } from "@/components/OtpLoginForm";
import { getCurrentUser } from "@/lib/auth/session";
import { firstParam } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Verify your phone", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const raw = firstParam((await searchParams).next) ?? "/me";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/me";
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="container-page flex justify-center py-10">
      <div className="card w-full max-w-md p-6">
        <h1 className="text-2xl font-bold">Verify you&apos;re a parent</h1>
        <p className="mt-1 mb-6 text-sm text-muted">
          One-time code, no password. Reviews are published as <strong>“Verified Parent”</strong> — never your name,
          number or email.
        </p>
        <OtpLoginForm next={next} />
      </div>
    </div>
  );
}
