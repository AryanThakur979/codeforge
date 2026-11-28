import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { SUPPORTED_LANGUAGES_COUNT } from "@/lib/runners/languages.config";

export const metadata: Metadata = {
  title: "Problems Directory — 3,000+ Algorithmic Challenges",
  description:
    `Practice 3,000+ data structures and algorithm interview problems for free on ${siteConfig.name} with multi-language execution in ${SUPPORTED_LANGUAGES_COUNT}+ runtimes.`,
  alternates: {
    canonical: "/problems",
  },
  openGraph: {
    title: `Problems Directory | ${siteConfig.name}`,
    description:
      `Practice 3,000+ data structures and algorithm interview problems for free on ${siteConfig.name} with multi-language execution in ${SUPPORTED_LANGUAGES_COUNT}+ runtimes.`,
    url: `${siteConfig.url}/problems`,
    type: "website",
    siteName: siteConfig.name,
    images: ["/og-image.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: `Problems Directory | ${siteConfig.name}`,
    description:
      `Practice 3,000+ data structures and algorithm interview problems for free on ${siteConfig.name} with multi-language execution in ${SUPPORTED_LANGUAGES_COUNT}+ runtimes.`,
    images: ["/og-image.png"],
  },
};

export default function ProblemsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
