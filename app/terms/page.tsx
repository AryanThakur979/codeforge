import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig, getOwnerDisplayName } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms of Service (Draft)",
  description: `Terms of Service draft for using ${siteConfig.name}, optional OAuth accounts, code sandboxes, and AI-assisted learning tools.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  const owner = siteConfig.owner;
  const ownerName = getOwnerDisplayName();
  const hasEmail = Boolean(owner.email && owner.email.includes("@"));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs font-mono text-amber-800 dark:text-amber-300">
        DRAFT DOCUMENT: These Terms of Service are a plain-language starter draft and must be reviewed by the site owner ({ownerName}) before final publishing.
      </div>

      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Terms of Service
        </h1>
        <p className="text-sm text-slate-600 dark:text-gray-400">
          Last updated: December 2026 • {siteConfig.name}
        </p>
      </div>

      <div className="space-y-6 text-sm text-slate-700 dark:text-gray-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            1. Educational Purpose
          </h2>
          <p>
            {siteConfig.name} is a free educational platform built for practicing algorithms, problem solving, and technical assessment concepts. Content and tests (including AI-generated hints and practice quizzes) are provided &quot;as is&quot; for study purposes and may occasionally contain errors.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            2. Acceptable Use
          </h2>
          <p>
            When running code or generating AI hints/quizzes, you agree not to abuse rate limits, attempt unauthorized access to backend infrastructure, submit harmful or unlawful content, or use external execution sandboxes for cryptocurrency mining, network scanning, or denial-of-service attacks.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            3. Optional Accounts &amp; Availability
          </h2>
          <p>
            Signing in with GitHub or Google is optional. We aim to preserve synced progress reliably, but we recommend periodically backing up your data via{" "}
            <Link href="/dashboard" className="text-forge-cyan underline">
              Export JSON
            </Link>
            . Accounts may be suspended if used to abuse shared quotas or attack the service, and you can delete your account anytime from{" "}
            <Link href="/account" className="text-forge-cyan underline">
              Account Settings
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            4. Privacy &amp; Contact
          </h2>
          <p>
            Your use of {siteConfig.name} is also governed by our{" "}
            <Link href="/privacy" className="text-forge-cyan underline">
              Privacy Policy
            </Link>
            . Questions may be directed to <strong>{ownerName}</strong>
            {hasEmail ? (
              <>
                {" "}at{" "}
                <a href={`mailto:${owner.email}`} className="text-forge-cyan underline">
                  {owner.email}
                </a>
              </>
            ) : (
              <>
                {" "}via{" "}
                <a
                  href={siteConfig.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-forge-cyan underline"
                >
                  GitHub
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
