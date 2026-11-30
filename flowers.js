/*
 * Akwarelowe polne kwiaty w stylu logo „Kawa z mlekiem”.
 * Każda gałązka jest rysowana raz do osobnego płótna (sprite),
 * a potem w script.js tylko kołysze się wokół punktu zawieszenia.
 */
window.KzmFlowers = (() => {
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const TAU = Math.PI * 2;

  const C = {
    stem: ["rgba(70, 66, 62, .62)", "rgba(92, 96, 80, .55)", "rgba(60, 58, 56, .5)"],
    leaf: ["rgba(122, 136, 108, .6)", "rgba(104, 118, 98, .55)", "rgba(146, 156, 128, .55)", "rgba(92, 100, 90, .5)", "rgba(136, 150, 140, .5)"],
    cosmos: [
      { base: "rgba(190, 88, 116, .8)", mid: "rgba(222, 146, 164, .55)", tip: "rgba(238, 196, 204, .45)", edge: "rgba(180, 96, 120, .4)" },
      { base: "rgba(176, 80, 104, .8)", mid: "rgba(214, 136, 152, .55)", tip: "rgba(236, 190, 198, .45)", edge: "rgba(170, 90, 110, .4)" },
      { base: "rgba(200, 104, 122, .78)", mid: "rgba(228, 160, 172, .52)", tip: "rgba(242, 210, 212, .42)", edge: "rgba(190, 110, 124, .38)" },
    ],
  };

  /* ---------- pomocnicze ---------- */

  // Kreska łodygi: lekko falująca krzywa w dół
  const stemPath = (len, sway) => {
    const pts = [];
    const bend = rand(-1, 1) * sway, wob = rand(-1, 1) * sway * 0.4;
    for (let i = 0; i <= 24; i++) {
      const s = i / 24;
      pts.push({ x: bend * s * s + Math.sin(s * Math.PI * 1.5) * wob, y: s * len });
    }
    return pts;
  };
  const strokePts = (ctx, pts, width, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  };
  const at = (pts, s) => {
    const i = Math.min(Math.floor(s * (pts.length - 1)), pts.length - 2);
    const f = s * (pts.length - 1) - i;
    const a = pts[i], b = pts[i + 1];
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dir: Math.atan2(b.y - a.y, b.x - a.x) };
  };

  // Wąski listek trawy / ziela
  const leaf = (ctx, x, y, ang, len, w, color) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -w, len, 0);
    ctx.quadraticCurveTo(len * 0.45, w * 0.7, 0, 0);
    ctx.fill();
    ctx.restore();
  };

  // Listki „ość”, jak w trawach na logo
  const fishbone = (ctx, pts, from, to, step, size, color) => {
    for (let s = from; s < to; s += step) {
      const p = at(pts, s);
      const L = size * (0.6 + 0.4 * (1 - (s - from) / (to - from)));
      leaf(ctx, p.x, p.y, p.dir - 0.75, L, L * 0.18, color);
      leaf(ctx, p.x, p.y, p.dir + 0.75, L, L * 0.18, color);
    }
  };

  // Plama akwareli: wypełnienie + ciemniejszy brzeg (pigment zbiera się przy krawędzi)
  const wash = (ctx, path, fill, edge, edgeW = 0.7) => {
    ctx.fillStyle = fill; ctx.fill(path);
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = edgeW; ctx.stroke(path); }
  };

  /* ---------- kwiaty ---------- */

  // Kosmos: 8 szerokich płatków z ząbkami, ciemniejszy środek — główny motyw logo
  const cosmos = (ctx, x, y, r, rot, tilt) => {
    const col = pick(C.cosmos);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, tilt);
    const n = 8;
    for (let k = 0; k < 2; k++) {                       // dwie warstwy = głębia akwareli
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rand(-0.12, 0.12) + k * 0.2;
        const L = r * rand(0.85, 1.05) * (k ? 0.8 : 1);
        const W = r * 0.36;
        ctx.save(); ctx.rotate(a);
        const p = new Path2D();
        p.moveTo(r * 0.12, 0);
        p.bezierCurveTo(L * 0.4, -W * 0.9, L * 0.85, -W * 1.05, L, -W * 0.55);
        // ząbki na końcu płatka
        p.lineTo(L * 0.94, -W * 0.2); p.lineTo(L * 1.02, 0); p.lineTo(L * 0.94, W * 0.2); p.lineTo(L, W * 0.55);
        p.bezierCurveTo(L * 0.85, W * 1.05, L * 0.4, W * 0.9, r * 0.12, 0);
        const g = ctx.createLinearGradient(0, 0, L, 0);
        g.addColorStop(0, col.base); g.addColorStop(0.45, col.mid); g.addColorStop(1, col.tip);
        ctx.globalAlpha = k ? 0.55 : 0.9;
        wash(ctx, p, g, k ? null : col.edge, 0.6);
        // żyłki
        ctx.globalAlpha = 0.18; ctx.strokeStyle = col.edge; ctx.lineWidth = 0.4;
        ctx.beginPath(); ctx.moveTo(r * 0.15, 0); ctx.lineTo(L * 0.8, rand(-1, 1)); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    // środek: oliwkowo-żółte kropki
    for (let i = 0; i < 9; i++) {
      const a = rand(0, TAU), d = rand(0, r * 0.18);
      ctx.fillStyle = pick(["rgba(196, 160, 70, .85)", "rgba(150, 120, 60, .8)", "rgba(120, 60, 60, .6)"]);
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rand(0.8, 1.6), 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  // Żółta margerytka / rudbekia
  const daisy = (ctx, x, y, r, rot, tilt) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, tilt);
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.06, 0.06);
      ctx.save(); ctx.rotate(a);
      const p = new Path2D(); p.ellipse(r * 0.55, 0, r * 0.48, r * 0.13, 0, 0, TAU);
      const g = ctx.createLinearGradient(0, 0, r, 0);
      g.addColorStop(0, "rgba(214, 160, 40, .85)"); g.addColorStop(1, "rgba(240, 206, 100, .55)");
      wash(ctx, p, g, "rgba(200, 150, 40, .3)", 0.5);
      ctx.restore();
    }
    const c = new Path2D(); c.arc(0, 0, r * 0.26, 0, TAU);
    wash(ctx, c, "rgba(196, 150, 70, .9)", "rgba(120, 90, 40, .6)", 0.8);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "rgba(110, 80, 40, .6)";
      ctx.beginPath(); ctx.arc(rand(-r * .15, r * .15), rand(-r * .15, r * .15), 0.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  // Mały bordowy kwiat (jak ciemnoczerwone kwiatki w logo)
  const wine = (ctx, x, y, r, rot) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      const p = new Path2D(); p.ellipse(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.55, r * 0.42, a, 0, TAU);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, "rgba(110, 30, 44, .9)"); g.addColorStop(1, "rgba(170, 70, 86, .55)");
      wash(ctx, p, g, "rgba(110, 30, 44, .35)", 0.6);
    }
    ctx.restore();
  };

  // Niebieski bławatek
  const cornflower = (ctx, x, y, r, rot) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      ctx.save(); ctx.rotate(a);
      const p = new Path2D();
      p.moveTo(0, 0); p.lineTo(r * 0.8, -r * 0.22); p.lineTo(r, -r * 0.1); p.lineTo(r * 0.92, 0);
      p.lineTo(r, r * 0.1); p.lineTo(r * 0.8, r * 0.22); p.closePath();
      wash(ctx, p, "rgba(112, 112, 196, .55)", "rgba(80, 80, 160, .35)", 0.5);
      ctx.restore();
    }
    ctx.fillStyle = "rgba(70, 60, 120, .7)"; ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, TAU); ctx.fill();
    ctx.restore();
  };

  // Kępka nasion / krwawnik (ciemne kropki)
  const seeds = (ctx, x, y, r, dark) => {
    for (let i = 0; i < 26; i++) {
      const a = rand(0, TAU), d = Math.sqrt(Math.random()) * r;
      ctx.fillStyle = dark
        ? pick(["rgba(84, 84, 80, .5)", "rgba(110, 112, 104, .45)", "rgba(130, 142, 120, .45)", "rgba(150, 110, 110, .35)"])
        : pick(["rgba(236, 226, 214, .9)", "rgba(214, 200, 186, .8)", "rgba(200, 160, 150, .6)"]);
      const px = x + Math.cos(a) * d, py = y - Math.abs(Math.sin(a)) * d * 0.9;
      ctx.strokeStyle = "rgba(90, 96, 84, .25)"; ctx.lineWidth = 0.3;
      ctx.beginPath(); ctx.moveTo(x, y + r * 0.4); ctx.lineTo(px, py); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, rand(0.7, 1.4), 0, TAU); ctx.fill();
    }
  };

  // Kłos lawendy / szałwii: drobne plamki wzdłuż końcówki łodygi
  const spike = (ctx, pts, from, color) => {
    for (let s = from; s <= 1; s += 0.025) {
      const p = at(pts, s);
      const k = 1 - (s - from) / (1 - from) * 0.5;
      for (const side of [-1, 1]) {
        const a = p.dir + side * 1.1;
        const q = new Path2D(); q.ellipse(p.x + Math.cos(a) * 2.2, p.y + Math.sin(a) * 2.2, 2.4 * k, 1.5 * k, a, 0, TAU);
        ctx.fillStyle = color; ctx.fill(q);
      }
    }
  };

  /* ---------- kompozycje gałązek ---------- */

  const TYPES = [
    ["cosmos", 38], ["grass", 20], ["daisy", 7], ["wine", 10], ["spike", 12], ["seeds", 7], ["blue", 6],
  ];
  const pickType = () => {
    let t = Math.random() * TYPES.reduce((s, [, w]) => s + w, 0);
    for (const [name, w] of TYPES) if ((t -= w) < 0) return name;
    return "grass";
  };

  const create = (len, dpr, type = pickType()) => {
    const pad = 48;
    const W = 2 * pad + 40, H = len + pad * 1.4;
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(H * dpr);
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);
    if ("filter" in ctx) ctx.filter = `blur(${0.3 * dpr}px)`;   // miękkie krawędzie jak akwarela
    ctx.translate(W / 2, 0);

    const pts = stemPath(len, type === "grass" ? 16 : 12);
    const end = pts[pts.length - 1];
    const leafC = pick(C.leaf);

    // łodyga
    strokePts(ctx, pts, rand(0.55, 0.85), pick(C.stem));

    // boczne odgałęzienie z pąkiem lub listkami
    if (Math.random() < 0.7 && len > 60) {
      const p = at(pts, rand(0.35, 0.65));
      const side = Math.random() < 0.5 ? -1 : 1;
      const bl = rand(18, 40);
      const bpts = []; for (let i = 0; i <= 10; i++) { const s = i / 10; bpts.push({ x: p.x + side * s * bl * 0.6, y: p.y + s * bl }); }
      strokePts(ctx, bpts, 0.5, pick(C.stem));
      const b = bpts[bpts.length - 1];
      if (type === "cosmos" || type === "wine") {
        if (Math.random() < 0.5) cosmos(ctx, b.x, b.y + 4, rand(7, 10), rand(0, TAU), rand(0.35, 0.7));
        else { const bud = new Path2D(); bud.ellipse(b.x, b.y + 2, 2.8, 4, side * 0.3, 0, TAU);
          wash(ctx, bud, "rgba(206, 130, 146, .6)", "rgba(170, 90, 110, .35)", 0.5); }
      } else {
        fishbone(ctx, bpts, 0.3, 1, 0.14, 5, leafC);
      }
    }

    // listki na łodydze
    const nl = Math.floor(rand(3, 8));
    for (let i = 0; i < nl; i++) {
      const p = at(pts, rand(0.08, 0.85));
      const side = Math.random() < 0.5 ? -1 : 1;
      leaf(ctx, p.x, p.y, p.dir + side * rand(0.35, 0.9), rand(12, 24), rand(2.4, 4), pick(C.leaf));
    }
    // dodatkowa „trawka z ośćmi” obok łodygi, jak gęsta zieleń w logo
    if (type !== "grass" && Math.random() < 0.5) {
      const gl = len * rand(0.4, 0.8);
      const off = Math.random() < 0.5 ? -5 : 5;
      const g = stemPath(gl, 10).map((q) => ({ x: q.x + off, y: q.y }));
      strokePts(ctx, g, 0.45, pick(C.stem));
      fishbone(ctx, g, 0.35, 1, rand(0.06, 0.09), rand(5, 8), pick(C.leaf));
    }

    const tilt = rand(0.45, 0.95);
    const rot = rand(0, TAU);
    switch (type) {
      case "cosmos": cosmos(ctx, end.x, end.y + 8, rand(15, 23), rot, tilt); break;
      case "daisy": daisy(ctx, end.x, end.y + 6, rand(11, 15), rot, tilt); break;
      case "wine": wine(ctx, end.x, end.y + 4, rand(6.5, 9), rot); if (Math.random() < 0.6) wine(ctx, end.x + rand(-8, 8), end.y - rand(12, 20), 4.5, rot + 1); break;
      case "blue": cornflower(ctx, end.x, end.y + 4, rand(7, 9), rot); break;
      case "spike": spike(ctx, pts, rand(0.7, 0.8), pick(["rgba(206, 130, 150, .5)", "rgba(170, 150, 200, .5)", "rgba(196, 120, 120, .45)"])); break;
      case "seeds": {
        seeds(ctx, end.x, end.y + 6, rand(6, 9), Math.random() < 0.6);
        const p = at(pts, 0.7); seeds(ctx, p.x + rand(-6, 6), p.y + 4, 4.5, true);
        break;
      }
      default: fishbone(ctx, pts, 0.3, 1, rand(0.06, 0.09), rand(6, 9), leafC);
    }

    return { canvas: cv, w: W, h: H, ax: W / 2 };
  };

  return { create };
})();
