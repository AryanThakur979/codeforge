import Link from "next/link";
import { siteConfig, isValidOwnerLink, getOwnerDisplayName } from "@/config/site";
import { Metadata } from "next";
import {
  Heart,
  ShieldCheck,
  Cpu,
  Layers,
  Terminal,
  Sparkles,
  Zap,
  Github,
  Linkedin,
  Mail,
  Twitter,
  Instagram,
  Globe,
  Share2,
  MessageSquare,
  Lock,
  Database,
  Bot,
} from "lucide-react";
import { SUPPORTED_LANGUAGES_COUNT } from "@/lib/runners/languages.config";
import { ShareButton } from "@/components/ui/ShareButton";

export const metadata: Metadata = {
  title: `About ${siteConfig.name} — Manifesto & Creator`,
  description:
    `Learn why ${siteConfig.name} was built: zero paywalls, instant in-browser runtimes, multi-language support, and accessible algorithmic education for everyone.`,
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: `About ${siteConfig.name} — Free Forever Coding Education`,
    description:
      `Learn why ${siteConfig.name} was built: zero paywalls, instant in-browser runtimes, multi-language support, and accessible algorithmic education for everyone.`,
    url: `${siteConfig.url}/about`,
    type: "website",
    siteName: siteConfig.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `About ${siteConfig.name} — Free Forever Coding Education`,
    description:
      `Learn why ${siteConfig.name} was built: zero paywalls, instant in-browser runtimes, multi-language support, and accessible algorithmic education for everyone.`,
  },
};

export default function AboutPage() {
  const owner = siteConfig.owner;
  const ownerDisplayName = getOwnerDisplayName();

  // Compute initials for avatar fallback
  const initials = ownerDisplayName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0]?.toUpperCase())
    .slice(0, 2)
    .join("") || "CF";

  // Filter valid social links in order: GitHub, LinkedIn, Instagram, Email
  const socialLinks = [
    {
      name: "GitHub",
      url: isValidOwnerLink(owner.githubUrl)
        ? owner.githubUrl
        : siteConfig.author.github || siteConfig.links.github,
      icon: Github,
      isMailto: false,
      ariaLabel: `${ownerDisplayName} on GitHub`,
    },
    {
      name: "LinkedIn",
      url: isValidOwnerLink(owner.linkedinUrl) ? owner.linkedinUrl : "",
      icon: Linkedin,
      isMailto: false,
      ariaLabel: `${ownerDisplayName} on LinkedIn`,
    },
    {
      name: "Instagram",
      url: isValidOwnerLink(owner.instagramUrl) ? owner.instagramUrl : "",
      icon: Instagram,
      isMailto: false,
      ariaLabel: `${ownerDisplayName} on Instagram`,
    },
    {
      name: "Email",
      url: owner.email && owner.email.includes("@") ? `mailto:${owner.email}` : "",
      icon: Mail,
      isMailto: true,
      ariaLabel: `Email ${ownerDisplayName}`,
    },
    {
      name: "X (Twitter)",
      url: isValidOwnerLink(owner.xUrl) ? owner.xUrl : "",
      icon: Twitter,
      isMailto: false,
      ariaLabel: `${ownerDisplayName} on X`,
    },
    {
      name: "Personal Website",
      url: isValidOwnerLink(owner.websiteUrl) ? owner.websiteUrl : "",
      icon: Globe,
      isMailto: false,
      ariaLabel: `${ownerDisplayName}'s Website`,
    },
  ].filter((s) => Boolean(s.url));

  const feedbackHref = owner.email && owner.email.includes("@")
    ? `mailto:${owner.email}?subject=CodeForge%20Feedback`
    : `${siteConfig.repoUrl || siteConfig.links.github}/issues`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Hero Intro */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forge-cyan/10 border border-forge-cyan/30 text-forge-cyan text-xs font-mono uppercase tracking-wider">
          Manifesto &amp; Philosophy
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Coding Practice Should Be{" "}
          <span className="text-gradient-neon">100% Free Forever.</span>
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-gray-300 max-w-2xl mx-auto leading-relaxed">
          {siteConfig.name} is engineered to provide students and engineers worldwide with a
          blazing-fast, private, and ad-free environment to practice data structures and algorithms.
        </p>
        <div className="pt-2 flex justify-center">
          <ShareButton
            variant="cyan"
            size="md"
            buttonText="Share CodeForge"
          />
        </div>
      </div>

      {/* The Core Mission */}
      <div className="rounded-3xl border border-surface-border bg-surface/50 p-6 sm:p-8 backdrop-blur-xl space-y-4 shadow-glow-card">
        <div className="flex items-center gap-3">
          <Heart className="w-6 h-6 text-rose-500" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">The Manifesto</h2>
        </div>
        <p className="text-slate-700 dark:text-gray-300 leading-relaxed text-sm">
          Technical interviews have become the standard gateway to software engineering careers. Yet,
          aspiring developers often hit paywalls for basic practice, premium problem explanations, and
          debugger access.
        </p>
        <p className="text-slate-700 dark:text-gray-300 leading-relaxed text-sm">
          CodeForge is built on the belief that coding practice tools should be free, open, and
          infinitely accessible. We leverage cutting-edge browser technologies like WebAssembly,
          Pyodide, Web Workers, and WebGL to deliver an interview-grade coding playground directly on
          client devices.
        </p>
      </div>

      {/* Architecture Highlights */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white font-mono flex items-center gap-2">
          <Layers className="w-5 h-5 text-forge-cyan" />
          <span>Under the Hood Architecture</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-surface-border bg-surface/40 backdrop-blur-md space-y-2">
            <Cpu className="w-6 h-6 text-forge-cyan" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Client-Side WASM &amp; Workers</h4>
            <p className="text-xs text-slate-600 dark:text-gray-400 leading-relaxed">
              JavaScript and Python 3 run directly in your browser via isolated Web Workers and Pyodide WebAssembly. Instant feedback with zero server queue.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-surface-border bg-surface/40 backdrop-blur-md space-y-2">
            <ShieldCheck className="w-6 h-6 text-forge-green" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Local-First Privacy</h4>
            <p className="text-xs text-slate-600 dark:text-gray-400 leading-relaxed">
              Your submissions, draft codes, and progress heatmaps are persisted locally in your
              browser&apos;s encrypted storage. No mandatory account creation or tracking.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-surface-border bg-surface/40 backdrop-blur-md space-y-2">
            <Zap className="w-6 h-6 text-forge-amber" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Multi-Language Execution Runtimes</h4>
            <p className="text-xs text-slate-600 dark:text-gray-400 leading-relaxed">
              {SUPPORTED_LANGUAGES_COUNT}+ verified programming languages supported. Browser-native runtimes for JS/Python, and isolated server judge execution for compiled languages.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-surface-border bg-surface/40 backdrop-blur-md space-y-2">
            <Sparkles className="w-6 h-6 text-forge-magenta" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Modern Aesthetic</h4>
            <p className="text-xs text-slate-600 dark:text-gray-400 leading-relaxed">
              Futuristic cyberpunk dark mode, glowing accents, 3D interactive graphics, and smooth
              typography designed for focused algorithmic immersion.
            </p>
          </div>
        </div>
      </div>

      {/* Honest Data & Execution Disclosure */}
      <div className="rounded-3xl border border-surface-border bg-surface/50 p-6 sm:p-8 backdrop-blur-xl space-y-4 shadow-glow-card">
        <div className="flex items-center gap-2.5">
          <Lock className="w-5 h-5 text-forge-cyan" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">How Your Data &amp; Code Are Handled</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 font-mono text-xs">
          <div className="p-4 rounded-xl border border-surface-border bg-surface-secondary/40 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
              <Cpu className="w-4 h-4 text-forge-cyan" />
              <span>In-Browser Runtimes</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-gray-400 leading-relaxed font-sans">
              JavaScript and Python 3 run completely on your client machine via Web Workers and Pyodide WebAssembly.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-surface-border bg-surface-secondary/40 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
              <Database className="w-4 h-4 text-emerald-500" />
              <span>Server Judge</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-gray-400 leading-relaxed font-sans">
              Compiled languages (C++, Java, Go, Rust, etc.) run in temporary, isolated server sandboxes with automatic CPU and memory limits.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-surface-border bg-surface-secondary/40 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
              <Bot className="w-4 h-4 text-forge-purple" />
              <span>AI Hints on Demand</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-gray-400 leading-relaxed font-sans">
              AI hints and error diagnostics transmit prompt data only when you deliberately click &quot;Open AI Hints&quot; or &quot;Explain Error&quot;.
            </p>
          </div>
        </div>
      </div>

      {/* Meet the Creator Section */}
      <div
        id="creator"
        className="rounded-3xl border border-forge-cyan/30 bg-gradient-to-br from-surface via-surface-secondary/50 to-surface p-6 sm:p-8 backdrop-blur-xl shadow-glow-card space-y-6"
      >
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-forge-cyan" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Meet the Creator</h2>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          {/* Avatar or Initials */}
          {owner.avatarUrl ? (
            <img
              src={owner.avatarUrl}
              alt={ownerDisplayName}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-forge-cyan/40 shadow-neon-cyan shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-forge-purple/20 via-surface to-forge-cyan/20 border-2 border-forge-cyan/40 flex items-center justify-center text-2xl font-black font-mono text-forge-cyan shadow-neon-cyan shrink-0">
              {initials}
            </div>
          )}

          {/* Details */}
          <div className="space-y-2 flex-1 min-w-0">
            <div>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {ownerDisplayName}
              </h3>
              <p className="text-xs font-mono text-forge-cyan font-medium">
                {owner.tagline && owner.tagline !== "YOUR_TAGLINE"
                  ? owner.tagline
                  : "Creator & Lead Architect of CodeForge"}
              </p>
            </div>

            <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed whitespace-pre-line font-sans">
              {owner.shortBio && owner.shortBio !== "YOUR_SHORT_BIO"
                ? owner.shortBio
                : "Passionate about creating open-access developer education, WebAssembly runtimes, and accessible computer science tooling for engineers worldwide."}
            </p>

            {/* Social Buttons & Feedback */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              {socialLinks.map((s) => {
                const Icon = s.icon;
                return (
                  <a
                    key={s.name}
                    href={s.url}
                    target={s.isMailto ? undefined : "_blank"}
                    rel={s.isMailto ? undefined : "noopener noreferrer"}
                    aria-label={s.ariaLabel || `${ownerDisplayName} on ${s.name}`}
                    className="min-w-[44px] min-h-[44px] px-3.5 py-2 rounded-xl bg-forge-cyan/10 dark:bg-forge-cyan/15 text-forge-cyan border border-forge-cyan/30 hover:bg-forge-cyan/20 dark:hover:bg-forge-cyan/25 hover:border-forge-cyan/50 hover:shadow-neon-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-all inline-flex items-center gap-2 text-xs font-mono font-semibold"
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{s.name}</span>
                  </a>
                );
              })}

              {/* Send Feedback Button */}
              <a
                href={feedbackHref}
                target={owner.email ? undefined : "_blank"}
                rel={owner.email ? undefined : "noopener noreferrer"}
                className="min-w-[44px] min-h-[44px] px-3.5 py-2 rounded-xl bg-forge-cyan/10 dark:bg-forge-cyan/15 text-forge-cyan border border-forge-cyan/30 hover:bg-forge-cyan/20 dark:hover:bg-forge-cyan/25 hover:border-forge-cyan/50 hover:shadow-neon-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-all inline-flex items-center gap-2 text-xs font-mono font-semibold"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Send Feedback</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Zero Cost Guarantee */}
      <div className="p-6 rounded-3xl border border-forge-cyan/30 bg-forge-cyan/5 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center sm:text-left">
          <h4 className="text-base font-bold text-slate-900 dark:text-white">Always Free. Zero Paywalls.</h4>
          <p className="text-xs text-slate-600 dark:text-gray-400 max-w-md">
            No credit card, no premium tiers, no locked questions. Start practicing instantly.
          </p>
        </div>
        <Link
          href="/problems"
          className="px-6 py-3 rounded-xl bg-forge-cyan text-white dark:text-background font-bold text-sm shadow-neon-cyan hover:scale-[1.02] transition-transform shrink-0"
        >
          Explore All Problems
        </Link>
      </div>
    </div>
  );
}
