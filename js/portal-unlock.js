(() => {
  const SUPABASE_URL = "https://qrrdfbdzcozjdaysfimi.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFycmRmYmR6Y296amRheXNmaW1pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMDgwMjgsImV4cCI6MjEwNjc4NDAyOH0.gE9hqWfJ2jz56q-_3OMWCbKuRSto28OzcooD8jsb_MA";
  const SESSION_KEY = "sakurapi_cloud_session_v4";

  let activeSession = null;

  const callRpc = async (fnName, payload) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) {
        const err = new Error(data?.error || data?.message || data?.error_description || `Gangguan server (${res.status})`);
        err.requireOtp = Boolean(data?.requireOtp);
        throw err;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  };

  const requestEmailOtp = async (email, purpose = "claim") => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ email, purpose }),
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) {
        const err = new Error(data?.error || data?.message || `Gagal mengirim OTP (${res.status})`);
        err.retryAfterSec = Number(data?.retryAfterSec || 0);
        throw err;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  };

  const loadSession = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (raw?.token && raw?.account?.email) return raw;
    } catch { /* ignore */ }
    return null;
  };

  const saveSession = (sess) => {
    activeSession = sess;
    try {
      if (sess) localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
      else localStorage.removeItem(SESSION_KEY);
    } catch { /* ignore */ }
  };

  const showUnlocked = (sess) => {
    const gate = document.getElementById("portalGateCard");
    const unlocked = document.getElementById("portalUnlockedArea");
    const emailEl = document.getElementById("portalMemberEmail");
    const codeEl = document.getElementById("activeLicenseCode");
    if (gate) gate.hidden = true;
    if (unlocked) unlocked.hidden = false;
    if (emailEl) emailEl.textContent = `${sess.account.fullName} (${sess.account.email})`;
    if (codeEl) codeEl.textContent = sess.account.licenseCode || "PRO-TERVERIFIKASI";
  };

  const showGate = (message = "") => {
    const gate = document.getElementById("portalGateCard");
    const unlocked = document.getElementById("portalUnlockedArea");
    const statusEl = document.getElementById("portalGateStatus");
    if (gate) gate.hidden = false;
    if (unlocked) unlocked.hidden = true;
    if (statusEl && message) statusEl.textContent = message;
  };

  const triggerBase64Download = (filename, mimeType, b64) => {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType || "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const verifyExistingSession = async () => {
    const stored = loadSession();
    if (!stored?.token) {
      showGate();
      return;
    }
    try {
      const res = await callRpc("fin_pull_workspace", { p_token: stored.token });
      if (res?.account?.planTier === "pro") {
        const refreshed = { token: stored.token, account: res.account };
        saveSession(refreshed);
        showUnlocked(refreshed);
      } else {
        showGate("Akun Anda saat ini masih berstatus Demo. Selesaikan pembayaran Lynk.id lalu verifikasi email di atas.");
      }
    } catch {
      saveSession(null);
      showGate("Sesi sebelumnya berakhir. Silakan verifikasi ulang dengan email checkout Lynk.id dan kata sandi Anda.");
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const queryEmail = params.get("email") || params.get("customerEmail");
    const emailInput = document.getElementById("portalEmail");
    if (queryEmail && emailInput) emailInput.value = queryEmail.trim();

    verifyExistingSession();

    const claimForm = document.getElementById("portalClaimForm");
    const claimBtn = document.getElementById("portalClaimBtn");
    const sendOtpBtn = document.getElementById("portalSendOtpBtn");
    const otpInput = document.getElementById("portalOtpCode");
    const statusEl = document.getElementById("portalGateStatus");
    let otpTimerId = null;

    const startOtpCooldown = (seconds) => {
      if (!sendOtpBtn) return;
      if (otpTimerId) clearInterval(otpTimerId);
      let remaining = Math.max(1, Math.round(seconds));
      sendOtpBtn.disabled = true;
      sendOtpBtn.textContent = `Kirim ulang (${remaining}d)`;
      otpTimerId = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearInterval(otpTimerId);
          otpTimerId = null;
          sendOtpBtn.disabled = false;
          sendOtpBtn.textContent = "Kirim Kode OTP";
        } else {
          sendOtpBtn.textContent = `Kirim ulang (${remaining}d)`;
        }
      }, 1000);
    };

    otpInput?.addEventListener("input", () => {
      otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 6);
    });

    sendOtpBtn?.addEventListener("click", async () => {
      const email = (document.getElementById("portalEmail")?.value || "").trim().toLowerCase();
      if (!email || !email.includes("@")) {
        if (statusEl) statusEl.textContent = "Masukkan alamat email checkout Lynk.id yang valid sebelum meminta kode OTP.";
        document.getElementById("portalEmail")?.focus();
        return;
      }
      sendOtpBtn.disabled = true;
      sendOtpBtn.textContent = "Mengirim OTP...";
      if (statusEl) statusEl.textContent = "Mengirim kode OTP 6 digit ke email Anda melalui server resmi SakuRapi...";
      try {
        const res = await requestEmailOtp(email, "claim");
        if (statusEl) statusEl.textContent = res.message || "Kode OTP 6 digit telah dikirim. Cek Inbox atau folder Spam.";
        startOtpCooldown(45);
        otpInput?.focus();
      } catch (err) {
        if (statusEl) statusEl.textContent = err.message || "Gagal mengirim kode OTP.";
        if (err.retryAfterSec > 0) {
          startOtpCooldown(err.retryAfterSec);
        } else {
          sendOtpBtn.disabled = false;
          sendOtpBtn.textContent = "Kirim Kode OTP";
        }
      }
    });

    claimForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = (document.getElementById("portalEmail")?.value || "").trim().toLowerCase();
      const fullName = (document.getElementById("portalFullName")?.value || "").trim();
      const password = document.getElementById("portalPassword")?.value || "";
      const otpCode = (otpInput?.value || "").replace(/\D/g, "").slice(0, 6);

      if (!email || !email.includes("@")) {
        if (statusEl) statusEl.textContent = "Masukkan alamat email checkout Lynk.id yang valid.";
        return;
      }
      if (password.length < 6) {
        if (statusEl) statusEl.textContent = "Kata sandi minimal 6 karakter.";
        return;
      }
      if (otpCode && otpCode.length !== 6) {
        if (statusEl) statusEl.textContent = "Kode OTP harus tepat 6 digit angka (atau kosongkan jika akun sudah terdaftar).";
        otpInput?.focus();
        return;
      }

      const origText = claimBtn?.textContent || "";
      if (claimBtn) {
        claimBtn.disabled = true;
        claimBtn.textContent = "Memverifikasi pembayaran Lynk.id di Cloud...";
      }
      if (statusEl) statusEl.textContent = "Memeriksa catatan pembayaran lunas Lynk.id di database Supabase...";

      try {
        const res = await callRpc("fin_claim_mayar_access", {
          p_email: email,
          p_password: password,
          p_full_name: fullName || null,
          p_otp_code: otpCode || null
        });
        if (res?.ok && res.token && res.account?.planTier === "pro") {
          const sess = { token: res.token, account: res.account };
          saveSession(sess);
          showUnlocked(sess);
          const dlStatus = document.getElementById("portalDownloadStatus");
          if (dlStatus) {
            dlStatus.textContent = res.createdNew
              ? `Akun Cloud Pro berhasil dibuat & diaktifkan otomatis (${res.account.licenseCode}).`
              : `Selamat datang kembali, ${res.account.fullName}! Lisensi Pro terverifikasi.`;
          }
        } else {
          if (statusEl) statusEl.textContent = "Pembayaran lunas Lynk.id belum ditemukan untuk email ini.";
        }
      } catch (err) {
        if (statusEl) statusEl.textContent = err.message || "Gagal memverifikasi pembayaran Lynk.id.";
        if (err.requireOtp) otpInput?.focus();
      } finally {
        if (claimBtn) {
          claimBtn.disabled = false;
          claimBtn.textContent = origText;
        }
      }
    });

    document.querySelectorAll("[data-dl-slug]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const dlStatus = document.getElementById("portalDownloadStatus");
        if (!activeSession?.token) {
          showGate("Silakan verifikasi akun Pro Anda terlebih dahulu untuk mengunduh file bonus.");
          return;
        }
        const slug = btn.dataset.dlSlug;
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Menyiapkan unduhan aman...";
        if (dlStatus) dlStatus.textContent = "Memverifikasi sesi Pro & mengambil file dari server terenkripsi...";
        try {
          const res = await callRpc("fin_get_deliverable", {
            p_token: activeSession.token,
            p_slug: slug
          });
          triggerBase64Download(res.filename, res.mimeType, res.contentB64);
          if (dlStatus) dlStatus.textContent = `Berhasil mengunduh ${res.filename}.`;
        } catch (err) {
          if (dlStatus) dlStatus.textContent = err.message || "Gagal mengunduh file bonus.";
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      });
    });

    document.getElementById("portalLogoutBtn")?.addEventListener("click", async () => {
      const tok = activeSession?.token || loadSession()?.token;
      if (tok) {
        await callRpc("fin_logout_session", { p_token: tok }).catch(() => {});
      }
      saveSession(null);
      showGate("Anda telah keluar dan sesi Cloud dicabut di server.");
    });
  });
})();
