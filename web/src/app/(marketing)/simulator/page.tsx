"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Calculator, CheckCircle2, ShieldAlert } from "lucide-react";
import { useWorkspace } from "@/lib/workspace-store";
import { useTheme } from "@/lib/theme";
import { formatRp } from "@/lib/format";
import { AnimatedRupiah } from "@/components/motion/animated-rupiah";

const ScoreRing3D = dynamic(() => import("@/components/three/score-ring-3d"), {
  ssr: false,
});

export default function SimulatorPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const reduced = useReducedMotion();
  const { engine, isPro, updateSettings, showToast } = useWorkspace();

  const [income, setIncome] = useState(8_500_000);
  const [fixedNeeds, setFixedNeeds] = useState(3_400_000);
  const [debtPaylater, setDebtPaylater] = useState(850_000);
  const [dailyLifestyle, setDailyLifestyle] = useState(85_000);
  const [targetSavings, setTargetSavings] = useState(1_700_000);
  const [show3d, setShow3d] = useState(false);

  const handleContextLost = useCallback(() => setShow3d(false), []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqDesktop = window.matchMedia("(min-width: 1024px)");
    const check = () => {
      if (reduced === true || mqMotion.matches || !mqDesktop.matches) {
        setShow3d(false);
        return;
      }
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) {
        setShow3d(false);
        return;
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      setShow3d(true);
    };
    check();
    mqMotion.addEventListener("change", check);
    mqDesktop.addEventListener("change", check);
    return () => {
      mqMotion.removeEventListener("change", check);
      mqDesktop.removeEventListener("change", check);
    };
  }, [reduced]);

  const audit = useMemo(() => {
    if (!engine) return null;
    return engine.simulateSalaryAudit({
      monthlyIncome: income,
      fixedNeeds,
      debtPaylater,
      dailyLifestyle,
      targetSavings,
    });
  }, [engine, income, fixedNeeds, debtPaylater, dailyLifestyle, targetSavings]);

  const handleApplyToApp = () => {
    updateSettings({
      monthlyIncome: income,
      safetyBuffer: Math.max(250_000, Math.round(targetSavings * 0.35)),
    });
    if (isPro) {
      showToast("Parameter gaji dari Simulator diterapkan ke Aplikasi SakuRapi.");
      router.push("/app/");
    } else {
      showToast("Parameter gaji disimpan. Aktifkan SakuRapi Pro untuk mulai menggunakannya.");
      router.push("/harga/");
    }
  };

  const sliders = [
    { id: "sim-income", label: "Gaji / Pemasukan Bulanan", val: income, set: setIncome, min: 2_000_000, max: 35_000_000, step: 250_000 },
    { id: "sim-needs", label: "Biaya Wajib (Kos, Listrik, Makan Pokok)", val: fixedNeeds, set: setFixedNeeds, min: 500_000, max: 20_000_000, step: 100_000 },
    { id: "sim-debt", label: "Cicilan & PayLater per Bulan", val: debtPaylater, set: setDebtPaylater, min: 0, max: 12_000_000, step: 50_000 },
    { id: "sim-daily", label: "Rata-rata Jajan / Gaya Hidup per Hari", val: dailyLifestyle, set: setDailyLifestyle, min: 10_000, max: 400_000, step: 5_000 },
    { id: "sim-save", label: "Target Tabungan Bulanan", val: targetSavings, set: setTargetSavings, min: 0, max: 15_000_000, step: 100_000 },
  ];

  const statusTone =
    audit?.status === "Aman"
      ? "text-emerald-600 dark:text-emerald-400"
      : audit?.status === "Waspada"
        ? "text-amber-600 dark:text-amber-400"
        : "text-rose-600 dark:text-rose-400";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <header className="max-w-2xl space-y-2.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-bold text-[var(--accent-ink)]">
          <Calculator className="h-3.5 w-3.5" />
          <span>Simulator Gaji</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
          Cek Kesehatan Gaji & Batas Jajanmu
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Geser angka sesuai kondisimu untuk melihat skor kesehatan keuangan, potensi kebocoran
          tahunan, dan batas aman jajan harian.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-6 prism-surface rounded-[24px] p-5 sm:p-6 space-y-5">
          {sliders.map((s) => (
            <div key={s.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor={s.id} className="font-bold text-[var(--ink-primary)]">
                  {s.label}
                </label>
                <span className="font-mono font-bold tabular-nums text-[var(--accent-ink)]">
                  {formatRp(s.val)}
                </span>
              </div>
              <input
                id={s.id}
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.val}
                onChange={(e) => s.set(Number(e.target.value))}
                className="w-full accent-teal-600 cursor-pointer"
              />
            </div>
          ))}

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handleApplyToApp}
            className="btn-prism flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold cursor-pointer"
          >
            <span>{isPro ? "Terapkan Gaji Ini ke Aplikasi Saya" : "Aktifkan Pro & Terapkan Gaji Ini"}</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </div>

        {/* Live Rust WASM Results + 3D Score Ring Column */}
        <div className="lg:col-span-6 space-y-4">
          {!audit ? (
            <div className="h-80 rounded-[24px] bg-[var(--bg-subtle)] animate-pulse" />
          ) : (
            <>
              <div className="prism-glass-card rounded-[24px] p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 relative h-48 flex items-center justify-center">
                  {show3d ? (
                    <ScoreRing3D
                      score={audit.score}
                      isDark={theme === "dark"}
                      onContextLost={handleContextLost}
                    />
                  ) : (
                    <svg viewBox="0 0 120 120" className="h-40 w-40 -rotate-90">
                      <circle cx="60" cy="60" r="48" fill="none" stroke="currentColor" strokeWidth="10" className="text-[var(--bg-subtle)]" />
                      <circle
                        cx="60"
                        cy="60"
                        r="48"
                        fill="none"
                        stroke={audit.score >= 75 ? "#10B981" : audit.score >= 45 ? "#F59E0B" : "#F43F5E"}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${(audit.score / 100) * 301.6} 301.6`}
                      />
                    </svg>
                  )}
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-3xl font-extrabold tabular-nums text-[var(--ink-primary)]">
                      {audit.score}
                    </span>
                    <span className={`text-xs font-extrabold uppercase tracking-wider ${statusTone}`}>
                      {audit.status}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                      Batas Aman Jajan Harian Rekomendasi
                    </div>
                    <div className="text-2xl font-extrabold text-[var(--ink-primary)]">
                      <AnimatedRupiah value={audit.safeDaily} suffix="/hari" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-[var(--bg-surface)]/85 p-3 border border-[var(--border-default)]">
                      <div className="text-[10px] text-[var(--ink-muted)] font-semibold">Surplus / Bulan</div>
                      <div className="mt-0.5 font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatRp(audit.monthlySurplus)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)]/85 p-3 border border-[var(--border-default)]">
                      <div className="text-[10px] text-[var(--ink-muted)] font-semibold">Potensi Bocor / Thn</div>
                      <div className="mt-0.5 font-mono font-bold tabular-nums text-rose-600 dark:text-rose-400">
                        {formatRp(audit.annualLeak)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Allocation Percentages */}
              <div className="prism-surface rounded-[22px] p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                {[
                  { k: "Kebutuhan", v: audit.needsPct },
                  { k: "Gaya Hidup", v: audit.wantsPct },
                  { k: "Cicilan", v: audit.debtPct },
                  { k: "Surplus", v: audit.savingsPct },
                ].map((item) => (
                  <div key={item.k} className="rounded-xl bg-[var(--bg-canvas)] p-3">
                    <div className="text-[10px] font-bold uppercase text-[var(--ink-muted)]">{item.k}</div>
                    <div className="mt-1 font-mono text-base font-extrabold tabular-nums text-[var(--ink-primary)]">
                      {item.v.toFixed(1).replace(".", ",")}%
                    </div>
                  </div>
                ))}
              </div>

              {/* Tailored Recommendations */}
              <div className="prism-surface rounded-[22px] p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[var(--accent-ink)]">
                  {audit.score >= 75 ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
                  <span>Rekomendasi untuk Gajimu</span>
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[var(--ink-secondary)]">
                  {audit.recommendations.map((rec) => (
                    <li key={rec} className="flex items-start gap-2 rounded-xl bg-[var(--bg-canvas)] p-3">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
