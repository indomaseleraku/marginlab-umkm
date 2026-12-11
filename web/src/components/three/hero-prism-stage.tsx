"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "motion/react";
import { Cpu, Move3d, Sparkles } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import type { PillarRatios } from "./hero-prism-canvas";

const HeroPrismCanvas = dynamic(() => import("./hero-prism-canvas"), {
  ssr: false,
});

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
  const { theme } = useTheme();
  const reduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0, dragX: 0, dragY: 0 });
  const draggingRef = useRef({ active: false, startX: 0, startY: 0 });

  const [enableWebgl, setEnableWebgl] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  const handleContextLost = useCallback(() => setEnableWebgl(false), []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqDesktop = window.matchMedia("(min-width: 1024px)");
    let cancelIdle: (() => void) | null = null;

    const evaluate = () => {
      if (cancelIdle) {
        cancelIdle();
        cancelIdle = null;
      }
      if (reduced === true || mqMotion.matches || !mqDesktop.matches) {
        setEnableWebgl(false);
        return;
      }
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl2") || testCanvas.getContext("webgl");
      if (!gl) {
        setEnableWebgl(false);
        return;
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();

      if (typeof window.requestIdleCallback === "function") {
        const id = window.requestIdleCallback(() => setEnableWebgl(true), { timeout: 500 });
        cancelIdle = () => window.cancelIdleCallback(id);
      } else {
        const id = window.setTimeout(() => setEnableWebgl(true), 100);
        cancelIdle = () => window.clearTimeout(id);
      }
    };

    evaluate();
    mqMotion.addEventListener("change", evaluate);
    mqDesktop.addEventListener("change", evaluate);
    return () => {
      if (cancelIdle) cancelIdle();
      mqMotion.removeEventListener("change", evaluate);
      mqDesktop.removeEventListener("change", evaluate);
    };
  }, [reduced]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const activePillarIdx = useMemo(() => {
    if (activeCategoryGroup === "wants") return 1;
    if (activeCategoryGroup === "savings" || activeCategoryGroup === "income") return 2;
    return 0;
  }, [activeCategoryGroup]);

  const cardData = useMemo(
    () => ({
      safeDaily,
      daysRemaining,
      cycleLabel,
      activeTitle,
      activeAmountText,
      isDark: theme === "dark",
    }),
    [safeDaily, daysRemaining, cycleLabel, activeTitle, activeAmountText, theme]
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enableWebgl || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    if (draggingRef.current.active) {
      pointerRef.current.dragX = Math.max(-1.1, Math.min(1.1, (e.clientX - draggingRef.current.startX) / 110));
      pointerRef.current.dragY = Math.max(-0.55, Math.min(0.55, (e.clientY - draggingRef.current.startY) / 120));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enableWebgl) return;
    draggingRef.current = { active: true, startX: e.clientX, startY: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerEnd = () => {
    draggingRef.current.active = false;
    pointerRef.current.dragX = 0;
    pointerRef.current.dragY = 0;
  };

  const pillarLegend = [
    { label: "Kebutuhan", pct: Math.round(pillars.needs * 100), color: "bg-emerald-600" },
    { label: "Keinginan", pct: Math.round(pillars.wants * 100), color: "bg-teal-600" },
    { label: "Tabungan", pct: Math.round(pillars.savings * 100), color: "bg-sky-600" },
  ];

  const fallbackBg =
    theme === "dark"
      ? "linear-gradient(135deg, #052E2B 0%, #0B4F4A 52%, #0F2942 100%)"
      : "linear-gradient(135deg, #064E3B 0%, #0D9488 52%, #0369A1 100%)";

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={() => {
          handlePointerEnd();
          pointerRef.current.x = 0;
          pointerRef.current.y = 0;
        }}
        className="relative flex min-h-[360px] sm:min-h-[430px] w-full flex-col items-center justify-center rounded-[28px] border border-[var(--border-default)] bg-gradient-to-br from-emerald-500/8 via-[var(--bg-surface)]/70 to-sky-500/10 overflow-hidden select-none shadow-sm"
      >
        <div className="pointer-events-none absolute top-3.5 inset-x-4 z-10 flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/85 px-2.5 py-1 font-semibold text-[var(--ink-secondary)] backdrop-blur-md">
            <Move3d className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{enableWebgl ? "Kartu & Pilar 50/30/20 3D · Seret untuk putar" : "Kartu Prism 3D & Alokasi 50/30/20"}</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)]/90 px-2.5 py-1 font-mono text-[10px] font-bold text-[var(--accent-ink)]">
            <Cpu className="h-3 w-3" />
            LIVE WASM
          </span>
        </div>

        {enableWebgl ? (
          <div className="h-[430px] w-full cursor-grab active:cursor-grabbing">
            <HeroPrismCanvas
              active={inView && tabVisible}
              pointerRef={pointerRef}
              cardData={cardData}
              pillars={pillars}
              pulseSeq={pulseSeq}
              activePillarIdx={activePillarIdx}
              onContextLost={handleContextLost}
            />
          </div>
        ) : (
          <div className="w-full px-5 pt-14 pb-6 space-y-5" style={{ perspective: "1100px" }}>
            <div
              className="relative mx-auto max-w-[340px] rounded-[22px] p-5 text-white shadow-xl overflow-hidden"
              style={{ background: fallbackBg, transform: "rotateY(-6deg) rotateX(4deg)" }}
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-emerald-200">
                <span>SAKURAPI PRISM</span>
                <span>RUST i64 CORE</span>
              </div>
              <div className="mt-4">
                <div className="text-[11px] text-emerald-100/90">Safe-to-Spend Hari Ini</div>
                <div className="mt-0.5 text-3xl font-extrabold">
                  <AnimatedRupiah value={safeDaily} />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/20 pt-2.5 text-[11px] text-emerald-100">
                <span>{cycleLabel}</span>
                <span className="font-mono font-bold tabular-nums">{daysRemaining} hari lagi</span>
              </div>
            </div>

            <div className="mx-auto max-w-[340px] grid grid-cols-3 gap-2.5">
              {pillarLegend.map((p, idx) => (
                <div
                  key={p.label}
                  className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]/90 p-2.5 text-center"
                >
                  <div className="mx-auto mb-2 h-14 w-7 rounded-lg bg-[var(--bg-subtle)] flex items-end overflow-hidden p-0.5">
                    <motion.div
                      animate={{ scaleY: Math.max(0.18, Math.min(1, p.pct / 100)) }}
                      transition={{ type: "spring", stiffness: 260, damping: 24 }}
                      style={{ transformOrigin: "bottom" }}
                      className={`w-full h-full rounded-md ${p.color} ${activePillarIdx === idx ? "ring-2 ring-emerald-400" : ""}`}
                    />
                  </div>
                  <div className="font-mono text-xs font-bold tabular-nums text-[var(--ink-primary)]">
                    {p.pct}%
                  </div>
                  <div className="text-[10px] text-[var(--ink-secondary)]">{p.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-3 inset-x-4 z-10 hidden lg:flex items-center justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]/85 px-4 py-2 text-[11px] backdrop-blur-md">
          {pillarLegend.map((item, idx) => (
            <div
              key={item.label}
              className={`flex items-center gap-2 transition-opacity ${
                activePillarIdx === idx
                  ? "opacity-100 font-bold text-[var(--ink-primary)]"
                  : "opacity-75 text-[var(--ink-secondary)]"
              }`}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
              <span>{item.label}</span>
              <span className="font-mono text-[10px] tabular-nums">{item.pct}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Klik untuk gerakkan 3D:</span>
        </span>
        <div className="flex flex-wrap gap-1.5">
          {SCENARIO_PILLS.map((sc) => (
            <motion.button
              key={sc.label}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onQuickScenario(sc.sample)}
              className="rounded-full border border-teal-500/30 bg-[var(--accent-soft)]/60 px-3 py-1 text-[11px] font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-soft)] cursor-pointer transition-colors"
            >
              {sc.label}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}
