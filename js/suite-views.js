(() => {
  const cfg = window.SAKURAPI_CONFIG;
  const st = window.SAKURAPI_STATE;

  const initTabs = () => {
    const tablist = document.getElementById("suiteTablist");
    if (!tablist) return;
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const panels = [...document.querySelectorAll('#suiteApp [role="tabpanel"]')];

    const selectTab = (target, focus = false) => {
      tabs.forEach((t) => {
        const active = t === target;
        t.setAttribute("aria-selected", String(active));
        t.setAttribute("tabindex", active ? "0" : "-1");
        t.toggleAttribute("focusgroupstart", active);
      });
      panels.forEach((p) => {
        if (p.getAttribute("aria-labelledby") === target.id) {
          p.removeAttribute("hidden");
          p.setAttribute("tabindex", "0");
        } else {
          p.setAttribute("hidden", "until-found");
          p.removeAttribute("tabindex");
        }
      });
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
      if (focus) target.focus();
    };

    tabs.forEach((t, idx) => {
      t.addEventListener("click", () => selectTab(t));
      t.addEventListener("keydown", (e) => {
        let next = idx;
        if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        else return;
        e.preventDefault();
        selectTab(tabs[next], true);
      });
    });

    panels.forEach((p) => {
      p.addEventListener("beforematch", () => {
        const match = tabs.find((t) => t.id === p.getAttribute("aria-labelledby"));
        if (match) selectTab(match);
      });
    });
  };

  const renderTopBadgesAndKpis = (an) => {
    const pro = st.isPro();
    const sess = st.getCloudSession();
    const sync = st.getSyncStatus();

    const licBadge = document.getElementById("licenseStatusBadge");
    if (licBadge) {
      licBadge.innerHTML = pro
        ? '<span class="live-dot" aria-hidden="true"></span>Paket Pro Bulanan Aktif'
        : '<span class="live-dot" aria-hidden="true"></span>Mode Demo Trial (Maks. 12 Mutasi)';
    }

    const syncBadge = document.getElementById("cloudSyncBadge");
    const accBtnText = document.getElementById("cloudAccountBtnText");
    if (syncBadge) {
      if (sess?.account) {
        const label = !pro
          ? `Akun Standar Lokal (${st.escHtml(sess.account.email)}) • Upgrade Pro untuk Cloud Sync`
          : sync === "syncing"
            ? "Menyimpan ke Cloud..."
            : sync === "error"
              ? "Cloud Offline (Tersimpan Lokal)"
              : `Cloud Sync Aktif • ${st.escHtml(sess.account.email)}`;
        syncBadge.innerHTML = `<span class="live-dot" aria-hidden="true"></span>${label}`;
        if (accBtnText) accBtnText.textContent = sess.account.fullName || "Akun Cloud";
      } else {
        syncBadge.innerHTML = '<span class="live-dot" aria-hidden="true"></span>Mode Lokal • Masuk untuk Cloud Sync';
        if (accBtnText) accBtnText.textContent = "Masuk / Daftar Cloud";
      }
    }

    const navPortal = document.getElementById("navPortalLink");
    const navBuy = document.getElementById("navBuyProBtn");
    const btnLic = document.getElementById("btnOpenLicense");
    if (navPortal) navPortal.hidden = !pro;
    if (navBuy) navBuy.hidden = pro;
    if (btnLic) btnLic.hidden = pro;

    const cycleBadge = document.getElementById("cycleCountdownBadge");
    if (cycleBadge) {
      cycleBadge.textContent = `Siklus Gajian Tgl ${an.cycle.paydayDay} • Sisa ${an.cycle.daysRemaining} Hari`;
    }

    document.getElementById("kpiSafeDaily").textContent = st.fmtRp(an.safeDaily);
    document.getElementById("kpiSafeSub").textContent = `Aman dibelanjakan s.d. ${an.cycle.endIso}`;
    document.getElementById("kpiTotalBalance").textContent = st.fmtRp(an.totalLiquidBalance);
    document.getElementById("kpiWalletCount").textContent = `${st.getWorkspace().wallets.length} dompet & rekening terhubung`;
    document.getElementById("kpiCycleExpense").textContent = st.fmtRp(an.cycleExpense);
    document.getElementById("kpiSavingsRate").textContent = `Tabungan & surplus: ${an.savingsRate.toFixed(1)}% dari pemasukan`;
    document.getElementById("kpiUnpaidBills").textContent = st.fmtRp(an.unpaidBillsTotal);

    const dsrLabel = an.dsrPct <= 30 ? "Sehat <=30% OJK" : an.dsrPct <= 35 ? "Waspada >30%" : "Bahaya >35%!";
    const dsrEl = document.getElementById("kpiDsrStatus");
    dsrEl.textContent = `Rasio Cicilan: ${an.dsrPct.toFixed(1)}% (${dsrLabel})`;
    dsrEl.style.color = an.dsrPct <= 30 ? "var(--accent)" : an.dsrPct <= 35 ? "var(--warning)" : "var(--danger)";
  };

  const renderWallets = (an) => {
    const wrap = document.getElementById("walletsStrip");
    if (!wrap) return;
    wrap.textContent = "";
    st.getWorkspace().wallets.forEach((w) => {
      const bal = an.walletBalances[w.id] || 0;
      const card = document.createElement("article");
      card.className = "wallet-card";
      card.innerHTML = `
        <div class="wallet-head">
          <span>${st.escHtml(w.name)}</span>
          <span class="wallet-type">${st.escHtml(w.type)}</span>
        </div>
        <div class="wallet-bal ${bal < 0 ? "neg" : ""}">${st.fmtRp(bal)}</div>
      `;
      wrap.appendChild(card);
    });
  };

  const renderBurnChartAndDonut = (an) => {
    const svg = document.getElementById("burnRateSvg");
    if (svg) {
      const ws = st.getWorkspace();
      const cap = Math.max(1000000, an.effectiveIncome - st.clamp(ws.settings?.safetyBuffer, 0));
      const maxY = Math.max(cap * 1.15, an.cycleExpense * 1.2);
      const startDate = new Date(`${an.cycle.startIso}T00:00:00`);
      let running = 0;
      const pts = [];
      for (let d = 0; d < an.cycle.daysElapsed; d++) {
        const dt = new Date(startDate);
        dt.setDate(startDate.getDate() + d);
        const iso = dt.toISOString().slice(0, 10);
        running += an.dailySpendMap[iso] || 0;
        const x = 36 + (d / Math.max(1, an.cycle.totalDays - 1)) * 476;
        const y = 158 - Math.min(1, running / maxY) * 132;
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
      const idealEndY = (158 - Math.min(1, cap / maxY) * 132).toFixed(1);
      const lastPt = pts[pts.length - 1] || "36,158";
      const [lx, ly] = lastPt.split(",");
      const areaPts = `36,158 ${pts.join(" ")} ${lx},158`;

      svg.innerHTML = `
        <defs>
          <linearGradient id="burnFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <line x1="36" y1="158" x2="512" y2="158" stroke="var(--border-strong)" stroke-width="1"/>
        <line x1="36" y1="158" x2="512" y2="${idealEndY}" stroke="var(--warning)" stroke-width="1.6" stroke-dasharray="6 4"/>
        <polygon points="${areaPts}" fill="url(#burnFill)"/>
        <polyline points="${pts.join(" ")}" fill="none" stroke="var(--accent)" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="${lx}" cy="${ly}" r="4.5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>
        <text x="38" y="${Math.max(16, Number(idealEndY) - 6)}" fill="var(--warning)" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">Plafon Aman Siklus: ${st.fmtRp(cap)}</text>
        <text x="36" y="176" fill="var(--muted)" font-size="10" font-family="JetBrains Mono, monospace">Hari ke-1 (${an.cycle.startIso.slice(5)})</text>
        <text x="235" y="176" fill="var(--muted)" font-size="10" font-family="JetBrains Mono, monospace">Hari ke-${an.cycle.daysElapsed}</text>
        <text x="415" y="176" fill="var(--muted)" font-size="10" font-family="JetBrains Mono, monospace">Gajian (${an.cycle.endIso.slice(5)})</text>
      `;
    }

    const donut = document.getElementById("donutSvg");
    const list = document.getElementById("ruleBreakdownList");
    if (donut && list) {
      const inc = Math.max(1, an.effectiveIncome);
      const needsVal = an.groupSpent.needs;
      const wantsVal = an.groupSpent.wants;
      const debtSaveVal = an.groupSpent.debt + an.groupSpent.savings;
      const remVal = Math.max(0, inc - needsVal - wantsVal - debtSaveVal);
      const total = Math.max(1, needsVal + wantsVal + debtSaveVal + remVal);

      const r = 44;
      const circ = 2 * Math.PI * r;
      const segs = [
        { val: needsVal, color: "var(--info)" },
        { val: wantsVal, color: "var(--warning)" },
        { val: debtSaveVal, color: "var(--accent)" },
        { val: remVal, color: "var(--surface-subtle)" }
      ];
      let offset = 0;
      const circles = segs.map((sg) => {
        const len = (sg.val / total) * circ;
        const markup = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${sg.color}" stroke-width="14" stroke-dasharray="${len.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 60 60)"/>`;
        offset += len;
        return markup;
      }).join("");

      const spentPct = Math.min(100, Math.round(((needsVal + wantsVal + an.groupSpent.debt) / inc) * 100));
      donut.innerHTML = `
        ${circles}
        <text x="60" y="57" text-anchor="middle" fill="var(--ink)" font-size="14" font-weight="700" font-family="JetBrains Mono, monospace">${spentPct}%</text>
        <text x="60" y="72" text-anchor="middle" fill="var(--muted)" font-size="8.5" font-family="Plus Jakarta Sans, sans-serif">Terpakai</text>
      `;

      const rows = [
        { label: "Kebutuhan Pokok (Target <=50%)", val: needsVal, pct: (needsVal / inc) * 100, dot: "var(--info)" },
        { label: "Gaya Hidup & Jajan (Target <=30%)", val: wantsVal, pct: (wantsVal / inc) * 100, dot: "var(--warning)" },
        { label: "Tabungan & Cicilan (Target >=20%)", val: debtSaveVal, pct: (debtSaveVal / inc) * 100, dot: "var(--accent)" }
      ];
      list.innerHTML = rows.map((rw) => `
        <div class="rule-item">
          <span><i class="legend-dot" style="background:${rw.dot};"></i>${rw.label}</span>
          <strong>${st.fmtRp(rw.val)} (${rw.pct.toFixed(0)}%)</strong>
        </div>
      `).join("");
    }
  };

  const syncSelectOptions = () => {
    const ws = st.getWorkspace();
    const catSel = document.getElementById("txCategory");
    const fCat = document.getElementById("filterCategory");
    const walSel = document.getElementById("txWallet");
    const fWal = document.getElementById("filterWallet");

    if (catSel && catSel.options.length !== cfg.CATEGORIES.length) {
      catSel.innerHTML = cfg.CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
      fCat.innerHTML = '<option value="all">Semua Kategori</option>' + cfg.CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
    }
    if (walSel) {
      const prevW = walSel.value;
      const prevFW = fWal.value || "all";
      walSel.innerHTML = ws.wallets.map((w) => `<option value="${st.escHtml(w.id)}">${st.escHtml(w.name)}</option>`).join("");
      fWal.innerHTML = '<option value="all">Semua Dompet</option>' + ws.wallets.map((w) => `<option value="${st.escHtml(w.id)}">${st.escHtml(w.name)}</option>`).join("");
      if (prevW) walSel.value = prevW;
      fWal.value = prevFW;
    }
  };

  const renderLedger = () => {
    const ws = st.getWorkspace();
    const tbody = document.getElementById("txTableBody");
    if (!tbody) return;

    const q = (document.getElementById("filterSearch")?.value || "").trim().toLowerCase();
    const fType = document.getElementById("filterType")?.value || "all";
    const fCat = document.getElementById("filterCategory")?.value || "all";
    const fWal = document.getElementById("filterWallet")?.value || "all";

    const filtered = [...ws.transactions]
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
      .filter((tx) => {
        if (fType !== "all" && tx.type !== fType) return false;
        if (fCat !== "all" && tx.categoryId !== fCat) return false;
        if (fWal !== "all" && tx.walletId !== fWal && tx.toWalletId !== fWal) return false;
        if (q && !`${tx.title} ${tx.date}`.toLowerCase().includes(q)) return false;
        return true;
      });

    document.getElementById("txCountBadge").textContent = `${filtered.length} transaksi`;
    tbody.textContent = "";

    filtered.forEach((tx) => {
      const cat = cfg.CATEGORIES.find((c) => c.id === tx.categoryId)?.name || tx.categoryId;
      const wal = ws.wallets.find((w) => w.id === tx.walletId)?.name || "Dompet";
      const toWal = tx.toWalletId ? ws.wallets.find((w) => w.id === tx.toWalletId)?.name : null;
      const sign = tx.type === "income" ? "+" : tx.type === "transfer" ? "->" : "-";
      const cls = tx.type === "income" ? "amt-in" : tx.type === "transfer" ? "amt-trf" : "amt-out";

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="mono">${st.escHtml(tx.date)}</td>
        <td><strong>${st.escHtml(tx.title)}</strong></td>
        <td><span class="cat-pill">${st.escHtml(cat)}</span></td>
        <td>${toWal ? `${st.escHtml(wal)} -> ${st.escHtml(toWal)}` : st.escHtml(wal)}</td>
        <td class="num ${cls}">${sign}${st.fmtRp(tx.amount)}</td>
        <td>
          <button type="button" class="btn-icon-del" aria-label="Hapus transaksi ${st.escHtml(tx.title)}">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </td>
      `;
      tr.querySelector("button")?.addEventListener("click", () => {
        ws.transactions = ws.transactions.filter((item) => item.id !== tx.id);
        st.emitChange();
        st.showToast("Transaksi dihapus dari buku mutasi.");
      });
      tbody.appendChild(tr);
    });
  };

  const addNewTransaction = (txObj) => {
    const ws = st.getWorkspace();
    if (!st.isPro() && ws.transactions.length >= 12) {
      st.openPaywall("Mode Demo dibatasi maksimal 12 transaksi. Upgrade ke Paket Pro Rp 5.000/bulan untuk mutasi tanpa batas & Cloud Sync.");
      return false;
    }
    ws.transactions.unshift({
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: txObj.date || new Date().toISOString().slice(0, 10),
      type: txObj.type || "expense",
      title: txObj.title,
      categoryId: txObj.categoryId || "makan",
      walletId: txObj.walletId || ws.wallets[0]?.id,
      toWalletId: txObj.toWalletId || undefined,
      amount: Math.round(Number(txObj.amount) || 0)
    });
    st.emitChange();
    return true;
  };

  const bindCoreEvents = () => {
    const qpInput = document.getElementById("quickParseInput");
    const qpPreview = document.getElementById("quickParsePreview");
    const qpForm = document.getElementById("quickParseForm");

    qpInput?.addEventListener("input", () => {
      const parsed = cfg.parseSmartInput(qpInput.value, st.getWorkspace().wallets);
      if (!parsed) {
        qpPreview.textContent = 'Contoh: "Kopi Kenangan 24rb qris" atau "Gaji +8.5jt bca"';
        return;
      }
      const labelType = parsed.type === "income" ? "Pemasukan (+)" : "Pengeluaran (-)";
      qpPreview.textContent = `${labelType} • ${st.fmtRp(parsed.amount)} • ${parsed.categoryName} • ${parsed.walletName}`;
    });

    qpForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const parsed = cfg.parseSmartInput(qpInput.value, st.getWorkspace().wallets);
      if (!parsed) {
        st.showToast('Sertakan angka nominal, misal: "Makan siang 32rb qris"');
        qpInput?.focus();
        return;
      }
      if (addNewTransaction(parsed)) {
        qpInput.value = "";
        qpPreview.textContent = "Tercatat otomatis ke buku mutasi & grafik!";
        st.showToast(`${parsed.title} (${st.fmtRp(parsed.amount)}) berhasil dicatat.`);
      }
    });

    const txDate = document.getElementById("txDate");
    if (txDate && !txDate.value) txDate.value = new Date().toISOString().slice(0, 10);

    document.getElementById("manualTxForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const ws = st.getWorkspace();
      const type = document.getElementById("txType").value;
      const walletId = document.getElementById("txWallet").value;
      const toWallet = type === "transfer" ? (ws.wallets.find((w) => w.id !== walletId)?.id || walletId) : undefined;
      const ok = addNewTransaction({
        date: document.getElementById("txDate").value,
        type,
        title: document.getElementById("txTitle").value.trim(),
        categoryId: type === "transfer" ? "tabungan" : document.getElementById("txCategory").value,
        walletId,
        toWalletId: toWallet,
        amount: document.getElementById("txAmount").value
      });
      if (ok) {
        document.getElementById("txTitle").value = "";
        document.getElementById("txAmount").value = "";
        st.showToast("Transaksi berhasil disimpan.");
      }
    });

    ["filterSearch", "filterType", "filterCategory", "filterWallet"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", renderLedger);
      document.getElementById(id)?.addEventListener("change", renderLedger);
    });

    const bindSetting = (id, key, min, max) => {
      const el = document.getElementById(id);
      el?.addEventListener("change", () => {
        st.getWorkspace().settings[key] = st.clamp(el.value, min, max);
        st.emitChange();
      });
    };
    bindSetting("cfgMonthlyIncome", "monthlyIncome", 500000, 1000000000);
    bindSetting("cfgPaydayDay", "paydayDay", 1, 28);
    bindSetting("cfgSafetyBuffer", "safetyBuffer", 0, 500000000);

    document.getElementById("btnExportCsv")?.addEventListener("click", () => {
      if (!st.isPro()) {
        st.openPaywall("Ekspor laporan mutasi bulanan (.CSV Excel) tersedia pada Lisensi Pro SakuRapi.");
        return;
      }
      const ws = st.getWorkspace();
      const csvCell = (val) => {
        const raw = String(val ?? "");
        const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
        return `"${safe.replace(/"/g, '""')}"`;
      };
      const lines = [
        "Tanggal,Jenis,Keterangan,Kategori,Dompet,Nominal_Rp",
        ...ws.transactions.map((t) => {
          const cat = cfg.CATEGORIES.find((c) => c.id === t.categoryId)?.name || t.categoryId;
          const wal = ws.wallets.find((w) => w.id === t.walletId)?.name || t.walletId;
          return `${csvCell(t.date)},${csvCell(t.type)},${csvCell(t.title)},${csvCell(cat)},${csvCell(wal)},${Math.round(Number(t.amount) || 0)}`;
        })
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `SakuRapi-Mutasi-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      st.showToast("File CSV mutasi keuangan berhasil diunduh.");
    });
  };

  const refreshAllViews = () => {
    const ws = st.getWorkspace();
    const an = st.computeAnalytics();
    document.getElementById("cfgMonthlyIncome").value = String(ws.settings?.monthlyIncome || 8500000);
    document.getElementById("cfgPaydayDay").value = String(ws.settings?.paydayDay || 25);
    document.getElementById("cfgSafetyBuffer").value = String(ws.settings?.safetyBuffer || 500000);
    syncSelectOptions();
    renderTopBadgesAndKpis(an);
    renderWallets(an);
    renderBurnChartAndDonut(an);
    renderLedger();
  };

  window.SAKURAPI_VIEWS = { addNewTransaction, refreshAllViews };

  document.addEventListener("DOMContentLoaded", () => {
    initTabs();
    bindCoreEvents();
    refreshAllViews();
    document.addEventListener("sakurapi:changed", refreshAllViews);
    document.addEventListener("sakurapi:sync-status", () => renderTopBadgesAndKpis(st.computeAnalytics()));
  });
})();
