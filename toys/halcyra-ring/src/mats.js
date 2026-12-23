// mats.js — Cycles materials for the Halcyra Ring battle.
import bpy from 'bpy';
const D = bpy.data;

function fresh(name) {
  const old = D.materials.get(name);
  if (old) D.materials.remove(old);
  const m = D.materials.new(name);
  m.use_nodes = true;
  const nt = m.node_tree;
  for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  return [m, nt];
}
const N = (nt, type, props = {}) => { const n = nt.nodes.new(type); for (const k in props) n[k] = props[k]; return n; };
const L = (nt, a, b) => nt.links.new(a, b);

// Panelled hull: base colour broken up by object-space voronoi panels + fine noise grime.
export function hull(name, { base, alt, metal = 0.6, rough = 0.42, scale = 3.0, emitColor = null, emitStrength = 0, windowScale = 40, windowDensity = 0.08 }) {
  const [m, nt] = fresh(name);
  const out = N(nt, 'ShaderNodeOutputMaterial');
  const bsdf = N(nt, 'ShaderNodeBsdfPrincipled');
  const tc = N(nt, 'ShaderNodeTexCoord');
  const vor = N(nt, 'ShaderNodeTexVoronoi', { feature: 'F1', distance: 'CHEBYCHEV' });
  vor.inputs.get('Randomness').default_value = 0.7;
  vor.inputs.get('Scale').default_value = scale;
  L(nt, tc.outputs.get('Object'), vor.inputs.get('Vector'));
  // panel tint: random cell colour -> mix base/alt
  const ramp = N(nt, 'ShaderNodeValToRGB');
  ramp.color_ramp.elements[0].color = [...base, 1];
  ramp.color_ramp.elements[1].color = [...alt, 1];
  const sep = N(nt, 'ShaderNodeSeparateColor');
  L(nt, vor.outputs.get('Color'), sep.inputs.get('Color'));
  L(nt, sep.outputs.get('Red'), ramp.inputs.get('Fac'));
  // panel seams: voronoi distance-to-edge
  // F2 - F1 with a Chebychev metric gives straight, rectilinear plate seams
  const f2 = N(nt, 'ShaderNodeTexVoronoi', { feature: 'F2', distance: 'CHEBYCHEV' });
  f2.inputs.get('Scale').default_value = scale;
  f2.inputs.get('Randomness').default_value = 0.7;
  L(nt, tc.outputs.get('Object'), f2.inputs.get('Vector'));
  const edge = N(nt, 'ShaderNodeMath', { operation: 'SUBTRACT' });
  L(nt, f2.outputs.get('Distance'), edge.inputs[0]);
  L(nt, vor.outputs.get('Distance'), edge.inputs[1]);
  const seam = N(nt, 'ShaderNodeMapRange');
  seam.inputs.get('From Min').default_value = 0.0;
  seam.inputs.get('From Max').default_value = 0.04;
  seam.inputs.get('To Min').default_value = 0.35;
  seam.inputs.get('To Max').default_value = 1.0;
  L(nt, edge.outputs.get('Value'), seam.inputs.get('Value'));
  // grime noise
  const noise = N(nt, 'ShaderNodeTexNoise');
  noise.inputs.get('Scale').default_value = scale * 6;
  noise.inputs.get('Detail').default_value = 8;
  L(nt, tc.outputs.get('Object'), noise.inputs.get('Vector'));
  const grime = N(nt, 'ShaderNodeMapRange');
  grime.inputs.get('From Min').default_value = 0.35;
  grime.inputs.get('From Max').default_value = 0.7;
  grime.inputs.get('To Min').default_value = 0.7;
  grime.inputs.get('To Max').default_value = 1.05;
  L(nt, noise.outputs.get('Fac'), grime.inputs.get('Value'));
  const m1 = N(nt, 'ShaderNodeMix'); m1.data_type = 'RGBA'; m1.blend_type = 'MULTIPLY';
  m1.inputs.get('Factor').default_value = 1;
  L(nt, ramp.outputs.get('Color'), m1.inputs.get('A'));
  L(nt, seam.outputs.get('Result'), m1.inputs.get('B'));
  const m2 = N(nt, 'ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY';
  m2.inputs.get('Factor').default_value = 1;
  L(nt, m1.outputs.get('Result'), m2.inputs.get('A'));
  L(nt, grime.outputs.get('Result'), m2.inputs.get('B'));
  L(nt, m2.outputs.get('Result'), bsdf.inputs.get('Base Color'));
  bsdf.inputs.get('Metallic').default_value = metal;
  // roughness varies per panel
  const rr = N(nt, 'ShaderNodeMapRange');
  rr.inputs.get('To Min').default_value = rough * 0.7;
  rr.inputs.get('To Max').default_value = rough * 1.3;
  L(nt, sep.outputs.get('Green'), rr.inputs.get('Value'));
  L(nt, rr.outputs.get('Result'), bsdf.inputs.get('Roughness'));
  // panel bump from seams
  const bump = N(nt, 'ShaderNodeBump');
  bump.inputs.get('Strength').default_value = 0.25;
  L(nt, seam.outputs.get('Result'), bump.inputs.get('Height'));
  L(nt, bump.outputs.get('Normal'), bsdf.inputs.get('Normal'));
  if (emitColor) {
    // sparse lit windows: small bricks with a random threshold
    const brick = N(nt, 'ShaderNodeTexBrick');
    brick.inputs.get('Scale').default_value = windowScale;
    brick.inputs.get('Mortar Size').default_value = 0.25;
    brick.inputs.get('Color1').default_value = [1, 1, 1, 1];
    brick.inputs.get('Color2').default_value = [0, 0, 0, 1];
    brick.inputs.get('Mortar').default_value = [0, 0, 0, 1];
    brick.offset = 0.5; brick.squash = 3.0;
    const map = N(nt, 'ShaderNodeMapping');
    map.inputs.get('Scale').default_value = [1, 1, 3];
    L(nt, tc.outputs.get('Object'), map.inputs.get('Vector'));
    L(nt, map.outputs.get('Vector'), brick.inputs.get('Vector'));
    const wn = N(nt, 'ShaderNodeTexWhiteNoise');
    wn.noise_dimensions = '3D';
    const snap = N(nt, 'ShaderNodeVectorMath', { operation: 'SNAP' });
    snap.inputs[1].default_value = [1 / windowScale * 2, 1 / windowScale * 2, 1 / windowScale * 0.6];
    L(nt, tc.outputs.get('Object'), snap.inputs[0]);
    L(nt, snap.outputs.get('Vector'), wn.inputs.get('Vector'));
    const thr = N(nt, 'ShaderNodeMath', { operation: 'LESS_THAN' });
    thr.inputs[1].default_value = windowDensity;
    L(nt, wn.outputs.get('Value'), thr.inputs[0]);
    const mm = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' });
    L(nt, thr.outputs.get('Value'), mm.inputs[0]);
    L(nt, brick.outputs.get('Fac'), mm.inputs[1]);
    // only on near-vertical faces (side windows)
    const geo = N(nt, 'ShaderNodeNewGeometry');
    const sepN = N(nt, 'ShaderNodeSeparateXYZ');
    L(nt, geo.outputs.get('Normal'), sepN.inputs.get('Vector'));
    const absz = N(nt, 'ShaderNodeMath', { operation: 'ABSOLUTE' });
    L(nt, sepN.outputs.get('Z'), absz.inputs[0]);
    const side = N(nt, 'ShaderNodeMath', { operation: 'LESS_THAN' });
    side.inputs[1].default_value = 0.45;
    L(nt, absz.outputs.get('Value'), side.inputs[0]);
    const mm2 = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' });
    L(nt, mm.outputs.get('Value'), mm2.inputs[0]);
    L(nt, side.outputs.get('Value'), mm2.inputs[1]);
    const es = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' });
    es.inputs[1].default_value = emitStrength;
    L(nt, mm2.outputs.get('Value'), es.inputs[0]);
    bsdf.inputs.get('Emission Color').default_value = [...emitColor, 1];
    L(nt, es.outputs.get('Value'), bsdf.inputs.get('Emission Strength'));
  }
  L(nt, bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));
  return m;
}

export function simple(name, color, { metal = 0.5, rough = 0.5, emit = null, emitStrength = 0 } = {}) {
  const [m, nt] = fresh(name);
  const out = N(nt, 'ShaderNodeOutputMaterial');
  const b = N(nt, 'ShaderNodeBsdfPrincipled');
  b.inputs.get('Base Color').default_value = [...color, 1];
  b.inputs.get('Metallic').default_value = metal;
  b.inputs.get('Roughness').default_value = rough;
  if (emit) { b.inputs.get('Emission Color').default_value = [...emit, 1]; b.inputs.get('Emission Strength').default_value = emitStrength; }
  L(nt, b.outputs.get('BSDF'), out.inputs.get('Surface'));
  return m;
}

export function emission(name, color, strength) {
  const [m, nt] = fresh(name);
  const out = N(nt, 'ShaderNodeOutputMaterial');
  const e = N(nt, 'ShaderNodeEmission');
  e.inputs.get('Color').default_value = [...color, 1];
  e.inputs.get('Strength').default_value = strength;
  L(nt, e.outputs.get('Emission'), out.inputs.get('Surface'));
  return m;
}

// Beam core: emission with soft falloff toward silhouette (facing) so it reads as a glowing column.
export function beam(name, core, edge, strength) {
  const [m, nt] = fresh(name);
  const out = N(nt, 'ShaderNodeOutputMaterial');
  const lw = N(nt, 'ShaderNodeLayerWeight');
  lw.inputs.get('Blend').default_value = 0.5;
  const pw = N(nt, 'ShaderNodeMath', { operation: 'POWER' });
  L(nt, lw.outputs.get('Facing'), pw.inputs[0]);
  pw.inputs[1].default_value = 1.0;
  const inv = N(nt, 'ShaderNodeMath', { operation: 'SUBTRACT' });
  inv.inputs[0].default_value = 1;
  L(nt, pw.outputs.get('Value'), inv.inputs[1]);
  const col = N(nt, 'ShaderNodeMix'); col.data_type = 'RGBA';
  col.inputs.get('A').default_value = [...core, 1];
  col.inputs.get('B').default_value = [...edge, 1];
  L(nt, lw.outputs.get('Facing'), col.inputs.get('Factor'));
  const e = N(nt, 'ShaderNodeEmission');
  L(nt, col.outputs.get('Result'), e.inputs.get('Color'));
  const st = N(nt, 'ShaderNodeMath', { operation: 'MULTIPLY' });
  st.inputs[1].default_value = strength;
  const sq = N(nt, 'ShaderNodeMath', { operation: 'POWER' });
  sq.inputs[1].default_value = 1.5;
  L(nt, inv.outputs.get('Value'), sq.inputs[0]);
  L(nt, sq.outputs.get('Value'), st.inputs[0]);
  L(nt, st.outputs.get('Value'), e.inputs.get('Strength'));
  const tr = N(nt, 'ShaderNodeBsdfTransparent');
  const mix = N(nt, 'ShaderNodeMixShader');
  L(nt, sq.outputs.get('Value'), mix.inputs[0]);
  L(nt, tr.outputs.get('BSDF'), mix.inputs[1]);
  L(nt, e.outputs.get('Emission'), mix.inputs[2]);
  L(nt, mix.outputs.get('Shader'), out.inputs.get('Surface'));
  m.surface_render_method = 'BLENDED';
  return m;
}
