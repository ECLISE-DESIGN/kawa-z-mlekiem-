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

  /* ---------- Zwisające polne kwiaty (jak w logo) ---------- */
  const palette = {
    ink: ["rgba(45, 42, 40, .32)", "rgba(110, 125, 95, .5)", "rgba(80, 90, 70, .38)"],
    leaf: ["#9aa88a", "#8c9c7c", "#b4bfa5", "#a3a98a"],
    bloom: ["#e2a7a8", "#d99a9c", "#efc9c3", "#e5c56a", "#b0abd6", "#c98f8a"],
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);

  const meadow = document.getElementById("meadow");
  const mctx = meadow.getContext("2d");
  let MW, MH, sprigs = [], pointer = { x: -9999, y: -9999 }, startTime = performance.now();

  // Jedna gałązka: łodyga zwisająca od górnej krawędzi, liście, kwiatki / pąki
  const makeSprig = (x) => {
    const sideFactor = Math.abs(x / MW - 0.5) * 2;          // 0 = środek, 1 = brzeg
    const maxLen = MH * (0.13 + 0.3 * sideFactor);
    const len = rand(maxLen * 0.45, maxLen);
    const kind = pick(["flower", "flower", "bells", "buds"]);
    const leaves = [];
    const nLeaves = Math.floor(rand(2, 6));
    for (let i = 0; i < nLeaves; i++) {
      leaves.push({ at: rand(0.15, 0.85), side: Math.random() < 0.5 ? -1 : 1, size: rand(5, 11), color: pick(palette.leaf), tilt: rand(0.4, 1.1) });
    }
    const bells = [];
    if (kind === "bells") for (let i = 0; i < 4; i++) bells.push({ at: 0.62 + i * 0.1, side: i % 2 ? -1 : 1 });
    return {
      x, len, kind, leaves, bells,
      curl: rand(-0.25, 0.25),                         // naturalne wygięcie
      amp: rand(0.035, 0.08),                          // amplituda kołysania (rad)
      freq: rand(0.35, 0.7),
      phase: rand(0, Math.PI * 2),
      push: 0,                                         // odchylenie od kursora
      size: rand(5, 9),
      color: pick(palette.bloom),
      center: pick(["#e5c56a", "#c98f8a", "#f3e3cc"]),
      delay: rand(0, 1.4),
      width: rand(0.5, 0.9),
      stroke: pick(palette.ink),
      wave: rand(-6, 6),
    };
  };

  const layout = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    MW = meadow.clientWidth; MH = meadow.clientHeight;
    meadow.width = MW * dpr; meadow.height = MH * dpr;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(22, Math.max(8, MW / 62)));
    sprigs = [];
    for (let i = 0; i < count; i++) {
      const x = ((i + rand(0.15, 0.85)) / count) * MW;
      sprigs.push(makeSprig(x));
      if (Math.random() < 0.3) sprigs.push(makeSprig(x + rand(-14, 14)));  // kępki
    }
    sprigs.sort((a, b) => b.len - a.len);
  };

  // Punkt na łodydze dla parametru s (0 = góra, 1 = koniec)
  const stemPoint = (sp, s, angle, grow) => {
    const L = sp.len * grow;
    const bend = angle * s * s + sp.curl * s * s * 0.5;
    return { x: sp.x + Math.sin(bend) * L * s + Math.sin(s * Math.PI) * sp.wave * grow, y: -4 + Math.cos(bend) * L * s };
  };

  const softBlob = (x, y, rx, ry, rot, color, alpha) => {
    mctx.save();
    mctx.translate(x, y); mctx.rotate(rot);
    mctx.globalAlpha = alpha;
    mctx.fillStyle = color;
    mctx.beginPath(); mctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); mctx.fill();
    mctx.restore();
  };

  const drawFlower = (x, y, r, sp, rot) => {
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5;
      // dwie nakładające się warstwy = efekt akwareli
      softBlob(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.85, r * 0.5, a, sp.color, 0.32);
      softBlob(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.55, r * 0.32, a, sp.color, 0.4);
    }
    softBlob(x, y, r * 0.3, r * 0.3, 0, sp.center, 0.85);
  };

  const drawSprig = (sp, t) => {
    const grow = reduceMotion ? 1 : ease((t - sp.delay) / 2.6);
    if (grow <= 0) return;
    // wiatr: łagodne kołysanie + rzadkie powiewy
    const gust = Math.sin(t * 0.23 + sp.x * 0.004) * Math.sin(t * 0.11) * 0.05;
    const angle = reduceMotion ? sp.curl * 0.3 : Math.sin(t * sp.freq + sp.phase) * sp.amp + gust + sp.push;

    // łodyga
    mctx.globalAlpha = 1;
    mctx.strokeStyle = sp.stroke;
    mctx.lineWidth = sp.width;
    mctx.lineCap = "round";
    mctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const p = stemPoint(sp, i / 14, angle, grow);
      i ? mctx.lineTo(p.x, p.y) : mctx.moveTo(p.x, p.y);
    }
    mctx.stroke();

    // liście
    for (const lf of sp.leaves) {
      const p = stemPoint(sp, lf.at, angle, grow);
      const q = stemPoint(sp, Math.min(lf.at + 0.02, 1), angle, grow);
      const dir = Math.atan2(q.y - p.y, q.x - p.x);
      const a = dir + lf.side * lf.tilt;
      const s = lf.size * grow;
      softBlob(p.x + Math.cos(a) * s * 0.6, p.y + Math.sin(a) * s * 0.6, s * 0.75, s * 0.25, a, lf.color, 0.6);
    }

    if (grow < 0.6) return;
    const bloomIn = ease((grow - 0.6) / 0.4);
    const tip = stemPoint(sp, 1, angle, grow);

    if (sp.kind === "flower") {
      drawFlower(tip.x, tip.y + sp.size * 0.4, sp.size * bloomIn, sp, t * 0.05 + sp.phase);
    } else if (sp.kind === "bells") {
      for (const b of sp.bells) {
        const p = stemPoint(sp, b.at, angle, grow);
        softBlob(p.x + b.side * 3.5, p.y + 2, 2.6 * bloomIn, 3.8 * bloomIn, b.side * 0.4, sp.color, 0.55);
      }
      softBlob(tip.x, tip.y + 2, 2.8 * bloomIn, 4 * bloomIn, 0, sp.color, 0.6);
    } else {
      // pąki / drobne kwiatuszki jak krwawnik
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + sp.phase;
        softBlob(tip.x + Math.cos(a) * 4, tip.y + 3 + Math.sin(a) * 3, 2.2 * bloomIn, 2.2 * bloomIn, 0, sp.color, 0.55);
      }
    }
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
        const tip = stemPoint(sp, 1, 0, 1);
        const dx = tip.x - pointer.x, dy = (tip.y * 0.6) - pointer.y;
        const d = Math.hypot(dx, dy);
        const target = d < 90 ? (dx > 0 ? 1 : -1) * (1 - d / 90) * 0.25 : 0;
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
    sprigs.forEach((sp) => drawSprig(sp, 0));
    window.addEventListener("resize", () => { layout(); mctx.clearRect(0, 0, MW, MH); sprigs.forEach((sp) => drawSprig(sp, 0)); });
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
