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

  /* ---------- Spadające płatki ---------- */
  if (reduceMotion) return;
  const canvas = document.getElementById("petals");
  const ctx = canvas.getContext("2d");
  const colors = ["#e6b3b2", "#d99a9c", "#efd0c9", "#e8cf7a", "#b9b5da", "#b4bfa5"];
  let W, H, dpr, petals = [], running = true, last = performance.now();

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const target = Math.round(Math.min(26, Math.max(10, W / 60)));
    while (petals.length < target) petals.push(make(true));
    petals.length = target;
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const make = (anywhere) => ({
    x: rand(0, W),
    y: anywhere ? rand(-H, H) : rand(-60, -20),
    size: rand(5, 10),
    speed: rand(10, 24),          // px na sekundę — powoli
    sway: rand(12, 34),
    phase: rand(0, Math.PI * 2),
    freq: rand(0.3, 0.7),
    rot: rand(0, Math.PI * 2),
    spin: rand(-0.6, 0.6),
    flip: rand(0, Math.PI * 2),
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: rand(0.35, 0.7),
  });

  const drawPetal = (p, t) => {
    const x = p.x + Math.sin(t * p.freq + p.phase) * p.sway;
    ctx.save();
    ctx.translate(x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, Math.abs(Math.cos(t * 0.8 + p.flip)) * 0.7 + 0.3); // obracanie w powietrzu
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    const s = p.size;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.7, s * 0.7, 0, s);
    ctx.bezierCurveTo(-s * 0.7, s * 0.7, -s * 0.9, -s * 0.6, 0, -s);
    ctx.fill();
    ctx.restore();
  };

  const frame = (now) => {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.y += p.speed * dt;
      p.rot += p.spin * dt;
      if (p.y > H + 30) petals[i] = make(false);
      drawPetal(petals[i], t);
    }
    requestAnimationFrame(frame);
  };

  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  });
  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(frame);
})();
