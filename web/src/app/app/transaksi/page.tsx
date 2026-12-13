"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Plus,
  ReceiptText,
  Scale,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useWorkspace } from "@/lib/workspace-store";
import { CATEGORIES, formatRp, getCategoryMeta } from "@/lib/format";
import { formatIsoShortId, getLocalIsoDate } from "@/lib/local-date";
import { CategoryBadge } from "@/components/dashboard/category-badge";
import { ManualTxForm } from "@/components/dashboard/manual-tx-form";

const SAMPLE_CHIPS = [
  "kopi kenangan 28rb qris",
  "bensin pertamax 55k",
  "belanja shopee 189rb bca",
  "+bonus freelance 750rb bca",
] as const;

function getRelativeDateLabel(isoDate: string): string {
  const today = getLocalIsoDate();
  if (isoDate === today) return "Hari Ini";
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  if (isoDate === `${y}-${m}-${day}`) return "Kemarin";
  return formatIsoShortId(isoDate);
}

export default function TransaksiPage() {
  const { engine, workspace, addTransaction, deleteTransaction, showToast } = useWorkspace();

  const [quickText, setQuickText] = useState("");
  const [search, setSearch] = useState("");
  const [walletFilter, setWalletFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [manualOpen, setManualOpen] = useState(false);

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

  const filteredSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTx) {
      if (tx.type === "income") income += tx.amount;
      else if (tx.type === "expense") expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [filteredTx]);

  const groupedTx = useMemo(() => {
    const groups: { date: string; label: string; items: typeof filteredTx }[] = [];
    for (const tx of filteredTx) {
      const last = groups[groups.length - 1];
      if (last && last.date === tx.date) {
        last.items.push(tx);
      } else {
        groups.push({
          date: tx.date,
          label: getRelativeDateLabel(tx.date),
          items: [tx],
        });
      }
    }
    return groups;
  }, [filteredTx]);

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

  const exportCsv = () => {
    const csvCell = (val: string) => {
      const flat = String(val ?? "")
        .replace(/[\r\n]+/g, " ")
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
      const safe = /^\s*[=+\-@]|\t/.test(flat) ? `'${flat}` : flat;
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
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            Transaksi &amp; Mutasi
          </h1>
          <p className="text-xs text-[var(--ink-secondary)]">
            Catat cepat dalam satu baris atau gunakan form lengkap untuk pemasukan, pengeluaran, dan transfer.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--ink-primary)] cursor-pointer hover:border-emerald-500/50 transition-colors"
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

      {/* Filtered Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <div className="app-card rounded-[18px] p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">Pemasukan</span>
          </div>
          <div className="mt-2 font-mono text-sm sm:text-base font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 truncate">
            +{formatRp(filteredSummary.income)}
          </div>
        </div>

        <div className="app-card rounded-[18px] p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500/12 text-rose-600 dark:text-rose-400">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">Pengeluaran</span>
          </div>
          <div className="mt-2 font-mono text-sm sm:text-base font-extrabold tabular-nums text-rose-600 dark:text-rose-400 truncate">
            -{formatRp(filteredSummary.expense)}
          </div>
        </div>

        <div className="app-card rounded-[18px] p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400">
              <Scale className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">Selisih Bersih</span>
          </div>
          <div
            className={`mt-2 font-mono text-sm sm:text-base font-extrabold tabular-nums truncate ${
              filteredSummary.net >= 0
                ? "text-[var(--ink-primary)]"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {filteredSummary.net >= 0 ? "+" : "-"}
            {formatRp(Math.abs(filteredSummary.net))}
          </div>
        </div>
      </div>

      {/* Quick-Input Card */}
      <form onSubmit={handleQuickSubmit} className="app-card rounded-[22px] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[var(--accent-ink)]">
            <Sparkles className="h-3.5 w-3.5" />
            Catat Cepat Satu Baris
          </span>
          <span className="text-[11px] text-[var(--ink-muted)] hidden sm:inline">
            Otomatis baca kategori &amp; dompet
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
            className="min-w-0 flex-1 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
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
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-emerald-500/[0.06] px-3.5 py-2.5 text-xs border border-emerald-500/25">
            <div className="flex items-center gap-2.5 min-w-0">
              <CategoryBadge categoryId={quickParsed.categoryId} size="sm" />
              <div className="min-w-0">
                <div className="truncate font-bold text-[var(--ink-primary)]">{quickParsed.title}</div>
                <div className="truncate text-[11px] text-[var(--ink-secondary)]">
                  {quickParsed.categoryName} · {quickParsed.walletName}
                </div>
              </div>
            </div>
            <span
              className={`font-mono font-bold tabular-nums ${
                quickParsed.type === "income"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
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
              className="rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-emerald-500/45 hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      </form>

      {/* Collapsible Manual Form */}
      <AnimatePresence>
        {manualOpen && (
          <ManualTxForm
            wallets={workspace.wallets}
            onSubmit={addTransaction}
            onNotify={showToast}
            onClose={() => setManualOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Filter & Search Bar + Category Pills */}
      <div className="app-card rounded-[20px] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
            <input
              id="tx-search"
              name="txSearch"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul mutasi..."
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)] pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--ink-primary)] focus:border-emerald-500 focus:outline-none"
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
        </div>

        {/* Category Filter Pills */}
        <div className="app-scroll-strip flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setCatFilter("all")}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
              catFilter === "all"
                ? "bg-emerald-600 text-white shadow-sm"
                : "border border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            Semua ({workspace.transactions.length})
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(c.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                catFilter === c.id
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "border border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {c.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped Ledger List */}
      <div className="app-card app-region-contain rounded-[22px] p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3 text-xs">
          <strong className="text-sm font-extrabold text-[var(--ink-primary)]">
            Riwayat Mutasi ({filteredTx.length})
          </strong>
          {(search || walletFilter !== "all" || catFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setWalletFilter("all");
                setCatFilter("all");
              }}
              className="text-[11px] font-bold text-[var(--accent-ink)] hover:underline cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>

        {filteredTx.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-2.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
              <ReceiptText className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--ink-primary)]">
                Belum ada transaksi di tampilan ini
              </p>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                Coba ketik satu baris di kotak Catat Cepat di atas atau ubah filter pencarian.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedTx.map((group) => (
              <div key={group.date} className="space-y-1.5">
                <div className="flex items-center justify-between px-1 pb-1 border-b border-[var(--border-default)]/70">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    {group.label}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--ink-muted)]">
                    {group.items.length} mutasi
                  </span>
                </div>

                <div className="divide-y divide-[var(--border-default)]/60">
                  <AnimatePresence initial={false}>
                    {group.items.map((tx) => {
                      const cat = getCategoryMeta(tx.categoryId);
                      const wal = workspace.wallets.find((w) => w.id === tx.walletId)?.name || "Dompet";
                      return (
                        <motion.div
                          key={tx.id}
                          layout
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -16 }}
                          transition={{ type: "spring", stiffness: 360, damping: 28 }}
                          className="flex items-center justify-between gap-3 py-3 group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CategoryBadge categoryId={tx.categoryId} size="md" />
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-[var(--ink-primary)]">
                                {tx.title}
                              </div>
                              <div className="truncate text-[11px] text-[var(--ink-secondary)]">
                                {cat.name} · {wal}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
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
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
