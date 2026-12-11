"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Calculator,
  Layers,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wallet,
} from "lucide-react";
import { HeroPrismStage } from "@/components/three/hero-prism-stage";
import { HomeDetailSections } from "@/components/marketing/home-detail-sections";
import { useWorkspace } from "@/lib/workspace-store";
import { formatIsoShortId, getLocalIsoDate } from "@/lib/local-date";
import { formatRp, getCategoryMeta } from "@/lib/format";

const HERO_SAMPLES = [
  "kopi kenangan 28rb qris",
  "bensin pertamax 55k",
  "belanja shopee 189rb bca",
  "nabung dana darurat 1jt seabank",
] as const;

const ROUTE_CARDS = [
  {
    href: "/fitur/",
    icon: Terminal,
    eyebrow: "Ekosistem Fitur",
    title: "Sandbox Parser Rust & Amplop 50/30/20",
    desc: "Uji langsung parser kalimat Bahasa Indonesia berkecepatan sub-milidetik dan bedah cara kerja batas aman harian.",
    cta: "Jelajahi Fitur",
  },
  {
    href: "/simulator/",
    icon: Calculator,
    eyebrow: "Audit Gaji Interaktif",
    title: "Hitung Skor Anti-Boncos & Kebocoran Tahunan",
    desc: "Geser gaji, biaya rutin, cicilan PayLater, dan jajan harian — lihat ring 3D & rekomendasi aksi seketika.",
    cta: "Buka Simulator",
  },
  {
    href: "/harga/",
    icon: ShieldCheck,
    eyebrow: "Transparan & Zero-Trust",
    title: "Satu Paket Cloud Pro Rp 9.900/bulan",
    desc: "Bebas biaya tersembunyi. Sinkronisasi lintas HP/laptop, backup JSON, dan workbook 12 bulan lewat Lynk.id.",
    cta: "Lihat Harga & FAQ",
  },
] as const;

export default function HomePage() {
  const { engine, workspace, analytics } = useWorkspace();
  const [sampleInput, setSampleInput] = useState<string>(HERO_SAMPLES[0]);
  const [pulseSeq, setPulseSeq] = useState(0);

  const liveParsed = useMemo(() => {
    if (!engine) return null;
    return engine.parseQuickInput(sampleInput, workspace.wallets);
  }, [engine, sampleInput, workspace.wallets]);

  const handleSampleChange = (val: string) => {
    setSampleInput(val);
    setPulseSeq((n) => n + 1);
  };

  // Single source of truth: run preview workspace directly through Rust WASM computeAnalytics
  const previewAnalytics = useMemo(() => {
    if (!engine) return analytics;
    if (!liveParsed) return analytics;
    const todayIso = getLocalIsoDate();
    const previewWs = {
      ...workspace,
      transactions: [
        {
          id: "preview-tx",
          date: todayIso,
          type: liveParsed.type,
          title: liveParsed.title,
          categoryId: liveParsed.categoryId,
          walletId: liveParsed.walletId,
          amount: liveParsed.amount,
        },
        ...workspace.transactions,
      ],
    };
    return engine.computeAnalytics(previewWs, todayIso);
  }, [engine, workspace, analytics, liveParsed]);

  const activeCategoryGroup = useMemo(() => {
    if (!liveParsed) return "needs" as const;
    return getCategoryMeta(liveParsed.categoryId).group;
  }, [liveParsed]);

  // True Rust-computed groupSpent ratios against effectiveIncome (zero artificial inflation)
  const pillars = useMemo(() => {
    const src = previewAnalytics ?? analytics;
    if (!src || src.effectiveIncome <= 0) {
      return { needs: 0.28, wants: 0.04, savings: 0.12 };
    }
    const inc = src.effectiveIncome;
    return {
      needs: Math.min(1, Math.max(0, src.groupSpent.needs / inc)),
      wants: Math.min(1, Math.max(0, src.groupSpent.wants / inc)),
      savings: Math.min(1, Math.max(0, src.groupSpent.savings / inc)),
    };
  }, [previewAnalytics, analytics]);

  const safeDaily = previewAnalytics?.safeDaily ?? 277_533;
  const daysRemaining = previewAnalytics?.cycle.daysRemaining ?? 15;
  const cycleLabel = previewAnalytics
    ? `Siklus ${formatIsoShortId(previewAnalytics.cycle.startIso)} – ${formatIsoShortId(previewAnalytics.cycle.endIso)}`
    : "Siklus gajian aktif";

  const activeTitle = liveParsed ? liveParsed.title : engine ? "Ketik nominal transaksi" : "Memuat Rust WASM...";
  const activeAmountText = liveParsed
    ? `${liveParsed.type === "income" ? "+" : "-"}${formatRp(liveParsed.amount)}`
    : "";

  return (
    <>
      <section className="prism-hero-backdrop border-b border-[var(--border-default)]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-11">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-[var(--accent-soft)]/70 px-3.5 py-1.5 text-xs font-bold text-[var(--accent-ink)]">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Mesin Hitung Rust WASM · Cloud Pro Rp 9.900/bulan</span>
            </div>

            <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-tight leading-[1.08] text-[var(--ink-primary)]">
              Tahu batas jajan hari ini sebelum saldo kaget di akhir bulan.
            </h1>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)] max-w-xl">
              Catat pengeluaran secepat ngetik chat, pantau sisa jatah aman harian sampai tanggal
              gajian berikutnya, dan jaga rasio PayLater tetap sehat dengan sinkronisasi Cloud
              Zero-Trust.
            </p>

            {/* Interactive live Rust parser synced directly with 3D Card & 3D 50/30/20 Pillars */}
            <div className="prism-surface rounded-2xl p-3.5 space-y-2.5 max-w-xl">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Ketik transaksi — kartu & pilar 3D dihitung langsung di Rust:
                </span>
                <span className="font-mono text-[10px] text-[var(--accent-ink)]">
                  {engine ? `v${engine.meta.version} aktif` : "loading..."}
                </span>
              </div>
              <input
                id="hero-quick-parser"
                name="heroQuickParser"
                type="text"
                value={sampleInput}
                onChange={(e) => handleSampleChange(e.target.value)}
                aria-label="Coba input transaksi cepat"
                placeholder="Contoh: kopi kenangan 28rb qris"
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
              />

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeTitle}-${activeAmountText}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[var(--accent-soft)]/55 px-3 py-1.5 text-[11px]"
                >
                  <span className="font-semibold text-[var(--ink-primary)] truncate">
                    {liveParsed ? `${liveParsed.categoryName} · ${liveParsed.walletName}` : activeTitle}
                  </span>
                  {activeAmountText && (
                    <span className="font-mono font-bold tabular-nums text-[var(--accent-ink)] shrink-0">
                      {activeAmountText}
                    </span>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap items-center gap-1.5">
                {HERO_SAMPLES.map((s) => (
                  <motion.button
                    key={s}
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleSampleChange(s)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                      sampleInput === s
                        ? "border-teal-500/60 bg-[var(--accent-soft)] text-[var(--accent-ink)] font-bold"
                        : "border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-teal-500/45 hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {s}
                  </motion.button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/harga/"
                  className="btn-prism inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
                >
                  <Wallet className="h-4 w-4" />
                  <span>Langganan Pro Rp 9.900/bln</span>
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/simulator/"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-bold text-[var(--ink-primary)] hover:border-teal-500/50 transition-colors"
                >
                  <span>Coba Simulator Gaji</span>
                  <ArrowRight className="h-4 w-4 text-[var(--accent)]" />
                </Link>
              </motion.div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroPrismStage
              safeDaily={safeDaily}
              daysRemaining={daysRemaining}
              cycleLabel={cycleLabel}
              activeTitle={activeTitle}
              activeAmountText={activeAmountText}
              activeCategoryGroup={activeCategoryGroup}
              pillars={pillars}
              pulseSeq={pulseSeq}
              onQuickScenario={handleSampleChange}
            />
          </div>
        </div>
      </section>

      {/* 3-Step Animated Workflow */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-ink)]">
              Alur 3 Langkah Nyata
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
              Dirancang untuk dipakai 30 detik sehari, bukan bikin pusing.
            </h2>
          </div>
          <Link
            href="/app/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-ink)] hover:underline"
          >
            <span>Langsung praktik di /app</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Atur Tanggal Gajian & Buffer",
              body: "Tentukan tanggal gajian (misal tanggal 25) dan dana cadangan aman. Mesin Rust otomatis menghitung sisa hari menuju gajian berikutnya.",
            },
            {
              step: "02",
              title: "Ketik Pengeluaran Satu Baris",
              body: "Cukup tulis 'nasi padang 24.5rb qris'. Kategori, dompet, dan nominal langsung terdeteksi tanpa memilih 5 dropdown.",
            },
            {
              step: "03",
              title: "Patuhi Angka Safe-to-Spend",
              body: "Setiap tagihan rutin & PayLater otomatis dipotong di depan. Angka di kartu Prism adalah uang yang benar-benar aman dibelanjakan hari ini.",
            },
          ].map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.08, type: "spring", stiffness: 300, damping: 26 }}
              whileHover={{ y: -4 }}
              className="prism-surface rounded-[20px] p-6 space-y-2.5 transition-shadow hover:shadow-lg"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] font-mono text-xs font-bold text-[var(--accent-ink)]">
                {item.step}
              </span>
              <h3 className="text-base font-bold text-[var(--ink-primary)]">{item.title}</h3>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
                {item.body}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Multi-Page Directory Cards with Stagger & Hover Lift */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
        <div className="mb-6 flex items-center gap-2">
          <Layers className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-lg font-extrabold text-[var(--ink-primary)]">
            Pelajari Tiap Halaman Ekosistem SakuRapi
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ROUTE_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.href}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.08, type: "spring", stiffness: 300, damping: 26 }}
                whileHover={{ y: -4 }}
              >
                <Link
                  href={card.href}
                  className="group prism-surface flex h-full flex-col justify-between rounded-[20px] p-6 transition-shadow hover:border-teal-500/45 hover:shadow-lg"
                >
                  <div className="space-y-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)] transition-transform group-hover:scale-110">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-ink)]">
                      {card.eyebrow}
                    </p>
                    <h3 className="text-base font-extrabold text-[var(--ink-primary)]">
                      {card.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">{card.desc}</p>
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-ink)]">
                    <span>{card.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      <HomeDetailSections />
    </>
  );
}
