"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getLocalIsoDate } from "./local-date";
import {
  loadRustEngine,
  type Bill,
  type Goal,
  type RustEngineApi,
  type Transaction,
  type Wallet,
  type WorkspaceAnalytics,
  type WorkspaceData,
  type WorkspaceSettings,
} from "./rust-engine";
import { buildEmptyWorkspace, buildSeedWorkspace } from "./seed-workspace";
import { callSupabaseRpc, type CloudAccount, type CloudSession } from "./supabase-rpc";
import {
  clearStoredWorkspace,
  isSessionExpiredError,
  readStoredSession,
  readStoredWorkspace,
  saveStoredSession,
  saveStoredWorkspace,
} from "./workspace-storage";

export type SyncStatus = "local" | "syncing" | "synced" | "error";
export type AuthState = "checking" | "pro" | "locked";

interface WorkspaceContextValue {
  engine: RustEngineApi | null;
  engineError: string | null;
  workspace: WorkspaceData;
  analytics: WorkspaceAnalytics | null;
  cloudSession: CloudSession | null;
  authState: AuthState;
  isPro: boolean;
  syncStatus: SyncStatus;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  setCloudSession: (sess: CloudSession | null) => void;
  pushToCloud: (silent?: boolean) => Promise<boolean>;
  pullFromCloud: (silent?: boolean) => Promise<boolean>;
  addTransaction: (tx: Omit<Transaction, "id">) => void;
  deleteTransaction: (id: string) => void;
  updateBudgetLimit: (categoryId: string, limit: number) => void;
  markBillPaid: (billId: string) => void;
  addBill: (bill: Omit<Bill, "id" | "paidCycle">) => void;
  deleteBill: (billId: string) => void;
  addGoal: (goal: Omit<Goal, "id">) => void;
  contributeGoal: (goalId: string, amount: number) => void;
  deleteGoal: (goalId: string) => void;
  updateSettings: (patch: Partial<WorkspaceSettings>) => void;
  addWallet: (wallet: Omit<Wallet, "id">) => void;
  deleteWallet: (walletId: string) => void;
  replaceWorkspace: (next: WorkspaceData, skipCloud?: boolean) => void;
  clearToEmpty: () => void;
  resetToSeed: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [engine, setEngine] = useState<RustEngineApi | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData>(() => buildEmptyWorkspace());
  const [hydrated, setHydrated] = useState(false);
  const [cloudSession, setCloudSessionState] = useState<CloudSession | null>(null);
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestWsRef = useRef<WorkspaceData>(workspace);
  const latestSessRef = useRef<CloudSession | null>(cloudSession);

  latestWsRef.current = workspace;
  latestSessRef.current = cloudSession;

  const isPro = Boolean(
    authState === "pro" &&
      cloudSession?.token &&
      cloudSession?.account?.planTier === "pro"
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3600);
  }, []);

  const setCloudSession = useCallback((sess: CloudSession | null) => {
    const validPro = Boolean(sess?.token && sess?.account?.planTier === "pro");
    const nextSess = validPro ? sess : null;
    setCloudSessionState(nextSess);
    latestSessRef.current = nextSess;
    saveStoredSession(nextSess);
    setAuthState(validPro ? "pro" : "locked");
    setSyncStatus(validPro ? "synced" : "local");
    if (!validPro) {
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      const empty = buildEmptyWorkspace();
      latestWsRef.current = empty;
      setWorkspace(empty);
      clearStoredWorkspace();
    }
  }, []);

  const pushToCloud = useCallback(
    async (silent = false): Promise<boolean> => {
      const sess = latestSessRef.current;
      if (!sess?.token) return false;
      if (sess.account?.planTier !== "pro") {
        setSyncStatus("local");
        if (!silent) {
          showToast("Sinkronisasi Cloud lintas perangkat tersedia khusus akun Cloud Pro (Rp 9.900/bulan).");
        }
        return false;
      }
      setSyncStatus("syncing");
      try {
        const res = await callSupabaseRpc<{ ok?: boolean; syncVersion?: number }>(
          "fin_push_workspace",
          { p_token: sess.token, p_workspace: latestWsRef.current }
        );
        const syncedWs: WorkspaceData = {
          ...latestWsRef.current,
          syncVersion: res.syncVersion || (latestWsRef.current.syncVersion || 1),
        };
        latestWsRef.current = syncedWs;
        setWorkspace(syncedWs);
        saveStoredWorkspace(syncedWs);
        setSyncStatus("synced");
        if (!silent) showToast("Data berhasil disinkronkan ke Cloud.");
        return true;
      } catch (err) {
        if (isSessionExpiredError(err)) {
          setCloudSession(null);
        } else {
          setSyncStatus("error");
        }
        if (!silent) {
          showToast(`Gagal sinkron Cloud: ${err instanceof Error ? err.message : "Gangguan jaringan"}`);
        }
        return false;
      }
    },
    [setCloudSession, showToast]
  );

  const pullFromCloud = useCallback(
    async (silent = false): Promise<boolean> => {
      const sess = latestSessRef.current;
      if (!sess?.token) return false;
      setSyncStatus("syncing");
      try {
        const res = await callSupabaseRpc<{
          workspace?: Partial<WorkspaceData>;
          account?: CloudAccount;
        }>("fin_pull_workspace", { p_token: sess.token });

        if (res?.workspace && Array.isArray(res.workspace.wallets) && res.workspace.wallets.length > 0) {
          const cur = latestWsRef.current;
          const merged: WorkspaceData = {
            settings:
              typeof res.workspace.settings?.monthlyIncome === "number"
                ? res.workspace.settings
                : cur.settings,
            wallets: res.workspace.wallets,
            budgets: res.workspace.budgets || [],
            transactions: res.workspace.transactions || [],
            bills: res.workspace.bills || [],
            goals: res.workspace.goals || [],
          };
          latestWsRef.current = merged;
          setWorkspace(merged);
          saveStoredWorkspace(merged);
        } else {
          const empty = buildEmptyWorkspace();
          latestWsRef.current = empty;
          setWorkspace(empty);
          saveStoredWorkspace(empty);
        }

        if (res?.account?.planTier === "pro") {
          setCloudSession({ token: sess.token, account: res.account });
        } else {
          setCloudSession(null);
          return false;
        }
        if (!silent) showToast("Data terbaru berhasil dimuat dari Cloud.");
        return true;
      } catch (err) {
        if (isSessionExpiredError(err)) {
          setCloudSession(null);
        } else if (typeof navigator !== "undefined" && !navigator.onLine && sess.account?.planTier === "pro") {
          setAuthState("pro");
          setSyncStatus("error");
        } else {
          setAuthState("locked");
          setSyncStatus("error");
        }
        if (!silent) {
          showToast(`Gagal memuat Cloud: ${err instanceof Error ? err.message : "Gangguan jaringan"}`);
        }
        return false;
      }
    },
    [setCloudSession, showToast]
  );

  useEffect(() => {
    const localWs = readStoredWorkspace();
    const localSess = readStoredSession();
    latestWsRef.current = localWs;
    latestSessRef.current = localSess;
    setWorkspace(localWs);
    setCloudSessionState(localSess);
    setSyncStatus(localSess?.account?.planTier === "pro" ? "synced" : "local");
    setHydrated(true);

    if ("serviceWorker" in navigator && /^https?:/i.test(window.location.protocol)) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    loadRustEngine()
      .then((api) => setEngine(api))
      .catch((err) => setEngineError(err instanceof Error ? err.message : "Gagal memuat aplikasi"));

    if (localSess?.token && localSess?.account?.planTier === "pro") {
      setAuthState("checking");
      pullFromCloud(true);
    } else {
      if (localSess) saveStoredSession(null);
      clearStoredWorkspace();
      const empty = buildEmptyWorkspace();
      latestWsRef.current = empty;
      setWorkspace(empty);
      setCloudSessionState(null);
      latestSessRef.current = null;
      setAuthState("locked");
    }

    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [pullFromCloud]);

  // Pure state update: compute next snapshot outside React updater, then run persistence/sync side effects.
  const mutateWorkspace = useCallback(
    (updater: (prev: WorkspaceData) => WorkspaceData, skipCloud = false) => {
      const next = updater(latestWsRef.current);
      latestWsRef.current = next;
      setWorkspace(next);
      saveStoredWorkspace(next);
      if (!skipCloud && latestSessRef.current?.token && latestSessRef.current?.account?.planTier === "pro") {
        setSyncStatus("syncing");
        if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
        syncTimerRef.current = setTimeout(() => {
          pushToCloud(true);
        }, 850);
      }
    },
    [pushToCloud]
  );

  const analytics = useMemo<WorkspaceAnalytics | null>(() => {
    if (!engine || !hydrated) return null;
    return engine.computeAnalytics(workspace, getLocalIsoDate());
  }, [engine, hydrated, workspace]);

  const addTransaction = useCallback(
    (tx: Omit<Transaction, "id">) => {
      const id = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      mutateWorkspace((prev) => ({ ...prev, transactions: [{ ...tx, id }, ...prev.transactions] }));
    },
    [mutateWorkspace]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      mutateWorkspace((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
      showToast("Transaksi dihapus.");
    },
    [mutateWorkspace, showToast]
  );

  const updateBudgetLimit = useCallback(
    (categoryId: string, limit: number) => {
      const clean = Math.max(0, Math.round(limit));
      mutateWorkspace((prev) => {
        const exists = prev.budgets.some((b) => b.categoryId === categoryId);
        const budgets = exists
          ? prev.budgets.map((b) => (b.categoryId === categoryId ? { ...b, limit: clean } : b))
          : [...prev.budgets, { categoryId, limit: clean }];
        return { ...prev, budgets };
      });
    },
    [mutateWorkspace]
  );

  const markBillPaid = useCallback(
    (billId: string) => {
      if (!analytics) return;
      const cycleKey = analytics.cycle.cycleKey;
      const bill = latestWsRef.current.bills.find((b) => b.id === billId);
      if (!bill || bill.paidCycle === cycleKey) return;
      const txId = `tx-bill-${Date.now()}`;
      mutateWorkspace((prev) => ({
        ...prev,
        bills: prev.bills.map((b) => (b.id === billId ? { ...b, paidCycle: cycleKey } : b)),
        transactions: [
          {
            id: txId,
            date: getLocalIsoDate(),
            type: "expense",
            title: `Bayar Tagihan: ${bill.name}`,
            categoryId: bill.categoryId,
            walletId: bill.walletId || prev.wallets[0]?.id || "w-bca",
            amount: bill.amount,
          },
          ...prev.transactions,
        ],
      }));
      showToast(`Tagihan "${bill.name}" ditandai lunas & tercatat ke mutasi.`);
    },
    [analytics, mutateWorkspace, showToast]
  );

  const addBill = useCallback(
    (bill: Omit<Bill, "id" | "paidCycle">) => {
      mutateWorkspace((prev) => ({
        ...prev,
        bills: [...prev.bills, { ...bill, id: `b-${Date.now()}`, paidCycle: "" }],
      }));
      showToast(`Tagihan "${bill.name}" ditambahkan.`);
    },
    [mutateWorkspace, showToast]
  );

  const deleteBill = useCallback(
    (billId: string) => {
      mutateWorkspace((prev) => ({ ...prev, bills: prev.bills.filter((b) => b.id !== billId) }));
      showToast("Tagihan dihapus.");
    },
    [mutateWorkspace, showToast]
  );

  const addGoal = useCallback(
    (goal: Omit<Goal, "id">) => {
      mutateWorkspace((prev) => ({ ...prev, goals: [...prev.goals, { ...goal, id: `g-${Date.now()}` }] }));
      showToast(`Target "${goal.name}" dibuat.`);
    },
    [mutateWorkspace, showToast]
  );

  const contributeGoal = useCallback(
    (goalId: string, amount: number) => {
      const addAmt = Math.max(0, Math.round(amount));
      if (!addAmt) return;
      mutateWorkspace((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === goalId ? { ...g, currentAmount: g.currentAmount + addAmt } : g)),
      }));
      showToast("Setoran target berhasil dicatat.");
    },
    [mutateWorkspace, showToast]
  );

  const deleteGoal = useCallback(
    (goalId: string) => {
      mutateWorkspace((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }));
      showToast("Target dihapus.");
    },
    [mutateWorkspace, showToast]
  );

  const updateSettings = useCallback(
    (patch: Partial<WorkspaceSettings>) => {
      mutateWorkspace((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
      showToast("Pengaturan siklus gajian diperbarui.");
    },
    [mutateWorkspace, showToast]
  );

  const addWallet = useCallback(
    (wallet: Omit<Wallet, "id">) => {
      mutateWorkspace((prev) => ({ ...prev, wallets: [...prev.wallets, { ...wallet, id: `w-${Date.now()}` }] }));
      showToast(`Dompet "${wallet.name}" ditambahkan.`);
    },
    [mutateWorkspace, showToast]
  );

  const deleteWallet = useCallback(
    (walletId: string) => {
      if (latestWsRef.current.wallets.length <= 1) {
        showToast("Minimal 1 dompet harus tetap aktif.");
        return;
      }
      mutateWorkspace((prev) => ({ ...prev, wallets: prev.wallets.filter((w) => w.id !== walletId) }));
      showToast("Dompet dihapus.");
    },
    [mutateWorkspace, showToast]
  );

  const replaceWorkspace = useCallback(
    (next: WorkspaceData, skipCloud = false) => mutateWorkspace(() => next, skipCloud),
    [mutateWorkspace]
  );

  const clearToEmpty = useCallback(() => {
    mutateWorkspace(() => buildEmptyWorkspace());
    showToast("Seluruh data dikosongkan. Mulai bersih dari Rp 0.");
  }, [mutateWorkspace, showToast]);

  const resetToSeed = useCallback(() => {
    mutateWorkspace(() => buildSeedWorkspace());
    showToast("Data contoh bulanan dimuat.");
  }, [mutateWorkspace, showToast]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      engine, engineError, workspace, analytics, cloudSession, authState, isPro, syncStatus, toastMessage,
      showToast, setCloudSession, pushToCloud, pullFromCloud, addTransaction, deleteTransaction,
      updateBudgetLimit, markBillPaid, addBill, deleteBill, addGoal, contributeGoal, deleteGoal,
      updateSettings, addWallet, deleteWallet, replaceWorkspace, clearToEmpty, resetToSeed,
    }),
    [
      engine, engineError, workspace, analytics, cloudSession, authState, isPro, syncStatus, toastMessage,
      showToast, setCloudSession, pushToCloud, pullFromCloud, addTransaction, deleteTransaction,
      updateBudgetLimit, markBillPaid, addBill, deleteBill, addGoal, contributeGoal, deleteGoal,
      updateSettings, addWallet, deleteWallet, replaceWorkspace, clearToEmpty, resetToSeed,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
