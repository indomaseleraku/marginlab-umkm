"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  CalendarClock,
  Cloud,
  Crown,
  DatabaseBackup,
  FileSpreadsheet,
  LayoutDashboard,
  PieChart,
  Printer,
  ReceiptText,
  Sparkles,
} from "lucide-react";
import { DASHBOARD_TOUR_ITEMS, type DashboardTourItem } from "./dashboard-tour-data";
import { PRICING, resolveCheckoutUrl } from "@/lib/supabase-rpc";
import { formatRp } from "@/lib/format";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ringkasan: LayoutDashboard,
  transaksi: ReceiptText,
  amplop: PieChart,
  tagihan: CalendarClock,
  "cloud-sync": Cloud,
  "backup-json": DatabaseBackup,
  "cetak-rapor": Printer,
  "workbook-bonus": FileSpreadsheet,
};

const STICKY_TOP_PX = 72;
const STEP_SCROLL_PX = 280;
const BASE_STAGE_PX = 640;

interface DashboardTourSectionProps {
  defaultFilter?: "all" | "harian" | "cloud";
  headingTitle?: string;
  headingSub?: string;
}

export function DashboardTourSection({
  defaultFilter = "all",
  headingTitle = "Pantau seluruh keuangan dari satu dasbor.",
  headingSub = "Scroll ke bawah untuk melihat tangkapan layar asli seluruh 8 modul dalam langganan SakuRapi Cloud Pro Rp 9.900/bulan — dari batas jajan harian, parser Rust, amplop 50/30/20, sampai sinkronisasi HP + laptop dan bonus Workbook 12 Bulan.",
}: DashboardTourSectionProps) {
  const [filter, setFilter] = useState<"all" | "harian" | "cloud">(defaultFilter);
  const [isDesktop, setIsDesktop] = useState(false);

  const visibleItems = useMemo<readonly DashboardTourItem[]>(() => {
    if (filter === "harian") return DASHBOARD_TOUR_ITEMS.filter((i) => i.category === "harian");
    if (filter === "cloud") return DASHBOARD_TOUR_ITEMS.filter((i) => i.category === "cloud");
    return DASHBOARD_TOUR_ITEMS;
  }, [filter]);

  const [activeId, setActiveId] = useState<string>(
    defaultFilter === "cloud" ? "cloud-sync" : DASHBOARD_TOUR_ITEMS[0].id
  );

  const runwayRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const activeIdRef = useRef<string>(activeId);
  const visibleItemsRef = useRef<readonly DashboardTourItem[]>(visibleItems);
  const manualLockUntilRef = useRef<number>(0);

  activeIdRef.current = activeId;
  visibleItemsRef.current = visibleItems;

  const activeIdx = Math.max(
    0,
    visibleItems.findIndex((i) => i.id === activeId)
  );
  const activeItem = visibleItems[activeIdx] ?? visibleItems[0] ?? DASHBOARD_TOUR_ITEMS[0];

  // Track desktop breakpoint so scroll-runway sticky activates only on >= 1024px
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Preload real screenshot WebPs once to prevent white flash during rapid scroll transitions
  useEffect(() => {
    const urls = Array.from(
      new Set([...DASHBOARD_TOUR_ITEMS.map((i) => i.screenSrc), "/screens/screen-mobile.webp"])
    );
    urls.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, []);

  const applyProgressVisuals = useCallback((overallProgress: number, stepFraction: number) => {
    const clampedOverall = Math.max(0, Math.min(1, overallProgress));
    const clampedStep = Math.max(0, Math.min(1, stepFraction));
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clampedOverall.toFixed(4)})`;
    }
    if (stickyRef.current) {
      stickyRef.current.style.setProperty("--tour-step-fill", clampedStep.toFixed(4));
    }
  }, []);

  // Scroll-driven sticky runway engine on desktop (passive listener + rAF, zero per-pixel React re-renders)
  useEffect(() => {
    if (!isDesktop) return;

    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      const runway = runwayRef.current;
      const sticky = stickyRef.current;
      const items = visibleItemsRef.current;
      if (!runway || !sticky || items.length === 0) return;

      const rect = runway.getBoundingClientRect();
      const maxScroll = Math.max(1, rect.height - sticky.offsetHeight);
      const scrolled = STICKY_TOP_PX - rect.top;
      const rawProgress = Math.max(0, Math.min(1, scrolled / maxScroll));

      const exactSlot = rawProgress * items.length;
      const nextIdx = Math.min(items.length - 1, Math.floor(exactSlot));
      const stepFrac = rawProgress >= 1 ? 1 : Math.max(0, Math.min(1, exactSlot - nextIdx));

      applyProgressVisuals(rawProgress, stepFrac);

      if (performance.now() < manualLockUntilRef.current) {
        return;
      }

      const nextItem = items[nextIdx];
      if (nextItem && nextItem.id !== activeIdRef.current) {
        activeIdRef.current = nextItem.id;
        setActiveId(nextItem.id);
      }
    };

    const onScrollOrResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateFromScroll);
    };

    const onManualScrollIntent = () => {
      manualLockUntilRef.current = 0;
    };

    updateFromScroll();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    window.addEventListener("wheel", onManualScrollIntent, { passive: true });
    window.addEventListener("touchstart", onManualScrollIntent, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("wheel", onManualScrollIntent);
      window.removeEventListener("touchstart", onManualScrollIntent);
    };
  }, [isDesktop, visibleItems.length, applyProgressVisuals]);

  const handleSelectStep = (item: DashboardTourItem, idx: number) => {
    setActiveId(item.id);
    activeIdRef.current = item.id;

    if (!isDesktop || !runwayRef.current || !stickyRef.current) return;

    const runwayRect = runwayRef.current.getBoundingClientRect();
    const runwayDocTop = window.scrollY + runwayRect.top;
    const maxScroll = Math.max(1, runwayRect.height - stickyRef.current.offsetHeight);
    const targetProgress =
      visibleItems.length <= 1 ? 0 : Math.min(0.99, (idx + 0.32) / visibleItems.length);
    const targetY = Math.max(0, runwayDocTop - STICKY_TOP_PX + targetProgress * maxScroll);

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    manualLockUntilRef.current = prefersReduced ? 0 : performance.now() + 900;
    applyProgressVisuals(targetProgress, 0.32);
    window.scrollTo({ top: targetY, behavior: prefersReduced ? "auto" : "smooth" });
  };

  const handleFilterChange = (next: "all" | "harian" | "cloud") => {
    setFilter(next);
    const list =
      next === "harian"
        ? DASHBOARD_TOUR_ITEMS.filter((i) => i.category === "harian")
        : next === "cloud"
          ? DASHBOARD_TOUR_ITEMS.filter((i) => i.category === "cloud")
          : DASHBOARD_TOUR_ITEMS;

    if (list[0]) {
      setActiveId(list[0].id);
      activeIdRef.current = list[0].id;
    }

    if (isDesktop && runwayRef.current) {
      const runwayRect = runwayRef.current.getBoundingClientRect();
      if (runwayRect.top < STICKY_TOP_PX) {
        const runwayDocTop = window.scrollY + runwayRect.top;
        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        manualLockUntilRef.current = prefersReduced ? 0 : performance.now() + 900;
        applyProgressVisuals(0, 0.15);
        window.scrollTo({
          top: Math.max(0, runwayDocTop - STICKY_TOP_PX),
          behavior: prefersReduced ? "auto" : "smooth",
        });
      }
    }
  };

  const filters: Array<{ id: "all" | "harian" | "cloud"; label: string }> = [
    { id: "all", label: "Semua Modul Termasuk (8)" },
    { id: "harian", label: "Harian & Anggaran (4)" },
    { id: "cloud", label: "Cloud, Rapor & Bonus (4)" },
  ];

  const runwayMinHeight = isDesktop
    ? `${BASE_STAGE_PX + visibleItems.length * STEP_SCROLL_PX}px`
    : undefined;

  return (
    <section
      aria-label="Tur visual aplikasi SakuRapi"
      className="mx-auto max-w-6xl px-4 sm:px-6"
    >
      {/* Intro Heading sits above the sticky runway so 100% of sticky height serves the interactive showcase */}
      <div className="mb-6 max-w-3xl space-y-2.5">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-[var(--accent-soft)]/75 px-3 py-1 text-[11px] font-bold text-[var(--accent-ink)]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Tur Visual Aplikasi Asli · Semua Termasuk di Cloud Pro {formatRp(PRICING.promoPrice)}/bln</span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
          {headingTitle}
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[var(--ink-secondary)]">
          {headingSub}
        </p>
      </div>

      {/* Scroll-Driven Sticky Runway (Desktop >= 1024px) | Compact Tap Showcase (Mobile < 1024px) */}
      <div
        ref={runwayRef}
        data-tour-runway="true"
        style={runwayMinHeight ? { minHeight: runwayMinHeight } : undefined}
        className="relative"
      >
        <div
          ref={stickyRef}
          className="lg:sticky lg:top-[72px] lg:py-1"
        >
          {/* Compact Top Bar: Filter Switcher + Live Scroll Indicator + GPU Progress Rail */}
          <div className="mb-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {filters.map((f) => {
                  const active = filter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleFilterChange(f.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer border transition-colors ${
                        active
                          ? "border-teal-500/60 bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                          : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <div className="hidden lg:inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/90 px-3 py-1 text-[11px] font-semibold text-[var(--ink-secondary)]">
                <ArrowDown className="h-3 w-3 text-[var(--accent)] animate-bounce" />
                <span>Scroll untuk ganti otomatis · klik untuk loncat</span>
                <span className="font-mono font-bold text-[var(--accent-ink)] tabular-nums">
                  {String(activeIdx + 1).padStart(2, "0")}/{String(visibleItems.length).padStart(2, "0")}
                </span>
              </div>
            </div>

            {/* 60fps GPU-composited scroll progress track */}
            <div
              aria-hidden="true"
              className="hidden lg:block h-1 w-full overflow-hidden rounded-full bg-[var(--border-default)]/70"
            >
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 will-change-transform"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
          </div>

          {/* 2-Column Split: Scroll-Linked Feature Accordion (Left) + Real App Screenshot Stage (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
            {/* Left Scroll-Driven Accordion List */}
            <ol className="lg:col-span-5 space-y-1.5">
              {visibleItems.map((item, idx) => {
                const Icon = ICON_MAP[item.id] ?? LayoutDashboard;
                const isActive = item.id === activeItem.id;
                const isCloudItem = item.category === "cloud";

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-expanded={isActive}
                      data-tour-item={item.id}
                      onClick={() => handleSelectStep(item, idx)}
                      className={`relative w-full text-left rounded-[18px] px-3.5 py-2.5 transition-[background-color,border-color,box-shadow] cursor-pointer border overflow-hidden ${
                        isActive
                          ? "bg-[var(--bg-surface)] border-teal-500/45 shadow-lg py-3"
                          : "bg-transparent border-transparent hover:bg-[var(--bg-surface)]/65 hover:border-[var(--border-default)]"
                      }`}
                    >
                      {/* Active left vertical scroll-fill accent */}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="hidden lg:block absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[var(--border-default)] overflow-hidden"
                        >
                          <span
                            className="block h-full w-full origin-top bg-gradient-to-b from-emerald-500 to-teal-500"
                            style={{ transform: "scaleY(var(--tour-step-fill, 0.25))" }}
                          />
                        </span>
                      )}

                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            isActive
                              ? isCloudItem
                                ? "bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-sm"
                                : "bg-[var(--accent)] text-white shadow-sm"
                              : "bg-[var(--accent-soft)]/70 text-[var(--accent-ink)]"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[13px] font-bold leading-snug ${
                                isActive ? "text-[var(--ink-primary)]" : "text-[var(--ink-secondary)]"
                              }`}
                            >
                              {item.title}
                            </span>
                            {!isActive && isCloudItem && (
                              <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-ink)]">
                                <Crown className="h-2.5 w-2.5" />
                                Cloud
                              </span>
                            )}
                          </div>

                          {isActive && (
                            <motion.div
                              initial={{ opacity: 0, y: -3 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.16, ease: "easeOut" }}
                            >
                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                                {item.desc}
                              </p>
                              <div className="mt-2 flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                    isCloudItem
                                      ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                                      : "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                                  }`}
                                >
                                  {isCloudItem && <Crown className="h-3 w-3" />}
                                  {item.categoryLabel}
                                </span>
                              </div>
                            </motion.div>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Right Real-Screenshot Showcase Stage */}
            <div className="lg:col-span-7">
              <div className="relative rounded-[26px] border border-[var(--border-default)] bg-gradient-to-br from-emerald-500/12 via-[var(--bg-surface)] to-sky-500/14 p-3.5 sm:p-5 shadow-md overflow-hidden">
                {/* Subtle decorative prism ring */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -bottom-16 h-64 w-64 rounded-full border-[18px] border-teal-500/10"
                />

                {/* Browser Chrome Frame */}
                <div className="relative z-10 overflow-hidden rounded-[18px] border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--bg-subtle)]/80 px-3.5 py-1.5 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    </div>
                    <span className="truncate font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                      sakurapi.kimyekaardiansyah.my.id{activeItem.routePath}
                    </span>
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[9px] font-bold text-[var(--accent-ink)]">
                      ASLI
                    </span>
                  </div>

                  {/* Instant-Sync Screenshot Viewport (immune to rapid scroll desync) */}
                  <div className="relative aspect-[16/10] max-h-[315px] w-full bg-[var(--bg-canvas)] overflow-hidden">
                    <motion.img
                      key={activeItem.id}
                      src={activeItem.screenSrc}
                      alt={activeItem.screenAlt}
                      data-active-screen={activeItem.id}
                      initial={{ opacity: 0.25, scale: 1.012 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.22, ease: "easeOut" }}
                      className="h-full w-full object-contain object-top bg-[var(--bg-canvas)]"
                    />

                    {/* Mobile Companion Overlay for Multi-Device Cloud Sync Tab */}
                    <AnimatePresence>
                      {activeItem.showMobileCompanion && (
                        <motion.div
                          initial={{ opacity: 0, y: 18, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 12, scale: 0.94 }}
                          transition={{ type: "spring", stiffness: 320, damping: 26 }}
                          className="hidden sm:block absolute left-4 bottom-3 z-10 w-[138px] overflow-hidden rounded-[20px] border-[3px] border-slate-900 bg-white shadow-2xl"
                        >
                          <img
                            src="/screens/screen-mobile.webp"
                            alt="Tampilan mobile SakuRapi tersinkron di HP"
                            className="w-full h-auto block"
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Floating Zoomed Spotlight Callout Card (instant-sync on rapid scroll) */}
                <motion.div
                  key={`spot-${activeItem.id}`}
                  data-active-spotlight={activeItem.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="relative z-20 mt-3.5 sm:-mt-16 sm:ml-auto sm:mr-2 sm:max-w-[320px] rounded-[18px] border border-teal-500/35 bg-[var(--bg-surface)]/95 p-3.5 shadow-2xl backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-ink)]">
                      {activeItem.highlight.badge}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[var(--ink-muted)] tabular-nums">
                      {String(activeIdx + 1).padStart(2, "0")} / {String(visibleItems.length).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs font-bold text-[var(--ink-secondary)]">
                    {activeItem.highlight.title}
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-extrabold tabular-nums text-[var(--ink-primary)]">
                    {activeItem.highlight.metric}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                    {activeItem.highlight.detail}
                  </p>

                  {activeItem.highlight.extraRows && (
                    <div className="mt-2.5 space-y-1 border-t border-[var(--border-default)] pt-2 text-[11px]">
                      {activeItem.highlight.extraRows.map((row) => (
                        <div key={row.label} className="flex items-center justify-between gap-2">
                          <span className="text-[var(--ink-secondary)]">{row.label}</span>
                          <strong className="font-mono font-bold tabular-nums text-[var(--ink-primary)]">
                            {row.value}
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>

                {/* Bottom Action Bar */}
                <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-default)] pt-3.5">
                  <Link
                    href="/app/"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-primary)] hover:text-[var(--accent-ink)]"
                  >
                    <span>Pratinjau langsung di /app</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--accent)]" />
                  </Link>
                  <a
                    href={resolveCheckoutUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-prism inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                  >
                    <span>Aktifkan Cloud Pro {formatRp(PRICING.promoPrice)}/bln</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
