"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown, HelpCircle } from "lucide-react";
import { PRICING, resolveCheckoutUrl } from "@/lib/supabase-rpc";
import { formatRp } from "@/lib/format";

export const SAKURAPI_FAQS = [
  {
    q: "Bagaimana cara aktivasi setelah membayar Rp 9.900/bulan di Lynk.id?",
    a: "Setelah pembayaran di Lynk.id selesai, kamu akan diarahkan otomatis ke halaman Klaim Akses. Masukkan email yang dipakai saat checkout, minta kode OTP 6 digit ke emailmu untuk verifikasi, lalu buat kata sandi — akun Pro langsung aktif dalam hitungan detik.",
  },
  {
    q: "Apa saja yang saya dapatkan dalam paket Pro Rp 9.900/bulan?",
    a: "Semua fitur dan bonus langsung aktif tanpa biaya tambahan: batas jajan aman harian, catat cepat 1 baris, amplop 50/30/20 + alarm limit 80%, penjaga tagihan & rasio cicilan, sinkronisasi HP + laptop, backup & pulihkan data, cetak rapor bulanan (PDF), serta bonus Workbook Excel Tahunan 12 Bulan.",
  },
  {
    q: "Apakah satu langganan bisa dipakai di HP sekaligus laptop?",
    a: "Bisa. Cukup masuk dengan email dan kata sandi yang sama di HP maupun laptop; seluruh dompet, mutasi, amplop, dan tagihan tersinkron otomatis. Aplikasinya juga bisa dipasang langsung ke layar utama HP seperti aplikasi native.",
  },
  {
    q: "Seberapa aman dan privat data keuangan saya?",
    a: "Seluruh data keuangan diisolasi khusus untuk akunmu sendiri dengan enkripsi dan verifikasi OTP email. Tidak ada iklan, pelacak, maupun pihak lain yang bisa melihat catatan pribadimu.",
  },
  {
    q: "Bagaimana cara mengunduh Bonus Workbook Excel 12 Bulan?",
    a: "Begitu akun Pro aktif, tombol unduh di halaman Pengaturan dan halaman Klaim otomatis terbuka. Kamu bisa langsung mengunduh file Workbook Excel 12 Bulan (6 sheet rumus aktif) kapan saja.",
  },
  {
    q: "Bagaimana jika saya ingin ekspor data atau berhenti berlangganan?",
    a: "Data keuanganmu sepenuhnya milikmu. Kapan pun kamu bisa mengekspor riwayat mutasi ke CSV atau mencadangkan seluruh data ke file backup. Langganan bulanan dikelola transparan lewat Lynk.id tanpa ikatan kontrak tahunan.",
  },
] as const;

interface FaqSectionProps {
  id?: string;
  showCtaStrip?: boolean;
}

export function FaqSection({ id = "faq", showCtaStrip = false }: FaqSectionProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const checkoutUrl = resolveCheckoutUrl();

  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-ink)]">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Pertanyaan Umum (FAQ)</span>
          </p>
          <h2
            id={`${id}-heading`}
            className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]"
          >
            Hal yang sering ditanyakan sebelum berlangganan.
          </h2>
        </div>

        <Link
          href="/masuk/?tab=klaim"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-ink)] hover:underline"
        >
          <span>Sudah bayar? Klaim akses di sini</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="space-y-2.5">
        {SAKURAPI_FAQS.map((item, idx) => {
          const open = openFaq === idx;
          const panelId = `${id}-panel-${idx}`;
          const btnId = `${id}-btn-${idx}`;
          return (
            <div key={item.q} className="prism-surface rounded-2xl overflow-hidden">
              <button
                id={btnId}
                type="button"
                onClick={() => setOpenFaq(open ? null : idx)}
                aria-expanded={open}
                aria-controls={panelId}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-bold text-[var(--ink-primary)] cursor-pointer hover:bg-[var(--bg-subtle)]/45 transition-colors"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[var(--accent)] transition-transform ${
                    open ? "rotate-180" : ""
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className="px-5 pb-4 text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]"
                  >
                    {item.a}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {showCtaStrip && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-500/30 bg-[var(--accent-soft)]/45 px-5 py-4">
          <p className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)]">
            Siap rapikan arus kas bulanan dengan SakuRapi Pro {formatRp(PRICING.promoPrice)}/bulan?
          </p>
          <a
            href={checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-prism inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
          >
            <span>Langganan via Lynk.id</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </section>
  );
}
