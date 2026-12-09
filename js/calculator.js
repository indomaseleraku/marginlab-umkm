(() => {
  const STORAGE_KEY = "sakurapi_salary_sim_v4";
  const currencyFmt = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  });

  const clampNum = (raw, min = 0, max = Number.MAX_SAFE_INTEGER) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return min;
    return Math.min(max, Math.max(min, parsed));
  };

  const formatRupiah = (value) => currencyFmt.format(Math.round(value));

  const initCalculator = () => {
    const data = window.SAKURAPI_DATA;
    if (!data || !Array.isArray(data.calculatorPresets)) return;

    const presetRow = document.getElementById("calcPresets");
    const inputs = {
      name: document.getElementById("calcName"),
      income: document.getElementById("calcIncome"),
      fixedNeeds: document.getElementById("calcFixedNeeds"),
      dailyWants: document.getElementById("calcDailyWants"),
      debtBills: document.getElementById("calcDebtBills"),
      daysLeft: document.getElementById("calcDaysLeft")
    };
    const outputs = {
      status: document.getElementById("simStatusBadge"),
      totalOut: document.getElementById("outTotalSpend"),
      safeDaily: document.getElementById("outSafeDaily"),
      dsrRatio: document.getElementById("outDsrRatio"),
      monthlyLeft: document.getElementById("outMonthlyLeft"),
      annualSaved: document.getElementById("outAnnualSaved"),
      saveSubtext: document.getElementById("outSaveSubtext"),
      barNeeds: document.getElementById("barNeeds"),
      barWants: document.getElementById("barWants"),
      barDebt: document.getElementById("barDebt"),
      barSave: document.getElementById("barSave"),
      lblNeedsPct: document.getElementById("lblNeedsPct"),
      lblWantsPct: document.getElementById("lblWantsPct"),
      lblDebtPct: document.getElementById("lblDebtPct"),
      lblSavePct: document.getElementById("lblSavePct")
    };

    if (!presetRow || !inputs.income || !outputs.totalOut) return;

    const renderPresets = (activeId) => {
      presetRow.textContent = "";
      data.calculatorPresets.forEach((preset) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "preset-btn";
        btn.textContent = preset.label;
        btn.dataset.presetId = preset.id;
        btn.setAttribute("aria-pressed", preset.id === activeId ? "true" : "false");
        btn.addEventListener("click", () => {
          applyState({
            presetId: preset.id,
            name: preset.label,
            income: preset.income,
            fixedNeeds: preset.fixedNeeds,
            dailyWants: preset.dailyWants,
            debtBills: preset.debtBills,
            daysLeft: preset.daysLeft
          });
        });
        presetRow.appendChild(btn);
      });
    };

    const readStateFromInputs = () => ({
      presetId: "custom",
      name: (inputs.name.value || "Simulasi Gaji Bulanan").trim(),
      income: clampNum(inputs.income.value, 0, 500000000),
      fixedNeeds: clampNum(inputs.fixedNeeds.value, 0, 500000000),
      dailyWants: clampNum(inputs.dailyWants.value, 0, 500000000),
      debtBills: clampNum(inputs.debtBills.value, 0, 500000000),
      daysLeft: clampNum(inputs.daysLeft.value, 1, 31)
    });

    const calculate = (state) => {
      const inc = Math.max(1, state.income);
      const totalSpend = state.fixedNeeds + state.dailyWants + state.debtBills;
      const leftover = state.income - totalSpend;
      const days = Math.max(1, state.daysLeft);

      const remainingVariableBudget = Math.max(0, state.income - state.fixedNeeds - state.debtBills - (state.income * 0.15));
      const safeDaily = Math.floor(remainingVariableBudget / days);
      const dsrPct = (state.debtBills / inc) * 100;
      const savePctActual = (Math.max(0, leftover) / inc) * 100;

      // Potential annual leakage recovery: trimming 28% of impulsive daily wants + avoiding 10% PayLater fee leak
      const recoverableMonthly = Math.round(state.dailyWants * 0.28 + (dsrPct > 25 ? state.debtBills * 0.15 : 0));
      const recoverableAnnual = recoverableMonthly * 12;

      outputs.totalOut.textContent = formatRupiah(totalSpend);
      outputs.safeDaily.textContent = `${formatRupiah(safeDaily)} / hari`;
      outputs.dsrRatio.textContent = `${dsrPct.toFixed(1)}% (${dsrPct <= 30 ? "Aman <=30%" : "Rawan >30%"})`;
      outputs.monthlyLeft.textContent = `${formatRupiah(leftover)} (${savePctActual.toFixed(1)}%)`;
      outputs.annualSaved.textContent = `+${formatRupiah(recoverableAnnual)} / tahun`;
      outputs.saveSubtext.textContent = `Dengan rem bocor halus ${formatRupiah(recoverableMonthly)}/bln lewat amplop SakuRapi`;

      const base = Math.max(inc, totalSpend, 1);
      const pNeeds = Math.min(100, Math.round((state.fixedNeeds / base) * 100));
      const pWants = Math.min(100 - pNeeds, Math.round((state.dailyWants / base) * 100));
      const pDebt = Math.min(100 - pNeeds - pWants, Math.round((state.debtBills / base) * 100));
      const pSave = Math.max(0, 100 - pNeeds - pWants - pDebt);

      if (outputs.barNeeds) outputs.barNeeds.style.width = `${pNeeds}%`;
      if (outputs.barWants) outputs.barWants.style.width = `${pWants}%`;
      if (outputs.barDebt) outputs.barDebt.style.width = `${pDebt}%`;
      if (outputs.barSave) outputs.barSave.style.width = `${pSave}%`;

      if (outputs.lblNeedsPct) outputs.lblNeedsPct.textContent = `${pNeeds}%`;
      if (outputs.lblWantsPct) outputs.lblWantsPct.textContent = `${pWants}%`;
      if (outputs.lblDebtPct) outputs.lblDebtPct.textContent = `${pDebt}%`;
      if (outputs.lblSavePct) outputs.lblSavePct.textContent = `${pSave}%`;

      outputs.status.className = "sim-status";
      if (leftover < 0) {
        outputs.status.classList.add("danger");
        outputs.status.textContent = `BAHAYA DEFISIT: MINUS ${formatRupiah(Math.abs(leftover))}/BLN`;
      } else if (dsrPct > 30 || savePctActual < 15) {
        outputs.status.classList.add("warn");
        outputs.status.textContent = `RAWAN BOCOR TANGGAL TUA (TABUNGAN ${savePctActual.toFixed(0)}%)`;
      } else {
        outputs.status.classList.add("healthy");
        outputs.status.textContent = `STRUKTUR GAJI SEHAT (SURPLUS ${savePctActual.toFixed(0)}%)`;
      }

      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
    };

    const applyState = (state) => {
      inputs.name.value = state.name;
      inputs.income.value = String(state.income);
      inputs.fixedNeeds.value = String(state.fixedNeeds);
      inputs.dailyWants.value = String(state.dailyWants);
      inputs.debtBills.value = String(state.debtBills);
      inputs.daysLeft.value = String(state.daysLeft);
      renderPresets(state.presetId);
      calculate(state);
    };

    Object.values(inputs).forEach((el) => {
      el.addEventListener("input", () => {
        const state = readStateFromInputs();
        renderPresets("custom");
        calculate(state);
      });
    });

    let initialState = null;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved.income === "number") initialState = saved;
    } catch {
      initialState = null;
    }

    if (!initialState) {
      const second = data.calculatorPresets[1] || data.calculatorPresets[0];
      initialState = {
        presetId: second.id,
        name: second.label,
        income: second.income,
        fixedNeeds: second.fixedNeeds,
        dailyWants: second.dailyWants,
        debtBills: second.debtBills,
        daysLeft: second.daysLeft
      };
    }
    applyState(initialState);
  };

  document.addEventListener("DOMContentLoaded", initCalculator);
})();
