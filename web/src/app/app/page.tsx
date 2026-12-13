"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  ReceiptText,
  Sparkles,
  Wallet as WalletIcon,
} from "lucide-react";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { KpiBento } from "@/components/dashboard/kpi-bento";
import { WalletStrip } from "@/components/dashboard/wallet-strip";
import { CategoryBadge } from "@/components/dashboard/category-badge";
import { useWorkspace } from "@/lib/workspace-store";
import { formatRp, getCategoryMeta } from "@/lib/format";
import { formatIsoShortId, getLocalIsoDate } from "@/lib/local-date";

export default function AppOverviewPage() {
  const {
    engine,
    engineError,
    workspace,
    analytics,
    addTransaction,
    resetToSeed,
    showToast,
  } = useWorkspace();
  const [quickText, setQuickText] = useState("");

  const quickParsed = useMemo(() => {
    if (!engine || !quickText.trim()) return null;
    return engine.parseQuickInput(quickText, workspace.wallets);
  }, [engine, quickText, workspace.wallets]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickParsed) return;
    addTransaction({
      date: getLocalIsoDate(),
      type: quickParsed.type,
      title: quickParsed.title,
      categoryId: quickParsed.categoryId,
      walletId: quickParsed.walletId,
      amount: quickParsed.amount,
    });
    showToast(`Tercatat: ${quickParsed.title} (${formatRp(quickParsed.amount)})`);
    setQuickText("");
  };

  if (engineError) {
    return (
      <div className="app-card rounded-3xl p-6 text-sm text-rose-600 dark:text-rose-400">
        Gagal memuat aplikasi. Silakan muat ulang halaman.
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="space-y-4 animate-pulse" aria-busy="true">
        <div className="h-48 rounded-[24px] bg-[var(--bg-subtle)]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
          <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
          <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
          <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
        </div>
        <div className="h-52 rounded-2xl bg-[var(--bg-subtle)]" />
      </div>
    );
  }

  const cycleProgress = Math.min(
    100,
    Math.round((analytics.cycle.daysElapsed / Math.max(1, analytics.cycle.totalDays)) * 100)
  );
  const recentTx = [...workspace.transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const isFreshAccount =
    workspace.transactions.length === 0 &&
    analytics.totalLiquidBalance === 0 &&
    workspace.settings.monthlyIncome === 0;

  return (
    <div className="space-y-5">
      {/* Header + Inline Quick-Input */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            Ringkasan Keuangan
          </h1>
          <p className="text-xs text-[var(--ink-secondary)]">
            Siklus {formatIsoShortId(analytics.cycle.startIso)} –{" "}
            {formatIsoShortId(analytics.cycle.endIso)} · {analytics.cycle.daysRemaining} hari menuju
            gajian berikutnya
          </p>
        </div>

        <div className="w-full md:w-auto md:min-w-[390px] space-y-1.5">
          <form
            onSubmit={handleQuickSubmit}
            className="flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 pl-4 shadow-sm focus-within:border-teal-500 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <input
              id="app-inline-quick-input"
              name="quickInput"
              type="text"
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              placeholder="Catat cepat: kopi 28rb qris"
              aria-label="Input transaksi cepat satu baris"
              className="min-w-0 flex-1 bg-transparent text-xs sm:text-sm font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
            {quickParsed && (
              <span className="hidden sm:inline-flex rounded-full bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-[10px] font-bold text-[var(--accent-ink)]">
                {quickParsed.categoryName.split(" ")[0]} · {formatRp(quickParsed.amount)}
              </span>
            )}
            <button
              type="submit"
              disabled={!quickParsed}
              className="btn-prism inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Simpan</span>
            </button>
          </form>
          {quickParsed && (
            <div className="sm:hidden flex items-center justify-between rounded-xl bg-[var(--accent-soft)]/70 px-3 py-1.5 text-[11px] font-mono text-[var(--accent-ink)]">
              <span className="truncate font-sans font-semibold">{quickParsed.title}</span>
              <strong className="shrink-0">{formatRp(quickParsed.amount)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Zero-State Quick-Start Onboarding for Brand-New Accounts */}
      {isFreshAccount && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="app-card rounded-[22px] border-teal-500/35 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--accent-ink)]">
                Mulai dalam 1 Menit
              </span>
              <h2 className="mt-1.5 text-sm sm:text-base font-extrabold text-[var(--ink-primary)]">
                Akun kamu masih bersih dari Rp 0 — atur 3 hal ini dulu
              </h2>
            </div>
            <button
              type="button"
              onClick={resetToSeed}
              className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-bold text-[var(--ink-secondary)] hover:border-teal-500/50 hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
            >
              Isi Data Contoh Dulu
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <Link
              href="/app/pengaturan/"
              className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3.5 hover:border-teal-500/45 transition-colors"
            >
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[11px] font-extrabold text-white">
                1
              </span>
              <div>
                <strong className="block text-[var(--ink-primary)]">Isi Gaji &amp; Tgl Gajian</strong>
                <span className="text-[11px] text-[var(--ink-secondary)]">
                  Biar batas aman harian &amp; porsi 50/30/20 terhitung pas.
                </span>
              </div>
            </Link>

            <Link
              href="/app/pengaturan/#dompet"
              className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3.5 hover:border-teal-500/45 transition-colors"
            >
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[11px] font-extrabold text-white">
                2
              </span>
              <div>
                <strong className="block text-[var(--ink-primary)]">Tambah Saldo Dompet</strong>
                <span className="text-[11px] text-[var(--ink-secondary)]">
                  Masukkan saldo BCA, GoPay/QRIS, atau rekening tabungan.
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => document.getElementById("app-inline-quick-input")?.focus()}
              className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3.5 text-left hover:border-teal-500/45 cursor-pointer transition-colors"
            >
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[11px] font-extrabold text-white">
                3
              </span>
              <div>
                <strong className="block text-[var(--ink-primary)]">Catat Transaksi Pertama</strong>
                <span className="text-[11px] text-[var(--ink-secondary)]">
                  Cukup ketik &ldquo;kopi 25rb qris&rdquo; di kolom atas lalu Simpan.
                </span>
              </div>
            </button>
          </div>
        </motion.section>
      )}

      {/* Top Bento: High-Contrast Obsidian-Emerald Hero Anchor + 2x2 KPIs */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            className="app-hero-emerald relative h-full overflow-hidden rounded-[24px] p-5 sm:p-6 text-white flex flex-col justify-between"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-teal-400/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 left-8 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                Batas Aman Hari Ini
              </span>
              <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                {analytics.cycle.daysRemaining} hari lagi
              </span>
            </div>

            <div className="relative z-10 my-5">
              <div className="text-3xl sm:text-[42px] leading-none font-extrabold tracking-tight text-white">
                <AnimatedRupiah value={analytics.safeDaily} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-teal-100/85">
                Batas aman jajan per hari setelah menyisihkan tagihan belum lunas &amp; dana cadangan.
              </p>
            </div>

            <div className="relative z-10 space-y-2.5 border-t border-white/15 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-teal-100/85">
                  Sisa Dana Aman:{" "}
                  <strong className="font-mono text-white tabular-nums">
                    {formatRp(analytics.spendablePool)}
                  </strong>
                </span>
                <span className="text-teal-100/85">
                  Cadangan:{" "}
                  <strong className="font-mono text-white tabular-nums">
                    {formatRp(workspace.settings.safetyBuffer)}
                  </strong>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: cycleProgress / 100 }}
                  transition={{ type: "spring", stiffness: 200, damping: 26 }}
                  style={{ transformOrigin: "left" }}
                  className="h-full w-full rounded-full bg-gradient-to-r from-emerald-300 to-teal-300"
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-teal-100/80 tabular-nums">
                <span>
                  Hari ke-{analytics.cycle.daysElapsed} dari {analytics.cycle.totalDays}
                </span>
                <span>{cycleProgress}% siklus</span>
              </div>
            </div>
          </motion.div>
        </div>

        <KpiBento analytics={analytics} walletCount={workspace.wallets.length} />
      </div>

      {/* Visual Fintech Wallet Strip */}
      <WalletStrip wallets={workspace.wallets} balances={analytics.walletBalances} />

      {/* Bottom Row: Smooth 14-Day SVG Trend Chart + Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          <SpendingChart points={analytics.trend14d} safeDaily={analytics.safeDaily} />
        </div>

        <div className="lg:col-span-5 app-card app-region-contain rounded-[22px] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[var(--ink-primary)]">
              Aktivitas Terbaru
            </h3>
            <Link
              href="/app/transaksi/"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-ink)] hover:underline"
            >
              <span>Lihat semua</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentTx.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/70 p-6 text-center space-y-2.5">
              <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                <ReceiptText className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                Belum ada transaksi tercatat
              </p>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Ketik di kolom Catat Cepat di atas atau tekan tombol + untuk mulai mencatat.
              </p>
              <Link
                href="/app/transaksi/"
                className="btn-prism inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Catat Transaksi Pertama</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence initial={false}>
                {recentTx.map((tx) => {
                  const cat = getCategoryMeta(tx.categoryId);
                  const walletName =
                    workspace.wallets.find((w) => w.id === tx.walletId)?.name || "Dompet";
                  return (
                    <motion.div
                      key={tx.id}
                      layout
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-transparent bg-[var(--bg-canvas)]/75 px-3 py-2.5 hover:border-[var(--border-default)] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryBadge categoryId={tx.categoryId} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[var(--ink-primary)]">
                            {tx.title}
                          </div>
                          <div className="truncate text-[10.5px] text-[var(--ink-secondary)]">
                            {cat.shortName} · {walletName} · {formatIsoShortId(tx.date)}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs font-extrabold tabular-nums ${
                          tx.type === "income"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : tx.type === "transfer"
                              ? "text-sky-600 dark:text-sky-400"
                              : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {tx.type === "income" ? "+" : tx.type === "transfer" ? "" : "-"}
                        {formatRp(tx.amount)}
                      </span>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}

          <Link
            href="/app/amplop/"
            className="flex items-center justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs font-bold text-[var(--ink-primary)] hover:border-teal-500/45 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <WalletIcon className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>Cek status Amplop 50/30/20 bulan ini</span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-[var(--accent)]" />
          </Link>
        </div>
      </div>
    </div>
  );
}
