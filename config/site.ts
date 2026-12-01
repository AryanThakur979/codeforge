import { SUPPORTED_LANGUAGES_COUNT } from "@/lib/runners/languages.config";

/**
 * PUBLIC OWNER CONFIGURATION
 * NOTE: Everything in the `owner` object below is public and displayed across the
 * creator profile on the About page, the footer, OpenGraph previews, and JSON-LD schema.
 * Fill in your details below. Any field or link left empty (or as a placeholder)
 * will simply NOT render in the UI (no broken links or empty icons).
 */
export const siteConfig = {
  name: "CodeForge",
  tagline: "The Futuristic, Zero-Cost Coding Practice Platform",
  description:
    "Master algorithmic problem solving with interactive 3D visuals, instant in-browser code execution, and zero paid barriers. 100% free forever for students and engineers.",
  url: "https://codeforge-eight-liart.vercel.app",
  repoUrl: "https://github.com/AryanThakur979/codeforge",

  // NOTE: Everything here is public. Fill in your details below.
  owner: {
    name: "YOUR_NAME", // e.g. "Aryan" - replace with your display name
    tagline: "YOUR_TAGLINE", // e.g. "Full-Stack Engineer & Open-Source Creator" - one short line
    shortBio: "YOUR_SHORT_BIO", // e.g. "Building free algorithmic learning tools for students worldwide.\nPassionate about WebAssembly, system runtimes, and developer ergonomics." - 2 to 3 lines
    email: "", // optional (e.g. "you@example.com"), leave empty if you prefer not to display email
    linkedinUrl: "https://www.linkedin.com/in/aryan-bhadoriya-9a2243307",
    githubUrl: "https://github.com/AryanThakur979", // your personal GitHub profile
    xUrl: "", // optional (e.g. "https://x.com/YOUR_HANDLE")
    instagramUrl: "https://www.instagram.com/aryanbhadoriya42/?hl=en",
    websiteUrl: "", // optional personal portfolio URL
    avatarUrl: "", // optional public photo URL or relative path (e.g. "/avatar.jpg") — public image, keep small (under ~200 KB); leave empty for animated initials
  },

  author: {
    name: "Aryan",
    github: "https://github.com/AryanThakur979",
  },
  links: {
    github: "https://github.com/AryanThakur979/codeforge",
    docs: "/about",
  },
  navItems: [
    { label: "Problems", href: "/problems" },
    { label: "Test Lab", href: "/tests" },
    { label: "Roadmap", href: "/roadmap" },
    { label: "Dashboard", href: "/dashboard" },
    { label: "About", href: "/about" },
  ],
  stats: {
    problemsCount: "3,000+",
    languagesSupported: `${SUPPORTED_LANGUAGES_COUNT}+ Verified Languages`,
    cost: "100% Free",
    runtimeTarget: "0ms Backend Wait",
  },
};

export function isValidOwnerLink(url?: string): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (
    trimmed.includes("YOUR_") ||
    trimmed.includes("YOUR_GITHUB") ||
    trimmed.includes("YOUR_LINKEDIN") ||
    trimmed.includes("YOUR_HANDLE")
  ) {
    return false;
  }
  return true;
}

export function getOwnerDisplayName(): string {
  const name = siteConfig.owner.name;
  if (!name || name === "YOUR_NAME") {
    return siteConfig.author.name || "Aryan";
  }
  return name;
}

export type SiteConfig = typeof siteConfig;
