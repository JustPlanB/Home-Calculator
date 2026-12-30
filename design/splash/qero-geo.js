/* Qero — geometry source (single source of truth for static logo, animation and Lottie).
   Units: logo space (viewBox 38 359.7 1364 1541). Colours: #CCFF00 on #141414.
   Nothing here touches the app; this folder is standalone. */
(function (root) {
  const G = {
    // ring ("0")
    x0: 38, x1: 1402, y0: 359.7, y1: 1745.3,
    T: 206,            // wall thickness (everything shares this weight)
    r: 100,            // inner corner radius
    get R() { return this.r + this.T; },   // concentric outer radius = 306
    // key slot in the bottom wall (the "keyhole")
    gx0: 659, gx1: 985,                      // 60 units clearance each side of the stem
    // the "1"
    sx0: 719, sx1: 925,                      // stem (same weight as the ring wall = 206)
    sBottom: 1900.3,
    flagL: 575, flagBottom: 1382,
    // hinge
    get ym() { return (this.y0 + this.y1) / 2; },
    get pivot() { return { x: this.x0 + this.T / 2, y: this.ym }; },
    VIEW: { x: 38, y: 359.7, w: 1364, h: 1541 },
    LIME: '#CCFF00', BG: '#141414'
  };
  G.cx = (G.sx0 + G.sx1) / 2;                // stem centre line = key axis (x = 822)

  /* ---------- rounded polygon -> segment list ---------- */
  function dedupe(pts) {
    const out = [];
    for (const p of pts) {
      const q = out[out.length - 1];
      if (!q || Math.hypot(p.x - q.x, p.y - q.y) > 0.25) out.push(p);
    }
    while (out.length > 1 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) <= 0.25) out.pop();
    return out;
  }
  // returns list of {t:'L',x,y} | {t:'A',r,sw,x,y}  (closed, start point = segs[0])
  function rounded(ptsIn) {
    const pts = dedupe(ptsIn);
    const n = pts.length, c = [], D0 = [], info = [];
    for (let i = 0; i < n; i++) {
      const P = pts[i], A = pts[(i + n - 1) % n], B = pts[(i + 1) % n];
      let u = { x: A.x - P.x, y: A.y - P.y }, v = { x: B.x - P.x, y: B.y - P.y };
      const lu = Math.hypot(u.x, u.y), lv = Math.hypot(v.x, v.y);
      u = { x: u.x / lu, y: u.y / lu }; v = { x: v.x / lv, y: v.y / lv };
      const cross = (P.x - A.x) * (B.y - P.y) - (P.y - A.y) * (B.x - P.x);
      const th = Math.acos(Math.max(-1, Math.min(1, u.x * v.x + u.y * v.y)));
      const flat = !P.r || Math.abs(cross) < 1e-6 || th > Math.PI - 1e-4;
      info.push({ u, v, lu, lv, cross, th, flat });
      D0.push(flat ? 0 : P.r / Math.tan(th / 2));
    }
    // tangent lengths of two neighbours on one edge must fit that edge: scale both down only when they don't
    const k = D0.map(() => 1);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, L = info[i].lv, s = D0[i] + D0[j];
      if (s > L && s > 0) { const q = L / s; k[i] = Math.min(k[i], q); k[j] = Math.min(k[j], q); }
    }
    for (let i = 0; i < n; i++) {
      const P = pts[i], I = info[i];
      if (I.flat) { c.push({ a: P, b: P, r: 0 }); continue; }
      const d = D0[i] * k[i], r = d * Math.tan(I.th / 2);
      c.push({ a: { x: P.x + I.u.x * d, y: P.y + I.u.y * d }, b: { x: P.x + I.v.x * d, y: P.y + I.v.y * d }, r, sw: I.cross > 0 ? 1 : 0 });
    }
    const segs = [{ t: 'M', x: c[0].b.x, y: c[0].b.y }];
    for (let k = 1; k <= n; k++) {
      const i = k % n, q = c[i];
      segs.push({ t: 'L', x: q.a.x, y: q.a.y });
      if (q.r > 0.01) segs.push({ t: 'A', r: q.r, sw: q.sw, x: q.b.x, y: q.b.y });
    }
    return segs;
  }
  const f = (v) => (Math.round(v * 100) / 100).toString();
  function toD(segs, map) {
    map = map || ((x, y) => [x, y]);
    let s = '';
    for (const g of segs) {
      const [x, y] = map(g.x, g.y);
      if (g.t === 'M') s += 'M' + f(x) + ' ' + f(y);
      else if (g.t === 'L') s += 'L' + f(x) + ' ' + f(y);
      else s += 'A' + f(g.r) + ' ' + f(g.r) + ' 0 0 ' + g.sw + ' ' + f(x) + ' ' + f(y);
    }
    return s + 'Z';
  }
  // segments -> cubic bezier vertex list for Lottie: {v:[],i:[],o:[]} (absolute -> relative tangents)
  function toBezier(segs, map) {
    map = map || ((x, y) => [x, y]);
    const V = [], I = [], O = [];
    let cur = null;
    const push = (p) => { V.push(p); I.push([0, 0]); O.push([0, 0]); };
    for (const g of segs) {
      if (g.t === 'M') { cur = map(g.x, g.y); push(cur); continue; }
      if (g.t === 'L') { cur = map(g.x, g.y); push(cur); continue; }
      // arc (<=90deg for our fillets; split generically)
      const end = map(g.x, g.y), st = cur;
      const r = g.r, sw = g.sw;
      // centre in source space: solve via chord. use unmapped coordinates (map is a similarity => arcs stay circular)
      const dx = end[0] - st[0], dy = end[1] - st[1], ch = Math.hypot(dx, dy);
      const rr = r * (map(1, 0)[0] - map(0, 0)[0]);          // scaled radius
      const h = Math.sqrt(Math.max(0, rr * rr - ch * ch / 4));
      const mx = (st[0] + end[0]) / 2, my = (st[1] + end[1]) / 2;
      const nx = -dy / ch, ny = dx / ch;
      const sgn = sw ? 1 : -1;                                  // clockwise (y-down): centre lies to the right of the chord
      const cxp = mx + sgn * nx * h, cyp = my + sgn * ny * h;
      let a0 = Math.atan2(st[1] - cyp, st[0] - cxp), a1 = Math.atan2(end[1] - cyp, end[0] - cxp);
      let da = a1 - a0;
      if (sw) { while (da <= 0) da += 2 * Math.PI; } else { while (da >= 0) da -= 2 * Math.PI; }
      const k = (4 / 3) * Math.tan(da / 4);
      const p0 = st, p3 = end;
      const o = [-(p0[1] - cyp) * k, (p0[0] - cxp) * k];
      const i = [(p3[1] - cyp) * k, -(p3[0] - cxp) * k];
      O[O.length - 1] = o;
      V.push(p3); I.push(i); O.push([0, 0]);
      cur = p3;
    }
    // closing edge is straight (last pt -> first pt); drop duplicate last vertex if equal to first
    if (V.length > 1 && Math.hypot(V[0][0] - V[V.length - 1][0], V[0][1] - V[V.length - 1][1]) < 0.01) {
      I[0] = I[I.length - 1]; V.pop(); I.pop(); O.pop();
    }
    return { v: V, i: I, o: O, c: true };
  }

  /* ---------- ring pieces ---------- */
  function ringPts(gr) {
    gr = gr || 0;
    const { x0, x1, y0, y1, T, r, R, gx0, gx1 } = G;
    const ix0 = x0 + T, ix1 = x1 - T, iy0 = y0 + T, iy1 = y1 - T;
    return [
      { x: gx1, y: y1, r: gr }, { x: x1, y: y1, r: R }, { x: x1, y: y0, r: R }, { x: x0, y: y0, r: R }, { x: x0, y: y1, r: R }, { x: gx0, y: y1, r: gr },
      { x: gx0, y: iy1, r: gr }, { x: ix0, y: iy1, r }, { x: ix0, y: iy0, r }, { x: ix1, y: iy0, r }, { x: ix1, y: iy1, r }, { x: gx1, y: iy1, r: gr }
    ];
  }
  function upperPts() {
    const { x0, x1, y0, T, r, R } = G, ym = G.ym + 5;   // +5 units overlap into the lower half => no hairline seam
    return [{ x: x0, y: ym, r: 0 }, { x: x0, y: y0, r: R }, { x: x1, y: y0, r: R }, { x: x1, y: ym, r: 0 }, { x: x1 - T, y: ym, r: 0 }, { x: x1 - T, y: y0 + T, r }, { x: x0 + T, y: y0 + T, r }, { x: x0 + T, y: ym, r: 0 }];
  }
  function lowerLeftPts(gr) {
    gr = gr || 0;
    const { x0, y1, T, r, R, ym, gx0 } = G;
    return [{ x: x0, y: ym, r: 0 }, { x: x0, y: y1, r: R }, { x: gx0, y: y1, r: gr }, { x: gx0, y: y1 - T, r: gr }, { x: x0 + T, y: y1 - T, r }, { x: x0 + T, y: ym, r: 0 }];
  }
  function lowerRightPts(gr) {
    gr = gr || 0;
    const { x1, y1, T, r, R, ym, gx1 } = G;
    return [{ x: gx1, y: y1, r: gr }, { x: x1, y: y1, r: R }, { x: x1, y: ym, r: 0 }, { x: x1 - T, y: ym, r: 0 }, { x: x1 - T, y: y1 - T, r }, { x: gx1, y: y1 - T, r: gr }];
  }

  /* ---------- the "1" (variants B and C). f = flag length factor 0..1, side = -1 left / +1 right ---------- */
  const SLOPE = 0.0897;                       // ~5.1deg, same slope as the reference
  function onePts(variant, f, side) {
    const { sx0, sx1, sBottom, flagL, flagBottom } = G;
    const xl = sx0 - f * (sx0 - flagL);
    let pts;
    if (variant === 'B') {
      const yt = (x) => 1220.6 + SLOPE * (sx1 - x);
      pts = [
        { x: xl, y: yt(xl), r: 40 }, { x: sx1, y: yt(sx1), r: 70 }, { x: sx1, y: sBottom, r: 40 }, { x: sx0, y: sBottom, r: 40 },
        { x: sx0, y: flagBottom, r: 40 }, { x: xl, y: flagBottom, r: 40 }
      ];
    } else if (variant === 'F' || variant === 'G') {   // like D, but at f=0 the 1 is a plain stem: top and bottom identical (flat, r=40 corners, no slant, no tip)
      const G_ = variant === 'G', yt = 1236, k = (G_ ? G.CUT_K : G.FLAG_K) * f, rTop = 40 + 60 * f, rTl = G_ ? 40 - 26 * f : 40 - 34 * f;   // G: flag slope == cut slope, tip radius 14
      pts = [
        { x: xl, y: yt + (sx1 - xl) * k, r: rTl }, { x: sx1, y: yt, r: rTop }, { x: sx1, y: sBottom, r: 40 }, { x: sx0, y: sBottom, r: 40 },
        { x: sx0, y: flagBottom, r: 56 * f }, { x: xl, y: flagBottom, r: G_ ? 14 : 6 }
      ];
      if (f < 0.02) pts = [{ x: sx0, y: yt, r: 40 }, { x: sx1, y: yt, r: 40 }, { x: sx1, y: sBottom, r: 40 }, { x: sx0, y: sBottom, r: 40 }];
    } else if (variant === 'D' || variant === 'E') {   // slanted top edge from the very start (stem top-right) down to a thin sharp tip; no flat part, no step
      const yt = 1236, k = G.FLAG_K;
      const yTip = yt + (sx1 - xl) * k;
      pts = [
        { x: xl, y: yTip, r: 6 }, { x: sx1, y: yt, r: 100 }, { x: sx1, y: sBottom, r: 40 }, { x: sx0, y: sBottom, r: 40 },
        { x: sx0, y: flagBottom, r: 56 }, { x: xl, y: flagBottom, r: 6 }
      ];
    } else { // C
      const yt = 1236;
      pts = [
        { x: xl, y: yt, r: 73 }, { x: sx1, y: yt, r: 100 }, { x: sx1, y: sBottom, r: 40 }, { x: sx0, y: sBottom, r: 40 },
        { x: sx0, y: flagBottom, r: 56 }, { x: xl, y: flagBottom, r: 73 }
      ];
    }
    if (side > 0) pts = pts.map(p => ({ x: 2 * G.cx - p.x, y: p.y, r: p.r }));
    return pts;
  }

  /* D: oblique cut (same slope as the current app splash: 11.3 deg, rising to the right) */
  G.CUT_K = 0.1993;
  G.cutY = (x) => 1121 - G.CUT_K * x;
  G.upperPtsD = () => { const { x0, x1, y0, T, r, R } = G, c = (x) => G.cutY(x) + 5; return [{ x: x0, y: c(x0), r: 0 }, { x: x0, y: y0, r: R }, { x: x1, y: y0, r: R }, { x: x1, y: c(x1), r: 0 }, { x: x1 - T, y: c(x1 - T), r: 0 }, { x: x1 - T, y: y0 + T, r }, { x: x0 + T, y: y0 + T, r }, { x: x0 + T, y: c(x0 + T), r: 0 }]; };
  G.lowerLeftPtsD = (gr) => { const { x0, y1, T, r, R, gx0 } = G, c = G.cutY; return [{ x: x0, y: c(x0), r: 0 }, { x: x0, y: y1, r: R }, { x: gx0, y: y1, r: gr }, { x: gx0, y: y1 - T, r: gr }, { x: x0 + T, y: y1 - T, r }, { x: x0 + T, y: c(x0 + T), r: 0 }]; };
  G.lowerRightPtsD = (gr) => { const { x1, y1, T, r, R, gx1 } = G, c = G.cutY; return [{ x: gx1, y: y1, r: gr }, { x: x1, y: y1, r: R }, { x: x1, y: c(x1), r: 0 }, { x: x1 - T, y: c(x1 - T), r: 0 }, { x: x1 - T, y: y1 - T, r }, { x: gx1, y: y1 - T, r: gr }]; };
  G.FLAG_K = 0.30;   // slope of the flag's top edge (tan 16.7 deg); the sliding wall retreats along the mirrored (supplementary) direction
  /* ---- key rotation experiments: the 1 as ONE plate (flag) on a rod (stem). phi: 0 = final (flag left), 90 = edge-on, 180 = mirrored (flag right).
     Stem width never changes; only the flag foreshortens (cos phi) and, with persp, grows slightly towards the viewer. ---- */
  G.keyPts = (par) => {
    const { sx0, sx1, flagL } = G, W = sx0 - flagL, ph = par.phi * Math.PI / 180, c = Math.cos(ph), s = Math.sin(ph);
    const em = par.edgeMin || 0, fE = em + (1 - em) * Math.abs(c), side = c >= 0 ? -1 : 1;
    const pts = G.onePts('G', fE, side).map(p => ({ x: p.x, y: p.y, r: p.r }));
    if (par.persp) {
      const DC = par.persp, yc = 1309;
      for (const p of pts) {
        const out = side < 0 ? sx0 - p.x : p.x - sx1;                    // lateral distance of this vertex from the stem
        if (out <= 0.5) continue;
        const z = Math.min(1, out / Math.max(1e-6, fE * W)) * W * s;      // depth of the vertex (towards the viewer), 0 at the stem
        const k = 1 / (1 - z / DC), edge = side < 0 ? sx0 : sx1;
        p.x = edge + (p.x - edge) * k; p.y = yc + (p.y - yc) * k;
      }
    }
    return pts;
  };
  G.keyD = (par) => toD(rounded(G.keyPts(par)));
  G.isD = (v) => v === 'D' || v === 'E' || v === 'F' || v === 'G';
  G.pivotFor = (v) => (G.isD(v) ? { x: G.x0, y: G.cutY(G.x0) } : G.pivot);   // D/E: hinge = outer corner of the left cut, so the two halves always touch in exactly one point
  G.rounded = rounded; G.toD = toD; G.toBezier = toBezier;
  G.ringPts = ringPts; G.upperPts = upperPts; G.lowerLeftPts = lowerLeftPts; G.lowerRightPts = lowerRightPts; G.onePts = onePts;
  G.gapR = (v) => (v === 'C' || G.isD(v) ? 40 : 0);
  G.ringD = (v) => toD(rounded(ringPts(G.gapR(v))));
  G.oneD = (variant, f, side) => toD(rounded(onePts(variant, f == null ? 1 : f, side || -1)));

  // Reference (A): geometry of the version currently approved, kept as drawn (stroke-offset construction)
  G.referenceSVGInner = (col) => '<defs><mask id="gap" maskUnits="userSpaceOnUse" x="-200" y="-200" width="1800" height="2400"><rect x="-200" y="-200" width="1800" height="2400" fill="#fff"/><g transform="translate(165 50)"><path d="M594 1229.3 L655 1224.3 C707 1221.3 720 1240.3 720 1275.3 V1810.3 H594 Z" fill="#000" stroke="#000" stroke-width="200" stroke-linejoin="round"/></g></mask></defs><path mask="url(#gap)" fill="' + col + '" fill-rule="evenodd" d="M344 359.7 H1096 A306 306 0 0 1 1402 665.7 V1439.3 A306 306 0 0 1 1096 1745.3 H344 A306 306 0 0 1 38 1439.3 V665.7 A306 306 0 0 1 344 359.7 Z M344 565.7 A100 100 0 0 0 244 665.7 V1439.3 A100 100 0 0 0 344 1539.3 H1096 A100 100 0 0 0 1196 1439.3 V665.7 A100 100 0 0 0 1096 565.7 Z"/><g transform="translate(165 50)" fill="' + col + '" stroke="' + col + '" stroke-width="80" stroke-linejoin="round"><path d="M455 1242.3 L600 1229.3 V1340.3 C600 1307.3 573 1292.3 485 1292.3 L450 1292.3 Z"/><path d="M594 1229.3 L655 1224.3 C707 1221.3 720 1240.3 720 1275.3 V1810.3 H594 Z"/></g>';

  if (typeof module !== 'undefined') module.exports = G; else root.QeroGeo = G;
})(typeof window !== 'undefined' ? window : globalThis);
