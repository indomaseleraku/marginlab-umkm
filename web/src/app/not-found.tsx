import Link from "next/link";
import { ArrowLeft, LayoutDashboard } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] px-4">
      <div className="prism-surface max-w-md w-full rounded-[24px] p-8 text-center space-y-4">
        <div className="font-mono text-4xl font-extrabold text-[var(--accent)]">404</div>
        <h1 className="text-xl font-extrabold text-[var(--ink-primary)]">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Tautan yang kamu buka tidak tersedia. Kembali ke Beranda atau langsung buka Aplikasi
          SakuRapi.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Beranda</span>
          </Link>
          <Link
            href="/app/"
            className="btn-prism inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span>Buka Aplikasi</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
