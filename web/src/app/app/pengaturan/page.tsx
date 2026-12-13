"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Banknote,
  CalendarClock,
  CreditCard,
  Download,
  KeyRound,
  Landmark,
  PiggyBank,
  Plus,
  Printer,
  RotateCcw,
  Smartphone,
  Trash2,
  Upload,
  Wallet,
} from "lucide-react";
import { useWorkspace } from "@/lib/workspace-store";
import { PwaInstallButton } from "@/components/ui/pwa-install-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { formatRp } from "@/lib/format";
import { getLocalIsoDate } from "@/lib/local-date";
import { sanitizeImportedWorkspace } from "@/lib/sanitize-workspace";
import {
  callSupabaseRpc,
  resolveCheckoutUrl,
  triggerBase64Download,
} from "@/lib/supabase-rpc";
import {
  MonthlyReportPrint,
  ProMembershipCard,
} from "@/components/dashboard/pro-membership-card";

function getWalletTypeIcon(type: string) {
  const norm = type.toLowerCase();
  if (norm.includes("e-wallet") || norm.includes("ewallet") || norm.includes("qris")) return Smartphone;
  if (norm.includes("tabungan") || norm.includes("saving")) return PiggyBank;
  if (norm.includes("tunai") || norm.includes("cash")) return Banknote;
  if (norm.includes("kartu") || norm.includes("kredit")) return CreditCard;
  return Landmark;
}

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
    clearToEmpty,
    resetToSeed,
    showToast,
  } = useWorkspace();

  const formattedExpiry = (() => {
    const raw = cloudSession?.account.proExpiresAt;
    if (!raw) return null;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return null;
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);
  })();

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
  const [busyLogout, setBusyLogout] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      monthlyIncome: Math.max(0, Math.round(Number(income) || 0)),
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
      showToast("Masuk ke akun terlebih dahulu sebelum aktivasi kode lisensi.");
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
      <div className="no-print space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
              Pengaturan &amp; Akun
            </h1>
            <p className="text-xs text-[var(--ink-secondary)]">
              Kelola keanggotaan Pro, siklus gajian, daftar dompet, dan cadangan data.
            </p>
          </div>
          <ThemeToggle />
        </div>

        {/* Focal Obsidian-Emerald Pro Membership Card */}
        <ProMembershipCard
          cloudSession={cloudSession}
          formattedExpiry={formattedExpiry}
          busyLic={busyLic}
          busyLogout={busyLogout}
          setBusyLogout={setBusyLogout}
          onPush={() => pushToCloud(false)}
          onPull={() => pullFromCloud(false)}
          onCheckPayment={handleCheckPayment}
          onClearSession={() => setCloudSession(null)}
          onToast={showToast}
        />

        {/* Payday Cycle Settings */}
        <form onSubmit={handleSaveSettings} className="app-card rounded-[22px] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
              <CalendarClock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">Siklus Gajian &amp; Dana Cadangan</h2>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Dipakai sebagai acuan perhitungan batas aman harian dan porsi amplop 50/30/20.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--ink-secondary)]">Gaji Bulanan (Rp)</span>
              <input
                type="number"
                min={0}
                value={income}
                onChange={(e) => setIncome(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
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
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--ink-secondary)]">Dana Cadangan Buffer (Rp)</span>
              <input
                type="number"
                min={0}
                value={buffer}
                onChange={(e) => setBuffer(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
              />
            </label>
          </div>
          <button type="submit" className="btn-prism rounded-full px-5 py-2 text-xs font-bold cursor-pointer">
            Simpan Siklus Gajian
          </button>
        </form>

        {/* Wallets CRUD */}
        <section id="dompet" className="app-card app-region-contain rounded-[22px] p-5 space-y-4 scroll-mt-20">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
              <Wallet className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
                Daftar Dompet ({workspace.wallets.length})
              </h2>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                Rekening bank, e-wallet, tabungan, dan uang tunai yang aktif di ruang kerjamu.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {workspace.wallets.map((w) => {
              const liveBal = analytics?.walletBalances[w.id] ?? w.initialBalance;
              const WIcon = getWalletTypeIcon(w.type);
              return (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/75 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                      <WIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[var(--ink-primary)]">{w.name}</div>
                      <div className="truncate text-[11px] text-[var(--ink-secondary)]">
                        {w.type} · <span className="font-mono font-bold tabular-nums text-[var(--ink-primary)]">{formatRp(liveBal)}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteWallet(w.id)}
                    aria-label={`Hapus dompet ${w.name}`}
                    className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer transition-colors"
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
              maxLength={64}
              value={wName}
              onChange={(e) => setWName(e.target.value)}
              placeholder="Nama dompet baru (misal: Bank Jago)"
              className="sm:col-span-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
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
              className="sm:col-span-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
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

        {/* License Renewal & Data Tools */}
        <section className="app-card rounded-[22px] p-5 space-y-4">
          <div className="space-y-2.5">
            <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
              Perpanjang Lisensi &amp; Kelola Data
            </h2>
            <form onSubmit={handleActivateLicense} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                maxLength={32}
                value={licCode}
                onChange={(e) => setLicCode(e.target.value)}
                placeholder="Perpanjang / masukkan kode lisensi baru SR-XXXX dari Lynk.id"
                className="flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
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
            <a
              href={resolveCheckoutUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-xs font-bold text-[var(--accent-ink)] hover:underline"
            >
              Perpanjang langganan Rp 9.900/bulan via Lynk.id →
            </a>
          </div>

          {/* Pro Tools Row */}
          <div className="pt-3 border-t border-[var(--border-default)] flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyBonus}
              onClick={handleDownloadBonus}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer hover:border-emerald-500/45 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
              Unduh Bonus Workbook 12 Bln
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer hover:border-emerald-500/45 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer hover:border-emerald-500/45 transition-colors"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
              Restore JSON
            </button>
            <input ref={fileRef} type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer hover:border-emerald-500/45 transition-colors"
            >
              <Printer className="h-3.5 w-3.5 text-[var(--accent)]" />
              Cetak Rapor
            </button>
            <PwaInstallButton />
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Kosongkan seluruh dompet, transaksi, tagihan, dan target ke Rp 0? Perubahan akan ikut tersinkron ke Cloud.")) {
                  clearToEmpty();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 px-3.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Kosongkan Data
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Ganti seluruh data saat ini dengan data contoh bulanan?")) {
                  resetToSeed();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-bold text-[var(--ink-secondary)] cursor-pointer hover:text-[var(--ink-primary)] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Muat Data Contoh
            </button>
          </div>
        </section>
      </div>

      {/* Dedicated Print-Only Executive Monthly Report Summary */}
      {analytics && <MonthlyReportPrint analytics={analytics} />}
    </div>
  );
}
