"use client";

import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Sparkles, Wallet } from "lucide-react";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";

export interface PillarRatios {
  needs: number;
  wants: number;
  savings: number;
}

interface HeroPrismStageProps {
  safeDaily: number;
  daysRemaining: number;
  cycleLabel: string;
  activeTitle: string;
  activeAmountText: string;
  activeCategoryGroup: "needs" | "wants" | "savings" | "debt" | "income";
  pillars: PillarRatios;
  pulseSeq: number;
  onQuickScenario: (sample: string) => void;
}

const SCENARIO_PILLS = [
  { label: "Ngopi -28rb", sample: "kopi kenangan 28rb qris" },
  { label: "Belanja -189rb", sample: "belanja shopee 189rb bca" },
  { label: "Nabung 1jt", sample: "nabung dana darurat 1jt seabank" },
] as const;

export function HeroPrismStage({
  safeDaily,
  daysRemaining,
  cycleLabel,
  activeTitle,
  activeAmountText,
  activeCategoryGroup,
  pillars,
  pulseSeq,
  onQuickScenario,
}: HeroPrismStageProps) {
  const reduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 2, ry: -3 });

  const activePillarIdx = useMemo(() => {
    if (activeCategoryGroup === "wants") return 1;
    if (activeCategoryGroup === "savings" || activeCategoryGroup === "income") return 2;
    return 0;
  }, [activeCategoryGroup]);

  const isPositive = activeAmountText.startsWith("+") || activeCategoryGroup === "savings" || activeCategoryGroup === "income";

  const pillarLegend = [
    {
      label: "Kebutuhan",
      target: "50%",
      pct: Math.round(pillars.needs * 100),
      bar: "from-emerald-500 to-teal-400",
      dot: "bg-emerald-500",
      ring: "ring-emerald-400/60 border-emerald-500/45",
    },
    {
      label: "Keinginan",
      target: "30%",
      pct: Math.round(pillars.wants * 100),
      bar: "from-teal-500 to-cyan-400",
      dot: "bg-teal-500",
      ring: "ring-teal-400/60 border-teal-500/45",
    },
    {
      label: "Tabungan",
      target: "20%",
      pct: Math.round(pillars.savings * 100),
      bar: "from-sky-500 to-indigo-400",
      dot: "bg-sky-500",
      ring: "ring-sky-400/60 border-sky-500/45",
    },
  ];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-7, Math.min(7, -ny * 10)),
      ry: Math.max(-9, Math.min(9, nx * 12)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 2, ry: -3 });
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Lightweight 2.5D Interactive Product Diorama (GPU-composited transform, 0 WebGL) */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative flex w-full flex-col justify-between gap-5 rounded-[28px] border border-[var(--border-default)] bg-gradient-to-br from-emerald-500/[0.06] via-[var(--bg-surface)] to-amber-500/[0.05] p-5 sm:p-6 overflow-hidden select-none shadow-sm"
        style={{ perspective: "1100px" }}
      >
        {/* Subtle top status header */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 font-bold text-[var(--ink-secondary)]">
            <Wallet className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Pratinjau Langsung</span>
          </span>
          <span className="font-mono text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums">
            {daysRemaining} hari menuju gajian
          </span>
        </div>

        {/* Floating 2.5D Metallic Obsidian-Emerald Safe Daily Card */}
        <div
          className="transition-transform duration-200 ease-out will-change-transform"
          style={{
            transform: reduced
              ? "none"
              : `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
            transformStyle: "preserve-3d",
          }}
        >
          <div className="app-hero-emerald relative mx-auto w-full max-w-[420px] rounded-[24px] p-5 sm:p-6 text-white overflow-hidden">
            {/* Specular diagonal sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-300/15"
            />
            <div className="relative z-10 flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Batas Aman Hari Ini</span>
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-100">
                SAKURAPI PRO
              </span>
            </div>

            <div className="relative z-10 mt-3 text-3xl sm:text-[34px] font-extrabold tracking-tight leading-none">
              <AnimatedRupiah value={safeDaily} />
            </div>

            {/* Live Parsed Transaction Pill reacting to user input */}
            <div className="relative z-10 mt-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${pulseSeq}-${activeTitle}-${activeAmountText}`}
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                        isPositive ? "bg-emerald-400/25 text-emerald-200" : "bg-rose-400/25 text-rose-200"
                      }`}
                    >
                      {isPositive ? (
                        <ArrowDownLeft className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span className="truncate font-semibold text-white">{activeTitle}</span>
                  </div>
                  {activeAmountText && (
                    <span className="shrink-0 font-mono font-bold tabular-nums text-emerald-200">
                      {activeAmountText}
                    </span>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="relative z-10 mt-3.5 flex items-center justify-between border-t border-white/15 pt-2.5 text-[11px] text-emerald-100/80">
              <span className="truncate">{cycleLabel}</span>
              <span className="shrink-0 font-mono font-bold text-emerald-200">Otomatis</span>
            </div>
          </div>
        </div>

        {/* 2.5D Live 50/30/20 Allocation Pillars */}
        <div className="mx-auto w-full max-w-[420px] grid grid-cols-3 gap-2.5">
          {pillarLegend.map((p, idx) => {
            const isHighlighted = activePillarIdx === idx;
            return (
              <div
                key={p.label}
                className={`rounded-2xl border bg-[var(--bg-surface)] p-3 transition-colors ${
                  isHighlighted ? `ring-2 ${p.ring}` : "border-[var(--border-default)]"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-[var(--ink-muted)]">
                  <span className={`h-2 w-2 rounded-full ${p.dot}`} />
                  <span className="font-mono">target {p.target}</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <motion.div
                    animate={{ scaleX: Math.max(0.12, Math.min(1, p.pct / 100)) }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    style={{ transformOrigin: "left" }}
                    className={`h-full w-full rounded-full bg-gradient-to-r ${p.bar}`}
                  />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-1">
                  <span className="text-[11px] font-bold text-[var(--ink-primary)] truncate">
                    {p.label}
                  </span>
                  <span className="font-mono text-xs font-extrabold tabular-nums text-[var(--ink-primary)]">
                    {p.pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Scenario Trigger Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Coba efek transaksi:</span>
        </span>
        <div className="flex flex-wrap gap-1.5">
          {SCENARIO_PILLS.map((sc) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => onQuickScenario(sc.sample)}
              className="rounded-full border border-teal-500/30 bg-[var(--accent-soft)]/60 px-3 py-1 text-[11px] font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-soft)] cursor-pointer transition-colors"
            >
              {sc.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
