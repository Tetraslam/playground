// scene.js — assemble "The Breaking of the Halcyra Ring".
// Run: ba --session halcyra script src/scene.js --root <toy> --module_paths <toy>/src --params '{...}'
import bpy from 'bpy';
import { Vector, Matrix, Quaternion } from 'mathutils';
import { MB, rng, add, sub, mul, norm, cross, dot, lerp, len } from './geo.js';
import { lance, cradle, thorn, petrel } from './ships.js';
import * as M from './mats.js';
import { planet, sky, shipyardRing } from './world.js';
import { fireMaterial, fireball, debris } from './fx.js';
const D = bpy.data, C = bpy.context;
const ROOT = params.root;

await ba.session.reset({ width: params.w ?? 1920, height: params.h ?? 804 });
const scn = C.scene;

// ------------------------------------------------------------------ layout
const R = 20000, ALT = 3000, Rr = R + ALT;
const PC = [0, 0, -Rr];                       // planet centre (camera sits at ring altitude)
const sunDir = norm(params.sunDir ?? [0.55, 0.35, 0.42]);      // toward the sun: upper right, slightly behind camera
const ringC = add(PC, params.ringOff ?? [30, -40, -28]);        // ring centre offset -> ring passes beside/below camera
const ringA = [0, 0, 1];
const ringB = norm(params.ringDir ?? [-0.62, 1, 0]);            // ring heads away to the left
const cam = params.cam ?? { loc: [120, -60, 25], target: [-260, 420, -160], lens: 20, roll: 0 };
const L = params.layout ?? {};

// ------------------------------------------------------------------ materials
const heg = {
  hull: M.hull('HegHull', { base: [0.13, 0.135, 0.155], alt: [0.27, 0.27, 0.3], metal: 0.45, rough: 0.38, scale: 1.4, emitColor: [1.0, 0.78, 0.45], emitStrength: params.winHeg ?? 8, windowScale: 22, windowDensity: params.winDensity ?? 0.018 }),
  greeble: M.hull('HegGreeble', { base: [0.14, 0.143, 0.155], alt: [0.28, 0.28, 0.3], metal: 0.5, rough: 0.5, scale: 3 }),
  gold: M.simple('HegGold', [0.85, 0.55, 0.18], { metal: 1, rough: 0.28 }),
  engine: M.emission('HegEngine', [0.75, 0.82, 1.0], params.hegEngine ?? 25),
  window: M.emission('HegWindow', [1.0, 0.75, 0.4], 18),
  lance: M.emission('HegLanceCore', [1.0, 0.72, 0.25], 160),
};
const tide = {
  hull: M.hull('TideHull', { base: [0.62, 0.6, 0.55], alt: [0.78, 0.76, 0.7], metal: 0.15, rough: 0.48, scale: 1.2, emitColor: [0.45, 1.0, 0.92], emitStrength: params.winTide ?? 5, windowScale: 26, windowDensity: (params.winDensity ?? 0.018) * 0.7 }),
  greeble: M.hull('TideGreeble', { base: [0.32, 0.31, 0.3], alt: [0.5, 0.48, 0.45], metal: 0.3, rough: 0.55, scale: 3 }),
  teal: M.emission('TideTeal', [0.2, 1.0, 0.85], 30),
  engine: M.emission('TideEngine', [0.4, 1.0, 0.95], 70),
  window: M.emission('TideWindow', [0.6, 1.0, 0.95], 14),
  inset: M.simple('TideInset', [0.05, 0.06, 0.07], { metal: 0.6, rough: 0.4 }),
};
const ringM = {
  hull: M.hull('RingHull', { base: [0.16, 0.16, 0.17], alt: [0.3, 0.29, 0.28], metal: 0.6, rough: 0.5, scale: 0.12, emitColor: [1.0, 0.85, 0.6], emitStrength: params.winRing ?? 6, windowScale: 3, windowDensity: (params.winDensity ?? 0.018) * 1.2 }),
  greeble: M.hull('RingGreeble', { base: [0.1, 0.1, 0.11], alt: [0.22, 0.22, 0.23], metal: 0.7, rough: 0.5, scale: 0.5 }),
  far: M.simple('RingFar', [0.22, 0.22, 0.23], { metal: 0.5, rough: 0.5, emit: [1.0, 0.8, 0.55], emitStrength: 0.4 }),
  hot: M.emission('RingHot', [1.0, 0.45, 0.12], 25),
  light: M.emission('RingLight', [1.0, 0.86, 0.62], params.ringLight ?? 8),
};
const coll = (name) => { let c = D.collections.get(name); if (!c) { c = D.collections.new(name); scn.collection.children.link(c); } return c; };

// ------------------------------------------------------------------ helpers
const objs = {};
async function place(name, mb, mats, loc, fwd, up, scale, collName) {
  const { ob, arrays } = mb.upload(name, mats, coll(collName));
  await bulk.mesh_upload(arrays);
  setXform(ob, loc, fwd, up, scale);
  objs[name] = ob;
  return ob;
}
function basis(fwd, up) {
  const f = norm(fwd); const s = norm(cross(up, f)); const u = cross(f, s);
  return { f, s, u };
}
function setXform(ob, loc, fwd, up, scale) {
  // local +X -> fwd, local +Z -> up
  const f = norm(fwd); let y = norm(cross(up, f)); const z = cross(f, y);
  const m3 = Matrix([[f[0], y[0], z[0]], [f[1], y[1], z[1]], [f[2], y[2], z[2]]]);
  ob.rotation_mode = 'QUATERNION';
  ob.rotation_quaternion = m3.to_quaternion();
  ob.location = loc;
  ob.scale = [scale, scale, scale];
}
function linkedCopy(src, name, loc, fwd, up, scale, collName) {
  const ob = D.objects.new(name, src.data);
  coll(collName).objects.link(ob);
  setXform(ob, loc, fwd, up, scale);
  return ob;
}
const toCam = (p) => sub(cam.loc, p);

// ------------------------------------------------------------------ world
sky({ texDir: ROOT + '/tex', skyRot: [0, 0, params.skyRot ?? 2.2], nebula: params.nebula ?? 0.35 });
planet({ R, center: PC, texDir: ROOT + '/tex', sunDir, rot: [0.3, -0.5, params.planetRot ?? 1.3], atmo: 1.035, H: params.atmoH ?? 62, atmoStrength: params.atmoStrength ?? 4, diskFloor: params.diskFloor ?? 0.025, diskFalloff: params.diskFalloff ?? 0.4, cityLights: 2.5 });

// ------------------------------------------------------------------ camera (screen-space layout below)
const camData = D.cameras.new('Cam'); camData.lens = cam.lens; camData.sensor_width = 36; camData.sensor_fit = 'HORIZONTAL';
camData.clip_start = 0.5; camData.clip_end = 300000;
const camOb = D.objects.new('Cam', camData); scn.collection.objects.link(camOb); scn.camera = camOb;
camOb.location = cam.loc;
const fwdV = norm(sub(cam.target, cam.loc));
const q0 = Vector(fwdV).to_track_quat('-Z', 'Y');
const qroll = Quaternion(Vector(fwdV), (cam.roll * Math.PI) / 180);
camOb.rotation_mode = 'QUATERNION';
camOb.rotation_quaternion = qroll.matmul(q0);
C.view_layer.update();
const W = params.w ?? 1920, H = params.h ?? 804;
const tanX = 18 / cam.lens, tanY = tanX * H / W;
const cm = camOb.matrix_world;
const camRight = [cm[0][0], cm[1][0], cm[2][0]], camUp = [cm[0][1], cm[1][1], cm[2][1]], camFwd = [-cm[0][2], -cm[1][2], -cm[2][2]];
// screen (sx, sy in -1..1, +y up) at depth d -> world point
const S = (sx, sy, d) => add(cam.loc, mul(add(camFwd, add(mul(camRight, sx * tanX), mul(camUp, sy * tanY))), d));
const proj = (p) => { const v = sub(p, cam.loc); const z = dot(v, camFwd); return [dot(v, camRight) / z / tanX, dot(v, camUp) / z / tanY, z]; };

// ------------------------------------------------------------------ ring + break placement
// choose the break so it lands at the requested screen x along the ring
const ringTmp = (phi) => add(ringC, add(mul(ringA, Rr * Math.cos(phi)), mul(ringB, Rr * Math.sin(phi))));
let breakPhi = (L.breakDist ?? 420) / Rr;
const ring = shipyardRing({ c: ringC, a: ringA, b: ringB, Rr, phi0: -0.006, phi1: (L.ringEnd ?? 2600) / Rr, breakPhi, breakGap: L.breakGap ?? 60, seed: 5, width: 6, height: 3.2, cam: cam.loc, nearDist: 1800, minStep: 5, stepPerDist: 0.012, greebles: params.ringGreebles ?? 9000 },
  [ringM.hull, ringM.greeble, ringM.far, ringM.hot, ringM.light]);
for (const k of ['RingNear', 'RingFar']) {
  const ob = ring.out[k].ob;
  for (const c of Array.from(ob.users_collection)) c.objects.unlink(ob);
  coll('Ring').objects.link(ob);
  await bulk.mesh_upload(ring.out[k].arrays);
}
const breakPt = ring.pt(breakPhi);
const breakFr = ring.frame(breakPhi);

// ------------------------------------------------------------------ hero ships
const lanceMats = [heg.hull, heg.greeble, heg.gold, heg.engine, heg.window, heg.lance];
const tideMats = [tide.hull, tide.greeble, tide.teal, tide.engine, tide.window, tide.inset];
const heroLoc = S(...(L.heroScreen ?? [0.42, 0.3, 170]));
const heroScale = L.heroScale ?? 2.6;
const aimAt = add(breakPt, L.aimOff ?? [0, 0, 0]);
const heroFwd = norm(sub(aimAt, heroLoc));
const up0 = norm(sub([0, 0, 1], mul(heroFwd, heroFwd[2])));
const heroUp = norm(add(up0, mul(norm(cross(heroFwd, up0)), L.heroRoll ?? 0.3)));
const hero = await place('HeroLance', lance(7, 1.4), lanceMats, heroLoc, heroFwd, heroUp, heroScale, 'Hegemony');
const carrierLoc = S(...(L.carrierScreen ?? [-0.55, 0.62, 70]));
const carrier = await place('HeroCradle', cradle(11, 1.4), tideMats, carrierLoc, norm(L.carrierFwd ?? [0.85, 0.45, -0.1]), norm(L.carrierUp ?? [0.25, -0.35, 1]), L.carrierScale ?? 2.4, 'Tidewarden');

// ------------------------------------------------------------------ the lance beam: prow -> break
const mw = (ob, p) => { const v = ob.matrix_world.matmul(Vector([...p, 1])); return [v[0], v[1], v[2]]; };
C.view_layer.update();
const prow = mw(hero, [7.6, 0, -0.05]);
const beamLen = len(sub(breakPt, prow));
{
  const beamM = M.beam('LanceBeam', [1.0, 0.97, 0.88], [1.0, 0.6, 0.15], params.beamStrength ?? 80);
  const haloM = M.beam('LanceHalo', [1.0, 0.55, 0.15], [0.9, 0.25, 0.04], params.haloStrength ?? 3);
  const mb = new MB(); mb.cyl(prow, sub(breakPt, prow), 0.7, beamLen, 96, 0, 'none');
  const ob = await place('LanceBeam', mb, [beamM], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'FX'); ob.visible_shadow = false; ob.data.shade_smooth();
  const mb2 = new MB(); mb2.cyl(prow, sub(breakPt, prow), 3.2, beamLen, 96, 0, 'none', 2.2);
  const ob2 = await place('LanceHalo', mb2, [haloM], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'FX'); ob2.visible_shadow = false; ob2.data.shade_smooth();
  // muzzle flare sphere
  const fl = M.beam('LanceMuzzle', [1, 0.97, 0.9], [1, 0.6, 0.2], 120);
  const mb3 = new MB();
  { const k = 24, rr = 2.2; const rings = []; for (let i = 0; i <= 12; i++) { const th = Math.PI * i / 12; const rI = []; for (let j = 0; j < k; j++) { const ph = 2 * Math.PI * j / k; rI.push(add(prow, [rr * Math.sin(th) * Math.cos(ph), rr * Math.sin(th) * Math.sin(ph), rr * Math.cos(th)])); } rings.push(rI); } mb3.loft(rings, 0, false, false, false); }
  const ob3 = await place('LanceMuzzle', mb3, [fl], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'FX'); ob3.visible_shadow = false; ob3.data.shade_smooth();
}

// ------------------------------------------------------------------ explosions + debris at the break
const fxColl = coll('FX');
const rnd = rng(99);
const fires = [];
const fireSpecs = L.fires ?? [[0, 0, 0, 34, 1.0], [-22, 6, 4, 20, 0.7], [26, -4, 6, 24, 0.85], [4, 10, 18, 16, 0.5], [-40, 3, -6, 14, 0.45], [48, 2, -3, 12, 0.4]];
for (let i = 0; i < fireSpecs.length; i++) {
  const [t, l, u, r, heat] = fireSpecs[i];
  const p = add(breakPt, add(mul(breakFr.tan, t), add(mul(breakFr.lat, l), mul(breakFr.up, u))));
  const mat = fireMaterial('Fire' + i, { seed: i + 1, density: (params.fireDensity ?? 0.6) / r * 20, emit: (params.fireEmitBase ?? 40) * heat, temp: 2600 + 4200 * heat, smoke: params.smoke ?? [0.06, 0.05, 0.045], noiseScale: 1.4 + rnd() * 0.8 });
  fires.push(fireball('Fire' + i, p, r, mat, fxColl));
}
{
  const dM = [ringM.greeble, ringM.hull, ringM.hot];
  const mbD = debris(rnd, breakPt, norm(add(breakFr.up, mul(norm(sub(cam.loc, breakPt)), 0.4))), params.debris ?? 700, 0.8, L.debrisDist ?? 80, 0.2, 2.8);
  const obD = await place('Debris', mbD, dM, [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'FX');
  // near-camera debris drifting through the foreground
  const mbN = debris(rnd, S(0.0, -0.1, 70), norm(sub(breakPt, cam.loc)), 40, 1.2, 50, 0.08, 0.6);
  await place('DebrisNear', mbN, [ringM.greeble, ringM.greeble, ringM.greeble], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'FX');
}

// ------------------------------------------------------------------ shockwave ring at the break
{
  const old = D.materials.get('Shock'); if (old) D.materials.remove(old);
  const m = D.materials.new('Shock'); m.use_nodes = true; const nt = m.node_tree;
  for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const NN = (t) => nt.nodes.new(t), LL = (a, b) => nt.links.new(a, b);
  const out = NN('ShaderNodeOutputMaterial'), tc = NN('ShaderNodeTexCoord');
  const ln = NN('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; LL(tc.outputs.get('Object'), ln.inputs[0]);
  const a = NN('ShaderNodeMapRange'); a.inputs.get('From Min').default_value = 0.8; a.inputs.get('From Max').default_value = 0.965; a.interpolation_type = 'SMOOTHSTEP'; LL(ln.outputs.get('Value'), a.inputs.get('Value'));
  const b = NN('ShaderNodeMapRange'); b.inputs.get('From Min').default_value = 1.0; b.inputs.get('From Max').default_value = 0.965; b.interpolation_type = 'SMOOTHSTEP'; LL(ln.outputs.get('Value'), b.inputs.get('Value'));
  const ab = NN('ShaderNodeMath'); ab.operation = 'MULTIPLY'; LL(a.outputs.get('Result'), ab.inputs[0]); LL(b.outputs.get('Result'), ab.inputs[1]);
  const nz = NN('ShaderNodeTexNoise'); nz.inputs.get('Scale').default_value = 6; nz.inputs.get('Detail').default_value = 10; LL(tc.outputs.get('Object'), nz.inputs.get('Vector'));
  const nm = NN('ShaderNodeMapRange'); nm.inputs.get('From Min').default_value = 0.42; nm.inputs.get('From Max').default_value = 0.62; LL(nz.outputs.get('Fac'), nm.inputs.get('Value'));
  const f = NN('ShaderNodeMath'); f.operation = 'MULTIPLY'; LL(ab.outputs.get('Value'), f.inputs[0]); LL(nm.outputs.get('Result'), f.inputs[1]);
  const st = NN('ShaderNodeMath'); st.operation = 'MULTIPLY'; st.inputs[1].default_value = params.shock ?? 7; LL(f.outputs.get('Value'), st.inputs[0]);
  const em = NN('ShaderNodeEmission'); em.inputs.get('Color').default_value = [1.0, 0.7, 0.4, 1]; LL(st.outputs.get('Value'), em.inputs.get('Strength'));
  const tr = NN('ShaderNodeBsdfTransparent'); const ad = NN('ShaderNodeAddShader'); LL(tr.outputs.get('BSDF'), ad.inputs[0]); LL(em.outputs.get('Emission'), ad.inputs[1]);
  LL(ad.outputs.get('Shader'), out.inputs.get('Surface'));
  const mb = new MB();
  const K = 96, rings = [];
  for (const rr of [0.75, 1.0]) { const ring = []; for (let i = 0; i < K; i++) { const t = 2 * Math.PI * i / K; ring.push([Math.cos(t) * rr, Math.sin(t) * rr, 0]); } rings.push(ring); }
  mb.loft(rings, 0, false, false, false);
  const sOb = await place('Shockwave', mb, [m], breakPt, breakFr.tan, norm(add(breakFr.up, mul(breakFr.lat, L.shockTilt ?? 0.35))), L.shockR ?? 95, 'FX');
  sOb.visible_shadow = false;
}

// ------------------------------------------------------------------ battle lines in the deep field
const fleetR = rng(2024);
const lanceSmall = lance(13, 0.5), cradleSmall = cradle(17, 0.5);
const srcL = await place('LanceProto', lanceSmall, lanceMats, [0, 0, -1e5], [1, 0, 0], [0, 0, 1], 1, 'Proto');
const srcC = await place('CradleProto', cradleSmall, tideMats, [0, 0, -1e5], [1, 0, 0], [0, 0, 1], 1, 'Proto');
srcL.hide_render = true; srcC.hide_render = true;
const hegShips = [], tideShips = [];
// Hegemony line: upper right, receding, all heading left toward the ring
for (let i = 0; i < (L.hegCount ?? 9); i++) {
  const d = 380 + i * 260 + fleetR() * 120;
  const p = S(0.55 + fleetR() * 0.45 - i * 0.04, 0.55 - i * 0.045 + (fleetR() - 0.5) * 0.12, d);
  const f = norm(add(heroFwd, [(fleetR() - 0.5) * 0.2, (fleetR() - 0.5) * 0.2, 0]));
  hegShips.push(linkedCopy(srcL, 'HegLine' + i, p, f, [0, 0, 1], 2.4 + fleetR(), 'Hegemony'));
}
// Tidewarden screen: left, above the ring, facing the Hegemony line
for (let i = 0; i < (L.tideCount ?? 8); i++) {
  const d = 300 + i * 230 + fleetR() * 120;
  const p = S(-0.95 + fleetR() * 0.5 + i * 0.02, 0.25 + fleetR() * 0.45 - i * 0.02, d);
  const f = norm(add(mul(heroFwd, -1), [(fleetR() - 0.5) * 0.4, (fleetR() - 0.5) * 0.4, 0.05]));
  tideShips.push(linkedCopy(srcC, 'TideLine' + i, p, f, [0.1, 0, 1], 2.0 + fleetR() * 0.8, 'Tidewarden'));
}
// secondary kills in the deep field
for (const [arr, idx, r, k] of L.kills ?? [[hegShips, 2, 14, 0], [tideShips, 1, 12, 1], [tideShips, 4, 10, 2]]) {
  const s = arr[idx]; if (!s) continue;
  const p = [s.location[0] + 4, s.location[1], s.location[2] + 2];
  const mat = fireMaterial('Kill' + k, { seed: 40 + k, density: 1.0 / r * 20, emit: (params.fireEmitBase ?? 450) * 0.8, temp: 5200, smoke: [0.06, 0.05, 0.045], noiseScale: 1.8 });
  fireball('Kill' + k, p, r, mat, fxColl);
}
// crossfire: amber Hegemony bolts toward the Tidewarden line, cyan bolts back
{
  const amber = M.emission('BoltAmber', [1.0, 0.45, 0.08], params.boltStrength ?? 22);
  const cyan = M.emission('BoltCyan', [0.1, 0.9, 1.0], params.boltStrength ?? 22);
  const mb = new MB();
  const shoot = (from, to, n, m, rad, lenB) => {
    for (let k = 0; k < n; k++) {
      const a = from[Math.floor(fleetR() * from.length)].location, b = to[Math.floor(fleetR() * to.length)].location;
      const A = [a[0], a[1], a[2]], B = [b[0], b[1], b[2]];
      const dir = norm(add(sub(B, A), [(fleetR() - 0.5) * 30, (fleetR() - 0.5) * 30, (fleetR() - 0.5) * 30]));
      const t = 0.1 + fleetR() * 0.8;
      const p = add(A, mul(dir, len(sub(B, A)) * t));
      const dc = len(sub(p, cam.loc)); if (dc < (L.boltMinDist ?? 350)) continue;
      const scale = Math.min(dc / 300, 2.5);
      mb.cyl(p, dir, rad * Math.max(1, scale), lenB * Math.max(1, scale), 6, m, 'both', rad * 0.5 * Math.max(1, scale));
    }
  };
  shoot([...hegShips, hero], tideShips.concat([carrier]), params.amberBolts ?? 70, 0, 0.22, 7);
  shoot(tideShips.concat([carrier]), [...hegShips, hero], params.cyanBolts ?? 60, 1, 0.2, 5);
  const ob = await place('Bolts', mb, [amber, cyan], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'FX'); ob.visible_shadow = false;
  // distant flak / impact flashes
  const flash = M.beam('Flash', [1, 0.75, 0.45], [1, 0.4, 0.1], params.flash ?? 14);
  const mbF = new MB();
  for (let k = 0; k < (params.flashes ?? 14); k++) {
    const s = (fleetR() < 0.5 ? hegShips : tideShips)[Math.floor(fleetR() * 8)];
    if (!s) continue;
    const c = add([s.location[0], s.location[1], s.location[2]], [(fleetR() - 0.5) * 40, (fleetR() - 0.5) * 40, (fleetR() - 0.5) * 20]);
    const rr = 1.0 + fleetR() * 2.5;
    const rings = []; for (let i = 0; i <= 8; i++) { const th = Math.PI * i / 8; const rI = []; for (let j = 0; j < 12; j++) { const ph = 2 * Math.PI * j / 12; rI.push(add(c, [rr * Math.sin(th) * Math.cos(ph), rr * Math.sin(th) * Math.sin(ph), rr * Math.cos(th)])); } rings.push(rI); }
    mbF.loft(rings, 0, false, false, false);
  }
  const obF = await place('Flashes', mbF, [flash], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'FX'); obF.visible_shadow = false;
}
// fighters: Petrels near camera streaking right-to-left, Thorns chasing
{
  const fm = [heg.greeble, heg.hull, heg.engine];
  const tm = [tide.hull, tide.greeble, tide.engine];
  const trailA = M.beam('TrailTeal', [0.3, 1, 0.9], [0.0, 0.6, 0.8], params.trail ?? 3);
  const trailB = M.beam('TrailViolet', [0.75, 0.65, 1], [0.45, 0.3, 1], params.trail ?? 3);
  const mbT = new MB(), mbP = new MB(), mbTr = new MB();
  const fly = (n, center, spread, dirV, scale, builder, mbOut, trailM) => {
    for (let k = 0; k < n; k++) {
      const c = add(center, [(fleetR() - 0.5) * spread, (fleetR() - 0.5) * spread, (fleetR() - 0.5) * spread * 0.5]);
      const f = norm(add(dirV, [(fleetR() - 0.5) * 0.25, (fleetR() - 0.5) * 0.25, (fleetR() - 0.5) * 0.25]));
      const proto = builder();
      const s = norm(cross([0, 0, 1], f)), u = cross(f, s);
      // transform proto verts into place
      for (let i = 0; i < proto.P.length; i += 3) {
        const x = proto.P[i] * scale, y = proto.P[i + 1] * scale, z = proto.P[i + 2] * scale;
        proto.P[i] = c[0] + f[0] * x + s[0] * y + u[0] * z; proto.P[i + 1] = c[1] + f[1] * x + s[1] * y + u[1] * z; proto.P[i + 2] = c[2] + f[2] * x + s[2] * y + u[2] * z;
      }
      const off = mbOut.nv;
      for (let i = 0; i < proto.P.length; i++) mbOut.P.push(proto.P[i]);
      for (const i of proto.F) mbOut.F.push(i + off);
      mbOut.S.push(...proto.S); mbOut.M.push(...proto.M);
      // engine trail
      const tl = scale * (2.5 + fleetR() * 5);
      mbTr.cyl(add(c, mul(f, -0.55 * scale)), mul(f, -1), 0.06 * scale, tl, 8, trailM, 'none', 0.002 * scale);
    }
  };
  const groups = L.dogfights ?? [[0.05, -0.25, 75, -1, 0.15], [-0.3, 0.05, 120, -1, -0.2], [0.25, 0.35, 160, 1, 0.1], [-0.15, -0.55, 60, -1, 0.35], [0.55, -0.45, 95, -1, -0.1]];
  for (const [sx, sy, d, hdg, climb] of groups) {
    const c = S(sx, sy, d);
    const dir = norm(add(mul(camRight, hdg), add(mul(camUp, climb), mul(camFwd, (fleetR() - 0.5) * 0.8))));
    fly(2, c, 3, dir, 1.3, petrel, mbP, 0);
    fly(2, add(c, mul(dir, -9 - fleetR() * 6)), 4, dir, 1.3, thorn, mbT, 1);
  }
  await place('Petrels', mbP, [tide.hull, tide.greeble, tide.engine], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'Fighters');
  await place('Thorns', mbT, [heg.hull, heg.greeble, heg.engine], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'Fighters');
  const obTr = await place('Trails', mbTr, [trailA, trailB], [0, 0, 0], [1, 0, 0], [0, 0, 1], 1, 'Fighters'); obTr.visible_shadow = false;
}

// ------------------------------------------------------------------ light
const sun = D.lights.new('Sun', 'SUN'); sun.energy = params.sunEnergy ?? 4.5; sun.color = [1.0, 0.93, 0.84]; sun.angle = 0.009;
const sunOb = D.objects.new('Sun', sun); scn.collection.objects.link(sunOb);
sunOb.rotation_euler = Vector(sunDir).to_track_quat('Z', 'Y').to_euler();
const bounce = D.lights.new('PlanetBounce', 'SUN'); bounce.energy = params.bounce ?? 0.3; bounce.color = [0.35, 0.55, 0.9]; bounce.angle = 1.2;
const bOb = D.objects.new('PlanetBounce', bounce); scn.collection.objects.link(bOb);
bOb.rotation_euler = Vector([0.1, 0.1, -1]).to_track_quat('Z', 'Y').to_euler();
const rim = D.lights.new('Rim', 'SUN'); rim.energy = params.rim ?? 2.5; rim.color = [1.0, 0.62, 0.32]; rim.angle = 0.05;
const rimOb = D.objects.new('Rim', rim); scn.collection.objects.link(rimOb);
rimOb.rotation_euler = Vector(norm(sub(breakPt, cam.loc))).to_track_quat('Z', 'Y').to_euler();
const ex = D.lights.new('BreakFire', 'POINT'); ex.energy = params.fireEnergy ?? 3e7; ex.color = [1.0, 0.55, 0.22]; ex.shadow_soft_size = 30;
const exOb = D.objects.new('BreakFire', ex); scn.collection.objects.link(exOb); exOb.location = add(breakPt, mul(breakFr.up, 20));
const ll = D.lights.new('LanceGlow', 'POINT'); ll.energy = params.lanceLight ?? 3e5; ll.color = [1.0, 0.7, 0.3]; ll.shadow_soft_size = 3;
const llOb = D.objects.new('LanceGlow', ll); scn.collection.objects.link(llOb); llOb.location = add(prow, mul(norm(sub(breakPt, prow)), 6));

// flagship key: big soft area light from camera-left/above so its flank reads against black
const hk = D.lights.new('HeroKey', 'AREA'); hk.energy = params.heroKey ?? 2.6e5; hk.color = [0.8, 0.88, 1.0]; hk.size = 50;
const hkOb = D.objects.new('HeroKey', hk); scn.collection.objects.link(hkOb);
hkOb.location = add(heroLoc, add(mul(camFwd, -75), add(mul(camUp, 65), mul(camRight, -35))));
hkOb.rotation_euler = Vector(sub(heroLoc, [hkOb.location[0], hkOb.location[1], hkOb.location[2]])).to_track_quat('-Z', 'Y').to_euler();
hkOb.visible_camera = false;

// ------------------------------------------------------------------ render settings + compositor
scn.render.engine = 'CYCLES';
scn.cycles.device = 'GPU';
scn.cycles.samples = params.samples ?? 64;
scn.cycles.use_denoising = true;
scn.cycles.max_bounces = 6; scn.cycles.transparent_max_bounces = 24; scn.cycles.volume_bounces = 1;
scn.cycles.volume_step_rate = 2;
scn.view_settings.view_transform = 'AgX';
scn.view_settings.look = params.look ?? 'AgX - Punchy';
scn.view_settings.exposure = params.exposure ?? 0;
scn.render.resolution_x = W; scn.render.resolution_y = H; scn.render.resolution_percentage = 100;
{
  const t = D.node_groups.new('Comp', 'CompositorNodeTree');
  t.interface.new_socket({ name: 'Image', in_out: 'OUTPUT', socket_type: 'NodeSocketColor' });
  const rl = t.nodes.new('CompositorNodeRLayers'), out = t.nodes.new('NodeGroupOutput');
  const g1 = t.nodes.new('CompositorNodeGlare');
  g1.inputs.get('Type').default_value = 'Bloom';
  g1.inputs.get('Threshold').default_value = params.bloomThr ?? 1.2;
  g1.inputs.get('Size').default_value = params.bloomSize ?? 0.85;
  g1.inputs.get('Strength').default_value = params.bloomStrength ?? 0.6;
  const g2 = t.nodes.new('CompositorNodeGlare');
  g2.inputs.get('Type').default_value = 'Streaks';
  g2.inputs.get('Threshold').default_value = params.streakThr ?? 25;
  g2.inputs.get('Strength').default_value = params.streakStrength ?? 0.15;
  try { g2.inputs.get('Streaks').default_value = 2; } catch (e) {}
  try { g2.inputs.get('Streaks Angle').default_value = 0; } catch (e) {}
  t.links.new(rl.outputs.get('Image'), g1.inputs.get('Image'));
  t.links.new(g1.outputs.get('Image'), g2.inputs.get('Image'));
  t.links.new(g2.outputs.get('Image'), out.inputs.get('Image'));
  scn.compositing_node_group = t;
}

const saveTo = params.save ?? (ROOT + '/halcyra.blend');
await ba.session.save({ path: saveTo });
return { breakPt, breakScreen: proj(breakPt), heroScreen: proj(heroLoc), prowScreen: proj(prow), carrierScreen: proj(carrierLoc), beamLen };
