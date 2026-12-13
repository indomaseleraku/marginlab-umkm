"use client";

import React from "react";
import { Cloud, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { callSupabaseRpc, type CloudSession } from "@/lib/supabase-rpc";
import type { WorkspaceAnalytics } from "@/lib/rust-engine";
import { formatRp } from "@/lib/format";

interface ProMembershipCardProps {
  cloudSession: CloudSession | null;
  formattedExpiry: string | null;
  busyLic: boolean;
  busyLogout: boolean;
  setBusyLogout: (v: boolean) => void;
  onPush: () => void;
  onPull: () => void;
  onCheckPayment: () => void;
  onClearSession: () => void;
  onToast: (msg: string) => void;
}

export function ProMembershipCard({
  cloudSession,
  formattedExpiry,
  busyLic,
  busyLogout,
  setBusyLogout,
  onPush,
  onPull,
  onCheckPayment,
  onClearSession,
  onToast,
}: ProMembershipCardProps) {
  const parts = (cloudSession?.account.fullName || "SR").trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (parts[0] || "SR").slice(0, 2).toUpperCase();

  return (
    <section className="app-hero-emerald rounded-[26px] p-5 sm:p-6 space-y-5">
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/14 border border-white/20 text-sm font-extrabold text-white">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Keanggotaan SakuRapi Pro</span>
            </div>
            <div className="truncate text-lg font-extrabold text-white mt-0.5">
              {cloudSession?.account.fullName || "Anggota Pro"}
            </div>
            <div className="truncate text-xs text-emerald-100/75">
              {cloudSession?.account.email}
              {formattedExpiry ? ` · Masa aktif Pro s/d ${formattedExpiry}` : ""}
            </div>
          </div>
        </div>

        <span className="rounded-full border border-emerald-300/30 bg-white/12 px-3 py-1 font-mono text-[11px] font-bold text-emerald-100">
          PRO AKTIF · {cloudSession?.account.licenseCode || "PRO"}
        </span>
      </div>

      {cloudSession && (
        <div className="relative z-10 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onPush}
            className="inline-flex items-center gap-1.5 rounded-full bg-white text-slate-900 px-4 py-2 text-xs font-extrabold cursor-pointer hover:bg-emerald-50 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5 text-emerald-700" />
            Simpan ke Cloud
          </button>
          <button
            type="button"
            onClick={onPull}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white cursor-pointer hover:bg-white/15 transition-colors"
          >
            <Cloud className="h-3.5 w-3.5" />
            Muat dari Cloud
          </button>
          <button
            type="button"
            disabled={busyLic}
            onClick={onCheckPayment}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white cursor-pointer hover:bg-white/15 transition-colors disabled:opacity-50"
          >
            Cek Perpanjangan Lynk.id
          </button>
          <button
            type="button"
            disabled={busyLogout}
            onClick={async () => {
              setBusyLogout(true);
              try {
                const tok = cloudSession?.token;
                if (tok) {
                  await callSupabaseRpc("fin_logout_session", { p_token: tok }).catch(() => {});
                }
                onClearSession();
                onToast("Berhasil keluar dari akun.");
              } finally {
                setBusyLogout(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/35 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-100 cursor-pointer hover:bg-rose-500/25 transition-colors disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
          <button
            type="button"
            disabled={busyLogout}
            onClick={async () => {
              setBusyLogout(true);
              try {
                const tok = cloudSession?.token;
                if (tok) {
                  await callSupabaseRpc("fin_logout_all_sessions", { p_token: tok });
                }
                onClearSession();
                onToast("Semua sesi di seluruh perangkat telah dicabut.");
              } catch (err) {
                onToast(
                  err instanceof Error
                    ? `Gagal mencabut sesi perangkat lain: ${err.message}`
                    : "Gagal mencabut sesi perangkat lain. Periksa koneksi lalu coba lagi."
                );
              } finally {
                setBusyLogout(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/45 bg-rose-500/25 px-4 py-2 text-xs font-bold text-white cursor-pointer hover:bg-rose-500/35 transition-colors disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar Semua Perangkat
          </button>
        </div>
      )}
    </section>
  );
}

export function MonthlyReportPrint({ analytics }: { analytics: WorkspaceAnalytics }) {
  return (
    <section className="hidden print:block rounded-2xl border border-slate-300 p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-300 pb-3">
        <div>
          <h2 className="text-lg font-extrabold">Rapor Evaluasi Bulanan SakuRapi</h2>
          <p className="text-xs text-slate-600">
            Siklus {analytics.cycle.startIso} s/d {analytics.cycle.endIso} · Sisa {analytics.cycle.daysRemaining} hari
          </p>
        </div>
        <span className="font-mono text-xs font-bold">Ringkasan Bulanan</span>
      </div>
      <div className="grid grid-cols-4 gap-3 text-xs">
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-slate-600">Batas Aman / Hari</div>
          <strong className="font-mono text-sm">{formatRp(analytics.safeDaily)}</strong>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-slate-600">Saldo Tersedia</div>
          <strong className="font-mono text-sm">{formatRp(analytics.totalLiquidBalance)}</strong>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-slate-600">Pengeluaran Siklus</div>
          <strong className="font-mono text-sm">{formatRp(analytics.cycleExpense)}</strong>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-slate-600">Rasio Cicilan</div>
          <strong className="font-mono text-sm">{analytics.dsrPct.toFixed(1).replace(".", ",")}%</strong>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-slate-600">Kebutuhan (50%)</div>
          <strong className="font-mono">{formatRp(analytics.groupSpent.needs + analytics.groupSpent.debt)}</strong>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-slate-600">Keinginan (30%)</div>
          <strong className="font-mono">{formatRp(analytics.groupSpent.wants)}</strong>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-slate-600">Tabungan (20%)</div>
          <strong className="font-mono">{formatRp(analytics.groupSpent.savings)}</strong>
        </div>
      </div>
    </section>
  );
}
