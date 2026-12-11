"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CalendarClock,
  Cloud,
  CloudOff,
  LayoutDashboard,
  PieChart,
  Plus,
  ReceiptText,
  RefreshCw,
  Settings,
} from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { PageTransition } from "@/components/motion/page-transition";
import { QuickAddSheet } from "./quick-add-sheet";
import { useWorkspace } from "@/lib/workspace-store";
import { formatIsoShortId } from "@/lib/local-date";
import { cn } from "@/lib/format";

const APP_NAV = [
  { href: "/app/", label: "Ringkasan", short: "Ringkas", icon: LayoutDashboard },
  { href: "/app/transaksi/", label: "Transaksi", short: "Mutasi", icon: ReceiptText },
  { href: "/app/amplop/", label: "Amplop 50/30/20", short: "Amplop", icon: PieChart },
  { href: "/app/tagihan/", label: "Tagihan & Target", short: "Tagihan", icon: CalendarClock },
  { href: "/app/pengaturan/", label: "Pengaturan", short: "Atur", icon: Settings },
] as const;

function isAppRouteActive(pathname: string, href: string): boolean {
  const normP = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const normH = href.endsWith("/") ? href : `${href}/`;
  if (normH === "/app/") return normP === "/app/";
  return normP.startsWith(normH);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/app/";
  const { analytics, isPro, syncStatus, engine } = useWorkspace();
  const [quickOpen, setQuickOpen] = useState(false);
  const closeQuick = useCallback(() => setQuickOpen(false), []);

  const cycleRange = analytics
    ? `${formatIsoShortId(analytics.cycle.startIso)} – ${formatIsoShortId(analytics.cycle.endIso)}`
    : "Memuat siklus...";

  const syncLabel =
    syncStatus === "syncing"
      ? "Menyinkronkan..."
      : isPro && syncStatus === "error"
        ? "Gagal Sinkron"
        : isPro
          ? "Cloud Pro Aktif"
          : "Preview Lokal";

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop Persistent Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-5">
        <Link href="/app/" className="px-2">
          <BrandMark showBadge />
        </Link>

        <div className="mt-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Siklus Gajian Aktif
          </div>
          <div className="mt-0.5 font-mono text-xs font-bold text-[var(--ink-primary)] tabular-nums">
            {cycleRange}
          </div>
          {analytics && (
            <div className="mt-1 text-[11px] font-semibold text-[var(--accent-ink)]">
              {analytics.cycle.daysRemaining} hari menuju gajian
            </div>
          )}
        </div>

        <nav aria-label="Navigasi aplikasi" className="mt-5 flex-1 space-y-1">
          {APP_NAV.map((item) => {
            const Icon = item.icon;
            const active = isAppRouteActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "text-[var(--accent-ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="app-sidebar-active"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl border border-teal-500/35 bg-[var(--accent-soft)]/70"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[var(--border-default)] pt-4">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
              {syncStatus === "syncing" ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
              ) : isPro ? (
                <Cloud className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <CloudOff className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              )}
              <span>{syncLabel}</span>
            </span>
            {!isPro && (
              <Link href="/harga/" className="font-bold text-[var(--accent-ink)] hover:underline">
                Pro
              </Link>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Website</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/85 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex items-center gap-2.5 lg:hidden">
            <Link href="/app/">
              <BrandMark compact />
            </Link>
          </div>

          <div className="hidden lg:flex items-center gap-3 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-1 font-mono text-[11px]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {engine ? `Rust WASM v${engine.meta.version}` : "Memuat Rust WASM..."}
            </span>
            <span className="font-medium">{cycleRange}</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="lg:hidden rounded-full border border-[var(--border-default)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)]"
            >
              Web
            </Link>
            <ThemeToggle compact className="lg:hidden" />
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setQuickOpen(true)}
              className="btn-prism inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Catat</span>
            </motion.button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 lg:py-6 lg:pb-10">
          <div className="mx-auto max-w-5xl">
            <PageTransition>{children}</PageTransition>
          </div>
        </main>
      </div>

      {/* Mobile 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi bawah aplikasi"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-xl lg:hidden pb-safe"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-center px-1 pt-1.5">
          {APP_NAV.map((item) => {
            const Icon = item.icon;
            const active = isAppRouteActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition-colors",
                  active ? "text-[var(--accent-ink)]" : "text-[var(--ink-muted)]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-bottom-active"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-x-1 inset-y-0.5 rounded-xl bg-[var(--accent-soft)]/70"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{item.short}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <QuickAddSheet open={quickOpen} onClose={closeQuick} />
    </div>
  );
}
