import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig, getOwnerDisplayName } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy (Draft)",
  description: `Privacy Policy draft for ${siteConfig.name} describing browser storage, optional OAuth sync, AI services, and account deletion.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPolicyPage() {
  const owner = siteConfig.owner;
  const ownerName = getOwnerDisplayName();
  const hasEmail = Boolean(owner.email && owner.email.includes("@"));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs font-mono text-amber-800 dark:text-amber-300">
        DRAFT DOCUMENT: This Privacy Policy is an honest starter draft provided for transparency and must be reviewed by the site owner ({ownerName}) before final publishing.
      </div>

      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-sm text-slate-600 dark:text-gray-400">
          Last updated: December 2026 • Applies to {siteConfig.name} ({siteConfig.url})
        </p>
      </div>

      <div className="space-y-6 text-sm text-slate-700 dark:text-gray-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            1. Guest Mode vs. Optional Sign-In
          </h2>
          <p>
            You can use {siteConfig.name} without creating an account. In Guest Mode, your solved problem progress, submission attempts, code drafts, scratchpad notes, and quiz history stay locally in your browser&apos;s <code className="font-mono text-xs px-1 py-0.5 rounded bg-surface-secondary">localStorage</code>.
          </p>
          <p>
            If you choose to sign in using GitHub or Google OAuth, we receive only your basic profile information provided by that OAuth provider: <strong>display name</strong>, <strong>email address</strong>, and <strong>avatar URL</strong>, plus the provider account identifier used to recognize your account. We do not use password login and we do not automatically merge separate GitHub and Google accounts by email.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            2. What Is Synced to Our Database
          </h2>
          <p>
            When signed in, we store your progress summary in our PostgreSQL database (hosted on Neon): solved problem status and timestamps, attempt counts, daily activity counts, test lab quiz/mock history, hint usage counters, and display preferences (such as theme or preferred language).
          </p>
          <p>
            <strong>Your source code drafts, submitted solution code, and scratchpad notes or drawings are NOT stored in our database.</strong> Code drafts and scratchpad data stay strictly on your local browser.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            3. Code Execution &amp; Third-Party Services
          </h2>
          <ul className="list-disc list-inside space-y-1.5">
            <li>
              <strong>In-Browser Execution</strong>: JavaScript, TypeScript, and Python 3 (Pyodide WebAssembly) run inside sandboxed Web Workers in your browser.
            </li>
            <li>
              <strong>External Judge</strong>: Compiled and server-side languages (such as C, C++, Java, Go, Rust) transmit your source code and standard input to an external compilation judge (Judge0) only when you click Run Tests or Submit.
            </li>
            <li>
              <strong>AI Hints, Forge Assistant &amp; AI Quiz Generator</strong>: Prompts and optional code snippets are sent to our configured AI inference provider only when you explicitly request an AI hint, send a message to the Forge assistant, or generate an AI quiz. Forge chat history (up to the last 8 messages) remains strictly in your browser&apos;s session storage, and your code is included only when you enable &quot;Include my code&quot;.
            </li>
            <li>
              <strong>Rate Limiting &amp; Analytics</strong>: Server endpoints use salted, one-way hashed IP identifiers in memory to prevent abuse without logging raw IP addresses. Basic anonymous hosting or platform analytics may also be enabled by the site host.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            4. Exporting &amp; Deleting Your Data
          </h2>
          <p>
            You can export a portable JSON copy of your progress anytime from the{" "}
            <Link href="/dashboard" className="text-forge-cyan underline">
              Dashboard
            </Link>{" "}
            or{" "}
            <Link href="/account" className="text-forge-cyan underline">
              Account page
            </Link>
            . Signed-in users can permanently delete their account and all synced database rows anytime via{" "}
            <Link href="/account" className="text-forge-cyan underline">
              Account &rarr; Delete my account
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            5. Contact
          </h2>
          <p>
            Questions or privacy requests can be sent to <strong>{ownerName}</strong>
            {hasEmail ? (
              <>
                {" "}at{" "}
                <a href={`mailto:${owner.email}`} className="text-forge-cyan underline">
                  {owner.email}
                </a>
              </>
            ) : (
              <>
                {" "}via the project repository at{" "}
                <a
                  href={siteConfig.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-forge-cyan underline"
                >
                  {siteConfig.repoUrl}
                </a>
              </>
            )}
            .
          </p>
        </section>
      </div>
    </div>
  );
}
