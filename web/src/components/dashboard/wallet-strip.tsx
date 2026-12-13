"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Banknote, Building2, PiggyBank, Plus, Smartphone } from "lucide-react";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import type { Wallet } from "@/lib/rust-engine";

interface WalletStripProps {
  wallets: Wallet[];
  balances: Record<string, number>;
}

function getWalletTheme(walletType: string) {
  switch (walletType) {
    case "E-Wallet":
      return {
        gradient: "from-teal-700 via-teal-600 to-emerald-500",
        tag: "bg-white/15 text-teal-50",
        icon: Smartphone,
      };
    case "Tabungan":
      return {
        gradient: "from-amber-700 via-amber-600 to-orange-500",
        tag: "bg-white/15 text-amber-50",
        icon: PiggyBank,
      };
    case "Tunai":
      return {
        gradient: "from-slate-800 via-slate-700 to-emerald-800",
        tag: "bg-white/15 text-slate-100",
        icon: Banknote,
      };
    default:
      return {
        gradient: "from-blue-900 via-blue-700 to-indigo-600",
        tag: "bg-white/15 text-blue-50",
        icon: Building2,
      };
  }
}

export function WalletStrip({ wallets, balances }: WalletStripProps) {
  return (
    <section aria-label="Daftar saldo dompet" className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-secondary)]">
          Dompet &amp; Rekening ({wallets.length})
        </h2>
        <Link
          href="/app/pengaturan/#dompet"
          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-ink)] hover:underline"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Kelola Dompet</span>
        </Link>
      </div>

      <div className="app-scroll-strip flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
        {wallets.map((w, idx) => {
          const theme = getWalletTheme(w.type);
          const Icon = theme.icon;
          const liveBal = balances[w.id] ?? w.initialBalance;
          return (
            <motion.div
              key={w.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, type: "spring", stiffness: 320, damping: 28 }}
              whileHover={{ y: -2 }}
              className={`relative min-w-[230px] sm:min-w-0 snap-start overflow-hidden rounded-[18px] bg-gradient-to-br ${theme.gradient} p-4 text-white shadow-md`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/10 blur-xl"
              />
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${theme.tag}`}>
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  {w.type}
                </span>
                <span className="h-2 w-2 rounded-full bg-white/60" aria-hidden="true" />
              </div>
              <div className="relative z-10 mt-3 truncate text-xs font-semibold text-white/85">
                {w.name}
              </div>
              <div className="relative z-10 mt-0.5 text-lg font-extrabold tracking-tight text-white">
                <AnimatedRupiah value={liveBal} />
              </div>
            </motion.div>
          );
        })}

        {wallets.length < 4 && (
          <Link
            href="/app/pengaturan/#dompet"
            className="min-w-[180px] sm:min-w-0 snap-start flex flex-col items-center justify-center gap-1.5 rounded-[18px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/70 p-4 text-xs font-bold text-[var(--ink-secondary)] hover:border-teal-500 hover:text-[var(--accent-ink)] transition-colors"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-ink)]">
              <Plus className="h-4 w-4" />
            </span>
            <span>Tambah Dompet</span>
          </Link>
        )}
      </div>
    </section>
  );
}
