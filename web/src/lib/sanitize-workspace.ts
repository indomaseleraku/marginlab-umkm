import { getLocalIsoDate } from "./local-date";
import type { WorkspaceData, WorkspaceSettings } from "./rust-engine";

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

function safeStr(v: unknown, max: number, fallback = ""): string {
  const s = String(v ?? "").trim().slice(0, max);
  return s || fallback;
}

export function sanitizeImportedWorkspace(
  raw: unknown,
  fallbackSettings: WorkspaceSettings
): WorkspaceData {
  if (!raw || typeof raw !== "object") {
    throw new Error("Struktur file tidak cocok");
  }
  const parsed = raw as Record<string, unknown>;
  if (!Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
    throw new Error("Struktur file tidak cocok");
  }

  const rawSettings = (
    parsed.settings && typeof parsed.settings === "object" ? parsed.settings : {}
  ) as Record<string, unknown>;

  const wallets = parsed.wallets.slice(0, 50).map((w, idx) => {
    const obj = (w && typeof w === "object" ? w : {}) as Record<string, unknown>;
    const rawType = String(obj.type ?? "Bank");
    return {
      id: safeStr(obj.id, 48, `w-imp-${idx + 1}`),
      name: safeStr(obj.name, 64, "Dompet"),
      type: ["Bank", "E-Wallet", "Tabungan", "Tunai"].includes(rawType) ? rawType : "Bank",
      initialBalance: clampNum(obj.initialBalance, -100_000_000_000, 100_000_000_000, 0),
      aliases: Array.isArray(obj.aliases)
        ? obj.aliases.slice(0, 8).map((a) => safeStr(a, 24)).filter(Boolean)
        : [],
    };
  });
  if (wallets.length === 0) throw new Error("Dompet kosong");

  const budgets = (Array.isArray(parsed.budgets) ? parsed.budgets : []).slice(0, 50).map((b) => {
    const obj = (b && typeof b === "object" ? b : {}) as Record<string, unknown>;
    return {
      categoryId: safeStr(obj.categoryId, 32, "makan"),
      limit: clampNum(obj.limit, 0, 10_000_000_000, 0),
    };
  });

  const todayIso = getLocalIsoDate();
  const transactions = parsed.transactions.slice(0, 5000).map((t, idx) => {
    const obj = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
    const rawDate = String(obj.date ?? "");
    const rawType = String(obj.type ?? "expense");
    const safeType: "expense" | "income" | "transfer" =
      rawType === "income" || rawType === "transfer" ? rawType : "expense";
    return {
      id: safeStr(obj.id, 64, `tx-imp-${idx + 1}`),
      date: /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayIso,
      type: safeType,
      title: safeStr(obj.title, 140, "Transaksi"),
      categoryId: safeStr(obj.categoryId, 32, "makan"),
      walletId: safeStr(obj.walletId, 48, wallets[0].id),
      toWalletId: obj.toWalletId ? safeStr(obj.toWalletId, 48) : undefined,
      amount: clampNum(obj.amount, 0, 100_000_000_000, 0),
    };
  });

  const bills = (Array.isArray(parsed.bills) ? parsed.bills : []).slice(0, 200).map((b, idx) => {
    const obj = (b && typeof b === "object" ? b : {}) as Record<string, unknown>;
    return {
      id: safeStr(obj.id, 48, `b-imp-${idx + 1}`),
      name: safeStr(obj.name, 100, "Tagihan"),
      amount: clampNum(obj.amount, 0, 10_000_000_000, 0),
      dueDay: clampNum(obj.dueDay, 1, 28, 1),
      categoryId: safeStr(obj.categoryId, 32, "hunian"),
      walletId: safeStr(obj.walletId, 48, wallets[0].id),
      isDebt: Boolean(obj.isDebt),
      paidCycle: safeStr(obj.paidCycle, 16, ""),
    };
  });

  const goals = (Array.isArray(parsed.goals) ? parsed.goals : []).slice(0, 100).map((g, idx) => {
    const obj = (g && typeof g === "object" ? g : {}) as Record<string, unknown>;
    return {
      id: safeStr(obj.id, 48, `g-imp-${idx + 1}`),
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
