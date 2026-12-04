import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthProviderAvailability, getSafeSessionUser } from "@/auth";
import { SignInClient } from "@/components/auth/SignInClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams?: { callbackUrl?: string; error?: string };
}) {
  const user = await getSafeSessionUser();
  const rawCallback = searchParams?.callbackUrl || "/";
  const safeCallback =
    rawCallback.startsWith("/") && !rawCallback.startsWith("//") ? rawCallback : "/";

  if (user) {
    redirect(safeCallback === "/sign-in" ? "/dashboard" : safeCallback);
  }

  const availability = getAuthProviderAvailability();

  return (
    <SignInClient
      authEnabled={availability.authEnabled}
      githubEnabled={availability.github}
      googleEnabled={availability.google}
      callbackUrl={safeCallback}
      errorCode={searchParams?.error}
    />
  );
}
