/*
 * Akwarelowe polne kwiaty w stylu logo „Kawa z mlekiem”.
 *
 * Każda roślina to „plan”: lista elementów (łodygi, listki, kwiaty) z własnym
 * momentem startu na osi czasu 0…1. render(ctx, p) rysuje roślinę w chwili p:
 * najpierw rysuje się łodyga, a gdy dotrze do danego miejsca, sprężyście
 * rozwija się listek albo rozkwita kwiat.
 */
window.KzmFlowers = (() => {
  // Generator losowy z ziarnem — dzięki temu kwiat wygląda tak samo w każdej klatce
  const mulberry32 = (a) => () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let R = Math.random;
  const withSeed = (seed, fn) => { const prev = R; R = mulberry32(seed); try { fn(); } finally { R = prev; } };
  const newSeed = () => Math.floor(R() * 4294967296);
  const rand = (a, b) => a + R() * (b - a);
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  const clamp01 = (x) => Math.min(Math.max(x, 0), 1);
  // Miękka sprężyna: lekkie przeskoczenie (~10%) i uspokojenie
  const spring = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -8 * x) * Math.cos(x * Math.PI * 2.4));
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
      const a = rand(0, TAU), d = Math.sqrt(R()) * r;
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

  /* ---------- plan rośliny ---------- */

  const STEM = 0.55;        // łodyga rysuje się w pierwszych 55% animacji

  class Plan {
    constructor() { this.ops = []; }
    // łodyga rysowana stopniowo od początku do końca
    stem(pts, s0, dur, width, color) { this.ops.push({ type: "stem", pts, s0, dur, width, color }); }
    // element rozwijający się sprężyście wokół punktu (ox, oy)
    grow(s0, dur, ox, oy, fn) { this.ops.push({ type: "grow", s0, dur, ox, oy, fn, seed: newSeed() }); }

    render(ctx, p) {
      for (const op of this.ops) {
        if (op.type === "stem") {
          const f = clamp01((p - op.s0) / op.dur);
          if (f <= 0) continue;
          const n = op.pts.length - 1, last = f * n, k = Math.floor(last);
          ctx.strokeStyle = op.color; ctx.lineWidth = op.width; ctx.lineCap = "round"; ctx.lineJoin = "round";
          ctx.beginPath(); ctx.moveTo(op.pts[0].x, op.pts[0].y);
          for (let i = 1; i <= k; i++) ctx.lineTo(op.pts[i].x, op.pts[i].y);
          if (k < n) { const a = op.pts[k], b = op.pts[k + 1], t = last - k; ctx.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); }
          ctx.stroke();
        } else {
          const raw = (p - op.s0) / op.dur;
          if (raw <= 0) continue;
          const k = spring(Math.min(raw, 1));
          ctx.save();
          ctx.translate(op.ox, op.oy); ctx.scale(k, k); ctx.translate(-op.ox, -op.oy);
          withSeed(op.seed, () => op.fn(ctx));
          ctx.restore();
        }
      }
    }
  }

  // listki „ość” jako osobne elementy — rozwijają się kolejno za rysowaną łodygą
  const growFishbone = (plan, pts, from, to, step, size, color, s0, dur) => {
    for (let s = from; s < to; s += step) {
      const p = at(pts, s);
      const L = size * (0.6 + 0.4 * (1 - (s - from) / (to - from)));
      plan.grow(s0 + s * dur, 0.22, p.x, p.y, (ctx) => {
        leaf(ctx, p.x, p.y, p.dir - 0.75, L, L * 0.18, color);
        leaf(ctx, p.x, p.y, p.dir + 0.75, L, L * 0.18, color);
      });
    }
  };

  const growLeaf = (plan, pts, s, side, len, w, color, s0 = 0, dur = STEM) => {
    const p = at(pts, s);
    const ang = p.dir + side * rand(0.35, 0.9);
    plan.grow(s0 + s * dur, 0.3, p.x, p.y, (ctx) => leaf(ctx, p.x, p.y, ang, len, w, color));
  };

  // kwiat danego rodzaju w punkcie (x, y)
  const flowerFn = (type, x, y, size, rot, tilt) => {
    switch (type) {
      case "cosmos": return (ctx) => cosmos(ctx, x, y, size, rot, tilt);
      case "daisy": return (ctx) => daisy(ctx, x, y, size, rot, tilt);
      case "wine": return (ctx) => wine(ctx, x, y, size, rot);
      case "blue": return (ctx) => cornflower(ctx, x, y, size, rot);
      default: return (ctx) => {
        const bud = new Path2D(); bud.ellipse(x, y, size * 0.7, size, rot, 0, TAU);
        wash(ctx, bud, "rgba(206, 130, 146, .6)", "rgba(170, 90, 110, .35)", 0.5);
      };
    }
  };

  /* ---------- zwisające gałązki (strona startowa) ---------- */

  const TYPES = [
    ["cosmos", 38], ["grass", 20], ["daisy", 7], ["wine", 10], ["spike", 12], ["seeds", 7], ["blue", 6],
  ];
  const pickType = () => {
    let t = R() * TYPES.reduce((s, [, w]) => s + w, 0);
    for (const [name, w] of TYPES) if ((t -= w) < 0) return name;
    return "grass";
  };

  // seed: ta sama liczba = zawsze ta sama roślina
  const hanging = (len, seed) => {
    let out;
    withSeed(seed ?? newSeed(), () => { out = buildHanging(len); });
    return out;
  };

  const buildHanging = (len, type = pickType()) => {
    const pad = 48;
    const W = 2 * pad + 40, H = len + pad * 1.4;
    const plan = new Plan();
    const pts = stemPath(len, type === "grass" ? 16 : 12);
    const end = pts[pts.length - 1];
    const leafC = pick(C.leaf);

    // dodatkowa „trawka z ośćmi” obok łodygi (rysowana pierwsza = z tyłu)
    if (type !== "grass" && R() < 0.5) {
      const gl = len * rand(0.4, 0.8);
      const off = R() < 0.5 ? -5 : 5;
      const g = stemPath(gl, 10).map((q) => ({ x: q.x + off, y: q.y }));
      plan.stem(g, 0.04, STEM * 0.9, 0.45, pick(C.stem));
      growFishbone(plan, g, 0.35, 1, rand(0.06, 0.09), rand(5, 8), pick(C.leaf), 0.04, STEM * 0.9);
    }

    plan.stem(pts, 0, STEM, rand(0.55, 0.85), pick(C.stem));

    // boczne odgałęzienie z pąkiem / kwiatkiem albo listkami
    if (R() < 0.7 && len > 60) {
      const sb = rand(0.35, 0.65);
      const p = at(pts, sb);
      const side = R() < 0.5 ? -1 : 1;
      const bl = rand(18, 40);
      const bpts = []; for (let i = 0; i <= 10; i++) { const s = i / 10; bpts.push({ x: p.x + side * s * bl * 0.6, y: p.y + s * bl }); }
      const b0 = sb * STEM;
      plan.stem(bpts, b0, 0.18, 0.5, pick(C.stem));
      const b = bpts[bpts.length - 1];
      if (type === "cosmos" || type === "wine") {
        const small = R() < 0.5;
        plan.grow(b0 + 0.16, 0.4, b.x, b.y, flowerFn(small ? "cosmos" : "bud", b.x, b.y + (small ? 4 : 2), small ? rand(7, 10) : 4, small ? rand(0, TAU) : side * 0.3, rand(0.35, 0.7)));
      } else {
        growFishbone(plan, bpts, 0.3, 1, 0.14, 5, leafC, b0, 0.18);
      }
    }

    // listki na łodydze
    const nl = Math.floor(rand(3, 8));
    for (let i = 0; i < nl; i++) {
      growLeaf(plan, pts, rand(0.08, 0.85), R() < 0.5 ? -1 : 1, rand(12, 24), rand(2.4, 4), pick(C.leaf));
    }

    // zakończenie
    const tilt = rand(0.45, 0.95), rot = rand(0, TAU);
    const T0 = STEM - 0.05, TD = 0.45;
    switch (type) {
      case "cosmos": { const y = end.y + 8; plan.grow(T0, TD, end.x, y, flowerFn("cosmos", end.x, y, rand(15, 23), rot, tilt)); break; }
      case "daisy": { const y = end.y + 6; plan.grow(T0, TD, end.x, y, flowerFn("daisy", end.x, y, rand(11, 15), rot, tilt)); break; }
      case "blue": { const y = end.y + 4; plan.grow(T0, TD, end.x, y, flowerFn("blue", end.x, y, rand(7, 9), rot)); break; }
      case "wine": {
        const y = end.y + 4;
        plan.grow(T0, TD, end.x, y, flowerFn("wine", end.x, y, rand(6.5, 9), rot));
        if (R() < 0.6) { const q = at(pts, 0.85); plan.grow(0.85 * STEM, TD, q.x, q.y, flowerFn("wine", q.x + rand(-6, 6), q.y, 4.5, rot + 1)); }
        break;
      }
      case "spike": {
        const from = rand(0.7, 0.8);
        const color = pick(["rgba(206, 130, 150, .5)", "rgba(170, 150, 200, .5)", "rgba(196, 120, 120, .45)"]);
        for (let s = from; s <= 1; s += 0.025) {
          const p = at(pts, s), k = 1 - ((s - from) / (1 - from)) * 0.5;
          plan.grow(s * STEM, 0.25, p.x, p.y, (ctx) => {
            for (const side of [-1, 1]) {
              const a = p.dir + side * 1.1;
              const q = new Path2D(); q.ellipse(p.x + Math.cos(a) * 2.2, p.y + Math.sin(a) * 2.2, 2.4 * k, 1.5 * k, a, 0, TAU);
              ctx.fillStyle = color; ctx.fill(q);
            }
          });
        }
        break;
      }
      case "seeds": {
        const dark = R() < 0.6, r1 = rand(6, 9);
        plan.grow(T0, TD, end.x, end.y + 6, (ctx) => seeds(ctx, end.x, end.y + 6, r1, dark));
        const p = at(pts, 0.7), dx = rand(-6, 6);
        plan.grow(0.7 * STEM, TD, p.x + dx, p.y + 4, (ctx) => seeds(ctx, p.x + dx, p.y + 4, 4.5, true));
        break;
      }
      default: growFishbone(plan, pts, 0.3, 1, rand(0.06, 0.09), rand(6, 9), leafC, 0, STEM);
    }

    return { plan, w: W, h: H, ax: W / 2 };
  };

  /* ---------- gałązka nad nagłówkiem sekcji ---------- */

  const BRANCH_STYLES = [
    { tip: "cosmos", side: "blue" },
    { tip: "blue", side: "cosmos" },
    { tip: "daisy", side: "wine" },
    { tip: "cosmos", side: "daisy" },
  ];
  const SIZES = { cosmos: 11, blue: 6.5, daisy: 8.5, wine: 5.5 };

  const branch = (index, W, H) => {
    const style = BRANCH_STYLES[index % BRANCH_STYLES.length];
    const flip = index % 2 === 1;
    const fx = (x) => (flip ? W - x : x);
    const plan = new Plan();

    // łuk od dołu do góry, rysowany od nasady w stronę kwiatu
    const P = [{ x: fx(W * 0.82), y: H * 0.9 }, { x: fx(W * 0.6), y: H * 0.78 }, { x: fx(W * 0.42), y: H * 0.28 }, { x: fx(W * 0.2), y: H * 0.2 }];
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, u = 1 - t;
      pts.push({
        x: u * u * u * P[0].x + 3 * u * u * t * P[1].x + 3 * u * t * t * P[2].x + t * t * t * P[3].x,
        y: u * u * u * P[0].y + 3 * u * u * t * P[1].y + 3 * u * t * t * P[2].y + t * t * t * P[3].y,
      });
    }
    plan.stem(pts, 0, STEM, 0.9, "rgba(45, 42, 40, .7)");

    // boczna gałązka wyrastająca ku górze
    const sb = 0.5, p = at(pts, sb);
    const tipB = { x: p.x + (flip ? -1 : 1) * W * 0.08, y: H * 0.18 };
    const bpts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      bpts.push({ x: p.x + (tipB.x - p.x) * t + Math.sin(t * Math.PI) * (flip ? 4 : -4), y: p.y + (tipB.y - p.y) * t });
    }
    plan.stem(bpts, sb * STEM, 0.2, 0.7, "rgba(45, 42, 40, .6)");

    // listki
    const leafC = "rgba(122, 140, 108, .7)";
    [[0.22, 1], [0.38, -1], [0.66, 1], [0.8, -1]].forEach(([s, side]) => {
      const q = at(pts, s);
      const ang = q.dir + side * 0.7;
      plan.grow(s * STEM, 0.32, q.x, q.y, (ctx) => leaf(ctx, q.x, q.y, ang, 11, 3.6, leafC));
    });
    const q = at(bpts, 0.45);
    plan.grow(sb * STEM + 0.1, 0.3, q.x, q.y, (ctx) => leaf(ctx, q.x, q.y, q.dir + (flip ? 0.8 : -0.8), 8, 3, leafC));

    // kwiaty
    const end = pts[pts.length - 1];
    plan.grow(STEM - 0.04, 0.45, end.x, end.y, flowerFn(style.tip, end.x, end.y, SIZES[style.tip], rand(0, TAU), 0.9));
    plan.grow(sb * STEM + 0.2, 0.42, tipB.x, tipB.y, flowerFn(style.side, tipB.x, tipB.y, SIZES[style.side] * 0.7, rand(0, TAU), 0.9));

    // punkt zaczepienia (do kołysania) = nasada łodygi
    return { plan, origin: P[0] };
  };

  return { hanging, branch, mulberry32 };
})();
