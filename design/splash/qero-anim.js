/* Qero splash — motion model.  state(u, opts) is a pure function of normalised time u∈[0,1];
   the browser prototype, the MP4/GIF renderer and the Lottie bake all use it, so they can never drift apart.
   Story: an OPEN zero (upper half hinged on the left, open on the right) + a mirrored "1" that is the KEY.
   The key rises through the keyhole (the slot in the bottom wall), turns about its own stem axis
   (flag swings right -> toward the viewer -> left) and, as it turns, the upper half swings shut on the hinge. */
(function (root) {
  const G = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./qero-geo.js') : root.QeroGeo;

  /* ---- phases (fractions of total duration). Start/end are in u. ---- */
  const PHASES = {
    fade:  [0.00, 0.07],   // the open zero appears (opacity only, no scale)
    rise:  [0.00, 0.35],   // 1 enters from below the frame, passes the keyhole, seats  (≈20% enter + 15% seat)
    turn:  [0.35, 0.68],   // key turns 180° about the stem axis                        (≈30%)
    close: [0.48, 0.88],   // upper half closes on the hinge, driven by the turn        (≈25–30%, overlaps the turn)
    hold:  [0.88, 1.00]    // locked: perfectly still                                   (≈10%)
  };
  const ALPHA0 = 9;        // degrees the zero is open at the start
  const F_PASS = 0.30;     // flag length while crossing the keyhole (clearance 60 / flag 144 = 0.41 max)
  const WALL_CLEAR = 157;  // yOff at which the flag has cleared the top of the bottom wall
  const Y_START = 1040;    // logo units below final position: 1 starts fully outside the frame

  /* ---- cubic-bezier easing (same as CSS) ---- */
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = X(t) - x; if (Math.abs(e) < 1e-6) break; const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; if (t < 0 || t > 1) { t = x; for (let i = 0; i < 30; i++) { const v = X(t); if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
      return Y(t);
    };
  }
  const EASE = {
    fade:  bez(0.2, 0, 0, 1),
    rise:  bez(0.22, 0.62, 0.2, 1),      // controlled ease-out: quick approach, long soft landing
    turn:  bez(0.55, 0.04, 0.2, 1),      // custom: lingers at engagement, fast through the middle, soft end
    close: bez(0.45, 0, 0.15, 1)         // accelerates with the key, settles without bounce
  };
  const seg = (u, a) => Math.min(1, Math.max(0, (u - a[0]) / (a[1] - a[0])));

  /* sliding wall: the right half of the bottom wall draws back while the mirrored flag crosses it, then returns */
  const ss = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  function wallDx(yOff, f) {
    const need = Math.min(111, Math.max(0, G.sx1 + f * (G.sx1 - G.flagL) + 28 - G.gx1));   // wall end may not pass x=1096 (start of the corner arc)
    return need * ss((640 - yOff) / 100) * (1 - ss((130 - yOff) / 70));
  }
  function state(u, o) {
    const a0 = (o && o.alpha0 != null) ? o.alpha0 : ALPHA0;
    const pr = seg(u, PHASES.rise), pt = seg(u, PHASES.turn), pc = seg(u, PHASES.close);
    const eT = EASE.turn(pt);
    const theta = Math.PI * eT;                    // 0 = mirrored (flag right) … π = final (flag left)
    const lam = Math.cos(theta);                   // signed flag length factor (+ right, – left)
    const done = u >= PHASES.close[1] - 1e-9;
    const yOff = Y_START * (1 - EASE.rise(pr));
    // The bit (flag) is wider than the keyhole, so it must not cross the wall: while the 1 is inside the wall band
    // (yOff 157..509) the bit is folded to F_PASS (it fits the 60-unit clearance), then it unfolds above the wall.
    const sm = Math.min(1, Math.max(0, (WALL_CLEAR - yOff) / (WALL_CLEAR - 25)));
    const fEnter = F_PASS + (1 - F_PASS) * (sm * sm * (3 - 2 * sm));
    if (o && o.slide) { const f2 = pt > 0 ? Math.abs(lam) : 1; return { u, ringOpacity: EASE.fade(seg(u, PHASES.fade)), yOff, theta, f: f2, side: pt > 0 ? (lam > 1e-6 ? 1 : -1) : 1, alpha: a0 * (1 - EASE.close(pc)), wallDx: wallDx(yOff, f2), final: done }; }
    return {
      u,
      ringOpacity: EASE.fade(seg(u, PHASES.fade)),
      yOff,
      theta, f: pt > 0 ? Math.abs(lam) : fEnter, side: pt > 0 ? (lam > 1e-6 ? 1 : -1) : 1,
      alpha: a0 * (1 - EASE.close(pc)),        // degrees
      final: done
    };
  }

  /* ---- Variant E: motion of the CURRENT app splash (timings/keyframes copied from its CSS), drawn on the D geometry.
     t in seconds, TE = total. All numbers below are the app's own keyframes (lengths x1.1: the new ring is slightly larger). ---- */
  const TE = 1.9, K = 1.1;
  const EASE_E = { ein: bez(.5, 0, .85, .5), a: bez(.35, 0, .3, 1), eo: bez(0, 0, .58, 1), eio: bez(.42, 0, .58, 1), c1: bez(.55, 0, .85, .45), c2: bez(.3, 0, .3, 1) };
  const HAT = [-0.588,-0.612,-0.666,-0.714,-0.728,-0.693,-0.599,-0.437,-0.207,0.077,0.376,0.645,0.843,0.957,0.998,0.995,0.981,0.976,0.988,0.999,0.998,0.996,0.998,1,1];
  function track(t, keys) {            // keys: [time, value, easing-to-next]
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const k0 = keys[i], k1 = keys[i + 1];
      if (t <= k1[0]) return k0[1] + (k1[1] - k0[1]) * (k0[2] ? k0[2]((t - k0[0]) / (k1[0] - k0[0])) : (t - k0[0]) / (k1[0] - k0[0]));
    }
    return keys[keys.length - 1][1];
  }
  function stateE(u, o) {
    const t = u * TE, T0 = .087, D1 = .58;
    const Y0 = Y_START;
    const yOff = track(t, [[T0, Y0, EASE_E.ein], [T0 + .38 * D1, -90 * K, EASE_E.a], [T0 + .58 * D1, 54 * K, EASE_E.a], [T0 + .77 * D1, -27 * K, EASE_E.a], [T0 + .90 * D1, 11 * K, EASE_E.a], [T0 + D1, 0]]);
    // hat (flag): app keyframes, signed scale (negative = mirrored/right)
    let s = HAT[0];
    if (t >= .7) { const p = Math.min(1, (t - .7) / .6) * 24, i = Math.min(23, Math.floor(p)); s = HAT[i] + (HAT[i + 1] - HAT[i]) * (p - i); }
    const sq = track(t, [[.26, 1, EASE_E.eio], [.26 + .45 * .26, .55, EASE_E.eio], [.52, 1]]);
    s *= sq;
    const sm = Math.min(1, Math.max(0, (WALL_CLEAR - yOff) / (WALL_CLEAR - 25)));
    const fCross = F_PASS + (1 - F_PASS) * (sm * sm * (3 - 2 * sm));     // flag must stay narrow while crossing the keyhole wall
    const slide = o && o.slide, f = slide ? Math.abs(s) : Math.min(Math.abs(s), fCross);
    const ang = track(t, [[.8, 72, EASE_E.c1], [.8 + .62 * .6, -2, EASE_E.c2], [.8 + .8 * .6, .9, EASE_E.c2], [1.4, 0]]);   // degrees open (negative = past closed)
    const cl = track(t, [[1.17, 0, EASE_E.eo], [1.17 + .28 * .4, 1, EASE_E.eio], [1.17 + .62 * .4, 2, EASE_E.eio], [1.57, 3]]);
    let sx = 1, sy = 1;
    if (t > 1.17 && t < 1.57) { const q = (t - 1.17) / .4; const kf = [[0, 1, 1], [.28, 1.015, .975], [.62, .995, 1.008], [1, 1, 1]]; for (let i = 0; i < 3; i++) if (q <= kf[i + 1][0]) { const w = EASE_E[i === 0 ? 'eo' : 'eio']((q - kf[i][0]) / (kf[i + 1][0] - kf[i][0])); sx = kf[i][1] + (kf[i + 1][1] - kf[i][1]) * w; sy = kf[i][2] + (kf[i + 1][2] - kf[i][2]) * w; break; } }
    return { u, ringOpacity: EASE_E.eo(Math.min(1, Math.max(0, (t - .06) / .22))), yOff, f, side: s < 0 ? 1 : -1, alpha: ang, sx, sy, wallDx: slide ? wallDx(yOff, f) : undefined, final: t >= 1.57 - 1e-9 };
  }

  /* ---- Variant F: D geometry; the 1 enters as a plain stem (edge-on), then spins 450 deg about its axis:
     edge -> original (flag left) -> edge -> mirrored (flag right) -> edge -> original = final. ---- */
  const TF = 2.2;
  function stateF(u, o) {
    const a0 = (o && o.alpha0 != null) ? o.alpha0 : ALPHA0;
    const pr = seg(u, [0, .30]), ps = seg(u, [.26, .74]), pc = seg(u, [.56, .90]);
    const psi = 2.5 * Math.PI * bez(.4, 0, .25, 1)(ps);          // 0 = edge-on, then +90deg steps
    const lam = -Math.sin(psi);                                     // + = flag right, - = flag left
    return { u, ringOpacity: EASE.fade(seg(u, PHASES.fade)), yOff: Y_START * (1 - EASE.rise(pr)), f: Math.abs(lam), side: lam > 1e-6 ? 1 : -1, alpha: a0 * (1 - EASE.close(pc)), final: u >= .90 - 1e-9 };
  }

  /* ---- Variant G: logo D (flag slope = cut slope, firmer tip) + shortened F motion: plain stem enters, turns 270 deg:
     edge -> mirrored (flag right) -> edge -> final (flag left). ---- */
  const TG = 1.7;
  function stateG(u, o) {
    const a0 = (o && o.alpha0 != null) ? o.alpha0 : ALPHA0;
    const pr = seg(u, [0, .30]), ps = seg(u, [.24, .70]), pc = seg(u, [.50, .90]);
    const psi = 1.5 * Math.PI * bez(.4, 0, .25, 1)(ps), lam = Math.sin(psi);
    return { u, ringOpacity: EASE.fade(seg(u, PHASES.fade)), yOff: Y_START * (1 - EASE.rise(pr)), f: Math.abs(lam), side: lam > 1e-6 ? 1 : -1, alpha: a0 * (1 - EASE.close(pc)), final: u >= .90 - 1e-9 };
  }

  /* ---- Variant H: G geometry; the 1 enters in its REAL shape (flag left). The left end of the bottom wall draws back
     (horizontal) while the flag crosses and returns; then the 1 turns one full 360 deg: original -> edge -> mirrored -> edge -> original. ---- */
  const TH = 2.0, WALL_L = 124;   // flag overlaps the wall by 84 (575 vs 659) + 40 clearance
  function stateH(u, o) {
    const a0 = (o && o.alpha0 != null) ? o.alpha0 : ALPHA0;
    const pr = seg(u, [0, .30]), ps = seg(u, [.30, .76]), pc = seg(u, [.54, .92]);
    const yOff = Y_START * (1 - EASE.rise(pr));
    const psi = 2 * Math.PI * bez(.4, 0, .25, 1)(ps), lam = -Math.cos(psi);
    return { u, ringOpacity: EASE.fade(seg(u, PHASES.fade)), yOff, f: Math.abs(lam), side: lam > 1e-6 ? 1 : -1, alpha: a0 * (1 - EASE.close(pc)),
      wallDxL: WALL_L * ss((640 - yOff) / 100) * (1 - ss((130 - yOff) / 70)), final: u >= .92 - 1e-9 };
  }

  /* ---- Variant J: G geometry; plain stem enters edge-on and turns ONE quarter turn (90 deg) to the final 1 (flag left). ---- */
  const TJ = 1.3;
  function stateJ(u, o) {
    const a0 = (o && o.alpha0 != null) ? o.alpha0 : ALPHA0;
    const pr = seg(u, [0, .36]), ps = seg(u, [.32, .62]), pc = seg(u, [.44, .88]);
    const lam = -Math.sin((Math.PI / 2) * bez(.4, 0, .2, 1)(ps));
    return { u, ringOpacity: EASE.fade(seg(u, PHASES.fade)), yOff: Y_START * (1 - EASE.rise(pr)), f: Math.abs(lam), side: -1, alpha: a0 * (1 - EASE.close(pc)), final: u >= .88 - 1e-9 };
  }

  /* ================= Key-rotation experiments (same frame as variant J: rise 0-.36, turn .30-.62, zero closes .44-.88, total 1.3 s) ================= */
  const ssm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const EK = bez(.4, 0, .2, 1), EKD = bez(.3, .15, .25, 1);
  function kBase(u, o, key) {
    const a0 = (o && o.alpha0 != null) ? o.alpha0 : ALPHA0;
    return { u, ringOpacity: EASE.fade(seg(u, PHASES.fade)), yOff: Y_START * (1 - EASE.rise(seg(u, [0, .36]))), alpha: a0 * (1 - EASE.close(seg(u, [.44, .88]))), key, final: u >= .88 - 1e-9 };
  }
  const pTurn = (u) => seg(u, [.30, .62]);
  // KA: turn about the long axis + limited roll about the axis perpendicular to the screen + mild perspective
  function stateKA(u, o) { const e = EK(pTurn(u)); return kBase(u, o, { phi: 90 * (1 - e), persp: 1700, roll: 6 * Math.sin(Math.PI * e) }); }
  // KB: the flag is already (slightly) visible when the key enters (mirrored, 105 deg) and turns through edge-on to the final 1
  function stateKB(u, o) { const e = EK(pTurn(u)); return kBase(u, o, { phi: 105 * (1 - e), persp: 1700 }); }
  // KC: narrow flag EDGE visible from the start; a short, continuous lead towards the BACK face (slightly darker), then the quarter turn to the front face
  function stateKC(u, o) {
    const p = pTurn(u), phi = p < .30 ? 90 + 28 * ssm(p / .30) : 118 * (1 - EK((p - .30) / .70));
    return kBase(u, o, { phi, persp: 1700, edgeMin: 26 / 144, shade: Math.max(0, Math.min(1, -Math.cos(phi * Math.PI / 180) * 5)) });
  }
  // KD: the stem tips (pitch) about the keyhole, foreshortening the key; the flag is revealed progressively while the key rights itself
  function stateKD(u, o) {
    /* ۱.۴.۷۶: ورود «۱» دیده شود: ورود ~۳۰۰ms با شتاب ملایم (قبلاً در ۲–۳ فریم تمام می‌شد)، بعد چرخش و بسته شدن هم‌زمان */
    const p = seg(u, [.34, .66]), pitch = p < .4 ? 30 * ssm(p / .4) : 30 * (1 - ssm((p - .4) / .6)), phi = 90 * (1 - EK(seg(p, [.25, 1])));
    const a0 = (o && o.alpha0 != null) ? o.alpha0 : ALPHA0;
    return { u, ringOpacity: EASE.fade(seg(u, PHASES.fade)), yOff: Y_START * (1 - EKD(seg(u, [.04, .42]))), alpha: a0 * (1 - EASE.close(seg(u, [.44, .88]))), key: { phi, persp: 1700, pitch }, final: u >= .88 - 1e-9 };
  }

  // KE (my suggested combination of KB + KC): flag visible from the entry, back face slightly darker while it is mirrored, then it flips through the edge to the final 1
  function stateKE(u, o) { const e = EK(pTurn(u)), phi = 108 * (1 - e); return kBase(u, o, { phi, persp: 1700, shade: Math.max(0, Math.min(1, -Math.cos(phi * Math.PI / 180) * 5)) }); }

  function stats(durationSec) {
    const o = {}; for (const k in PHASES) o[k] = PHASES[k].map(v => +(v * durationSec).toFixed(3)); return o;
  }

  const A = { PHASES, EASE, state, stateE, stateF, stateG, stateH, stateJ, stateKA, stateKB, stateKC, stateKD, stateKE, TJ, TH, TE, TF, TG, stats, ALPHA0, Y_START, bez };
  if (typeof module !== 'undefined') module.exports = A; else root.QeroAnim = A;
})(typeof window !== 'undefined' ? window : globalThis);
