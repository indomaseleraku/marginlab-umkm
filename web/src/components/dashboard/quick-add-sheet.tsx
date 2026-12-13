"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Sparkles, X } from "lucide-react";
import { CategoryBadge } from "./category-badge";
import { useWorkspace } from "@/lib/workspace-store";
import { getLocalIsoDate } from "@/lib/local-date";
import { formatRp } from "@/lib/format";

const QUICK_CHIPS = [
  "kopi kenangan 28rb qris",
  "bensin pertamax 55k",
  "makan siang 35rb gopay",
  "+freelance cair 750rb bca",
] as const;

interface QuickAddSheetProps {
  open: boolean;
  onClose: () => void;
}

export function QuickAddSheet({ open, onClose }: QuickAddSheetProps) {
  const { engine, workspace, addTransaction, showToast } = useWorkspace();
  const [text, setText] = useState("");

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const parsed = useMemo(() => {
    if (!engine || !text.trim()) return null;
    return engine.parseQuickInput(text, workspace.wallets);
  }, [engine, text, workspace.wallets]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed) {
      showToast("Tulis nominal transaksi terlebih dahulu, misal: bakso 25rb qris.");
      return;
    }
    addTransaction({
      date: getLocalIsoDate(),
      type: parsed.type,
      title: parsed.title,
      categoryId: parsed.categoryId,
      walletId: parsed.walletId,
      amount: parsed.amount,
    });
    showToast(`Tercatat: ${parsed.title} (${formatRp(parsed.amount)})`);
    setText("");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Catat transaksi cepat"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-[26px] sm:rounded-[24px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 pb-safe shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-default)]">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">
                    Catat Cepat
                  </h2>
                  <p className="text-[11px] text-[var(--ink-secondary)]">
                    Ketik bebas seperti chat, nominal & dompet otomatis dikenali.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup catat cepat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--ink-secondary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <input
                type="text"
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Contoh: kopi kenangan 28rb qris"
                className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
              />

              <div className="flex flex-wrap gap-1.5">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setText(chip)}
                    className="rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-teal-500/45 hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3 text-xs">
                {parsed ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CategoryBadge categoryId={parsed.categoryId} size="sm" />
                      <div className="min-w-0">
                        <span className="block truncate font-bold text-[var(--ink-primary)]">
                          {parsed.title}
                        </span>
                        <div className="truncate text-[11px] text-[var(--ink-secondary)]">
                          {parsed.categoryName} · {parsed.walletName}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        parsed.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {parsed.type === "income" ? "+" : "-"}
                      {formatRp(parsed.amount)}
                    </span>
                  </div>
                ) : (
                  <span className="text-[var(--ink-muted)]">
                    {engine
                      ? "Hasil deteksi otomatis akan muncul di sini saat kamu mengetik nominal."
                      : "Menyiapkan..."}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={!parsed}
                className="btn-prism flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold disabled:opacity-45 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Simpan Transaksi</span>
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
