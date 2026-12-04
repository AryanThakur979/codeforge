import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSafeSessionUser } from "@/auth";
import { getUserById, isDatabaseConfigured, queryRows } from "@/lib/db";
import { AccountClient } from "@/components/auth/AccountClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account & Sync",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AccountPage() {
  const user = await getSafeSessionUser();
  if (!user) {
    redirect("/sign-in?callbackUrl=/account");
  }

  let dbUser = null;
  let lastSyncAt: string | null = null;
  let progressVersion = 0;

  if (isDatabaseConfigured()) {
    try {
      dbUser = await getUserById(user.id);
      const progRows = await queryRows<{ version: number; updated_at: string }>(
        `SELECT version, updated_at FROM user_progress WHERE user_id = $1 LIMIT 1;`,
        [user.id]
      );
      if (progRows[0]) {
        progressVersion = Number(progRows[0].version) || 0;
        lastSyncAt = progRows[0].updated_at || null;
      }
    } catch {}
  }

  return (
    <AccountClient
      profile={{
        id: user.id,
        name: dbUser?.name ?? user.name ?? null,
        email: dbUser?.email ?? null,
        image: dbUser?.image ?? user.image ?? null,
        provider: dbUser?.provider ?? user.provider,
        createdAt: dbUser?.created_at ?? null,
        lastSyncAt,
        progressVersion,
      }}
    />
  );
}
