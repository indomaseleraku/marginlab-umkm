"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Cpu,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { BrandMark } from "@/components/ui/brand-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useWorkspace } from "@/lib/workspace-store";
import {
  callSupabaseRpc,
  requestEmailOtp,
  resolveCheckoutUrl,
  SupabaseRpcError,
  triggerBase64Download,
  type CloudAccount,
} from "@/lib/supabase-rpc";
import type { WorkspaceData } from "@/lib/rust-engine";

type AuthTab = "masuk" | "daftar" | "klaim";

function MasukSplitInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    workspace,
    cloudSession,
    isPro,
    setCloudSession,
    replaceWorkspace,
    pullFromCloud,
    showToast,
  } = useWorkspace();

  const [tab, setTab] = useState<AuthTab>("masuk");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [fullName, setFullName] = useState("");
  const [licenseCode, setLicenseCode] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpBusy, setOtpBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setInterval(() => setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1)), 1000);
    return () => clearInterval(t);
  }, [otpCooldown]);

  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setStatusMsg("Masukkan alamat email yang valid sebelum meminta kode OTP.");
      return;
    }
    setOtpBusy(true);
    setStatusMsg("Mengirim kode OTP 6 digit ke email Anda...");
    try {
      const res = await requestEmailOtp(cleanEmail, tab === "klaim" ? "claim" : "register");
      setStatusMsg(res.message);
      setOtpCooldown(45);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Gagal mengirim kode OTP.");
      if (err instanceof SupabaseRpcError && err.retryAfterSec) {
        setOtpCooldown(err.retryAfterSec);
      }
    } finally {
      setOtpBusy(false);
    }
  };

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "klaim" || t === "daftar" || t === "masuk") setTab(t);
    const em = searchParams.get("email") || searchParams.get("customerEmail");
    if (em) setEmail(em.trim());
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setStatusMsg("Masukkan alamat email yang valid.");
      return;
    }
    if (password.length < 6) {
      setStatusMsg("Kata sandi minimal 6 karakter.");
      return;
    }

    setBusy(true);
    setStatusMsg("Menghubungkan ke Supabase Cloud...");
    try {
      if (tab === "masuk") {
        const res = await callSupabaseRpc<{
          token: string;
          account: CloudAccount;
          workspace?: Partial<WorkspaceData>;
        }>("fin_login_account", { p_email: cleanEmail, p_password: password });

        setCloudSession({ token: res.token, account: res.account });
        if (res.workspace && Array.isArray(res.workspace.wallets) && res.workspace.wallets.length > 0) {
          replaceWorkspace(
            {
              settings: res.workspace.settings?.monthlyIncome ? res.workspace.settings : workspace.settings,
              wallets: res.workspace.wallets,
              budgets: res.workspace.budgets || [],
              transactions: res.workspace.transactions || [],
              bills: res.workspace.bills || [],
              goals: res.workspace.goals || [],
            },
            true
          );
        }
        showToast(`Selamat datang kembali, ${res.account.fullName}!`);
        router.push("/app/");
      } else if (tab === "daftar") {
        const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);
        if (cleanOtp.length !== 6) {
          setStatusMsg("Masukkan kode OTP 6 digit dari email Anda. Klik Kirim Kode OTP terlebih dahulu.");
          return;
        }
        const res = await callSupabaseRpc<{
          token: string;
          account: CloudAccount;
          autoUnlockedByMayar?: boolean;
        }>("fin_register_account", {
          p_email: cleanEmail,
          p_password: password,
          p_full_name: fullName.trim() || cleanEmail.split("@")[0],
          p_license_code: licenseCode.trim().toUpperCase() || null,
          p_initial_workspace: workspace,
          p_otp_code: cleanOtp,
        });

        setCloudSession({ token: res.token, account: res.account });
        showToast(
          res.autoUnlockedByMayar
            ? `Pembayaran terdeteksi otomatis! Akun Pro (${res.account.licenseCode}) aktif.`
            : `Akun ${res.account.email} berhasil dibuat.`
        );
        router.push("/app/");
      } else {
        const cleanOtp = otpCode.replace(/\D/g, "").slice(0, 6);
        if (cleanOtp && cleanOtp.length !== 6) {
          setStatusMsg("Kode OTP harus 6 digit angka (atau kosongkan jika akun sudah terdaftar sebelumnya).");
          return;
        }
        const res = await callSupabaseRpc<{
          ok: boolean;
          token: string;
          account: CloudAccount;
        }>("fin_claim_mayar_access", {
          p_email: cleanEmail,
          p_password: password,
          p_full_name: fullName.trim() || null,
          p_otp_code: cleanOtp || null,
        });

        if (res?.ok && res.token && res.account?.planTier === "pro") {
          setCloudSession({ token: res.token, account: res.account });
          await pullFromCloud(true);
          setStatusMsg(`Akses Cloud Pro terverifikasi (${res.account.licenseCode || "AKTIF"}).`);
          showToast("Pembayaran Lynk.id terkonfirmasi! Akun Cloud Pro aktif.");
        } else {
          setStatusMsg("Belum ditemukan pembayaran lunas Lynk.id untuk email ini.");
        }
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Gagal menghubungkan server.");
      if (err instanceof SupabaseRpcError && err.requireOtp) {
        document.getElementById("auth-otp")?.focus();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadBonus = async () => {
    if (!cloudSession?.token || !isPro) return;
    setBusy(true);
    setStatusMsg("Mengambil file Workbook Bonus terenkripsi dari server...");
    try {
      const res = await callSupabaseRpc<{ filename: string; mimeType: string; contentB64: string }>(
        "fin_get_deliverable",
        { p_token: cloudSession.token, p_slug: "starter-zip" }
      );
      triggerBase64Download(res.filename, res.mimeType, res.contentB64);
      setStatusMsg(`Berhasil mengunduh ${res.filename}.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Gagal mengunduh bonus.");
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: AuthTab; label: string }> = [
    { id: "masuk", label: "Masuk Akun" },
    { id: "daftar", label: "Daftar Baru" },
    { id: "klaim", label: "Klaim Lynk.id" },
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Left Atmospheric Emerald-Obsidian Brand & Security Panel (Distinct from Beranda) */}
      <aside className="relative lg:col-span-5 flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#042F2E] via-[#064E3B] to-[#0F172A] p-7 sm:p-10 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-10 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md hover:bg-white/15 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Beranda</span>
          </Link>
          <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-200 border border-emerald-300/30">
            ZERO-TRUST PORTAL
          </span>
        </div>

        <div className="relative z-10 my-10 space-y-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-teal-300">
              SakuRapi Cloud OS v5.0
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight">
              Satu akun aman untuk HP, laptop, dan klaim Pro Lynk.id.
            </h1>
            <p className="text-sm leading-relaxed text-emerald-100/80">
              Kelola mutasi bulanan lintas perangkat dengan isolasi Row Level Security Supabase dan
              mesin hitung Rust WebAssembly lokal.
            </p>
          </div>

          {/* 3-Step Transparent Auth/Claim Journey */}
          <div className="space-y-3 rounded-3xl border border-white/15 bg-white/8 p-5 backdrop-blur-md">
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-200">
              Alur Klaim Pembeli Lynk.id (Rp 9.900/bulan)
            </div>
            {[
              { n: "1", t: "Bayar di Lynk.id", d: "Gunakan email aktif kamu saat checkout QRIS / VA." },
              { n: "2", t: "Webhook Mint Lisensi Unik", d: "Server otomatis membuat kode SR-XXXX untuk emailmu." },
              { n: "3", t: "Klaim + OTP Email 6 Digit", d: "Verifikasi OTP email & buat sandi -> Cloud Pro + Bonus 12 Bulan langsung aktif." },
            ].map((s) => (
              <div key={s.n} className="flex items-start gap-3 text-xs">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-400/25 font-mono text-[11px] font-bold text-teal-200">
                  {s.n}
                </span>
                <div>
                  <strong className="block text-white">{s.t}</strong>
                  <span className="text-emerald-100/75">{s.d}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap gap-3 text-[11px] text-emerald-100/80">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-teal-300" />
            Supabase RLS Aktif
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-teal-300" />
            Rust WASM i64
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Cloud className="h-3.5 w-3.5 text-teal-300" />
            Sinkron Real-Time
          </span>
        </div>
      </aside>

      {/* Right Clean Focused Auth Workspace */}
      <main className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link href="/">
            <BrandMark compact showBadge />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/app/"
              className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] hover:border-teal-500/50"
            >
              Pratinjau /app
            </Link>
          </div>
        </div>

        <div className="mx-auto my-8 w-full max-w-md space-y-5">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
              {tab === "masuk"
                ? "Masuk ke Akun Cloud"
                : tab === "daftar"
                  ? "Buat Akun Cloud Baru"
                  : "Klaim Akses Pembayaran Lynk.id"}
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {tab === "masuk"
                ? "Muat ulang seluruh dompet, mutasi, dan amplop 50/30/20 dari Cloud."
                : tab === "daftar"
                  ? "Verifikasi OTP email 6 digit untuk membuat akun baru atau menautkan lisensi Lynk.id."
                  : "Verifikasi otomatis transaksi lunas Rp 9.900/bulan + OTP email dan buka Workbook Bonus."}
            </p>
          </div>

          {cloudSession && isPro && (
            <div className="prism-glass-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold">
                <CheckCircle2 className="h-4 w-4" />
                <span>Akun Pro Aktif ({cloudSession.account.licenseCode || "PRO"})</span>
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">
                Masuk sebagai <strong>{cloudSession.account.fullName}</strong> ({cloudSession.account.email}).
              </p>
              <div className="flex flex-wrap gap-2">
                <Link href="/app/" className="btn-prism inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold">
                  <span>Buka Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDownloadBonus}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Unduh Workbook 12 Bln</span>
                </button>
              </div>
            </div>
          )}

          <div className="prism-surface rounded-[24px] p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-3 gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] p-1">
              {tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setStatusMsg("");
                  }}
                  className={`relative rounded-full py-2 text-xs font-bold cursor-pointer transition-colors ${
                    tab === item.id ? "text-[var(--ink-primary)]" : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {tab === item.id && (
                    <motion.span
                      layoutId="split-auth-tab"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[var(--bg-surface)] shadow-sm border border-[var(--border-default)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              {tab === "klaim" && (
                <div className="rounded-2xl border border-teal-500/30 bg-[var(--accent-soft)]/50 p-3 text-[11px] text-[var(--ink-primary)] flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-ink)] mt-0.5" />
                  <span>
                    Gunakan email yang sama dengan checkout Lynk.id, minta OTP 6 digit untuk klaim
                    pertama kali, lalu buka lisensi Pro unik &amp; Workbook 12 Bulan.
                  </span>
                </div>
              )}

              <label className="block space-y-1">
                <span className="font-bold text-[var(--ink-secondary)]">Email</span>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
                />
              </label>

              {(tab === "daftar" || tab === "klaim") && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="auth-otp" className="font-bold text-[var(--ink-secondary)]">
                      Kode OTP Email (6 Digit{tab === "klaim" ? " — wajib klaim baru" : ""})
                    </label>
                    <button
                      type="button"
                      disabled={otpBusy || otpCooldown > 0}
                      onClick={handleSendOtp}
                      className="rounded-full border border-teal-500/40 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-ink)] cursor-pointer disabled:opacity-50"
                    >
                      {otpBusy ? "Mengirim..." : otpCooldown > 0 ? `Ulang (${otpCooldown}d)` : "Kirim Kode OTP"}
                    </button>
                  </div>
                  <input
                    id="auth-otp"
                    name="otpCode"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required={tab === "daftar"}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder={tab === "klaim" ? "Kosongkan jika akun sudah ada" : "6 digit dari email"}
                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-sm tracking-widest text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
                  />
                </div>
              )}

              {(tab === "daftar" || tab === "klaim") && (
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--ink-secondary)]">Nama Lengkap (opsional)</span>
                  <input
                    id="auth-name"
                    name="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama panggilan atau lengkap"
                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <span className="font-bold text-[var(--ink-secondary)]">Kata Sandi (min. 6 karakter)</span>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPass ? "text" : "password"}
                    minLength={6}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 pr-10 text-sm text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? "Sembunyikan sandi" : "Tampilkan sandi"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {tab === "daftar" && (
                <label className="block space-y-1">
                  <span className="font-bold text-[var(--ink-secondary)]">Kode Lisensi Pro (opsional)</span>
                  <input
                    id="auth-license"
                    name="licenseCode"
                    type="text"
                    value={licenseCode}
                    onChange={(e) => setLicenseCode(e.target.value)}
                    placeholder="SR-XXXX (kode lisensi dari Lynk.id)"
                    className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-sm text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
                  />
                </label>
              )}

              {statusMsg && (
                <p role="status" className="rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink-primary)]">
                  {statusMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="btn-prism flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                <KeyRound className="h-4 w-4" />
                <span>
                  {busy
                    ? "Memproses..."
                    : tab === "masuk"
                      ? "Masuk & Muat Data Cloud"
                      : tab === "daftar"
                        ? "Buat Akun Cloud"
                        : "Verifikasi Pembayaran Lynk.id"}
                </span>
              </button>
            </form>

            <div className="pt-3 border-t border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <a
                href={resolveCheckoutUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[var(--accent-ink)] hover:underline"
              >
                Bayar Pro Rp 9.900/bln via Lynk.id -&gt;
              </a>
              <Link href="/harga/" className="font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                Lihat Rincian Harga
              </Link>
            </div>
          </div>
        </div>

        <footer className="text-center text-[11px] text-[var(--ink-muted)]">
          SakuRapi Cloud OS · Autentikasi terenkripsi Supabase Cloud · Tanpa panel admin pengintip
        </footer>
      </main>
    </div>
  );
}

export default function MasukStandalonePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <MasukSplitInner />
    </Suspense>
  );
}
