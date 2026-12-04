import NextAuth, { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { isDatabaseConfigured, upsertOAuthUser } from "@/lib/db";

function cleanEnv(val?: string): string {
  return (val || "").trim().replace(/^["']|["']$/g, "");
}

export function getAuthProviderAvailability() {
  const hasSecret = cleanEnv(process.env.AUTH_SECRET).length > 0;
  const hasDb = isDatabaseConfigured();
  const githubConfigured =
    cleanEnv(process.env.AUTH_GITHUB_ID).length > 0 &&
    cleanEnv(process.env.AUTH_GITHUB_SECRET).length > 0;
  const googleConfigured =
    cleanEnv(process.env.AUTH_GOOGLE_ID).length > 0 &&
    cleanEnv(process.env.AUTH_GOOGLE_SECRET).length > 0;

  const canAuthenticate = hasSecret && hasDb && (githubConfigured || googleConfigured);

  return {
    authEnabled: canAuthenticate,
    github: canAuthenticate && githubConfigured,
    google: canAuthenticate && googleConfigured,
  };
}

function buildAuthConfig(): NextAuthConfig {
  const secret = cleanEnv(process.env.AUTH_SECRET);
  const githubId = cleanEnv(process.env.AUTH_GITHUB_ID);
  const githubSecret = cleanEnv(process.env.AUTH_GITHUB_SECRET);
  const googleId = cleanEnv(process.env.AUTH_GOOGLE_ID);
  const googleSecret = cleanEnv(process.env.AUTH_GOOGLE_SECRET);

  const providers: NextAuthConfig["providers"] = [];

  if (githubId && githubSecret) {
    providers.push(
      GitHub({
        clientId: githubId,
        clientSecret: githubSecret,
      })
    );
  }

  if (googleId && googleSecret) {
    providers.push(
      Google({
        clientId: googleId,
        clientSecret: googleSecret,
      })
    );
  }

  return {
    providers,
    // Fall back gracefully during zero-env builds; actual login routes reject when authEnabled=false
    secret: secret || "build-time-guest-placeholder-never-active",
    trustHost: true,
    session: {
      strategy: "jwt",
      maxAge: 30 * 24 * 60 * 60, // 30 days
    },
    pages: {
      signIn: "/sign-in",
      error: "/sign-in",
    },
    cookies: {
      sessionToken: {
        options: {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
        },
      },
    },
    callbacks: {
      async signIn({ user, account }) {
        if (!getAuthProviderAvailability().authEnabled) {
          return false;
        }
        if (!account?.provider || !account?.providerAccountId) {
          return false;
        }
        try {
          const dbUserId = await upsertOAuthUser({
            provider: account.provider,
            providerAccountId: account.providerAccountId,
            name: user.name,
            email: user.email,
            image: user.image,
          });
          if (!dbUserId) return false;
          (user as any).dbUserId = dbUserId;
          (user as any).oauthProvider = account.provider;
          return true;
        } catch (err) {
          console.error("[Auth] Failed during sign-in persistence:", (err as Error)?.message);
          return false;
        }
      },
      async jwt({ token, user, account }) {
        if (user && (user as any).dbUserId) {
          token.dbUserId = (user as any).dbUserId;
          token.provider = (user as any).oauthProvider || account?.provider || token.provider;
        }
        return token;
      },
      async session({ session, token }) {
        if (session.user) {
          (session.user as any).id = String(token.dbUserId || "");
          (session.user as any).provider = String(token.provider || "");
        }
        return session;
      },
    },
  };
}

const nextAuthInstance = NextAuth(() => buildAuthConfig());

export const handlers = nextAuthInstance.handlers;
export const auth = nextAuthInstance.auth;
export const signIn = nextAuthInstance.signIn;
export const signOut = nextAuthInstance.signOut;

export interface SafeSessionUser {
  id: string;
  provider: string;
  name?: string | null;
  image?: string | null;
}

/**
 * Safely reads the current authenticated user without throwing when env secrets are absent.
 */
export async function getSafeSessionUser(): Promise<SafeSessionUser | null> {
  if (!getAuthProviderAvailability().authEnabled) {
    return null;
  }
  try {
    const session = await auth();
    const u = session?.user as any;
    if (!u || typeof u.id !== "string" || !u.id) {
      return null;
    }
    return {
      id: u.id,
      provider: typeof u.provider === "string" ? u.provider : "oauth",
      name: typeof u.name === "string" ? u.name : null,
      image: typeof u.image === "string" ? u.image : null,
    };
  } catch {
    return null;
  }
}
