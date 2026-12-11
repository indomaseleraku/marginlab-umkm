(() => {
  const CHECKOUT_KEY = "sakurapi_lynk_url_v1";
  const currencyFmt = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  });

  const SVG_CHECK = '<svg class="list-icon icon-success" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  const SVG_ALERT = '<svg class="list-icon icon-danger" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  const SVG_STAR = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

  let toastTimer;
  const showToast = (message) => {
    const toast = document.getElementById("toastRegion");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 3400);
  };

  const isTrustedCheckoutUrl = (raw) => {
    try {
      const u = new URL(raw);
      return u.protocol === "https:" && /(^|\.)(lynk\.id|lynkid\.com)$/i.test(u.hostname);
    } catch {
      return false;
    }
  };

  const resolveCheckoutUrl = () => {
    const params = new URLSearchParams(window.location.search);
    const queryUrl = (params.get("lynk") || "").trim();
    if (queryUrl && isTrustedCheckoutUrl(queryUrl)) {
      try { localStorage.setItem(CHECKOUT_KEY, queryUrl); } catch { /* ignore */ }
      return queryUrl;
    }
    try {
      const saved = localStorage.getItem(CHECKOUT_KEY);
      if (saved && isTrustedCheckoutUrl(saved)) return saved;
    } catch { /* ignore */ }
    return window.SAKURAPI_DATA.product.defaultCheckoutUrl;
  };

  const syncCheckoutLinks = (url) => {
    document.querySelectorAll("[data-checkout-link]").forEach((anchor) => {
      anchor.setAttribute("href", url);
    });
    const urlDisplay = document.getElementById("activeCheckoutUrlText");
    if (urlDisplay) urlDisplay.textContent = url;
  };

  /* modern-web-guidance: animate-to-from-top-layer exit fallback */
  let supportsDisplayTransition;
  const canTransitionDisplay = () => {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  };

  const supportsTopLayerExit = () =>
    Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay());

  const closeTopLayer = async (dialog) => {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 400))
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }
    dialog.close();
  };

  /* modern-web-guidance: light-dismiss-a-dialog fallback + cancel exit sync */
  const setupDialog = (dialog) => {
    if (!dialog) return;
    dialog.addEventListener("cancel", (event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        closeTopLayer(dialog);
      }
    });
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      dialog.addEventListener("click", (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) closeTopLayer(dialog);
      });
    }
  };

  /* modern-web-guidance: tabs (selection follows focus + hidden="until-found" + beforematch) */
  const initHeroTabs = () => {
    const tablist = document.getElementById("heroTablist");
    if (!tablist) return;
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const panels = [...document.querySelectorAll('#heroShowcase [role="tabpanel"]')];

    const activateTab = (selectedTab, focusTab = false) => {
      tabs.forEach((tab) => {
        const isActive = tab === selectedTab;
        tab.setAttribute("aria-selected", String(isActive));
        tab.setAttribute("tabindex", isActive ? "0" : "-1");
        tab.toggleAttribute("focusgroupstart", isActive);
      });
      panels.forEach((panel) => {
        const matches = panel.getAttribute("aria-labelledby") === selectedTab.id;
        if (matches) {
          panel.removeAttribute("hidden");
          panel.setAttribute("tabindex", "0");
        } else {
          panel.setAttribute("hidden", "until-found");
          panel.removeAttribute("tabindex");
        }
      });
      selectedTab.scrollIntoView({ block: "nearest", inline: "nearest" });
      if (focusTab) selectedTab.focus();
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activateTab(tab));
      tab.addEventListener("keydown", (e) => {
        let nextIdx = idx;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;
        else return;
        e.preventDefault();
        activateTab(tabs[nextIdx], true);
      });
    });

    panels.forEach((panel) => {
      panel.addEventListener("beforematch", () => {
        const matchingTab = tabs.find((t) => t.id === panel.getAttribute("aria-labelledby"));
        if (matchingTab) activateTab(matchingTab);
      });
    });
  };

  /* modern-web-guidance: validate-input-after-interaction ARIA sync & fallback */
  const setupAccessibleValidation = (form) => {
    if (!form) return;
    const announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.className = "visually-hidden";
    document.body.appendChild(announcer);

    const dirtyState = new WeakMap();
    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
    let announceTimer;

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const syncField = (el, announce = false) => {
      if (!el.matches?.("input, select, textarea")) return;
      const invalid = supportsUserInvalid
        ? el.matches(":user-invalid")
        : Boolean(dirtyState.get(el)?.hasBlurred && !el.validity.valid);

      if (!supportsUserInvalid) el.classList.toggle("user-invalid-fallback", invalid);
      el.setAttribute("aria-invalid", invalid ? "true" : "false");
      linkError(el, invalid);

      if (invalid && announce && el.dataset.error) {
        const errEl = document.getElementById(el.dataset.error);
        if (errEl) {
          clearTimeout(announceTimer);
          announcer.textContent = "";
          announceTimer = setTimeout(() => {
            announcer.textContent = errEl.textContent.trim();
          }, 400);
        }
      }
    };

    form.querySelectorAll("input, select, textarea").forEach((el) => el.setAttribute("aria-invalid", "false"));
    form.addEventListener("blur", (e) => {
      const st = dirtyState.get(e.target) || { interacted: false, hasBlurred: false };
      st.hasBlurred = true;
      dirtyState.set(e.target, st);
      syncField(e.target, true);
    }, true);
    form.addEventListener("input", (e) => {
      const st = dirtyState.get(e.target) || { interacted: false, hasBlurred: false };
      st.interacted = true;
      dirtyState.set(e.target, st);
      syncField(e.target, false);
    });
    form.addEventListener("invalid", (e) => {
      dirtyState.set(e.target, { interacted: true, hasBlurred: true });
      syncField(e.target, false);
    }, true);
  };

  const attachImageFallbacks = () => {
    const fallbackSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23181A20'/%3E%3Ccircle cx='40' cy='31' r='13' fill='%2310B981' opacity='0.5'/%3E%3Cpath d='M18 68c4-13 14-20 22-20s18 7 22 20' fill='%2310B981' opacity='0.35'/%3E%3C/svg%3E";
    document.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => {
        if (img.dataset.fallbackApplied) return;
        img.dataset.fallbackApplied = "1";
        img.src = fallbackSvg;
      });
    });
  };

  const renderContent = () => {
    const data = window.SAKURAPI_DATA;
    if (!data) return;

    const painList = document.getElementById("painList");
    if (painList) painList.innerHTML = data.painPoints.map((t) => `<li>${SVG_ALERT}<span>${t}</span></li>`).join("");

    const gainList = document.getElementById("gainList");
    if (gainList) gainList.innerHTML = data.gainPoints.map((t) => `<li>${SVG_CHECK}<span>${t}</span></li>`).join("");

    const compBody = document.getElementById("comparisonBody");
    if (compBody) {
      compBody.innerHTML = data.comparisonRows
        .map((r) => `<tr><th scope="row">${r.aspect}</th><td>${r.manual}</td><td><strong>${r.sakurapi}</strong></td><td>${r.impact}</td></tr>`)
        .join("");
    }

    const modGrid = document.getElementById("modulesGrid");
    const previewDialog = document.getElementById("previewDialog");
    if (modGrid) {
      modGrid.innerHTML = data.modules
        .map((mod) => `
          <article class="module-card reveal-on-scroll ${mod.bentoClass || ""}">
            <div>
              <span class="badge-format">${mod.format}</span>
              <h3>${mod.title}</h3>
              <p>${mod.summary}</p>
              <ul class="list-clean">
                ${mod.bullets.map((b) => `<li>${SVG_CHECK}<span>${b}</span></li>`).join("")}
              </ul>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-preview-id="${mod.id}">
              Lihat Cuplikan Isi
            </button>
          </article>
        `)
        .join("");

      modGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-preview-id]");
        if (!btn || !previewDialog) return;
        const mod = data.modules.find((m) => m.id === btn.dataset.previewId);
        if (!mod) return;
        document.getElementById("previewTitle").textContent = mod.previewTitle;
        document.getElementById("previewRows").innerHTML = mod.previewRows
          .map(([k, v]) => `<div class="mockup-row"><span>${k}</span><strong class="mono">${v}</strong></div>`)
          .join("");
        previewDialog.showModal();
      });
    }

    const proofGrid = document.getElementById("proofGrid");
    if (proofGrid) {
      const fiveStars = SVG_STAR.repeat(5);
      proofGrid.innerHTML = data.testimonials
        .map((t) => `
          <article class="quote-card reveal-on-scroll">
            <div class="quote-top">
              <div class="stars-row" aria-label="Rating 5 dari 5 bintang">${fiveStars}</div>
              <span class="impact-pill">${t.impact}</span>
            </div>
            <blockquote>"${t.quote}"</blockquote>
            <div class="quote-author">
              <img src="${t.avatar}" alt="Foto ${t.author}" loading="lazy" width="40" height="40">
              <div class="quote-meta">
                <strong>${t.author}</strong>
                <span>${t.business}</span>
              </div>
            </div>
          </article>
        `)
        .join("");
    }

    const payPills = document.getElementById("paymentPills");
    if (payPills) payPills.innerHTML = data.paymentChannels.map((c) => `<span class="payment-pill">${c}</span>`).join("");

    const faqList = document.getElementById("faqList");
    if (faqList) {
      faqList.innerHTML = data.faqs
        .map((item, idx) => `<details class="faq-item"${idx === 0 ? " open" : ""}><summary>${item.q}</summary><p>${item.a}</p></details>`)
        .join("");
    }
  };

  const initApp = () => {
    renderContent();
    attachImageFallbacks();
    initHeroTabs();

    syncCheckoutLinks(resolveCheckoutUrl());

    const previewDialog = document.getElementById("previewDialog");
    const checkoutDialog = document.getElementById("checkoutDialog");
    const configDialog = document.getElementById("configCheckoutDialog");
    [previewDialog, checkoutDialog, configDialog].forEach(setupDialog);

    document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
      btn.addEventListener("click", () => closeTopLayer(btn.closest("dialog")));
    });

    document.querySelectorAll("[data-open-checkout]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (checkoutDialog) checkoutDialog.showModal();
      });
    });

    const checkoutForm = document.getElementById("checkoutForm");
    setupAccessibleValidation(checkoutForm);
    if (checkoutForm) {
      checkoutForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!checkoutForm.checkValidity()) {
          checkoutForm.querySelector(":invalid")?.focus();
          return;
        }
        const email = document.getElementById("buyerEmail").value.trim();
        const target = resolveCheckoutUrl();
        const finalUrl = target.includes("?")
          ? `${target}&email=${encodeURIComponent(email)}`
          : `${target}?email=${encodeURIComponent(email)}`;
        showToast(`Mengarahkan ke checkout resmi Lynk.id (${currencyFmt.format(window.SAKURAPI_DATA.product.promoPrice)}/bln)...`);
        window.open(finalUrl, "_blank", "noopener,noreferrer");
        closeTopLayer(checkoutDialog);
      });
    }

    const openConfigBtn = document.getElementById("openConfigCheckout");
    const configForm = document.getElementById("configCheckoutForm");
    const configInput = document.getElementById("checkoutUrlInput");
    setupAccessibleValidation(configForm);

    if (openConfigBtn && configDialog && configInput) {
      openConfigBtn.addEventListener("click", () => {
        configInput.value = resolveCheckoutUrl();
        configDialog.showModal();
      });
    }

    if (configForm && configInput) {
      configForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!configForm.checkValidity()) {
          configForm.querySelector(":invalid")?.focus();
          return;
        }
        const cleanUrl = configInput.value.trim();
        if (!isTrustedCheckoutUrl(cleanUrl)) {
          configInput.setAttribute("aria-invalid", "true");
          configInput.focus();
          return;
        }
        try { localStorage.setItem(CHECKOUT_KEY, cleanUrl); } catch { /* ignore */ }
        syncCheckoutLinks(cleanUrl);
        closeTopLayer(configDialog);
        showToast("Tautan Checkout Lynk.id berhasil diperbarui.");
      });
    }

    const navToggle = document.getElementById("navToggle");
    const navLinks = document.getElementById("navLinks");
    if (navToggle && navLinks) {
      navToggle.addEventListener("click", () => {
        const expanded = navLinks.classList.toggle("open");
        navToggle.setAttribute("aria-expanded", String(expanded));
      });
      navLinks.addEventListener("click", (e) => {
        if (e.target.tagName === "A") {
          navLinks.classList.remove("open");
          navToggle.setAttribute("aria-expanded", "false");
        }
      });
    }
  };

  document.addEventListener("DOMContentLoaded", initApp);
})();
