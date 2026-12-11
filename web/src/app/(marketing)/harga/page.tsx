"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { formatRp } from "@/lib/format";
import { PRICING, resolveCheckoutUrl } from "@/lib/supabase-rpc";
import { DashboardTourSection } from "@/components/marketing/dashboard-tour-section";
import { FaqSection } from "@/components/marketing/faq-section";

const INCLUDED_MODULES = [
  {
    module: "Ringkasan & Safe-to-Spend Harian (Rust i64)",
    detail: "Batas jajan aman harian otomatis memotong tagihan belum lunas & dana buffer.",
  },
  {
    module: "Parser Transaksi Cepat 1 Baris (< 0,3 ms)",
    detail: "Ketik bebas seperti chat ('kopi 28rb qris') + filter mutasi, transfer dompet & CSV.",
  },
  {
    module: "Amplop Budget 50/30/20 & Alarm Limit 80%",
    detail: "Kelompokkan otomatis Kebutuhan, Keinginan & Tabungan dengan batas limit fleksibel.",
  },
  {
    module: "Penjaga Tagihan, PayLater DSR & Target Tabungan",
    detail: "Pantau rasio cicilan sehat <= 20%, 1 klik Tandai Lunas, dan kawal dana darurat.",
  },
  {
    module: "Sinkronisasi Cloud Lintas HP & Laptop (Supabase RLS)",
    detail: "Catat dari HP di jalan, pantau grafik lengkap di laptop secara real-time & terisolasi.",
  },
  {
    module: "Backup & Restore Database Pribadi (.JSON)",
    detail: "Cadangkan 100% dompet, transaksi, amplop, dan tagihan kapan saja dalam 1 klik.",
  },
  {
    module: "Cetak Rapor Pengeluaran Bulanan (PDF/Print)",
    detail: "Layout evaluasi bulanan bersih bebas tombol navigasi untuk arsip pribadi/keluarga.",
  },
  {
    module: "Bonus Workbook Excel Tahunan 12 Bulan (6 Sheet)",
    detail: "Unduh langsung SakuRapi-Workbook-Tahunan-12Bulan.xlsx berumus aktif dari server.",
  },
] as const;

export default function HargaPage() {
  const checkoutUrl = resolveCheckoutUrl();
  const discountPct = Math.round(
    ((PRICING.normalPrice - PRICING.promoPrice) / PRICING.normalPrice) * 100
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-14">
      <header className="max-w-2xl space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-ink)]">
          Satu Paket Lengkap · Tanpa Tier Ribet
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
          Cuma {formatRp(PRICING.promoPrice)} per bulan — kurang dari segelas kopi susu — untuk
          menghentikan kebocoran ratusan ribu.
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)]">
          Tidak ada fitur yang dipotong-potong atau biaya tersembunyi. Satu langganan{" "}
          <strong className="text-[var(--ink-primary)]">SakuRapi Cloud Pro</strong> langsung membuka
          seluruh 8 modul aplikasi, sinkronisasi HP + laptop, dan bonus Workbook Excel 12 Bulan.
        </p>
      </header>

      {/* Single Flagship All-In-One Cloud Pro Pricing Card */}
      <section className="prism-glass-card rounded-[28px] p-6 sm:p-8 lg:p-10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Price, Discount & Checkout Actions */}
          <div className="lg:col-span-5 space-y-5 lg:border-r lg:border-[var(--border-default)] lg:pr-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-3 py-1 text-xs font-bold text-[var(--accent-ink)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                SakuRapi Cloud Pro · All-In-One
              </span>
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                HEMAT {discountPct}%
              </span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--ink-primary)]">
                Akses Penuh Bulanan
              </h2>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-mono text-4xl sm:text-5xl font-extrabold text-[var(--ink-primary)] tabular-nums">
                  {formatRp(PRICING.promoPrice)}
                </span>
                <span className="text-sm font-bold text-[var(--ink-secondary)]">
                  /{PRICING.billingPeriod}
                </span>
                <span className="font-mono text-sm line-through text-[var(--ink-muted)] tabular-nums">
                  {formatRp(PRICING.normalPrice)}
                </span>
              </div>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
                Pembayaran aman resmi via Lynk.id (QRIS, e-wallet, VA Bank). Aktivasi lisensi unik{" "}
                <span className="font-mono font-bold text-[var(--ink-primary)]">SR-XXXX</span>{" "}
                otomatis lewat webhook server &amp; OTP email 6 digit.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-prism flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold"
              >
                <span>Langganan Pro via Lynk.id</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/masuk/?tab=klaim"
                className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2.5 text-xs font-bold text-[var(--ink-primary)] hover:border-teal-500/50 transition-colors"
              >
                <span>Sudah bayar di Lynk.id? Klaim akses sekarang -&gt;</span>
              </Link>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-[11px] font-semibold text-[var(--ink-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
                Zero-Trust Supabase RLS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                Aktif Instan via Webhook
              </span>
            </div>
          </div>

          {/* Right: Complete 8-Item Included Grid */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[var(--accent-ink)]">
                Semua 8 Modul & Bonus Langsung Termasuk
              </h3>
              <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ink-secondary)]">
                100% FULL ACCESS
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {INCLUDED_MODULES.map((item) => (
                <div
                  key={item.module}
                  className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)]/85 p-3.5"
                >
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--ink-primary)] leading-snug">
                      {item.module}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Scroll-Driven Visual Screenshot Tour of All 8 Cloud Pro Features */}
      <div className="-mx-4 sm:-mx-6">
        <DashboardTourSection
          defaultFilter="all"
          headingTitle="Lihat langsung seluruh isi langganan Cloud Pro Rp 9.900/bulan."
          headingSub="Scroll halaman ke bawah untuk meninjau otomatis seluruh 8 modul dan bonus di dalam SakuRapi Cloud Pro — mulai dari Safe-to-Spend harian, parser Rust, sinkronisasi HP + laptop, backup JSON, hingga unduhan Workbook Excel 12 Bulan."
        />
      </div>

      {/* Included Specification Table (Single-Plan Breakdown) */}
      <section className="prism-surface rounded-[24px] p-5 sm:p-6 overflow-x-auto">
        <h2 className="text-base font-extrabold text-[var(--ink-primary)] mb-4">
          Rincian Modul & Verifikasi Server Cloud Pro ({formatRp(PRICING.promoPrice)}/bln)
        </h2>
        <table className="w-full text-left text-xs sm:text-sm min-w-[560px]">
          <thead>
            <tr className="border-b border-[var(--border-default)] text-[var(--ink-secondary)]">
              <th className="py-2.5 pr-4 font-bold">Modul / Deliverable</th>
              <th className="py-2.5 px-4 font-bold">Manfaat Utama</th>
              <th className="py-2.5 pl-4 text-center font-bold text-[var(--accent-ink)]">
                Cloud Pro
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-default)]">
            {INCLUDED_MODULES.map((row) => (
              <tr key={row.module}>
                <td className="py-3 pr-4 font-bold text-[var(--ink-primary)]">{row.module}</td>
                <td className="py-3 px-4 text-[var(--ink-secondary)]">{row.detail}</td>
                <td className="py-3 pl-4 text-center">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-ink)]">
                    <Check className="h-3.5 w-3.5" />
                    Termasuk
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Shared Comprehensive FAQ Accordion */}
      <FaqSection id="faq-harga" showCtaStrip />
    </div>
  );
}
