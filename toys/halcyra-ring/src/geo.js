// geo.js — tiny mesh-building kit for Halcyra Ring ships.
// Pure JS arrays; MB.upload() pushes everything to Blender in one bulk call.
import bpy from 'bpy';
const D = bpy.data;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export class MB {
  constructor() { this.P = []; this.F = []; this.S = []; this.M = []; this.hull = []; }
  v(p) { this.P.push(p[0], p[1], p[2]); return this.P.length / 3 - 1; }
  f(idx, m = 0) { for (const i of idx) this.F.push(i); this.S.push(idx.length); this.M.push(m); }
  get nv() { return this.P.length / 3; }

  // Oriented box: center c, unit axes u,v,n, half sizes a,b, height h (extruded along n from c).
  box(c, u, v, n, a, b, h, m = 1, bottom = false) {
    const base = [];
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) base.push(add(c, add(mul(u, su * a), mul(v, sv * b))));
    const top = base.map((p) => add(p, mul(n, h)));
    const i0 = base.map((p) => this.v(p)), i1 = top.map((p) => this.v(p));
    this.f([i1[0], i1[1], i1[2], i1[3]], m);
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; this.f([i0[k], i0[k2], i1[k2], i1[k]], m); }
    if (bottom) this.f([i0[3], i0[2], i0[1], i0[0]], m);
    return { top, base };
  }

  // Cylinder / tube along axis d from c, radius r, length L, k sides. cap: 'both'|'end'|'none'
  cyl(c, d, r, L, k = 12, m = 1, cap = 'both', r2 = null) {
    d = norm(d);
    const ref = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = norm(cross(d, ref)), v = cross(d, u);
    const rr = r2 ?? r;
    const a = [], b = [];
    for (let i = 0; i < k; i++) {
      const t = (i / k) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
      const o = add(mul(u, cs), mul(v, sn));
      a.push(this.v(add(c, mul(o, r))));
      b.push(this.v(add(add(c, mul(d, L)), mul(o, rr))));
    }
    for (let i = 0; i < k; i++) { const j = (i + 1) % k; this.f([a[i], a[j], b[j], b[i]], m); }
    if (cap === 'both' || cap === 'start') this.f([...a].reverse(), m);
    if (cap === 'both' || cap === 'end') this.f(b, m);
    return { a, b, u, v };
  }

  // Loft rings. rings: array of arrays of points (same count). closed ring. caps.
  loft(rings, m = 0, capStart = true, capEnd = true, recordHull = true) {
    const K = rings[0].length;
    const ids = rings.map((r) => r.map((p) => this.v(p)));
    for (let s = 0; s < rings.length - 1; s++) {
      for (let i = 0; i < K; i++) {
        const j = (i + 1) % K;
        const q = [ids[s][i], ids[s][j], ids[s + 1][j], ids[s + 1][i]];
        this.f(q, m);
        if (recordHull) this.hull.push([rings[s][i], rings[s][j], rings[s + 1][j], rings[s + 1][i]]);
      }
    }
    if (capStart) this.f([...ids[0]].reverse(), m);
    if (capEnd) this.f(ids[ids.length - 1], m);
    return ids;
  }

  // Scatter greebles on recorded hull quads. opts: {count, rnd, minS, maxS, maxH, mats:[..], filter(c,n)}
  greeble(o) {
    const R = o.rnd;
    const quads = o.quads ?? this.hull;
    // area-weighted pick
    const areas = quads.map((q) => len(cross(sub(q[2], q[0]), sub(q[3], q[1]))) * 0.5);
    const cum = []; let tot = 0; for (const a of areas) { tot += a; cum.push(tot); }
    let placed = 0, tries = 0;
    while (placed < o.count && tries < o.count * 6) {
      tries++;
      const x = R() * tot; let lo = 0, hi = cum.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < x) lo = mid + 1; else hi = mid; }
      const q = quads[lo];
      const s = R(), t = R();
      const c = lerp(lerp(q[0], q[1], s), lerp(q[3], q[2], s), t);
      let n = norm(cross(sub(q[1], q[0]), sub(q[3], q[0])));
      if (o.flip) n = mul(n, -1);
      if (o.filter && !o.filter(c, n)) continue;
      // tangent along the loft direction (q0->q3) so greebles align with hull flow
      let u = sub(q[3], q[0]); u = norm(sub(u, mul(n, dot(u, n))));
      const v = cross(n, u);
      const sc = o.minS + (o.maxS - o.minS) * Math.pow(R(), 2.2);
      const a = sc * (0.4 + R() * 1.4), b = sc * (0.3 + R() * 0.9);
      const h = sc * o.maxH * (0.15 + R() * R());
      const m = o.mats[Math.floor(R() * o.mats.length)];
      const cc = add(c, mul(n, -0.01 * sc));
      this.box(cc, u, v, n, a, b, h, m);
      if (R() < (o.stack ?? 0.3)) {
        const top = add(cc, mul(n, h));
        this.box(add(top, add(mul(u, (R() - 0.5) * a), mul(v, (R() - 0.5) * b))), u, v, n, a * (0.2 + R() * 0.5), b * (0.2 + R() * 0.5), h * (0.3 + R()), m);
      }
      if (o.pipes && R() < o.pipes) {
        this.cyl(add(cc, add(mul(n, sc * 0.05), mul(v, b * 1.1))), u, sc * 0.06, a * 2.5, 6, m, 'none');
      }
      placed++;
    }
    return placed;
  }

  upload(name, mats, coll) {
    let me = D.meshes.get(name);
    let ob = D.objects.get(name);
    if (!me) me = D.meshes.new(name);
    if (!ob) { ob = D.objects.new(name, me); (coll ?? bpy.context.scene.collection).objects.link(ob); }
    me.materials.clear();
    for (const m of mats) me.materials.append(m);
    bpy.data.meshes; // keep
    return { ob, me, arrays: { object: name, positions: new Float32Array(this.P), face_vertices: new Int32Array(this.F), face_sizes: new Int32Array(this.S), material_indices: new Int32Array(this.M) } };
  }
}

// profile: half-profile list of [y,z] from top center (y=0) round to bottom center (y=0), mirrored to a full ring.
export function ringFromHalf(half, center, w, h, axes) {
  const [U, V] = axes; // U lateral, V up
  const pts = [];
  const full = [...half];
  for (let i = half.length - 2; i >= 1; i--) full.push([-half[i][0], half[i][1]]);
  for (const [y, z] of full) pts.push(add(center, add(mul(U, y * w), mul(V, z * h))));
  return pts;
}
