"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Pencil, PieChart, Sparkles } from "lucide-react";
import { useWorkspace } from "@/lib/workspace-store";
import { CATEGORIES, formatRp } from "@/lib/format";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import { CategoryBadge } from "@/components/dashboard/category-badge";

// Auto-Split 50/30/20 weights across the 6 spendable categories (total 80%, leaving 20% for savings)
const AUTO_SPLIT_WEIGHTS: Record<string, number> = {
  makan: 0.18,
  hunian: 0.17,
  transport: 0.09,
  keluarga: 0.06,
  belanja: 0.2,
  cicilan: 0.1,
};

export default function AmplopPage() {
  const { workspace, analytics, updateBudgetLimit, showToast } = useWorkspace();
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [draftLimit, setDraftLimit] = useState("");

  if (!analytics) {
    return <div className="h-64 rounded-[22px] bg-[var(--bg-subtle)] animate-pulse" />;
  }

  const rawInc = analytics.effectiveIncome;
  const inc = Math.max(1, rawInc);
  const needsAmt = analytics.groupSpent.needs + analytics.groupSpent.debt;
  const wantsAmt = analytics.groupSpent.wants;
  const saveAmt = analytics.groupSpent.savings;

  const needsPct = rawInc > 0 ? Math.round((needsAmt / inc) * 100) : 0;
  const wantsPct = rawInc > 0 ? Math.round((wantsAmt / inc) * 100) : 0;
  const savePct = rawInc > 0 ? Math.round((saveAmt / inc) * 100) : 0;

  const pillars = [
    {
      title: "Kebutuhan & Kewajiban",
      short: "Kebutuhan",
      target: 50,
      actual: needsPct,
      amount: needsAmt,
      idealAmt: Math.round(rawInc * 0.5),
      bar: "from-emerald-400 to-teal-300",
      dot: "bg-emerald-400",
    },
    {
      title: "Keinginan & Gaya Hidup",
      short: "Keinginan",
      target: 30,
      actual: wantsPct,
      amount: wantsAmt,
      idealAmt: Math.round(rawInc * 0.3),
      bar: "from-cyan-400 to-sky-300",
      dot: "bg-cyan-400",
    },
    {
      title: "Tabungan & Dana Darurat",
      short: "Tabungan",
      target: 20,
      actual: savePct,
      amount: saveAmt,
      idealAmt: Math.round(rawInc * 0.2),
      bar: "from-amber-300 to-yellow-200",
      dot: "bg-amber-300",
    },
  ];

  // Segmented SVG Donut Ring geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const totalTracked = needsAmt + wantsAmt + saveAmt;
  const segNeeds = totalTracked > 0 ? (needsAmt / totalTracked) * circumference : 0;
  const segWants = totalTracked > 0 ? (wantsAmt / totalTracked) * circumference : 0;
  const segSave = totalTracked > 0 ? (saveAmt / totalTracked) * circumference : 0;

  const budgetCategories = CATEGORIES.filter((c) => c.group !== "income" && c.group !== "savings");

  const startEdit = (catId: string, curLimit: number) => {
    setEditingCat(catId);
    setDraftLimit(String(curLimit));
  };

  const commitEdit = (catId: string) => {
    const val = Math.max(0, Math.round(Number(draftLimit) || 0));
    updateBudgetLimit(catId, val);
    showToast("Batas amplop diperbarui.");
    setEditingCat(null);
  };

  const handleAutoSplit = () => {
    if (rawInc <= 0) {
      showToast("Isi gaji bulanan di Pengaturan terlebih dahulu agar Bagi Otomatis 50/30/20 dapat dihitung.");
      return;
    }
    for (const cat of budgetCategories) {
      const weight = AUTO_SPLIT_WEIGHTS[cat.id] ?? 0.1;
      const rounded = Math.round((rawInc * weight) / 10_000) * 10_000;
      updateBudgetLimit(cat.id, Math.max(50_000, rounded));
    }
    showToast("Batas seluruh amplop dibagi otomatis mengikuti porsi 50/30/20 dari pemasukan.");
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            Amplop Budget 50/30/20
          </h1>
          <p className="text-xs text-[var(--ink-secondary)]">
            Pantau realisasi tiap pos pengeluaran terhadap batas bulanan siklus ini secara langsung.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAutoSplit}
          className="btn-prism inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Bagi Otomatis 50/30/20</span>
        </button>
      </div>

      {/* Focal Obsidian-Emerald 50/30/20 Donut Overview */}
      <section className="app-hero-emerald rounded-[26px] p-5 sm:p-6">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Segmented Donut Ring */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            <div className="relative h-40 w-40">
              <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90" role="img" aria-label="Proporsi pengeluaran 50 30 20">
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="14"
                />
                {totalTracked > 0 && (
                  <>
                    <circle
                      cx="72"
                      cy="72"
                      r={radius}
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="14"
                      strokeDasharray={`${segNeeds} ${circumference}`}
                      strokeDashoffset={0}
                      strokeLinecap="butt"
                    />
                    <circle
                      cx="72"
                      cy="72"
                      r={radius}
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="14"
                      strokeDasharray={`${segWants} ${circumference}`}
                      strokeDashoffset={-segNeeds}
                      strokeLinecap="butt"
                    />
                    <circle
                      cx="72"
                      cy="72"
                      r={radius}
                      fill="none"
                      stroke="#fcd34d"
                      strokeWidth="14"
                      strokeDasharray={`${segSave} ${circumference}`}
                      strokeDashoffset={-(segNeeds + segWants)}
                      strokeLinecap="butt"
                    />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/75">
                  Tercatat
                </span>
                <span className="font-mono text-sm font-extrabold tabular-nums text-white mt-0.5">
                  {formatRp(totalTracked)}
                </span>
                <span className="text-[10px] text-emerald-100/65 mt-0.5">
                  dari {formatRp(rawInc)}
                </span>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3 text-[11px] text-emerald-100/85">
              {pillars.map((p) => (
                <span key={p.short} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${p.dot}`} />
                  <span>{p.short}</span>
                </span>
              ))}
            </div>
          </div>

          {/* 3 Pillar Progress Bars */}
          <div className="lg:col-span-8 space-y-4">
            {pillars.map((p, idx) => {
              const isOver = p.title !== "Tabungan & Dana Darurat" && p.actual > p.target;
              return (
                <motion.div
                  key={p.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06, type: "spring", stiffness: 320, damping: 26 }}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 sm:p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-bold text-white">
                      <span className={`h-2.5 w-2.5 rounded-full ${p.dot}`} />
                      {p.title}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                        isOver
                          ? "bg-rose-500/25 text-rose-200 border border-rose-400/30"
                          : "bg-white/12 text-emerald-100"
                      }`}
                    >
                      {p.actual}% / target {p.target}%
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-lg font-extrabold text-white">
                      <AnimatedRupiah value={p.amount} />
                    </div>
                    <span className="font-mono text-[11px] text-emerald-100/70 tabular-nums">
                      Acuan {formatRp(p.idealAmt)}
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/12">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: Math.min(1, p.actual / Math.max(1, p.target)) }}
                      transition={{ type: "spring", stiffness: 220, damping: 26 }}
                      style={{ transformOrigin: "left" }}
                      className={`h-full w-full rounded-full bg-gradient-to-r ${
                        isOver ? "from-rose-400 to-orange-400" : p.bar
                      }`}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Category Envelopes with Inline Limit Editor */}
      <div className="app-card app-region-contain rounded-[22px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
              <PieChart className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
                Rincian Amplop per Kategori
              </h2>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Klik Atur Limit untuk menyesuaikan batas masing-masing pos.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-1 font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
            Total Limit: <strong className="text-[var(--ink-primary)]">{formatRp(analytics.totalBudgetLimit)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {budgetCategories.map((cat) => {
            const limit = workspace.budgets.find((b) => b.categoryId === cat.id)?.limit ?? 0;
            const spent = analytics.catSpent[cat.id] ?? 0;
            const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            const remaining = limit - spent;
            const status =
              limit === 0 && spent === 0
                ? "Belum Diatur"
                : pct >= 100
                  ? "Over-Budget"
                  : pct >= 80
                    ? "Mendekati Limit"
                    : "Aman";

            return (
              <div
                key={cat.id}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/75 p-4 space-y-3 hover:border-emerald-500/35 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryBadge categoryId={cat.id} size="md" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[var(--ink-primary)]">{cat.name}</div>
                      <div className="truncate text-[11px] text-[var(--ink-secondary)] font-mono tabular-nums">
                        Terpakai {formatRp(spent)} dari {formatRp(limit)}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      status === "Over-Budget"
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        : status === "Mendekati Limit"
                          ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                          : status === "Belum Diatur"
                            ? "bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                            : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                    }`}
                  >
                    {status === "Aman" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : status === "Belum Diatur" ? null : (
                      <AlertTriangle className="h-3 w-3" />
                    )}
                    {status}
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: Math.min(1, pct / 100) }}
                    transition={{ type: "spring", stiffness: 240, damping: 28 }}
                    style={{ transformOrigin: "left" }}
                    className={`h-full w-full rounded-full ${
                      status === "Over-Budget"
                        ? "bg-rose-500"
                        : status === "Mendekati Limit"
                          ? "bg-amber-500"
                          : "bg-gradient-to-r from-emerald-500 to-teal-500"
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      remaining < 0 ? "text-rose-600 dark:text-rose-400" : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    {remaining < 0 ? `Lebih ${formatRp(Math.abs(remaining))}` : `Sisa ${formatRp(remaining)}`}
                  </span>

                  {editingCat === cat.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={draftLimit}
                        onChange={(e) => setDraftLimit(e.target.value)}
                        aria-label={`Limit baru untuk ${cat.name}`}
                        className="w-28 rounded-lg border border-emerald-500 bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs text-[var(--ink-primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => commitEdit(cat.id)}
                        className="btn-prism rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        Simpan
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEdit(cat.id, limit)}
                      className="inline-flex items-center gap-1 font-bold text-[var(--accent-ink)] hover:underline cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Atur Limit</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
