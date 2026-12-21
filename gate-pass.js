/**
 * Gate Pass: a rounded campus pass plinth holding five digital exit passes.
 * Pointing lifts one pass upright while neighbors fan by distance on the 700ms ease.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, proj, rad, ringAt, rrect, run, seg,
  tdone, tset, tval, tween, disposer, mk, place, pointer, reflect, register,
} = HL;

const N = 5, W = 78, H = 50, G = 16, TW = 20, TH = 7, TABS = [8, 29, 50], TK = 1.6;
const REST = -12, BACK = -22, FWD = 18, LIFT = 16;
const X0 = -6, X1 = W + 6, Y0 = -10, Y1 = (N - 1) * G + 10, WH = 19, WR = 6, WT = 2.6;
const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());

function plinth(P, front, outer, inner) {
  const far = [
    [poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, WH)))), "sil"],
    [poly(ringAt(P, inner, WH)), "nf"],
    [open(ringAt(P, run(inner, (q) => !front(q)), 2.5)), "nf lo"],
  ];
  const iF = LR(ringAt(P, run(inner, front), WH));
  const oT = LR(ringAt(P, run(outer, front), WH));
  const oB = LR(ringAt(P, run(outer, front), 0));
  const hx = (X0 + X1) / 2, onFront = (ring) => ring.map((q) => P(q.u, Y1, q.v));
  const near = [
    [poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), "fo"],
    [open(oT), "nf lo"], [open(iF), "nf"],
    [open([oT[0], ...oB, oT[oT.length - 1]]), "nf sil"],
    [poly(onFront(rrect(hx - 10, 6.5, hx + 10, 12, 2.8, 5))), "nf"],
    [poly(onFront(rrect(hx - 8.2, 8, hx + 8.2, 10.5, 1.3, 5))), "nf lo"],
  ];
  return { far, near };
}

function passShape(i) {
  const n = N - i, t0 = TABS[(N - 1 - i) % 3];
  const shape = fillet(
    [[0, 0], [W, 0], [W, H], [t0 + TW, H], [t0 + TW, H + TH], [t0, H + TH], [t0, H], [0, H]],
    [1, 1, 3.2, 1.8, 2.2, 2.2, 1.8, 3.2],
  );
  return { n, t0, shape };
}

function pose(P, i, t0, shape, th, lift) {
  const yb = i * G, s = Math.sin(rad(th)), c = Math.cos(rad(th));
  const w = (u, v) => P(u, yb + v * s, v * c + lift);
  const wb = (u, v) => P(u, yb + v * s - TK * c, v * c + TK * s + lift);
  const punch = [], seal = [];
  for (let k = 0; k < 5; k++) punch.push(w(t0 + TW / 2 + (k - 2) * 3.1, H + TH / 2));
  for (let k = 0; k < 4; k++) seal.push(w(W - 14 + (k % 2) * 4.5, 14 + Math.floor(k / 2) * 4.5));
  return {
    back: poly(shape.map((p) => wb(p[0], p[1]))),
    face: poly(shape.map((p) => w(p[0], p[1]))),
    head: seg(w(7, H - 10), w(W - 7, H - 10)),
    lines: [H - 18, H - 25, H - 32].map((v) => seg(w(7, v), w(W - 22, v))).join(""),
    punch, seal,
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[X0, Y0, 0], [X1, Y1, -8], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, H + TH], [X1, Y0, H + TH + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const outer = rrect(X0, Y0, X1, Y1, WR, 6), inner = rrect(X0 + WT, Y0 + WT, X1 - WT, Y1 - WT, WR - WT, 6);
  const paths = plinth(P, front, outer, inner);

  const g = mk("g", {}, svg);
  reflect(svg, g, P, front, outer, 0, 14);
  for (const [d, cls] of paths.far) mk("path", { d, class: cls }, g);

  const cards = [];
  for (let i = 0; i < N; i++) {
    const { n, t0, shape } = passShape(i), grp = mk("g", {}, g);
    const back = mk("path", { class: "lo" }, grp), face = mk("path", { class: "sil" }, grp);
    const head = mk("path", { class: "nf" }, grp), lines = mk("path", { class: "nf lo" }, grp);
    const punch = Array.from({ length: 5 }, (_, k) => mk("circle", { r: 0.95, class: "dot " + (k === n - 1 ? "m" : "off") }, grp));
    const seal = Array.from({ length: 4 }, () => mk("circle", { r: 1.05, class: "dot off" }, grp));
    cards.push({ n, t0, shape, back, face, head, lines, punch, seal, a: tween(REST), z: tween(0) });
  }
  for (const [d, cls] of paths.near) mk("path", { d, class: cls }, g);

  const hitCenters = cards.map((_, i) => P(W / 2, i * G + H * 0.72 * Math.sin(rad(REST)), H * 0.72 * Math.cos(rad(REST))));
  const restIndex = 2;
  let active = -1;

  function draw(now) {
    let moving = false;
    for (let i = 0; i < N; i++) {
      const c = cards[i], th = tval(c.a, now), lift = tval(c.z, now);
      if (!tdone(c.a, now) || !tdone(c.z, now)) moving = true;
      const p = pose(P, i, c.t0, c.shape, th, lift), lit = active === -1 ? i === restIndex : i === active;
      c.back.setAttribute("d", p.back); c.face.setAttribute("d", p.face);
      c.head.setAttribute("d", p.head); c.lines.setAttribute("d", p.lines);
      c.face.classList.toggle("hi", lit);
      for (let k = 0; k < 5; k++) {
        place(c.punch[k], p.punch[k]);
        c.punch[k].setAttribute("class", "dot " + (lit && k === c.n - 1 ? "" : k === c.n - 1 ? "m" : "off"));
      }
      for (let k = 0; k < 4; k++) {
        place(c.seal[k], p.seal[k]);
        c.seal[k].setAttribute("class", "dot " + (lit ? "m" : "off"));
      }
    }
    return moving;
  }

  const loop = register(stage, (_, now) => draw(now));
  function choose(idx) {
    if (idx === active) return;
    active = idx;
    const now = performance.now();
    for (let i = 0; i < N; i++) {
      const c = cards[i], d = Math.abs(i - (active === -1 ? restIndex : active)) * stag;
      tset(c.a, active === -1 ? REST : i === active ? 0 : i < active ? BACK : FWD, now, d);
      tset(c.z, active === -1 ? 0 : i === active ? LIFT : 0, now, d);
    }
    read.textContent = active === -1 ? "rest" : `pass 0${cards[active].n}`;
    loop.wake();
  }

  function hitTest([sx, sy]) {
    let best = -1, bestD = 38;
    for (let i = 0; i < N; i++) {
      const d = Math.hypot((sx - hitCenters[i][0]) * 0.55, sy - hitCenters[i][1]);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  bag.add(pointer(stage, { move: (pt) => choose(hitTest(pt)), down: (pt) => choose(hitTest(pt)), leave: () => choose(-1) }));
  bag.add(loop.unregister);
  read.textContent = "rest";
  draw(performance.now());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "gate-pass",
  means: "Five campus gate passes in a plinth; pointing lifts one pass upright while neighbors fan by distance.",
  rules: [1, 2, 4, 5, 8, 9, 10],
  range: [25, 45, 70],
  tour: [[155, 118], [202, 146], [244, 174], null],
  mount,
});
