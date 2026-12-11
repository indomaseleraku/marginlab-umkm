"use client";

export interface WorkspaceSettings {
  monthlyIncome: number;
  paydayDay: number;
  safetyBuffer: number;
}

export interface Wallet {
  id: string;
  name: string;
  type: string;
  initialBalance: number;
  aliases: string[];
}

export interface BudgetItem {
  categoryId: string;
  limit: number;
}

export interface Transaction {
  id: string;
  date: string;
  type: "income" | "expense" | "transfer";
  title: string;
  categoryId: string;
  walletId: string;
  toWalletId?: string | null;
  amount: number;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
  categoryId: string;
  walletId: string;
  isDebt: boolean;
  paidCycle: string;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  monthlyPlan: number;
}

export interface WorkspaceData {
  settings: WorkspaceSettings;
  wallets: Wallet[];
  budgets: BudgetItem[];
  transactions: Transaction[];
  bills: Bill[];
  goals: Goal[];
  syncVersion?: number;
}

export interface PaydayWindow {
  startIso: string;
  endIso: string;
  totalDays: number;
  daysElapsed: number;
  daysRemaining: number;
  paydayDay: number;
  cycleKey: string;
}

export interface DailyPoint {
  date: string;
  label: string;
  amount: number;
}

export interface WorkspaceAnalytics {
  cycle: PaydayWindow;
  walletBalances: Record<string, number>;
  totalLiquidBalance: number;
  effectiveIncome: number;
  cycleIncome: number;
  cycleExpense: number;
  cycleSaved: number;
  catSpent: Record<string, number>;
  groupSpent: { needs: number; wants: number; debt: number; savings: number };
  dailySpendMap: Record<string, number>;
  trend14d: DailyPoint[];
  unpaidBillsTotal: number;
  monthlyDebtBills: number;
  totalBudgetLimit: number;
  spendablePool: number;
  safeDaily: number;
  savingsRate: number;
  dsrPct: number;
}

export interface ParsedInput {
  type: "income" | "expense";
  amount: number;
  categoryId: string;
  categoryName: string;
  walletId: string;
  walletName: string;
  title: string;
}

export interface SimInput {
  monthlyIncome: number;
  fixedNeeds: number;
  debtPaylater: number;
  dailyLifestyle: number;
  targetSavings: number;
}

export interface SimResult {
  score: number;
  status: "Aman" | "Waspada" | "Kritis" | string;
  monthlyExpense: number;
  monthlySurplus: number;
  safeDaily: number;
  annualLeak: number;
  needsPct: number;
  wantsPct: number;
  debtPct: number;
  savingsPct: number;
  idealNeeds: number;
  idealWants: number;
  idealSavings: number;
  recommendations: string[];
}

export interface EngineMeta {
  engine: string;
  version: string;
  target: string;
}

interface RawWasmExports {
  default: (input?: { module_or_path: string | URL | Request } | string | URL | Request) => Promise<unknown>;
  engine_meta: () => string;
  parse_quick_input: (raw: string, walletsJson: string) => string;
  compute_payday_window: (paydayDay: number, todayIso: string) => string;
  compute_workspace_analytics: (wsJson: string, todayIso: string) => string;
  simulate_salary_audit: (inputJson: string) => string;
}

export interface RustEngineApi {
  meta: EngineMeta;
  parseQuickInput: (raw: string, wallets: Wallet[]) => ParsedInput | null;
  computePaydayWindow: (paydayDay: number, todayIso: string) => PaydayWindow;
  computeAnalytics: (workspace: WorkspaceData, todayIso: string) => WorkspaceAnalytics;
  simulateSalaryAudit: (input: SimInput) => SimResult;
}

let cachedPromise: Promise<RustEngineApi> | null = null;

/**
 * Loads the compiled Rust WebAssembly binary as the single source of truth for all
 * financial parsing, analytics, and audit calculations (zero duplicate JS calculator).
 */
export function loadRustEngine(): Promise<RustEngineApi> {
  if (typeof window === "undefined") {
    return new Promise(() => {});
  }
  if (!cachedPromise) {
    cachedPromise = (async () => {
      const origin = window.location.origin;
      const jsUrl = `${origin}/wasm/sakurapi_core.js`;
      const wasmUrl = `${origin}/wasm/sakurapi_core_bg.wasm`;
      const mod = (await import(/* webpackIgnore: true */ jsUrl)) as RawWasmExports;
      await mod.default({ module_or_path: wasmUrl });

      const meta = JSON.parse(mod.engine_meta()) as EngineMeta;
      return {
        meta,
        parseQuickInput(raw: string, wallets: Wallet[]) {
          const out = mod.parse_quick_input(raw, JSON.stringify(wallets));
          return out === "null" ? null : (JSON.parse(out) as ParsedInput);
        },
        computePaydayWindow(paydayDay: number, todayIso: string) {
          return JSON.parse(mod.compute_payday_window(paydayDay, todayIso)) as PaydayWindow;
        },
        computeAnalytics(workspace: WorkspaceData, todayIso: string) {
          return JSON.parse(
            mod.compute_workspace_analytics(JSON.stringify(workspace), todayIso)
          ) as WorkspaceAnalytics;
        },
        simulateSalaryAudit(input: SimInput) {
          return JSON.parse(mod.simulate_salary_audit(JSON.stringify(input))) as SimResult;
        },
      };
    })().catch((err) => {
      cachedPromise = null;
      throw err;
    });
  }
  return cachedPromise;
}
