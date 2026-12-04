import Link from "next/link";
import { siteConfig, isValidOwnerLink, getOwnerDisplayName } from "@/config/site";
import {
  Terminal,
  Github,
  Linkedin,
  Mail,
  Twitter,
  Instagram,
  Globe,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { ShareButton } from "@/components/ui/ShareButton";

export function Footer() {
  const owner = siteConfig.owner;
  const ownerName = getOwnerDisplayName();

  // Social items list - only render valid, non-empty, non-placeholder links
  // Order: GitHub, LinkedIn, Instagram (and Email only if owner.email is filled)
  const socialLinks = [
    {
      name: "GitHub",
      url: isValidOwnerLink(owner.githubUrl)
        ? owner.githubUrl
        : siteConfig.author.github || siteConfig.links.github,
      icon: Github,
      isMailto: false,
      ariaLabel: `${ownerName} on GitHub`,
    },
    {
      name: "LinkedIn",
      url: isValidOwnerLink(owner.linkedinUrl) ? owner.linkedinUrl : "",
      icon: Linkedin,
      isMailto: false,
      ariaLabel: `${ownerName} on LinkedIn`,
    },
    {
      name: "Instagram",
      url: isValidOwnerLink(owner.instagramUrl) ? owner.instagramUrl : "",
      icon: Instagram,
      isMailto: false,
      ariaLabel: `${ownerName} on Instagram`,
    },
    {
      name: "Email",
      url: owner.email && owner.email.includes("@") ? `mailto:${owner.email}` : "",
      icon: Mail,
      isMailto: true,
      ariaLabel: `Email ${ownerName}`,
    },
    {
      name: "X (Twitter)",
      url: isValidOwnerLink(owner.xUrl) ? owner.xUrl : "",
      icon: Twitter,
      isMailto: false,
      ariaLabel: `${ownerName} on X`,
    },
    {
      name: "Personal Website",
      url: isValidOwnerLink(owner.websiteUrl) ? owner.websiteUrl : "",
      icon: Globe,
      isMailto: false,
      ariaLabel: `${ownerName}'s Website`,
    },
  ].filter((item) => Boolean(item.url));

  return (
    <footer className="w-full border-t border-surface-border bg-surface/30 backdrop-blur-md mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-forge-purple/20 border border-forge-cyan/30">
                <Terminal className="w-4 h-4 text-forge-cyan" />
              </div>
              <span className="text-lg font-bold text-slate-900 dark:text-white font-mono tracking-tight">
                {siteConfig.name}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-gray-400 max-w-sm leading-relaxed">
              {siteConfig.description}
            </p>
            <div className="flex items-center gap-2 text-xs text-forge-cyan font-mono bg-forge-cyan/10 border border-forge-cyan/20 w-fit px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Free forever • Guest mode &amp; optional sync</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-gray-300 uppercase tracking-wider font-mono mb-3">
              Explore
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-gray-400">
              <li>
                <Link href="/problems" className="hover:text-forge-cyan transition-colors">
                  Problems Directory
                </Link>
              </li>
              <li>
                <Link href="/tests" className="hover:text-forge-cyan transition-colors">
                  Test Lab
                </Link>
              </li>
              <li>
                <Link href="/roadmap" className="hover:text-forge-cyan transition-colors">
                  Curated Roadmap
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-forge-cyan transition-colors">
                  Progress Tracker
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-forge-cyan transition-colors">
                  Philosophy &amp; Guide
                </Link>
              </li>
              <li>
                <Link href="/about#creator" className="hover:text-forge-cyan transition-colors">
                  Meet the Creator
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-forge-cyan transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-forge-cyan transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Developer / Open Source & Socials */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-gray-300 uppercase tracking-wider font-mono mb-3">
              Open &amp; Flexible
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-gray-400">
              <li className="flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-forge-amber" />
                <span>Guest Mode &amp; Optional Sync</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-forge-green" />
                <span>Sync Progress Across Devices</span>
              </li>
              <li>
                <a
                  href={siteConfig.repoUrl || siteConfig.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <Github className="w-4 h-4" />
                  <span>GitHub Repository</span>
                </a>
              </li>
            </ul>

            {/* Social Icons row (in order: GitHub, LinkedIn, Instagram, Email) */}
            {socialLinks.length > 0 && (
              <div className="pt-2">
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Social profiles"
                >
                  {socialLinks.map((s) => {
                    const Icon = s.icon;
                    return (
                      <a
                        key={s.name}
                        href={s.url}
                        target={s.isMailto ? undefined : "_blank"}
                        rel={s.isMailto ? undefined : "noopener noreferrer"}
                        aria-label={s.ariaLabel || `${ownerName} on ${s.name}`}
                        className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-surface-border text-slate-600 dark:text-gray-400 hover:text-forge-cyan hover:bg-forge-cyan/10 hover:border-forge-cyan/50 hover:shadow-neon-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forge-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-all duration-200 inline-flex items-center justify-center"
                      >
                        <Icon className="w-4 h-4" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-gray-500 gap-4">
          <p>© {new Date().getFullYear()} {siteConfig.name}. Handcrafted for students and developers worldwide.</p>

          <div className="flex flex-wrap items-center gap-4">
            <ShareButton
              variant="outline"
              size="sm"
              buttonText="Share CodeForge"
            />

            <div className="flex items-center gap-1.5 text-slate-600 dark:text-gray-400">
              <span>Built by</span>
              <Link
                href="/about#creator"
                className="font-semibold text-slate-900 dark:text-white hover:text-forge-cyan underline decoration-forge-cyan/40 hover:decoration-forge-cyan transition-colors"
              >
                {ownerName}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
