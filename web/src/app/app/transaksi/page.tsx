"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { useWorkspace } from "@/lib/workspace-store";
import { CATEGORIES, formatRp, getCategoryMeta } from "@/lib/format";
import { formatIsoShortId, getLocalIsoDate } from "@/lib/local-date";

const SAMPLE_CHIPS = [
  "kopi kenangan 28rb qris",
  "bensin pertamax 55k",
  "belanja shopee 189rb bca",
  "+bonus freelance 750rb bca",
] as const;

export default function TransaksiPage() {
  const { engine, workspace, addTransaction, deleteTransaction, showToast } = useWorkspace();

  const [quickText, setQuickText] = useState("");
  const [search, setSearch] = useState("");
  const [walletFilter, setWalletFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");

  // Manual form state
  const [manualOpen, setManualOpen] = useState(false);
  const [mType, setMType] = useState<"expense" | "income" | "transfer">("expense");
  const [mTitle, setMTitle] = useState("");
  const [mAmount, setMAmount] = useState("");
  const [mDate, setMDate] = useState(() => getLocalIsoDate());
  const [mCat, setMCat] = useState("makan");
  const [mWallet, setMWallet] = useState(() => workspace.wallets[0]?.id || "w-bca");
  const [mToWallet, setMToWallet] = useState(() => workspace.wallets[2]?.id || workspace.wallets[0]?.id || "w-save");

  useEffect(() => {
    if (workspace.wallets.length === 0) return;
    if (!workspace.wallets.some((w) => w.id === mWallet)) {
      setMWallet(workspace.wallets[0].id);
    }
    if (!workspace.wallets.some((w) => w.id === mToWallet)) {
      setMToWallet(workspace.wallets[1]?.id || workspace.wallets[0].id);
    }
  }, [workspace.wallets, mWallet, mToWallet]);

  const quickParsed = useMemo(() => {
    if (!engine || !quickText.trim()) return null;
    return engine.parseQuickInput(quickText, workspace.wallets);
  }, [engine, quickText, workspace.wallets]);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...workspace.transactions]
      .filter((tx) => {
        if (walletFilter !== "all" && tx.walletId !== walletFilter && tx.toWalletId !== walletFilter) {
          return false;
        }
        if (catFilter !== "all" && tx.categoryId !== catFilter) return false;
        if (q && !tx.title.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [workspace.transactions, walletFilter, catFilter, search]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickParsed) return;
    addTransaction({
      date: getLocalIsoDate(),
      type: quickParsed.type,
      title: quickParsed.title,
      categoryId: quickParsed.categoryId,
      walletId: quickParsed.walletId,
      amount: quickParsed.amount,
    });
    showToast(`Tercatat: ${quickParsed.title} (${formatRp(quickParsed.amount)})`);
    setQuickText("");
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(mAmount.replace(/[^\d]/g, "")));
    if (!amt || amt <= 0) {
      showToast("Masukkan nominal Rupiah yang valid (> 0).");
      return;
    }
    const title = mTitle.trim() || getCategoryMeta(mCat).name;
    addTransaction({
      date: mDate || getLocalIsoDate(),
      type: mType,
      title,
      categoryId: mType === "income" ? "gaji" : mType === "transfer" ? "tabungan" : mCat,
      walletId: mWallet || workspace.wallets[0]?.id || "w-bca",
      toWalletId: mType === "transfer" ? mToWallet : null,
      amount: amt,
    });
    showToast(`Transaksi "${title}" disimpan.`);
    setMTitle("");
    setMAmount("");
    setManualOpen(false);
  };

  const exportCsv = () => {
    const csvCell = (val: string) => {
      const raw = String(val ?? "");
      const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = "Tanggal,Tipe,Judul,Kategori,Dompet,Nominal\n";
    const rows = filteredTx
      .map((tx) => {
        const cat = getCategoryMeta(tx.categoryId).name;
        const wal = workspace.wallets.find((w) => w.id === tx.walletId)?.name || tx.walletId;
        return `${csvCell(tx.date)},${csvCell(tx.type)},${csvCell(tx.title)},${csvCell(cat)},${csvCell(wal)},${Math.round(Number(tx.amount) || 0)}`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SakuRapi-Mutasi-${getLocalIsoDate()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Mutasi berhasil diekspor ke CSV.");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            Transaksi & Quick-Parse
          </h1>
          <p className="text-xs text-[var(--ink-secondary)]">
            Ketik transaksi satu baris (diproses Rust WASM) atau pakai form manual masuk/keluar/transfer.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer hover:border-teal-500/50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setManualOpen((v) => !v)}
            className="btn-prism inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{manualOpen ? "Tutup Form" : "Input Manual"}</span>
          </button>
        </div>
      </div>

      {/* Rust WASM Quick-Input Card */}
      <form onSubmit={handleQuickSubmit} className="prism-glass-card rounded-[22px] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[var(--accent-ink)]">
            <Sparkles className="h-3.5 w-3.5" />
            Input Cepat Rust WASM
          </span>
          <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
            {engine ? `v${engine.meta.version} siap` : "memuat..."}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="tx-quick-input"
            name="txQuickInput"
            type="text"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Contoh: nasi padang 24.5rb qris atau +gaji 8.5jt bca"
            className="min-w-0 flex-1 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!quickParsed}
            className="btn-prism inline-flex items-center justify-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-bold disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Catat</span>
          </button>
        </div>

        {quickParsed && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)]/85 px-3.5 py-2 text-xs border border-teal-500/25">
            <span>
              <strong>{quickParsed.title}</strong> · {quickParsed.categoryName} · {quickParsed.walletName}
            </span>
            <span className="font-mono font-bold tabular-nums text-[var(--accent-ink)]">
              {quickParsed.type === "income" ? "+" : "-"}
              {formatRp(quickParsed.amount)}
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_CHIPS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setQuickText(s)}
              className="rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/85 px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-teal-500/45 hover:text-[var(--ink-primary)] cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>
      </form>

      {/* Collapsible Manual Form */}
      <AnimatePresence>
        {manualOpen && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleManualSubmit}
            className="prism-surface rounded-[22px] p-5 space-y-4"
          >
            <div className="flex gap-2">
              {(["expense", "income", "transfer"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setMType(t)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer border ${
                    mType === t
                      ? "border-teal-500 bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                      : "border-[var(--border-default)] text-[var(--ink-secondary)]"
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
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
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
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--ink-primary)]"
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
                  className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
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
                  {workspace.wallets.map((w) => (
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
                    {workspace.wallets.map((w) => (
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
        )}
      </AnimatePresence>

      {/* Filter & Search Bar */}
      <div className="prism-surface rounded-[20px] p-4 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
          <input
            id="tx-search"
            name="txSearch"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul mutasi..."
            className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--ink-primary)] focus:border-teal-500 focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter dompet"
          value={walletFilter}
          onChange={(e) => setWalletFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)]"
        >
          <option value="all">Semua Dompet</option>
          {workspace.wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter kategori"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)]"
        >
          <option value="all">Semua Kategori</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.shortName}
            </option>
          ))}
        </select>
      </div>

      {/* Animated Ledger List */}
      <div className="prism-surface rounded-[22px] p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3 text-xs">
          <strong className="text-[var(--ink-primary)]">
            Riwayat Mutasi ({filteredTx.length})
          </strong>
        </div>

        {filteredTx.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--ink-muted)]">
            Belum ada transaksi yang cocok dengan filter ini.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-default)]">
            <AnimatePresence initial={false}>
              {filteredTx.map((tx) => {
                const cat = getCategoryMeta(tx.categoryId);
                const wal = workspace.wallets.find((w) => w.id === tx.walletId)?.name || "Dompet";
                return (
                  <motion.div
                    key={tx.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[var(--ink-primary)]">
                        {tx.title}
                      </div>
                      <div className="truncate text-[11px] text-[var(--ink-secondary)]">
                        {cat.name} · {wal} · {formatIsoShortId(tx.date)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono text-xs sm:text-sm font-bold tabular-nums ${
                          tx.type === "income"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : tx.type === "transfer"
                              ? "text-sky-600 dark:text-sky-400"
                              : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {tx.type === "income" ? "+" : tx.type === "transfer" ? "" : "-"}
                        {formatRp(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        aria-label={`Hapus transaksi ${tx.title}`}
                        className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
