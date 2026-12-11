"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Cloud,
  Download,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { useWorkspace } from "@/lib/workspace-store";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { formatRp } from "@/lib/format";
import { getLocalIsoDate } from "@/lib/local-date";
import { sanitizeImportedWorkspace } from "@/lib/sanitize-workspace";
import {
  callSupabaseRpc,
  resolveCheckoutUrl,
  triggerBase64Download,
} from "@/lib/supabase-rpc";

export default function PengaturanPage() {
  const {
    workspace,
    analytics,
    cloudSession,
    isPro,
    updateSettings,
    addWallet,
    deleteWallet,
    pushToCloud,
    pullFromCloud,
    setCloudSession,
    replaceWorkspace,
    resetToSeed,
    showToast,
  } = useWorkspace();

  const [income, setIncome] = useState(String(workspace.settings.monthlyIncome));
  const [payday, setPayday] = useState(String(workspace.settings.paydayDay));
  const [buffer, setBuffer] = useState(String(workspace.settings.safetyBuffer));

  useEffect(() => {
    setIncome(String(workspace.settings.monthlyIncome));
    setPayday(String(workspace.settings.paydayDay));
    setBuffer(String(workspace.settings.safetyBuffer));
  }, [workspace.settings.monthlyIncome, workspace.settings.paydayDay, workspace.settings.safetyBuffer]);

  const [wName, setWName] = useState("");
  const [wType, setWType] = useState("Bank");
  const [wBalance, setWBalance] = useState("");

  const [licCode, setLicCode] = useState("");
  const [busyLic, setBusyLic] = useState(false);
  const [busyBonus, setBusyBonus] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      monthlyIncome: Math.max(100_000, Math.round(Number(income) || 8_500_000)),
      paydayDay: Math.min(28, Math.max(1, Math.round(Number(payday) || 25))),
      safetyBuffer: Math.max(0, Math.round(Number(buffer) || 0)),
    });
  };

  const handleAddWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wName.trim()) return;
    addWallet({
      name: wName.trim(),
      type: wType,
      initialBalance: Math.round(Number(wBalance) || 0),
      aliases: [wName.trim().toLowerCase().split(" ")[0]],
    });
    setWName("");
    setWBalance("");
  };

  const handleActivateLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = licCode.trim().toUpperCase();
    if (!code) return;
    if (!cloudSession?.token) {
      showToast("Masuk ke akun Cloud di halaman /masuk terlebih dahulu sebelum aktivasi lisensi.");
      return;
    }
    setBusyLic(true);
    try {
      await callSupabaseRpc("fin_activate_license", {
        p_token: cloudSession.token,
        p_license_code: code,
      });
      await pullFromCloud(true);
      setLicCode("");
      showToast("Lisensi Cloud Pro terverifikasi di server dan aktif!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Kode lisensi tidak valid.");
    } finally {
      setBusyLic(false);
    }
  };

  const handleCheckPayment = async () => {
    if (!cloudSession?.token) {
      showToast("Masuk ke akun Cloud terlebih dahulu untuk memeriksa transaksi Lynk.id.");
      return;
    }
    setBusyLic(true);
    try {
      const res = await callSupabaseRpc<{ paid?: boolean; licenseCode?: string; message?: string }>(
        "fin_check_mayar_purchase",
        { p_email: cloudSession.account.email, p_token: cloudSession.token }
      );
      if (res?.paid) {
        await pullFromCloud(true);
        showToast(`Pembayaran Lynk.id terkonfirmasi (${res.licenseCode || "PRO"})!`);
      } else {
        showToast(res?.message || "Belum ditemukan pembayaran lunas Lynk.id untuk email ini.");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal memeriksa pembayaran Lynk.id.");
    } finally {
      setBusyLic(false);
    }
  };

  const handleDownloadBonus = async () => {
    if (!cloudSession?.token || !isPro) {
      showToast("Unduh Workbook Bonus 12 Bulan tersedia khusus akun Cloud Pro (Rp 9.900/bulan).");
      return;
    }
    setBusyBonus(true);
    try {
      const res = await callSupabaseRpc<{ filename: string; mimeType: string; contentB64: string }>(
        "fin_get_deliverable",
        { p_token: cloudSession.token, p_slug: "starter-zip" }
      );
      triggerBase64Download(res.filename, res.mimeType, res.contentB64);
      showToast(`Berhasil mengunduh ${res.filename}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengunduh file bonus.");
    } finally {
      setBusyBonus(false);
    }
  };

  const handleExportJson = () => {
    if (!isPro) {
      showToast("Backup JSON tersedia khusus akun Cloud Pro (Rp 9.900/bulan).");
      return;
    }
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SakuRapi-Backup-${getLocalIsoDate()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Backup JSON diunduh.");
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 524_288) throw new Error("File terlalu besar");
      const parsed = JSON.parse(await file.text()) as unknown;
      replaceWorkspace(sanitizeImportedWorkspace(parsed, workspace.settings));
      showToast("Backup JSON berhasil dipulihkan & divalidasi.");
    } catch {
      showToast("Format atau ukuran file JSON tidak sesuai dengan SakuRapi.");
    }
    e.target.value = "";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            Pengaturan, Dompet & Akun Pro
          </h1>
          <p className="text-xs text-[var(--ink-secondary)]">
            Kelola siklus gajian, daftar rekening/e-wallet, sinkronisasi Cloud Supabase, dan backup data.
          </p>
        </div>
        <ThemeToggle />
      </div>

      {/* Payday Cycle Settings */}
      <form onSubmit={handleSaveSettings} className="prism-surface rounded-[22px] p-5 space-y-4">
        <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">Siklus Gajian & Buffer</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-[var(--ink-secondary)]">Gaji Bulanan (Rp)</span>
            <input
              type="number"
              min={100000}
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--ink-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[var(--ink-secondary)]">Tanggal Gajian (1–28)</span>
            <input
              type="number"
              min={1}
              max={28}
              value={payday}
              onChange={(e) => setPayday(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--ink-primary)]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-[var(--ink-secondary)]">Dana Cadangan Buffer (Rp)</span>
            <input
              type="number"
              min={0}
              value={buffer}
              onChange={(e) => setBuffer(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--ink-primary)]"
            />
          </label>
        </div>
        <button type="submit" className="btn-prism rounded-full px-5 py-2 text-xs font-bold cursor-pointer">
          Simpan Siklus Gajian
        </button>
      </form>

      {/* Wallets CRUD */}
      <section className="prism-surface rounded-[22px] p-5 space-y-4">
        <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
          Daftar Dompet ({workspace.wallets.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {workspace.wallets.map((w) => {
            const liveBal = analytics?.walletBalances[w.id] ?? w.initialBalance;
            return (
              <div
                key={w.id}
                className="flex items-center justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3.5"
              >
                <div>
                  <div className="text-sm font-bold text-[var(--ink-primary)]">{w.name}</div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    {w.type} · <span className="font-mono font-bold tabular-nums">{formatRp(liveBal)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteWallet(w.id)}
                  aria-label={`Hapus dompet ${w.name}`}
                  className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddWallet} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-3 border-t border-[var(--border-default)]">
          <input
            type="text"
            value={wName}
            onChange={(e) => setWName(e.target.value)}
            placeholder="Nama dompet baru (misal: Bank Jago)"
            className="sm:col-span-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)]"
          />
          <select
            value={wType}
            onChange={(e) => setWType(e.target.value)}
            aria-label="Jenis dompet"
            className="sm:col-span-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)]"
          >
            <option value="Bank">Bank</option>
            <option value="E-Wallet">E-Wallet</option>
            <option value="Tabungan">Tabungan</option>
            <option value="Tunai">Tunai</option>
          </select>
          <input
            type="number"
            value={wBalance}
            onChange={(e) => setWBalance(e.target.value)}
            placeholder="Saldo awal Rp"
            className="sm:col-span-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)]"
          />
          <button
            type="submit"
            className="sm:col-span-2 btn-prism inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah
          </button>
        </form>
      </section>

      {/* Cloud Sync & Pro Subscription */}
      <section className="prism-glass-card rounded-[22px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
              Akun Cloud Supabase & Lisensi Pro (Rp 9.900/bulan)
            </h2>
          </div>
          <span className="rounded-full bg-[var(--bg-surface)] px-3 py-1 font-mono text-[11px] font-bold text-[var(--accent-ink)]">
            {isPro ? `PRO AKTIF (${cloudSession?.account.licenseCode || "CLOUD"})` : "PREVIEW LOKAL"}
          </span>
        </div>

        {cloudSession ? (
          <div className="space-y-3">
            <p className="text-xs text-[var(--ink-secondary)]">
              Masuk sebagai <strong className="text-[var(--ink-primary)]">{cloudSession.account.fullName}</strong> ({cloudSession.account.email}).
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => pushToCloud(false)}
                className="btn-prism inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Simpan ke Cloud
              </button>
              <button
                type="button"
                onClick={() => pullFromCloud(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
              >
                Muat dari Cloud
              </button>
              <button
                type="button"
                onClick={async () => {
                  const tok = cloudSession?.token;
                  if (tok) {
                    await callSupabaseRpc("fin_logout_session", { p_token: tok }).catch(() => {});
                  }
                  setCloudSession(null);
                  showToast("Keluar dari sesi Cloud (token dicabut di server).");
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 px-4 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--ink-secondary)]">
              Belum login ke akun Cloud. Data sementara tersimpan aman di browser ini.
            </p>
            <Link href="/masuk/" className="btn-prism rounded-full px-4 py-2 text-xs font-bold">
              Masuk / Daftar / Klaim Lynk.id
            </Link>
          </div>
        )}

        {!isPro && (
          <div className="pt-3 border-t border-[var(--border-default)] space-y-3">
            <form onSubmit={handleActivateLicense} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={licCode}
                onChange={(e) => setLicCode(e.target.value)}
                placeholder="Masukkan kode lisensi unik SR-XXXX dari Lynk.id"
                className="flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs text-[var(--ink-primary)]"
              />
              <button
                type="submit"
                disabled={busyLic}
                className="btn-prism inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Aktivasi Kode
              </button>
            </form>
            <div className="flex flex-wrap gap-2 text-xs">
              <a
                href={resolveCheckoutUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[var(--accent-ink)] hover:underline"
              >
                Langganan Pro Rp 9.900/bulan via Lynk.id -&gt;
              </a>
              <span className="text-[var(--ink-muted)]">·</span>
              <button
                type="button"
                disabled={busyLic}
                onClick={handleCheckPayment}
                className="font-bold text-[var(--ink-primary)] hover:underline cursor-pointer"
              >
                Sudah bayar? Cek status Lynk.id
              </button>
            </div>
          </div>
        )}

        {/* Pro Tools Row (Server-enforced for Bonus Download, Tier-gated for Backup/Print) */}
        <div className="pt-3 border-t border-[var(--border-default)] flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busyBonus}
            onClick={handleDownloadBonus}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
          >
            {isPro ? <Download className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Lock className="h-3.5 w-3.5 text-amber-500" />}
            Unduh Bonus Workbook 12 Bln
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
          >
            {isPro ? <Download className="h-3.5 w-3.5 text-[var(--accent)]" /> : <Lock className="h-3.5 w-3.5 text-amber-500" />}
            Backup JSON
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isPro) {
                showToast("Restore JSON tersedia khusus akun Cloud Pro.");
                return;
              }
              fileRef.current?.click();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
            Restore JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          <button
            type="button"
            onClick={() => {
              if (!isPro) {
                showToast("Cetak Rapor Bulanan tersedia khusus akun Cloud Pro.");
                return;
              }
              window.print();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-[var(--accent)]" />
            Cetak Rapor
          </button>
          <button
            type="button"
            onClick={resetToSeed}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Contoh
          </button>
        </div>
      </section>

      {/* Dedicated Print-Only Executive Monthly Report Summary */}
      {analytics && (
        <section className="hidden print:block rounded-2xl border border-slate-300 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-300 pb-3">
            <div>
              <h2 className="text-lg font-extrabold">Rapor Evaluasi Bulanan SakuRapi Cloud OS</h2>
              <p className="text-xs text-slate-600">
                Siklus {analytics.cycle.startIso} s/d {analytics.cycle.endIso} · Sisa {analytics.cycle.daysRemaining} hari
              </p>
            </div>
            <span className="font-mono text-xs font-bold">Rust i64 Report</span>
          </div>
          <div className="grid grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg border border-slate-300 p-3">
              <div className="text-slate-600">Safe-to-Spend / Hari</div>
              <strong className="font-mono text-sm">{formatRp(analytics.safeDaily)}</strong>
            </div>
            <div className="rounded-lg border border-slate-300 p-3">
              <div className="text-slate-600">Saldo Likuid</div>
              <strong className="font-mono text-sm">{formatRp(analytics.totalLiquidBalance)}</strong>
            </div>
            <div className="rounded-lg border border-slate-300 p-3">
              <div className="text-slate-600">Pengeluaran Siklus</div>
              <strong className="font-mono text-sm">{formatRp(analytics.cycleExpense)}</strong>
            </div>
            <div className="rounded-lg border border-slate-300 p-3">
              <div className="text-slate-600">Rasio Utang (DSR)</div>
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
      )}
    </div>
  );
}
