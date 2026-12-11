"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Pencil, PieChart } from "lucide-react";
import { useWorkspace } from "@/lib/workspace-store";
import { CATEGORIES, formatRp } from "@/lib/format";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";

export default function AmplopPage() {
  const { workspace, analytics, updateBudgetLimit, showToast } = useWorkspace();
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [draftLimit, setDraftLimit] = useState("");

  if (!analytics) {
    return <div className="h-64 rounded-[22px] bg-[var(--bg-subtle)] animate-pulse" />;
  }

  const inc = Math.max(1, analytics.effectiveIncome);
  const needsPct = Math.round(((analytics.groupSpent.needs + analytics.groupSpent.debt) / inc) * 100);
  const wantsPct = Math.round((analytics.groupSpent.wants / inc) * 100);
  const savePct = Math.round((analytics.groupSpent.savings / inc) * 100);

  const pillars = [
    {
      title: "Kebutuhan & Kewajiban",
      target: 50,
      actual: needsPct,
      amount: analytics.groupSpent.needs + analytics.groupSpent.debt,
      idealAmt: Math.round(inc * 0.5),
      bar: "from-emerald-500 to-teal-500",
    },
    {
      title: "Keinginan & Gaya Hidup",
      target: 30,
      actual: wantsPct,
      amount: analytics.groupSpent.wants,
      idealAmt: Math.round(inc * 0.3),
      bar: "from-teal-500 to-cyan-500",
    },
    {
      title: "Tabungan & Dana Darurat",
      target: 20,
      actual: savePct,
      amount: analytics.groupSpent.savings,
      idealAmt: Math.round(inc * 0.2),
      bar: "from-sky-500 to-indigo-500",
    },
  ];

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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
          Amplop Budget 50/30/20
        </h1>
        <p className="text-xs text-[var(--ink-secondary)]">
          Pantau realisasi tiap pos pengeluaran terhadap limit bulanan siklus ini secara real-time.
        </p>
      </div>

      {/* 50/30/20 Overview Bento */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {pillars.map((p, idx) => {
          const isOver = p.title !== "Tabungan & Dana Darurat" && p.actual > p.target;
          return (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06, type: "spring", stiffness: 320, damping: 26 }}
              className="prism-glass-card rounded-[20px] p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--ink-primary)]">{p.title}</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    isOver
                      ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      : "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                  }`}
                >
                  {p.actual}% / target {p.target}%
                </span>
              </div>

              <div className="text-xl font-extrabold text-[var(--ink-primary)]">
                <AnimatedRupiah value={p.amount} />
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]/75">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: Math.min(1, p.actual / Math.max(1, p.target)) }}
                  transition={{ type: "spring", stiffness: 220, damping: 26 }}
                  style={{ transformOrigin: "left" }}
                  className={`h-full w-full rounded-full bg-gradient-to-r ${
                    isOver ? "from-rose-500 to-orange-500" : p.bar
                  }`}
                />
              </div>

              <div className="flex justify-between text-[11px] text-[var(--ink-secondary)] font-mono tabular-nums">
                <span>Acuan {p.target}%</span>
                <span>{formatRp(p.idealAmt)}</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Category Envelopes with Inline Limit Editor */}
      <div className="prism-surface rounded-[22px] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PieChart className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
              Rincian Amplop per Kategori
            </h2>
          </div>
          <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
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
              pct >= 100 ? "Over-Budget" : pct >= 80 ? "Mendekati Limit" : "Aman";

            return (
              <div
                key={cat.id}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[var(--ink-primary)]">{cat.name}</div>
                    <div className="text-[11px] text-[var(--ink-secondary)] font-mono tabular-nums">
                      Terpakai {formatRp(spent)} dari {formatRp(limit)}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      status === "Over-Budget"
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        : status === "Mendekati Limit"
                          ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                          : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                    }`}
                  >
                    {status === "Aman" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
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

                <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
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
                        className="w-28 rounded-lg border border-teal-500 bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs text-[var(--ink-primary)]"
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
