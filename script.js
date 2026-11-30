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

  /* ---------- Gałązki nad nagłówkami (ten sam styl co kwiaty z logo) ---------- */
  const BW = 150, BH = 84;
  const branches = [...document.querySelectorAll(".sprig")].map((el, i) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cv = document.createElement("canvas");
    cv.width = BW * dpr; cv.height = BH * dpr;
    el.appendChild(cv);
    const ctx = cv.getContext("2d");
    const { plan, origin } = KzmFlowers.branch(i, BW, BH);
    // kołysanie wokół nasady łodygi
    cv.style.transformOrigin = `${(origin.x / BW) * 100}% ${(origin.y / BH) * 100}%`;
    const draw = (p) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      plan.render(ctx, p);
    };
    return { el, cv, draw, raf: 0, shown: false };
  });

  // Gałązka rysuje się od nowa za każdym razem, gdy wraca na ekran (w dół i w górę)
  const playBranch = (b) => {
    cancelAnimationFrame(b.raf);
    b.cv.classList.remove("swaying");
    if (reduceMotion) { b.draw(1); return; }
    const DUR = 2600, t0 = performance.now() + 200;
    b.draw(0);
    const step = (now) => {
      const p = Math.max(0, (now - t0) / DUR);
      b.draw(Math.min(p, 1));
      if (p < 1) b.raf = requestAnimationFrame(step);
      else b.cv.classList.add("swaying");
    };
    b.raf = requestAnimationFrame(step);
  };
  const resetBranch = (b) => {
    cancelAnimationFrame(b.raf);
    b.cv.classList.remove("swaying");
    b.draw(0);
  };

  if ("IntersectionObserver" in window && !reduceMotion) {
    const bo = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const b = branches.find((x) => x.el === en.target);
        if (!b) return;
        if (en.intersectionRatio >= 0.6 && !b.shown) { b.shown = true; playBranch(b); }
        else if (!en.isIntersecting && b.shown) { b.shown = false; resetBranch(b); }   // całkiem poza ekranem
      });
    }, { threshold: [0, 0.6] });
    branches.forEach((b) => bo.observe(b.el));
  } else {
    branches.forEach(playBranch);
  }

  /* ---------- Pojawianie się sekcji ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("visible");
        io.unobserve(en.target);
      });
    }, { threshold: 0.25 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }

  /* ---------- Wydarzenia: ukrywanie minionych + „Dodaj do kalendarza” ---------- */
  const events = [...document.querySelectorAll(".event")];
  const now = new Date();
  events.forEach((ev) => {
    const start = new Date(ev.dataset.start);           // czas lokalny odwiedzającego ≈ czas polski
    const endOfDay = new Date(start); endOfDay.setHours(23, 59, 59);
    if (endOfDay < now) ev.hidden = true;
  });
  if (events.length && events.every((ev) => ev.hidden)) document.querySelector(".events-empty").hidden = false;

  const icsDate = (iso) => iso.replace(/[-:]/g, "") + "00";   // 2027-01-16T17:00 -> 20270116T170000
  const icsText = (t) => t.replace(/[\\,;]/g, (m) => "\\" + m);
  document.querySelectorAll(".event-cal").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ev = btn.closest(".event");
      const lines = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kawa z Mlekiem//Wydarzenia//PL", "CALSCALE:GREGORIAN",
        "BEGIN:VEVENT",
        "UID:" + ev.dataset.start + "-" + ev.dataset.title.replace(/\W+/g, "-").toLowerCase() + "@kawazmlekiem",
        "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""),
        "DTSTART;TZID=Europe/Warsaw:" + icsDate(ev.dataset.start),
        "SUMMARY:" + icsText("Kawa z Mlekiem – " + ev.dataset.title),
        "LOCATION:" + icsText(ev.dataset.place),
        "END:VEVENT", "END:VCALENDAR",
      ];
      const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "kawa-z-mlekiem-" + ev.dataset.start.slice(0, 10) + ".ics";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  });

  /* ---------- Galeria: powiększenie zdjęć ---------- */
  const photos = [...document.querySelectorAll(".photo")];
  const lb = document.querySelector(".lightbox");
  if (photos.length && lb && typeof lb.showModal === "function") {
    const lbImg = lb.querySelector(".lightbox-img");
    const lbCount = lb.querySelector(".lb-count");
    let current = 0;
    const show = (i) => {
      current = (i + photos.length) % photos.length;
      const p = photos[current], img = p.querySelector("img");
      lbImg.src = p.dataset.full; lbImg.alt = img.alt;
      lbCount.textContent = `${current + 1} / ${photos.length}`;
      // wczytaj z wyprzedzeniem następne zdjęcie
      new Image().src = photos[(current + 1) % photos.length].dataset.full;
    };
    photos.forEach((p, i) => p.addEventListener("click", () => { show(i); lb.showModal(); }));

    // album: otwieranie / zamykanie
    const album = document.querySelector(".album-dialog");
    if (album) {
      const openAlbum = () => { album.showModal(); document.documentElement.classList.add("no-scroll"); album.scrollTop = 0; };
      document.querySelectorAll(".album-stack, .album-open").forEach((b) => b.addEventListener("click", openAlbum));
      album.querySelector(".album-close").addEventListener("click", () => album.close());
      album.addEventListener("close", () => document.documentElement.classList.remove("no-scroll"));
    }
    lb.querySelector(".lb-close").addEventListener("click", () => lb.close());
    lb.querySelector(".lb-prev").addEventListener("click", () => show(current - 1));
    lb.querySelector(".lb-next").addEventListener("click", () => show(current + 1));
    lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });   // klik w tło
    lb.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });
    lb.addEventListener("close", () => photos[current].focus());
    // przesunięcie palcem na telefonie
    let x0 = null;
    lb.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 45) show(current + (dx < 0 ? 1 : -1));
    });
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
  const GROW = 3.4;   // sekundy: łodyga → listki → kwiat

  const meadow = document.getElementById("meadow");
  const mctx = meadow.getContext("2d");
  let MW, MH, sprigs = [], pointer = { x: -9999, y: -9999 }, startTime = performance.now();

  /*
   * Układ jest stały (losowanie z ustalonym ziarnem), więc przy każdym wejściu
   * wygląda tak samo. Jak w logo: gęsto i długo przy bokach, ku środkowi
   * coraz rzadziej i krócej, a nad środkiem logo zostaje prześwit.
   */
  const GAP = 0.15;       // połowa szerokości prześwitu (0.15 = 30% szerokości ekranu)
  const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

  // Na telefonie (wąski ekran) kwiaty są mniejsze i krótsze, żeby nie nachodziły na logo i na siebie.
  // Na komputerze bez zmian (SCALE = 1).
  let SCALE = 1;

  const makeSprig = (x, dpr, rng) => {
    const r = (a, b) => a + rng() * (b - a);
    const side = Math.abs(x / MW - 0.5) * 2;               // 0 = środek, 1 = brzeg
    const maxLen = SCALE < 1
      ? MH * (0.05 + 0.22 * smooth(GAP, 1, side))           // telefon: kończą się ok. na wysokości logo
      : MH * (0.07 + 0.36 * smooth(GAP, 1, side));
    const len = r(Math.max(maxLen * 0.5, 36 * SCALE), Math.max(maxLen, 50 * SCALE));
    return {
      // roślina budowana w „pełnym” rozmiarze i rysowana pomniejszona o SCALE
      x, plant: KzmFlowers.hanging(len / SCALE, Math.floor(rng() * 4294967296)), baked: null, dpr: dpr * SCALE,   // rozdzielczość odbitki = rozmiar na ekranie
      // wyraźniejsze bujanie; długie gałązki wolniej i delikatniej, krótkie żywiej
      amp: r(0.06, 0.1) * Math.min(1.3, Math.max(0.65, 130 / len)),
      freq: r(0.4, 0.6) * Math.min(1.25, Math.max(0.7, Math.sqrt(160 / len))),
      phase: r(0, Math.PI * 2),
      // sprężyste wahnięcie przy „wyrastaniu”, które powoli wygasa
      kick: r(0.07, 0.13) * (rng() < 0.5 ? -1 : 1), kickFreq: r(3.6, 4.8),
      push: 0, delay: r(0, 1.6), len,
    };
  };

  const layout = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    MW = meadow.clientWidth; MH = meadow.clientHeight;
    meadow.width = MW * dpr; meadow.height = MH * dpr;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    SCALE = MW < 720 ? 0.6 : 1;
    const count = Math.round(Math.min(34, Math.max(12, MW / (40 * SCALE))));
    sprigs = [];
    for (let i = 0; i < count; i++) {
      // każde miejsce ma własne ziarno, więc układ nie „przeskakuje”
      const rng = KzmFlowers.mulberry32(7919 * (i + 1));
      const x = ((i + 0.15 + rng() * 0.7) / count) * MW;
      const side = Math.abs(x / MW - 0.5) * 2;
      if (side < GAP) continue;                                    // prześwit nad logo
      if (rng() > 0.35 + 0.65 * smooth(GAP, 0.6, side)) continue;   // ku środkowi rzadziej
      sprigs.push(makeSprig(x, dpr, rng));
      if (rng() < 0.2 + 0.45 * side) sprigs.push(makeSprig(x + (rng() - 0.5) * 36 * SCALE, dpr, rng));  // kępki
    }
    sprigs.sort((a, b) => b.len - a.len);   // dłuższe z tyłu
  };

  // Gotową roślinę rysujemy raz do osobnego płótna — dalej tylko się kołysze
  const bake = (sp) => {
    const { plan, w, h, ax } = sp.plant;
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(w * sp.dpr); cv.height = Math.ceil(h * sp.dpr);
    const c = cv.getContext("2d");
    c.scale(sp.dpr, sp.dpr); c.translate(ax, 0);
    plan.render(c, 1);
    sp.baked = cv;
  };

  const drawSprig = (sp, t) => {
    const age = t - sp.delay;
    const p = reduceMotion ? 1 : age / GROW;
    if (p <= 0) return;
    // fala wiatru przechodząca przez łąkę od lewej do prawej + rzadsze mocniejsze powiewy
    const wave = Math.sin(t * 0.55 - sp.x * 0.005) * 0.045;
    const gust = Math.sin(t * 0.23 + sp.x * 0.004) * Math.max(0, Math.sin(t * 0.13)) * 0.06;
    const settle = Math.exp(-age * 1.1) * Math.sin(age * sp.kickFreq) * sp.kick;
    const angle = reduceMotion ? 0 : (Math.sin(t * sp.freq + sp.phase) * sp.amp + wave) * Math.min(1, age / 2) + gust + settle + sp.push;
    mctx.save();
    mctx.translate(sp.x, -2);
    mctx.rotate(-angle);
    mctx.scale(SCALE, SCALE);
    if (p < 1) {
      sp.plant.plan.render(mctx, p);
    } else {
      if (!sp.baked) bake(sp);
      const { w, h, ax } = sp.plant;
      mctx.drawImage(sp.baked, -ax, 0, w, h);
    }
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
