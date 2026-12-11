"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Cpu, Plus } from "lucide-react";
import { TiltPrismCard } from "@/components/motion/tilt-prism-card";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { KpiBento } from "@/components/dashboard/kpi-bento";
import { useWorkspace } from "@/lib/workspace-store";
import { formatRp, getCategoryMeta } from "@/lib/format";
import { formatIsoShortId, getLocalIsoDate } from "@/lib/local-date";

export default function AppOverviewPage() {
  const { engine, engineError, workspace, analytics, addTransaction, showToast } = useWorkspace();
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
      <div className="prism-surface rounded-3xl p-6 text-sm text-rose-600 dark:text-rose-400">
        Gagal memuat mesin hitung Rust WASM: {engineError}
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="space-y-4 animate-pulse" aria-busy="true">
        <div className="h-44 rounded-[22px] bg-[var(--bg-subtle)]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
          <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
          <div className="h-24 rounded-2xl bg-[var(--bg-subtle)]" />
        </div>
        <div className="h-48 rounded-2xl bg-[var(--bg-subtle)]" />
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

        <div className="w-full md:w-auto md:min-w-[380px] space-y-1.5">
          <form
            onSubmit={handleQuickSubmit}
            className="flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 pl-4 shadow-sm"
          >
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

      {/* Top Bento: 3D Tilt Prism Safe-to-Spend Card + 4 Crisp KPIs */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <TiltPrismCard className="h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--accent-ink)]">
                Safe-to-Spend Hari Ini · Prism 3D
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface)]/80 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-ink)] border border-teal-500/25">
                <Cpu className="h-3 w-3" />
                Rust i64
              </span>
            </div>

            <div className="my-4">
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
                <AnimatedRupiah value={analytics.safeDaily} />
              </div>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Batas aman jajan per hari setelah menyisihkan tagihan belum lunas & dana buffer.
              </p>
            </div>

            <div className="space-y-2.5 border-t border-[var(--border-default)] pt-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--ink-secondary)]">
                  Sisa Pool:{" "}
                  <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                    {formatRp(analytics.spendablePool)}
                  </strong>
                </span>
                <span className="text-[var(--ink-secondary)]">
                  Buffer:{" "}
                  <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                    {formatRp(workspace.settings.safetyBuffer)}
                  </strong>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]/70">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: cycleProgress / 100 }}
                  transition={{ type: "spring", stiffness: 200, damping: 26 }}
                  style={{ transformOrigin: "left" }}
                  className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-[var(--ink-secondary)] tabular-nums">
                <span>
                  Hari ke-{analytics.cycle.daysElapsed} dari {analytics.cycle.totalDays}
                </span>
                <span>{cycleProgress}% siklus</span>
              </div>
            </div>
          </TiltPrismCard>
        </div>

        <KpiBento analytics={analytics} walletCount={workspace.wallets.length} />
      </div>

      {/* Bottom Row: 14-Day SVG Trend Chart + Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SpendingChart points={analytics.trend14d} safeDaily={analytics.safeDaily} />
        </div>

        <div className="lg:col-span-5 prism-surface rounded-[20px] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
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

            <div className="divide-y divide-[var(--border-default)]">
              <AnimatePresence initial={false}>
                {recentTx.map((tx) => {
                  const cat = getCategoryMeta(tx.categoryId);
                  const walletName =
                    workspace.wallets.find((w) => w.id === tx.walletId)?.name || "Dompet";
                  return (
                    <motion.div
                      key={tx.id}
                      layout
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[var(--ink-primary)]">
                          {tx.title}
                        </div>
                        <div className="truncate text-[11px] text-[var(--ink-secondary)]">
                          {cat.shortName} · {walletName} · {formatIsoShortId(tx.date)}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs font-bold tabular-nums ${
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
          </div>

          <Link
            href="/app/amplop/"
            className="mt-4 flex items-center justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs font-bold text-[var(--ink-primary)] hover:border-teal-500/45 transition-colors"
          >
            <span>Cek status Amplop 50/30/20 bulan ini</span>
            <ArrowUpRight className="h-4 w-4 text-[var(--accent)]" />
          </Link>
        </div>
      </div>
    </div>
  );
}
