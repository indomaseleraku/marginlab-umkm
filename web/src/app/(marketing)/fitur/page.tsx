"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, CalendarClock, Cpu, Lock, PieChart, ShieldCheck, Terminal } from "lucide-react";
import { useWorkspace } from "@/lib/workspace-store";
import { formatRp } from "@/lib/format";

const TEST_SENTENCES = [
  "kopi kenangan 28rb qris",
  "Rp\u00a085.000 bensin pertamax",
  "kopi – 24,5rb gopay",
  "nabung dana darurat 1jt seabank",
  "+gaji bulanan 8.5jt bca",
  "bayar listrik 350rb bca",
] as const;

const PILLARS = [
  {
    icon: Cpu,
    title: "Hitung Otomatis & Akurat",
    desc: "Nominal bahasa sehari-hari, siklus tanggal gajian fleksibel (WIB/WITA/WIT), dan batas aman jajan harian dihitung instan tanpa pembulatan meleset.",
  },
  {
    icon: PieChart,
    title: "Amplop 50/30/20 Otomatis",
    desc: "Setiap transaksi langsung dikelompokkan ke Kebutuhan, Keinginan, Cicilan, atau Tabungan. Peringatan muncul saat amplop menyentuh 80%.",
  },
  {
    icon: CalendarClock,
    title: "Penjaga Tagihan & Cicilan PayLater",
    desc: "Tagihan rutin dan cicilan belum lunas otomatis memotong batas jajan harian. Satu klik 'Tandai Lunas' langsung mencatat pembayaran ke dompet terkait.",
  },
  {
    icon: ShieldCheck,
    title: "Sinkronisasi Cloud & Data Privat",
    desc: "Data keuangan tersinkron aman di HP dan laptop, terisolasi khusus untuk akunmu sendiri dengan verifikasi OTP email.",
  },
] as const;

export default function FiturPage() {
  const { engine, workspace } = useWorkspace();
  const [input, setInput] = useState<string>(TEST_SENTENCES[0]);

  const result = useMemo(() => {
    if (!engine) return null;
    const t0 = performance.now();
    const parsed = engine.parseQuickInput(input, workspace.wallets);
    const ms = Math.max(0.01, performance.now() - t0);
    return { parsed, ms };
  }, [engine, input, workspace.wallets]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-12">
      <header className="max-w-2xl space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-ink)]">
          Fitur Lengkap
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
          Catat keuangan secepat chat, hitung batas jajan otomatis.
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)]">
          Coba langsung pencatatan satu baris di bawah ini — nominal, kategori, dan dompet langsung
          dikenali otomatis.
        </p>
      </header>

      {/* Live Interactive Quick-Parse Sandbox */}
      <section className="prism-glass-card rounded-[26px] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[var(--ink-primary)]">
            <Terminal className="h-4 w-4 text-[var(--accent)]" />
            <span>Coba Catat Cepat</span>
          </div>
          <span className="rounded-full bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-bold text-[var(--accent-ink)]">
            Deteksi Otomatis
          </span>
        </div>

        <input
          id="sandbox-parser-input"
          name="sandboxParserInput"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ketik kalimat transaksi bebas..."
          className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-sm sm:text-base font-medium text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
        />

        <div className="flex flex-wrap gap-1.5">
          {TEST_SENTENCES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setInput(s)}
              className="rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/90 px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-teal-500/50 hover:text-[var(--ink-primary)] cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>

        {result?.parsed ? (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { k: "Nominal", v: formatRp(result.parsed.amount) },
              { k: "Tipe", v: result.parsed.type === "income" ? "Pemasukan" : "Pengeluaran" },
              { k: "Kategori", v: result.parsed.categoryName },
              { k: "Dompet", v: result.parsed.walletName },
              { k: "Catatan", v: result.parsed.title },
            ].map((cell) => (
              <div
                key={cell.k}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  {cell.k}
                </div>
                <div className="mt-1 font-mono text-xs sm:text-sm font-bold text-[var(--ink-primary)] break-words">
                  {cell.v}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs font-semibold text-amber-800 dark:text-amber-300">
            {engine
              ? "Masukkan nominal yang valid, contoh: kopi 28rb qris."
              : "Menyiapkan demo..."}
          </div>
        )}
      </section>

      {/* Feature Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PILLARS.map((p, idx) => {
          const Icon = p.icon;
          return (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: idx * 0.06, type: "spring", stiffness: 300, damping: 26 }}
              className="prism-surface rounded-[22px] p-6 space-y-3"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-extrabold text-[var(--ink-primary)]">{p.title}</h2>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">{p.desc}</p>
            </motion.div>
          );
        })}
      </section>

      {/* Supported Syntax & Formula Reference */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 prism-surface rounded-[24px] p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[var(--ink-primary)]">
            Format Catat Cepat yang Didukung
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              { fmt: "28rb / 24,5rb / 55k", out: "Rp 28.000 / Rp 24.500 / Rp 55.000" },
              { fmt: "1.5jt / 2,5juta", out: "Rp 1.500.000 / Rp 2.500.000" },
              { fmt: "Rp 85.000 / 650000", out: "Rp 85.000 / Rp 650.000" },
              { fmt: "+gaji / +bonus / + 450rb", out: "Otomatis masuk sebagai Pemasukan" },
              { fmt: "qris, gopay, ovo, dana", out: "Otomatis pilih dompet E-Wallet" },
              { fmt: "bca, transfer, seabank, cash", out: "Otomatis pilih Bank / Tabungan / Tunai" },
            ].map((row) => (
              <div
                key={row.fmt}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3"
              >
                <div className="font-mono font-bold text-[var(--accent-ink)]">{row.fmt}</div>
                <div className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">{row.out}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 prism-glass-card rounded-[24px] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <h2 className="text-base font-extrabold text-[var(--ink-primary)]">
              Cara Hitung Batas Aman Harian
            </h2>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              SakuRapi menyisihkan dana cadangan dan tagihan belum lunas terlebih dahulu, lalu
              membagi sisa dana aman dengan sisa hari menuju tanggal gajian berikutnya:
            </p>
            <div className="rounded-xl bg-[var(--bg-surface)]/85 p-3.5 text-xs leading-relaxed text-[var(--ink-primary)] border border-teal-500/25 space-y-1 font-medium">
              <div>1. Sisa dana aman = Saldo tersedia − Cadangan − Tagihan belum lunas</div>
              <div>2. Batas jajan harian = Sisa dana aman ÷ Sisa hari menuju gajian</div>
            </div>
          </div>
          <p className="text-[11px] font-semibold text-[var(--accent-ink)]">
            Diperbarui otomatis setiap kali kamu mencatat transaksi atau melunasi tagihan.
          </p>
        </div>
      </section>

      {/* CTA Strip */}
      <div className="prism-surface rounded-[24px] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-ink)]">
            <Lock className="h-3.5 w-3.5" />
            <span>Semua fitur & bonus Workbook 12 Bulan · Rp 9.900/bulan</span>
          </div>
          <h3 className="text-xl font-extrabold text-[var(--ink-primary)]">
            Ingin tahu apakah gajimu sekarang rawan boncos?
          </h3>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/simulator/" className="btn-prism inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold">
            <span>Uji di Simulator Gaji</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/harga/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-xs font-bold text-[var(--ink-primary)]"
          >
            <span>Langganan Pro Rp 9.900/bln</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
