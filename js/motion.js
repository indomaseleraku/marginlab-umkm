/* SakuRapi Cloud OS v4.2 — Compositor Motion, Live Hero Typing Demo & Scroll Reveal */
(() => {
  const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const initHeaderScroll = () => {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  };

  const initScrollReveal = () => {
    const items = [...document.querySelectorAll(".reveal-on-scroll")];
    if (!items.length || prefersReduced() || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("js-motion");

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

    items.forEach((el, idx) => {
      const siblingIdx = el.parentElement ? [...el.parentElement.children].indexOf(el) : idx;
      el.style.setProperty("--reveal-delay", `${Math.min(siblingIdx * 70, 240)}ms`);
      io.observe(el);
    });
  };

  const initHeroLiveTyping = () => {
    const textEl = document.getElementById("heroTypingText");
    const chipEl = document.getElementById("heroParsedChip");
    const safeEl = document.getElementById("heroSafeVal");
    const pauseBtn = document.getElementById("btnPauseHeroMotion");
    if (!textEl || !chipEl) return;

    const samples = [
      { text: '"Kopi Kenangan 24rb qris"', chip: "Makan & Ngopi • -Rp 24.000", safe: "Rp 142.000" },
      { text: '"Bensin Pertamax 55k bca"', chip: "Transport • -Rp 55.000", safe: "Rp 138.500" },
      { text: '"Bonus Proyek +1.5jt bca"', chip: "Pemasukan • +Rp 1.500.000", safe: "Rp 232.000" },
      { text: '"Tagihan WiFi 285rb bca"', chip: "Hunian & WiFi • -Rp 285.000", safe: "Rp 124.000" }
    ];

    let paused = prefersReduced();
    let sampleIdx = 0;
    let charIdx = samples[0].text.length;
    let deleting = false;
    let timer = null;

    const showcase = document.getElementById("heroShowcase");
    const updateBtn = () => {
      if (showcase) showcase.classList.toggle("is-motion-paused", paused);
      if (!pauseBtn) return;
      pauseBtn.textContent = paused ? "Putar" : "Jeda";
      pauseBtn.setAttribute("aria-label", paused ? "Putar simulasi ketik otomatis" : "Jeda simulasi ketik otomatis");
    };

    const applySample = (s, fullText) => {
      textEl.textContent = fullText;
      if (fullText.length === s.text.length) {
        chipEl.textContent = s.chip;
        if (safeEl) safeEl.textContent = s.safe;
      }
    };

    const tick = () => {
      if (paused) return;
      const cur = samples[sampleIdx];
      if (!deleting) {
        charIdx += 1;
        applySample(cur, cur.text.slice(0, charIdx));
        if (charIdx >= cur.text.length) {
          deleting = true;
          timer = setTimeout(tick, 2200);
          return;
        }
        timer = setTimeout(tick, 44);
      } else {
        charIdx -= 1;
        textEl.textContent = cur.text.slice(0, Math.max(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          sampleIdx = (sampleIdx + 1) % samples.length;
          chipEl.textContent = "Mendeteksi nominal & kategori...";
          timer = setTimeout(tick, 260);
          return;
        }
        timer = setTimeout(tick, 22);
      }
    };

    pauseBtn?.addEventListener("click", () => {
      paused = !paused;
      clearTimeout(timer);
      updateBtn();
      if (!paused) {
        timer = setTimeout(tick, 350);
      } else {
        charIdx = samples[sampleIdx].text.length;
        deleting = true;
        applySample(samples[sampleIdx], samples[sampleIdx].text);
      }
    });

    updateBtn();
    if (!paused) {
      timer = setTimeout(() => {
        deleting = true;
        tick();
      }, 2400);
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    initHeaderScroll();
    initScrollReveal();
    initHeroLiveTyping();
  });
})();
