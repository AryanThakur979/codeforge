"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Share2,
  Copy,
  Check,
  Mail,
  Send,
  Linkedin,
  Twitter,
  X as CloseIcon,
  MessageCircle,
} from "lucide-react";
import { siteConfig } from "@/config/site";

interface ShareButtonProps {
  title?: string;
  text?: string;
  url?: string;
  buttonText?: string;
  variant?: "default" | "outline" | "ghost" | "cyan" | "neon";
  size?: "sm" | "md" | "lg";
  className?: string;
  iconOnly?: boolean;
}

export function ShareButton({
  title = `${siteConfig.name} — ${siteConfig.tagline}`,
  text = `Master algorithmic problem solving with interactive 3D visuals and zero barriers on ${siteConfig.name}.`,
  url,
  buttonText = "Share CodeForge",
  variant = "outline",
  size = "md",
  className = "",
  iconOnly = false,
}: ShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Compute absolute share URL (client-safe)
  const getShareUrl = useCallback(() => {
    if (url) {
      if (url.startsWith("http://") || url.startsWith("https://")) return url;
      return `${siteConfig.url}${url.startsWith("/") ? "" : "/"}${url}`;
    }
    if (typeof window !== "undefined") {
      return window.location.href;
    }
    return siteConfig.url;
  }, [url]);

  // Handle Share click (Native mobile share sheet first, then fallback popover)
  const handleShareClick = async () => {
    const shareUrl = getShareUrl();
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || "")
    ) {
      try {
        await navigator.share({
          title,
          text,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err.name === "AbortError") return;
      }
    }
    setIsOpen((prev) => !prev);
  };

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Copy to clipboard
  const handleCopyLink = async () => {
    const shareUrl = getShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is restricted
      const textArea = document.createElement("textarea");
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shareUrl = getShareUrl();
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(text);
  const encodedTitle = encodeURIComponent(title);

  const shareChannels = [
    {
      name: "WhatsApp",
      icon: MessageCircle,
      href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${text} ${shareUrl}`)}`,
      color: "hover:text-emerald-500 hover:bg-emerald-500/10",
    },
    {
      name: "X (Twitter)",
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      color: "hover:text-cyan-400 hover:bg-cyan-500/10",
    },
    {
      name: "LinkedIn",
      icon: Linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      color: "hover:text-blue-500 hover:bg-blue-500/10",
    },
    {
      name: "Telegram",
      icon: Send,
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      color: "hover:text-sky-400 hover:bg-sky-500/10",
    },
    {
      name: "Email",
      icon: Mail,
      href: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${text}\n\n${shareUrl}`)}`,
      color: "hover:text-amber-500 hover:bg-amber-500/10",
    },
  ];

  // Button styling variants
  const sizeClasses =
    size === "sm"
      ? "px-2.5 py-1.5 text-xs gap-1.5"
      : size === "lg"
      ? "px-5 py-3 text-sm gap-2.5 font-bold"
      : "px-3.5 py-2 text-xs gap-2 font-semibold";

  const variantClasses =
    variant === "neon"
      ? "bg-forge-cyan text-white dark:text-slate-950 font-bold shadow-neon-cyan hover:scale-[1.02] active:scale-[0.98]"
      : variant === "cyan"
      ? "bg-forge-cyan/15 text-forge-cyan border border-forge-cyan/30 hover:bg-forge-cyan/25"
      : variant === "ghost"
      ? "text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-surface-secondary"
      : "bg-surface-secondary/70 border border-surface-border text-slate-700 dark:text-gray-200 hover:border-forge-cyan/50 hover:text-forge-cyan shadow-sm";

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleShareClick}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={buttonText}
        className={`inline-flex items-center justify-center rounded-xl transition-all duration-150 min-h-[44px] ${sizeClasses} ${variantClasses} ${className}`}
      >
        <Share2 className="w-4 h-4 shrink-0" />
        {!iconOnly && <span>{buttonText}</span>}
      </button>

      {/* Share Popover Dialog */}
      {isOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Share options"
          aria-modal="true"
          className="absolute right-0 sm:right-auto sm:left-0 mt-2 z-50 w-72 sm:w-80 p-3.5 rounded-2xl bg-surface border border-surface-border shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 space-y-3"
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between pb-2 border-b border-surface-border">
            <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
              Share via
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close share dialog"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-surface-secondary transition-colors"
            >
              <CloseIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Copy Link Bar */}
          <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-surface-secondary/70 border border-surface-border">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 bg-transparent px-2 text-xs font-mono text-slate-600 dark:text-gray-300 truncate focus:outline-none"
              aria-label="Share URL"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all shrink-0 ${
                copied
                  ? "bg-emerald-500 text-white"
                  : "bg-forge-cyan text-white dark:text-background hover:opacity-90"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {/* Social Platform Grid */}
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {shareChannels.map((ch) => {
              const Icon = ch.icon;
              return (
                <a
                  key={ch.name}
                  href={ch.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-2 p-2 rounded-xl text-xs font-medium text-slate-700 dark:text-gray-300 transition-colors border border-transparent hover:border-surface-border ${ch.color}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{ch.name}</span>
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
