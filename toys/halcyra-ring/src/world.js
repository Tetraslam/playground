// world.js — planet Halcyra, its atmosphere and cloud shells, the sky, and the shipyard ring.
import bpy from 'bpy';
import { MB, rng, add, sub, mul, norm, cross, dot, lerp } from './geo.js';
const D = bpy.data, C = bpy.context;
const N = (nt, type, props = {}) => { const n = nt.nodes.new(type); for (const k in props) n[k] = props[k]; return n; };
const L = (nt, a, b) => nt.links.new(a, b);
function freshMat(name) {
  const old = D.materials.get(name); if (old) D.materials.remove(old);
  const m = D.materials.new(name); m.use_nodes = true;
  for (const n of Array.from(m.node_tree.nodes)) m.node_tree.nodes.remove(n);
  return [m, m.node_tree];
}
function img(path, colorspace = 'sRGB') {
  const name = path.split('/').pop();
  let im = D.images.get(name);
  if (!im) im = D.images.load(path);
  im.colorspace_settings.name = colorspace;
  return im;
}
function sphere(name, r, loc, segs = 256, rings = 128) {
  const old = D.objects.get(name); if (old) D.objects.remove(old);
  bpy.ops.mesh.primitive_uv_sphere_add({ radius: r, location: loc, segments: segs, ring_count: rings });
  const ob = C.active_object; ob.name = name; ob.data.shade_smooth();
  return ob;
}

// sun direction is world-space unit vector pointing TOWARD the sun.
export function planet(cfg) {
  const { R, center, texDir, sunDir, rot } = cfg;
  // ---- surface
  const pl = sphere('Halcyra', R, center);
  pl.rotation_euler = rot;
  {
    const [m, nt] = freshMat('HalcyraSurface');
    const out = N(nt, 'ShaderNodeOutputMaterial');
    const b = N(nt, 'ShaderNodeBsdfPrincipled');
    const tex = N(nt, 'ShaderNodeTexImage'); tex.image = img(texDir + '/planet-albedo.jpg'); tex.interpolation = 'Cubic';
    const hsv = N(nt, 'ShaderNodeHueSaturation');
    hsv.inputs.get('Saturation').default_value = 1.05; hsv.inputs.get('Value').default_value = 0.85;
    L(nt, tex.outputs.get('Color'), hsv.inputs.get('Color'));
    L(nt, hsv.outputs.get('Color'), b.inputs.get('Base Color'));
    // ocean vs land: land is redder. roughness 0.18 ocean, 0.85 land
    const sep = N(nt, 'ShaderNodeSeparateColor'); L(nt, tex.outputs.get('Color'), sep.inputs.get('Color'));
    const diff = N(nt, 'ShaderNodeMath', { operation: 'SUBTRACT' });
    L(nt, sep.outputs.get('Red'), diff.inputs[0]); L(nt, sep.outputs.get('Blue'), diff.inputs[1]);
    const rr = N(nt, 'ShaderNodeMapRange');
    rr.inputs.get('From Min').default_value = -0.05; rr.inputs.get('From Max').default_value = 0.08;
    rr.inputs.get('To Min').default_value = 0.22; rr.inputs.get('To Max').default_value = 0.9;
    L(nt, diff.outputs.get('Value'), rr.inputs.get('Value'));
    L(nt, rr.outputs.get('Result'), b.inputs.get('Roughness'));
    b.inputs.get('Specular IOR Level').default_value = 0.6;
    // night-side city/shipyard lights on land: noise mask * (1 - sun)
    const tc = N(nt, 'ShaderNodeTexCoord');
    const nz = N(nt, 'ShaderNodeTexVoronoi'); nz.inputs.get('Scale').default_value = 900;
    L(nt, tc.outputs.get('Generated'), nz.inputs.get('Vector'));
    const lt = N(nt, 'ShaderNodeMath', { operation: 'LESS_THAN' }); lt.inputs[1].default_value = 0.12;
    L(nt, nz.outputs.get('Distance'), lt.inputs[0]);
    const land = N(nt, 'ShaderNodeMath', { operation: 'GREATER_THAN' }); land.inputs[1].default_value = 0.02;
    L(nt, diff.outputs.get('Value'), land.inputs[0]);
    const geo = N(nt, 'ShaderNodeNewGeometry');
    const sd = N(nt, 'ShaderNodeVectorMath', { operation: 'DOT_PRODUCT' }); sd.inputs[1].default_value = sunDir;
    L(nt, geo.outputs.get('Normal'), sd.inputs[0]);
    const night = N(nt, 'ShaderNodeMapRange');
    night.inputs.get('From Min').default_value = 0.0; night.inputs.get('From Max').default_value = -0.15;
    L(nt, sd.outputs.get('Value'), night.inputs.get('Value'));
    const m1 = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); L(nt, lt.outputs.get('Value'), m1.inputs[0]); L(nt, land.outputs.get('Value'), m1.inputs[1]);
    const m2 = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); L(nt, m1.outputs.get('Value'), m2.inputs[0]); L(nt, night.outputs.get('Result'), m2.inputs[1]);
    const m3 = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); m3.inputs[1].default_value = cfg.cityLights ?? 3;
    L(nt, m2.outputs.get('Value'), m3.inputs[0]);
    b.inputs.get('Emission Color').default_value = [1.0, 0.62, 0.3, 1];
    L(nt, m3.outputs.get('Value'), b.inputs.get('Emission Strength'));
    L(nt, b.outputs.get('BSDF'), out.inputs.get('Surface'));
    pl.data.materials.clear(); pl.data.materials.append(m);
  }
  // ---- clouds
  const cl = sphere('HalcyraClouds', R * 1.0012, center);
  cl.rotation_euler = rot;
  {
    const [m, nt] = freshMat('HalcyraClouds');
    const out = N(nt, 'ShaderNodeOutputMaterial');
    const b = N(nt, 'ShaderNodeBsdfPrincipled');
    const tex = N(nt, 'ShaderNodeTexImage'); tex.image = img(texDir + '/planet-clouds.jpg', 'Non-Color'); tex.interpolation = 'Cubic';
    const sep = N(nt, 'ShaderNodeSeparateColor'); L(nt, tex.outputs.get('Color'), sep.inputs.get('Color'));
    const a = N(nt, 'ShaderNodeMapRange');
    a.inputs.get('From Min').default_value = 0.12; a.inputs.get('From Max').default_value = 0.85;
    L(nt, sep.outputs.get('Red'), a.inputs.get('Value'));
    b.inputs.get('Base Color').default_value = [0.95, 0.96, 1.0, 1];
    b.inputs.get('Roughness').default_value = 0.9;
    b.inputs.get('Specular IOR Level').default_value = 0.1;
    L(nt, a.outputs.get('Result'), b.inputs.get('Alpha'));
    const bump = N(nt, 'ShaderNodeBump'); bump.inputs.get('Strength').default_value = 0.4;
    L(nt, sep.outputs.get('Red'), bump.inputs.get('Height'));
    L(nt, bump.outputs.get('Normal'), b.inputs.get('Normal'));
    L(nt, b.outputs.get('BSDF'), out.inputs.get('Surface'));
    cl.data.materials.clear(); cl.data.materials.append(m);
  }
  // ---- atmosphere: analytic limb glow from impact parameter (see README "how it works")
  const at = sphere('HalcyraAtmosphere', R * cfg.atmo, center, 256, 128);
  {
    const [m, nt] = freshMat('HalcyraAtmosphere');
    const out = N(nt, 'ShaderNodeOutputMaterial');
    const geo = N(nt, 'ShaderNodeNewGeometry');
    // rel = p - c ; b = |rel x I| ; h = (b - R)/H
    const rel = N(nt, 'ShaderNodeVectorMath', { operation: 'SUBTRACT' }); rel.inputs[1].default_value = center;
    L(nt, geo.outputs.get('Position'), rel.inputs[0]);
    const cr = N(nt, 'ShaderNodeVectorMath', { operation: 'CROSS_PRODUCT' });
    L(nt, rel.outputs.get('Vector'), cr.inputs[0]); L(nt, geo.outputs.get('Incoming'), cr.inputs[1]);
    const bl = N(nt, 'ShaderNodeVectorMath', { operation: 'LENGTH' }); L(nt, cr.outputs.get('Vector'), bl.inputs[0]);
    const h = N(nt, 'ShaderNodeMath', { operation: 'SUBTRACT' }); h.inputs[1].default_value = R;
    L(nt, bl.outputs.get('Value'), h.inputs[0]);
    const hn = N(nt, 'ShaderNodeMath', { operation: 'DIVIDE' }); hn.inputs[1].default_value = cfg.H;
    L(nt, h.outputs.get('Value'), hn.inputs[0]);
    // above limb: exp(-h) ; over disk: a + (1-a)*exp(h/4)  -> unify via two branches
    const pos = N(nt, 'ShaderNodeMath', { operation: 'MAXIMUM' }); pos.inputs[1].default_value = 0; L(nt, hn.outputs.get('Value'), pos.inputs[0]);
    const neg = N(nt, 'ShaderNodeMath', { operation: 'MINIMUM' }); neg.inputs[1].default_value = 0; L(nt, hn.outputs.get('Value'), neg.inputs[0]);
    const e1 = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); e1.inputs[1].default_value = -1; L(nt, pos.outputs.get('Value'), e1.inputs[0]);
    const ex1 = N(nt, 'ShaderNodeMath', { operation: 'EXPONENT' }); L(nt, e1.outputs.get('Value'), ex1.inputs[0]);
    const e2 = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); e2.inputs[1].default_value = cfg.diskFalloff ?? 0.08; L(nt, neg.outputs.get('Value'), e2.inputs[0]);
    const ex2 = N(nt, 'ShaderNodeMath', { operation: 'EXPONENT' }); L(nt, e2.outputs.get('Value'), ex2.inputs[0]);
    const disk = N(nt, 'ShaderNodeMapRange'); disk.inputs.get('To Min').default_value = cfg.diskFloor ?? 0.12; disk.inputs.get('To Max').default_value = 1;
    L(nt, ex2.outputs.get('Value'), disk.inputs.get('Value'));
    const dens = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' });
    L(nt, ex1.outputs.get('Value'), dens.inputs[0]); L(nt, disk.outputs.get('Result'), dens.inputs[1]);
    // sun factor at that point
    const nrm = N(nt, 'ShaderNodeVectorMath', { operation: 'NORMALIZE' }); L(nt, rel.outputs.get('Vector'), nrm.inputs[0]);
    const sd = N(nt, 'ShaderNodeVectorMath', { operation: 'DOT_PRODUCT' }); sd.inputs[1].default_value = sunDir;
    L(nt, nrm.outputs.get('Vector'), sd.inputs[0]);
    const sf = N(nt, 'ShaderNodeMapRange'); sf.inputs.get('From Min').default_value = -0.28; sf.inputs.get('From Max').default_value = 0.35;
    sf.interpolation_type = 'SMOOTHSTEP';
    L(nt, sd.outputs.get('Value'), sf.inputs.get('Value'));
    // colour: sunset orange near terminator -> azure on day side
    const ramp = N(nt, 'ShaderNodeValToRGB');
    const el = ramp.color_ramp.elements;
    el[0].position = 0.0; el[0].color = [0.9, 0.22, 0.05, 1];
    el[1].position = 0.55; el[1].color = [0.22, 0.55, 1.0, 1];
    const e3 = el.new(0.22); e3.color = [1.0, 0.55, 0.3, 1];
    L(nt, sf.outputs.get('Result'), ramp.inputs.get('Fac'));
    const st = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); L(nt, dens.outputs.get('Value'), st.inputs[0]); L(nt, sf.outputs.get('Result'), st.inputs[1]);
    const st2 = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); st2.inputs[1].default_value = cfg.atmoStrength; L(nt, st.outputs.get('Value'), st2.inputs[0]);
    const notBack = N(nt, 'ShaderNodeMath', { operation: 'SUBTRACT' }); notBack.inputs[0].default_value = 1; L(nt, geo.outputs.get('Backfacing'), notBack.inputs[1]);
    const st3 = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); L(nt, st2.outputs.get('Value'), st3.inputs[0]); L(nt, notBack.outputs.get('Value'), st3.inputs[1]);
    const em = N(nt, 'ShaderNodeEmission'); L(nt, ramp.outputs.get('Color'), em.inputs.get('Color')); L(nt, st3.outputs.get('Value'), em.inputs.get('Strength'));
    const tr = N(nt, 'ShaderNodeBsdfTransparent');
    const addS = N(nt, 'ShaderNodeAddShader'); L(nt, tr.outputs.get('BSDF'), addS.inputs[0]); L(nt, em.outputs.get('Emission'), addS.inputs[1]);
    L(nt, addS.outputs.get('Shader'), out.inputs.get('Surface'));
    at.data.materials.clear(); at.data.materials.append(m);
    at.visible_shadow = false;
    at.visible_diffuse = false; at.visible_glossy = false;
  }
  return { pl, cl, at };
}

export function sky(cfg) {
  const w = D.worlds.get('Space') ?? D.worlds.new('Space');
  C.scene.world = w; w.use_nodes = true;
  const nt = w.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const out = N(nt, 'ShaderNodeOutputWorld');
  const tc = N(nt, 'ShaderNodeTexCoord');
  const map = N(nt, 'ShaderNodeMapping'); map.inputs.get('Rotation').default_value = cfg.skyRot;
  L(nt, tc.outputs.get('Generated'), map.inputs.get('Vector'));
  const env = N(nt, 'ShaderNodeTexEnvironment'); env.image = img(cfg.texDir + '/nebula-sky.jpg');
  L(nt, map.outputs.get('Vector'), env.inputs.get('Vector'));
  const neb = N(nt, 'ShaderNodeMix'); neb.data_type = 'RGBA'; neb.blend_type = 'MULTIPLY'; neb.inputs.get('Factor').default_value = 1;
  L(nt, env.outputs.get('Color'), neb.inputs.get('A')); neb.inputs.get('B').default_value = [cfg.nebula, cfg.nebula, cfg.nebula, 1];
  // procedural pinpoint stars, two octaves
  let acc = neb.outputs.get('Result');
  for (const [scale, thr, gain] of [[1100, 0.11, 14], [420, 0.065, 40]]) {
    const v = N(nt, 'ShaderNodeTexVoronoi'); v.inputs.get('Scale').default_value = scale; v.inputs.get('Randomness').default_value = 1;
    L(nt, tc.outputs.get('Generated'), v.inputs.get('Vector'));
    const s = N(nt, 'ShaderNodeMapRange'); s.inputs.get('From Min').default_value = thr; s.inputs.get('From Max').default_value = 0;
    s.interpolation_type = 'SMOOTHSTEP';
    L(nt, v.outputs.get('Distance'), s.inputs.get('Value'));
    const sep = N(nt, 'ShaderNodeSeparateColor'); L(nt, v.outputs.get('Color'), sep.inputs.get('Color'));
    const pw = N(nt, 'ShaderNodeMath', { operation: 'POWER' }); pw.inputs[1].default_value = 6; L(nt, sep.outputs.get('Red'), pw.inputs[0]);
    const mm = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); L(nt, s.outputs.get('Result'), mm.inputs[0]); L(nt, pw.outputs.get('Value'), mm.inputs[1]);
    const g = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' }); g.inputs[1].default_value = gain; L(nt, mm.outputs.get('Value'), g.inputs[0]);
    // tint by cell colour (blue-white .. warm)
    const tint = N(nt, 'ShaderNodeValToRGB');
    tint.color_ramp.elements[0].color = [0.7, 0.8, 1.0, 1]; tint.color_ramp.elements[1].color = [1.0, 0.85, 0.7, 1];
    L(nt, sep.outputs.get('Green'), tint.inputs.get('Fac'));
    const sc = N(nt, 'ShaderNodeMix'); sc.data_type = 'RGBA'; sc.blend_type = 'MULTIPLY'; sc.inputs.get('Factor').default_value = 1;
    L(nt, tint.outputs.get('Color'), sc.inputs.get('A'));
    const cc = N(nt, 'ShaderNodeCombineColor'); L(nt, g.outputs.get('Value'), cc.inputs.get('Red')); L(nt, g.outputs.get('Value'), cc.inputs.get('Green')); L(nt, g.outputs.get('Value'), cc.inputs.get('Blue'));
    L(nt, cc.outputs.get('Color'), sc.inputs.get('B'));
    const ad = N(nt, 'ShaderNodeMix'); ad.data_type = 'RGBA'; ad.blend_type = 'ADD'; ad.inputs.get('Factor').default_value = 1;
    L(nt, acc, ad.inputs.get('A')); L(nt, sc.outputs.get('Result'), ad.inputs.get('B'));
    acc = ad.outputs.get('Result');
  }
  const bg = N(nt, 'ShaderNodeBackground'); L(nt, acc, bg.inputs.get('Color'));
  // only camera rays see the sky; everything else gets near-black space
  const lp = N(nt, 'ShaderNodeLightPath');
  const bg2 = N(nt, 'ShaderNodeBackground'); bg2.inputs.get('Color').default_value = [0.004, 0.005, 0.008, 1];
  const mix = N(nt, 'ShaderNodeMixShader');
  L(nt, lp.outputs.get('Is Camera Ray'), mix.inputs[0]);
  L(nt, bg2.outputs.get('Background'), mix.inputs[1]); L(nt, bg.outputs.get('Background'), mix.inputs[2]);
  L(nt, mix.outputs.get('Shader'), out.inputs.get('Surface'));
}

// Shipyard ring: rectangular truss loft along a circle; detailed near the camera, coarse far away.
// ringPt(phi) = c + Rr (cos phi a + sin phi b). Returns {ob, pt(phi), frame(phi)}.
export function shipyardRing(cfg, mats) {
  const { c, a, b, Rr, phi0, phi1, breakPhi, breakGap, seed } = cfg;
  const R = rng(seed);
  const nrm = norm(cross(a, b)); // ring-plane normal (lateral)
  const pt = (phi) => add(c, add(mul(a, Rr * Math.cos(phi)), mul(b, Rr * Math.sin(phi))));
  const frame = (phi) => {
    const up = norm(add(mul(a, Math.cos(phi)), mul(b, Math.sin(phi)))); // radial outward (away from planet)
    const tan = norm(add(mul(a, -Math.sin(phi)), mul(b, Math.cos(phi))));
    return { up, tan, lat: nrm };
  };
  const W = cfg.width, Hh = cfg.height;
  const mbNear = new MB(), mbFar = new MB();
  const camDist = (p) => Math.hypot(p[0] - cfg.cam[0], p[1] - cfg.cam[1], p[2] - cfg.cam[2]);
  // build in spans, skipping the break gap
  const spans = [[phi0, breakPhi - breakGap / Rr / 2], [breakPhi + breakGap / Rr / 2, phi1]];
  const quadsNear = [];
  for (const [s0, s1] of spans) {
    let phi = s0;
    let prev = null;
    let ringsN = [], ringsF = [];
    while (phi <= s1 + 1e-9) {
      const p = pt(phi), f = frame(phi);
      const d = camDist(p);
      const near = d < cfg.nearDist;
      const sec = [[-W, 0], [W, 0], [W, Hh], [-W, Hh]].map(([x, y]) => add(p, add(mul(f.lat, x), mul(f.up, y - Hh / 2))));
      (near ? ringsN : ringsF).push(sec);
      // ribs + docking cradles near the camera
      if (near) {
        const mbx = mbNear;
        mbx.box(add(p, mul(f.up, -Hh / 2 - 0.3)), f.lat, f.tan, f.up, W * 1.08, 0.35, Hh + 0.6, 1, true);
        if (R() < 0.45) {
          // docking cradle: two arms up + a berth light
          const side = R() < 0.5 ? -1 : 1;
          const base = add(p, add(mul(f.up, Hh / 2), mul(f.lat, side * W * 0.5)));
          mbx.box(add(base, mul(f.lat, -W * 0.35)), f.tan, f.lat, f.up, 1.6, 0.25, 3 + R() * 3, 0);
          mbx.box(add(base, mul(f.lat, W * 0.35)), f.tan, f.lat, f.up, 1.6, 0.25, 3 + R() * 3, 0);
          mbx.box(add(base, mul(f.up, 0.1)), f.tan, f.lat, f.up, 0.3, W * 0.4, 0.12, 4);
        }
        if (R() < 0.3) mbx.cyl(add(p, add(mul(f.lat, -W - 0.2), mul(f.up, R() * Hh - Hh / 2))), f.lat, 0.6, -2.5 - R() * 3, 10, 1);
      }
      // segment length grows with distance
      const step = Math.max(cfg.minStep, d * cfg.stepPerDist) / Rr;
      prev = phi;
      phi += step;
    }
    if (ringsN.length > 1) { const qs = mbNear.hull.length; mbNear.loft(ringsN, 0, true, ringsF.length === 0); quadsNear.push(...mbNear.hull.slice(qs)); }
    if (ringsF.length > 1) { if (ringsN.length) ringsF.unshift(ringsN[ringsN.length - 1]); mbFar.loft(ringsF, 2, ringsN.length === 0, true, false); }
  }
  mbNear.greeble({ quads: quadsNear, count: cfg.greebles, rnd: R, minS: 0.15, maxS: 1.6, maxH: 0.8, mats: [1, 1, 0, 4], stack: 0.4, pipes: 0.15 });
  // jagged broken ends + hanging girders at the break
  for (const sgn of [-1, 1]) {
    const phi = breakPhi + sgn * breakGap / Rr / 2;
    const p = pt(phi), f = frame(phi);
    for (let i = 0; i < 70; i++) {
      const q = add(p, add(mul(f.lat, (R() - 0.5) * 2 * W), add(mul(f.up, (R() - 0.5) * Hh), mul(f.tan, -sgn * R() * 4))));
      const dir = norm(add(mul(f.tan, sgn), add(mul(f.lat, (R() - 0.5) * 0.8), mul(f.up, (R() - 0.5) * 0.8))));
      const u = norm(cross(dir, f.up));
      mbNear.box(q, u, norm(cross(dir, u)), dir, 0.15 + R() * 0.6, 0.15 + R() * 0.5, 1 + R() * 6, R() < 0.25 ? 3 : 1, true);
    }
  }
  const out = {};
  for (const [nm, mb] of [['RingNear', mbNear], ['RingFar', mbFar]]) {
    const { ob, arrays } = mb.upload(nm, mats);
    out[nm] = { ob, arrays, faces: mb.S.length };
  }
  return { out, pt, frame };
}
