"use client";

import { motion } from "motion/react";
import { CalendarClock, PiggyBank, TrendingDown, Wallet as WalletIcon } from "lucide-react";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import type { WorkspaceAnalytics } from "@/lib/rust-engine";

interface KpiBentoProps {
  analytics: WorkspaceAnalytics;
  walletCount: number;
}

export function KpiBento({ analytics, walletCount }: KpiBentoProps) {
  const dsrLabel = analytics.dsrPct > 30 ? "Tinggi" : analytics.dsrPct > 20 ? "Waspada" : "Aman";
  const spendRatio =
    analytics.effectiveIncome > 0
      ? ((analytics.cycleExpense / analytics.effectiveIncome) * 100).toFixed(1).replace(".", ",")
      : "0,0";

  const cards = [
    {
      label: "Saldo Likuid",
      icon: WalletIcon,
      badgeBg: "bg-teal-500/15 dark:bg-teal-400/15",
      badgeText: "text-teal-700 dark:text-teal-300",
      body: <AnimatedRupiah value={analytics.totalLiquidBalance} />,
      foot: `${walletCount} dompet aktif`,
      footClass: "text-[var(--accent-ink)] font-semibold",
    },
    {
      label: "Pengeluaran Siklus",
      icon: TrendingDown,
      badgeBg: "bg-rose-500/15 dark:bg-rose-400/15",
      badgeText: "text-rose-700 dark:text-rose-300",
      body: <AnimatedRupiah value={analytics.cycleExpense} />,
      foot: `${spendRatio}% dari pemasukan`,
      footClass: "text-[var(--ink-secondary)] font-mono tabular-nums",
    },
    {
      label: "Tagihan Sisa",
      icon: CalendarClock,
      badgeBg: "bg-amber-500/15 dark:bg-amber-400/15",
      badgeText: "text-amber-700 dark:text-amber-300",
      body: <AnimatedRupiah value={analytics.unpaidBillsTotal} />,
      foot: `Cicilan ${analytics.dsrPct.toFixed(1).replace(".", ",")}% · ${dsrLabel}`,
      footClass:
        analytics.dsrPct > 30
          ? "font-semibold text-rose-600 dark:text-rose-400 font-mono tabular-nums"
          : "font-semibold text-amber-700 dark:text-amber-400 font-mono tabular-nums",
    },
    {
      label: "Laju Tabungan",
      icon: PiggyBank,
      badgeBg: "bg-emerald-500/15 dark:bg-emerald-400/15",
      badgeText: "text-emerald-700 dark:text-emerald-300",
      body: (
        <span className="font-mono tabular-nums">
          {analytics.savingsRate.toFixed(1).replace(".", ",")}%
        </span>
      ),
      foot: analytics.savingsRate >= 20 ? "Di atas target ideal 20%" : "Target ideal 20% / siklus",
      footClass:
        analytics.savingsRate >= 20
          ? "font-semibold text-emerald-700 dark:text-emerald-400"
          : "text-[var(--ink-secondary)]",
    },
  ];

  return (
    <div className="lg:col-span-6 grid grid-cols-2 gap-3">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04, type: "spring", stiffness: 320, damping: 28 }}
            whileHover={{ y: -2 }}
            className="app-card rounded-[20px] p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-bold text-[var(--ink-secondary)]">
                {card.label}
              </span>
              <span
                aria-hidden="true"
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${card.badgeBg} ${card.badgeText}`}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div>
              <div className="text-base sm:text-xl font-extrabold tracking-tight text-[var(--ink-primary)]">
                {card.body}
              </div>
              <p className={`mt-1 text-[10.5px] sm:text-[11px] ${card.footClass}`}>{card.foot}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
