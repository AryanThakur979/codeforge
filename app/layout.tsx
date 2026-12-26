import type { Metadata } from "next";
import "./globals.css";
import { siteConfig, isValidOwnerLink, getOwnerDisplayName } from "@/config/site";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { EffectsProvider } from "@/components/effects/EffectsProvider";
import { ProgressSyncProvider } from "@/components/auth/ProgressSyncProvider";
import { ForgeLoader } from "@/components/agent/ForgeLoader";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — Free In-Browser Coding Practice & Interview Prep`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "LeetCode alternative",
    "coding interview practice",
    "free algorithms",
    "pyodide python in browser",
    "webassembly coding practice",
    "javascript code runner",
    "c++ online judge",
    "data structures",
  ],
  authors: [{ name: getOwnerDisplayName(), url: siteConfig.repoUrl }],
  creator: getOwnerDisplayName(),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} — ${siteConfig.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: ["/og-image.png"],
  },
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const owner = siteConfig.owner;
  const ownerName = getOwnerDisplayName();

  // Social URLs for Person Schema (only valid, non-empty, non-placeholder URLs)
  const githubProfileUrl = isValidOwnerLink(owner.githubUrl)
    ? owner.githubUrl
    : (siteConfig.author.github && isValidOwnerLink(siteConfig.author.github) ? siteConfig.author.github : undefined);

  const ownerSameAs = [
    githubProfileUrl,
    owner.linkedinUrl,
    owner.instagramUrl,
    owner.xUrl,
    owner.websiteUrl,
  ].filter(isValidOwnerLink);

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
  };

  const personSchema: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: ownerName,
  };

  if (owner.tagline && owner.tagline !== "YOUR_TAGLINE") {
    personSchema.jobTitle = owner.tagline;
    personSchema.description = owner.tagline;
  }
  if (owner.email && owner.email.includes("@")) {
    personSchema.email = owner.email;
  }
  if (owner.websiteUrl && isValidOwnerLink(owner.websiteUrl)) {
    personSchema.url = owner.websiteUrl;
  }
  if (owner.avatarUrl) {
    personSchema.image = owner.avatarUrl.startsWith("http")
      ? owner.avatarUrl
      : `${siteConfig.url}${owner.avatarUrl.startsWith("/") ? "" : "/"}${owner.avatarUrl}`;
  }
  if (ownerSameAs.length > 0) {
    personSchema.sameAs = ownerSameAs;
  }

  const jsonLdData = [websiteSchema, personSchema];

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('codeforge_theme');
                if (theme === 'light') {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.classList.add('light');
                } else {
                  document.documentElement.classList.remove('light');
                  document.documentElement.classList.add('dark');
                }
              } catch (e) {}
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLdData),
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </head>
      <body className="antialiased min-h-screen flex flex-col bg-background text-foreground font-sans">
        <EffectsProvider>
          <ProgressSyncProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <ForgeLoader />
          </ProgressSyncProvider>
        </EffectsProvider>
      </body>
    </html>
  );
}
