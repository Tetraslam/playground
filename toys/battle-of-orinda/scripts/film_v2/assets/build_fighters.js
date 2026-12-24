// From scripts/film_v2: ba --session astra_fighters script assets/build_fighters.js --module_paths "$PWD" --params '{"ship":"tie"}'
// Repeat with ship=xwing. Dimensions below are thousandths of one scene unit.
import bpy from "bpy";
import { Vector } from "mathutils";
import { CADMeshBuilder, makeRng } from "../cad_lib.js";
import { createMaterialsV2 } from "../materials_v2.js";
import { setupLookdevWorldAndLights, V2_ASSETS } from "../lookdev_rig.js";
await ba.session.reset({});
const tie = params.ship === "tie",
  slug = tie ? "asset_tie_interceptor" : "asset_xwing";
const name = tie ? "Hero_TIEInterceptor" : "Hero_XWing",
  col = D.collections.new(name);
C.scene.collection.children.link(col);
const root = D.objects.new(name + "_Root", null);
col.objects.link(root);
const M = createMaterialsV2(),
  rng = makeRng(181);
// Feather longitudinally as well as across each plume, in hinge coordinates.
if (!tie) {
  const nt = M.engineXWingHalo.node_tree;
  const em = Array.from(nt.nodes).find((n) => n.type === "EMISSION");
  const strength = em.inputs.get("Strength"),
    link = Array.from(nt.links).find((l) => l.to_node.name === em.name);
  const input = link.from_socket;
  const axis = nt.nodes.new("ShaderNodeSeparateXYZ"),
    fade = nt.nodes.new("ShaderNodeMapRange"),
    mul = nt.nodes.new("ShaderNodeMath");
  nt.links.new(nt.nodes.new("ShaderNodeTexCoord").outputs.get("Object"), axis.inputs[0]);
  nt.links.new(axis.outputs.get("Y"), fade.inputs[0]);
  fade.inputs[1].default_value = -1.3;
  fade.inputs[2].default_value = -1.18;
  fade.inputs[4].default_value = 0.024;
  mul.operation = "MULTIPLY";
  nt.links.new(input, mul.inputs[0]);
  nt.links.new(fade.outputs[0], mul.inputs[1]);
  nt.links.new(mul.outputs[0], strength);
}
function paint(name, rgb, metal = 0.4, rough = 0.36) {
  const mat = D.materials.new(name);
  mat.use_nodes = true;
  const b = mat.node_tree.nodes.get("Principled BSDF").inputs;
  b.get("Base Color").default_value = [...rgb, 1];
  b.get("Metallic").default_value = metal;
  b.get("Roughness").default_value = rough;
  return mat;
}
// Scale paint breakup to a fighter, including bare alloy flecks at the high end.
function wear(mat, base, scale) {
  const t = mat.node_tree,
    n = (k) => t.nodes.new("ShaderNode" + k),
    noise = n("TexNoise"),
    r = n("ValToRGB"),
    b = t.nodes.get("Principled BSDF");
  noise.inputs.get("Scale").default_value = scale;
  noise.inputs.get("Detail").default_value = 7;
  t.links.new(n("TexCoord").outputs.get("Object"), noise.inputs.get("Vector"));
  t.links.new(noise.outputs.get("Fac"), r.inputs.get("Fac"));
  const e = r.color_ramp.elements;
  e[0].position = 0.27;
  e[0].color = [...base.map((x) => x * 0.54), 1];
  e[1].position = 0.59;
  e[1].color = [...base, 1];
  e.new(0.7).color = [...base, 1];
  e.new(0.715).color = [0.57, 0.55, 0.48, 1];
  t.links.new(r.outputs.get("Color"), b.inputs.get("Base Color"));
  const bump = n("Bump");
  bump.inputs.get("Distance").default_value = 0.00032;
  bump.inputs.get("Strength").default_value = 0.25;
  t.links.new(noise.outputs.get("Fac"), bump.inputs.get("Height"));
  t.links.new(bump.outputs.get("Normal"), b.inputs.get("Normal"));
}
const mats = [],
  slot = (m) => mats.push(m) - 1;
const fin = slot(paint("Graphite fin", [0.065, 0.085, 0.125], 0.55, 0.24));
const white = slot(paint("Chalk lacquer", [0.8, 0.77, 0.7], 0.17, 0.5)),
  red = slot(tie ? M.bloodstripe181 : M.republicRed),
  frame = slot(M.tieFrame),
  solar = slot(M.tieSolar),
  dark = slot(paint("Phosphate", [0.035, 0.043, 0.052])),
  black = slot(paint("Carbon", [0.006, 0.009, 0.013], 0.15, 0.49)),
  metal = slot(M.heatMetal),
  silver = slot(paint("Turned alloy", [0.44, 0.43, 0.4], 0.72)),
  chrome = slot(M.chromeTrim),
  glass = slot(M.canopyGlass),
  glow = slot(tie ? M.engineCyan : M.engineXWing),
  halo = slot(M.engineXWingHalo),
  blue = slot(M.r2Blue),
  orange = slot(M.pilotOrange),
  amber = slot(paint("Amber visor", [0.32, 0.087, 0.009], 0.68, 0.12)),
  tan = slot(paint("Primer", [0.51, 0.34, 0.14])),
  light = slot(M.hangarGlow),
  ice = slot(M.gravCollar),
  grey = slot(paint("Replacement panel", [0.42, 0.41, 0.37]));
wear(mats[white], [0.84, 0.8, 0.72], 83);
wear(mats[red], tie ? [0.39, 0.024, 0.021] : [0.64, 0.022, 0.014], 108);
wear(mats[frame], [0.33, 0.39, 0.47], 101);
wear(mats[orange], [0.87, 0.15, 0.014], 170);
M.chromeTrim.node_tree.nodes.get("Principled BSDF").inputs.get("Roughness").default_value = 0.28;
const { sin, cos, PI } = Math,
  sides = [-1, 1],
  seq = (n) => Array.from({ length: n }, (_, i) => i),
  mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
let g = new CADMeshBuilder(0.001);
const box = (m, p, d, r = null) => g.addBevelBox(...p, ...d, 1.5, m, r),
  rod = (m, a, b, r, s = r, n = 16) => g.addCylinder(a, b, r, s, n, m),
  shaft = (m, x, z, y, Y, r, s = r, n = 48) => rod(m, [x, y, z], [x, Y, z], r, s, n),
  ball = (m, p, d, n = 32) => g.addEllipsoid(...p, ...d, n, n / 2, m),
  face = (m, p) =>
    g.addFace(
      p.map((q) => g.addVert(...q)),
      m,
    ),
  loop = (p, fn) => p.forEach((a, i) => fn(a, p[(i + 1) % p.length], i)),
  ring = (x, y, z, r, n = 64, offset = 0) =>
    seq(n).map((i) => {
      const a = offset + (2 * PI * i) / n;
      return [x + r * cos(a), y, z + r * sin(a)];
    }),
  lathe = (m, x, z, profile, n = 64, off = 0) =>
    g.addRingLoft(
      profile.map(([y, r]) => ring(x, y, z, r, n, off)),
      m,
      false,
      false,
    ),
  rim = (m, x, z, y, r, w, d, n = 64, off = 0) =>
    lathe(
      m,
      x,
      z,
      [
        [y + d / 2, r],
        [y - d / 2, r],
        [y - d / 2, r - w],
        [y + d / 2, r - w],
        [y + d / 2, r],
      ],
      n,
      off,
    );
let ymin = Infinity,
  ymax = -Infinity;
async function finish(label, smooth = false, pivot = null, angle = 0) {
  for (let i = 0; i < g.verts.length; i++) {
    if (i % 3 === 1) {
      ymin = Math.min(ymin, g.verts[i]);
      ymax = Math.max(ymax, g.verts[i]);
    }
    g.verts[i] *= 0.001;
  }
  const used = [...new Set(g.matIndices)];
  g.matIndices = g.matIndices.map((i) => used.indexOf(i));
  const ob = await g.upload(
    label,
    used.map((i) => mats[i]),
    col,
    { smooth },
  );
  ob.parent = root;
  if (pivot) {
    ob.location = pivot;
    ob.rotation_mode = "XYZ";
    ob.rotation_euler = [0, angle, 0];
  }
  g = new CADMeshBuilder(0.001);
  return ob;
}
// Curved, separated armor gores. Latitude measured from equator.
function patch(m, p, r, a, b, lo, hi, n = 12, k = 6) {
  const rows = seq(k + 1).map((j) =>
    seq(n + 1).map((i) => {
      const u = a + ((b - a) * i) / n,
        v = lo + ((hi - lo) * j) / k;
      return g.addVert(p[0] + r * cos(u) * cos(v), p[1] + r * sin(u) * cos(v), p[2] + r * sin(v));
    }),
  );
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n; i++) g.addFace([rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]], m);
}
async function interceptor() {
  ball(dark, [0, 0, 0], [340, 340, 340], 128);
  const lat = [-1.56, -1.04, -0.7, -0.31, 0.31, 0.7, 1.04, 1.56];
  for (let j = 0; j < lat.length - 1; j++)
    for (const i of seq(20)) {
      const a = ((i + (j % 2) * 0.5) * PI) / 10;
      patch(frame, [0, 0, 0], 343, a + 0.004, a + PI / 10 - 0.004, lat[j] + 0.004, lat[j + 1] - 0.004, 10, 14);
    }
  await finish("Pressurized pod", true);
  // Standoff glazing with a shallow polygonal crown.
  const oct = (y, r) => ring(0, y, 0, r, 8, PI / 8);
  shaft(black, 0, 0, 210, 346, 254, 214, 64);
  lathe(
    frame,
    0,
    0,
    [
      [350, 225],
      [329, 248],
      [240, 261],
      [221, 255],
    ],
    96,
  );
  rim(metal, 0, 0, 349, 229, 32, 5, 96);
  for (const i of seq(32)) {
    const a = (i * PI) / 16;
    shaft(dark, 242 * cos(a), 242 * sin(a), 320, 336, 4);
    shaft(silver, 242 * cos(a), 242 * sin(a), 334, 337, 2);
  }
  for (const [y, r, w, d, m] of [
    [295, 258, 8, 10, metal],
    [318, 251, 5, 6, silver],
    [348, 229, 13, 10, dark],
    [355, 234, 17, 11, frame],
    [388, 97, 12, 12, frame],
    [390, 84, 4, 9, metal],
  ])
    rim(m, 0, 0, y, r, w, d, 8, PI / 8);
  g.addLoft(oct(386, 92), oct(352, 224), glass, true, false);
  loop(oct(355, 224), (p, q, i) => {
    const end = oct(389, 91)[i];
    rod(frame, p, end, 11, 6, 8);
    rod(silver, p, [p[0], 363, p[2]], 5);
    rod(
      dark,
      mix(p, q, 0.5),
      mix(p, q, 0.5).map((v, j) => v + (j === 1 ? 7 : 0)),
      4,
    );
  });
  for (const [z, r, m] of [
    [308, 167, dark],
    [320, 159, frame],
    [331, 143, metal],
    [343, 130, frame],
    [349, 95, dark],
    [354, 86, frame],
  ])
    rod(m, [0, 0, z - 14], [0, 0, z], r, r - 2, 64);
  for (const i of seq(12)) {
    const a = (i * PI) / 6;
    box(metal, [110 * cos(a), 110 * sin(a), 344], [21, 19, 5], [0, 0, a]);
    rod(silver, [76 * cos(a), 76 * sin(a), 350], [76 * cos(a), 76 * sin(a), 357], 4);
  }
  shaft(metal, 0, 0, -365, -230, 183, 253, 64);
  rim(frame, 0, 0, -353, 202, 19, 32, 12);
  for (let j = -6; j <= 6; j++) box(dark, [0, -368, 22 * j], [2 * Math.sqrt(175 ** 2 - (22 * j) ** 2), 9, 14]);
  for (const s of sides) {
    const x = s * 121;
    shaft(metal, x, -229, 173, 302, 49, 33);
    shaft(frame, x, -229, 295, 323, 39, 32);
    shaft(black, x, -229, 322, 349, 26);
    shaft(red, x, -229, 347, 353, 17);
    rim(silver, x, -229, 347, 28, 4, 9);
    shaft(frame, x, 0, -390, -334, 59, 76);
    rim(metal, x, 0, -395, 51, 12, 26);
    shaft(glow, x, 0, -399, -392, 34);
    for (const [a, b, r, R, m] of [
      [254, 350, 198, 177, metal],
      [318, 448, 184, 124, frame],
      [416, 740, 112, 112, dark],
      [691, 830, 118, 168, frame],
      [815, 878, 179, 179, metal],
      [855, 895, 154, 138, frame],
      [895, 909, 110, 110, dark],
      [909, 920, 95, 82, frame],
      [920, 926, 51, 51, metal],
    ])
      rod(m, [s * a, 0, 0], [s * b, 0, 0], r, R, 32);
    for (const i of seq(12)) {
      const a = (i * PI) / 6;
      box(frame, [s * 571, 108 * cos(a), 108 * sin(a)], [294, 21, 27], [a, 0, 0]);
      box(frame, [s * 898, 129 * cos(a), 129 * sin(a)], [22, 62, 19], [a, 0, 0]);
    }
    for (const a of [360, 431, 470, 658, 714, 778])
      rod(
        metal,
        [s * a, 0, 0],
        [s * (a + 11), 0, 0],
        a < 400 || a > 760 ? 166 : 128,
        a < 400 || a > 760 ? 166 : 128,
        32,
      );
    box(frame, [s * 850, -327, 0], [42, 944, 206]);
    box(dark, [s * 875, -471, 0], [12, 579, 145]);
    for (const i of seq(23)) box(metal, [s * 883, -742 + i * 24, 0], [10, 12, 127]);
    for (const v of sides) {
      box(frame, [s * 562, 0, v * 125], [410, 113, 23]);
      box(metal, [s * 574, 0, v * 138], [169, 68, 7]);
      for (const j of seq(9)) box(dark, [s * (503 + 18 * j), 0, v * 143], [9, 60, 6]);
      for (const q of sides) {
        rod(metal, [s * 312, q * 119, v * 115], [s * 475, q * 97, v * 73], 14, 8);
        rod(silver, [s * 470, q * 97, v * 73], [s * 709, q * 97, v * 73], 6);
      }
      dagger(s, v);
    }
  }
  await finish("Sienar frame and collectors");
}
function dagger(s, v) {
  box(metal, [s * 712.8, -1090, v * 375], [31, 20, 50]);
  const P = (y, h, d = 0) => [s * (850 - 0.49 * h + d), y, v * (95 + h)];
  const back = (h) => (h < 280 ? -797 - (h * 284) / 280 : -1081 + ((h - 280) * 423) / 350);
  const fore = (h) => 132 + (752 * h) / 630;
  const nodes = [
    [back(0), 0],
    [132, 0],
    [884, 630],
    [-658, 630],
    [-1081, 280],
  ].map(([y, h]) => P(y, h));
  const offset = (d) => nodes.map(([x, y, z]) => [x + s * d, y, z]);
  g.addLoft(offset(-10), offset(10), solar);
  loop(nodes, (a, b) => {
    rod(frame, a, b, 25, 25, 8);
    rod(metal, [a[0] + s * 21, a[1], a[2]], [b[0] + s * 21, b[1], b[2]], 5);
  });
  for (const q of sides) {
    for (let h = 9; h < 630; h += 7) rod(fin, P(back(h), h, q * 10), P(fore(h), h, q * 10), 2.35, 2.35, 5);
    for (const [y, h] of [
      [-1081, 280],
      [-658, 630],
      [884, 630],
      [-233, 630],
      [fore(315), 315],
    ]) {
      const start = P(-45, 0, q * 12),
        end = P(y, h, q * 12);
      rod(metal, start, end, 26, 12, 8);
      rod(frame, P(-45, 0, q * 29), P(y, h, q * 19), 19, 9, 6);
      for (const [t, w] of [
        [0.15, 30],
        [0.47, 16],
        [0.94, 18],
      ]) {
        const a = mix(start, end, t),
          b = mix(start, end, t + 0.043);
        rod(frame, a, b, w, w - 3, 8);
        const p = mix(a, b, 0.5);
        rod(dark, p, [p[0] + s * q * (w + 3), p[1], p[2]], 4);
      }
    }
    for (const h of [406, 485]) {
      for (let j = h; j < h + 53; j += 7) {
        const k = j + 6.3;
        face(red, [P(back(j), j, q * 13), P(fore(j), j, q * 13), P(fore(k), k, q * 14), P(back(k), k, q * 14)]);
      }
    }
    for (const h of [160, 315, 580]) rod(metal, P(back(h), h, q * 11), P(fore(h), h, q * 11), 4);
  }
  const [x, , z] = P(0, 630);
  shaft(metal, x, z, 678, 942, 34, 31);
  shaft(frame, x, z, 807, 926, 42, 38);
  shaft(dark, x, z, 930, 1098, 22, 15);
  for (const y of [944, 958, 972, 1049, 1062, 1089]) shaft(silver, x, z, y - 5, y + 5, 23);
  rim(metal, x, z, 1095, 19, 6, 10);
  shaft(black, x, z, 1097, 1099, 12);
}
if (tie) await interceptor();
else await xwing();
if (ymax - ymin !== (tie ? 2200 : 2600)) throw Error(`Y bounds ${ymin} ${ymax}`);
C.view_layer.update();
bpy.ops.file.pack_all();
const base = V2_ASSETS + "/" + slug;
const view = (location, target = [0, 0, 0], lens = 48) => ({ location, target, lens });
const views = tie
  ? [
      view([2.62, 6.1, 1.48]),
      view([0.61, 2.18, 0.44], [0.08, 0.21, 0.03], 53),
      view([5.26, 0.2, 0.24]),
      view([2.06, -5.5, 1.62]),
    ]
  : [
      view([3.12, 4.8, 1.8], [0, -0.14, 0]),
      view([1.02, 0.32, 0.75], [0.05, -0.34, 0.19], 54),
      view([4.5, 0.1, 0.3]),
      view([1.42, -4.51, 1.19], [0, -0.72, 0], 43),
    ];
views.forEach((v, i) => (v.label = ["Hero 3/4", "Macro Close-Up", "Side Profile", "Aft Detail"][i]));
if (!params.preview) await ba.session.save({ path: base + ".blend" });
const rig = setupLookdevWorldAndLights(C.scene);
C.scene.cycles.samples = 64;
// Broad hangar reflections, outside the saved asset.
for (const [y, e] of [
  [3, 53],
  [-3, 51],
]) {
  const d = D.lights.new("Bounce card", "AREA");
  d.shape = "RECTANGLE";
  d.size = 3;
  d.size_y = 1.3;
  d.energy = e;
  d.color = [0.69, 0.81, 1];
  const o = D.objects.new("Bounce card", d);
  rig.objects.link(o);
  o.location = [-0.5, y, 1.4];
  o.rotation_euler = Vector([0.5, -y, -1.4]).to_track_quat("-Z", "Y").to_euler();
}
if (tie)
  D.objects.get("Lookdev_Key_Sun").rotation_euler = Vector([-0.38, -0.8, -0.65])
    .to_track_quat("-Z", "Y")
    .to_euler();
if (tie) {
  const d = D.lights.new("Collector glint", "AREA");
  d.size = 2.3;
  d.energy = 86;
  d.color = [0.56, 0.69, 1];
  const o = D.objects.new("Collector glint", d);
  rig.objects.link(o);
  o.location = [3, -1, -1.9];
  o.rotation_euler = Vector([-3, 1, 1.9]).to_track_quat("-Z", "Y").to_euler();
}
D.objects.get("Lookdev_Planet_Bounce").data.energy = tie ? 2.4 : 0.87;
const preview = params.preview;
const sheet = await ba.render.contact_sheet({
  path: base + (preview ? "_check" : "_lookdev") + ".png",
  views,
  cols: 2,
  tile_width: preview ? 480 : 957,
  tile_height: preview ? 270 : 482,
  preset: preview ? "workbench" : "scene",
  device: preview ? "AUTO" : "GPU",
});
return { ymin, ymax, width: sheet.width, height: sheet.height, device: sheet.device, warnings: sheet.warnings };

async function xwing() {
  const section = ([y, w, h, b]) =>
    [
      [0.64 * w, h],
      [w, h * 0.47],
      [w, -b * 0.56],
      [0.69 * w, -b],
      [-0.69 * w, -b],
      [-w, -b * 0.56],
      [-w, h * 0.47],
      [-0.64 * w, h],
    ].map(([x, z]) => [x, y, z]);
  const stations = [
    [-970, 214, 172, 158],
    [-825, 231, 178, 161],
    [-441, 213, 170, 150],
    [-427, 205, 108, 146],
    [-240, 185, 108, 139],
    [86, 143, 108, 116],
    [212, 128, 101, 111],
    [383, 115, 93, 98],
    [544, 104, 86, 91],
    [735, 93, 79, 85],
    [896, 84, 71, 78],
    [1030, 77, 67, 75],
    [1112, 73, 65, 71],
  ];
  g.addRingLoft(stations.map(section), dark);
  for (let j = 1; j < stations.length; j++) {
    const a = stations[j - 1],
      b = stations[j];
    const skin = (t, d) => section(mix(a, b, t).map((q, i) => (i ? q + d : q)));
    const A = skin(0.008, 2),
      B = skin(0.992, 2);
    g.addLoft(A, B, white, false, false);
    for (const i of seq(8)) {
      const strip = (m, u, v, l, r, d) => {
        const point = (t, f) => {
          const p = skin(t, d);
          return mix(p[i], p[(i + 1) % 8], f);
        };
        face(m, [point(l, u), point(l, v), point(r, v), point(r, u)]);
      };
      if (i === 1 || i === 5) {
        const stripe = (m, u, v, l, r) => strip(m, i === 1 ? u : 1 - v, i === 1 ? v : 1 - u, l, r, 4);
        stripe(red, 0.1, j > 9 ? 0.33 : 0.49, 0.016, 0.984);
        if (j === 9 || j === 5) stripe(white, 0.1, 0.49, 0.65, 0.72);
        if (j === 6 || j === 10) stripe(tan, 0.63, 0.9, 0.26, 0.69);
      } else if (j > 4 || j < 3) {
        strip(rng() < 0.25 ? grey : white, 0.06, 0.93, 0.04, 0.96, 3.5);
        if (j % 3 === 0) strip(dark, 0.12, 0.16, 0.15, 0.6, 4.5);
      }
    }
  }
  lathe(metal, 0, 0, [
    [1249, 16],
    [1244, 29],
    [1238, 37],
    [1228, 47],
    [1214, 55],
    [1200, 61],
    [1160, 69],
    [1110, 73],
  ]);
  shaft(dark, 0, 0, 1247, 1249, 17);
  rim(grey, 0, 0, 1132, 73, 5, 7);
  shaft(silver, 0, 0, 1246, 1300, 7, 2);
  shaft(chrome, 0, 0, 1248, 1261, 11);
  for (const s of sides) {
    const x = s * 142;
    shaft(metal, x, -54, 18, 211, 32, 24);
    shaft(black, x, -54, 210, 214, 20);
    rim(silver, x, -54, 215, 24, 4, 11);
    rim(metal, x, -54, 217, 15, 4, 9);
    box(metal, [s * 116, -704, 181], [47, 297, 11]);
    for (const j of seq(23)) box(grey, [s * 116, -843 + 12 * j, 187], [42, 5, 7], [0.33, 0, 0]);
    for (const j of seq(8)) {
      const x = s * (82 + j * 13);
      box(black, [x, -976, 0], [11, 20, 172]);
      for (let z = -70; z < 80; z += 15) box(metal, [x, -991, z], [12, 16, 8], [0.35, 0, 0]);
    }
    for (const v of sides) {
      box(grey, [s * 106, -980, v * 118], [102, 23, 46]);
      rod(metal, [s * 45, -1001, v * 49], [s * 156, -1001, v * 116], 10);
      rod(chrome, [s * 148, -1001, v * 111], [s * 202, -997, v * 46], 6);
      shaft(metal, s * 216, v * 55, -974, -380, 36);
      shaft(silver, s * 216, v * 55, -984, -952, 27);
      for (const i of seq(4)) shaft(i % 2 ? dark : tan, s * (54 + i * 14), v * 143, -994, -942, 6);
    }
  }
  shaft(dark, 0, 0, -1005, -968, 94, 102, 12);
  rim(grey, 0, 0, -1006, 89, 9, 21, 12);
  rim(metal, 0, 0, -1019, 67, 15, 28);
  shaft(black, 0, 0, -1025, -994, 52);
  for (const i of seq(16)) {
    const a = (i * PI) / 8;
    shaft(silver, 76 * cos(a), 76 * sin(a), -1020, -1001, 4);
    box(metal, [38 * cos(a), -1028, 38 * sin(a)], [29, 10, 6], [0, -a, 0]);
  }
  for (const y of [176, 292, 486, 825]) {
    const z = 114 - y * 0.045;
    rod(dark, [0, y, z - 6], [0, y, z + 1], 32, 32, 12);
    rod(grey, [0, y, z], [0, y, z + 3], 28, 28, 12);
    box(metal, [0, y, z + 4], [18, 4, 2]);
  }
  box(black, [0, -758, 185], [149, 244, 12]);
  for (let i = 0; i < 6; i++)
    for (const s of sides) {
      const y = -854 + i * 37;
      box(i % 2 ? grey : metal, [s * 35, y, 197], [61, 32, 13]);
      for (let k = -2; k <= 2; k++) box(dark, [s * 35 + k * 9, y, 205], [4, 24, 4]);
    }
  await finish("Incom keel and reactor");
  await cockpit();
  for (const s of sides) for (const v of sides) await foil(s, v);
}
async function cockpit() {
  const hoops = [
    [-437, 143, 85, 227],
    [-361, 145, 93, 291],
    [-127, 127, 76, 277],
    [86, 95, 75, 121],
  ].map(([y, x, r, h]) => [
    [-x, y, 109],
    [x, y, 109],
    [r, y, h],
    [-r, y, h],
  ]);
  for (let i = 0; i < 4; i++) {
    const p = hoops[i];
    loop(p, (a, b) => {
      rod(metal, a, b, 10, 10, 8);
      rod(white, [a[0], a[1] + 3, a[2] + 4], [b[0], b[1] + 3, b[2] + 4], 7, 7, 8);
    });
    if (!i) continue;
    const q = hoops[i - 1];
    g.addLoft(q, p, i === 1 ? white : glass, false, false);
    for (let k = 0; k < 4; k++) {
      const a = q[k],
        b = p[k];
      rod(dark, a, b, 10, 10, 8);
      rod(white, [a[0] * 1.035, a[1], a[2] + 3], [b[0] * 1.035, b[1], b[2] + 3], 7, 7, 8);
      for (let j = 1; j < 8; j++) {
        const [x, y, z] = mix(a, b, j / 8);
        ball(metal, [x * 1.04, y, z + 10], [1.9, 1.9, 1.6], 8);
      }
    }
  }
  box(dark, [0, -204, 113], [240, 411, 11]);
  box(metal, [0, -334, 163], [153, 42, 107]);
  box(black, [0, -321, 223], [101, 34, 65]);
  box(black, [0, -63, 146], [170, 79, 55], [-0.26, 0, 0]);
  for (const s of sides) {
    box(metal, [s * 96, -217, 128], [29, 224, 27]);
    for (let i = 0; i < 12; i++)
      box(i % 4 ? dark : i % 8 ? ice : light, [s * 96, -310 + i * 17, 144], [12, 8, 5]);
  }
  for (let i = -4; i <= 4; i++) box(i % 2 ? ice : light, [i * 13, -110, 154], [8, 5, 6]);
  await finish("Gasketed canopy and flight deck");
  // Padded sleeve sections bunch at the inside of the elbow. Rotate the
  // section normal from downward at the shoulder to forward at the cuff.
  const sleeve = [
    [41, -256, 187, 7, 0],
    [49, -256, 184, 16, 0.08],
    [52, -255, 180, 21, 0.12],
    [53, -253, 176, 23, 0.2],
    [54, -252, 173, 21, 0.22],
    [56, -251, 170, 24, 0.27],
    [57, -250, 164, 22, 0.31],
    [59, -248, 159, 21, 0.34],
    [60, -246, 155, 23, 0.42],
    [61, -243, 151, 20, 0.5],
    [62, -241, 148, 22, 0.6],
    [63, -237, 144, 19, 0.66],
    [64, -235, 141, 21, 0.78],
    [65, -230, 137, 19, 1.02],
    [65, -225, 135, 20, 1.3],
    [64, -220, 134, 18, 1.53],
    [63, -215, 135, 20, 1.65],
    [61, -211, 136, 17, 1.78],
    [60, -207, 137, 19, 1.84],
    [57, -202, 139, 17, 1.9],
    [55, -198, 141, 18, 1.92],
    [51, -185, 145, 14, 1.95],
  ];
  for (const s of sides) {
    const rows = sleeve.map(([x, y, z, r, t], j) =>
      seq(32).map((i) => {
        const a = (i * PI) / 16;
        const radius = r + 1.4 * sin(5 * a + j * 0.42) + 0.75 * cos(7 * a - j * 0.43);
        const fold = 2.2 * sin(a * 2 + j * 0.36);
        return [
          s * x + radius * cos(a),
          y - radius * sin(a) * cos(t) + fold * sin(t),
          z - radius * sin(a) * sin(t) - fold * cos(t),
        ];
      }),
    );
    g.addRingLoft(rows, orange);
  }
  await finish("Flight suit sleeves", true);
  ball(orange, [0, -258, 146], [60, 41, 53]);
  ball(white, [0, -253, 181], [57, 43, 14]);
  for (const s of sides) {
    ball(dark, [s * 41, -166, 150], [15, 17, 15]);
    box(white, [s * 31, -219, 156], [13, 12, 51], [0.23, 0, 0]);
  }
  const head = [0, -252, 219];
  ball(white, head, [45, 45, 45], 48);
  for (const s of sides) {
    patch(red, head, 45.6, PI / 2 + s * 0.08, PI / 2 + s * 0.27, 0.31, 1.55);
    patch(red, head, 45.6, -PI / 2 + s * 0.08, -PI / 2 + s * 0.27, -0.33, 1.55);
    rod(white, [s * 35, -252, 214], [s * 47, -252, 214], 24, 21, 32);
    rod(red, [s * 46, -252, 214], [s * 49, -252, 214], 14, 14, 32);
    rod(white, [s * 48, -252, 214], [s * 50, -252, 214], 8, 8, 24);
  }
  ball(black, [0, -230, 218], [44, 33, 24]);
  ball(amber, [0, -227, 220], [43, 34, 19]);
  ball(dark, [0, -215, 197], [19, 16, 15]);
  for (const s of sides) {
    patch(red, head, 46.3, s > 0 ? -0.46 : PI - 0.46, s > 0 ? 0.82 : PI + 0.82, 0.39, 0.49);
    patch(red, head, 46.3, s > 0 ? -0.46 : PI - 0.46, s > 0 ? 0.82 : PI + 0.82, 0.57, 0.61);
    rod(metal, [s * 50, -252, 214], [s * 51, -252, 214], 5, 5, 24);
    for (let i = -2; i <= 2; i++) box(metal, [s * 46, -262 + i * 4, 203], [4, 2, 6]);
  }
  await finish("Red flight");
  // Survival harness, pressure cuffs and ribbed oxygen line.
  box(dark, [0, -206, 155], [46, 16, 38]);
  for (let i = -1; i < 2; i++) box(i ? grey : light, [i * 12, -197, 160], [8, 4, 7]);
  for (const s of sides) {
    rod(grey, [s * 37, -262, 182], [s * 28, -211, 144], 7, 6);
    box(metal, [s * 31, -211, 162], [14, 5, 11]);
    box(silver, [s * 31, -207, 162], [10, 3, 5]);
    rod(black, [s * 50, -184, 144], [s * 44, -169, 149], 16, 14);
    rod(white, [s * 52, -188, 142], [s * 50, -184, 144], 16, 16);
    box(orange, [s * 79, -248, 158], [6, 23, 21], [0.34, -s * 0.23, 0]);
    box(dark, [s * 82, -248, 159], [2, 17, 12], [0.34, -s * 0.23, 0]);
    for (let i = -1; i <= 1; i++)
      box(i === 0 ? tan : grey, [s * 83, -248 + i * 5, 160 + i * 1.6], [2, 3, 8], [0.34, -s * 0.23, 0]);
  }
  const hose = (t) => [36 * sin(t * PI), -202 + 18 * sin(t * PI), 196 - 48 * t];
  for (const i of seq(32)) rod(i % 2 ? metal : black, hose(i / 32), hose((i + 1) / 32), i % 2 ? 6 : 5);
  await finish("Life support");
  const p = [0, -535, 220];
  for (const [z, r, m] of [
    [181, 91, metal],
    [189, 81, black],
    [200, 74, white],
    [209, 71, blue],
    [218, 70, white],
    [222, 71, metal],
  ])
    rod(m, [0, -535, z - 11], [0, -535, z], r, r, 64);
  ball(chrome, p, [68, 68, 68], 64);
  for (const i of seq(12)) {
    const a = (i * PI) / 6;
    patch(blue, p, 69, a + 0.025, a + 0.48, 0.07, 0.3);
    if (i % 2 === 0) patch(blue, p, 69, a + 0.01, a + 0.49, 0.7, 1.35);
  }
  patch(blue, p, 69.2, 0.13, 0.82, 0.33, 0.918);
  patch(blue, p, 69, 0, 2 * PI, 1.39, 1.57, 64);
  const eye = (a, h, r, m) => {
    const at = (d) => [d * cos(a) * cos(h), -535 + d * sin(a) * cos(h), 220 + d * sin(h)];
    rod(metal, at(60), at(72), r + 2, r + 1, 32);
    ball(m, at(72), [r, r, r]);
  };
  eye(0.49, 0.61, 12, black);
  eye(0.91, 0.21, 5, ice);
  eye(0.14, 0.2, 6, light);
  eye(1.32, 0.39, 8, metal);
  await finish("R series", true);
  for (const i of seq(24)) {
    const a = (i * PI) / 12;
    rod(silver, [82 * cos(a), -535 + 82 * sin(a), 180], [82 * cos(a), -535 + 82 * sin(a), 186], 2);
    if (i % 2) patch(metal, p, 69.3, a - 0.011, a + 0.011, 0.32, 1.34, 2, 12);
  }
  for (const a of [1.01, 1.44, 2.2, 3.2, 4.4, 5.4]) patch(blue, p, 69.4, a, a + 0.22, 0.38, 0.55);
  await finish("Dome detents");
}

async function foil(s, v) {
  // All coordinates are hinge-local. Leave clearance for the opposite engine when closed.
  const point = (u, t, d) => [s * u, -934 + u * 0.079 + t * (692 - u * 0.29), v * d];
  const panel = (a, b, l, h, d) => {
    const p = [point(a, l, d), point(b, l, d), point(b, h, d), point(a, h, d)];
    if (s < 0) p.reverse();
    return p;
  };
  g.addLoft(panel(0, 1050, 0, 1, -16), panel(0, 1050, 0, 1, 16), dark);
  const cols = [0, 283, 350, 478, 564, 762, 811, 862, 914, 963, 1050];
  for (let j = 1; j < cols.length; j++)
    for (const sign of sides) {
      const rows = [0, 0.14, 0.33, 0.71, 0.89, 1];
      for (let k = 1; k < rows.length; k++) {
        const tile = (d) => panel(cols[j - 1] + 1, cols[j] - 1, rows[k - 1] + 0.002, rows[k] - 0.002, sign * d);
        g.addLoft(
          tile(sign * v > 0 ? 15 : 19),
          tile(sign * v > 0 ? 19 : 15),
          k === 3 && (j === 5 || j === 3) ? red : rng() < 0.18 ? grey : white,
        );
      }
      if (j >= 6 && j <= 9) face(red, panel(cols[j - 1] + 3, cols[j] - 13, 0.34, 0.7, 20 * sign));
    }
  for (const y of [-864, -716, -562, -409]) {
    box(metal, [s * 39, y, 0], [102, 115, 79]);
    shaft(grey, 0, 0, y - 42, y + 43, 44);
    rod(chrome, [s * 42, y, 31 * v], [s * 91, y + 38, 71 * v], 9);
  }
  for (const j of seq(8)) box(metal, [s * 322, -816 + j * 28, v * 22], [41, 14, 7]);
  for (const y of [-882, -603, -367]) {
    shaft(metal, s * 40, 0, y - 42, y + 42, 47);
    shaft(silver, s * 40, 0, y - 11, y + 11, 49);
    rod(metal, [s * 40, y, v * 34], [s * 145, y + 42, v * 50], 13, 9);
    rod(chrome, [s * 140, y + 40, v * 50], [s * 228, y + 68, v * 30], 6);
  }
  for (const f of [0.02, 0.12, 0.91, 0.98]) {
    rod(grey, point(283, f, 17), point(1032, f, 17), 5, 2);
    for (let u = 305; u < 1020; u += 31) rod(metal, point(u, f, 18), point(u, f, 22), 2);
  }
  const x = 167 * s,
    z = 112 * v;
  shaft(metal, x, z, -1106, -342, 87, 125);
  shaft(dark, x, z, -724, -450, 114, 117);
  lathe(white, x, z, [
    [-204, 119],
    [-206, 129],
    [-216, 134],
    [-287, 134],
    [-331, 129],
    [-453, 127],
    [-480, 119],
  ]);
  lathe(dark, x, z, [
    [-341, 103],
    [-236, 109],
    [-209, 114],
    [-204, 119],
  ]);
  for (const [y, r, w, d, m] of [
    [-214, 134, 7, 8, silver],
    [-277, 136, 4, 9, red],
    [-322, 132, 6, 5, metal],
    [-447, 130, 7, 6, grey],
    [-462, 126, 7, 7, dark],
    [-230, 114, 5, 6, metal],
  ])
    rim(m, x, z, y, r, w, d);
  shaft(black, x, z, -345, -321, 109);
  shaft(grey, x, z, -326, -206, 36, 26);
  shaft(dark, x, z, -207, -201, 24, 20);
  shaft(silver, x, z, -201, -196, 12, 10);
  for (const i of seq(32)) {
    const a = (i * PI) / 16;
    const at = (r, y, b = a) => [x + r * cos(b), y, z + r * sin(b)];
    face(i % 2 ? metal : silver, [
      at(30, -289),
      at(105, -291, a + 0.18),
      at(105, -263, a + 0.33),
      at(30, -263, a + 0.15),
    ]);
    box(i % 3 ? grey : metal, at(116, -591), [12, 214, 17], [0, -a, 0]);
    box(i % 4 ? metal : silver, at(83, -1127), [9, 123, 13], [0, -a, 0]);
    if (i % 4 === 0) {
      box(grey, at(129, -389), [6, 91, 19], [0, -a, 0]);
      rod(metal, at(112, -718), at(95, -1012), 6);
      rod(silver, at(106, -763), at(97, -924), 3);
    }
  }
  box(white, [x, -226, z], [230, 34, 13]);
  box(grey, [x, -226, z + v * 62], [14, 31, 104]);
  for (const i of seq(16)) {
    const a = (i * PI) / 8;
    const polar = (r, y) => [x + cos(a) * r, y, z + sin(a) * r];
    rod(metal, polar(124, -210), polar(124, -204), 2.2);
    rod(dark, polar(134, -219), polar(134, -270), 0.9);
    rod(dark, polar(114, -221), polar(110, -269), 2);
    if (i % 4 === 1) {
      box(metal, polar(134, -247), [3, 17, 16], [0, -a, 0]);
      box(silver, polar(136, -247), [2, 12, 8], [0, -a, 0]);
    }
  }
  for (const q of sides) {
    for (let j = 0; j < 6; j++) shaft(metal, x + q * (43 + 11 * j), z, -210, -208, 1.65);
    box(metal, [x + q * 85, -209, z], [31, 3, 5]);
    box(silver, [x + q * 85, -207, z], [23, 3, 2]);
  }
  for (const [y, r, m] of [
    [-485, 125, dark],
    [-525, 123, silver],
    [-667, 122, metal],
    [-711, 119, dark],
    [-736, 114, grey],
    [-845, 109, grey],
    [-934, 102, silver],
    [-993, 97, metal],
    [-1020, 98, grey],
    [-1060, 95, dark],
    [-1184, 89, metal],
  ])
    rim(m, x, z, y, r, 14, 14);
  for (const i of seq(11)) rim(metal, x, z, -772 - i * 19, 108 - i, 11, 7);
  lathe(metal, x, z, [
    [-1035, 93],
    [-1177, 80],
    [-1198, 84],
    [-1201, 74],
    [-1149, 65],
  ]);
  shaft(glow, x, z, -1152, -1167, 56);
  rim(silver, x, z, -1185, 76, 3, 5);
  rim(dark, x, z, -1164, 68, 12, 10);
  rim(metal, x, z, -1176, 70, 9, 5);
  for (const i of seq(24)) {
    const a = (i * PI) / 12;
    box(metal, [x + 67 * cos(a), -1184, z + 67 * sin(a)], [7, 25, 6], [0, -a, 0]);
  }
  ball(halo, [x, -1200, z], [48, 100, 48]);
  const X = 1057 * s;
  shaft(metal, X, 0, -994, 904, 25, 11);
  shaft(white, X, 0, -975, -459, 53, 43);
  shaft(grey, X, 0, -1001, -951, 39, 54);
  for (const [y, r, m] of [
    [-940, 54, dark],
    [-724, 53, red],
    [-531, 49, grey],
    [-472, 46, dark],
    [-339, 38, grey],
    [-222, 32, silver],
    [65, 26, white],
    [257, 24, grey],
    [563, 19, grey],
    [757, 17, metal],
    [862, 21, silver],
  ])
    rim(m, X, 0, y, r, r * 0.59, 24);
  for (const i of seq(16)) rim(metal, X, 0, -436 + i * 12, 38 - i * 0.38, 15, 7);
  shaft(grey, X, 0, -219, 274, 25, 17);
  shaft(silver, X, 0, 262, 829, 16, 11);
  rod(metal, [X + s * 39, -544, 0], [X + s * 26, 233, 0], 6);
  rod(silver, [X + s * 26, 233, 0], [X, 288, 0], 6);
  for (const q of sides) {
    rod(metal, [X, 793, 0], [X, 871, q * 44], 9, 6);
    rod(silver, [X, 871, q * 44], [X, 936, q * 28], 6, 4);
    rod(metal, [X, 840, q * 25], [X, 904, q * 14], 6, 4);
  }
  await finish(
    "SFoil_" + (s > 0 ? "R" : "L") + (v > 0 ? "T" : "B"),
    false,
    [s * 0.23, 0, v * 0.055],
    (-s * v * PI) / 10,
  );
}
