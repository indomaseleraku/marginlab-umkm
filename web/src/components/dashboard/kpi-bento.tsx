"use client";

import { motion } from "motion/react";
import { CalendarClock, ShieldAlert, TrendingDown, Wallet as WalletIcon } from "lucide-react";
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
      label: "Saldo Likuid Total",
      icon: WalletIcon,
      iconClass: "text-[var(--accent)]",
      body: <AnimatedRupiah value={analytics.totalLiquidBalance} />,
      foot: `${walletCount} dompet aktif`,
      footClass: "text-[var(--accent-ink)] font-semibold",
    },
    {
      label: "Pengeluaran Siklus Ini",
      icon: TrendingDown,
      iconClass: "text-rose-500",
      body: <AnimatedRupiah value={analytics.cycleExpense} />,
      foot: `${spendRatio}% dari pemasukan`,
      footClass: "text-[var(--ink-secondary)] font-mono tabular-nums",
    },
    {
      label: "Tagihan Belum Lunas",
      icon: CalendarClock,
      iconClass: "text-amber-500",
      body: <AnimatedRupiah value={analytics.unpaidBillsTotal} />,
      foot: `Rasio Utang DSR ${analytics.dsrPct.toFixed(1).replace(".", ",")}% · ${dsrLabel}`,
      footClass: "font-semibold text-amber-700 dark:text-amber-400 font-mono tabular-nums",
    },
    {
      label: "Laju Tabungan",
      icon: ShieldAlert,
      iconClass: "text-emerald-500",
      body: (
        <span className="font-mono tabular-nums">
          {analytics.savingsRate.toFixed(1).replace(".", ",")}%
        </span>
      ),
      foot: "Target ideal 20% per siklus gajian",
      footClass: "text-[var(--ink-secondary)]",
    },
  ];

  return (
    <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05, type: "spring", stiffness: 320, damping: 26 }}
            whileHover={{ y: -3 }}
            className="prism-surface rounded-[20px] p-4 flex flex-col justify-between transition-shadow hover:shadow-md"
          >
            <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
              <span className="font-semibold">{card.label}</span>
              <Icon className={`h-4 w-4 ${card.iconClass}`} />
            </div>
            <div className="mt-2 text-lg font-extrabold text-[var(--ink-primary)]">{card.body}</div>
            <p className={`mt-1 text-[11px] ${card.footClass}`}>{card.foot}</p>
          </motion.div>
        );
      })}
    </div>
  );
}
