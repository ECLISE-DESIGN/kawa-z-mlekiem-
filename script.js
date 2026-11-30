(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Nagłówek ---------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menu mobilne ---------- */
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("nav");
  const setNav = (open) => {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Zamknij menu" : "Otwórz menu");
  };
  toggle.addEventListener("click", () => setNav(!nav.classList.contains("open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });

  /* ---------- Gałązki nad nagłówkami ---------- */
  const blooms = [
    ["var(--rose)", "var(--rose-soft)"],
    ["var(--lavender)", "var(--rose-soft)"],
    ["var(--mustard)", "var(--rose-soft)"],
    ["var(--rose)", "var(--mustard)"],
  ];
  const flower = (x, y, r, petal, center) => {
    let p = "";
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 * Math.PI) / 180;
      const cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r;
      p += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${r}" ry="${(r * 0.62).toFixed(1)}" transform="rotate(${i * 72} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="${petal}"/>`;
    }
    return `<g class="bloom">${p}<circle cx="${x}" cy="${y}" r="${(r * 0.45).toFixed(1)}" fill="${center}"/></g>`;
  };
  document.querySelectorAll(".sprig").forEach((el, i) => {
    const [petal, center] = blooms[i % blooms.length];
    const flip = i % 2 ? -1 : 1;
    el.innerHTML = `
      <svg viewBox="0 0 120 64" style="transform:scaleX(${flip})">
        <path class="stem" d="M10 60 C 35 52, 55 40, 72 22 S 98 6, 108 8"/>
        <path class="stem" d="M48 44 C 52 32, 50 24, 44 16"/>
        <path class="leaf" d="M30 53 c-6-8-2-14 6-14 c0 8-2 12-6 14z"/>
        <path class="leaf" d="M62 33 c4-9 12-10 16-6 c-6 6-10 7-16 6z"/>
        <path class="leaf" d="M86 13 c-2-8 4-12 10-10 c-2 6-5 9-10 10z"/>
        ${flower(108, 8, 4.2, petal, center)}
        ${flower(44, 15, 3.2, "var(--rose-soft)", "var(--mustard)")}
      </svg>`;
  });

  /* ---------- Pojawianie się sekcji ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.25 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }

  /* ---------- Aktywny link w nawigacji ---------- */
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + en.target.id)));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach((s) => spy.observe(s));
  }

  /* ---------- Zwisające polne kwiaty (styl logo, rysunek w flowers.js) ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);

  const meadow = document.getElementById("meadow");
  const mctx = meadow.getContext("2d");
  let MW, MH, sprigs = [], pointer = { x: -9999, y: -9999 }, startTime = performance.now();

  const makeSprig = (x, dpr) => {
    const side = Math.abs(x / MW - 0.5) * 2;               // 0 = środek, 1 = brzeg
    const maxLen = MH * (0.1 + 0.32 * side);
    const len = rand(Math.max(maxLen * 0.4, 40), Math.max(maxLen, 60));
    return {
      x, sprite: KzmFlowers.create(len, dpr),
      amp: rand(0.025, 0.055), freq: rand(0.3, 0.6), phase: rand(0, Math.PI * 2),
      push: 0, delay: rand(0, 1.4), len,
    };
  };

  const layout = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    MW = meadow.clientWidth; MH = meadow.clientHeight;
    meadow.width = MW * dpr; meadow.height = MH * dpr;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(34, Math.max(12, MW / 40)));
    sprigs = [];
    for (let i = 0; i < count; i++) {
      const x = ((i + rand(0.15, 0.85)) / count) * MW;
      const side = Math.abs(x / MW - 0.5) * 2;
      if (Math.random() > 0.3 + 0.7 * side) continue;   // gęściej przy bokach, jak łuk w logo
      sprigs.push(makeSprig(x, dpr));
      if (Math.random() < 0.25 + 0.4 * side) sprigs.push(makeSprig(x + rand(-18, 18), dpr));  // kępki
    }
    sprigs.sort((a, b) => b.len - a.len);   // dłuższe z tyłu
  };

  const drawSprig = (sp, t) => {
    const grow = reduceMotion ? 1 : ease((t - sp.delay) / 2.8);
    if (grow <= 0) return;
    const gust = Math.sin(t * 0.23 + sp.x * 0.004) * Math.sin(t * 0.11) * 0.035;
    const angle = reduceMotion ? 0 : Math.sin(t * sp.freq + sp.phase) * sp.amp + gust + sp.push;
    const { canvas, w, h, ax } = sp.sprite;
    const visible = h * grow;                  // gałązka „wyrasta” w dół
    mctx.save();
    mctx.translate(sp.x, -2);
    mctx.rotate(-angle);
    mctx.globalAlpha = Math.min(1, grow * 1.6);
    mctx.drawImage(canvas, 0, 0, canvas.width, canvas.height * grow, -ax, 0, w, visible);
    mctx.restore();
  };

  // Pyłek unoszący się nad całą stroną
  const pollenCanvas = document.getElementById("pollen");
  const pctx = pollenCanvas.getContext("2d");
  let PW, PH, pollen = [];
  const makeGrain = (anywhere) => ({
    x: rand(0, PW), y: anywhere ? rand(0, PH) : PH + 10,
    r: rand(0.8, 2.2), vy: rand(-7, -3), sway: rand(6, 18), freq: rand(0.2, 0.5), phase: rand(0, 6.3),
    color: pick(["#e5c56a", "#e2a7a8", "#b0abd6", "#ffffff"]), alpha: rand(0.25, 0.6),
  });
  const layoutPollen = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    PW = pollenCanvas.clientWidth; PH = pollenCanvas.clientHeight;
    pollenCanvas.width = PW * dpr; pollenCanvas.height = PH * dpr;
    pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(28, Math.max(10, PW / 55)));
    pollen = Array.from({ length: n }, () => makeGrain(true));
  };

  let heroVisible = true, running = !document.hidden, last = performance.now();

  const frame = (now) => {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = (now - startTime) / 1000;

    if (heroVisible) {
      // kursor delikatnie odchyla pobliskie gałązki
      for (const sp of sprigs) {
        const dx = sp.x - pointer.x, dy = sp.len * 0.8 - pointer.y;
        const d = Math.hypot(dx, dy * 0.5);
        const target = d < 110 ? (dx > 0 ? -1 : 1) * (1 - d / 110) * 0.12 : 0;
        sp.push += (target - sp.push) * Math.min(dt * 3, 1);
      }
      mctx.clearRect(0, 0, MW, MH);
      for (const sp of sprigs) drawSprig(sp, t);
    }

    pctx.clearRect(0, 0, PW, PH);
    for (let i = 0; i < pollen.length; i++) {
      const g = pollen[i];
      g.y += g.vy * dt;
      if (g.y < -10) pollen[i] = makeGrain(false);
      const x = g.x + Math.sin(t * g.freq + g.phase) * g.sway;
      pctx.globalAlpha = g.alpha * (0.6 + 0.4 * Math.sin(t * 1.3 + g.phase)); // lekkie migotanie
      pctx.fillStyle = g.color;
      pctx.beginPath(); pctx.arc(x, g.y, g.r, 0, Math.PI * 2); pctx.fill();
    }
    requestAnimationFrame(frame);
  };

  layout();
  if (reduceMotion) {
    // bez ruchu: rysujemy gałązki raz, statycznie
    const still = () => { mctx.clearRect(0, 0, MW, MH); sprigs.forEach((sp) => drawSprig(sp, 0)); };
    still();
    window.addEventListener("resize", () => { layout(); still(); });
    return;
  }
  layoutPollen();

  const hero = document.querySelector(".hero");
  hero.addEventListener("pointermove", (e) => {
    const r = meadow.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
  });
  hero.addEventListener("pointerleave", () => { pointer.x = pointer.y = -9999; });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; }).observe(hero);
  }
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  });
  let rt;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => { const w = MW; layoutPollen(); if (meadow.clientWidth !== w) layout(); }, 150);
  });
  requestAnimationFrame(frame);
})();
