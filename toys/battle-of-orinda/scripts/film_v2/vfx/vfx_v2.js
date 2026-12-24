import bpy from 'bpy';
import { Vector, Euler } from 'mathutils';
import { CADMeshBuilder, makeRng } from '../cad_lib.js';
import { makeFeatheredPlasmaMat } from '../materials_v2.js';

const tau = 2 * Math.PI;
const iso = (s) => [s, s, s];
const step = (p, d, s) => [0, 1, 2].map((i) => p[i] + d[i] * s);
const unit = (v) => Vector(v).normalized();
function aim(o, d, roll = 0) {
  o.rotation_mode = 'QUATERNION';
  o.rotation_quaternion = unit(d)
    .to_track_quat('Y', 'Z')
    .matmul(Euler([0, roll, 0]).to_quaternion());
}
function key(o, field, frame, value) {
  o[field] = value;
  o.keyframe_insert(field, { frame });
}
function linear(o) {
  const action = o.animation_data.action;
  const bag = action.layers[0].strips[0].channelbag(o.animation_data.action_slot);
  for (const curve of Array.from(bag.fcurves)) {
    if (!['location', 'rotation_euler', 'scale'].includes(curve.data_path)) continue;
    for (const k of Array.from(curve.keyframe_points)) k.interpolation = 'LINEAR';
    curve.update();
  }
}
function visible(o, a, b) {
  for (const field of ['hide_render', 'hide_viewport']) {
    key(o, field, a - 1, true);
    key(o, field, a, false);
    if (b != null) key(o, field, b + 1, true);
  }
}
function instance(coll, name, data, p) {
  const o = bpy.data.objects.new(name, data);
  coll.objects.link(o);
  o.location = p;
  return o;
}
function flash(coll, name, p, r, color, keys, dir = null) {
  const l = bpy.data.lights.new(name, dir ? 'SPOT' : 'POINT');
  const o = instance(coll, name, l, p);
  l.color = color;
  l.shadow_soft_size = r * 0.35;
  if (dir) {
    o.rotation_euler = unit(dir).to_track_quat('-Z', 'Y').to_euler();
    l.spot_size = 2.5;
    l.spot_blend = 0.9;
  }
  for (const [f, power] of keys) key(l, 'energy', f, power * r * r);
  visible(o, keys[0][0], keys[keys.length - 1][0]);
  return o;
}
function plasma(name, rgb, strength, power = 3.5) {
  return bpy.data.materials.get(name) ?? makeFeatheredPlasmaMat(name, [...rgb, 1], strength, power);
}

// Shader helpers accept either a literal or a socket. Keep the turbulent
// coordinates local to the mesh so the expanding cloud advects its detail.
function shader(name) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const t = mat.node_tree;
  t.nodes.clear();
  const node = (id) => t.nodes.new('ShaderNode' + id);
  function input(n, k, v) {
    const s = typeof k === 'number' ? n.inputs[k] : n.inputs.get(k);
    if (typeof v === 'number' || Array.isArray(v)) s.default_value = v;
    else t.links.new(v, s);
  }
  function math(op, ...args) {
    const n = node('Math');
    n.operation = op;
    args.forEach((v, i) => input(n, i, v));
    return n.outputs[0];
  }
  const mul = (a, b) => math('MULTIPLY', a, b);
  const attr = (property) => {
    const n = node('Attribute');
    n.attribute_type = 'VIEW_LAYER';
    n.attribute_name = property;
    return n.outputs.get('Fac');
  };
  const out = node('OutputMaterial');
  const coord = node('TexCoord').outputs.get('Object');
  const dist = node('VectorMath');
  dist.operation = 'LENGTH';
  input(dist, 0, coord);
  const radius = dist.outputs.get('Value');
  function noise(scale, w = null) {
    const n = node('TexNoise');
    if (w !== null) {
      n.noise_dimensions = '4D';
      input(n, 'W', w);
    }
    input(n, 'Vector', coord);
    input(n, 'Scale', scale);
    input(n, 'Detail', 7);
    input(n, 'Roughness', 0.63);
    input(n, 'Distortion', 0.46);
    return n.outputs.get('Fac');
  }
  function ramp(x, points) {
    const n = node('ValToRGB');
    const e = n.color_ramp.elements;
    points.forEach(([p, v], i) => {
      const stop = i === 0 ? e[0] : i === 1 ? e[1] : e.new(p);
      stop.position = p;
      stop.color = [...(typeof v === 'number' ? iso(v) : v), 1];
    });
    input(n, 'Fac', x);
    return n.outputs.get('Color');
  }
  function emit(color, strength) {
    const em = node('Emission'),
      sum = node('AddShader');
    input(em, 'Color', color);
    input(em, 'Strength', strength);
    input(sum, 0, node('BsdfTransparent').outputs[0]);
    input(sum, 1, em.outputs[0]);
    input(out, 'Surface', sum.outputs[0]);
    return mat;
  }
  return { mat, node, out, input, math, mul, attr, radius, noise, ramp, emit };
}

function clock(name, keys) {
  const scene = bpy.context.scene;
  const base = name.replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 54);
  let prop = base;
  for (let i = 1; scene.get(prop) != null; i++) prop = base + '_' + i;
  scene[prop] = 0.5;
  for (const [frame, value] of keys) {
    scene[prop] = value;
    scene.keyframe_insert(`["${prop}"]`, { frame });
  }
  return prop;
}

// Profile is measured backwards from the leading tip, not the midpoint.
function needle(mesh, length, r, slot) {
  const profile = [
    [-1, 0.008],
    [-0.45, 0.56],
    [-0.09, 0.94],
    [-0.025, 1],
    [0, 0.06],
  ];
  mesh.addRingLoft(
    profile.map(([y, s]) =>
      Array.from({ length: 20 }, (_, i) => {
        const a = (tau * i) / 20;
        return [r * s * Math.cos(a), y * length, -r * s * Math.sin(a)];
      }),
    ),
    slot,
  );
}
function fly(o, start, end, a, b) {
  aim(o, step(end, start, -1));
  key(o, 'location', a, start);
  key(o, 'location', b, end);
  linear(o);
  visible(o, a, b);
}

async function shield(coll, name, p, d, f, r) {
  const mesh = new CADMeshBuilder();
  const point = (x, z) =>
    mesh.addVert(x + 0.023 * Math.sin(12 * z), 0.52 * (x * x + z * z), z + 0.017 * Math.sin(17 * x));
  // Project a honeycomb onto a paraboloid. Separate ribs from the
  // continuous film so the interference front can cross the cells.
  const h = 0.092;
  for (let j = -8; j <= 8; j++)
    for (let i = -7; i <= 7; i++) {
      const x = (i + (j & 1) * 0.5) * Math.sqrt(3) * h,
        z = j * 1.5 * h;
      if (Math.hypot(x, z) > 1.08) continue;
      const hex = (s) =>
        Array.from({ length: 6 }, (_, k) => {
          const a = (tau * k) / 6;
          return point(x + s * Math.sin(a), z + s * Math.cos(a));
        });
      const outer = hex(h),
        inner = hex(h * 0.959);
      mesh.addFace(inner.slice().reverse(), 0);
      for (let k = 0; k < 6; k++) {
        const next = (k + 1) % 6;
        mesh.addFace([outer[k], inner[k], inner[next], outer[next]], 1);
      }
    }
  const phase = clock('shield_' + name, [
    [f, 0],
    [f + 4, 0.5],
    [f + 10, 1],
  ]);
  const materials = [0.43, 1.85].map((gain, i) => {
    const { node, attr, math, mul, ramp, radius, emit, noise } = shader(name + '_film' + i);
    const t = attr(phase);
    const front = math('ABSOLUTE', math('SUBTRACT', radius, math('MULTIPLY_ADD', t, 1.45, 0.08)));
    const wave = ramp(front, [
      [0, 1],
      [0.045, 0.27],
      [0.14, 0.055],
      [0.19, 0.23],
      [0.36, 0],
    ]);
    const fresnel = math('ADD', 0.28, node('Fresnel').outputs[0]);
    return emit(
      [0.12, 0.55, 1, 1],
      mul(
        mul(wave, fresnel),
        mul(
          mul(
            gain,
            ramp(noise(4), [
              [0.34, 0.04],
              [0.62, 1],
            ]),
          ),
          ramp(radius, [
            [0, 1],
            [0.43, 0.47],
            [0.75, 0],
          ]),
        ),
      ),
    );
  });
  const dome = await mesh.upload(name + '_shield', materials, coll, { smooth: true });
  dome.location = p;
  aim(dome, d);
  dome.scale = iso(r * 2.4);
  dome.visible_shadow = false;
  visible(dome, f, f + 10);
}

// Ejecta and smoke share breach directions, not just a common origin.
const jets = [
  [-0.83, -0.32, 0.7],
  [0.9, 0.09, 0.52],
  [0.34, -0.35, -0.91],
  [-0.59, 0.12, -0.76],
  [0.14, -0.07, 1],
];

// Sub-pixel incandescent spray. One ballistic expansion per breach keeps
// the action count independent of the number of fine fragments.
async function spray(coll, name, p, r, a, b, seed, cyan, age) {
  const rand = makeRng(seed + 19);
  const peak = a + Math.min(27, (b - a) * 0.25);
  const embers = [cyan ? [0.1, 0.5, 1, 1] : [1, 0.18, 0.016, 1], [1, 0.88, 0.68, 1]].map((c, i) => {
    const { emit, mul, ramp, attr } = shader(name + '_cool' + i);
    return emit(
      c,
      mul(
        i ? 16 : 5,
        ramp(attr(age), [
          [0, 1],
          [0.2, 0.8],
          [0.4, 0.05],
          [0.57, 0],
        ]),
      ),
    );
  });
  for (const [i, axis] of jets.entries()) {
    const m = new CADMeshBuilder();
    for (let j = 0; j < 95; j++) {
      const d = unit(
        step(
          axis,
          iso(0).map(() => rand() - 0.5),
          0.78,
        ),
      );
      const point = step(iso(0), d, 0.4 + rand() ** 1.65 * 0.76);
      const size = 0.00065 + rand() ** 3 * 0.00165;
      m.addCylinder(
        point,
        step(point, d, size * (1 + rand() ** 3 * 8)),
        size,
        size * 0.45,
        4,
        rand() < 0.12 ? 1 : 0,
      );
    }
    const o = await m.upload(name + '_spray' + i, embers, coll);
    o.location = p;
    o.visible_shadow = false;
    key(o, 'scale', a, iso(r * 0.02));
    key(o, 'scale', peak, iso(r * (1 + 0.23 * rand())));
    key(o, 'scale', b, iso(r * 4));
    linear(o);
    visible(o, a, b);
  }
}
async function debris(coll, mats, name, p, r, a, b, count, seed, axis = null, cyan = false) {
  const rand = makeRng(seed);
  const prototypes = {};
  for (let i = 0; i < count; i++) {
    const plate = !axis && i % 5 === 0;
    const slot = plate ? 'plate' : rand() < 0.19 ? 'hot' : 'ember';
    const id = name + '_' + slot + i;
    let o;
    if (!prototypes[slot]) {
      const m = new CADMeshBuilder();
      if (plate) {
        const outline = [
          [-0.7, -1],
          [0.35, -0.88],
          [0.62, 0.48],
          [-0.28, 1],
          [-0.66, 0.12],
        ];
        const layer = (z) => outline.map(([x, y]) => [x, y, z + 0.15 * x * y]);
        m.addLoft(layer(-0.055), layer(0.055));
        m.addBevelBox(-0.2, 0, 0.09, 0.095, 1.3, 0.07, 0.012, 1);
      } else needle(m, 1, 0.13, 0);
      const materials = plate
        ? [mats.imperialDark, mats.heatMetal]
        : [slot === 'hot' ? mats.blastWhite : cyan ? mats.ionBlueHalo : mats.moltenHull];
      o = await m.upload(id, materials, coll, { smooth: !plate });
      prototypes[slot] = o.data;
    } else o = instance(coll, id, prototypes[slot], p);
    const dir = unit(
      step(
        iso(0).map(() => rand() * 2 - 1),
        axis ?? jets[(i * 3 + Math.floor(i / 6)) % jets.length],
        axis ? 1.05 : i % 4 === 0 ? 0 : 3.6,
      ),
    );
    const s = r * (plate ? 0.007 + rand() * 0.029 : 0.004 + rand() ** 4 * (axis ? 0.06 : 0.024));
    const end = plate ? b : a + (b - a) * (0.42 + 0.58 * rand());
    const dist = r * (0.55 + rand() ** 1.65 * 2.64);
    if (plate) {
      key(
        o,
        'rotation_euler',
        a,
        iso(0).map(() => rand() * tau),
      );
      key(
        o,
        'rotation_euler',
        b,
        iso(0).map(() => rand() * 25 - 12),
      );
    } else aim(o, dir);
    key(o, 'scale', a, iso(s));
    if (!plate) {
      key(o, 'scale', a + (end - a) * 0.42, [s * 0.65, s, s * 0.65]);
      key(o, 'scale', end, iso(0.00001));
    }
    // Brief acceleration under gas pressure, then coast in vacuum.
    for (const [t, u] of [
      [0, 0.035],
      [0.04, 0.055],
      [0.12, 0.17],
      [1, 1],
    ])
      key(o, 'location', a + (end - a) * t, step(p, dir, r * u * 0.8 + dist * u));
    linear(o);
    visible(o, a, Math.floor(end));
  }
}

export async function addOpticalSalvoV2(coll, mats, cfg) {
  const {
    prefix = 'Bolt',
    origin,
    target,
    count = 16,
    frameStart = 1,
    frameEnd = 240,
    travelFrames = 14,
    boltLen = 5.5,
    radius = 0.085,
    spreadOrigin = 16,
    spreadTarget = 14,
    seed = 101,
    impactStyle,
    impactRadius = 0.85,
    impactLightColor,
  } = cfg;
  const color = String(cfg.color ?? cfg.type ?? 'green').toLowerCase();
  const halo = color.includes('red')
    ? mats.laserRedHalo
    : /ion|blue|cyan/.test(color)
      ? mats.ionBlueHalo
      : mats.laserGreenHalo;
  const rand = makeRng(seed),
    bolts = [];
  const scatter = (p, s) => [0, 1, 2].map((i) => p[i] + (rand() - 0.5) * s * (i === 2 ? 0.5 : 1));
  const mesh = new CADMeshBuilder();
  needle(mesh, boltLen * 0.53, radius * 0.42, 0);
  needle(mesh, boltLen, radius * 1.45, 1);
  for (let i = 0; i < count; i++) {
    const name = prefix + '_' + i;
    const p = scatter(origin, spreadOrigin),
      q = scatter(target, spreadTarget);
    const a =
      cfg.fLaunch ??
      (count === 1
        ? frameStart
        : Math.round(
            frameStart - travelFrames * 0.6 + rand() * (frameEnd - frameStart + travelFrames * 0.4),
          ));
    const b = cfg.fHit ?? a + Math.max(1, Math.round(travelFrames * (count === 1 ? 1 : 0.8 + 0.4 * rand())));
    const o = i
      ? instance(coll, name, bolts[0].data, p)
      : await mesh.upload(name, [mats.laserCoreWhite, halo], coll, { smooth: true });
    fly(o, p, q, a, b);
    bolts.push(o);
    if (!['shield', 'hull'].includes(impactStyle) || b > frameEnd) continue;
    const d = unit(step(q, p, -1)),
      r = impactRadius;
    const deflect = impactStyle === 'shield';
    if (deflect) await shield(coll, name, q, d, b, r);
    else await debris(coll, mats, name, q, r, b, b + 14, cfg.sparkCount ?? 16, seed + i, d.mul(-1));
    const c = impactLightColor ?? (deflect ? [0.15, 0.58, 1] : [1, 0.25, 0.04]);
    flash(coll, name + '_hit', step(q, d, -0.18 * r), r, c, [
      [b - 1, 0],
      [b, 540],
      [b + 2, 110],
      [b + 6, 0],
    ]);
    await flare(coll, name, q, b, r * 0.96, c, 5);
  }
  return bolts;
}

export async function addProtonTorpedoV2(coll, mats, cfg) {
  const { name = 'Torpedo', p0, p1, fLaunch, fHit, radius: r = 0.22 } = cfg;
  const m = new CADMeshBuilder();
  m.addEllipsoid(0, 0, 0, r, r * 1.4, r, 32, 20, 0);
  m.addEllipsoid(0, 0, 0, 2.9 * r, 3.9 * r, 2.9 * r, 40, 24, 1);
  needle(m, 26 * r, 1.6 * r, 2);
  const o = await m.upload(
    name,
    [
      plasma('ProtonHot', [0.68, 1, 1], 58),
      plasma('ProtonAura', [0.018, 0.18, 1], 6),
      plasma('ProtonWake', [0.025, 0.32, 1], 2.5),
    ],
    coll,
    { smooth: true },
  );
  fly(o, p0, p1, fLaunch, fHit);
  const light = flash(
    coll,
    name + '_light',
    iso(0),
    r,
    [0.16, 0.56, 1],
    [
      [fLaunch, 15000],
      [fHit, 15000],
    ],
  );
  light.parent = o;
  return o;
}

function radial(name, c, gain) {
  const existing = bpy.data.materials.get(name);
  if (existing) return existing;
  const { node, math, mul, emit } = shader(name);
  // Recover projected distance from the smooth normal, so even the
  // overexposed core has a long skirt instead of a clipped circular rim.
  const cosine = math('SUBTRACT', 1, node('LayerWeight').outputs.get('Facing'));
  const radius = math('SQRT', math('MAXIMUM', 0, math('SUBTRACT', 1, mul(cosine, cosine))));
  return emit([...c, 1], mul(gain, math('POWER', math('SUBTRACT', 1, radius), 3.5)));
}

async function flare(coll, name, p, f, r, c, duration) {
  const m = new CADMeshBuilder();
  const rand = makeRng(97);
  for (const [s, j] of [
    [0.105, 0],
    [0.52, 1],
    [1.35, 2],
  ])
    m.addEllipsoid(0, 0, 0, s, s, s, 64, 40, j);
  // Diffracted rays are transparent too. No opaque centre or end caps.
  for (let i = 0; i < 20; i++) {
    const d = unit(iso(0).map(() => rand() - 0.5));
    m.addCylinder(iso(0), step(iso(0), d, 0.12 + rand() ** 3 * 0.68), 0.009, 0.0001, 12, 3, false, false);
  }
  const tag = c.map((v) => Math.round(v * 255)).join('_');
  const flare = await m.upload(
    name + '_burst',
    [
      radial('V2_Pin', [0.82, 0.96, 1], 65),
      radial('V2_Penumbra' + tag, c, 2.15),
      radial('V2_Haze' + tag, c, 0.12),
      plasma('V2_Spokes' + tag, c, 0.27),
    ],
    coll,
    { smooth: true },
  );
  flare.location = p;
  flare.visible_shadow = false;
  key(flare, 'scale', f - 1, iso(0.00001));
  key(flare, 'scale', f, iso(r));
  key(flare, 'scale', f + duration, iso(0.00001));
  visible(flare, f, f + duration);
  return flare;
}

async function transit(coll, mats, ship, p, fwd, roll, f, opts, jump) {
  const d = unit(fwd),
    name = ship.name + (jump ? '_jump' : '_return');
  const r = opts.streakRad ?? (jump ? 4.2 : 2.8),
    length = opts.streakLen ?? (jump ? 260 : 140);
  const size = opts.flashScale ?? r * 5,
    peak = f + (jump ? 7 : 3);
  const base = Array.from(ship.scale);
  aim(ship, d, roll);
  const pose = (frame, offset, width, stretch) => {
    key(ship, 'location', frame, step(p, d, offset));
    key(
      ship,
      'scale',
      frame,
      base.map((s, i) => s * (i === 1 ? stretch : width)),
    );
  };
  if (jump) {
    const distance = opts.leapDist ?? 480;
    if (f > 1) pose(1, -(opts.preDrift ?? 18), 1, 1);
    pose(f, 0, 1, 1);
    pose(f + 4, distance * 0.03, 0.85, 2.2);
    pose(f + 11, distance, 0.35, 16);
    linear(ship);
  } else {
    pose(f, -length * 1.6, 0.65, 7.5);
    pose(f + 5, 0, 1, 1);
    const end = opts.frameEnd ?? bpy.context.scene.frame_end;
    if (end > f + 5) pose(end, opts.postDrift ?? 14, 1, 1);
  }
  // An Empty's visibility does not propagate to the appended ship's hull.
  const gate = (o) => {
    if (!o.hide_render || o === ship) visible(o, jump ? 1 : f, jump ? f + 11 : null);
    for (const child of Array.from(o.children)) gate(child);
  };
  gate(ship);
  const mesh = new CADMeshBuilder();
  needle(mesh, length, r, 0);
  needle(mesh, length * 0.5, r * 0.13, 1);
  const tunnel = await mesh.upload(
    name + '_cone',
    [plasma('V2_CherenkovMist', [0.025, 0.28, 1], 0.62), mats.engineCyanHalo],
    coll,
    { smooth: true },
  );
  aim(tunnel, d.mul(jump ? -1 : 1));
  tunnel.location = p;
  const start = jump ? f + 2 : f - 5;
  if (!jump) {
    key(tunnel, 'location', start, step(p, d, -length * 1.6));
    key(tunnel, 'location', peak, p);
  }
  key(tunnel, 'scale', start, [0.01, jump ? 0.05 : 1.8, 0.01]);
  key(tunnel, 'scale', peak, [1, jump ? 1.35 : 0.65, 1]);
  key(tunnel, 'scale', peak + 7, [0.001, jump ? 2 : 0.01, 0.001]);
  linear(tunnel);
  visible(tunnel, start, peak + 7);
  const c = [0.075, 0.46, 1];
  await flare(coll, name, p, peak, size, c, 9);
  flash(
    coll,
    name + '_beam',
    step(p, d, -size * 0.64),
    size,
    [0.32, 0.74, 1],
    [
      [peak - 2, 0],
      [peak, 220],
      [peak + 10, 0],
    ],
    d,
  );
  return tunnel;
}

export async function addHyperspaceReversionV2(
  coll,
  mats,
  shipObj,
  finalLoc,
  fwdVec,
  rollRad,
  revertFrame,
  opts = {},
) {
  return transit(coll, mats, shipObj, finalLoc, fwdVec, rollRad, revertFrame, opts, false);
}
export async function addHyperspaceJumpV2(
  coll,
  mats,
  shipObj,
  startLoc,
  fwdVec,
  rollRad,
  jumpFrame,
  opts = {},
) {
  return transit(coll, mats, shipObj, startLoc, fwdVec, rollRad, jumpFrame, opts, true);
}

function fire(name, wProp, ageProp, r, cyan) {
  const { mat, node, out, input, math, mul, attr, radius, noise, ramp } = shader(name + '_combustion');
  mat.cycles.volume_step_rate = 0.66;
  const vol = node('VolumePrincipled');
  const w = attr(wProp),
    age = attr(ageProp);
  const plume = noise(2.3, w),
    eddies = noise(10.8, mul(w, 0.55)),
    filaments = noise(32, w);
  const add = (a, b) => math('ADD', a, b);
  const offset = (x, s) => math('MULTIPLY_ADD', x, s, -s / 2);
  // Union turbulent lobes inside one volume. Stacking individual volumes
  // multiplies ray-marching cost wherever the jets cross at the origin.
  const coord = node('TexCoord').outputs.get('Object');
  function distance(d, offset) {
    const n = node('VectorMath');
    n.operation = 'DISTANCE';
    input(n, 0, coord);
    input(n, 1, step(iso(0), unit(d), offset));
    return n.outputs.get('Value');
  }
  let boundary = add(radius, add(offset(plume, 2.3), offset(eddies, 0.74)));
  let combustion = radius;
  const billows = add(offset(plume, 0.74), offset(eddies, 0.66));
  const squared = mul(radius, radius);
  const curl = add(offset(eddies, 0.31), offset(filaments, 0.28));
  for (const [i, d] of jets.entries()) {
    const reach = [0.83, 0.73, 0.62, 0.72, 0.86][i];
    const width = [0.14, 0.22, 0.14, 0.17, 0.24][i];
    const lobe = add(distance(d, reach), billows);
    boundary = math('MINIMUM', boundary, add(lobe, 0.68 - width));
    const channel = distance(d, reach * 0.56);
    combustion = math('MINIMUM', combustion, add(channel, 0.43 - width));
    // Perpendicular distance to a finite segment. A narrowing cone of
    // pulverised armour follows the leading fragment through the smoke.
    const dot = node('VectorMath');
    dot.operation = 'DOT_PRODUCT';
    input(dot, 0, coord);
    input(dot, 1, Array.from(unit(d)));
    const along = math(
      'MINIMUM',
      [1.44, 1.23, 1.19, 1.36, 1.1][i],
      math('MAXIMUM', 0, dot.outputs.get('Value')),
    );
    const projection = math('SUBTRACT', mul(2, dot.outputs.get('Value')), along);
    const perp = math('SQRT', math('MAXIMUM', 0, math('SUBTRACT', squared, mul(along, projection))));
    const tube = add(add(perp, curl), math('MULTIPLY_ADD', along, 0.105, 0.5));
    boundary = math('MINIMUM', boundary, tube);
  }
  const field = ramp(add(boundary, offset(filaments, 0.36)), [
    [0, 1],
    [0.61, 0.94],
    [0.68, 0.34],
    [0.73, 0],
  ]);
  const density = mul(
    field,
    ramp(mul(radius, 0.62), [
      [0, 1],
      [0.86, 1],
      [0.99, 0],
    ]),
  );
  // Hot channels and soot are anti-correlated. Scale coefficients by
  // inverse world radius to retain the same optical depth at fighter scale.
  const heat = add(
    add(mul(combustion, 0.99), offset(eddies, 1.82)),
    add(mul(age, 0.69), offset(filaments, 0.81)),
  );
  const soot = ramp(heat, [
    [0, 0.015],
    [0.36, 0.06],
    [0.48, 0.28],
    [0.58, 1],
  ]);
  const fuel = mul(
    density,
    ramp(age, [
      [0, 1],
      [0.67, 0.94],
      [1, 0],
    ]),
  );
  input(vol, 'Density', mul(mul(fuel, soot), 28 / r));
  input(vol, 'Color', [0.19, 0.17, 0.16, 1]);
  input(vol, 'Anisotropy', 0.23);
  const temperature = ramp(heat, [
    [0, 1],
    [0.16, 0.65],
    [0.32, 0.34],
    [0.46, 0.18],
    [0.57, 0.1],
  ]);
  const blackbody = node('Blackbody');
  input(blackbody, 'Temperature', mul(temperature, 6500));
  const tint = cyan
    ? ramp(heat, [
        [0, [0.74, 0.97, 1]],
        [0.34, [0.03, 0.38, 1]],
        [0.5, [1, 0.11, 0.018]],
      ])
    : blackbody.outputs[0];
  input(vol, 'Emission Color', tint);
  const intensity = ramp(heat, [
    [0, 1],
    [0.22, 0.37],
    [0.36, 0.065],
    [0.48, 0.008],
    [0.54, 0],
  ]);
  input(vol, 'Emission Strength', mul(mul(fuel, intensity), 345 / r));
  input(out, 'Volume', vol.outputs[0]);
  return mat;
}

async function shock(coll, name, p, a, b, r, cyan) {
  const { math, mul, radius, noise, ramp, emit, attr } = shader(name + '_ionisation');
  const envelope = attr(
    clock('shock_' + name, [
      [a, 0.7],
      [a + (b - a) * 0.18, 1],
      [b, 0],
    ]),
  );
  const warp = noise(6.8),
    veil = noise(32);
  const radial = math('ADD', radius, math('MULTIPLY_ADD', warp, 0.42, -0.21));
  const crest = ramp(radial, [
    [0.61, 0],
    [0.74, 0.04],
    [0.795, 0.2],
    [0.81, 1],
    [0.827, 0.12],
    [0.88, 0],
  ]);
  const gaps = ramp(veil, [
    [0.36, 0],
    [0.49, 0.055],
    [0.61, 1],
  ]);
  const color = cyan ? [0.12, 0.58, 1, 1] : [1, 0.29, 0.055, 1];
  const breaks = ramp(noise(2.7), [
    [0.43, 0.045],
    [0.51, 0.16],
    [0.59, 1],
  ]);
  const mat = emit(color, mul(mul(crest, gaps), mul(envelope, mul(breaks, 1.45))));
  const m = new CADMeshBuilder();
  m.addFace(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => m.addVert(x, y, 0)),
  );
  const ring = await m.upload(name + '_shock', [mat], coll);
  ring.visible_shadow = false;
  ring.location = p;
  ring.rotation_euler = [0.28, 0.34, -0.35];
  key(ring, 'scale', a, iso(0.05 * r));
  key(ring, 'scale', a + (b - a) * 0.33, iso(1.95 * r));
  key(ring, 'scale', b, iso(3.8 * r));
  visible(ring, a, b);
}

export async function addVolumetricExplosionV2(coll, mats, cfg) {
  const {
    name = 'Blast',
    center: p,
    startFrame: a = 1,
    endFrame: b = 240,
    maxRadius: r = 7.5,
    electricCyan: cyan = false,
    withShockwave = true,
    debrisCount = 42,
    seed = 505,
  } = cfg;
  if (!(b > a && r > 0)) throw new Error('Explosion needs positive radius and duration');
  const duration = b - a;
  const w = clock('exp_w_' + name, [
    [a, seed * 0.001],
    [b, seed * 0.001 + duration * 0.008],
  ]);
  const age = clock('exp_age_' + name, [
    [a, 0],
    [a + duration * 0.5, 0.5],
    [b, 1],
  ]);
  const m = new CADMeshBuilder();
  m.addBox(0, 0, 0, 3.2, 3.2, 3.2);
  const volObj = await m.upload(name + '_volume', [fire(name, w, age, r, cyan)], coll);
  volObj.location = p;
  key(volObj, 'scale', a, iso(0.09 * r));
  key(volObj, 'scale', a + Math.min(28, duration * 0.31), [r, 0.85 * r, 0.96 * r]);
  key(volObj, 'scale', b, [1.53 * r, 1.39 * r, 1.72 * r]);
  visible(volObj, a, b);
  if (withShockwave) await shock(coll, name, p, a, Math.min(a + 95, b), r, cyan);
  const rand = makeRng(seed);
  const keys = [
    [a - 1, 0],
    [a, 440],
  ];
  for (let i = 2; i < duration; i += 3)
    keys.push([a + i, (170 + rand() * 480) * Math.exp((-5 * i) / duration)]);
  keys.push([b, 0]);
  const light = flash(
    coll,
    name + '_light',
    step(p, [0, -0.12, 0.08], r),
    r,
    cyan ? [0.22, 0.58, 1] : [1, 0.29, 0.046],
    keys,
  );
  await debris(coll, mats, name, p, r, a, b, debrisCount, seed, null, cyan);
  if (debrisCount > 0) await spray(coll, name, p, r, a, b, seed, cyan, age);
  return { volObj, light };
}
