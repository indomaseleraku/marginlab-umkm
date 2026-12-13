"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { CATEGORIES, getCategoryMeta } from "@/lib/format";
import { getLocalIsoDate } from "@/lib/local-date";
import type { Wallet, Transaction } from "@/lib/rust-engine";

interface ManualTxFormProps {
  wallets: Wallet[];
  onSubmit: (tx: Omit<Transaction, "id">) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function ManualTxForm({ wallets, onSubmit, onNotify, onClose }: ManualTxFormProps) {
  const [mType, setMType] = useState<"expense" | "income" | "transfer">("expense");
  const [mTitle, setMTitle] = useState("");
  const [mAmount, setMAmount] = useState("");
  const [mDate, setMDate] = useState(() => getLocalIsoDate());
  const [mCat, setMCat] = useState("makan");
  const [mWallet, setMWallet] = useState(() => wallets[0]?.id || "w-bca");
  const [mToWallet, setMToWallet] = useState(() => wallets[2]?.id || wallets[0]?.id || "w-save");

  useEffect(() => {
    if (wallets.length === 0) return;
    if (!wallets.some((w) => w.id === mWallet)) {
      setMWallet(wallets[0].id);
    }
    if (!wallets.some((w) => w.id === mToWallet)) {
      setMToWallet(wallets[1]?.id || wallets[0].id);
    }
  }, [wallets, mWallet, mToWallet]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(mAmount.replace(/[^\d]/g, "")));
    if (!amt || amt <= 0) {
      onNotify("Masukkan nominal Rupiah yang valid (> 0).");
      return;
    }
    const resolvedCat = mType === "income" ? "gaji" : mType === "transfer" ? "tabungan" : mCat;
    const title = mTitle.trim() || getCategoryMeta(resolvedCat).name;
    onSubmit({
      date: mDate || getLocalIsoDate(),
      type: mType,
      title,
      categoryId: resolvedCat,
      walletId: mWallet || wallets[0]?.id || "w-bca",
      toWalletId: mType === "transfer" ? mToWallet : null,
      amount: amt,
    });
    onNotify(`Transaksi "${title}" disimpan.`);
    setMTitle("");
    setMAmount("");
    onClose();
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      onSubmit={handleManualSubmit}
      className="app-card rounded-[22px] p-5 space-y-4"
    >
      <div className="flex gap-2">
        {(["expense", "income", "transfer"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setMType(t)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer border transition-colors ${
              mType === t
                ? "border-emerald-500 bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                : "border-[var(--border-default)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            {t === "expense" ? "Pengeluaran" : t === "income" ? "Pemasukan" : "Transfer"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        <label className="space-y-1">
          <span className="font-semibold text-[var(--ink-secondary)]">Keterangan</span>
          <input
            id="m-title"
            name="mTitle"
            value={mTitle}
            onChange={(e) => setMTitle(e.target.value)}
            placeholder="Misal: Belanja Bulanan"
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-[var(--ink-secondary)]">Nominal (Rp)</span>
          <input
            id="m-amount"
            name="mAmount"
            type="number"
            min={1}
            required
            value={mAmount}
            onChange={(e) => setMAmount(e.target.value)}
            placeholder="50000"
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-[var(--ink-secondary)]">Tanggal</span>
          <input
            id="m-date"
            name="mDate"
            type="date"
            value={mDate}
            onChange={(e) => setMDate(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
          />
        </label>

        {mType === "expense" && (
          <label className="space-y-1">
            <span className="font-semibold text-[var(--ink-secondary)]">Kategori</span>
            <select
              id="m-cat"
              name="mCat"
              value={mCat}
              onChange={(e) => setMCat(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {CATEGORIES.filter((c) => c.group !== "income").map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="space-y-1">
          <span className="font-semibold text-[var(--ink-secondary)]">
            {mType === "transfer" ? "Dari Dompet" : "Dompet"}
          </span>
          <select
            id="m-wallet"
            name="mWallet"
            value={mWallet}
            onChange={(e) => setMWallet(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>

        {mType === "transfer" && (
          <label className="space-y-1">
            <span className="font-semibold text-[var(--ink-secondary)]">Ke Dompet</span>
            <select
              id="m-to-wallet"
              name="mToWallet"
              value={mToWallet}
              onChange={(e) => setMToWallet(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <button
        type="submit"
        className="btn-prism rounded-full px-5 py-2.5 text-xs font-bold cursor-pointer"
      >
        Simpan Transaksi Manual
      </button>
    </motion.form>
  );
}
