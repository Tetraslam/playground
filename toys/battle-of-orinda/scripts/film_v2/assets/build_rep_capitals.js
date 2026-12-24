// From scripts/film_v2: ba --session astra_repcap script assets/build_rep_capitals.js --root "$PWD" --module_paths "$PWD"
// Optional params: {ship:'endurance'|'mc80b'|'assault_frigate', preview:true}
import { CADMeshBuilder, makeRng } from '../cad_lib.js';
import { createMaterialsV2 } from '../materials_v2.js';
import { setupLookdevWorldAndLights, V2_ASSETS } from '../lookdev_rig.js';

const { sin, cos, PI, sqrt, abs } = Math,
  sides = [-1, 1],
  tau = 2 * PI;
let b, rnd, blisters;
// Small-scale piping, cooling grilles and service runs, laid on a local deck plane.
function service(x, y, z, w, l) {
  slab(x, y, z, w, l, 0.085, 1);
  for (let j = 0; j < 5; j++) {
    let X = x + w * (j - 2) * 0.18;
    if (rnd() < 0.36) {
      cyl([X, y - l * 0.49, z + 0.04], [X, y + l * 0.49, z + 0.04], w * 0.066, w * 0.066, 2, 8);
      for (let k = -2; k <= 2; k++) box(X, y + l * k * 0.197, z + 0.045, w * 0.17, 0.025, w * 0.142, 0);
    } else {
      for (let u = -0.484; u < 0.39;) {
        let h = 0.026 + rnd() * 0.129,
          L = Math.min(0.491 - u, 0.089 + rnd() * 0.354);
        slab(X, y + l * (u + L * 0.5), z + h * 0.5, w * 0.158, l * L * 0.949, h, rnd() < 0.46 ? 0 : 11);
        if (rnd() < 0.61)
          for (let i = 0; i < 4; i++)
            box(X, y + l * (u + (L * (i + 0.5)) / 4), z + h, w * 0.117, l * L * 0.096, 0.012, 2);
        u += L;
      }
    }
  }
}
function city(a, d, w, v, H, K) {
  for (let s of sides) {
    for (let j = 0; j < 22; j++) {
      const f = 0.06 + 0.88 * rnd(),
        W = w + (v - w) * f,
        Z = H + (K - H) * f,
        y = a + (d - a) * f;
      const t = 0.56 + rnd() * 0.393,
        ang = Math.atan2(Z - 0.513, W * 0.55);
      let X = s * t * W,
        z = Z - ((t - 0.45) * (Z - 0.513)) / 0.55 + 0.036;
      for (let i = -3; i <= 3; i++) {
        let l = 0.116 + rnd() * 0.67,
          h = 0.042 + rnd() * 0.121;
        slab(X + s * 0.068 * i, y, z - 0.068 * i * Math.tan(ang), 0.062, l, h, i % 3 === 0 ? 1 : 11, [
          0,
          s * ang,
          0,
        ]);
      }
    }
    for (let j = 0; j < 8; j++) {
      const f = (j + 0.5) / 8,
        W = w + (v - w) * f,
        Z = H + (K - H) * f;
      service(s * W * 0.396, a + f * (d - a), Z + 0.047, 0.411, (d - a) * (0.07 + rnd() * 0.05));
    }
  }
}
function towerArmor() {
  cyl([0, -5.9, 3.44], [0, -5.9, 3.881], 0.894, 1.391, 11, 24);
  cyl([0, -5.9, 3.84], [0, -5.9, 3.94], 1.391, 1.488, 2, 48);
  for (let i = 0; i < 28; i++) {
    let a = (i * tau) / 28;
    slab(1.096 * cos(a), -5.9 + 1.096 * sin(a), 3.596, 0.576, 0.126, 0.121, 0, [0, -0.76, a]);
  }
  for (let s of sides) {
    shell(
      [
        [-7.44, 0.32, 0.19, 2.57, s * 0.83],
        [-6.43, 0.38, 0.766, 3.161, s * 0.668],
        [-5.523, 0.324, 0.68, 3.22, s * 0.61],
        [-4.31, 0.163, 0.146, 2.65, s * 0.616],
      ],
      11,
    );
    for (let j = 0; j < 8; j++) {
      let y = -6.46 + j * 0.153;
      slab(s * (1.038 - j * 0.014), y, 3.183, 0.096, 0.102, 1.213 - j * 0.079, j === 5 ? 3 : 2, [-0.061, 0, 0]);
      for (let i = 0; i < 7; i++)
        box(s * (1.093 - j * 0.014), y, 2.92 + i * 0.103, 0.027, 0.076, 0.051, i === 4 ? 1 : 0);
    }
    service(s * 1.089, -6.031, 2.238, 0.58, 1.345);
    service(s * 0.509, -4.794, 2.566, 0.506, 0.694);
    b.addTurbolaserTurret(s * 1.045, -5.59, 4.608, 0.253, 0, 2, -s * 0.727, 2);
    for (let j = 0; j < 6; j++) mast(s * (0.231 + j * 0.061), -6.541, 4.704, 0.16 + rnd() * 0.28);
  }
  for (let j = 0; j < 54; j++) {
    let u = (j * tau) / 54,
      r = 1.367;
    slab(r * cos(u), -5.9 + r * sin(u), 4.49, 0.428, 0.131, 0.068, j % 7 === 0 ? 2 : 11, [0, 0.34, u]);
    for (let i = 0; i < 3; i++)
      box(1.58 * cos(u + i * 0.02), -5.9 + 1.58 * sin(u + i * 0.02), 4.438, 0.159, 0.018, 0.062, 2, [
        0,
        0.34,
        u + i * 0.02,
      ]);
  }
}
function outfitBay() {
  // Recessed tractor rails, cable saddles, paired tie-downs and threshold lamps.
  for (const side of sides) {
    for (let j = 0; j < 38; j++) {
      const y = 7.21 + 0.097 * j;
      box(side * 0.196, y, -0.492, 0.056, 0.086, 0.011, 2);
      for (let i = 0; i < 3; i++) box(side * 0.196, y - 0.03 + i * 0.03, -0.485, 0.054, 0.008, 0.007, 11);
      if (j % 2 === 0)
        for (let i = 0; i < 4; i++) {
          let x = side * (0.259 + i * 0.477);
          cyl([x, y, -0.501], [x, y, -0.485], 0.019, 0.017, 2, 10);
          cyl([x, y, -0.485], [x, y, -0.48], 0.009, 0.009, 11, 8);
        }
    }
    for (let j = 0; j < 26; j++) {
      let x = side * (0.041 + j * 0.067);
      slab(x, 10.973, -0.566, 0.061, 0.039, 0.093, 1);
      box(x, 11 - 0.008, -0.551, 0.037, 0.015, 0.013, j % 4 ? 11 : 9);
      for (let k = 0; k < 3; k++) box(x, 10.996, -0.612 + 0.014 * k, 0.046, 0.008, 0.006, 2);
    }
    for (let j = 0; j < 6; j++) {
      const y = 7.283 + j * 0.416;
      for (let i = 0; i < 9; i++) box(side * 1.566, y, 0.189 + i * 0.026, 0.056, 0.312, 0.014, 11);
      for (let i = 0; i < 4; i++) box(side * 1.502, y - 0.109 + i * 0.071, 0.101, 0.023, 0.048, 0.023, 4);
    }
  }
  for (let s of sides) {
    for (let j = 0; j < 6; j++) {
      let y = 7.439 + j * 0.403;
      for (let i = 0; i < 3; i++) {
        let x = s * (1.437 - 0.288 * i),
          h = 0.063 + rnd() * 0.162;
        if (rnd() > 0.4) {
          slab(x, y, -0.5 + h * 0.5, 0.229, 0.256, h, 11);
          for (let k of sides) box(x + 0.073 * k, y, -0.5 + h * 0.5, 0.016, 0.262, h + 0.008, 2);
          box(x, y + 0.133, -0.5 + h * 0.55, 0.09, 0.017, 0.044, 3);
        }
      }
      for (let i = 0; i < 5; i++)
        cyl(
          [s * 1.591, y - 0.24, -0.23 + i * 0.059],
          [s * 1.591, y + 0.241, -0.23 + i * 0.059],
          0.022,
          0.022,
          i === 2 ? 0 : 2,
          8,
        );
      slab(s * 0.665, y, 0.394, 1.337, 0.064, 0.036, 2);
      for (let i = 0; i < 13; i++)
        box(s * (0.053 + i * 0.1), y, 0.438, 0.018, 0.056, 0.135, 0, [0, i % 2 ? 0.77 : -0.77, 0]);
      for (let i = 0; i < 5; i++)
        box(s * (0.519 + 0.092 * i), y, -0.49, 0.036, 0.154, 0.008, 11, [0, 0, -s * 0.572]);
    }
    for (let i = 0; i < 3; i++) {
      let x = s * (0.48 + i * 0.49);
      box(x, 10.774, -0.49, 0.374, 0.019, 0.009, 0);
      for (let k of sides) box(x + k * 0.207, 10.48, -0.49, 0.011, 0.571, 0.01, 0);
      for (let j = 0; j < 4; j++)
        box(x - 0.081 + j * 0.054, 10.853, -0.494, 0.027, 0.082, 0.006, 3, [0, 0, 0.442]);
    }
    for (let j = 0; j < 4; j++) {
      const y = 7.606 + j * 0.831,
        X = 3.293 - 0.185 * (y - 7);
      for (let i = 0; i < 6; i++)
        slab(s * X, y, 0.271 - i * 0.115, 0.153, 0.762, 0.091, i === 2 ? 1 : 11, [0, 0, s * 0.349]);
      for (let i = 0; i < 11; i++)
        box(s * (X + 0.093 - 0.022 * i), y - 0.305 + 0.061 * i, 0.046, 0.035, 0.024, 0.031, windowMat());
    }
    for (let i = 0; i < 3; i++) {
      const X = s * (0.47 + i * 0.496);
      slab(X, 10.168, 0.483, 0.409, 0.169, 0.119, 2);
      box(X, 10.16, 0.415, 0.364, 0.132, 0.02, 12);
      for (let j = 0; j < 3; j++) slab(X - 0.135 + j * 0.135, 10.218, 0.582, 0.111, 0.143, 0.067, 11);
    }
    service(s * 1.503, 8.448, 0.772, 0.523, 2.736);
    for (let j = 0; j < 6; j++)
      slab(
        s * (2.123 + 0.071 * j),
        8.217,
        0.936 - 0.036 * j,
        0.091,
        2.734 - 0.245 * j,
        0.191,
        j === 2 ? 3 : 11,
        [0.0, 0, s * 0.105],
      );
  }
}
function finish(m) {
  // Carry the base hull's aztec and grime through the squadron paint.
  m.republicRed = m.republicHull.copy();
  m.republicRed.name = 'NR_oxblood';
  const paint = m.republicRed.node_tree.nodes.get('Mix');
  paint.inputs.get('Factor').default_value = 0.993;
  paint.inputs.get('B').default_value = [1.32, 0.043, 0.023, 1];
  for (const mat of [m.republicHull, m.imperialHull, m.monCalHull, m.republicRed, m.imperialDark]) {
    const nodes = mat.node_tree.nodes,
      grime = nodes.get('Color Ramp').color_ramp;
    grime.elements[0].position = 0.38;
    grime.elements[0].color = mat === m.monCalHull ? [0.72, 0.707, 0.69, 1] : [0.455, 0.451, 0.449, 1];
    grime.elements[1].position = 0.604;
    nodes.get('Noise Texture').inputs.get('Scale').default_value = 2.09;
    nodes.get('Bump').inputs.get('Distance').default_value = 0.016;
  }
  for (const [mat, str] of [
    [m.hangarGlow, 3.18],
    [m.gravCollar, 2.61],
    [m.engineCyan, 4.72],
  ])
    mat.node_tree.nodes.get('Emission').inputs.get('Strength').default_value = str;
}
const box = (...a) => b.addBox(...a),
  slab = (x, y, z, w, l, h, m = 0, rot = null) => b.addBevelBox(x, y, z, w, l, h, 0.055, m, rot);
const cyl = (p, q, r, s, m, n = 24) => b.addCylinder(p, q, r, s, n, m);
const egg = (x, y, z, w, l, h, m = 7, rot = null, n = 24) => b.addEllipsoid(x, y, z, w, l, h, n, n / 2, m, rot);
const windowMat = () => (rnd() < 0.82 ? 4 : 9);
// Clockwise x,z sections seen from +Y. Widths and heights are half-extents.
function shell(stations, m = 0) {
  b.addRingLoft(
    stations.map(([y, w, h, z = 0, x = 0, c = 0.26]) =>
      [
        [-1 + c, 1],
        [1 - c, 1],
        [1, 1 - c],
        [1, c - 1],
        [1 - c, -1],
        [c - 1, -1],
        [-1, c - 1],
        [-1, 1 - c],
      ].map(([u, v]) => [x + w * u, y, z + h * v]),
    ),
    m,
  );
}
function drive(x, y, z, r, l) {
  const a = y + 0.45 * l;
  b.addEngineNozzle(x, a, z, r, l, 2, 1, 5, 48);
  for (let j = 0; j < 42; j++) {
    let u = (j * tau) / 42;
    box(x + r * 0.736 * cos(u), a - 0.272 * l, z + r * 0.736 * sin(u), 0.151 * r, 0.177 * l, 0.043 * r, 1, [
      0,
      -u,
      0,
    ]);
  }
  cyl([x, a - 0.121 * l, z], [x, a - 0.148 * l, z], 0.424 * r, 0.386 * r, 9, 48);
  for (let j = 0; j < 5; j++) {
    let t = a + l * (0.04 + 0.083 * j),
      R = r * (1.11 + 0.024 * j);
    cyl([x, t, z], [x, t + l * 0.038, z], R, R, j === 3 ? 0 : 1, 48);
  }
  for (let i = 0; i < 32; i++) {
    let u = (i * tau) / 32;
    box(x + r * cos(u), a - l * 0.24, z + r * sin(u), 0.081 * r, 0.22 * l, 0.077 * r, 2, [0, -u, 0]);
  }
}
// Recessed maintenance galleries: irregular equipment racks between continuous rails.
function gallery(a, d, w, v, height) {
  const k = (v - w) / (d - a),
    N = Math.ceil((d - a) * 2.8),
    step = (d - a) / N;
  for (const s of sides) {
    const rot = [0, 0, -s * Math.atan(k)];
    function rack(y, z, off, l, h, m, th = 0.065) {
      box(s * (w + k * (y - a) + off), y, z, th, l, h, m, rot);
    }
    for (const t of sides) rack((a + d) / 2, t * 0.87 * height, 0.04, d - a - 0.04, 0.05, 2, 0.14);
    for (let j = 0; j < N; j++) {
      let y = a + (j + 0.5) * step;
      rack(y, 0, 0.018, step * 0.91, height * 1.57, 1, 0.11);
      rack(y - step * 0.43, 0, 0.08, 0.024, height * 1.93, 0, 0.128);
      for (let row = -1; row <= 1; row++) {
        let z = row * height * 0.49;
        if (rnd() < 0.37) {
          for (let i = -2; i <= 2; i++)
            if (rnd() < 0.82) rack(y + i * 0.047, z, 0.08, 0.021, 0.011, windowMat(), 0.015);
        } else
          for (let i = -1; i <= 1; i++)
            rack(
              y + i * 0.087,
              z,
              0.08,
              0.073,
              height * (0.14 + rnd() * 0.32),
              rnd() < 0.6 ? 2 : 0,
              0.05 + rnd() * 0.093,
            );
      }
    }
  }
}
function mast(x, y, z, h) {
  for (let j = 0; j < 3; j++)
    cyl(
      [x, y, z + (h * j) / 3],
      [x, y, z + (h * (j + 1)) / 3],
      h * [0.095, 0.046, 0.017][j],
      h * [0.07, 0.035, 0.01][j],
      j === 1 ? 2 : 0,
      10,
    );
  box(x, y, z + h, 0.014, 0.014, 0.021, 10);
}
function island(y, z, w, l, h, n) {
  for (let j = 0; j < n; j++) {
    let Z = z + j * h,
      W = w * (1 - (0.57 * j) / n),
      L = l * (1 - (0.67 * j) / n);
    shell(
      [
        [y - L * 0.5, W * 0.41, h * 0.45, Z + h * 0.4],
        [y + L * 0.29, W * 0.47, h * 0.45, Z + h * 0.4],
        [y + L * 0.5, W * 0.29, h * 0.45, Z + h * 0.4],
      ],
      1,
    );
    shell(
      [
        [y - L * 0.51, W * 0.43, h * 0.16, Z + h * 0.85],
        [y + L * 0.3, W * 0.49, h * 0.16, Z + h * 0.85],
        [y + L * 0.51, W * 0.31, h * 0.16, Z + h * 0.85],
      ],
      0,
    );
    for (const s of sides) {
      galleryRail(s, y, L, W, Z, h);
      for (let i = 0; i < 9; i++)
        slab(
          s * W * 0.38,
          y + L * (rnd() * 0.64 - 0.4),
          Z + h,
          0.09,
          0.06 + rnd() * 0.14,
          0.025 + rnd() * 0.1,
          2,
        );
    }
    for (let i = -8; i <= 8; i++)
      if (rnd() > 0.24) box(i * W * 0.032, y + L * 0.5, Z + h * 0.51, 0.022, 0.014, 0.021, windowMat());
  }
}
function galleryRail(s, y, L, W, Z, h) {
  for (let i = 0; i < L * 11; i++) {
    let u = i / (L * 11),
      x = s * W * (0.411 + 0.06 * u),
      a = y + L * (0.78 * u - 0.5) + 0.02;
    if (i % 7 === 0) slab(x, a, Z + h * 0.36, 0.116, 0.063, h * 0.73, 2);
    else if (rnd() < 0.75) box(x, a, Z + h * 0.47, 0.022, 0.024, 0.015, windowMat());
  }
}
function command() {
  for (const s of sides) {
    service(0.414 * s, -5.871, 4.743, 0.366, 0.597);
    cyl([0.873 * s, -6.24, 4.493], [0.873 * s, -6.24, 4.73], 0.194, 0.126, 2, 16);
    egg(0.873 * s, -6.24, 4.728, 0.147, 0.147, 0.098, 11);
    for (let i = 0; i < 8; i++) {
      const a = s * (0.143 * i + 0.097);
      slab(0.911 * sin(a), -5.9 + 0.911 * cos(a), 4.65, 0.097, 0.326, 0.077, i === 5 ? 1 : 11, [0.0, 0, -a]);
    }
  }
  island(-5.36, 1.23, 4.67, 7.62, 0.34, 4);
  shell(
    [
      [-6.68, 0.67, 0.91, 3.32],
      [-5.49, 0.62, 0.91, 3.32],
      [-4.93, 0.4, 0.91, 3.32],
    ],
    0,
  );
  for (const s of sides)
    for (let i = 0; i < 5; i++)
      slab(s * 0.64, -6.48 + i * 0.189, 3.31, 0.12, 0.126, 1.49 - i * 0.12, i === 1 ? 3 : 1);
  const disk = (z, r, R, h, m) => cyl([0, -5.9, z], [0, -5.9, z + h], r, R, m, 96);
  disk(3.72, 0.77, 1.57, 0.32, 0);
  disk(4.04, 1.57, 1.68, 0.073, 2);
  disk(4.11, 1.61, 1.61, 0.19, 1);
  disk(4.29, 1.71, 1.68, 0.085, 0);
  disk(4.375, 1.68, 1.18, 0.178, 0);
  disk(4.553, 1.02, 0.96, 0.06, 1);
  disk(4.613, 0.96, 0.69, 0.126, 0);
  for (let i = 0; i < 168; i++) {
    let u = (i * tau) / 168,
      rot = [0, 0, u];
    const rim = (r, z, w, l, h, m) => box(r * cos(u), -5.9 + r * sin(u), z, w, l, h, m, rot);
    if (i % 7 === 0) rim(1.622, 4.2, 0.13, 0.074, 0.21, 2);
    else if (rnd() > 0.17) rim(1.611, 4.21, 0.014, 0.032, 0.022, windowMat());
    if (i % 3 === 0) rim(1.086, 4.578, 0.144, 0.093, 0.062, 2);
    if (i % 6 === 0) rim(0.71, 4.731, 0.13, 0.11, 0.087, 0);
  }
  for (let i = -3; i <= 3; i++) mast(0.157 * i, -6.14, 4.72, 0.24 + rnd() * 0.64);
  slab(0, -6.15, 5.01, 0.92, 0.053, 0.05, 2);
}
function airWing(x, y) {
  const z = -0.406;
  shell(
    [
      [y - 0.148, 0.04, 0.034, z, x],
      [y - 0.02, 0.033, 0.032, z, x],
      [y + 0.206, 0.013, 0.012, z, x],
    ],
    0,
  );
  egg(x, y + 0.011, z + 0.023, 0.024, 0.056, 0.029, 8);
  for (const s of sides) {
    box(x + s * 0.025, y + 0.071, z, 0.009, 0.122, 0.021, 3);
    for (const t of sides) {
      const tip = x + s * 0.192,
        Z = z + t * 0.052;
      box(x + s * 0.104, y - 0.085, z + t * 0.031, 0.19, 0.069, 0.009, 0, [0, -s * t * 0.249, 0]);
      box(x + s * 0.155, y - 0.084, z + t * 0.045, 0.024, 0.071, 0.012, 3, [0, -s * t * 0.249, 0]);
      cyl([tip, y - 0.128, Z], [tip, y + 0.11, Z], 0.007, 0.003, 2, 8);
      cyl(
        [x + s * 0.063, y - 0.177, z + t * 0.027],
        [x + s * 0.063, y - 0.024, z + t * 0.027],
        0.019,
        0.023,
        0,
        12,
      );
      cyl([x + s * 0.063, y - 0.08, z + t * 0.023], [x + s * 0.063, y - 0.08, -0.5], 0.005, 0.005, 2, 6);
    }
  }
}
function flightDeck() {
  slab(0, 8.88, -0.603, 3.84, 4.24, 0.206, 1);
  slab(0, 8.53, 0.661, 3.86, 3.34, 0.236, 0);
  for (const s of sides) {
    shell(
      [
        [6.76, 0.766, 1.02, 0, 2.563],
        [9.56, 0.515, 0.865, 0, 2.343],
        [10.433, 0.414, 0.715, 0, 2.228],
        [11, 0.269, 0.498, -0.105, 2.1],
      ].map(([y, w, h, z, x]) => [y, w, h, z, s * x]),
      0,
    );
    slab(s * 1.878, 8.8, 0, 0.208, 4.1, 1.19, 1);
    for (let i = 0; i < 3; i++) airWing(s * (0.47 + i * 0.496), 10.476 - i * 0.122);
    for (let j = 0; j < 15; j++) {
      let y = 7.16 + j * 0.256;
      for (const x of [0.271, 1.694]) box(s * x, y, -0.497, 0.021, j % 3 ? 0.18 : 0.086, 0.009, 4);
      box(s * 1.716, y, 0.14, 0.064, 0.139, 0.026, j % 4 ? 9 : 2);
      for (let i = 0; i < 4; i++)
        box(s * (0.46 + i * 0.327), y, -0.498, 0.309, 0.246, 0.005, rnd() < 0.33 ? 2 : 1);
    }
    for (let j = 0; j < 8; j++) {
      let y = 7.22 + j * 0.406;
      slab(s * 1.723, y, 0, 0.155, 0.123, 1.14, 2);
      slab(s * 1.51, y, 0.324, 0.644, 0.123, 0.105, 0, [0, s * 0.76, 0]);
      slab(s * 0.83, y, 0.502, 1.69, 0.132, 0.102, 1);
      box(s * 0.74, y, 0.442, 1.025, 0.052, 0.023, 4);
    }
    for (let i = 0; i < 16; i++) box(s * (0.1 + i * 0.109), 10.206, 0.63, 0.071, 0.025, 0.024, i % 5 ? 4 : 2);
    for (let i = 0; i < 4; i++) slab(s * 1.876, 10.43, 0.31 - i * 0.185, 0.178, 0.97, 0.102, i === 0 ? 3 : 2);
  }
  for (let i = -8; i <= 8; i++) box(0, 9 + i * 0.214, -0.497, 0.03, 0.121, 0.009, 9);
  slab(0, 7.025, 0, 3.5, 0.163, 1.06, 2);
  for (let i = -12; i <= 12; i++) box(i * 0.125, 7.11, 0, 0.033, 0.031, 0.26, i % 4 ? 1 : 4);
}
// Carrier shell: raised strakes over a continuous dark pressure hull, split at Y=0.
function carrier(a, d, w, v, H, K) {
  const at = (y, A, B) => A + ((B - A) * (y - a)) / (d - a),
    W = (y) => at(y, w, v),
    Z = (y) => at(y, H, K);
  shell(
    [a, d].map((y) => [y, W(y) - 0.21, 0.426, 0, 0, 0.055]),
    1,
  );
  gallery(a, d, w - 0.215, v - 0.215, 0.385);
  for (const t of sides) {
    function edge(y) {
      let z = Z(y),
        x = W(y);
      return [
        [-x, 0.345],
        [x, 0.345],
        [x, 0.513],
        [x * 0.45, z],
        [0 - x * 0.45, z],
        [-x, 0.513],
      ].map(([X, h]) => [X, y, t * h]);
    }
    b.addLoft(...[a, d].map((y) => (t > 0 ? edge(y).reverse() : edge(y))), 0);
    for (const s of sides) {
      for (let j = 0; j < 10; j++) {
        let u = j * 0.1 + 0.002,
          U = u + 0.096;
        for (let y = a; y < d - 0.12;) {
          let end = Math.min(d, y + 0.42 + rnd() * 1.55),
            h = 0.014 + rnd() * 0.039;
          const tile = (Y) =>
            [
              [u, -0.033],
              [U, -0.033],
              [U, h],
              [u, h],
            ].map(([f, r]) => [
              s * W(Y) * f,
              Y,
              t * (Z(Y) - (Math.max(0, f - 0.45) / 0.55) * (Z(Y) - 0.513) + r),
            ]);
          b.addLoft(
            ...[y + 0.009, end - 0.009].map((Y) => (s * t > 0 ? tile(Y).reverse() : tile(Y))),
            j === 6 && (y > 1 || y < -6) ? 3 : rnd() < 0.18 ? 11 : 0,
          );
          y = end;
        }
      }
    }
  }
  for (const s of sides)
    for (let j = 0; j < 52; j++) {
      let y = a + 0.19 + rnd() * (d - a - 0.38),
        x = s * W(y) * (0.32 + 0.085 * rnd());
      slab(
        x,
        y,
        Z(y) + 0.038,
        0.062 + rnd() * 0.21,
        0.084 + rnd() * 0.25,
        0.036 + rnd() * 0.119,
        rnd() < 0.5 ? 0 : 2,
      );
    }
}
function fracture() {
  for (let i = 0; i < 154; i++) {
    let x = rnd() * 8.63 - 4.315,
      z = (rnd() - 0.5) * (2.05 - 0.29 * Math.max(0, abs(x) - 1.98)),
      l = 0.21 + rnd() ** 2 * 1.3;
    const rot = [rnd() * 0.39 - 0.195, 0, rnd() * 0.32 - 0.16];
    box(x, 0.066, z, 0.216 + rnd() * 0.26, 0.19, 0.11 + rnd() * 0.192, i % 6 ? 1 : 6);
    box(x, l * 0.4, z, 0.039, l, 0.139, 2, rot);
    for (const s of sides) box(x, l * 0.4, z + s * 0.066, 0.127, l, 0.024, i % 17 ? 1 : 6, rot);
    if (i % 5 === 0) box(x, l * 0.23, z, 0.37, l * 0.75, 0.036, 0, rot);
  }
}
// Calamarian shell. Sample the same meridians for hull, raised mantles and inset light belts.
function tide(y) {
  const u = (y + 9.98) / 21.48,
    r = sqrt(Math.max(0.000001, 1 - ((y + 0.76) / 12.27) ** 2));
  return [
    r * (3.03 - 0.76 * u + 0.27 * cos(8 * u)),
    r * (1.99 - 0.44 * u + 0.13 * sin(9 * u)),
    0.18 * sin(6 * u),
  ];
}
function meridian(y, a) {
  const [w, h, z] = tide(y);
  return [w * sin(a), y, z + h * cos(a)];
}
function mantle(x, y, z, w, l, h, a, lit = true) {
  blisters++;
  const start = b.verts.length;
  const rot = [0, a, 0],
    off = (f) => [x + sin(a) * h * f, y, z + cos(a) * h * f];
  egg(...off(-0.12), w * 1.09, l * 1.04, h * 0.82, 7, rot);
  if (lit) {
    egg(...off(0.207), w, l, h * 0.44, 1, rot);
    const count = Math.ceil(44 * l);
    for (let j = 0; j < count; j++)
      if (j % 8 && rnd() > 0.51) {
        const u = (j * tau) / count,
          X = w * cos(u),
          Y = l * sin(u);
        egg(
          x + cos(a) * X + sin(a) * h * 0.22,
          y + Y,
          z - sin(a) * X + cos(a) * h * 0.22,
          0.009,
          0.022,
          0.008,
          windowMat(),
          rot,
          8,
        );
      }
  }
  egg(...off(0.396), w * 1.014, l * 1.011, h * 0.631, 7, rot, 32);
  // Lap-straked shield laminates follow the local ovoid instead of a planar decal.
  if (l > 0.74) {
    const skin = (u, v, d) => {
      const X = w * u,
        Z = h * (0.396 + 0.631 * sqrt(1 - u * u - v * v)) + d;
      return [x + X * cos(a) + Z * sin(a), y + v * l, z - X * sin(a) + Z * cos(a)];
    };
    for (const s of sides) {
      for (let j = 0; j < 11; j++) {
        let v = (j - 5) * 0.133,
          u = s * (0.532 - 0.32 * v * v);
        const section = (V) =>
          [
            [u - 0.106, -0.01],
            [u - 0.106, 0.01],
            [u + 0.106, 0.01],
            [u + 0.106, -0.01],
          ].map(([U, d]) => skin(U, V, d));
        b.addLoft(section(v - 0.059), section(v + 0.059), j % 5 === 1 ? 1 : 11);
      }
      for (let i = 0; i < 8; i++) {
        let v = -0.593 + i * 0.048;
        cyl(skin(s * 0.056, v, 0.001), skin(s * 0.294, v, 0.001), 0.012, 0.007, 2, 8);
      }
    }
  }
  // Sweep every shell and its inset windows together to preserve registration.
  for (let i = start; i < b.verts.length; i += 3) {
    let v = (b.verts[i + 1] - y) / l;
    b.verts[i] = x + (b.verts[i] - x) * (1 - 0.314 * v) + sin(a) * 0.075 * v * l;
    b.verts[i + 2] = z + (b.verts[i + 2] - z) * (1 - 0.297 * v);
  }
}
function cruiser() {
  const rings = [];
  for (let j = 0; j <= 108; j++) {
    const y = 11.5 - 21.48 * ((108 - j) / 108) ** 1.39;
    rings.push(Array.from({ length: 96 }, (_, i) => meridian(y, (i * tau) / 96)));
  }
  b.addRingLoft(rings, 7);
  for (const s of sides) {
    // Shoulder and keel belts break cadence as they converge toward the prow.
    for (let k = 0; k < 6; k++) {
      let y = -9 + rnd();
      while (y < 10.4) {
        let l = Math.min(0.294 + rnd() ** 2 * 1.687, (10.89 - y) / 2),
          w = l * (0.135 + rnd() * 0.252),
          a = s * (0.21 + k * 0.503 + 0.17 * (rnd() - 0.5) + 0.07 * cos(y));
        const p = meridian(y + l, a),
          [W, H] = tide(y + l),
          tilt = Math.atan2(H * sin(a), W * cos(a));
        mantle(...p, w, l, 0.39 * w + 0.029, tilt, l > 1.03);
        y += l * 2 + 0.14 + rnd() * 0.35;
      }
    }
    // Long swept shoulders and independent outboard engine lobes.
    egg(s * 3.25, -3.9, 0, 1.24, 5.86, 0.623, 7, [0, 0, s * 0.286], 56);
    egg(s * 4.579, -6.68, 0.05, 0.944, 3.96, 0.776, 7, [0, 0, s * 0.095], 48);
    mantle(s * 4.48, -6.16, 0.68, 0.58, 2.036, 0.316, 0);
    for (let j = 0; j < 5; j++)
      mantle(s * 5.194, -8.46 + j * 0.908, 0.38, 0.176, 0.397, 0.125, s * 0.711, false);
    // Hangar gill, roof and lower lip are two separate organic shells.
    egg(s * 2.68, 2.31, 0.334, 0.813, 2.814, 0.317, 7, [0, 0, s * 0.109], 48);
    egg(s * 2.68, 2.31, -0.277, 0.806, 2.797, 0.264, 7, [0, 0, s * 0.109], 48);
    egg(s * 2.776, 2.31, 0.036, 0.417, 2.494, 0.363, 1, [0, 0, s * 0.109], 40);
    for (let j = -12; j <= 12; j++) {
      let y = 2.31 + j * 0.124,
        x = s * (2.776 - 0.109 * (y - 2.31) + 0.417 * sqrt(1 - ((y - 2.31) / 2.494) ** 2));
      for (let t of sides) box(x, y, 0.034 + t * 0.085, 0.06, 0.093, 0.018, j % 4 ? 4 : 9, [0, 0, s * 0.109]);
      if (!(j % 4)) box(x, y, 0.035, 0.076, 0.049, 0.39, 2);
    }
    for (let j = 0; j < 3; j++) drive(s * (0.48 + 0.895 * j), -11.5, 0, 0.37, 1.94);
    drive(s * 0.89, -11.5, 0.847, 0.336, 1.91);
    egg(s * 4.87, -9.64, 0.05, 0.74, 1.27, 0.694, 7, null, 36);
    drive(s * 4.87, -11.5, 0.05, 0.526, 1.647);
    for (let j = 0; j < 3; j++)
      egg(s * (0.18 + j * 0.196), 10.69 - j * 0.193, 0.142, 0.173, 0.779, 0.188, 7, null, 32);
  }
  mantle(0.391, 2.236, 1.738, 0.794, 2.621, 0.406, 0.139);
  mantle(-0.741, -6.66, 1.548, 0.615, 2.156, 0.373, -0.268);
  mantle(0, -2.9, 1.967, 1.19, 2.51, 0.643, 0);
  mantle(0, -2.39, 2.514, 0.776, 1.297, 0.309, 0);
  mantle(0, 7.42, 1.103, 0.532, 1.689, 0.373, 0);
  for (let i = 0; i < b.verts.length; i += 3) {
    let q = Math.max(0, (b.verts[i + 1] + 9.98) / 21.48);
    b.verts[i] *= 1 - 0.352 * q ** 1.39;
    b.verts[i + 2] *= 1 - 0.32 * q ** 1.39;
  }
}
function stabilizer(t) {
  const section = (z, y, l, w) =>
    [
      [0, 0.5],
      [1, 0.35],
      [1, -0.4],
      [0.62, -0.5],
      [-0.62, -0.5],
      [-1, -0.4],
      [-1, 0.35],
    ].map(([u, v]) => [u * w, y + l * v, t * z]);
  const levels = [
    [0.65, -2.1, 5.55, 0.462],
    [1.63, -2.43, 3.85, 0.306],
    [3.51, -3.54, 1.964, 0.163],
    [3.86, -3.84, 1.284, 0.121],
    [4.23, -4.14, 0.651, 0.07],
  ];
  for (let j = 0; j < levels.length - 1; j++)
    b.addLoft(
      ...levels.slice(j, j + 2).map((p) => (t > 0 ? section(...p).reverse() : section(...p))),
      j === 2 ? 3 : 0,
    );
  for (const s of sides) {
    for (let j = 0; j < 13; j++) {
      let f = j / 13;
      const X = s * (0.304 - 0.143 * f),
        Y = -2.43 - f * 1.11,
        L = 3.85 - 1.88 * f,
        Z = t * (1.63 + 1.88 * f);
      for (let k = 0; k < 8; k++) {
        const y = Y + (k - 3.67) * L * 0.089;
        slab(X, y, Z + t * 0.065, 0.049, L * 0.081, 0.091, (j + k) % 7 === 0 ? 11 : 0);
        if (k === 0 || k === 6 || j % 4 === 0) {
          slab(X + 0.029 * s, y, Z, 0.047, 0.044, 0.147, 1);
          box(X + 0.052 * s, y, Z, 0.016, 0.031, 0.072, 11);
        }
      }
      slab(X, Y - 0.398 * L, Z, 0.106, 0.227, 0.131, j === 9 ? 3 : 11);
      for (let k = 0; k < 4; k++)
        box(X + 0.058 * s, Y - 0.398 * L - 0.077 + k * 0.051, Z, 0.033, 0.023, 0.099, 2);
      slab(
        s * (0.304 - 0.143 * f),
        -2.43 - f * 1.11,
        t * (1.63 + 1.88 * f),
        0.043,
        (3.85 - 1.88 * f) * 0.69,
        0.052,
        j === 10 ? 3 : 2,
      );
    }
    for (let i = 0; i < 4; i++)
      slab(s * 0.385, -3.42 + i * 0.57, t * 1.26, 0.14, 0.263, 1.09, 1, [-0.32 * t, 0, 0]);
  }
}
function frigate() {
  const ribs = [
    [-5.86, 1.483, 1.09],
    [-4.49, 1.743, 1.32],
    [-1.28, 1.41, 1.113],
    [1.05, 0.933, 0.795],
    [3.92, 1.232, 1.01],
    [5.97, 1.032, 0.821],
    [6.65, 0.671, 0.51],
  ];
  shell(
    ribs.map(([y, w]) => [y, w - 0.171, 0.295, 0, 0, 0.063]),
    1,
  );
  for (let i = 1; i < ribs.length; i++) {
    const [a, w, h] = ribs[i - 1],
      [d, v, H] = ribs[i];
    gallery(a, d, w - 0.171, v - 0.171, 0.278);
    for (let t of sides) {
      const layer = (f, off) => {
        let z = h + (H - h) * f;
        return [a + (d - a) * f, w + (v - w) * f + off, (z - 0.26) * 0.5, t * (z + 0.26) * 0.5, 0, 0.36];
      };
      shell([layer(0, 0), layer(1, 0)]);
      let N = Math.ceil((d - a) * 1.47);
      for (let j = 0; j < N; j++) {
        const plate = (f) => {
          let p = layer(f, 0.046);
          p[3] += t * 0.033;
          return p;
        };
        shell([plate((j + 0.025) / N), plate((j + 0.975) / N)], i === 5 && j === 0 ? 3 : rnd() < 0.35 ? 11 : 0);
      }
    }
  }
  for (let s of sides) {
    stabilizer(s);
    for (let j = 0; j < 7; j++) {
      service(s * 1.031, -5.222 + j * 0.444, 1.273, 0.496, 0.419);
      for (let i = 0; i < 8; i++)
        slab(s * (0.504 - 0.013 * i), -3.766 + j * 0.35, s * (1.079 + i * 0.093), 0.079, 0.185, 0.067, 2);
    }
    for (let j = 0; j < 6; j++) {
      let y = 1.21 + j * 0.712;
      service(s * 0.759, y, 0.785 + Math.min(2.72, y - 1.05) * 0.077, 0.231, 0.48);
    }
    shell(
      [
        [5.42, 0.278, 0.344, 0, s * 0.69],
        [6.78, 0.196, 0.231, 0, s * 0.57],
        [7.25, 0.093, 0.124, 0, s * 0.454],
      ],
      0,
    );
    for (let j = 0; j < 4; j++) slab(s * 0.589, 6.755 + j * 0.095, 0.177, 0.272, 0.045, 0.055, 2);
    for (const [y, h] of [
      [0.81, 0.89],
      [2.56, 0.96],
      [4.553, 1.01],
    ])
      b.addTurbolaserTurret(s * 0.49, y, h, 0.493, 0, 1, -s * 0.251, 2);
    for (let i = 0; i < 23; i++) slab(s * 0.663, -5.44 + i * 0.175, 1.21, 0.264, 0.114, 0.261, 2);
    cyl([s * 1.14, -6.52, 0], [s * 1.14, -4.057, 0], 0.68, 0.829, 0, 16);
    drive(s * 1.14, -7.25, 0, 0.513, 1.04);
  }
  drive(0, -7.25, 0, 0.439, 1.82);
  island(2.61, 0.987, 0.97, 2.046, 0.203, 2);
  mast(0, 2.33, 1.38, 0.52);
}
const results = [];
for (const [slug, name, len, macro] of [
  ['endurance', 'Endurance', 22, [[0.423, 15.64, 1.296], [0, 10.236, -0.107], 45]],
  ['mc80b', 'MC80B', 23, [[11.3, 6.03, 4.2], [2.15, 1.53, 0.42], 49]],
  ['assault_frigate', 'AssaultFrigate', 14.5, [[6.87, 7.14, 3.14], [0.44, 3.1, 0.85], 51]],
]) {
  if (params.ship && params.ship !== slug) continue;
  await ba.session.reset({ width: 1920, height: 1080 });
  blisters = 0;
  rnd = makeRng(34291);
  const m = createMaterialsV2();
  finish(m);
  const mats = [
    m.republicHull,
    m.imperialDark,
    m.heatMetal,
    m.republicRed,
    m.hangarGlow,
    m.engineCyan,
    m.moltenHull,
    m.monCalHull,
    m.tieSolar,
    m.gravCollar,
    m.engineXWing,
    m.imperialHull,
    m.blastWhite,
  ];
  const hero = 'Hero_' + name,
    col = D.collections.new(hero),
    root = D.objects.new(hero + '_Root', null);
  C.scene.collection.children.link(col);
  col.objects.link(root);
  let lo = Infinity,
    hi = -Infinity,
    faces = 0;
  async function part(suffix, build, parent = root, smooth = false) {
    b = new CADMeshBuilder(0.82);
    build();
    for (let i = 1; i < b.verts.length; i += 3) {
      lo = Math.min(lo, b.verts[i]);
      hi = Math.max(hi, b.verts[i]);
    }
    faces += b.faceSizes.length;
    const ob = await b.upload(hero + '_' + suffix, mats, col, { smooth });
    ob.parent = parent;
    return ob;
  }
  if (slug === 'endurance') {
    await part('Fore', () => {
      carrier(0, 7, 4.42, 3.363, 1.28, 1.031);
      flightDeck();
      outfitBay();
      city(0, 7, 4.42, 3.363, 1.28, 1.031);
      island(3.47, 1.103, 2.73, 4.64, 0.294, 3);
      island(3.06, 1.98, 1.26, 1.459, 0.279, 2);
      mast(0, 2.91, 2.53, 0.631);
      for (let s of sides)
        for (let j = 0; j < 4; j++)
          b.addTurbolaserTurret(s * 1.649, 1.231 + j * 1.615, 1.294 - j * 0.056, 0.416, 0, 1, -s * 0.316, 2);
    });
    const aft = await part('Aft', () => {
      carrier(-9.62, 0, 6.59, 4.42, 1.369, 1.28);
      command();
      towerArmor();
      city(-9.62, 0, 6.59, 4.42, 1.369, 1.28);
      for (let s of sides) for (let j = 0; j < 2; j++) drive(s * (1.154 + j * 2.292), -11, 0, 0.923, 1.81);
    });
    const torn = await part('InternalBreak', fracture, aft);
    torn.hide_render = true;
    torn.hide_viewport = true;
  } else await part('Hull', slug === 'mc80b' ? cruiser : frigate, root, slug === 'mc80b');
  C.view_layer.update();
  if (slug === 'mc80b' && blisters < 85) throw Error('blister budget');
  if (abs(hi - len / 2) > 0.0001 || abs(lo + len / 2) > 0.0001) throw Error(`${slug}: ${lo}..${hi}`);
  const file = `${V2_ASSETS}/asset_${slug}`;
  const view = (location, target, lens) => ({ location, target, lens });
  const views = [
    view([len * 1.04, len * 0.921, len * 0.449], [0, 0, 0.36], 42),
    view(...macro),
    view([len * 1.61, 0, len * 0.094], [0, 0, slug === 'endurance' ? 1.42 : 0], 46),
    view(
      [-len * 0.52, -len * (slug === 'assault_frigate' ? 1.77 : 1.23), len * 0.29],
      [0, -len * 0.24, 0.51],
      41,
    ),
  ];
  await ba.render.contact_sheet({
    path: file + '_check.png',
    preset: 'workbench',
    tile_width: 384,
    tile_height: 216,
    cols: 2,
    gutter: 0,
    label_position: 'none',
    views,
  });
  if (!params.preview) {
    bpy.ops.file.pack_all();
    await ba.session.save({ path: file + '.blend' });
    setupLookdevWorldAndLights(C.scene);
    C.scene.cycles.samples = 64;
    await ba.render.contact_sheet({
      path: file + '_lookdev.png',
      preset: 'scene',
      device: 'GPU',
      tile_width: 960,
      tile_height: 540,
      cols: 2,
      gutter: 0,
      label_position: 'none',
      views,
    });
    results.push({ file, faces, lo, hi, blisters });
  }
}
return results;
