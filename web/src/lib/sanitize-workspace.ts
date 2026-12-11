import { CATEGORIES } from "./format";
import { getLocalIsoDate } from "./local-date";
import type { WorkspaceData, WorkspaceSettings } from "./rust-engine";

const ALLOWED_CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

function safeStr(v: unknown, max: number, fallback = ""): string {
  const s = String(v ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, max);
  return s || fallback;
}

function safeId(v: unknown, max: number, fallback: string): string {
  const s = safeStr(v, max, fallback);
  return FORBIDDEN_KEYS.has(s.toLowerCase()) ? fallback : s;
}

function safeCategoryId(v: unknown, fallback: string): string {
  const s = safeStr(v, 32, fallback).toLowerCase();
  return ALLOWED_CATEGORY_IDS.has(s) ? s : fallback;
}

function asPlainObject(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

export function sanitizeImportedWorkspace(
  raw: unknown,
  fallbackSettings: WorkspaceSettings
): WorkspaceData {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Struktur file tidak cocok");
  }
  const parsed = raw as Record<string, unknown>;
  if (!Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
    throw new Error("Struktur file tidak cocok");
  }

  const rawSettings = asPlainObject(parsed.settings);

  const seenWalletIds = new Set<string>();
  const wallets = parsed.wallets.slice(0, 50).map((w, idx) => {
    const obj = asPlainObject(w);
    const rawType = String(obj.type ?? "Bank");
    let id = safeId(obj.id, 48, `w-imp-${idx + 1}`);
    if (seenWalletIds.has(id)) id = `w-imp-${idx + 1}`;
    seenWalletIds.add(id);
    return {
      id,
      name: safeStr(obj.name, 64, "Dompet"),
      type: ["Bank", "E-Wallet", "Tabungan", "Tunai"].includes(rawType) ? rawType : "Bank",
      initialBalance: clampNum(obj.initialBalance, -100_000_000_000, 100_000_000_000, 0),
      aliases: Array.isArray(obj.aliases)
        ? obj.aliases.slice(0, 8).map((a) => safeStr(a, 24)).filter(Boolean)
        : [],
    };
  });
  if (wallets.length === 0) throw new Error("Dompet kosong");

  const validWalletIds = new Set(wallets.map((w) => w.id));
  const defaultWalletId = wallets[0].id;

  const budgets = (Array.isArray(parsed.budgets) ? parsed.budgets : []).slice(0, 50).map((b) => {
    const obj = asPlainObject(b);
    return {
      categoryId: safeCategoryId(obj.categoryId, "makan"),
      limit: clampNum(obj.limit, 0, 10_000_000_000, 0),
    };
  });

  const todayIso = getLocalIsoDate();
  const transactions = parsed.transactions.slice(0, 5000).map((t, idx) => {
    const obj = asPlainObject(t);
    const rawDate = String(obj.date ?? "");
    const rawType = String(obj.type ?? "expense");
    const safeType: "expense" | "income" | "transfer" =
      rawType === "income" || rawType === "transfer" ? rawType : "expense";
    const candidateWalletId = safeId(obj.walletId, 48, defaultWalletId);
    const candidateToWalletId = obj.toWalletId ? safeId(obj.toWalletId, 48, "") : "";
    return {
      id: safeId(obj.id, 64, `tx-imp-${idx + 1}`),
      date: /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayIso,
      type: safeType,
      title: safeStr(obj.title, 140, "Transaksi"),
      categoryId: safeCategoryId(obj.categoryId, safeType === "income" ? "gaji" : "makan"),
      walletId: validWalletIds.has(candidateWalletId) ? candidateWalletId : defaultWalletId,
      toWalletId:
        candidateToWalletId && validWalletIds.has(candidateToWalletId)
          ? candidateToWalletId
          : undefined,
      amount: clampNum(obj.amount, 0, 100_000_000_000, 0),
    };
  });

  const bills = (Array.isArray(parsed.bills) ? parsed.bills : []).slice(0, 200).map((b, idx) => {
    const obj = asPlainObject(b);
    const candidateWalletId = safeId(obj.walletId, 48, defaultWalletId);
    const rawPaidCycle = safeStr(obj.paidCycle, 16, "");
    return {
      id: safeId(obj.id, 48, `b-imp-${idx + 1}`),
      name: safeStr(obj.name, 100, "Tagihan"),
      amount: clampNum(obj.amount, 0, 10_000_000_000, 0),
      dueDay: clampNum(obj.dueDay, 1, 28, 1),
      categoryId: safeCategoryId(obj.categoryId, "hunian"),
      walletId: validWalletIds.has(candidateWalletId) ? candidateWalletId : defaultWalletId,
      isDebt: Boolean(obj.isDebt),
      paidCycle: /^\d{4}-\d{2}$/.test(rawPaidCycle) ? rawPaidCycle : "",
    };
  });

  const goals = (Array.isArray(parsed.goals) ? parsed.goals : []).slice(0, 100).map((g, idx) => {
    const obj = asPlainObject(g);
    return {
      id: safeId(obj.id, 48, `g-imp-${idx + 1}`),
      name: safeStr(obj.name, 100, "Target"),
      targetAmount: clampNum(obj.targetAmount, 1, 100_000_000_000, 100_000),
      currentAmount: clampNum(obj.currentAmount, 0, 100_000_000_000, 0),
      monthlyPlan: clampNum(obj.monthlyPlan, 0, 10_000_000_000, 0),
    };
  });

  return {
    settings: {
      monthlyIncome: clampNum(rawSettings.monthlyIncome, 100_000, 10_000_000_000, fallbackSettings.monthlyIncome),
      paydayDay: clampNum(rawSettings.paydayDay, 1, 28, fallbackSettings.paydayDay),
      safetyBuffer: clampNum(rawSettings.safetyBuffer, 0, 10_000_000_000, fallbackSettings.safetyBuffer),
    },
    wallets,
    budgets,
    transactions,
    bills,
    goals,
  };
}
