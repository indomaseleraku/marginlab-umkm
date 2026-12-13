"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { CalendarClock, CheckCircle2, Plus, ShieldAlert, Target, Trash2 } from "lucide-react";
import { useWorkspace } from "@/lib/workspace-store";
import { formatRp } from "@/lib/format";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import { CategoryBadge } from "@/components/dashboard/category-badge";

export default function TagihanPage() {
  const {
    workspace,
    analytics,
    markBillPaid,
    addBill,
    deleteBill,
    addGoal,
    contributeGoal,
    deleteGoal,
  } = useWorkspace();

  const [billName, setBillName] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [billDue, setBillDue] = useState("15");
  const [billIsDebt, setBillIsDebt] = useState(false);

  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalMonthly, setGoalMonthly] = useState("");

  if (!analytics) {
    return <div className="h-64 rounded-[22px] bg-[var(--bg-subtle)] animate-pulse" />;
  }

  const cycleKey = analytics.cycle.cycleKey;
  const dsrPct = analytics.dsrPct;
  const unpaidCount = workspace.bills.filter((b) => b.paidCycle !== cycleKey).length;
  const dsrTone =
    dsrPct > 30
      ? "text-rose-600 dark:text-rose-400"
      : dsrPct > 20
        ? "text-amber-600 dark:text-amber-400"
        : "text-emerald-600 dark:text-emerald-400";
  const dsrBadge =
    dsrPct > 30
      ? { label: "Kritis (>30%)", cls: "bg-rose-500/15 text-rose-700 dark:text-rose-300" }
      : dsrPct > 20
        ? { label: "Waspada (20-30%)", cls: "bg-amber-500/15 text-amber-800 dark:text-amber-300" }
        : { label: "Sehat (≤20%)", cls: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" };

  const handleAddBill = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(billAmount) || 0);
    if (!billName.trim() || amt <= 0) return;
    addBill({
      name: billName.trim(),
      amount: amt,
      dueDay: Math.min(28, Math.max(1, Number(billDue) || 15)),
      categoryId: billIsDebt ? "cicilan" : "hunian",
      walletId: workspace.wallets[0]?.id || "w-bca",
      isDebt: billIsDebt,
    });
    setBillName("");
    setBillAmount("");
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Math.round(Number(goalTarget) || 0);
    const monthly = Math.round(Number(goalMonthly) || 500_000);
    if (!goalName.trim() || target <= 0) return;
    addGoal({
      name: goalName.trim(),
      targetAmount: target,
      currentAmount: 0,
      monthlyPlan: Math.max(50_000, monthly),
    });
    setGoalName("");
    setGoalTarget("");
    setGoalMonthly("");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
          Tagihan, PayLater &amp; Target Tabungan
        </h1>
        <p className="text-xs text-[var(--ink-secondary)]">
          Setiap tagihan belum lunas otomatis memotong batas aman harian agar kamu tidak pernah kecele di tanggal jatuh tempo.
        </p>
      </div>

      {/* Top Focal Hero + DSR Gauge */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-7 app-hero-emerald rounded-[24px] p-5 sm:p-6 space-y-3">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-200">
              <CalendarClock className="h-4 w-4" />
              Sisa Tagihan Siklus Ini
            </span>
            <span className="rounded-full bg-white/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-100">
              {unpaidCount === 0 ? "Semua Lunas" : `${unpaidCount} belum lunas`} · {cycleKey}
            </span>
          </div>
          <div className="relative z-10 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            <AnimatedRupiah value={analytics.unpaidBillsTotal} />
          </div>
          <p className="relative z-10 text-xs text-emerald-100/75 leading-relaxed">
            Klik <strong className="text-white">Tandai Lunas</strong> saat sudah dibayar agar langsung tercatat rapi di riwayat mutasi.
          </p>
        </div>

        <div className="md:col-span-5 app-card rounded-[24px] p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-extrabold text-[var(--ink-primary)]">
                  Rasio Cicilan (DSR)
                </div>
                <span className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${dsrBadge.cls}`}>
                  {dsrBadge.label}
                </span>
              </div>
            </div>
            <span className={`font-mono text-xl font-extrabold tabular-nums ${dsrTone}`}>
              {dsrPct.toFixed(1).replace(".", ",")}%
            </span>
          </div>

          <div className="space-y-2">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: Math.min(1, dsrPct / 40) }}
                transition={{ type: "spring", stiffness: 220, damping: 26 }}
                style={{ transformOrigin: "left" }}
                className={`h-full w-full rounded-full ${
                  dsrPct > 30 ? "bg-rose-500" : dsrPct > 20 ? "bg-amber-500" : "bg-emerald-500"
                }`}
              />
            </div>
            <p className="text-[11px] text-[var(--ink-secondary)]">
              Batas sehat cicilan maksimal 20% dari pemasukan (waspada 20–30%, kritis &gt;30%).
            </p>
          </div>
        </div>
      </div>

      {/* Bills List + Add Bill */}
      <section className="app-card app-region-contain rounded-[22px] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
            Daftar Tagihan Rutin &amp; PayLater ({workspace.bills.length})
          </h2>
        </div>

        {workspace.bills.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 py-8 px-4 text-center space-y-1.5">
            <p className="text-sm font-bold text-[var(--ink-primary)]">Belum ada tagihan rutin tercatat</p>
            <p className="text-xs text-[var(--ink-secondary)]">
              Tambahkan kos, listrik, internet, atau cicilan PayLater di bawah agar batas aman harianmu akurat.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-default)]/70">
            {workspace.bills.map((bill) => {
              const isPaid = bill.paidCycle === cycleKey;
              return (
                <div key={bill.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryBadge categoryId={bill.categoryId || (bill.isDebt ? "cicilan" : "hunian")} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-bold text-[var(--ink-primary)]">{bill.name}</span>
                        {bill.isDebt && (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                            Cicilan / PayLater
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--ink-secondary)] font-mono tabular-nums">
                        Jatuh tempo tgl {bill.dueDay} · <strong className="text-[var(--ink-primary)]">{formatRp(bill.amount)}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isPaid ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Lunas Siklus Ini
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markBillPaid(bill.id)}
                        className="btn-prism rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                      >
                        Tandai Lunas
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteBill(bill.id)}
                      aria-label={`Hapus tagihan ${bill.name}`}
                      className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={handleAddBill} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-3 border-t border-[var(--border-default)]">
          <input
            type="text"
            value={billName}
            onChange={(e) => setBillName(e.target.value)}
            placeholder="Nama tagihan (misal: Listrik / Kredivo)"
            className="sm:col-span-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="number"
            min={1}
            value={billAmount}
            onChange={(e) => setBillAmount(e.target.value)}
            placeholder="Nominal Rp"
            className="sm:col-span-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="number"
            min={1}
            max={28}
            value={billDue}
            onChange={(e) => setBillDue(e.target.value)}
            aria-label="Tanggal jatuh tempo"
            placeholder="Tgl (1-28)"
            className="sm:col-span-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
          />
          <label className="sm:col-span-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={billIsDebt}
              onChange={(e) => setBillIsDebt(e.target.checked)}
              className="accent-emerald-600"
            />
            Utang
          </label>
          <button
            type="submit"
            className="sm:col-span-2 btn-prism inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah
          </button>
        </form>
      </section>

      {/* Savings Goals */}
      <section className="app-card app-region-contain rounded-[22px] p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
            <Target className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
              Target Tabungan &amp; Dana Darurat ({workspace.goals.length})
            </h2>
            <p className="text-[11px] text-[var(--ink-secondary)]">
              Pantau progres dana darurat, DP, atau rencana liburan dengan satu klik setor.
            </p>
          </div>
        </div>

        {workspace.goals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 py-8 px-4 text-center space-y-1.5">
            <p className="text-sm font-bold text-[var(--ink-primary)]">Belum ada target tabungan</p>
            <p className="text-xs text-[var(--ink-secondary)]">
              Buat target pertamamu di bawah, misalnya Dana Darurat 6x pengeluaran bulanan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {workspace.goals.map((g) => {
              const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
              const remain = Math.max(0, g.targetAmount - g.currentAmount);
              const monthsLeft = g.monthlyPlan > 0 ? Math.ceil(remain / g.monthlyPlan) : 0;
              return (
                <div
                  key={g.id}
                  className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/75 p-4 space-y-3 hover:border-emerald-500/35 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CategoryBadge categoryId="tabungan" size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[var(--ink-primary)]">{g.name}</div>
                        <div className="truncate text-[11px] font-mono text-[var(--ink-secondary)] tabular-nums">
                          {formatRp(g.currentAmount)} / {formatRp(g.targetAmount)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        {pct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteGoal(g.id)}
                        aria-label={`Hapus target ${g.name}`}
                        className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: pct / 100 }}
                      transition={{ type: "spring", stiffness: 220, damping: 26 }}
                      style={{ transformOrigin: "left" }}
                      className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[var(--ink-secondary)] font-medium">
                      {remain === 0 ? "Target tercapai" : `Estimasi ~${monthsLeft} bulan lagi`}
                    </span>
                    <button
                      type="button"
                      onClick={() => contributeGoal(g.id, Math.min(remain || 250_000, g.monthlyPlan || 250_000))}
                      className="rounded-full border border-emerald-500/35 bg-[var(--accent-soft)]/80 px-3 py-1 text-[11px] font-bold text-[var(--accent-ink)] cursor-pointer hover:bg-[var(--accent-soft)] transition-colors"
                    >
                      + Setor {formatRp(g.monthlyPlan || 250_000)}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={handleAddGoal} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-3 border-t border-[var(--border-default)]">
          <input
            type="text"
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            placeholder="Nama target baru (misal: Dana Darurat)"
            className="sm:col-span-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="number"
            min={1}
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            placeholder="Target Rp"
            className="sm:col-span-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="number"
            min={1}
            value={goalMonthly}
            onChange={(e) => setGoalMonthly(e.target.value)}
            placeholder="Setoran/bln"
            className="sm:col-span-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="sm:col-span-2 btn-prism inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Buat
          </button>
        </form>
      </section>
    </div>
  );
}
