(() => {
  const cfg = window.SAKURAPI_CONFIG;
  const st = window.SAKURAPI_STATE;

  const renderEnvelopes = () => {
    const grid = document.getElementById("envelopesGrid");
    if (!grid) return;
    const ws = st.getWorkspace();
    const an = st.computeAnalytics();
    const pro = st.isPro();
    grid.textContent = "";

    ws.budgets.forEach((b, idx) => {
      const cat = cfg.CATEGORIES.find((c) => c.id === b.categoryId) || { name: b.categoryId, group: "needs" };
      const limit = Math.max(1, Number(b.limit) || 0);
      const spent = an.catSpent[b.categoryId] || 0;
      const pct = (spent / limit) * 100;
      const rem = limit - spent;
      const dailyAllowance = Math.max(0, Math.floor(rem / an.cycle.daysRemaining));
      const lockedInDemo = !pro && idx >= 3;

      const stateCls = pct >= 100 ? "over" : pct >= 75 ? "warn" : "ok";
      const badgeCls = pct >= 100 ? "danger" : pct >= 75 ? "warn" : "healthy";
      const badgeTxt = pct >= 100 ? `OVER +${st.fmtRp(Math.abs(rem))}` : pct >= 75 ? `WASPADA ${pct.toFixed(0)}%` : `AMAN ${pct.toFixed(0)}%`;
      const barColor = pct >= 100 ? "var(--danger)" : pct >= 75 ? "var(--warning)" : "var(--accent)";

      const card = document.createElement("article");
      card.className = `env-card ${lockedInDemo ? "" : stateCls}`;

      if (lockedInDemo) {
        card.innerHTML = `
          <div class="env-top">
            <strong>${st.escHtml(cat.name)}</strong>
            <span class="sim-status warn" style="margin:0;">PRO</span>
          </div>
          <div class="hint">Amplop kategori ke-4 s.d. ke-6 &amp; pengingat batas harian terbuka penuh pada Lisensi Pro.</div>
          <button type="button" class="btn btn-secondary btn-sm btn-block">Buka Amplop Ini di Pro</button>
        `;
        card.querySelector("button")?.addEventListener("click", () => {
          st.openPaywall(`Pengaturan limit amplop "${cat.name}" & fitur auto-split 50/30/20 tersedia pada Lisensi Pro.`);
        });
      } else {
        card.innerHTML = `
          <div class="env-top">
            <strong>${st.escHtml(cat.name)}</strong>
            <span class="sim-status ${badgeCls}" style="margin:0;">${badgeTxt}</span>
          </div>
          <div class="env-nums">
            <strong>${st.fmtRp(spent)}</strong>
            <span class="hint">dari ${st.fmtRp(limit)}</span>
          </div>
          <div class="bar-track" style="height:10px;">
            <div class="bar-fill" style="width:${Math.min(100, pct).toFixed(1)}%; background:${barColor};"></div>
          </div>
          <div class="hint">
            ${rem >= 0
              ? `Sisa aman: <strong class="mono" style="color:var(--ink);">${st.fmtRp(rem)}</strong> (${st.fmtRp(dailyAllowance)} / hari)`
              : `Melebihi anggaran sebesar <strong class="mono" style="color:var(--danger);">${st.fmtRp(Math.abs(rem))}</strong>`}
          </div>
          <div class="env-limit-edit">
            <label>Ubah Limit:</label>
            <input type="number" min="50000" step="50000" value="${limit}" aria-label="Limit ${st.escHtml(cat.name)}">
          </div>
        `;
        const input = card.querySelector("input");
        input?.addEventListener("change", () => {
          b.limit = st.clamp(input.value, 50000, 500000000);
          st.emitChange();
          st.showToast(`Limit amplop ${cat.name} diperbarui.`);
        });
      }
      grid.appendChild(card);
    });
  };

  const renderBillsAndGoals = () => {
    const ws = st.getWorkspace();
    const an = st.computeAnalytics();
    const billsEl = document.getElementById("billsList");
    const goalsEl = document.getElementById("goalsList");
    const dsrBox = document.getElementById("dsrAlertBox");
    if (!billsEl || !goalsEl) return;

    if (dsrBox) {
      const healthyMax = an.effectiveIncome * 0.3;
      const statusMsg = an.dsrPct <= 30
        ? `Rasio Cicilan & PayLater Sehat (${an.dsrPct.toFixed(1)}% <= 30% standar OJK). Batas aman maksimal: ${st.fmtRp(healthyMax)}/bln.`
        : `PERINGATAN: Beban Cicilan/PayLater mencapai ${an.dsrPct.toFixed(1)}% dari gaji! Prioritaskan lunasi PayLater berbunga tinggi sebelum mengambil cicilan baru.`;
      dsrBox.innerHTML = `
        <small> Kesehatan Rasio Utang &amp; Cicilan Bulanan (Debt-Service Ratio)</small>
        <strong style="font-size:1.15rem; color:${an.dsrPct <= 30 ? "var(--accent)" : "var(--danger)"};">${st.fmtRp(an.monthlyDebtBills)} / bln (${an.dsrPct.toFixed(1)}%)</strong>
        <span class="hint" style="margin-top:0.25rem;">${statusMsg}</span>
      `;
    }

    billsEl.textContent = "";
    ws.bills.forEach((bill) => {
      const isPaid = bill.paidCycle === an.cycle.cycleKey;
      const item = document.createElement("div");
      item.className = "bill-item";
      item.innerHTML = `
        <div class="bill-row">
          <div>
            <strong>${st.escHtml(bill.name)}</strong>
            <span class="hint">Jatuh tempo setiap Tgl ${Math.round(st.clamp(bill.dueDay, 1, 28))} • ${bill.isDebt ? "Cicilan / PayLater" : "Tagihan Rutin"}</span>
          </div>
          <strong class="mono">${st.fmtRp(bill.amount)}</strong>
        </div>
        <div class="bill-row">
          ${isPaid
            ? '<span class="bill-paid-tag">LUNAS SIKLUS INI</span>'
            : '<button type="button" class="btn btn-primary btn-sm" data-pay-bill>Bayar &amp; Catat Mutasi</button>'}
          <button type="button" class="btn-icon-del" data-del-bill aria-label="Hapus tagihan ${st.escHtml(bill.name)}">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;
      item.querySelector("[data-pay-bill]")?.addEventListener("click", () => {
        bill.paidCycle = an.cycle.cycleKey;
        ws.transactions.unshift({
          id: `tx-bill-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          type: "expense",
          title: `Pembayaran ${bill.name}`,
          categoryId: bill.categoryId || (bill.isDebt ? "cicilan" : "hunian"),
          walletId: bill.walletId || ws.wallets[0]?.id,
          amount: Number(bill.amount) || 0
        });
        st.emitChange();
        st.showToast(`${bill.name} ditandai LUNAS dan otomatis memotong saldo dompet.`);
      });
      item.querySelector("[data-del-bill]")?.addEventListener("click", () => {
        ws.bills = ws.bills.filter((x) => x.id !== bill.id);
        st.emitChange();
      });
      billsEl.appendChild(item);
    });

    goalsEl.textContent = "";
    ws.goals.forEach((goal) => {
      const target = Math.max(1, Number(goal.targetAmount) || 1);
      const cur = Math.max(0, Number(goal.currentAmount) || 0);
      const pct = Math.min(100, (cur / target) * 100);
      const rem = Math.max(0, target - cur);
      const monthsLeft = goal.monthlyPlan > 0 ? Math.ceil(rem / goal.monthlyPlan) : 0;

      const item = document.createElement("div");
      item.className = "goal-item";
      item.innerHTML = `
        <div class="bill-row">
          <strong>${st.escHtml(goal.name)}</strong>
          <span class="mono" style="color:var(--sky); font-weight:700;">${pct.toFixed(0)}%</span>
        </div>
        <div class="env-nums">
          <strong>${st.fmtRp(cur)}</strong>
          <span class="hint">Target ${st.fmtRp(target)}</span>
        </div>
        <div class="bar-track" style="height:9px;">
          <div class="bar-fill" style="width:${pct.toFixed(1)}%; background:var(--sky);"></div>
        </div>
        <div class="bill-row">
          <span class="hint">${rem > 0 ? `Estimasi tercapai ~${monthsLeft} bln (${st.fmtRp(goal.monthlyPlan)}/bln)` : "Target Tercapai!"}</span>
          <div style="display:flex; gap:0.4rem; align-items:center;">
            <button type="button" class="btn btn-sky btn-sm" data-topup-goal>+ Tabung ${st.fmtRp(Math.min(250000, Math.max(50000, rem || 250000)))}</button>
            <button type="button" class="btn-icon-del" data-del-goal aria-label="Hapus target ${st.escHtml(goal.name)}">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>
      `;
      item.querySelector("[data-topup-goal]")?.addEventListener("click", () => {
        const step = Math.min(250000, Math.max(50000, rem || 250000));
        goal.currentAmount = cur + step;
        const srcWal = ws.wallets[0]?.id;
        const saveWal = ws.wallets.find((w) => w.type === "Tabungan")?.id || srcWal;
        ws.transactions.unshift({
          id: `tx-goal-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          type: "transfer",
          title: `Setoran Target: ${goal.name}`,
          categoryId: "tabungan",
          walletId: srcWal,
          toWalletId: saveWal,
          amount: step
        });
        st.emitChange();
        st.showToast(`+${st.fmtRp(step)} berhasil dialokasikan ke "${goal.name}".`);
      });
      item.querySelector("[data-del-goal]")?.addEventListener("click", () => {
        ws.goals = ws.goals.filter((g) => g.id !== goal.id);
        st.emitChange();
      });
      goalsEl.appendChild(item);
    });
  };

  const openEntityModal = (mode) => {
    if (!st.isPro()) {
      st.openPaywall("Menambah dompet bank/e-wallet baru, jadwal tagihan tak terbatas, dan target sinking fund tersedia di Lisensi Pro.");
      return;
    }
    const dlg = document.getElementById("entityDialog");
    const title = document.getElementById("entityDialogTitle");
    const form = document.getElementById("entityForm");
    if (!dlg || !form) return;

    if (mode === "wallet") {
      title.textContent = "Tambah Dompet / Rekening Baru";
      form.innerHTML = `
        <div class="field"><label>Nama Bank / E-Wallet</label><input type="text" name="wName" required placeholder="Contoh: Bank Jago / OVO"></div>
        <div class="field"><label>Kategori Dompet</label><select name="wType"><option>Bank</option><option>E-Wallet</option><option>Tabungan</option><option>Tunai</option></select></div>
        <div class="field"><label>Saldo Saat Ini (Rp)</label><input type="number" name="wBal" required value="500000" step="10000"></div>
        <button type="submit" class="btn btn-primary btn-block">Simpan Dompet</button>
      `;
    } else if (mode === "bill") {
      title.textContent = "Tambah Tagihan Rutin / Cicilan PayLater";
      form.innerHTML = `
        <div class="field"><label>Nama Tagihan / Cicilan</label><input type="text" name="bName" required placeholder="Contoh: Listrik PLN / Kredivo"></div>
        <div class="field"><label>Nominal per Bulan (Rp)</label><input type="number" name="bAmt" required min="10000" step="5000" placeholder="350000"></div>
        <div class="field"><label>Tanggal Jatuh Tempo (1 - 28)</label><input type="number" name="bDue" required min="1" max="28" value="10"></div>
        <div class="field"><label>Jenis Kewajiban</label><select name="bDebt"><option value="0">Tagihan Utilitas / Langganan Biasa</option><option value="1">Cicilan Utang / PayLater / Kartu Kredit</option></select></div>
        <button type="submit" class="btn btn-primary btn-block">Simpan Jadwal Tagihan</button>
      `;
    } else {
      title.textContent = "Tambah Target Tabungan / Sinking Fund";
      form.innerHTML = `
        <div class="field"><label>Nama Impian / Dana</label><input type="text" name="gName" required placeholder="Contoh: Dana Menikah / Kurban"></div>
        <div class="field"><label>Target Nominal Total (Rp)</label><input type="number" name="gTarget" required min="100000" step="100000" placeholder="10000000"></div>
        <div class="field"><label>Saldo Terkumpul Saat Ini (Rp)</label><input type="number" name="gCur" required min="0" step="50000" value="0"></div>
        <div class="field"><label>Rencana Setoran / Bulan (Rp)</label><input type="number" name="gPlan" required min="50000" step="50000" value="500000"></div>
        <button type="submit" class="btn btn-primary btn-block">Simpan Target Tabungan</button>
      `;
    }
    form.dataset.mode = mode;
    dlg.showModal();
  };

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("btnAuto503020")?.addEventListener("click", () => {
      if (!st.isPro()) {
        st.openPaywall("Pembagian amplop gaji otomatis 50/30/20 satu klik tersedia pada Lisensi Pro SakuRapi.");
        return;
      }
      const ws = st.getWorkspace();
      const inc = Math.max(1000000, Number(ws.settings?.monthlyIncome) || 8500000);
      const weights = { makan: 0.20, hunian: 0.18, transport: 0.08, keluarga: 0.06, belanja: 0.22, cicilan: 0.06 };
      ws.budgets.forEach((b) => {
        if (weights[b.categoryId]) b.limit = Math.round((inc * weights[b.categoryId]) / 10000) * 10000;
      });
      st.emitChange();
      st.showToast(`Amplop budget otomatis dikalibrasi 50/30/20 dari gaji ${st.fmtRp(inc)}.`);
    });

    document.getElementById("btnOpenAddWallet")?.addEventListener("click", () => openEntityModal("wallet"));
    document.getElementById("btnOpenAddBill")?.addEventListener("click", () => openEntityModal("bill"));
    document.getElementById("btnOpenAddGoal")?.addEventListener("click", () => openEntityModal("goal"));

    document.getElementById("entityForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const fd = new FormData(form);
      const ws = st.getWorkspace();
      const mode = form.dataset.mode;

      if (mode === "wallet") {
        const nm = String(fd.get("wName") || "").trim();
        ws.wallets.push({
          id: `w-${Date.now()}`,
          name: nm,
          type: String(fd.get("wType") || "Bank"),
          initialBalance: Number(fd.get("wBal")) || 0,
          aliases: [nm.toLowerCase().split(" ")[0]]
        });
      } else if (mode === "bill") {
        const isDebt = fd.get("bDebt") === "1";
        ws.bills.push({
          id: `b-${Date.now()}`,
          name: String(fd.get("bName") || "").trim(),
          amount: Number(fd.get("bAmt")) || 0,
          dueDay: st.clamp(fd.get("bDue"), 1, 28),
          categoryId: isDebt ? "cicilan" : "hunian",
          walletId: ws.wallets[0]?.id,
          isDebt,
          paidCycle: ""
        });
      } else {
        ws.goals.push({
          id: `g-${Date.now()}`,
          name: String(fd.get("gName") || "").trim(),
          targetAmount: Number(fd.get("gTarget")) || 1000000,
          currentAmount: Number(fd.get("gCur")) || 0,
          monthlyPlan: Number(fd.get("gPlan")) || 500000
        });
      }
      st.emitChange();
      document.getElementById("entityDialog")?.close();
      st.showToast("Data baru berhasil ditambahkan & tersimpan.");
    });

    renderEnvelopes();
    renderBillsAndGoals();
    document.addEventListener("sakurapi:changed", () => {
      renderEnvelopes();
      renderBillsAndGoals();
    });
  });
})();
