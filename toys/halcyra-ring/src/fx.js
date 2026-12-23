// fx.js — explosions (Cycles volumes), debris, bolts and engine trails.
import bpy from 'bpy';
import { MB, rng, add, sub, mul, norm, cross, len } from './geo.js';
const D = bpy.data, C = bpy.context;
const N = (nt, type, props = {}) => { const n = nt.nodes.new(type); for (const k in props) n[k] = props[k]; return n; };
const Lk = (nt, a, b) => nt.links.new(a, b);

// Fireball: cube volume, density = noise * spherical falloff; emission from blackbody over a hot core.
export function fireMaterial(name, { seed = 0, density = 2.5, emit = 40, temp = 2400, smoke = [0.05, 0.045, 0.04], noiseScale = 2.2 } = {}) {
  const old = D.materials.get(name); if (old) D.materials.remove(old);
  const m = D.materials.new(name); m.use_nodes = true; const nt = m.node_tree;
  for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const out = N(nt, 'ShaderNodeOutputMaterial');
  const tc = N(nt, 'ShaderNodeTexCoord');
  const vol = N(nt, 'ShaderNodeVolumePrincipled');
  const map = N(nt, 'ShaderNodeMapping'); map.inputs.get('Location').default_value = [seed * 7.31, seed * 3.17, seed * 1.9];
  Lk(nt, tc.outputs.get('Object'), map.inputs.get('Vector'));
  // big billows displace the radius; fine detail adds cauliflower edges
  const nz = N(nt, 'ShaderNodeTexNoise'); nz.noise_dimensions = '3D';
  nz.inputs.get('Scale').default_value = noiseScale; nz.inputs.get('Detail').default_value = 15; nz.inputs.get('Roughness').default_value = 0.68;
  nz.inputs.get('Distortion').default_value = 0.35;
  Lk(nt, map.outputs.get('Vector'), nz.inputs.get('Vector'));
  const ln = N(nt, 'ShaderNodeVectorMath', { operation: 'LENGTH' }); Lk(nt, tc.outputs.get('Object'), ln.inputs[0]);
  // shell = (1 - r) + (noise - 0.5) * 1.3
  const n1 = N(nt, 'ShaderNodeMath', { operation: 'SUBTRACT' }); n1.inputs[1].default_value = 0.5; Lk(nt, nz.outputs.get('Fac'), n1.inputs[0]);
  const n2 = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); n2.inputs[1].default_value = 1.5; Lk(nt, n1.outputs.get('Value'), n2.inputs[0]);
  const r1 = N(nt, 'ShaderNodeMath', { operation: 'SUBTRACT' }); r1.inputs[0].default_value = 0.85; Lk(nt, ln.outputs.get('Value'), r1.inputs[1]);
  const sh = N(nt, 'ShaderNodeMath', { operation: 'ADD' }); Lk(nt, r1.outputs.get('Value'), sh.inputs[0]); Lk(nt, n2.outputs.get('Value'), sh.inputs[1]);
  const d = N(nt, 'ShaderNodeMapRange'); d.inputs.get('From Min').default_value = 0.0; d.inputs.get('From Max').default_value = 0.06;
  d.inputs.get('To Max').default_value = density;
  Lk(nt, sh.outputs.get('Value'), d.inputs.get('Value'));
  Lk(nt, d.outputs.get('Result'), vol.inputs.get('Density'));
  vol.inputs.get('Color').default_value = [...smoke, 1];
  vol.inputs.get('Anisotropy').default_value = 0.3;
  // flame tongues: second, finer noise gates the heat
  const nz3 = N(nt, 'ShaderNodeTexNoise'); nz3.noise_dimensions = '3D';
  nz3.inputs.get('Scale').default_value = noiseScale * 2.7; nz3.inputs.get('Detail').default_value = 10; nz3.inputs.get('Roughness').default_value = 0.6;
  Lk(nt, map.outputs.get('Vector'), nz3.inputs.get('Vector'));
  const tg = N(nt, 'ShaderNodeMapRange'); tg.inputs.get('From Min').default_value = 0.3; tg.inputs.get('From Max').default_value = 0.58;
  tg.interpolation_type = 'SMOOTHSTEP';
  Lk(nt, nz3.outputs.get('Fac'), tg.inputs.get('Value'));
  const heat = N(nt, 'ShaderNodeMapRange'); heat.inputs.get('From Min').default_value = 0.04; heat.inputs.get('From Max').default_value = 0.5;
  heat.interpolation_type = 'SMOOTHSTEP';
  Lk(nt, sh.outputs.get('Value'), heat.inputs.get('Value'));
  const hg = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); Lk(nt, heat.outputs.get('Result'), hg.inputs[0]); Lk(nt, tg.outputs.get('Result'), hg.inputs[1]);
  // core always burns
  const core = N(nt, 'ShaderNodeMapRange'); core.inputs.get('From Min').default_value = 0.62; core.inputs.get('From Max').default_value = 0.1;
  core.interpolation_type = 'SMOOTHSTEP';
  Lk(nt, ln.outputs.get('Value'), core.inputs.get('Value'));
  const h2 = N(nt, 'ShaderNodeMath', { operation: 'MAXIMUM' }); Lk(nt, hg.outputs.get('Value'), h2.inputs[0]); Lk(nt, core.outputs.get('Result'), h2.inputs[1]);
  const hp = N(nt, 'ShaderNodeMath', { operation: 'POWER' }); hp.inputs[1].default_value = 1.8; Lk(nt, h2.outputs.get('Value'), hp.inputs[0]);
  const es = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); es.inputs[1].default_value = emit; Lk(nt, hp.outputs.get('Value'), es.inputs[0]);
  Lk(nt, es.outputs.get('Value'), vol.inputs.get('Emission Strength'));
  const tmp = N(nt, 'ShaderNodeMapRange'); tmp.inputs.get('To Min').default_value = 1100; tmp.inputs.get('To Max').default_value = temp;
  Lk(nt, hp.outputs.get('Value'), tmp.inputs.get('Value'));
  const bb = N(nt, 'ShaderNodeBlackbody'); Lk(nt, tmp.outputs.get('Result'), bb.inputs.get('Temperature'));
  Lk(nt, bb.outputs.get('Color'), vol.inputs.get('Emission Color'));
  Lk(nt, vol.outputs.get('Volume'), out.inputs.get('Volume'));
  return m;
}

export function fireball(name, loc, radius, mat, collection) {
  const old = D.objects.get(name); if (old) D.objects.remove(old);
  bpy.ops.mesh.primitive_cube_add({ size: 2, location: loc });
  const ob = C.active_object; ob.name = name; ob.scale = [radius, radius, radius];
  ob.data.materials.clear(); ob.data.materials.append(mat);
  if (collection) { for (const c of Array.from(ob.users_collection)) c.objects.unlink(ob); collection.objects.link(ob); }
  return ob;
}

// Debris: irregular hull chunks (boxes + plates) flung from a point along a cone.
export function debris(R, center, dir, count, spread, maxDist, sizeMin, sizeMax) {
  const mb = new MB();
  for (let i = 0; i < count; i++) {
    const r = norm(add(dir, [(R() - 0.5) * 2 * spread, (R() - 0.5) * 2 * spread, (R() - 0.5) * 2 * spread]));
    const dist = Math.pow(R(), 0.6) * maxDist;
    const p = add(center, mul(r, dist));
    const u = norm([R() - 0.5, R() - 0.5, R() - 0.5]);
    const v = norm(cross(u, norm([R() - 0.5, R() - 0.5, R() - 0.5])));
    const n = cross(u, v);
    const s = sizeMin + (sizeMax - sizeMin) * Math.pow(R(), 3);
    const kind = R();
    const hot = R() < 0.22 && dist < maxDist * 0.6 ? 2 : (R() < 0.5 ? 0 : 1);
    if (kind < 0.6) mb.box(p, u, v, n, s * (0.4 + R()), s * (0.2 + R() * 0.6), s * (0.1 + R() * 0.8), hot, true);
    else mb.box(p, u, v, n, s * 1.6, s * 0.08, s * (0.4 + R()), hot, true); // plate/girder
  }
  return mb;
}

// Bolts: short emissive capsules (k sides) from a to b direction, length l, radius r.
export function bolt(mb, p, dir, l, r, m) { mb.cyl(p, dir, r, l, 6, m, 'both', r * 0.7); }
