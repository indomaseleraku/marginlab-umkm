(() => {
  const cfg = window.SAKURAPI_CONFIG;
  const st = window.SAKURAPI_STATE;

  let authMode = "login"; // "login" | "register"
  let deferredInstallPrompt = null;

  const syncCloudModalState = () => {
    const sess = st.getCloudSession();
    const loggedPanel = document.getElementById("cloudLoggedInPanel");
    const guestPanel = document.getElementById("cloudGuestPanel");
    if (!loggedPanel || !guestPanel) return;

    if (sess?.account) {
      loggedPanel.hidden = false;
      guestPanel.hidden = true;
      document.getElementById("cloudUserEmail").textContent = `${sess.account.fullName} (${sess.account.email})`;
      document.getElementById("cloudUserTier").textContent = sess.account.planTier === "pro"
        ? `PRO BULANAN AKTIF (${sess.account.licenseCode || "AKTIF"})`
        : "AKUN CLOUD STANDAR";
    } else {
      loggedPanel.hidden = true;
      guestPanel.hidden = false;
    }
  };

  const switchAuthTab = (mode) => {
    authMode = mode;
    const isReg = mode === "register";
    document.getElementById("tabAuthLogin")?.setAttribute("aria-pressed", String(!isReg));
    document.getElementById("tabAuthRegister")?.setAttribute("aria-pressed", String(isReg));
    document.getElementById("authNameWrap").hidden = !isReg;
    document.getElementById("authLicenseWrap").hidden = !isReg;
    document.getElementById("authSubmitBtn").textContent = isReg
      ? "Buat Akun Cloud & Simpan Data"
      : "Masuk & Muat Data Cloud";
  };

  const initPwaAndServiceWorker = () => {
    if ("serviceWorker" in navigator && /^https?:/i.test(window.location.protocol)) {
      navigator.serviceWorker.register("sw.js").catch(() => { /* ignore local dev */ });
    }
    const installBtn = document.getElementById("btnInstallPwa");
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn) installBtn.hidden = false;
    });
    installBtn?.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(() => null);
      deferredInstallPrompt = null;
      installBtn.hidden = true;
    });
  };

  const initThemeToggle = () => {
    const btn = document.getElementById("btnToggleTheme");
    const label = document.getElementById("themeToggleLabel");
    const meta = document.querySelector('meta[name="color-scheme"]');

    const applyTheme = (mode, persist = false) => {
      const next = mode === "dark" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      if (meta) meta.setAttribute("content", next);
      if (label) label.textContent = next === "dark" ? "Mode Terang" : "Mode Gelap";
      if (persist) {
        try { localStorage.setItem("sakurapi_theme", next); } catch { /* ignore */ }
      }
    };

    const current = document.documentElement.dataset.theme || "light";
    applyTheme(current, false);

    btn?.addEventListener("click", () => {
      const isDark = document.documentElement.dataset.theme === "dark";
      applyTheme(isDark ? "light" : "dark", true);
    });

    window.addEventListener("storage", (ev) => {
      if (ev.key === "sakurapi_theme" && ev.newValue) applyTheme(ev.newValue, false);
    });
  };

  const initQuickChips = () => {
    const input = document.getElementById("quickParseInput");
    if (!input) return;
    document.querySelectorAll("[data-quick-sample]").forEach((chip) => {
      chip.addEventListener("click", () => {
        input.value = chip.getAttribute("data-quick-sample") || "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      });
    });
  };

  document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initQuickChips();
    initPwaAndServiceWorker();

    document.querySelectorAll("[data-close-suite-dialog]").forEach((btn) => {
      btn.addEventListener("click", () => btn.closest("dialog")?.close());
    });

    const cloudDlg = document.getElementById("cloudAuthDialog");
    document.getElementById("btnOpenCloudAuth")?.addEventListener("click", () => {
      syncCloudModalState();
      if (cloudDlg && !cloudDlg.open) cloudDlg.showModal();
    });

    document.getElementById("tabAuthLogin")?.addEventListener("click", () => switchAuthTab("login"));
    document.getElementById("tabAuthRegister")?.addEventListener("click", () => switchAuthTab("register"));

    document.getElementById("cloudAuthForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("authSubmitBtn");
      const email = document.getElementById("authEmail").value.trim();
      const password = document.getElementById("authPassword").value;
      const fullName = document.getElementById("authFullName").value.trim() || email.split("@")[0];
      const licenseCode = document.getElementById("authLicenseCode").value.trim().toUpperCase();

      btn.disabled = true;
      const origText = btn.textContent;
      btn.textContent = "Menghubungkan ke Supabase Cloud...";

      try {
        if (authMode === "register") {
          const res = await cfg.callRpc("fin_register_account", {
            p_email: email,
            p_password: password,
            p_full_name: fullName,
            p_license_code: licenseCode || null,
            p_initial_workspace: st.getWorkspace()
          });
          st.setCloudSession({ token: res.token, account: res.account });
          st.showToast(
            res.autoUnlockedByMayar
              ? `Pembayaran Lynk.id terdeteksi otomatis! Akun Pro (${res.account.licenseCode}) aktif.`
              : res.account.planTier === "pro"
                ? `Akun Cloud Pro ${res.account.email} aktif & tersinkron!`
                : `Akun ${res.account.email} terdaftar. Aktifkan Lisensi Pro untuk sinkronisasi Cloud lintas perangkat.`
          );
        } else {
          const res = await cfg.callRpc("fin_login_account", {
            p_email: email,
            p_password: password
          });
          st.setCloudSession({ token: res.token, account: res.account });
          if (res.workspace && Array.isArray(res.workspace.wallets) && res.workspace.wallets.length > 0) {
            st.replaceWorkspace({
              settings: res.workspace.settings?.monthlyIncome ? res.workspace.settings : st.getWorkspace().settings,
              wallets: res.workspace.wallets,
              budgets: res.workspace.budgets || [],
              transactions: res.workspace.transactions || [],
              bills: res.workspace.bills || [],
              goals: res.workspace.goals || []
            }, true);
          }
          st.showToast(
            res.account.planTier === "pro"
              ? `Selamat datang kembali, ${res.account.fullName}! Data Cloud Pro dimuat.`
              : `Selamat datang kembali, ${res.account.fullName}! Aktifkan Lisensi Pro untuk Cloud Sync.`
          );
        }
        syncCloudModalState();
        cloudDlg?.close();
      } catch (err) {
        st.showToast(err.message || "Gagal menghubungkan akun Cloud.");
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    });

    document.getElementById("btnForceSyncNow")?.addEventListener("click", () => st.pushToCloud(false));
    document.getElementById("btnPullCloudNow")?.addEventListener("click", () => st.pullFromCloud(false));
    document.getElementById("btnCloudLogout")?.addEventListener("click", () => {
      st.setCloudSession(null);
      syncCloudModalState();
      cloudDlg?.close();
      st.showToast("Keluar dari sesi Cloud di perangkat ini.");
    });

    document.getElementById("btnOpenLicense")?.addEventListener("click", () => {
      st.openPaywall("Masukkan Kode Lisensi Pro dari Portal Member Lynk.id untuk membuka seluruh fitur & Cloud Sync.");
    });

    const requireCloudAccountForUpgrade = (prefillEmail = "") => {
      document.getElementById("paywallDialog")?.close();
      syncCloudModalState();
      switchAuthTab("register");
      const authEmail = document.getElementById("authEmail");
      if (prefillEmail && authEmail) authEmail.value = prefillEmail;
      if (cloudDlg && !cloudDlg.open) cloudDlg.showModal();
      st.showToast("Masuk atau buat akun Cloud dengan email Lynk.id Anda terlebih dahulu agar lisensi Pro terkunci aman.");
    };

    document.getElementById("mayarVerifyForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const emailInput = document.getElementById("mayarVerifyEmail");
      const btn = document.getElementById("btnVerifyMayarEmail");
      const email = (emailInput?.value || "").trim().toLowerCase();
      if (!email || !email.includes("@")) {
        st.showToast("Masukkan alamat email checkout Lynk.id yang valid.");
        return;
      }
      const sess = st.getCloudSession();
      if (!sess?.token) {
        requireCloudAccountForUpgrade(email);
        return;
      }
      if (email !== String(sess.account?.email || "").toLowerCase()) {
        st.showToast(`Email input berbeda dari akun yang sedang login (${sess.account.email}). Masuk dengan email checkout Lynk.id tersebut.`);
        return;
      }
      const orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Memeriksa transaksi Lynk.id di Supabase...";
      try {
        const res = await cfg.callRpc("fin_check_mayar_purchase", {
          p_email: sess.account.email,
          p_token: sess.token
        });
        if (res?.paid && res.licenseCode) {
          st.setPro(res.licenseCode);
          document.getElementById("paywallDialog")?.close();
          st.showToast(`Pembayaran Lynk.id terkonfirmasi! Lisensi unik ${res.licenseCode} aktif.`);
        } else {
          st.showToast(res?.message || "Transaksi lunas belum tercatat untuk email akun ini.");
        }
      } catch (err) {
        st.showToast(err.message || "Gagal memeriksa transaksi Lynk.id.");
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });

    document.getElementById("licenseForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("licenseInput");
      const code = (input?.value || "").trim().toUpperCase();
      if (!code) return;

      const sess = st.getCloudSession();
      if (!sess?.token) {
        requireCloudAccountForUpgrade();
        return;
      }

      try {
        await cfg.callRpc("fin_activate_license", {
          p_token: sess.token,
          p_license_code: code
        });
        st.setPro(code);
        document.getElementById("paywallDialog")?.close();
        st.showToast("Paket Pro Bulanan berhasil diverifikasi & diaktifkan!");
      } catch (err) {
        st.showToast(err.message || "Kode lisensi tidak dikenali. Periksa kode unik dari pembayaran Lynk.id.");
      }
    });

    document.getElementById("btnExportJson")?.addEventListener("click", () => {
      if (!st.isPro()) {
        st.openPaywall("Backup & Restore database keuangan pribadi (.JSON) tersedia pada Lisensi Pro.");
        return;
      }
      const blob = new Blob([JSON.stringify(st.getWorkspace(), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `SakuRapi-Backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      st.showToast("File Backup JSON berhasil diunduh.");
    });

    const importFile = document.getElementById("importJsonFile");
    document.getElementById("btnImportJson")?.addEventListener("click", () => {
      if (!st.isPro()) {
        st.openPaywall("Restore backup database (.JSON) tersedia pada Lisensi Pro.");
        return;
      }
      importFile?.click();
    });
    importFile?.addEventListener("change", async () => {
      const f = importFile.files?.[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (!Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) throw new Error("Invalid");
        st.replaceWorkspace(parsed);
        st.showToast("Data keuangan berhasil dipulihkan dari file JSON.");
      } catch {
        st.showToast("Format file JSON tidak sesuai dengan SakuRapi.");
      }
      importFile.value = "";
    });

    document.getElementById("btnPrintReport")?.addEventListener("click", () => {
      if (!st.isPro()) {
        st.openPaywall("Cetak Rapor Pengeluaran & Alokasi Gaji Bulanan (PDF/Print) tersedia pada Lisensi Pro.");
        return;
      }
      window.print();
    });

    document.getElementById("btnResetDemo")?.addEventListener("click", () => {
      st.resetToSeed();
      st.showToast("Data contoh bulanan berhasil direset ke kondisi awal.");
    });

    const params = new URLSearchParams(window.location.search);
    const authParam = params.get("auth");
    const wantsAuth = authParam === "login" || authParam === "register";
    const openRequestedAuth = () => {
      switchAuthTab(authParam);
      syncCloudModalState();
      if (cloudDlg && !cloudDlg.open) cloudDlg.showModal();
      document.getElementById("authEmail")?.focus();
      params.delete("auth");
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}${window.location.hash}`;
      window.history.replaceState({}, "", nextUrl);
    };

    if (st.getCloudSession()?.token) {
      Promise.resolve(st.pullFromCloud(true)).then(() => {
        if (!st.getCloudSession()?.token && wantsAuth) openRequestedAuth();
      });
    } else if (wantsAuth) {
      openRequestedAuth();
    }
  });
})();
