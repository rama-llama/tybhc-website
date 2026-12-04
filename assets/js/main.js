(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header background after scrolling ---------- */
  const header = document.querySelector("[data-header]");
  const onScrollHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 40);
  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector("[data-nav-toggle]");
  const links = document.querySelector("[data-nav-links]");
  if (toggle && links) {
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      links.classList.toggle("open", open);
    };
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    links.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  }

  /* ---------- Mission: words light up as you scroll ---------- */
  const lit = document.querySelector("[data-scroll-lit]");
  if (lit && !reduceMotion) {
    const words = lit.textContent.trim().split(/\s+/);
    lit.setAttribute("aria-label", lit.textContent.trim());
    lit.innerHTML = words.map(w => `<span class="w" aria-hidden="true">${w}</span> `).join("");
    const spans = Array.from(lit.querySelectorAll(".w"));
    const section = lit.closest(".mission");

    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      const progress = Math.min(Math.max(-rect.top / (total * 0.85), 0), 1);
      const count = Math.round(progress * spans.length);
      spans.forEach((s, i) => {
        s.classList.toggle("lit", i < count);
        // the newest words glow like a spike front
        s.classList.toggle("spark", i < count && i >= count - 2 && progress < 1);
      });
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- What we do: light the matching region ---------- */
  const steps = document.querySelectorAll("[data-step]");
  const regions = document.querySelectorAll("[data-region]");
  const activate = (i) => {
    steps.forEach(s => s.classList.toggle("active", s.dataset.step === String(i)));
    regions.forEach(r => r.classList.toggle("active", r.dataset.region === String(i)));
  };
  if (steps.length && "IntersectionObserver" in window) {
    activate(0);
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => { if (entry.isIntersecting) activate(entry.target.dataset.step); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach(s => io.observe(s));
  }

  /* ---------- Reveal: vision and founding-year pathway animate once in view ---------- */
  const reveals = document.querySelectorAll("[data-reveal]");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(el => el.classList.add("in"));
  } else {
    const ro = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add("in"); ro.unobserve(entry.target); }
      });
    }, { threshold: 0.35 });
    reveals.forEach(el => ro.observe(el));
  }

  /* ---------- Previous workshops: each photo wipes in as it scrolls into view ---------- */
  const moments = document.querySelector(".previous");
  const tiles = document.querySelectorAll("[data-gallery] .g-item");
  if (moments && tiles.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      moments.classList.add("is-seen");
      tiles.forEach(t => t.classList.add("in"));
    } else {
      const go = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          moments.classList.add("is-seen");
          go.unobserve(entry.target);
        });
      }, { threshold: 0.2 });
      tiles.forEach(t => go.observe(t));
    }
  }

  /* ---------- Previous workshops: full-size photo viewer ---------- */
  const lightbox = document.querySelector("[data-lightbox]");
  const cards = Array.from(document.querySelectorAll("[data-gallery] [data-full]"));
  if (lightbox && cards.length && typeof lightbox.showModal === "function") {
    const lbImg = lightbox.querySelector("[data-lb-img]");
    const lbCaption = lightbox.querySelector("[data-lb-caption]");
    const lbCount = lightbox.querySelector("[data-lb-count]");
    let current = 0;
    let opener = null;

    const render = (i, direction) => {
      current = (i + cards.length) % cards.length;
      const card = cards[current];
      const thumb = card.querySelector("img");
      lbImg.src = card.dataset.full;
      lbImg.alt = thumb.alt;
      lbCaption.innerHTML = card.querySelector(".g-caption").innerHTML;
      lbCount.textContent = `${current + 1} / ${cards.length}`;
      if (direction && !reduceMotion) {
        lbImg.style.setProperty("--swap-from", direction > 0 ? "28px" : "-28px");
        lbImg.classList.remove("is-swapping");
        void lbImg.offsetWidth; // restart the animation
        lbImg.classList.add("is-swapping");
      }
      // warm up the next photo so arrowing through feels instant
      const next = new Image();
      next.src = cards[(current + 1) % cards.length].dataset.full;
    };

    const open = (i, trigger) => {
      opener = trigger;
      render(i);
      lightbox.showModal();
      document.body.classList.add("lb-open");
    };
    const close = () => lightbox.close();

    cards.forEach((card, i) => card.addEventListener("click", () => open(i, card)));
    lightbox.querySelector("[data-lb-close]").addEventListener("click", close);
    lightbox.querySelector("[data-lb-prev]").addEventListener("click", () => render(current - 1, -1));
    lightbox.querySelector("[data-lb-next]").addEventListener("click", () => render(current + 1, 1));
    lightbox.addEventListener("close", () => {
      document.body.classList.remove("lb-open");
      if (opener) opener.focus();
    });
    // click on the dark backdrop (not the photo or buttons) closes it
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox || e.target.classList.contains("lb-figure")) close(); });
    lightbox.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); render(current + 1, 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); render(current - 1, -1); }
    });
    // swipe left/right on phones
    let touchX = null;
    lightbox.addEventListener("touchstart", (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) render(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      touchX = null;
    }, { passive: true });
  }

  /* ---------- Impact numbers count up the first time they appear ---------- */
  const counters = document.querySelectorAll("[data-count]");
  if (counters.length && !reduceMotion && "IntersectionObserver" in window) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        co.unobserve(entry.target);
        const el = entry.target, end = Number(el.dataset.count), start = performance.now(), dur = 1400;
        const tick = (now) => {
          const t = Math.min((now - start) / dur, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
          if (t < 1) requestAnimationFrame(tick);
        };
        el.textContent = "0";
        setTimeout(() => requestAnimationFrame(tick), 250);
      });
    }, { threshold: 0.6 });
    counters.forEach(c => co.observe(c));
  }

  /* ---------- Footer year ---------- */
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
})();
