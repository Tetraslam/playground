// From scripts/film_v2, after session.reset:
// ba --session astra_exec script --module_paths "$PWD" --params '{"ship":"Reaper"}' assets/build_executors.js
import bpy from "bpy";
import { CADMeshBuilder, makeRng } from "../cad_lib.js";
import { createMaterialsV2, makeFeatheredPlasmaMat } from "../materials_v2.js";
import { setupLookdevWorldAndLights, V2_ASSETS } from "../lookdev_rig.js";
import { Vector } from "mathutils";

const ship = params.ship || "Reaper",
  republic = ship === "Lusankya";
if ((!republic && ship !== "Reaper") || C.scene.objects.length)
  throw Error("Use an empty scene and Reaper or Lusankya");
const id = "Hero_" + ship,
  path = V2_ASSETS + "/asset_" + ship.toLowerCase();
const collection = D.collections.new(id),
  root = D.objects.new(id + "_Root", null);
C.scene.collection.children.link(collection);
collection.objects.link(root);
const m = createMaterialsV2(),
  rng = makeRng(republic ? 8045 : 1945);
const palette = [
  republic ? m.republicHull : m.reaperHull,
  m.imperialDark,
  m.heatMetal,
  m.imperialHull,
  m.engineCyan,
  m.engineCyanHalo,
  m.hangarGlow,
  m.engineXWing,
  m.tieSolar,
];
function emission(index, name, color, strength) {
  const mat = palette[index];
  mat.name = ship + "_" + name;
  const node = mat.node_tree.nodes.get("Emission");
  node.inputs.get("Strength").default_value = strength;
  node.inputs.get("Color").default_value = [...color, 1];
}
emission(6, "Tungsten", [1, 0.55, 0.22], 1.95);
emission(7, "Arc", [0.54, 0.8, 1], 2.8);
emission(4, "Ion", [0.076, 0.36, 0.82], 1.9);
palette.push(makeFeatheredPlasmaMat(ship + "_Fusion", [0.51, 0.86, 1, 1], 6.8, 3.6));
for (const mat of [palette[0], palette[1], palette[3]]) {
  for (const node of mat.node_tree.nodes) {
    if (node.type === "BSDF_PRINCIPLED") {
      node.inputs.get("Specular IOR Level").default_value = 0.44;
      node.inputs.get("Coat Weight").default_value = 0.062;
    }
    if (node.type === "VALTORGB" && node.color_ramp.elements[0].position < 0.25) {
      const ramp = node.color_ramp;
      if (ramp.elements[0].position > 0.19) {
        ramp.elements[0].position = 0.36;
        ramp.elements[1].position = 0.65;
        ramp.elements[0].color = [0.23, 0.23, 0.23, 1];
        ramp.elements[1].color = [0.61, 0.61, 0.61, 1];
      } else ramp.elements[1].position = 0.96;
    } else if (node.type === "VALTORGB") {
      node.color_ramp.elements[0].color = [0.34, 0.35, 0.38, 1];
      node.color_ramp.elements[0].position = 0.37;
      node.color_ramp.elements[1].position = 0.64;
    }
    if (node.type === "TEX_NOISE") node.inputs.get("Scale").default_value = 1.72;
  }
}
for (const node of m.engineCyanHalo.node_tree.nodes)
  if (node.type === "MATH" && node.operation === "MULTIPLY") node.inputs[1].default_value = 0.28;
const sides = [-1, 1],
  mix = (a, b, t) => a + (b - a) * t;
let mesh = new CADMeshBuilder(0.19),
  triangles = 0,
  blocks = 0,
  windows = 0;
async function flush(label, scale = 0.19) {
  triangles += mesh.faceVerts.length - 2 * mesh.faceSizes.length;
  const ob = await mesh.upload(ship + "_" + label, palette, collection);
  ob.parent = root;
  mesh = new CADMeshBuilder(scale);
}
function slab(x, y, z, w, l, h, mat = 0, b = 0.035, rot = null) {
  mesh.addBevelBox(x, y, z, w, l, h, b, mat, rot);
}
function light(x, y, z, dx, dy, h, col = rng() < (republic ? 0.84 : 0.18) ? 6 : 7) {
  const verts = [];
  for (const [i, j] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    verts.push(mesh.addVert(x + (i * dx) / 2, y + (i * dy) / 2, z + (j * h) / 2));
  mesh.addFace(verts, col);
  windows++;
}
// Station half-beams. The aft knife edge folds back into two narrow engine shoulders.
const stations = [
  [-52, 11.4],
  [-38, 13.65],
  [-34, 18.75],
  [56, 0.09],
];
const edge = (y) => 0.36 + 0.0039 * (56 - y);
const height = (x, y) => edge(y) + 0.35 + 0.019 * (56 - y) - 0.1 * Math.abs(x);
for (const s of sides) {
  for (let i = 1; i < stations.length; i++) {
    const [a, A] = stations[i - 1],
      [b, B] = stations[i];
    const beam = (y) => mix(A, B, (y - a) / (b - a)),
      slope = (B - A) / (b - a);
    const angle = [0, 0, -Math.atan(s * slope)];
    function patch(y0, y1, u, v, d, lo, hi, mat) {
      const ring = (off) =>
        [
          [y0, u],
          [y0, v],
          [y1, v],
          [y1, u],
        ].map(([y, f]) => {
          const x = s * f * beam(y);
          return [x, y, d * (height(x, y) + off)];
        });
      const rings = [ring(lo), ring(hi)];
      if (s * d < 0) rings.reverse();
      mesh.addLoft(...rings, mat);
    }
    const waist = (y, d) => [
      [0, y, d * edge(y)],
      [s * Math.max(0.04, beam(y) - 0.43), y, d * edge(y)],
    ];
    for (const [p, q] of b === 56
      ? [
          [a, 53],
          [53, b],
        ]
      : [[a, b]]) {
      const segment = (d) => [...waist(p, d), ...waist(q, d).reverse()];
      mesh.addLoft(segment(-s), segment(s), 1);
    }
    for (const d of sides) {
      const base = [
        [a, 0],
        [a, 1],
        [b, 1],
        [b, 0],
      ].map(([y, f]) => [s * f * beam(y), y, d * (edge(y) - 0.012)]);
      const top = base.map(([x, y]) => [x, y, d * height(x, y)]);
      mesh.addLoft(...(s * d > 0 ? [base, top] : [top, base]), 1);
      // Stagger panel seams and laminate smaller hatches on individual strakes.
      for (let y = a; y < b;) {
        const end = Math.min(b, y + 1.4 + rng() * 3.2);
        const n = Math.ceil(beam(y) / 1.65),
          gap = 0.014 / beam(y);
        for (let j = 0; j < n; j++) {
          const u = j / n + gap,
            v = (j + 1) / n - gap,
            relief = 0.038 + rng() * 0.05;
          if (end - y < 0.06) break;
          patch(
            y + 0.02,
            end - 0.02,
            u,
            v,
            d,
            -0.015,
            relief,
            republic && rng() < 0.042 ? 1 : rng() < 0.14 ? 3 : 0,
          );
          if (rng() < 0.42)
            patch(
              mix(y, end, 0.12),
              mix(y, end, 0.59),
              mix(u, v, 0.12),
              mix(u, v, 0.78),
              d,
              relief - 0.01,
              relief + 0.025,
              0,
            );
          if (d === 1 && rng() < 0.53) {
            for (let f = 0; f < 3; f++)
              patch(
                mix(y, end, 0.77),
                mix(y, end, 0.89),
                mix(u, v, 0.11 + 0.06 * f),
                mix(u, v, 0.14 + 0.06 * f),
                d,
                relief - 0.01,
                relief + 0.024,
                1,
              );
            patch(
              mix(y, end, 0.81),
              mix(y, end, 0.88),
              mix(u, v, 0.31),
              mix(u, v, 0.77),
              d,
              relief - 0.01,
              relief + 0.038,
              3,
            );
          }
          if (rng() < 0.09)
            for (let k = 0; k < 6; k++)
              patch(
                mix(y, end, 0.67 + 0.04 * k),
                mix(y, end, 0.69 + 0.04 * k),
                mix(u, v, 0.3),
                mix(u, v, 0.76),
                d,
                relief - 0.01,
                relief + 0.038,
                2,
              );
        }
        y = end;
      }
    }
    // Construct the waist along the true flank tangent, including the notch return.
    const count = Math.ceil(((b - a) * Math.hypot(1, slope)) / 1.7),
      step = (b - a) / count;
    for (let k = 0; k < count; k++) {
      const y = a + (k + 0.5) * step,
        x = s * beam(y),
        e = edge(y),
        len = step * Math.hypot(1, slope);
      if (y > 52) continue;
      const bay = k % 11 === 5 || y > 49;
      slab(x - s * 0.37, y, 0, 0.22, len * 0.92, e * 1.64, bay ? 8 : 1, 0.03, angle);
      for (const d of sides) {
        mesh.addBox(x - s * 0.24, y, d * e * 0.78, 0.18, len, 0.07, 2, angle);
        mesh.addCylinder(
          ...sides.map((q) => [s * (beam(y + (q * step) / 2) - 0.17), y + (q * step) / 2, d * e * 0.69]),
          0.029,
          0.029,
          8,
          3,
        );
      }
      slab(s * (beam(y - step * 0.46) - 0.21), y - step * 0.46, 0, 0.28, 0.091, e * 2.1, 0, 0.02, angle);
      if (bay) {
        slab(x - s * 0.22, y, 0, 0.12, len * 0.75, e * 0.85, 8, 0.02, angle);
        for (let j = -4; j <= 4; j++)
          light(
            x - s * 0.11 + s * slope * j * step * 0.07,
            y + j * step * 0.07,
            0.06,
            step * 0.055 * s * slope,
            step * 0.055,
            0.068,
            6,
          );
      } else
        for (let r = -2; r <= 2; r++) {
          if (rng() < 0.57) continue;
          const col = rng() < (republic ? 0.81 : 0.2) ? 6 : 7;
          for (let j = -8; j <= 8; j++)
            if (rng() < 0.41) {
              const t = y + step * j * 0.048;
              light(s * (beam(t) - 0.215), t, r * e * 0.25, 0.031 * s * slope, 0.031, 0.022, col);
            }
        }
    }
  }
  await flush(s < 0 ? "Port" : "Starboard", 0.19);
}

// Six nested districts. Parallel service streets run between the armored islands.
function mast(x, y, z, h) {
  for (const [a, b, r] of [
    [0, 0.26, 0.11],
    [0.26, 0.65, 0.046],
    [0.65, 1, 0.015],
  ])
    mesh.addCylinder([x, y, z + a * h], [x, y, z + b * h], r, r * 0.76, 8, 2);
}
// Feed lines, staggered regulators and inspection covers below raised catwalks.
const detail = makeRng(781);
function plant(x, y, z, w, l) {
  slab(x, y, z, w, l, 0.055, 8);
  for (const s of sides) {
    slab(x + s * w * 0.46, y, z + 0.091, w * 0.084, l, 0.24, 0);
    for (let j = 0; j < 3; j++) {
      const X = x + s * w * (0.22 + j * 0.07),
        r = w * (0.017 + 0.015 * detail());
      mesh.addCylinder([X, y - l * 0.49, z + 0.062], [X, y + l * 0.49, z + 0.062], r, r, 8, j === 1 ? 3 : 2);
    }
    const Y = y + s * l * (0.23 + detail() * 0.19);
    slab(x, Y, z + 0.185, w * 1.04, 0.11, 0.088, 3);
    for (let k = 0; k < 7; k++) mesh.addBox(x + (k - 3) * w * 0.13, Y, z + 0.236, 0.033, 0.13, 0.027, 1);
  }
  for (let p = -l * 0.4; p < l * 0.42; p += 0.29) {
    const h = 0.082 + detail() * 0.24;
    if (detail() < 0.39) {
      mesh.addCylinder([x, y + p, z], [x, y + p, z + h], 0.13, 0.11, 12, 1);
      mesh.addCylinder([x, y + p, z + h], [x, y + p, z + h + 0.037], 0.079, 0.079, 10, 3);
    } else slab(x, y + p, z + h * 0.5, w * (0.18 + 0.21 * detail()), 0.237, h, detail() < 0.5 ? 0 : 1, 0.022);
  }
}
const trim = makeRng(695);
function district(x, y, z, w, l, h) {
  slab(x, y, z + h * 0.35, w, l, h * 0.9, 1, 0.085);
  slab(x, y, z + h * 0.85, w * 0.88, l * 0.94, h * 0.3, 1, 0.047);
  for (let a = -l / 2; a < l / 2;) {
    const b = Math.min(l / 2, a + 0.26 + trim() * 1.01);
    const reach = trim() * 0.38 - 0.13;
    const mid = y + (a + b) / 2;
    if (b - a > 0.04) {
      slab(x, mid, z + h - 0.03, w + reach, b - a - 0.012, 0.06, trim() < 0.35 ? 1 : 0, 0.011);
      for (const s of sides) {
        const X = x + s * w * 0.48;
        for (const dh of [0.092, 0.151])
          mesh.addCylinder([X, y + a, z + h - dh], [X, y + b, z + h - dh], 0.021, 0.021, 6, 2);
        if (trim() < 0.57)
          slab(
            X,
            mid,
            z + h - 0.13,
            0.157 + trim() * 0.12,
            (b - a) * 0.49,
            0.195,
            trim() < 0.65 ? 1 : 0,
            0.021,
          );
      }
    }
    a = b;
  }
  for (const s of sides) {
    const inhabited = rng() < 0.64;
    for (let j = -l / 2 + 0.19; j < l / 2 - 0.08; j += 0.41) {
      slab(x + (s * w) / 2, y + j, z + 0.24, 0.13, 0.105, 0.49, 2, 0.018);
      for (let r = 0; r < 2; r++)
        for (let k = 1; k <= 4; k++)
          if (inhabited && rng() < 0.36 && j + k * 0.078 < l * 0.5)
            light(x + s * (w / 2 + 0.009), y + j + k * 0.078, z + h * (0.33 + r * 0.21), 0, 0.03, 0.02);
    }
    for (let j = -w * 0.45; j < w * 0.46; j += 0.077)
      if (rng() < 0.31) light(x + j, y + s * (l / 2 + 0.007), z + h * 0.52, 0.032, 0, 0.021);
  }
  const cols = Math.ceil(w / (0.23 + rng() * 0.36)),
    rows = Math.ceil(l / (0.35 + rng() * 0.64));
  const type = rng();
  if (type < 0.32) {
    const cut = 0.25 + 0.48 * detail();
    plant(x, y - l * (1 - cut) * 0.5, z + h, w * 0.93, l * cut);
    const Y = y + l * cut * 0.5,
      L = l * (1 - cut);
    slab(x, Y, z + h + 0.08, w * 0.83, L * 0.94, 0.175, 1, 0.042);
    slab(x - w * 0.13, Y, z + h + 0.18, w * 0.45, L * 0.82, 0.042, 1);
    for (let j = -7; j <= 7; j++)
      slab(x - w * 0.13, Y + j * L * 0.05, z + h + 0.216, w * 0.41, 0.024, 0.044, 2, 0.008);
    for (let j = -2; j <= 2; j++)
      slab(x + w * 0.274, Y + j * L * 0.161, z + h + 0.19, w * (0.13 + detail() * 0.19), L * 0.157, 0.133, 3);
    return;
  }
  if (type < 0.47) {
    for (let c = -2; c <= 2; c++)
      mesh.addCylinder(
        [x + c * w * 0.17, y - l * 0.48, z + h + 0.047],
        [x + c * w * 0.17, y + l * 0.48, z + h + 0.047],
        w * 0.07,
        w * 0.07,
        10,
        c % 2 ? 2 : 1,
      );
    for (const s of sides) slab(x, y + s * l * 0.34, z + h + 0.12, w + 0.12, 0.28, 0.24, 0);
    plant(x, y, z + h + 0.14, w * 0.67, l * 0.57);
    return;
  }
  for (let c = 0; c < cols; c++)
    for (let j = 0; j < rows; j++) {
      const X = x + w * ((c + 0.5) / cols - 0.5),
        Y = y + l * ((j + 0.5) / rows - 0.5);
      const H = 0.054 + rng() ** 4 * 0.31,
        W = (w / cols) * 0.92,
        L = (l / rows) * 0.94;
      slab(X, Y, z + h + H / 2 - 0.012, W, L, H, rng() < 0.46 ? 0 : 1);
      blocks++;
      if (rng() < 0.21)
        for (let v = -2; v <= 2; v++)
          mesh.addBox(X, Y + v * L * 0.16, z + h + H, W * 0.76, L * 0.095, 0.039, 2);
      else if (rng() < 0.036) mast(X, Y, z + h + H - 0.018, 0.35 + rng() * 0.84);
      else if (rng() < 0.44) slab(X, Y, z + h + H, W * 0.64, L * 0.68, 0.09, 3);
    }
}
for (let t = 0; t < 6; t++) {
  const start = -49 + 2.6 * t,
    end = 36 - 11 * t;
  for (let y = start; y < end;) {
    const l = Math.min(end - y, 3.4 + rng() * 3.7),
      cy = y + l * 0.5;
    const w = Math.min(7.66 - t * 1.13, (49 - y - l) * 0.104 - t * 0.46) * (0.8 + rng() * 0.22);
    const z = height(0, cy) + t * 0.486;
    if (l > 0.6 && w > 0.65) {
      slab(0, cy, z - 0.28, w * 1.94, l - 0.06, 0.75, 1);
      const n = Math.ceil(w / 2.18);
      for (const s of sides)
        for (let k = 0; k < n; k++) {
          const x = s * (0.13 + ((k + 0.5) * (w - 0.13)) / n);
          district(
            x,
            cy,
            z - Math.abs(x) * 0.052,
            (w - 0.13) / n - 0.19,
            l - 0.31 - rng() * 0.46,
            0.56 + rng() * 0.24,
          );
        }
      for (let j = -1; j <= 1; j++)
        mesh.addCylinder(
          [0, y + 0.06, z + 0.24 + j * 0.082],
          [0, y + l - 0.06, z + 0.24 + j * 0.082],
          0.055,
          0.055,
          8,
          2,
        );
      slab(0, cy, z + 0.58, 0.91, 0.28, 0.23, 0);
    }
    y += l;
  }
  await flush("District_" + t, 0.34);
}
for (const s of sides)
  for (let j = 0; j < 12; j++) {
    const y = [39, 30, 26, 14, 9, 4, -9, -13, -18, -29, -33, -42][j];
    const x = s * Math.min(9.61, (56 - y) * 0.149) * (j % 3 === 1 ? 0.87 : 1),
      z = height(x, y) + 0.17;
    const scale = [0.67, 1.18, 0.93, 0.79][j % 4];
    mesh.addCylinder([x, y, z - 0.21], [x, y, z], 0.88 * scale, 0.76 * scale, 24, 1);
    mesh.addTurbolaserTurret(x, y, z, scale, 0, 2, -s * (0.21 + 0.54 * rng()), 8);
    for (let n = 0; n < 12; n++) {
      const a = (n * Math.PI) / 6;
      slab(
        x + 0.672 * scale * Math.cos(a),
        y + 0.672 * scale * Math.sin(a),
        z,
        0.146 * scale,
        0.25 * scale,
        0.084,
        0,
        0.016,
        [0, 0, a],
      );
    }
  }
await flush("Batteries");

// Swept tower, recessed flag deck and twin shield stations.
const Y = -29,
  Z = height(0, Y) + 3.31;
function oct(z, w, l, dy = 0) {
  const c = Math.min(w, l) * 0.19;
  return [
    [-w + c, -l],
    [w - c, -l],
    [w, -l + c],
    [w, l - c],
    [w - c, l],
    [-w + c, l],
    [-w, l - c],
    [-w, -l + c],
  ].map(([x, y]) => [x, Y + y + dy, Z + z]);
}
mesh.addRingLoft([oct(-0.78, 1.84, 1.76, 0.42), oct(0.33, 1.52, 1.35), oct(2.11, 1.02, 0.94, -0.37)], 1);
for (const s of sides) {
  for (let j = 0; j < 34; j++) {
    const x = (j - 16.5) * 0.153;
    slab(
      x,
      Y - 0.32 + s * 0.851,
      Z + 3.038,
      0.146,
      0.12 + detail() * 0.288,
      0.028 + detail() * 0.049,
      j % 6 ? 0 : 1,
      0.009,
    );
    if (j % 5 === 0) slab(x, Y - 0.32 + s * 1.183, Z + 2.894, 0.175, 0.09, 0.052, 2, 0.009);
    for (let k = 0; k < 3; k++)
      slab(
        x,
        Y - 0.32 + s * 1.306,
        Z + 2.125 + k * 0.054,
        0.068 + detail() * 0.079,
        0.08,
        0.039,
        j % 4 === 0 ? 1 : 0,
        0.007,
      );
  }
  for (let j = 0; j < 14; j++) {
    const a = (j * Math.PI) / 7;
    slab(
      s * 2.18 + 0.452 * Math.cos(a),
      Y - 0.39 + 0.452 * Math.sin(a),
      Z + 3.136,
      0.167,
      0.059,
      0.21,
      2,
      0.012,
      [0, 0, a],
    );
  }
  plant(s * 1.41, Y - 0.34, Z + 3.054, 0.51, 1.31);
  for (let j = 0; j < 8; j++) {
    const x = s * (0.51 + j * 0.094);
    mesh.addCylinder([x, Y + 1.81, Z - 0.015], [x * 0.71, Y + 0.38, Z + 1.98], 0.022, 0.021, 8, 2);
    slab(x, Y + 1.71, Z + 0.082, 0.082, 0.29, 0.166, 1);
  }
  for (let j = -9; j <= 9; j++)
    mesh.addCylinder(
      [s * 1.61, Y + j * 0.117, Z + 0.07],
      [s * 1.03, Y - 0.37 + j * 0.076, Z + 2.08],
      0.034,
      0.018,
      6,
      j % 3 ? 2 : 0,
    );
  for (let j = 0; j < 9; j++) {
    const x = s * (1.54 - j * 0.052);
    const y = Y - j * 0.036;
    slab(x, y, Z + 0.42 + j * 0.176, 0.11, 2.29 - j * 0.076, 0.041, 2, 0.008);
    for (let k = -4; k <= 4; k++)
      if (trim() < 0.57)
        slab(
          x + s * 0.058,
          y + k * (0.21 - j * 0.006),
          Z + 0.48 + j * 0.176,
          0.082,
          0.065 + trim() * 0.122,
          0.092,
          trim() < 0.38 ? 0 : 1,
          0.009,
        );
  }
}
mesh.addRingLoft([oct(1.8, 2.72, 1, -0.35), oct(2.17, 3.23, 1.29, -0.32), oct(2.32, 3.23, 1.29, -0.32)], 0);
mesh.addLoft(oct(2.3, 3.1, 1.18, -0.32), oct(2.61, 3.1, 1.18, -0.32), 8);
mesh.addRingLoft([oct(2.6, 3.23, 1.28, -0.32), oct(2.79, 3.2, 1.28, -0.32), oct(3.04, 2.84, 1.03, -0.32)], 0);
for (const s of sides) {
  for (let j = -4; j <= 4; j += 2) {
    const x = j * 0.174;
    mesh.addCylinder(
      [x, Y + s * 1.47 + 0.096, Z + 0.04],
      [x, Y + s * 0.93 - 0.35, Z + 1.88],
      0.041,
      0.021,
      6,
      1,
    );
  }
  for (let j = 0; j < 4; j++)
    slab(
      0,
      Y - 0.12 - j * 0.085 + s * (1.37 - j * 0.091),
      Z + 0.44 + j * 0.35,
      2.22 - j * 0.15,
      0.18,
      0.113,
      1,
    );
  for (let j = -14; j <= 14; j++) {
    const x = j * 0.2;
    slab(x, Y - 0.32 + s * 1.275, Z + 2.213, 0.16, 0.091, 0.124, j % 3 ? 0 : 2, 0.014);
    slab(x, Y - 0.32 + s * 1.257, Z + 2.72, 0.18, 0.14, 0.114, 1, 0.014);
    if (j % 3 === 0) slab(x, Y - 0.32 + s * 1.18, Z + 2.46, 0.04, 0.09, 0.32, 2, 0.009);
  }
  for (let j = -5; j <= 5; j++) {
    slab(s * 3.203, Y - 0.32 + j * 0.176, Z + 2.21, 0.092, 0.13, 0.175, 2, 0.012);
    slab(s * 3.193, Y - 0.32 + j * 0.176, Z + 2.71, 0.1, 0.13, 0.18, 0, 0.012);
  }
  for (let j = -26; j <= 26; j++) if (j % 7) light(j * 0.104, Y - 0.32 + s * 1.19, Z + 2.45, 0.064, 0, 0.036);
  for (let j = -8; j <= 8; j++) light(s * 3.11, Y - 0.32 + j * 0.105, Z + 2.45, 0, 0.072, 0.051);
  mesh.addShieldDome(s * 2.18, Y - 0.39, Z + 3.66, 0.487, 0.69, 3, 2);
  mesh.addEllipsoid(s * 2.18, Y - 0.39, Z + 3.66, 0.509, 0.509, 0.477, 40, 24, 1);
  mesh.addCylinder([s * 2.18, Y - 0.39, Z + 2.98], [s * 2.18, Y - 0.39, Z + 3.27], 0.52, 0.33, 24, 1);
  for (let k = 0; k < 32; k++) {
    const a = (k * Math.PI) / 16;
    const point = (b, t) => [
      s * 2.18 + 0.516 * Math.cos(b) * Math.cos(t),
      Y - 0.39 + 0.516 * Math.sin(b) * Math.cos(t),
      Z + 3.66 + 0.484 * Math.sin(t),
    ];
    for (let j = -7; j < 8; j++) {
      const step = Math.PI / 16,
        t = j * step;
      const p = point(a, t),
        q = point(a + step, t),
        r = point(a + step, t + step),
        u = point(a, t + step);
      for (const triangle of j === 7
        ? [[p, q, r]]
        : [
            [p, q, r],
            [p, r, u],
          ]) {
        const center = p.map((_, i) => triangle.reduce((sum, v) => sum + v[i] / 3, 0));
        mesh.addFace(
          triangle.map((v) => mesh.addVert(...v.map((n, i) => mix(n, center[i], 0.065)))),
          trim() < 0.2 ? 0 : 3,
        );
      }
    }
  }
  for (let j = 0; j < 7; j++) slab(s * (0.78 + j * 0.144), Y - 0.32, Z + 3.07, 0.11, 1.57, 0.12, 1);
}
mast(0, Y - 0.41, Z + 3, 1.68);
for (let j = 0; j < 3; j++) slab(0, Y - 0.41, Z + 3.43 + j * 0.26, 1.68 - j * 0.26, 0.21, 0.118, 2);
await flush("FlagDeck");

// Each bell has an independent stepped thrust socket, annular flanges and diffuser.
slab(0, -51.44, -0.36, 22.52, 1.3, 4.12, 1, 0.29);
for (let j = -6; j <= 6; j++) {
  const large = j % 2 === 0,
    x = j * 1.67,
    z = large ? -0.64 : 0.83,
    r = large ? 1.09 : 0.645;
  const y = large ? -53.61 : -52.99;
  mesh.addCylinder([x, -51.74, z], [x, y + 0.51, z], 1.35 * r, 1.19 * r, 24, 2);
  mesh.addEngineNozzle(x, y, z, r, 2.01 * r, 0, 2, 4, 48);
  mesh.addEllipsoid(x, y - 0.322 * r, z, 0.53 * r, 0.24 * r, 0.53 * r, 40, 18, 9);
  mesh.addCylinder([x, y - 0.288 * r, z], [x, y - 0.81 * r, z], 0.46 * r, 0.797 * r, 48, 2, false, false);
  for (let k = 0; k < 36; k++) {
    const a = (k * Math.PI) / 18;
    const vane = (R, d) => [x + r * R * Math.cos(a), y - r * d, z + r * R * Math.sin(a)];
    mesh.addCylinder(vane(0.452, 0.31), vane(0.802, 0.856), 0.023 * r, 0.034 * r, 6, k % 3 ? 1 : 3);
  }
  for (let t = 0; t < 4; t++) {
    const p = y - r * (0.32 + 0.126 * t),
      radius = r * (0.565 + 0.068 * t);
    mesh.addCylinder([x, p, z], [x, p - 0.076, z], radius, radius + 0.036, 48, t % 2 ? 1 : 2, false, false);
    mesh.addCylinder([x, p, z], [x, p - 0.012, z], radius, radius + 0.118 * r, 48, 1, false, false);
  }
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12;
    slab(
      x + Math.cos(a) * r * 0.906,
      y - 0.87 * r,
      z + Math.sin(a) * r * 0.906,
      0.15 * r,
      0.18 * r,
      0.04,
      0,
      0.012,
      [0, -a, 0],
    );
  }
  for (let k = 0; k < 6; k++) {
    const p = y + r * (0.26 - k * 0.156),
      R = r * (1.18 - 0.018 * k);
    mesh.addCylinder([x, p, z], [x, p - 0.048, z], R, R, 48, k % 2 ? 2 : 1, false, false);
  }
  mesh.addEllipsoid(x, y - 0.89 * r, z, 0.78 * r, large ? 1.4199 : 0.92, 0.78 * r, 32, 16, 5);
  for (const s of sides)
    for (let k = 0; k < 8; k++)
      slab(x + (k - 3.5) * 0.17, -52.17, s * 1.68 - 0.28, 0.123, 0.46, 0.25 + rng() * 0.35, 2);
}
await flush("ThrustFrame");
// Keep luminous geometry inside the physical aft extremity.
for (const s of sides) slab(s * 10.97, -53.88, -1.98, 0.64, 4.24, 0.44, 0, 0.11);
await flush("SternSkegs");
C.view_layer.update();
const xs = [],
  ys = [];
for (const o of collection.objects)
  if (o.type === "MESH")
    for (const p of o.bound_box) {
      xs.push(p[0]);
      ys.push(p[1]);
    }
const width = Math.max(...xs) - Math.min(...xs),
  length = Math.max(...ys) - Math.min(...ys);
if (Math.abs(width - 37.5) > 0.001 || Math.abs(length - 112) > 0.001 || blocks < 2000)
  throw Error(JSON.stringify({ width, length, blocks }));
bpy.ops.file.pack_all();
await ba.session.save({ path: path + ".blend" });
const views = [
  { location: [90, 91, 54], target: [0, 9, 1], lens: 45 },
  { location: [15, -13, 12], target: [0, -28, 7.5], lens: 46 },
  { location: [155, 0, 7], target: [0, 0, 2], lens: 43 },
  { location: [-10, -99, 6], target: [0, -49, 2], lens: 44 },
];
setupLookdevWorldAndLights(C.scene);
const fill = D.lights.new("Softbox", "SUN");
fill.energy = 1.65;
fill.color = [0.58, 0.76, 1];
fill.angle = 0.61;
const lamp = D.objects.new("Softbox", fill);
lamp.rotation_euler = Vector([0.44, 0.87, -0.4]).to_track_quat("-Z", "Y").to_euler();
C.scene.collection.objects.link(lamp);
C.scene.compositing_node_group.nodes.get("Glare").inputs.get("Strength").default_value = 0.042;
C.scene.cycles.samples = 64;
const sheet = await ba.render.contact_sheet({
  path: path + (params.preview ? "_check" : "_lookdev") + ".png",
  views,
  cols: 2,
  gutter: 0,
  label_position: "none",
  tile_width: params.preview ? 480 : 960,
  tile_height: params.preview ? 270 : 540,
  preset: params.preview ? "workbench" : "scene",
  device: params.preview ? "AUTO" : "GPU",
});
return { ship, width, length, triangles, windows, blocks, sheet: sheet.path, device: sheet.device };
