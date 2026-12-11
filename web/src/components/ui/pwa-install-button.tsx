"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Download, Monitor, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export function PwaInstallButton({ compact = false, className = "" }: PwaInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    if (isStandalone) {
      setInstalled(true);
      return;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setGuideOpen(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!guideOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGuideOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [guideOpen]);

  if (installed) {
    if (compact) return null;
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 ${className}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>Aplikasi Terpasang</span>
      </span>
    );
  }

  const handleClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setInstalled(true);
        }
        setDeferredPrompt(null);
        return;
      } catch {
        // Fallback to manual install guide modal
      }
    }
    setGuideOpen(true);
  };

  const modalNode =
    guideOpen && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={() => setGuideOpen(false)}
          >
            <div
              className="prism-surface w-full max-w-md rounded-[26px] p-6 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id="pwa-install-title" className="text-base font-extrabold text-[var(--ink-primary)]">
                    Pasang SakuRapi di HP &amp; Desktop
                  </h3>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Buka seperti aplikasi langsung dari layar utama tanpa toko aplikasi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  aria-label="Tutup panduan pemasangan"
                  className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-[var(--ink-primary)]">
                    <Smartphone className="h-4 w-4 text-[var(--accent)]" />
                    <span>Android (Chrome)</span>
                  </div>
                  <p className="text-[var(--ink-secondary)] leading-relaxed">
                    Ketuk menu titik tiga (<strong>⋮</strong>) di pojok kanan atas browser, lalu pilih{" "}
                    <strong className="text-[var(--ink-primary)]">Install app</strong> atau{" "}
                    <strong className="text-[var(--ink-primary)]">Tambahkan ke layar utama</strong>.
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-[var(--ink-primary)]">
                    <Smartphone className="h-4 w-4 text-[var(--accent)]" />
                    <span>iPhone / iPad (Safari)</span>
                  </div>
                  <p className="text-[var(--ink-secondary)] leading-relaxed">
                    Ketuk tombol <strong className="text-[var(--ink-primary)]">Share</strong> di bagian bawah layar,
                    gulir ke bawah lalu pilih{" "}
                    <strong className="text-[var(--ink-primary)]">Add to Home Screen</strong>.
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-[var(--ink-primary)]">
                    <Monitor className="h-4 w-4 text-[var(--accent)]" />
                    <span>Desktop / Laptop (Chrome &amp; Edge)</span>
                  </div>
                  <p className="text-[var(--ink-secondary)] leading-relaxed">
                    Klik ikon <strong className="text-[var(--ink-primary)]">Install</strong> di ujung kanan address bar,
                    atau buka menu titik tiga → <strong className="text-[var(--ink-primary)]">Install SakuRapi</strong>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="btn-prism w-full rounded-full py-2.5 text-xs font-bold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Pasang aplikasi SakuRapi di HP atau Desktop"
        className={
          compact
            ? `inline-flex items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 text-[var(--ink-primary)] hover:border-teal-500/50 cursor-pointer transition-colors ${className}`
            : `inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] hover:border-teal-500/50 cursor-pointer transition-colors ${className}`
        }
      >
        <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
        {!compact && <span>Pasang Aplikasi</span>}
      </button>
      {modalNode}
    </>
  );
}
