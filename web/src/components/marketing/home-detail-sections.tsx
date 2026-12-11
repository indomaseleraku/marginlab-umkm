"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Check, Lock, ShieldCheck, Sparkles, Users, X } from "lucide-react";
import { DashboardTourSection } from "./dashboard-tour-section";
import { FaqSection } from "./faq-section";
import { PRICING, resolveCheckoutUrl } from "@/lib/supabase-rpc";
import { formatRp } from "@/lib/format";

const COMPARISON_ROWS = [
  {
    aspect: "Kecepatan Catat Transaksi",
    oldWay: "Isi 5–6 kolom dropdown & pilih tanggal manual",
    sakurapi: "Ketik 1 baris seperti chat ('kopi 28rb qris') — diproses Rust < 1 ms",
  },
  {
    aspect: "Batas Aman Jajan Hari Ini",
    oldWay: "Cuma lihat total saldo; tidak tahu mana uang tagihan & mana uang jajan",
    sakurapi: "Otomatis memotong tagihan belum lunas & buffer -> angka Safe-to-Spend harian",
  },
  {
    aspect: "Siklus Tanggal Gajian",
    oldWay: "Terkunci tanggal 1–30 kalender sehingga laporan berantakan",
    sakurapi: "Siklus gajian fleksibel tgl 1–28 lintas bulan & zona waktu lokal WIB/WITA/WIT",
  },
  {
    aspect: "Kontrol PayLater & Cicilan",
    oldWay: "Baru sadar sesak saat jatuh tempo datang bersamaan",
    sakurapi: "Radar Rasio Utang (DSR) + pengingat jatuh tempo + 1 klik 'Tandai Lunas'",
  },
  {
    aspect: "Biaya & Privasi Data",
    oldWay: "Aplikasi asing Rp 75rb–150rb/bulan atau rawan iklan/pelacak",
    sakurapi: "1 paket lengkap Rp 9.900/bulan + Supabase RLS Zero-Trust & Workbook 12 Bulan",
  },
] as const;

const PERSONAS = [
  {
    role: "Anak Kos & First Jobber",
    income: "Gaji Rp 5.000.000 / bln",
    challenge: "Sering habis duluan di minggu ke-3 karena pesan makan online & kopi harian yang tidak terasa.",
    setup: "Buffer Rp 350rb · Amplop Makan Rp 1,2jt · Target Dana Darurat Rp 600rb/bln -> Safe-to-Spend ~Rp 82rb/hari.",
  },
  {
    role: "Karyawan & Pengguna PayLater",
    income: "Gaji Rp 8.500.000 / bln",
    challenge: "Tagihan kos, kirim orang tua, WiFi, dan cicilan gadget jatuh tempo di tanggal berbeda-beda.",
    setup: "Tagihan Rp 1,18jt terkunci otomatis · Rasio DSR terpantau 7,6% (Aman) · Auto-Save Rp 1jt di awal gajian.",
  },
  {
    role: "Freelancer & Penghasilan Proyek",
    income: "Rata-rata Rp 12.000.000 / bln",
    challenge: "Uang proyek cair tidak menentu sehingga rawan tercampur antara dana operasional dan tabungan.",
    setup: "Multi-dompet terpisah (Bank Payroll, QRIS Harian, SeaBank Darurat) + Backup JSON & Workbook 12 Bulan.",
  },
] as const;

export function HomeDetailSections() {
  return (
    <div className="space-y-16 pb-16">
      {/* 1. Flagship Scroll-Driven Screenshot Tour (All 8 Included Cloud Pro Features) */}
      <DashboardTourSection />

      {/* 2. Concrete Comparison: Cara Lama vs SakuRapi */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-ink)]">
            Mengapa Pindah ke SakuRapi
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            Bukan sekadar buku kas statis — ini radar arus kas bulananmu.
          </h2>
        </div>

        <div className="prism-surface rounded-[24px] p-5 sm:p-6 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm min-w-[600px]">
            <thead>
              <tr className="border-b border-[var(--border-default)] text-[var(--ink-secondary)]">
                <th className="py-3 pr-4 font-bold">Aspek Harian</th>
                <th className="py-3 px-4 font-bold">Cara Lama (Manual / App Biasa)</th>
                <th className="py-3 pl-4 font-bold text-[var(--accent-ink)]">SakuRapi Cloud OS v5.0</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-default)]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.aspect}>
                  <td className="py-3.5 pr-4 font-bold text-[var(--ink-primary)]">{row.aspect}</td>
                  <td className="py-3.5 px-4 text-[var(--ink-secondary)]">
                    <span className="inline-flex items-start gap-2">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      <span>{row.oldWay}</span>
                    </span>
                  </td>
                  <td className="py-3.5 pl-4 font-medium text-[var(--ink-primary)]">
                    <span className="inline-flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{row.sakurapi}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Real Indonesian Salary Scenarios */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-ink)]">
              <Users className="h-3.5 w-3.5" />
              Skenario Penggunaan Nyata
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
              Dirancang untuk realitas gaji & pola belanja di Indonesia.
            </h2>
          </div>
          <Link
            href="/simulator/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-ink)] hover:underline"
          >
            <span>Hitung skenario gajimu sendiri</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PERSONAS.map((p, idx) => (
            <motion.div
              key={p.role}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.08, type: "spring", stiffness: 300, damping: 26 }}
              className="prism-surface rounded-[22px] p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <span className="inline-flex rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono text-[11px] font-bold text-[var(--accent-ink)]">
                  {p.income}
                </span>
                <h3 className="text-base font-extrabold text-[var(--ink-primary)]">{p.role}</h3>
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">{p.challenge}</p>
              </div>
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3 text-[11px] leading-relaxed text-[var(--ink-primary)] font-medium">
                {p.setup}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 4. Comprehensive FAQ Directly on Beranda */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <FaqSection id="faq-beranda" />
      </div>

      {/* 5. Zero-Trust Privacy + Final Conversion Banner */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="prism-glass-card rounded-[28px] p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-surface)] px-3 py-1 text-xs font-bold text-[var(--accent-ink)]">
              <ShieldCheck className="h-4 w-4" />
              <span>Privasi Zero-Trust · Pembayaran Resmi Lynk.id</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
              Satu langganan Cloud Pro {formatRp(PRICING.promoPrice)}/bulan untuk seluruh arus kasmu.
            </h2>
            <p className="text-sm text-[var(--ink-secondary)] max-w-2xl">
              Aktifkan Cloud Pro lewat Lynk.id — webhook otomatis menerbitkan lisensi unik milikmu
              dan langsung membuka seluruh 8 modul, sinkronisasi HP + laptop, backup JSON, serta
              Workbook Excel 12 Bulan (6 Sheet).
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-[var(--ink-secondary)] pt-1">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
                Supabase Row Level Security
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                Aktivasi Otomatis via Webhook
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-2.5">
            <a
              href={resolveCheckoutUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-prism flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold"
            >
              <span>Langganan Pro {formatRp(PRICING.promoPrice)}/bln</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              href="/app/"
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] py-3 text-xs font-bold text-[var(--ink-primary)] hover:border-teal-500/50 transition-colors"
            >
              <span>Lihat Pratinjau Aplikasi</span>
            </Link>
            <Link
              href="/masuk/"
              className="text-center text-xs font-bold text-[var(--accent-ink)] hover:underline pt-1"
            >
              Sudah punya akun atau bayar? Masuk / Klaim -&gt;
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
