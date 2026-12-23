// ships.js — original fleet designs for "The Breaking of the Halcyra Ring".
//  * Aurelian Hegemony "Spear of Vael" lance-dreadnought: needle hull, forked prow
//    with a spinal lance emitter between the tines, a dorsal ridge of swept blade-fins,
//    swept rear wings carrying engine pods. Gunmetal with gold banding.
//  * Tidewarden Compact "Cradle" crescent carrier: a swept crescent hull wrapped around
//    a long central core, bone-white with teal pinstripe light.
// Local frame: forward +X, up +Z, lateral Y. Lengths in scene units.
import { MB, rng, add, sub, mul, norm, cross, lerp, ringFromHalf } from './geo.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const smooth = (t) => t * t * (3 - 2 * t);

// ---------------------------------------------------------------- Hegemony
// material slots: 0 hull, 1 greeble, 2 gold trim, 3 engine glow, 4 window strip, 5 lance core
export function lance(seed = 7, detail = 1) {
  const R = rng(seed);
  const mb = new MB();
  const half = [[0, 1.15], [0.28, 1.1], [0.62, 0.86], [0.92, 0.38], [1, 0.0], [0.86, -0.42], [0.5, -0.72], [0.18, -0.82], [0, -0.84]];
  // main hull x -12 .. 7
  const rings = [];
  const S = 46;
  for (let i = 0; i <= S; i++) {
    const t = i / S, x = -12 + 19 * t;
    let w = 2.0 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.4));
    let h = 1.05 + 0.15 * Math.sin(Math.PI * t);
    if (t > 0.72) { const k = smooth((t - 0.72) / 0.28); w *= 1 - 0.38 * k; h *= 1 - 0.3 * k; }
    // armour bands: slight steps every few rings
    const band = (i % 6 === 0) ? 1.035 : 1.0;
    rings.push(ringFromHalf(half, [x, 0, 0], w * band, h * band, [Y, Z]));
  }
  mb.loft(rings, 0);
  const hullQuads = mb.hull.slice();
  // gold armour collars
  for (const x of [-11.2, -6.5, -1.2, 4.2]) {
    const t = (x + 12) / 19;
    let w = 2.0 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.4)), h = 1.05 + 0.15 * Math.sin(Math.PI * t);
    if (t > 0.72) { const k = smooth((t - 0.72) / 0.28); w *= 1 - 0.38 * k; h *= 1 - 0.3 * k; }
    const r0 = ringFromHalf(half, [x - 0.12, 0, 0], w * 1.06, h * 1.06, [Y, Z]);
    const r1 = ringFromHalf(half, [x + 0.12, 0, 0], w * 1.06, h * 1.06, [Y, Z]);
    mb.loft([r0, r1], 2, true, true, false);
  }
  // forked prow tines
  for (const side of [-1, 1]) {
    const tr = [];
    const TS = 18;
    for (let i = 0; i <= TS; i++) {
      const t = i / TS, x = 5.4 + 5.6 * t;
      const y = side * (0.95 + 0.75 * t - 0.85 * t * t);
      const w = 0.78 * (1 - 0.9 * Math.pow(t, 1.6)) + 0.03;
      const h = 0.8 * (1 - 0.8 * Math.pow(t, 1.2)) + 0.04;
      tr.push(ringFromHalf(half, [x, y, -0.08 * t], w, h, [Y, Z]));
    }
    mb.loft(tr, 0);
    // gold edge strip along tine top
    for (let i = 0; i < 6; i++) {
      const t = i / 6, x = 5.8 + 4.6 * t, tt = (x - 5.4) / 5.6;
      mb.box([x, side * (0.95 + 0.75 * tt - 0.85 * tt * tt), 0.8 * (1 - 0.8 * Math.pow(tt, 1.2)) + 0.02], X, Y, Z, 0.36, 0.05, 0.05, 2);
    }
    // inner face emitter rails (glow toward the lance)
    mb.box([8.0, side * 0.55, -0.05], X, [0, 0, 1], [0, -side, 0], 2.0, 0.14, 0.05, 5);
  }
  // lance emitter core between the tines
  mb.cyl([6.6, 0, -0.05], X, 0.34, 0.7, 20, 1, 'both');
  mb.cyl([7.2, 0, -0.05], X, 0.24, 0.45, 20, 5, 'both');
  for (let k = 0; k < 4; k++) mb.cyl([6.4 + k * 0.08, 0, -0.05], X, 0.46 - k * 0.03, 0.04, 20, 2, 'both');

  // dorsal ridge of swept blade fins
  for (let i = 0; i < 9; i++) {
    const x0 = -9.5 + i * 1.7;
    const t = (x0 + 12) / 19;
    const base = 1.15 + 0.15 * Math.sin(Math.PI * t) - 0.05;
    const ht = (i < 2 ? 2.1 : 1.6 - i * 0.12) * (0.9 + R() * 0.2);
    const sweep = 1.1;
    const th = 0.07;
    // fin as a thin quad prism
    const p0 = [x0, 0, base], p1 = [x0 + 1.4, 0, base], p2 = [x0 + 1.4 - sweep * 0.2, 0, base + ht * 0.55], p3 = [x0 - sweep, 0, base + ht];
    const outl = [p0, p1, p2, p3];
    const A = outl.map((p) => mb.v(add(p, [0, -th, 0]))), B = outl.map((p) => mb.v(add(p, [0, th, 0])));
    mb.f([A[3], A[2], A[1], A[0]], i < 2 ? 0 : 0); mb.f(B, 0);
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; mb.f([A[k], A[k2], B[k2], B[k]], 2); }
    // fin running lights
    mb.box(add(p3, [0.05, 0, -0.06]), X, Y, Z, 0.06, 0.09, 0.08, 4);
  }
  // command citadel near rear: stacked stepped blocks + antenna spires
  let zc = 1.25;
  for (let k = 0; k < 5; k++) {
    const a = 1.8 - k * 0.28, b = 0.95 - k * 0.14, h = 0.28;
    mb.box([-8.2 + k * 0.18, 0, zc], X, Y, Z, a, b, h, k === 4 ? 2 : 1);
    zc += h;
  }
  mb.box([-7.6, 0, zc], X, Y, Z, 0.55, 0.42, 0.14, 4); // bridge window band
  mb.box([-7.6, 0, zc + 0.14], X, Y, Z, 0.6, 0.48, 0.1, 2);
  for (const [dx, dy, hh] of [[-8.6, 0.3, 1.6], [-8.9, -0.25, 1.1], [-8.3, -0.4, 0.8]]) mb.cyl([dx, dy, zc], Z, 0.03, hh, 6, 1);
  // ventral keel
  {
    const outl = [[-10, 0, -0.8], [3, 0, -0.75], [-1, 0, -1.6], [-9, 0, -1.4]];
    const th = 0.12;
    const A = outl.map((p) => mb.v(add(p, [0, -th, 0]))), B = outl.map((p) => mb.v(add(p, [0, th, 0])));
    mb.f([A[3], A[2], A[1], A[0]], 0); mb.f(B, 0);
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; mb.f([A[k], A[k2], B[k2], B[k]], 2); }
  }
  // swept rear wings with engine pods
  for (const side of [-1, 1]) {
    const root = [-6, side * 1.9, -0.1], rootB = [-10.8, side * 1.9, -0.1];
    const tip = [-10.2, side * 6.2, -0.55], tipB = [-12.4, side * 6.2, -0.55];
    const th = 0.13;
    const outl = [root, tip, tipB, rootB];
    const A = outl.map((p) => mb.v(add(p, [0, 0, -th]))), B = outl.map((p) => mb.v(add(p, [0, 0, th])));
    mb.f([A[3], A[2], A[1], A[0]], 0); mb.f(B, 0);
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; mb.f([A[k], A[k2], B[k2], B[k]], 2); }
    mb.hull.push([add(rootB, [0, 0, th]), add(root, [0, 0, th]), add(tip, [0, 0, th]), add(tipB, [0, 0, th])].reverse());
    // pod
    const pc = [-12.6, side * 6.2, -0.55];
    mb.cyl(pc, X, 0.55, 4.2, 16, 0, 'none', 0.42);
    mb.cyl(add(pc, [4.2, 0, 0]), X, 0.42, 0.9, 16, 0, 'end', 0.05);
    for (let k = 0; k < 3; k++) mb.cyl(add(pc, [0.6 + k * 1.1, 0, 0]), X, 0.6, 0.12, 16, 2, 'both', 0.6);
    mb.cyl(add(pc, [-0.42, 0, 0]), [-1, 0, 0], 0.4, 0.01, 16, 3, 'both');
    mb.cyl(add(pc, [-0.5, 0, 0]), X, 0.4, 0.5, 16, 1, 'none', 0.55); // flared bell
    // wingtip light
    mb.box(add(tip, [0.3, side * 0.05, 0.14]), X, Y, Z, 0.08, 0.08, 0.06, 4);
  }
  // main engine block: 3 big + 4 small nozzles on rear cap
  for (const [y, z, r] of [[0, 0.15, 0.62], [-1.25, 0.05, 0.5], [1.25, 0.05, 0.5], [-0.65, -0.55, 0.32], [0.65, -0.55, 0.32], [-0.65, 0.85, 0.3], [0.65, 0.85, 0.3]]) {
    mb.cyl([-12, y, z], [-1, 0, 0], r, 0.55, 18, 1, 'none', r * 1.18);
    mb.cyl([-12.46, y, z], [-1, 0, 0], r * 1.08, 0.01, 18, 3, 'end');
  }
  // turret batteries along the shoulders
  const tq = hullQuads.filter((q) => { const c = lerp(q[0], q[2], 0.5); return c[2] > 0.55 && c[2] < 1.05 && c[0] > -9 && c[0] < 5; });
  for (let i = 0; i < 26 * detail; i++) {
    const q = tq[Math.floor(R() * tq.length)];
    const c = lerp(lerp(q[0], q[1], R()), lerp(q[3], q[2], R()), R());
    const n = norm(cross(sub(q[1], q[0]), sub(q[3], q[0])));
    const big = R() < 0.3;
    const r = big ? 0.26 : 0.14;
    mb.cyl(c, n, r, r * 0.6, 12, 1);
    const top = add(c, mul(n, r * 0.6));
    mb.box(top, X, norm(cross(n, X)), n, r * 0.8, r * 0.7, r * 0.5, 2);
    for (const off of big ? [-0.35, 0.35] : [0]) {
      const bdir = norm(add(X, mul(n, 0.15)));
      mb.cyl(add(add(top, mul(n, r * 0.25)), mul(norm(cross(n, X)), off * r)), bdir, r * 0.12, r * (big ? 3.2 : 2.4), 6, 1);
    }
  }
  // greebles over the hull
  mb.greeble({ quads: hullQuads, count: Math.round(2600 * detail), rnd: R, minS: 0.05, maxS: 0.42, maxH: 0.9, mats: [1, 1, 1, 0, 2], stack: 0.35, pipes: 0.12 });
  // trench window strips along the flanks
  for (let i = 0; i < 90 * detail; i++) {
    const x = -11 + R() * 16.5, side = R() < 0.5 ? -1 : 1;
    const t = (x + 12) / 19;
    let w = 2.0 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.4));
    if (t > 0.72) w *= 1 - 0.38 * smooth((t - 0.72) / 0.28);
    const z = -0.3 + R() * 0.6;
    mb.box([x, side * (w * (1.0 - 0.1 * Math.abs(z)) + 0.0), z], X, Z, [0, side, 0], 0.15 + R() * 0.5, 0.012, 0.02, 4);
  }
  return mb;
}

// ---------------------------------------------------------------- Tidewarden
// slots: 0 bone hull, 1 greeble (warm grey), 2 teal emissive, 3 engine glow, 4 window strip, 5 dark inset
export function cradle(seed = 11, detail = 1) {
  const R = rng(seed);
  const mb = new MB();
  const half = [[0, 0.5], [0.45, 0.46], [0.85, 0.28], [1, 0], [0.8, -0.3], [0.4, -0.46], [0, -0.5]];
  const Rad = 9, th0 = (78 * Math.PI) / 180;
  const S = 80;
  const rings = [];
  for (let i = 0; i <= S; i++) {
    const s = -1 + (2 * i) / S, th = s * th0;
    const c = [-Rad * Math.cos(th) + Rad * 0.25, Rad * Math.sin(th), 0.15 * Math.abs(s) * Math.abs(s)];
    const tang = norm([Rad * Math.sin(th), Rad * Math.cos(th), 0]);
    const radial = norm(cross(tang, Z)); // in-plane, perpendicular to the arc
    const taper = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.2)), 0.55);
    const w = 0.12 + 1.85 * taper, h = 0.06 + 0.72 * taper;
    rings.push(ringFromHalf(half, c, w, h, [radial, Z]));
  }
  mb.loft(rings, 0);
  const crescentQuads = mb.hull.slice();
  // teal pinstripes along the arc (both faces)
  for (let i = 2; i < S - 2; i += 1) {
    const s = -1 + (2 * i) / S, th = s * th0;
    const taper = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.2)), 0.55);
    const c = [-Rad * Math.cos(th) + Rad * 0.25, Rad * Math.sin(th), 0.15 * s * s];
    const tang = norm([Rad * Math.sin(th), Rad * Math.cos(th), 0]);
    const radial = norm(cross(tang, Z));
    const w = 0.12 + 1.85 * taper, h = 0.06 + 0.72 * taper;
    for (const zz of [1, -1]) {
      const p = add(c, add(mul(radial, w * 0.62), mul(Z, zz * (h * 0.4))));
      mb.box(p, tang, radial, mul(Z, zz), (Math.PI * Rad * th0 * 2) / S / 2 * 0.95, 0.025, 0.02, 2);
    }
    // inner-edge hangar slit glow
    if (Math.abs(s) < 0.75 && i % 2 === 0) {
      const p = add(c, mul(radial, -w * 0.98));
      mb.box(p, tang, Z, mul(radial, -1), (Math.PI * Rad * th0 * 2) / S * 0.45, h * 0.12, 0.03, 4);
    }
  }
  // horn-tip emitters
  for (const sg of [-1, 1]) {
    const th = sg * th0;
    const c = [-Rad * Math.cos(th) + Rad * 0.25, Rad * Math.sin(th), 0.15];
    const tang = norm([Rad * Math.sin(th), Rad * Math.cos(th), 0]);
    mb.cyl(c, mul(tang, sg), 0.16, 1.2, 10, 2, 'both', 0.02);
  }
  // central core hull: long ellipsoid through the crescent's back, pointing forward
  const coreHalf = [[0, 1], [0.5, 0.88], [0.9, 0.42], [1, 0], [0.9, -0.42], [0.5, -0.88], [0, -1]];
  const cr = [];
  const CS = 40;
  for (let i = 0; i <= CS; i++) {
    const t = i / CS, x = -10 + 21 * t;
    const prof = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.6);
    const w = 0.15 + 1.55 * prof, h = 0.1 + 1.25 * prof;
    cr.push(ringFromHalf(coreHalf, [x, 0, 0.25], w, h, [Y, Z]));
  }
  const before = mb.hull.length;
  mb.loft(cr, 0);
  const coreQuads = mb.hull.slice(before);
  // dorsal bridge dome + sensor crown
  mb.cyl([1.5, 0, 1.35], Z, 0.75, 0.25, 24, 0, 'none', 0.62);
  mb.cyl([1.5, 0, 1.6], Z, 0.62, 0.25, 24, 4, 'none', 0.5);
  mb.cyl([1.5, 0, 1.85], Z, 0.5, 0.12, 24, 0, 'end', 0.2);
  mb.cyl([1.5, 0, 1.95], Z, 0.03, 1.4, 6, 1);
  // engine cluster on the core's tail (teal)
  for (const [y, z] of [[0, 0.25], [0.6, 0.65], [-0.6, 0.65], [0.6, -0.15], [-0.6, -0.15]]) {
    mb.cyl([-9.4, y, z], [-1, 0, 0], 0.3, 0.8, 16, 1, 'none', 0.36);
    mb.cyl([-9.5, y, z], [-1, 0, 0], 0.3, 0.01, 16, 3, 'end');
  }
  // teal spine stripe on the core
  for (let i = 0; i < 30; i++) {
    const x = -8 + i * 0.6;
    const t = (x + 10) / 21;
    const prof = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.6);
    mb.box([x, 0, 0.25 + 0.1 + 1.25 * prof - 0.01], X, Y, Z, 0.24, 0.035, 0.02, 2);
  }
  // point-defence turrets on the crescent
  for (let i = 0; i < 40 * detail; i++) {
    const q = crescentQuads[Math.floor(R() * crescentQuads.length)];
    const c = lerp(lerp(q[0], q[1], R()), lerp(q[3], q[2], R()), R());
    const n = norm(cross(sub(q[1], q[0]), sub(q[3], q[0])));
    if (Math.abs(n[2]) < 0.6) continue;
    mb.cyl(c, n, 0.11, 0.08, 10, 1);
    const top = add(c, mul(n, 0.08));
    mb.cyl(top, n, 0.08, 0.08, 10, 0, 'end', 0.04);
    mb.cyl(add(top, mul(n, 0.05)), norm(add(X, mul(n, 0.2))), 0.015, 0.3, 5, 1);
  }
  mb.greeble({ quads: crescentQuads, count: Math.round(1400 * detail), rnd: R, minS: 0.04, maxS: 0.3, maxH: 0.5, mats: [0, 0, 1, 5], stack: 0.2 });
  mb.greeble({ quads: coreQuads, count: Math.round(1300 * detail), rnd: R, minS: 0.04, maxS: 0.35, maxH: 0.6, mats: [0, 1, 1, 5], stack: 0.3, pipes: 0.1 });
  return mb;
}

// ---------------------------------------------------------------- fighters
// Hegemony "Thorn" interceptor (forward +X): split-delta. slots 0 hull,1 dark,2 engine
export function thorn() {
  const mb = new MB();
  const pts = [[0.9, 0, 0], [-0.5, 0.55, -0.02], [-0.35, 0.15, 0], [-0.6, 0, 0], [-0.35, -0.15, 0], [-0.5, -0.55, -0.02]];
  const th = 0.05;
  const A = pts.map((p) => mb.v(add(p, [0, 0, -th]))), B = pts.map((p) => mb.v(add(p, [0, 0, th])));
  mb.f([...A].reverse(), 0); mb.f(B, 0);
  for (let k = 0; k < pts.length; k++) { const k2 = (k + 1) % pts.length; mb.f([A[k], A[k2], B[k2], B[k]], 1); }
  mb.cyl([-0.4, 0, 0.04], X, 0.09, 0.9, 8, 1, 'end', 0.03);
  mb.cyl([-0.62, 0, 0.04], X, 0.07, 0.02, 8, 2, 'both');
  return mb;
}
// Tidewarden "Petrel" fighter: ring-wing. slots 0 hull,1 dark,2 engine
export function petrel() {
  const mb = new MB();
  mb.cyl([-0.5, 0, 0], X, 0.1, 1.2, 10, 0, 'end', 0.02);
  // ring wing
  const K = 16, rr = 0.42;
  const a = [], b = [];
  for (let i = 0; i < K; i++) {
    const t = (i / K) * Math.PI * 2;
    const o = [0, Math.cos(t) * rr, Math.sin(t) * rr];
    a.push(mb.v(add([-0.45, 0, 0], o))); b.push(mb.v(add([-0.15, 0, 0], mul(o, 0.92))));
  }
  for (let i = 0; i < K; i++) { const j = (i + 1) % K; mb.f([a[i], a[j], b[j], b[i]], 0); }
  for (const t of [0, Math.PI / 2, Math.PI, 1.5 * Math.PI]) mb.box([-0.3, Math.cos(t) * rr * 0.5, Math.sin(t) * rr * 0.5], X, [0, -Math.sin(t), Math.cos(t)], [0, Math.cos(t), Math.sin(t)], 0.12, 0.015, 0.0, 1, true);
  mb.cyl([-0.52, 0, 0], X, 0.08, 0.02, 8, 2, 'both');
  return mb;
}
