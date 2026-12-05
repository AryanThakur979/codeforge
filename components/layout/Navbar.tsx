"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { siteConfig } from "@/config/site";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { EffectsMenu } from "@/components/effects/EffectsMenu";
import { ShareButton } from "@/components/ui/ShareButton";
import { useAuthSync, SyncStatusChip } from "@/components/auth/ProgressSyncProvider";
import {
  Menu,
  X,
  Sparkles,
  Terminal,
  LogIn,
  User,
  LayoutDashboard,
  LogOut,
  ChevronDown,
} from "lucide-react";

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const { authEnabled, user, openSignOutModal } = useAuthSync();

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [userMenuOpen]);

  const userInitial = (user?.name || "U").trim().charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-surface-border bg-background/80 backdrop-blur-xl transition-colors duration-200">
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-forge-purple/20 via-surface to-forge-cyan/20 border border-forge-cyan/30 shadow-neon-cyan group-hover:border-forge-cyan group-hover:scale-105 transition-all duration-300">
            <Terminal className="w-5 h-5 text-forge-cyan group-hover:text-slate-900 dark:group-hover:text-white transition-colors" />
            <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-forge-cyan to-forge-purple opacity-20 blur-sm group-hover:opacity-60 transition duration-300" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white font-mono flex items-center gap-1 transition-colors">
              {siteConfig.name}
              <span className="inline-block w-2 h-2 rounded-full bg-forge-cyan animate-pulse" />
            </span>
            <span className="text-[10px] tracking-wider text-slate-500 dark:text-gray-400 font-mono uppercase -mt-1 transition-colors">
              Zero-Cost Coding
            </span>
          </div>
        </Link>

        {/* Desktop Nav Items */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2">
          {siteConfig.navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className={`relative px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "text-forge-cyan bg-forge-cyan/15 border border-forge-cyan/30 shadow-sm font-semibold"
                    : "text-slate-700 hover:text-slate-950 dark:text-gray-300 dark:hover:text-white hover:bg-surface-secondary/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Action Controls & Auth */}
        <div className="hidden md:flex items-center gap-2.5">
          <SyncStatusChip compact />
          <ShareButton variant="ghost" size="sm" buttonText="Share" />
          <EffectsMenu />
          <ThemeToggle />

          {authEnabled && !user && (
            <Link
              href="/sign-in"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-forge-cyan/40 bg-forge-cyan/10 text-forge-cyan text-xs font-mono font-bold hover:bg-forge-cyan/20 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in</span>
            </Link>
          )}

          {authEnabled && user && (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                aria-label="Account menu"
                className="min-h-[44px] min-w-[44px] inline-flex items-center gap-2 px-2 py-1.5 rounded-xl border border-surface-border bg-surface-secondary/80 hover:border-forge-cyan/50 transition-colors"
              >
                {user.image ? (
                  <img
                    src={user.image}
                    alt={user.name || "User avatar"}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-forge-cyan/20 text-forge-cyan font-mono text-xs font-bold flex items-center justify-center">
                    {userInitial}
                  </span>
                )}
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-gray-400" />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-52 rounded-2xl border border-surface-border bg-surface shadow-2xl p-1.5 z-50 space-y-1"
                >
                  <div className="px-3 py-2 border-b border-surface-border">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {user.name || "Learner"}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-gray-400 capitalize">
                      {user.provider} account
                    </div>
                  </div>
                  <Link
                    href="/account"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-mono text-slate-700 dark:text-gray-200 hover:bg-surface-secondary hover:text-forge-cyan transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span>Account</span>
                  </Link>
                  <Link
                    href="/dashboard"
                    prefetch={false}
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-mono text-slate-700 dark:text-gray-200 hover:bg-surface-secondary hover:text-forge-cyan transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Dashboard</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false);
                      openSignOutModal();
                    }}
                    className="min-h-[44px] w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-mono text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <Link
            href="/problems"
            prefetch={false}
            className="min-h-[44px] relative inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white dark:text-slate-950 bg-forge-cyan hover:opacity-90 transition-all shadow-neon-cyan hover:scale-[1.02] active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4" />
            <span>Start Practice</span>
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <div className="flex md:hidden items-center gap-2">
          <EffectsMenu />
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 rounded-lg border border-surface-border text-slate-700 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white hover:bg-surface-secondary transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5 text-forge-cyan" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-surface-border bg-background/95 backdrop-blur-2xl px-4 pt-2 pb-6 space-y-2 animate-in slide-in-from-top-2 duration-200">
          {siteConfig.navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`min-h-[44px] flex items-center px-4 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? "text-forge-cyan bg-forge-cyan/15 border border-forge-cyan/30 font-semibold"
                    : "text-slate-700 hover:text-slate-950 dark:text-gray-300 dark:hover:text-white hover:bg-surface-secondary/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {authEnabled && !user && (
            <Link
              href="/sign-in"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-mono font-bold text-forge-cyan border border-forge-cyan/30 bg-forge-cyan/10"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in</span>
            </Link>
          )}

          {authEnabled && user && (
            <div className="pt-2 border-t border-surface-border space-y-1.5">
              <div className="px-4 py-1 flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-white truncate">
                  {user.name || "Signed in"}
                </span>
                <SyncStatusChip compact />
              </div>
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-gray-300 hover:bg-surface-secondary"
              >
                <User className="w-4 h-4 text-forge-cyan" />
                <span>Account Settings</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openSignOutModal();
                }}
                className="min-h-[44px] w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>
          )}

          <div className="pt-2">
            <Link
              href="/problems"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 rounded-lg text-sm font-bold text-white dark:text-slate-950 bg-forge-cyan shadow-neon-cyan"
            >
              <Sparkles className="w-4 h-4" />
              <span>Start Practice Free</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
