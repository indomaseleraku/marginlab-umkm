(() => {
  const WS_KEY = "sakurapi_workspace_v4";
  const SESSION_KEY = "sakurapi_cloud_session_v4";

  const escHtml = (str) => String(str ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));

  const rpFmt = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  });

  const fmtRp = (v) => rpFmt.format(Math.round(Number(v) || 0));
  const clamp = (v, min = 0, max = 1e12) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
  };

  let toastTimer;
  const showToast = (msg) => {
    const el = document.getElementById("toastRegion");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("visible"), 3400);
  };

  const cfg = window.SAKURAPI_CONFIG;
  let proUnlocked = false;
  let cloudSession = null; // { token, account: { id, email, fullName, planTier, licenseCode } }
  let syncStatus = "local"; // "local" | "syncing" | "synced" | "error"
  let syncTimer = null;

  const detectInitialPro = () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "demo") return false;
    return Boolean(cloudSession?.token && cloudSession?.account?.planTier === "pro");
  };

  const loadLocalWorkspace = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(WS_KEY) || "null");
      if (raw && Array.isArray(raw.wallets) && Array.isArray(raw.transactions) && raw.settings) {
        return raw;
      }
    } catch { /* ignore */ }
    return cfg.buildSeedWorkspace();
  };

  const loadCloudSession = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (raw?.token && raw?.account?.email) return raw;
    } catch { /* ignore */ }
    return null;
  };

  let workspace = loadLocalWorkspace();
  cloudSession = loadCloudSession();
  proUnlocked = detectInitialPro();
  if (cloudSession) syncStatus = proUnlocked ? "synced" : "local";

  const persistLocal = () => {
    try { localStorage.setItem(WS_KEY, JSON.stringify(workspace)); } catch { /* ignore */ }
  };

  const emitChange = (skipCloud = false) => {
    persistLocal();
    if (!skipCloud && cloudSession?.token && proUnlocked) {
      syncStatus = "syncing";
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => pushToCloud(true), 850);
    }
    document.dispatchEvent(new CustomEvent("sakurapi:changed"));
  };

  const pushToCloud = async (silent = false) => {
    if (!cloudSession?.token) return false;
    if (!proUnlocked) {
      syncStatus = "local";
      document.dispatchEvent(new CustomEvent("sakurapi:sync-status"));
      if (!silent) openPaywall("Sinkronisasi Cloud lintas perangkat hanya tersedia pada Lisensi Pro.");
      return false;
    }
    syncStatus = "syncing";
    document.dispatchEvent(new CustomEvent("sakurapi:sync-status"));
    try {
      const res = await cfg.callRpc("fin_push_workspace", {
        p_token: cloudSession.token,
        p_workspace: workspace
      });
      syncStatus = "synced";
      workspace.syncVersion = res.syncVersion || (workspace.syncVersion || 1);
      persistLocal();
      document.dispatchEvent(new CustomEvent("sakurapi:sync-status"));
      if (!silent) showToast("Data berhasil disinkronkan ke Supabase Cloud.");
      return true;
    } catch (err) {
      syncStatus = "error";
      document.dispatchEvent(new CustomEvent("sakurapi:sync-status"));
      if (!silent) showToast(`Gagal sinkron cloud: ${err.message}`);
      return false;
    }
  };

  const pullFromCloud = async (silent = false) => {
    if (!cloudSession?.token) return false;
    syncStatus = "syncing";
    document.dispatchEvent(new CustomEvent("sakurapi:sync-status"));
    try {
      const res = await cfg.callRpc("fin_pull_workspace", { p_token: cloudSession.token });
      if (res?.workspace && Array.isArray(res.workspace.wallets) && res.workspace.wallets.length > 0) {
        workspace = {
          settings: res.workspace.settings?.monthlyIncome ? res.workspace.settings : workspace.settings,
          wallets: res.workspace.wallets,
          budgets: res.workspace.budgets || [],
          transactions: res.workspace.transactions || [],
          bills: res.workspace.bills || [],
          goals: res.workspace.goals || []
        };
      }
      if (res?.account) {
        cloudSession.account = res.account;
        proUnlocked = res.account.planTier === "pro";
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(cloudSession)); } catch { /* ignore */ }
      }
      syncStatus = proUnlocked ? "synced" : "local";
      emitChange(true);
      if (!silent) showToast("Data terbaru berhasil ditarik dari Cloud.");
      return true;
    } catch (err) {
      const msg = String(err?.message || "").toLowerCase();
      if (msg.includes("sesi") || msg.includes("kadaluarsa") || msg.includes("berakhir") || msg.includes("tidak valid") || msg.includes("401")) {
        cloudSession = null;
        proUnlocked = false;
        syncStatus = "local";
        try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
        document.dispatchEvent(new CustomEvent("sakurapi:changed"));
      } else {
        syncStatus = "error";
        document.dispatchEvent(new CustomEvent("sakurapi:sync-status"));
      }
      if (!silent) showToast(`Gagal memuat cloud: ${err.message}`);
      return false;
    }
  };

  const computePaydayWindow = (paydayDay) => {
    const day = Math.min(28, Math.max(1, Math.round(Number(paydayDay) || 25)));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let start = new Date(today.getFullYear(), today.getMonth(), day);
    if (today < start) {
      start = new Date(today.getFullYear(), today.getMonth() - 1, day);
    }
    const nextPayday = new Date(start.getFullYear(), start.getMonth() + 1, day);
    const msPerDay = 86400000;
    const totalDays = Math.max(28, Math.round((nextPayday - start) / msPerDay));
    const daysElapsed = Math.max(1, Math.round((today - start) / msPerDay) + 1);
    const daysRemaining = Math.max(1, Math.round((nextPayday - today) / msPerDay));
    const cycleKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`;
    return {
      startIso: start.toISOString().slice(0, 10),
      endIso: nextPayday.toISOString().slice(0, 10),
      totalDays,
      daysElapsed,
      daysRemaining,
      paydayDay: day,
      cycleKey
    };
  };

  const computeAnalytics = () => {
    const cycle = computePaydayWindow(workspace.settings?.paydayDay || 25);
    const walletBalances = {};
    workspace.wallets.forEach((w) => {
      walletBalances[w.id] = Number(w.initialBalance) || 0;
    });

    let cycleIncome = 0;
    let cycleExpense = 0;
    let cycleSaved = 0;
    const catSpent = {};
    const groupSpent = { needs: 0, wants: 0, debt: 0, savings: 0 };
    const dailySpendMap = {};

    workspace.transactions.forEach((tx) => {
      const amt = Math.max(0, Number(tx.amount) || 0);
      if (tx.type === "income") {
        if (walletBalances[tx.walletId] !== undefined) walletBalances[tx.walletId] += amt;
      } else if (tx.type === "expense") {
        if (walletBalances[tx.walletId] !== undefined) walletBalances[tx.walletId] -= amt;
      } else if (tx.type === "transfer") {
        if (walletBalances[tx.walletId] !== undefined) walletBalances[tx.walletId] -= amt;
        if (tx.toWalletId && walletBalances[tx.toWalletId] !== undefined) walletBalances[tx.toWalletId] += amt;
      }

      if (tx.date >= cycle.startIso && tx.date < cycle.endIso) {
        if (tx.type === "income") {
          cycleIncome += amt;
        } else if (tx.type === "expense") {
          cycleExpense += amt;
          catSpent[tx.categoryId] = (catSpent[tx.categoryId] || 0) + amt;
          const catMeta = cfg.CATEGORIES.find((c) => c.id === tx.categoryId);
          const grp = catMeta?.group || "needs";
          if (groupSpent[grp] !== undefined) groupSpent[grp] += amt;
          dailySpendMap[tx.date] = (dailySpendMap[tx.date] || 0) + amt;
        } else if (tx.type === "transfer" && tx.categoryId === "tabungan") {
          cycleSaved += amt;
          groupSpent.savings += amt;
        }
      }
    });

    const totalLiquidBalance = Object.values(walletBalances).reduce((a, b) => a + b, 0);
    const effectiveIncome = Math.max(Number(workspace.settings?.monthlyIncome) || 8500000, cycleIncome);

    let unpaidBillsTotal = 0;
    let monthlyDebtBills = groupSpent.debt;
    workspace.bills.forEach((b) => {
      const amt = Math.max(0, Number(b.amount) || 0);
      if (b.paidCycle !== cycle.cycleKey) {
        unpaidBillsTotal += amt;
        if (b.isDebt) monthlyDebtBills += amt;
      }
    });

    const totalBudgetLimit = workspace.budgets.reduce((s, b) => s + (Number(b.limit) || 0), 0);
    const safetyBuffer = clamp(workspace.settings?.safetyBuffer, 0);
    const spendablePool = Math.max(
      0,
      Math.min(
        totalLiquidBalance - safetyBuffer - unpaidBillsTotal,
        Math.max(effectiveIncome - safetyBuffer, totalBudgetLimit) - cycleExpense - unpaidBillsTotal
      )
    );
    const safeDaily = Math.max(0, Math.floor(spendablePool / cycle.daysRemaining));
    const netSurplus = Math.max(0, effectiveIncome - cycleExpense - unpaidBillsTotal);
    const savingsRate = effectiveIncome > 0 ? ((cycleSaved + netSurplus * 0.25) / effectiveIncome) * 100 : 0;
    const dsrPct = effectiveIncome > 0 ? (monthlyDebtBills / effectiveIncome) * 100 : 0;

    return {
      cycle,
      walletBalances,
      totalLiquidBalance,
      effectiveIncome,
      cycleIncome,
      cycleExpense,
      cycleSaved,
      catSpent,
      groupSpent,
      dailySpendMap,
      unpaidBillsTotal,
      monthlyDebtBills,
      totalBudgetLimit,
      safeDaily,
      savingsRate: Math.min(95, Math.max(0, savingsRate)),
      dsrPct
    };
  };

  const openPaywall = (reason) => {
    const dlg = document.getElementById("paywallDialog");
    const txt = document.getElementById("paywallReason");
    if (txt && reason) txt.textContent = reason;
    dlg?.showModal();
  };

  window.SAKURAPI_STATE = {
    fmtRp,
    clamp,
    escHtml,
    showToast,
    isPro: () => proUnlocked,
    setPro: (code) => {
      if (!cloudSession?.account) return;
      cloudSession.account.planTier = "pro";
      cloudSession.account.licenseCode = code || cloudSession.account.licenseCode || null;
      proUnlocked = true;
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(cloudSession)); } catch { /* ignore */ }
      emitChange(true);
      pushToCloud(true);
    },
    getWorkspace: () => workspace,
    replaceWorkspace: (nextWs, skipCloud = false) => {
      workspace = nextWs;
      emitChange(skipCloud);
    },
    resetToSeed: () => {
      workspace = cfg.buildSeedWorkspace();
      emitChange();
    },
    getCloudSession: () => cloudSession,
    setCloudSession: (sess) => {
      cloudSession = sess;
      if (sess) {
        proUnlocked = sess.account?.planTier === "pro";
        syncStatus = proUnlocked ? "synced" : "local";
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); } catch { /* ignore */ }
      } else {
        syncStatus = "local";
        proUnlocked = false;
        try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
      }
      document.dispatchEvent(new CustomEvent("sakurapi:changed"));
    },
    getSyncStatus: () => syncStatus,
    pushToCloud,
    pullFromCloud,
    computeAnalytics,
    openPaywall,
    emitChange
  };
})();
