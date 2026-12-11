"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Cloud,
  KeyRound,
  LayoutDashboard,
  Lock,
  PieChart,
  Plus,
  ReceiptText,
  RefreshCw,
  Settings,
} from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { PwaInstallButton } from "@/components/ui/pwa-install-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { PageTransition } from "@/components/motion/page-transition";
import { QuickAddSheet } from "./quick-add-sheet";
import { useWorkspace } from "@/lib/workspace-store";
import { formatIsoShortId } from "@/lib/local-date";
import { cn, formatRp } from "@/lib/format";
import { PRICING, resolveCheckoutUrl } from "@/lib/supabase-rpc";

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
  const { analytics, authState, isPro, syncStatus } = useWorkspace();
  const [quickOpen, setQuickOpen] = useState(false);
  const closeQuick = useCallback(() => setQuickOpen(false), []);

  if (authState === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] px-4">
        <div className="prism-surface w-full max-w-sm rounded-[26px] p-7 text-center space-y-4">
          <div className="flex justify-center">
            <BrandMark />
          </div>
          <div className="mx-auto h-7 w-7 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            Memverifikasi status keanggotaan Pro...
          </p>
        </div>
      </div>
    );
  }

  if (!isPro) {
    return (
      <div className="min-h-screen flex flex-col justify-between bg-[var(--bg-canvas)] text-[var(--ink-primary)] px-4 py-6 sm:px-6">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
          <Link href="/">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle responsiveLabel />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] hover:border-teal-500/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Beranda</span>
            </Link>
          </div>
        </div>

        <main className="mx-auto my-10 w-full max-w-lg">
          <div className="prism-glass-card rounded-[28px] p-6 sm:p-8 text-center space-y-5 shadow-xl">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
              <Lock className="h-6 w-6" />
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-ink)]">
                Akses Member Pro
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
                Masuk dengan akun Pro untuk membuka aplikasi.
              </h1>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
                Aplikasi SakuRapi tersedia khusus untuk pelanggan aktif{" "}
                <strong className="text-[var(--ink-primary)]">
                  {formatRp(PRICING.promoPrice)}/{PRICING.billingPeriod}
                </strong>
                . Masuk dengan akun Pro atau klaim akses pembayaran Lynk.id kamu.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <Link
                href="/masuk/"
                className="btn-prism flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold"
              >
                <KeyRound className="h-4 w-4" />
                <span>Masuk Akun / Klaim Lynk.id</span>
              </Link>
              <a
                href={resolveCheckoutUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] py-3 text-xs sm:text-sm font-bold text-[var(--ink-primary)] hover:border-teal-500/50 transition-colors"
              >
                <span>Langganan Pro {formatRp(PRICING.promoPrice)}/bln via Lynk.id</span>
                <ArrowRight className="h-4 w-4 text-[var(--accent)]" />
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 border-t border-[var(--border-default)] text-xs font-semibold text-[var(--ink-secondary)]">
              <Link href="/harga/" className="hover:text-[var(--ink-primary)]">
                Lihat Rincian Paket
              </Link>
              <span>·</span>
              <Link href="/simulator/" className="hover:text-[var(--ink-primary)]">
                Coba Simulator Gaji
              </Link>
            </div>
          </div>
        </main>

        <footer className="text-center text-[11px] text-[var(--ink-muted)]">
          SakuRapi · Pembayaran resmi melalui Lynk.id
        </footer>
      </div>
    );
  }

  const cycleRange = analytics
    ? `${formatIsoShortId(analytics.cycle.startIso)} – ${formatIsoShortId(analytics.cycle.endIso)}`
    : "Memuat siklus...";

  const syncLabel =
    syncStatus === "syncing"
      ? "Menyinkronkan..."
      : syncStatus === "error"
        ? "Gagal Sinkron"
        : "Cloud Pro Aktif";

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
              ) : (
                <Cloud className="h-3.5 w-3.5 text-emerald-500" />
              )}
              <span>{syncLabel}</span>
            </span>
          </div>

          <PwaInstallButton className="w-full" />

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

          <div className="hidden lg:flex items-center gap-2.5 text-xs text-[var(--ink-secondary)]">
            <span className="font-semibold text-[var(--ink-primary)]">Siklus {cycleRange}</span>
            {analytics && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-ink)]">
                {analytics.cycle.daysRemaining} hari menuju gajian
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="lg:hidden rounded-full border border-[var(--border-default)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)]"
            >
              Web
            </Link>
            <PwaInstallButton compact className="lg:hidden" />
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
