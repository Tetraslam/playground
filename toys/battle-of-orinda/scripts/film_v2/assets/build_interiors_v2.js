// ba --session astra_interiors script assets/build_interiors_v2.js --root "$PWD" --module_paths "$PWD"
// params.asset: reaper | lusankya | cockpit (omit for all). params.mode: proof | draft | final
import bpy from 'bpy';
import { Vector } from 'mathutils';
import { CADMeshBuilder, makeRng } from '../cad_lib.js';
import { createMaterialsV2, makeFeatheredPlasmaMat } from '../materials_v2.js';
import { V2_ASSETS, setupLookdevWorldAndLights } from '../lookdev_rig.js';
const { sin, cos, PI, hypot, atan2 } = Math,
  tau = 2 * PI,
  sides = [-1, 1];
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const mode = params.mode || 'final';
if (!['proof', 'draft', 'final'].includes(mode)) throw new Error('Unknown render mode: ' + mode);
async function build(id) {
  if (!['reaper', 'lusankya', 'cockpit'].includes(id)) throw new Error('Unknown set: ' + id);
  await ba.session.reset({ width: 1920, height: 1080, fps: 24 });
  const scene = C.scene,
    rep = id === 'lusankya',
    pov = id === 'cockpit',
    rand = makeRng(129);
  const name = pov ? 'Hero_XWing_Cockpit' : rep ? 'Hero_Bridge_Lusankya' : 'Hero_Bridge_Reaper';
  const path = V2_ASSETS + '/asset_' + (pov ? 'xwing_cockpit' : 'bridge_' + id);
  const col = D.collections.new(name);
  scene.collection.children.link(col);
  function object(n, data, parent) {
    const o = D.objects.new(n, data);
    col.objects.link(o);
    if (parent) o.parent = parent;
    return o;
  }
  const root = object(name + '_Root', null);
  const stock = createMaterialsV2(),
    mats = [];
  function slot(m) {
    return mats.push(m) - 1;
  }
  function finish(n, c, metal = 0, r = 0.35, light = 0, grain = 0) {
    const m = D.materials.new(n);
    m.use_nodes = true;
    const t = m.node_tree,
      b = t.nodes.get('Principled BSDF');
    for (const [k, v] of Object.entries({
      'Base Color': [...c, 1],
      Metallic: metal,
      Roughness: r,
      'Emission Color': [...c, 1],
      'Emission Strength': light,
    }))
      b.inputs.get(k).default_value = v;
    if (grain) {
      const noise = t.nodes.new('ShaderNodeTexNoise'),
        bump = t.nodes.new('ShaderNodeBump');
      noise.inputs.get('Scale').default_value = grain;
      bump.inputs.get('Strength').default_value = 0.23;
      bump.inputs.get('Distance').default_value = 0.00045;
      t.links.new(t.nodes.new('ShaderNodeTexCoord').outputs.get('Object'), noise.inputs[0]);
      t.links.new(noise.outputs[0], bump.inputs.get('Height'));
      t.links.new(bump.outputs[0], b.inputs.get('Normal'));
    }
    return slot(m);
  }
  const dark = finish('Carbon', [0.016, 0.02, 0.028], 0.38, 0.32, 0, 65),
    steel = finish('Gunmetal', [0.093, 0.112, 0.14], 0.6, 0.27, 0, 115),
    edge = finish('Pewter', [0.32, 0.35, 0.38], 0.74, 0.24),
    black = finish('Seal', [0.005, 0.006, 0.009], 0, 0.55),
    floor = finish('Obsidian', [0.028, 0.038, 0.05], 0.35, 0.09, 0, 65),
    leather = finish('Calfskin', [0.012, 0.011, 0.014], 0.06, 0.18, 0, 360),
    cloth = finish('Serge', rep ? [0.045, 0.059, 0.089] : [0.039, 0.042, 0.036], 0, 0.76, 0, 610),
    skin = finish('Complexion', [0.37, 0.17, 0.092], 0, 0.53),
    hair = finish('Hair', rep ? [0.046, 0.021, 0.012] : [0.18, 0.17, 0.15], 0, 0.58, 0, 420);
  const white = finish('Pearl', [0.78, 0.9, 1], 0, 0.3, 6),
    red = finish('Alarm', [1, 0.012, 0.003], 0, 0.25, 5),
    amber = finish('Tungsten', [1, 0.38, 0.066], 0, 0.3, 5),
    cyan = finish('Ice', [0.015, 0.52, 1], 0, 0.3, 4),
    wire = finish('Plot', [0.012, 0.42, 0.91], 0, 0.3, 1.65),
    mist = slot(makeFeatheredPlasmaMat('Scatter', [0.01, 0.55, 1, 1], 0.036, 1.7)),
    well = slot(makeFeatheredPlasmaMat('Gravity', [1, 0.006, 0.002, 1], 0.155, 1.6)),
    ui = slot(pov ? stock.uiXWingTargeting : stock.uiBridgeScreen),
    glass = slot(stock.canopyGlass),
    paint = slot(stock.republicRed),
    hull = slot(stock.xwingHull);
  const bs = mats[ui].node_tree.nodes.get('Principled BSDF');
  bs.inputs.get('Coat Weight').default_value = 0.018;
  bs.inputs.get('Roughness').default_value = 0.23;
  bs.inputs.get('Emission Strength').default_value = 2.6;
  bs.inputs.get('Specular IOR Level').default_value = 0.05;
  for (const i of [cloth, hair])
    mats[i].node_tree.nodes.get('Principled BSDF').inputs.get('Specular IOR Level').default_value = 0.15;
  const faint = finish('Raster', [0.008, 0.26, 0.52], 0, 0.6, 0.74);
  // Scattered machining and wear marks, separate from the high-frequency normal.
  for (const [idx, scale, lo, hi] of [
    [steel, 9, 0.18, 0.48],
    [floor, 4, 0.06, 0.135],
    [dark, 16, 0.21, 0.49],
    [leather, 145, 0.14, 0.26],
  ]) {
    const tree = mats[idx].node_tree,
      wear = tree.nodes.new('ShaderNodeTexNoise'),
      ramp = tree.nodes.new('ShaderNodeValToRGB');
    wear.inputs.get('Scale').default_value = scale;
    wear.inputs.get('Detail').default_value = 7;
    for (const [i, r] of [lo, hi].entries()) {
      ramp.color_ramp.elements[i].position = 0.31 + i * 0.38;
      ramp.color_ramp.elements[i].color = [r, r, r, 1];
    }
    tree.links.new(tree.nodes.new('ShaderNodeTexCoord').outputs.get('Object'), wear.inputs.get('Vector'));
    tree.links.new(wear.outputs[0], ramp.inputs[0]);
    tree.links.new(ramp.outputs[0], tree.nodes.get('Principled BSDF').inputs.get('Roughness'));
  }
  let g = new CADMeshBuilder(0.45);
  async function flush(n, parent = root, sub = 0) {
    const o = await g.upload(n, mats, col, { smooth: !!sub });
    o.parent = parent;
    if (sub > 0) {
      const mod = o.modifiers.new('Tailor', 'SUBSURF');
      mod.levels = sub;
      mod.render_levels = sub;
    }
    g = new CADMeshBuilder(0.45);
    return o;
  }
  function box(x, y, z, w, d, h, m, b = 0.012, rot = null) {
    g.addBevelBox(x, y, z, w, d, h, b, m, rot);
  }
  function rod(a, b, r, m, end = r, N = 12) {
    g.addCylinder(a, b, r, end, N, m);
  }
  function ball(x, y, z, w, d, h, m, rot = null) {
    g.addEllipsoid(x, y, z, w, d, h, 18, 12, m, rot);
  }
  function line(points, r, m) {
    for (let i = 1; i < points.length; i++) rod(points[i - 1], points[i], r, m, r, 6);
  }
  function ring(x, y, z, r, t, m) {
    line(
      seq(81, (i) => [x + r * cos((i * tau) / 80), y + r * sin((i * tau) / 80), z]),
      t,
      m,
    );
  }
  function lamp(n, p, q, power, size, color) {
    const l = D.lights.new(n, 'AREA'),
      o = object(n, l, root);
    o.location = p;
    o.rotation_euler = Vector(q).sub(Vector(p)).to_track_quat('-Z', 'Y').to_euler();
    l.energy = power;
    l.size = size;
    l.color = color;
  }
  // Work in local station coordinates, bake placements into each mesh batch.
  function place(x, y, z, a, fn) {
    const start = g.verts.length;
    fn();
    for (let i = start; i < g.verts.length; i += 3) {
      const X = g.verts[i],
        Y = g.verts[i + 1];
      g.verts[i] = x + cos(a) * X - sin(a) * Y;
      g.verts[i + 1] = y + sin(a) * X + cos(a) * Y;
      g.verts[i + 2] += z;
    }
  }
  function screen(x, y, z, w, tilt = 0) {
    const h = w * (pov ? 3 / 4 : 9 / 16),
      c = cos(tilt),
      s = sin(tilt);
    for (const [off, pad, m] of [
      [0.033, 0.067, steel],
      [0.021, 0.04, black],
    ])
      box(x, y + c * off, z - s * off, w + pad, 0.038, h + pad, m, 0.008, [-tilt, 0, 0]);
    g.addFace(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => g.addVert(x + (i * w) / 2, y + (j * s * h) / 2, z + (j * c * h) / 2)),
      ui,
      [0, 0, 1, 0, 1, 1, 0, 1],
    );
  }
  function keys(x, y, z, N, p, a = 0) {
    for (let i = 0; i < N; i++) {
      const X = x + (i - (N - 1) / 2) * p;
      box(X, y, z, p * 0.86, p * 0.85, p * 0.42, black, 0.002, [a, 0, 0]);
      box(
        X,
        y - p * 0.24 * sin(a),
        z + p * 0.24 * cos(a),
        p * 0.64,
        p * 0.57,
        p * 0.24,
        [steel, cyan, amber, edge, dark, red, white, dark, steel, amber][Math.floor(rand() * 10)],
        0.002,
        [a, 0, 0],
      );
    }
  }
  // Cross sections are garment patterns in millimetres: height, transverse and sagittal radii, centre offsets.
  function pattern(m, sections) {
    g.addRingLoft(
      sections.map(([z, w, d, x = 0, y = 0]) =>
        seq(56, (i) => {
          const a = (tau * i) / 56;
          // Bias folds toward stress points: waist, crook of sleeve, knee.
          const fold =
            m === cloth && z < 1480
              ? (0.5 +
                  3.7 * Math.exp(-(((z - (x === 0 ? 1110 : 1190)) / 65) ** 2)) +
                  2 * Math.exp(-(((z - 535) / 62) ** 2))) *
                (sin(3 * a + z * 0.105) + 0.54 * cos(5 * a - z * 0.083))
              : 0;
          return [
            (x + (w + fold) * cos(a)) * 0.001,
            (y + (d + fold) * sin(a)) * 0.001,
            (z +
              fold * 0.45 +
              (m === cloth && Math.abs(x) > 170 && z > 1120 && z < 1260 ? 12 * cos(a) * Math.sign(x) : 0)) *
              0.001,
          ];
        }),
      ),
      m,
    );
  }
  function officer(seated) {
    const alert = rep && !seated;
    pattern(cloth, [
      [825, 198, 145],
      [832, 198, 145],
      [922, 182, 139],
      [968, 167, 126],
      [1018, 153, 114],
      [1060, 147, 107],
      [1110, 161, 110],
      [1120, 157, 109],
      [1146, 169, 115],
      [1166, 167, 112],
      [1230, 180, 122, 0, 8],
      [1375, 212, 139, 0, 11],
      [1430, 227, 124, 0, 8],
      [1473, 220, 100],
      [1490, 154, 88],
      [1525, 75, 72],
    ]);
    pattern(leather, [
      [1023, 155, 116],
      [1026, 157, 118],
      [1084, 157, 116],
      [1086, 156, 114],
    ]);
    box(0, 0.118, 1.055, 0.094, 0.018, 0.062, edge);
    pattern(skin, [
      [1480, 72, 69],
      [1560, 59, 65, 0, 6],
      [1620, 63, 67, 0, 18],
    ]);
    pattern(cloth, [
      [1490, 96, 92],
      [1496, 91, 90],
      [1545, 79, 77],
      [1548, 79, 77],
    ]);
    pattern(skin, [
      [1555, 35, 41, 0, 79],
      [1563, 47, 55, 0, 65],
      [1596, 73, 83, 0, 38],
      [1642, 81, 98, 0, 21],
      [1680, 82, 102, 0, 15],
      [1725, 78, 94, 0, 10],
      [1775, 59, 72],
      [1796, 18, 24],
    ]);
    pattern(hair, [
      [1586, 40, 24, 0, -43],
      [1610, 69, 47, 0, -43],
      [1668, 84, 77, 0, -22],
      [1704, 89, 98, 0, 1],
      [1740, 88, 111, 0, 12],
      [1798, 62, 72],
      [1818, 16, 18],
    ]);
    if (!seated) {
      for (let k = 0; k < 200; k++) {
        const a = -PI + rand() * PI,
          j = rand() * 0.005;
        const paths = [
          [1.581 + j * 4, 0.043, 0.029, -0.041],
          [1.619, 0.078, 0.062, -0.037],
          [1.673, 0.086, 0.087, -0.015],
          [1.711, 0.09, 0.099, 0],
          [1.759, 0.088, 0.106, 0.01],
          [1.799, 0.062, 0.072, 0],
          [1.817, 0.019, 0.021, 0],
        ];
        line(
          paths
            .slice(0, alert ? 7 : 4)
            .map(([z, w, d, y], i) => [(w + j) * cos(a + 0.04 * i), y + (d + j) * sin(a + 0.04 * i), z]),
          0.00082 + j * 0.12,
          hair,
        );
      }
    }
    if (alert) {
      ball(0.018, 0.025, 1.789, 0.061, 0.082, 0.028, hair, [0.2, 0.21, 0]);
    } else if (!rep && seated) {
      pattern(dark, [
        [1540, 154, 129, 0, -30],
        [1546, 155, 131, 0, -30],
        [1560, 142, 121, 0, -29],
        [1670, 106, 111],
        [1743, 113, 130],
        [1805, 95, 104],
        [1842, 43, 55],
        [1845, 12, 12],
      ]);
      ball(0, 0.097, 1.728, 0.139, 0.117, 0.023, leather);
    } else {
      pattern(cloth, [
        [1698, 91, 109, 0, 9],
        [1702, 94, 114, 0, 8],
        [1749, 93, 112, 0, 10],
        [1794, 103, 126, 0, 16],
        [1800, 102, 126, 0, 16],
        [1805, 89, 115, 0, 16],
      ]);
      ball(0, 0.1, 1.711, 0.098, 0.1, 0.012, leather, [-0.12, 0, 0]);
      ring(0, 0, 1.75, 0.094, 0.002, black);
    }
    line(
      [
        [0, -0.087, 1.498],
        [0, -0.124, 1.423],
        [0, -0.128, 1.373],
        [0, -0.113, 1.23],
        [0, -0.108, 1.1],
      ],
      0.0024,
      black,
    );
    for (const s of sides) {
      if (!seated) {
        box(s * 0.149, -0.002, 1.493, 0.143, 0.072, 0.014, cloth, 0.006, [0, s * 0.218, 0]);
        ball(s * 0.103, -0.003, 1.512, 0.009, 0.01, 0.005, edge);
        line(
          [
            [s * 0.06, -0.071, 1.49],
            [s * 0.111, -0.091, 1.466],
            [s * 0.155, -0.089, 1.426],
            [s * 0.157, -0.095, 1.371],
            [s * 0.119, -0.087, 1.22],
            [s * 0.088, -0.091, 1.09],
          ],
          0.0028,
          dark,
        );
        for (let i = 0; i < 3; i++) {
          ball(s * 0.112, 0.114, 1.387 - 0.056 * i, 0.009, 0.008, 0.009, edge);
        }
      }
      ball(0.082 * s, 0.006, 1.64, 0.016, 0.023, 0.039, skin);
      ball(0.087 * s, -0.002, 1.64, 0.013, 0.018, 0.027, skin);
      line(
        [
          [s * 0.07, -0.125, 0.84],
          [s * 0.048, -0.11, 0.96],
          [s * 0.043, -0.108, 1.025],
        ],
        0.002,
        black,
      );
      if (seated) {
        rod([s * 0.09, 0, 0.94], [s * 0.13, 0.405, 0.926], 0.104, cloth, 0.08);
        rod([s * 0.13, 0.405, 0.926], [s * 0.13, 0.41, 0.535], 0.079, dark, 0.05);
      } else {
        const x = s * (alert ? 175 : 127);
        pattern(cloth, [
          [401, 51, 52, x],
          [474, 64, 65, x],
          [513, 70, 79, x, 14],
          [563, 67, 72, x],
          [677, 83, 89, x * 0.89, -5],
          [780, 100, 109, s * 96],
          [875, 83, 92, s * 86],
          [970, 68, 78, s * 67],
        ]);
        pattern(leather, [
          [45, 60, 135, x, 48],
          [74, 62, 132, x, 45],
          [90, 60, 102, x, 23],
          [145, 49, 58, x],
          [172, 53, 65, x],
          [180, 48, 54, x],
          [317, 66, 79, x, -12],
          [406, 70, 74, x],
          [437, 71, 76, x],
          [438, 75, 78, x],
          [455, 75, 78, x],
          [456, 69, 73, x],
        ]);
        pattern(black, [
          [0, 61, 139, x, 48],
          [6, 63, 141, x, 48],
          [42, 63, 141, x, 48],
          [47, 61, 139, x, 48],
        ]);
      }
      const forward = seated || (alert && s > 0);
      pattern(cloth, [
        [1140, 49, 52, 233 * s, forward ? 46 : -121],
        [1165, 64, 70, 232 * s, forward ? 28 : -112],
        [1181, 71, 69, 233 * s, forward ? 12 : -107],
        [1191, 65, 64, 234 * s, forward ? 9 : -106],
        [1200, 68, 68, 234 * s, forward ? 8 : -104],
        [1217, 63, 65, 231 * s, forward ? 6 : -88],
        [1235, 69, 75, 230 * s, forward ? 4 : -88],
        [1330, 72, 78, 223 * s, forward ? 0 : -48],
        [1397, 74, 87, 210 * s, -14],
        [1427, 79, 91, 204 * s, -10],
        [1471, 67, 68, 199 * s, 0],
        [1481, 29, 33, 189 * s],
      ]);
      if (forward) {
        const end = seated ? [s * 0.19, 0.39, 1.246] : [0.171, 0.363, 1.067];
        rod([s * 0.23, 0.03, 1.18], end, 0.079, cloth, 0.05);
        ball(s * 0.232, 0.045, 1.166, 0.066, 0.084, 0.069, cloth);
        ball(...end, 0.051, 0.085, 0.037, leather);
      } else if (alert) {
        pattern(cloth, [
          [889, 46, 47, -236, 12],
          [897, 48, 49, -236, 12],
          [1014, 59, 61, -234, -34],
          [1129, 67, 65, -232, -102],
          [1178, 63, 57, -231, -122],
          [1202, 57, 54, -231, -105],
        ]);
        ball(-0.236, 0.02, 0.87, 0.042, 0.055, 0.088, leather);
      } else {
        pattern(cloth, [
          [997, 49, 43, s * 64, -179],
          [1001, 52, 49, s * 64, -179],
          [1040, 59, 56, s * 107, -174],
          [1138, 73, 74, s * 212, -139],
          [1187, 68, 65, s * 230, -111],
          [1220, 39, 38, s * 224, -96],
        ]);
        ball(0.028 * s, -0.176 - 0.021 * s, 0.998 + 0.018 * s, 0.075, 0.039, 0.046, leather, [
          0,
          -s * 0.51,
          0,
        ]);
        for (let k = 0; k < 4; k++)
          ball(
            s * (-0.041 + 0.011 * k),
            -0.196 - 0.021 * s,
            0.965 + 0.018 * s - 0.008 * k,
            0.012,
            0.015,
            0.042,
            leather,
            [0.18, 0.8 * s, 0],
          );
      }
    }
  }
  async function bridge() {
    // Tiled spine, full-width foredeck, two sunken galleries.
    for (let j = 0; j < 14; j++)
      for (let i = -6; i < 6; i++) {
        const pit = j < 9 && Math.abs(i + 0.5) > 1 && Math.abs(i + 0.5) < 5;
        box(i + 0.5, j - 5.9, (pit ? -0.95 : 0) - 0.075, 0.996, 0.996, 0.15, floor, 0.004);
      }
    for (const s of sides) {
      for (const x of [1, 5]) {
        box(x * s, -1.9, -0.493, 0.09, 9, 0.94, steel);
        box(x * s, -1.9, 0.005, 0.145, 9, 0.028, edge);
        box(x * s, -1.9, -0.094, 0.115, 9, 0.018, rep ? red : white);
      }
      box(3 * s, 2.6, -0.48, 4, 0.12, 0.95, steel);
      box(3 * s, 2.6, 0.006, 4, 0.14, 0.023, edge);
      for (let j = 0; j < 7; j++) {
        const y = -5.4 + j * 2;
        box(s * 6, y, 1.94, 0.2, 1.99, 4, steel);
        box(s * 5.87, y, 1.92, 0.12, 0.83, 3.81, black);
        for (let k = -2; k <= 2; k++)
          for (let l = 0; l < 7; l++) {
            const z = 0.41 + l * 0.5;
            box(s * 5.794, y + k * 0.15, z, 0.05, 0.115, 0.47, dark);
            box(s * 5.76, y + k * 0.15, z, 0.028, 0.067, 0.381, rep && l === 0 ? red : white);
            for (const d of sides)
              rod(
                [s * 5.774, y + k * 0.15, z + d * 0.183],
                [s * 5.746, y + k * 0.15, z + d * 0.183],
                0.033,
                white,
              );
          }
        for (const d of sides) {
          box(s * 5.81, y + 0.83 * d, 1.94, 0.33, 0.25, 3.88, dark, 0.05);
          box(s * 5.64, y + 0.83 * d, 1.9, 0.035, 0.11, 3.65, steel);
          box(s * 5.26, y + 0.83 * d, 3.46, 1.36, 0.27, 0.3, steel, 0.05, [0, s * -0.74, 0]);
        }
        if (rep) {
          rod([s * 5.58, y, 0.12], [s * 5.58, y, 0.29], 0.119, dark);
          ball(s * 5.58, y, 0.28, 0.096, 0.096, 0.125, red);
          lamp('Beacon', [s * 5.39, y, 0.36], [s * 5, y, 1], 15, 0.4, [1, 0.018, 0.005]);
        }
      }
    }
    box(0, 0.6, 4.11, 12, 14, 0.23, dark);
    for (let j = 0; j < 7; j++) {
      const y = -5.4 + j * 2;
      box(0, y + 0.83, 3.77, 11.7, 0.32, 0.27, steel, 0.05);
      for (const s of sides) {
        for (let k = 0; k < 6; k++)
          rod(
            [s * (1.5 + k * 0.21), y - 1, 3.88],
            [s * (1.5 + k * 0.21), y + 1, 3.88],
            0.083,
            k % 2 ? steel : dark,
          );
        for (const x of [0.58, 4.4]) {
          box(x * s, y, 3.86, 0.49, 1.58, 0.195, black);
          box(x * s, y, 3.744, 0.21, 1.37, 0.04, rep && x > 4 ? red : white);
        }
        for (let k = 0; k < 16; k++) box(0.0, y - 0.71 + k * 0.088, 3.882, 0.52, 0.052, 0.155, steel);
      }
    }
    await flush('Galleries');
    const bottom = [-6, -4.34, -2.13, 1.01, 2.83, 4.57, 6],
      top = [-5.46, -3.55, -2.7, 0.55, 3.34, 4.15, 5.46];
    const Y = (x) => 7.266 - 0.043 * x * x;
    for (let i = 0; i < 7; i++) {
      const x = bottom[i],
        u = top[i],
        y = Y(x),
        v = Y(u) - 0.32;
      for (const [w, d, off, m] of [
        [0.275, 0.39, 0, steel],
        [0.36, 0.2, 0.06, dark],
        [0.132, 0.044, -0.206, dark],
        [0.04, 0.023, -0.23, steel],
      ]) {
        const section = (X, Z, t) =>
          [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([a, b]) => [X + (a * w) / 2, t + (b * d) / 2 + off, Z]);
        g.addLoft(section(x, 0.87, y), section(u, 3.48, v), m);
      }
      for (const d of sides) {
        rod([x + d * 0.124, y - 0.205, 0.924], [u + d * 0.124, v - 0.205, 3.34], 0.012, edge);
        for (let j = 0; j < 9; j++) {
          const f = 0.075 + j * 0.105,
            X = x + (u - x) * f + d * 0.095,
            Y0 = y + (v - y) * f;
          rod([X, Y0 - 0.192, 0.87 + 2.61 * f], [X, Y0 - 0.2, 0.87 + 2.61 * f], 0.021, black, 0.019, 8);
          rod([X, Y0 - 0.2, 0.87 + 2.61 * f], [X, Y0 - 0.208, 0.87 + 2.61 * f], 0.011, edge, 0.011, 6);
        }
      }
      if (i === 6) break;
      const X = bottom[i + 1],
        U = top[i + 1];
      g.addFace(
        [
          [x, y, 0.93],
          [X, Y(X), 0.93],
          [U, Y(U) - 0.32, 3.39],
          [u, v, 3.39],
        ].map((p) => g.addVert(...p)),
        glass,
      );
      for (const brow of [false, true]) {
        const a = brow ? u : x,
          b = brow ? U : X,
          L = hypot(b - a, Y(b) - Y(a));
        place((a + b) / 2, (Y(a) + Y(b)) / 2, 0, atan2(Y(b) - Y(a), b - a), () => {
          if (brow) {
            box(0, -0.27, 3.72, L + 0.32, 1.19, 0.76, steel, 0.1);
            box(0, -0.52, 3.37, L + 0.11, 0.49, 0.17, dark, 0.045);
            box(0, -0.8, 3.51, L, 0.2, 0.06, edge);
            for (let k = 0; k < 21; k++)
              box(((k - 10) * L) / 23, -0.868, 3.633, L / 32, 0.023, 0.126, dark, 0.007);
          } else {
            box(0, 0, 0.388, L + 0.18, 0.68, 0.82, dark, 0.06);
            box(0, -0.15, 0.83, L + 0.14, 0.8, 0.205, steel, 0.035, [0.35, 0, 0]);
            box(0, -0.52, 0.751, L + 0.03, 0.077, 0.085, black);
            box(-0.39, -0.36, 0.35, 0.059, 0.04, 0.326, rep ? red : white, 0.008, [0, 0.22, 0]);
            screen(0, -0.145, 0.971, 0.46, 1.22);
            for (const d of sides) {
              for (let j = 0; j < 3; j++)
                keys(d * 0.51, -0.25 + j * 0.096, 0.898 + j * 0.035, 9, 0.045, 0.35);
              for (let j = 0; j < 7; j++) box(d * 0.45, -0.344, 0.195 + j * 0.055, 0.43, 0.02, 0.026, steel);
            }
          }
        });
      }
    }
    await flush('Six bay pressure screen');
    officer(false);
    const cmd = await flush('Deck commander', root, 2);
    cmd.location = [0, 5.85, 0];
    if (rep) cmd.rotation_euler = [0, 0, 0.21];
    officer(true);
    const tech = await flush('Watch officer', root, 1);
    for (const s of sides)
      for (let j = 0; j < 3; j++) {
        const x = s * [2.19, 3.19, 3.41][j],
          y = [1.212, 0.078, -2.37][j],
          a = -s * [0.32, 1.5, 1.28][j];
        let man = tech;
        if (j || s > 0) {
          man = object('Watch officer', tech.data, root);
          man.modifiers.new('Tailor', 'SUBSURF').render_levels = 1;
        }
        man.location = [x, y, -1.334];
        man.rotation_euler = [-0.037, 0, a];
        place(x, y, -0.95, a, () => {
          rod([0, 0, 0], [0, 0, 0.39], 0.142, steel, 0.07);
          box(0, 0, 0.467, 0.53, 0.52, 0.183, leather, 0.05);
          box(0, -0.174, 0.655, 0.477, 0.13, 0.485, leather, 0.05, [0.14, 0, 0]);
          box(0, -0.24, 0.656, 0.38, 0.05, 0.388, dark, 0.02, [0.14, 0, 0]);
          box(0, 0.88, 0.41, 2.17, 0.58, 0.803, steel, 0.075);
          box(0, 0.668, 0.71, 2.17, 0.64, 0.09, dark, 0.025);
          box(0, 0.94, 0.972, 2.17, 0.33, 0.59, dark, 0.04, [-0.32, 0, 0]);
          for (let i = -11; i <= 11; i++)
            box(i * 0.088, 0.819, 1.273, 0.067, 0.055, 0.014, black, 0.003, [-0.32, 0, 0]);
          for (let i = 0; i < 3; i++)
            rod([0, 0.6 - i * 0.064, 0.755], [0, 0.6 - i * 0.064, 0.793], 0.024, steel, 0.02, 18);
          for (const d of sides) {
            const width = d === 1 ? 0.697 : 0.574;
            screen(0.41 * d, 0.742, 1.012, width, 0.32);
            for (let k = 0; k < 7; k++) {
              const px = 0.41 * d + 0.087 * (k - 3);
              box(px, 0.671, 0.777, 0.075, 0.029, 0.018, black);
              for (let i = 0; i < 5; i++)
                box(px + 0.009 * i - 0.018, 0.669, 0.787, 0.004, 0.009, 0.002, rand() < 0.33 ? edge : steel);
            }
            for (let i = 0; i < 10; i++)
              box(0.91 * d, 0.41 + i * 0.027, 0.762, 0.175, 0.014, 0.014, steel, 0.004);
            for (let i = 0; i < 4; i++)
              rod(
                [d * 0.91, 0.422 + i * 0.064, 0.764],
                [d * 0.91, 0.422 + i * 0.064, 0.802],
                0.023,
                black,
                0.021,
                20,
              );
            for (let k = 0; k < 4; k++) keys(d * 0.46, 0.414 + k * 0.069, 0.76, 14, 0.052);
            for (let k = 0; k < 6; k++) keys(d * 0.91, 0.677 + k * 0.025, 0.83 + k * 0.072, 3, 0.049, 1.25);
            box(0.29 * d, 0, 0.616, 0.077, 0.48, 0.071, dark);
            rod([0.235 * d, 0, 0.39], [0.29 * d, 0, 0.6], 0.023, edge);
          }
        });
        lamp('Pit softbox', [x, y, 2.92], [x, y, 0], 96, 1.6, rep ? [1, 0.44, 0.29] : [0.65, 0.78, 1]);
      }
    await flush('Watch stations');
    for (const s of sides) {
      lamp('Portal', [s * 2.25, 6.59, 2.83], [0, 5.2, 1.1], 255, 2.25, [0.54, 0.76, 1]);
      lamp('Cove', [s * 3.3, 2, 3.5], [0, 4, 0], 165, 3, rep ? [1, 0.18, 0.075] : [0.81, 0.9, 1]);
    }
    lamp('Chart bounce', [-2.35, 3.8, 1.03], [-2.35, 3.8, 2], 22, 0.74, [0.03, 0.54, 1]);
    const table = object('Projector', null, root);
    table.location = [-2.35, 3.8, 0];
    for (const [z, h, r, R, m] of [
      [0, 0.073, 0.56, 0.56, dark],
      [0.073, 0.07, 0.56, 0.393, steel],
      [0.14, 0.55, 0.38, 0.38, dark],
      [0.69, 0.13, 0.4, 0.756, steel],
      [0.82, 0.09, 0.76, 0.76, dark],
      [0.91, 0.11, 0.744, 0.561, steel],
      [1.02, 0.018, 0.562, 0.55, black],
    ])
      rod([0, 0, z], [0, 0, z + h], r, m, R, 64);
    for (let i = 0; i < 20; i++)
      place(0, 0, 0, (i * tau) / 20, () => {
        box(0, -0.38, 0.42, 0.062, 0.03, 0.553, steel);
        box(0, -0.648, 0.978, 0.178, 0.158, 0.018, dark, 0.005, [0.55, 0, 0]);
        if (i % 3 === 0) keys(0, -0.648, 0.997, 5, 0.029, 0.55);
        else
          for (let k = 0; k < 4; k++)
            box(0, -0.685 + k * 0.022, 0.969 + k * 0.014, 0.123, 0.007, 0.006, edge);
      });
    for (const r of [0.245, 0.459, 0.527]) ring(0, 0, 1.043, r, 0.006, cyan);
    await flush('Optical bench', table);
    for (let i = 1; i <= 3; i++)
      g.addCylinder([0, 0, 1.042], [0, 0, 1.63], 0.074 * i, 0.24 * i, 60, mist, false, false);
    for (let i = 1; i <= 5; i++) ring(0, 0, 1.45, 0.152 * i, 0.0017, wire);
    ball(0, 0, 1.66, 0.159, 0.159, 0.159, mist);
    for (let i = -12; i <= 12; i++)
      ring(0, 0, 1.66 + i * 0.012, Math.sqrt(0.159 ** 2 - (i * 0.012) ** 2), 0.0019, wire);
    for (let i = 0; i < 128; i++) {
      const a = rand() * tau,
        r = rand() * 0.48 + 0.11;
      rod(
        [0.16 * r * cos(a), 0.16 * r * sin(a), 1.046],
        [r * cos(a), r * sin(a), 1.28 + rand() * 0.33],
        0.00035,
        faint,
        0.0001,
        4,
      );
    }
    for (const s of sides)
      place(0.366 * s, -0.15, 1.727 + s * 0.094, s * 0.922, () => {
        g.addStarWedge(-0.269, 0.289, 0.182, 0.005, 0, 0, 0, 0, 0.055, 0.002, mist);
        for (let i = -4; i <= 4; i++)
          rod([0.018 * i, -0.25, 0], [0.018 * i, -0.281, 0], 0.006, cyan, 0.008, 10);
        for (let i = 0; i < 52; i++) {
          const y = rand() * 0.374 - 0.213,
            x = (rand() - 0.5) * 0.156 * (0.289 - y);
          box(
            x,
            y,
            0.053 * (0.289 - y),
            0.004 + rand() * 0.016,
            0.019,
            0.005 + rand() * 0.011,
            i % 4 ? faint : wire,
            0.001,
          );
        }
        box(0, -0.152, 0.049, 0.016, 0.021, 0.041, wire);
        box(0, -0.152, 0.071, 0.064, 0.017, 0.012, wire);
        for (const d of sides) ball(d * 0.021, -0.152, 0.081, 0.006, 0.006, 0.006, cyan);
        for (const d of sides) {
          line(
            [
              [0, 0.289, 0],
              [0.091 * d, -0.269, 0],
              [0, -0.269, 0.024 * d],
              [0, 0.289, 0],
            ],
            0.0017,
            wire,
          );
          for (let k = 0; k < 16; k++) {
            const y = -0.259 + 0.033 * k;
            line(
              [
                [0.16 * (0.289 - y) * d, y, 0],
                [0, y, d * 0.043 * (0.289 - y)],
                [-0.16 * (0.289 - y) * d, y, 0],
              ],
              0.00084,
              faint,
            );
          }
        }
      });
    const map = await flush('Holo_Map', table);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + 0.26,
        x = 0.366 + 0.303 * cos(a),
        y = -0.15 + 0.303 * sin(a),
        h = 1.821 + 0.113 * sin(a) + 0.048 * Math.sign(sin(a));
      ball(x, y, h, 0.081, 0.081, 0.081, well);
      ring(x, y, h, 0.081, 0.0015, red);
      line(
        seq(49, (j) => [x + 0.081 * cos((j * tau) / 48), y, h + 0.081 * sin((j * tau) / 48)]),
        0.001,
        red,
      );
    }
    const net = await flush('Holo_Net', map, -1);
    net.hide_render = !rep;
    net.hide_viewport = !rep;
  }
  async function cockpit() {
    // Arced coaming, built up in sectors with independent switch cassettes.
    for (let k = -5; k <= 5; k++) {
      const a = -k * 0.145;
      place(-0.69 * sin(a), 0.69 * cos(a), -0.013 - k * k * 0.0021, a, () => {
        box(0, 0.016, -0.21, 0.109, 0.19, 0.41, dark, 0.016);
        box(0, -0.067, -0.011, 0.11, 0.127, 0.042, leather, 0.016);
        box(0, -0.088, -0.101, 0.098, 0.029, 0.133, steel, 0.007, [-0.21, 0, 0]);
        for (let i = 0; i < 3; i++) {
          const y = -0.113 - i * 0.007,
            z = -0.051 - i * 0.032;
          keys(0, y, z, 4, 0.021, 1.36);
          for (let j = 0; j < 4; j++)
            for (let t = 0; t < 5; t++)
              box(
                (j - 1.5) * 0.021 + (t - 2) * 0.0024,
                y - 0.004,
                z - 0.011,
                0.0014,
                0.001,
                0.001 + rand() * 0.003,
                edge,
                0.0001,
              );
        }
        for (const s of sides)
          rod([0.038 * s, -0.1, -0.16], [0.038 * s, -0.128, -0.16], 0.005, edge, 0.004, 8);
        for (let j = 0; j < 3; j++)
          rod(
            [0, -0.092 - j * 0.008, -0.219],
            [0, -0.099 - j * 0.008, -0.219],
            0.042 - j * 0.005,
            [edge, black, leather][j],
            0.042 - j * 0.005,
            32,
          );
        const theta = k * 1.65;
        for (let i = -9; i <= 9; i++) {
          const a = i * 0.245;
          rod(
            [0.027 * sin(a), -0.122, -0.219 + 0.027 * cos(a)],
            [0.031 * sin(a), -0.122, -0.219 + 0.031 * cos(a)],
            0.00064,
            i === 9 ? red : edge,
          );
        }
        rod([0, -0.126, -0.219], [0.026 * sin(theta), -0.127, -0.219 + 0.026 * cos(theta)], 0.0015, amber);
      });
    }
    for (const s of sides) {
      const A = [s * 0.478, 0.705, -0.056],
        B = [s * 0.274, 0.534, 0.352];
      for (const [offset, w, m] of [
        [0, 0.053, steel],
        [0.025, 0.024, black],
        [-0.019, 0.012, edge],
      ]) {
        const p = [A[0] + s * offset, A[1], A[2]],
          q = [B[0] + s * offset, B[1], B[2]];
        const section = ([x, y, z]) =>
          [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([u, v]) => [x + w * u * 0.5, y + w * v * 0.68, z]);
        g.addLoft(section(p), section(q), m);
      }
      for (let k = 0; k < 14; k++) {
        const t = k / 14,
          x = A[0] * (1 - t) + B[0] * t,
          y = A[1] * (1 - t) + B[1] * t - 0.036,
          z = A[2] * (1 - t) + B[2] * t;
        rod([x, y, z], [x, y - 0.006, z], 0.008, edge, 0.006, 8);
        rod([x, y - 0.006, z], [x, y - 0.007, z], 0.003, black, 0.003, 6);
      }
      rod(B, [s * 0.495, -0.395, 0.413], 0.048, steel, 0.059, 8);
      rod(A, [s * 0.51, -0.395, -0.082], 0.051, dark, 0.055, 8);
      g.addFace(
        [A, B, [s * 0.495, -0.395, 0.413], [s * 0.51, -0.395, -0.082]].map((p) => g.addVert(...p)),
        glass,
      );
      box(s * 0.435, 0.096, -0.218, 0.209, 0.945, 0.238, steel, 0.028);
      for (let k = 0; k < 9; k++) keys(s * 0.431, 0.401 - 0.074 * k, -0.096, 6, 0.029);
      for (let k = 0; k < 8; k++) {
        const x = s * 0.349,
          y = 0.386 - k * 0.055;
        rod([x, y, -0.113], [x, y, -0.076], 0.014, black);
        rod([x, y, -0.076], [x, y + 0.012, -0.046], 0.005, edge);
      }
    }
    box(0, 0.535, 0.367, 0.611, 0.087, 0.061, steel);
    box(0, 0.49, 0.351, 0.553, 0.021, 0.02, black);
    // Collimated range finder with stepped casing, top hood and lens gasket.
    place(0.169, 0.516, 0.055, 0.238, () => {
      box(0, 0.108, -0.035, 0.259, 0.189, 0.242, dark, 0.029);
      box(0, 0.058, 0, 0.237, 0.085, 0.182, steel, 0.015);
      screen(0, 0, 0, 0.169, 0);
      box(0, 0.011, 0.093, 0.26, 0.111, 0.016, black, 0.006);
      for (const s of sides) {
        box(s * 0.121, 0.014, 0.011, 0.014, 0.09, 0.139, dark, 0.005);
        for (let j = 0; j < 5; j++)
          box(0.126 * s, 0.072 + j * 0.017, 0.002, 0.013, 0.009, 0.119, steel, 0.002);
        rod([s * 0.098, 0.014, -0.089], [s * 0.098, -0.017, -0.089], 0.016, steel, 0.015, 20);
      }
      keys(0, 0, -0.089, 8, 0.017, PI / 2);
    });
    rod([0, 0.306, -0.35], [0, 0.323, -0.109], 0.031, dark);
    for (let i = 0; i < 9; i++)
      rod([0, 0.32, -0.206 + i * 0.012], [0, 0.32, -0.199 + i * 0.012], 0.036, leather);
    box(0, 0.319, -0.084, 0.106, 0.073, 0.074, steel, 0.017);
    rod([-0.021, 0.284, -0.081], [-0.021, 0.279, -0.081], 0.016, red);
    keys(0.023, 0.283, -0.079, 2, 0.018, PI / 2);
    rod([-0.331, 0.252, -0.23], [-0.301, 0.38, -0.093], 0.018, edge);
    rod([-0.381, 0.38, -0.093], [-0.223, 0.38, -0.093], 0.024, leather, 0.024, 36);
    for (let j = 0; j < 22; j++)
      rod(
        [-0.372 + j * 0.0066, 0.38, -0.093],
        [-0.369 + j * 0.0066, 0.38, -0.093],
        0.025,
        j % 20 ? dark : edge,
        0.025,
        36,
      );
    rod([-0.223, 0.38, -0.093], [-0.216, 0.38, -0.093], 0.014, red);
    await flush('Range finder and pressure frame');
    // Clipped octagonal sections, dark gaps below the removable top plates.
    const section = (y, k = 1) => {
      const w = (0.453 - 0.095 * y) * k,
        z = -0.034 - y * 0.019 - (1 - k) * 0.45;
      return [
        [-1, -0.071],
        [-0.74, 0],
        [0.74, 0],
        [1, -0.071],
        [1, -0.274],
        [0.66, -0.33],
        [-0.66, -0.33],
        [-1, -0.274],
      ].map(([u, v]) => [u * w, y, z + v]);
    };
    g.addLoft(section(0.67, 0.97), section(3.87, 0.97), dark);
    for (let i = 0; i < 10; i++) {
      const y = 0.68 + i * 0.315;
      g.addLoft(section(y), section(y + 0.309), i === 9 ? steel : hull);
      for (const s of sides) {
        const x = s * (0.453 - 0.095 * (y + 0.154)) * 0.54;
        box(x, y + 0.154, -0.034 - 0.019 * (y + 0.154) + 0.002, 0.049, 0.298, 0.004, paint, 0.001, [
          -0.019,
          0,
          0.051 * s,
        ]);
        for (let k = 0; k < 18; k++) {
          const dy = rand() * 0.284 - 0.142;
          box(
            x + rand() * 0.044 - 0.022 - 0.051 * s * dy,
            y + 0.154 + dy,
            -0.029 - 0.019 * (y + 0.154 + dy),
            0.002 + rand() * 0.008,
            0.004 + rand() * 0.01,
            0.002,
            hull,
            0.0005,
          );
        }
      }
    }
    rod([0, 3.815, -0.21], [0, 4.09135, -0.21], 0.032, edge, 0.006);
    for (const s of sides) {
      const x = s * 3.07;
      lamp('Wing glint', [x - s * 0.52, 3.29, 0.53], [x, 3.63, 0], 35, 0.54, [0.66, 0.8, 1]);
      for (const [y, h, r, R, m] of [
        [1.94, 1.04, 0.098, 0.082, hull],
        [2.91, 0.26, 0.095, 0.086, steel],
        [3.17, 0.601, 0.05, 0.039, edge],
        [3.71, 0.187, 0.077, 0.101, dark],
        [3.82, 0.057, 0.105, 0.105, hull],
      ])
        rod([x, y, 0.004], [x, y + h, 0.004], r, m, R, 24);
      for (let k = 0; k < 12; k++)
        rod(
          [x, 2.966 + 0.018 * k, 0.004],
          [x, 2.974 + 0.018 * k, 0.004],
          0.098,
          k % 3 ? dark : edge,
          0.098,
          24,
        );
      for (const d of sides) box(x + d * 0.096, 3.83, 0.004, 0.018, 0.167, 0.302, steel, 0.007, [0.19, 0, 0]);
    }
    await flush('Forward fairing and long guns');
    lamp('Instrument spill', [-0.2, 0.12, 0.31], [0, 0.583, -0.17], 11, 0.45, [0.47, 0.69, 1]);
    lamp('Canopy bounce', [0.45, 0.318, 0.24], [0, 0.52, 0.014], 4, 0.25, [1, 0.8, 0.65]);
  }
  if (pov) await cockpit();
  else await bridge();
  const views = (
    pov
      ? [
          [[0, 0.04, 0.14], [0, 1, -0.004], 17],
          [[0.084, 0.205, 0.076], [0.159, 0.51, 0.047], 32],
          [[-0.108, 0.092, 0.122], [-0.172, 0.542, -0.149], 27],
          [[0.53, 0.728, 0.39], [0, 2.07, -0.191], 22],
        ]
      : [
          [[0, -4.635, 1.81], [0, 5, 1.21], 24],
          [[1.027, 3.352, 1.31], [0, 5.85, 1.252], 38],
          [[-1.339, 0.495, 0.526], [-2.233, 2.087, 0.07], 32],
          [[-2.186, 1.99, 1.64], [-2.353, 3.84, 1.524], 30],
        ]
  ).map(([location, target, lens]) => ({ location, target, lens, clip_start: 0.01 }));
  const proof = mode === 'proof',
    final = mode === 'final';
  if (final) {
    bpy.ops.file.pack_all();
    const texture = D.images.get(pov ? 'ui_xwing_targeting.png' : 'ui_bridge_console.png');
    if (!texture?.packed_file) throw new Error('Missing packed UI on ' + name);
    if (Array.from(col.objects).filter((o) => !o.parent).length !== 1)
      throw new Error('Unexpected top-level objects in ' + name);
    await ba.session.save({ path: path + '.blend' });
  }
  if (!proof) {
    const rig = setupLookdevWorldAndLights(scene);
    scene.cycles.samples = final ? 64 : 6;
    // A removable horizon and stars give the glazing something to reflect.
    for (let i = 0; i < 1250; i++)
      ball(
        rand() * 76 - 38,
        37,
        rand() * 37 - 15,
        0.009 + rand() * 0.025,
        0.021,
        0.024,
        i % 4 === 0 ? white : edge,
      );
    const blue = finish('Limb', [0.116, 0.26, 0.47], 0, 0.58, 0.64);
    const nt = mats[blue].node_tree,
      tex = nt.nodes.new('ShaderNodeTexImage');
    tex.image = D.images.load(V2_ASSETS + '/../textures/orinda_clouds_4k.jpg');
    const uv = nt.nodes.new('ShaderNodeMapping');
    uv.inputs.get('Scale').default_value = [0.012, 0.012, 0.012];
    nt.links.new(nt.nodes.new('ShaderNodeTexCoord').outputs.get('Object'), uv.inputs.get('Vector'));
    nt.links.new(uv.outputs[0], tex.inputs[0]);
    nt.links.new(tex.outputs[0], nt.nodes.get('Principled BSDF').inputs.get('Base Color'));
    g.addEllipsoid(19, 76, -65, 70, 57, 70, 144, 112, blue);
    await g.upload('Horizon', mats, rig, { smooth: true });
  }
  const w = final ? 960 : 480;
  const sheet = await ba.render.contact_sheet({
    path: path + (final ? '_lookdev' : '_' + mode) + '.png',
    views,
    tile_width: w,
    tile_height: (w * 9) / 16,
    cols: 2,
    gutter: 0,
    label_position: 'none',
    preset: proof ? 'workbench' : 'scene',
    device: proof ? 'AUTO' : 'GPU',
  });
  return [name, sheet.path, sheet.width, sheet.height, sheet.warnings];
}
const result = [];
for (const id of params.asset ? [params.asset] : ['reaper', 'lusankya', 'cockpit'])
  result.push(await build(id));
return result;
