import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border-default)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2 max-w-sm">
          <BrandMark compact showBadge />
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            Aplikasi pengatur pengeluaran bulanan, batas aman harian (Safe-to-Spend), amplop
            50/30/20, dan sinkronisasi Cloud bertenaga mesin hitung Rust WebAssembly.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-[var(--ink-secondary)]">
          <Link href="/" className="hover:text-[var(--ink-primary)] transition-colors">
            Beranda
          </Link>
          <Link href="/fitur/" className="hover:text-[var(--ink-primary)] transition-colors">
            Fitur
          </Link>
          <Link href="/simulator/" className="hover:text-[var(--ink-primary)] transition-colors">
            Simulator Gaji
          </Link>
          <Link href="/harga/" className="hover:text-[var(--ink-primary)] transition-colors">
            Harga & FAQ
          </Link>
          <Link href="/masuk/" className="hover:text-[var(--ink-primary)] transition-colors">
            Masuk / Klaim Lynk.id
          </Link>
          <Link href="/app/" className="text-[var(--accent-ink)] hover:underline">
            Buka Aplikasi
          </Link>
        </div>
      </div>
      <div className="border-t border-[var(--border-default)] py-4 text-center text-[11px] text-[var(--ink-muted)]">
        SakuRapi Cloud OS · Pembayaran resmi diproses melalui Lynk.id · Privasi Zero-Trust
      </div>
    </footer>
  );
}
