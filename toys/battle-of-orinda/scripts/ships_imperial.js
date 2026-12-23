// Imperial Remnant fleet procedural 3D ship builders (Battle of Orinda, 12 ABY)
// Local convention for every ship: +Y = bow (forward), +Z = dorsal (up), +X = starboard (right).
import { MeshBuilder, makeRng } from './mesh_builder.js';

// ---------------------------------------------------------------------------
// 1. Executor-class Star Dreadnought (Reaper / Lusankya — 19,000 m lore scale)
// ---------------------------------------------------------------------------
export async function buildExecutorSSD(name, mats, collection, opts = {}) {
  const L = opts.length || 115.0;
  const W = L * 0.335; // iconic 3:1 sleek spearhead dagger
  const H = L * 0.056;
  const isRepublic = !!opts.isRepublic;
  const rng = makeRng(opts.seed || (isRepublic ? 4401 : 1983));

  const matList = [
    isRepublic ? mats.republicHull : mats.reaperHull, // 0: primary arrowhead armor
    mats.imperialDark,                                 // 1: recessed city-sprawl / trench dark metal
    isRepublic ? mats.imperialHull : mats.imperialHull,// 2: lighter highlight superstructure blocks
    isRepublic ? mats.windowsRepublic : mats.windowsImperial, // 3: tiny lit viewport strips
    mats.engineCyan,                                   // 4: 13 blazing cyan ion thrusters
    mats.hangarGlow,                                   // 5: ventral / recessed bay lights
  ];

  const mb = new MeshBuilder();
  const yStern = -L * 0.50;
  const yNotch = -L * 0.28; // classic Executor lateral aft-wing chamfer indent
  const yBow = L * 0.50;

  // --- Primary Outer Arrowhead Hull (upper + lower beveled plates framing a dark waist trench) ---
  // Aft section (stern to lateral notch)
  mb.addStarWedge(
    yStern, yNotch,
    W * 0.62, W * 0.96,
    H * 0.28, H * 0.08,
    H * 0.32, H * 0.07,
    H * 0.52, H * 0.56,
    0,
  );
  // Forward main dagger section (notch to razor bow)
  mb.addStarWedge(
    yNotch, yBow,
    W * 1.00, W * 0.022,
    H * 0.32, H * 0.06,
    H * 0.03, H * 0.0,
    H * 0.56, H * 0.07,
    0,
  );

  // Dark recessed equatorial rim trench inset slightly along the dagger flanks
  mb.addStarWedge(
    yNotch + L * 0.01, yBow - L * 0.03,
    W * 0.94, W * 0.04,
    0, 0,
    0, 0,
    H * 0.14, H * 0.03,
    1,
  );

  // Illuminated window strips running along the port & starboard equatorial waist trenches
  for (let side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const t0 = 0.04 + (i / 14) * 0.86;
      const t1 = t0 + 0.045;
      const y0 = yNotch + (yBow - yNotch) * t0;
      const y1 = yNotch + (yBow - yNotch) * t1;
      const x0 = side * (W * 0.49 * (1 - t0) + W * 0.014 * t0);
      const x1 = side * (W * 0.49 * (1 - t1) + W * 0.014 * t1);
      const cx = (x0 + x1) * 0.5;
      const cy = (y0 + y1) * 0.5;
      const segLen = Math.hypot(x1 - x0, y1 - y0);
      const yaw = Math.atan2(x1 - x0, y1 - y0);
      mb.addBox(cx, cy, H * 0.02, 0.22, segLen * 0.85, H * 0.065, 3, [0, 0, -yaw]);
    }
  }

  // --- Secondary Raised Armor Wing Terraces (framing the sunken central city-sprawl!) ---
  for (let side of [-1, 1]) {
    const innerBack = side * W * 0.17;
    const outerBack = side * W * 0.43;
    const innerFront = side * W * 0.03;
    const outerFront = side * W * 0.09;
    const zB = H * 0.36;
    const zT = H * 0.52;
    const bot = [
      [innerBack, yNotch - L * 0.08, zB],
      [outerBack, yNotch, zB - H * 0.14],
      [outerFront, yBow - L * 0.12, H * 0.10],
      [innerFront, yBow - L * 0.12, H * 0.14],
    ];
    const top = [
      [innerBack, yNotch - L * 0.08, zT],
      [outerBack * 0.94, yNotch, zT - H * 0.14],
      [outerFront * 0.92, yBow - L * 0.14, H * 0.16],
      [innerFront, yBow - L * 0.14, H * 0.20],
    ];
    if (side < 0) {
      bot.reverse();
      top.reverse();
    }
    mb.addLoft(bot, top, 0, true, true);
  }

  // --- Iconic Sunken Central "City-Sprawl" Superstructure ---
  // Dark industrial bed along the central diamond spine
  const cityYBack = yStern + L * 0.05;
  const cityYMid = yNotch + L * 0.06;
  const cityYFront = yBow - L * 0.20;
  mb.addStarWedge(
    cityYBack, cityYFront,
    W * 0.42, W * 0.08,
    H * 0.50, H * 0.38,
    H * 0.20, H * 0.14,
    H * 0.26, H * 0.12,
    1,
  );

  // Stepped terraced citadels climbing toward the aft bridge
  const tiers = [
    { y0: -L * 0.41, y1: L * 0.24, w0: W * 0.32, w1: W * 0.06, z: H * 0.62, h: H * 0.26 },
    { y0: -L * 0.40, y1: L * 0.11, w0: W * 0.25, w1: W * 0.065, z: H * 0.84, h: H * 0.28 },
    { y0: -L * 0.38, y1: -L * 0.03, w0: W * 0.19, w1: W * 0.055, z: H * 1.08, h: H * 0.30 },
    { y0: -L * 0.35, y1: -L * 0.13, w0: W * 0.13, w1: W * 0.045, z: H * 1.32, h: H * 0.28 },
  ];
  for (let ti = 0; ti < tiers.length; ti++) {
    const t = tiers[ti];
    const matIdx = ti % 2 === 0 ? 1 : 2;
    mb.addStarWedge(t.y0, t.y1, t.w0, t.w1, t.z, t.z - t.h * 0.2, t.z - t.h * 0.35, t.z - t.h * 0.45, t.h, t.h * 0.55, matIdx);
    // Illuminated window bands hugging the flanks of every citadel tier
    for (let side of [-1, 1]) {
      const cy = (t.y0 + t.y1) * 0.5;
      const len = (t.y1 - t.y0) * 0.86;
      const wx = side * (t.w0 * 0.34 + t.w1 * 0.18);
      const yaw = side * Math.atan2((t.w0 - t.w1) * 0.48, t.y1 - t.y0);
      mb.addBox(wx, cy, t.z - t.h * 0.12, 0.24, len, t.h * 0.28, 3, [0, 0, yaw]);
    }
  }

  // Dense procedural ILM city-sprawl micro-greeble blocks (420+ blocks!)
  for (let i = 0; i < 420; i++) {
    const u = rng(); // 0 = stern, 1 = front of city
    const y = cityYBack + (cityYFront - cityYBack) * u;
    // Half-width of city envelope at y
    const maxW = W * (0.20 * (1 - u) + 0.03 * u);
    const x = (rng() * 2 - 1) * maxW;
    // Height profile climbs steeply toward stern + center spine
    const radial = 1.0 - Math.min(1.0, Math.abs(x) / Math.max(0.5, maxW));
    const baseZ = H * (0.30 + (1 - u) * 0.72 + radial * (1 - u) * 0.45);
    const sx = (0.45 + rng() * 1.9) * (L / 115);
    const sy = (0.70 + rng() * 3.2) * (L / 115);
    const sz = (0.35 + rng() * 1.65) * (L / 115) * (0.65 + (1 - u) * 0.7);
    const mPick = rng() < 0.58 ? 1 : (rng() < 0.82 ? 2 : 0);
    mb.addBox(x, y, baseZ + sz * 0.35, sx, sy, sz, mPick);
    // Add tiny lit window strip on larger towers
    if (sz > 1.05 * (L / 115) && rng() < 0.55) {
      mb.addBox(x, y, baseZ + sz * 0.48, sx * 1.04, sy * 0.78, sz * 0.22, 3);
    }
  }

  // Dorsal spine armor ribs & heavy turbolaser batteries along outer wing terraces
  for (let side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const u = 0.06 + (i / 16) * 0.78;
      const y = yNotch + (yBow - yNotch) * u;
      const halfW = W * 0.46 * (1 - u) + W * 0.03 * u;
      const x = side * halfW * 0.68;
      const z = H * (0.44 * (1 - u) + 0.14 * u);
      mb.addBox(x, y, z, 1.3 * (L / 115), 2.4 * (L / 115), 0.55 * (L / 115), 2);
      // Twin gun barrels
      mb.addBox(x + side * 0.2, y + 0.8 * (L / 115), z + 0.28 * (L / 115), 0.18 * (L / 115), 1.4 * (L / 115), 0.18 * (L / 115), 1);
    }
  }

  // --- Elevated Aft KDY Command Bridge Tower + Dual Deflector Shield Domes ---
  const bY = -L * 0.295;
  const bBaseZ = H * 1.44;
  // Swept armored neck
  mb.addBox(0, bY, bBaseZ + H * 0.48, W * 0.065, L * 0.036, H * 1.02, 1, [-0.14, 0, 0]);
  mb.addBox(0, bY + L * 0.008, bBaseZ + H * 0.42, W * 0.048, L * 0.025, H * 0.90, 2, [-0.14, 0, 0]);
  // Wide T-shaped bridge head
  const bHeadZ = bBaseZ + H * 1.06;
  mb.addBox(0, bY + L * 0.006, bHeadZ, W * 0.21, L * 0.034, H * 0.34, 2);
  mb.addBox(0, bY + L * 0.012, bHeadZ + H * 0.02, W * 0.18, L * 0.022, H * 0.12, 3); // bridge windows
  // Central tractor/comms crest
  mb.addBox(0, bY + L * 0.004, bHeadZ + H * 0.26, W * 0.036, L * 0.018, H * 0.24, 1);
  // Twin geodesic deflector shield domes on stalks!
  for (let side of [-1, 1]) {
    const dx = side * W * 0.068;
    mb.addCylinder([dx, bY + L * 0.006, bHeadZ + H * 0.15], [dx, bY + L * 0.006, bHeadZ + H * 0.32], 0.38 * (L / 115), 0.30 * (L / 115), 8, 1);
    mb.addEllipsoid(dx, bY + L * 0.006, bHeadZ + H * 0.44, 0.95 * (L / 115), 0.95 * (L / 115), 0.88 * (L / 115), 14, 10, 2);
  }

  // --- Ventral Keel & Hangar Bays ---
  mb.addStarWedge(
    yStern + L * 0.06, yBow - L * 0.25,
    W * 0.28, W * 0.05,
    -H * 0.44, -H * 0.30,
    -H * 0.18, -H * 0.10,
    H * 0.32, H * 0.12,
    1,
  );
  // Subtle recessed ventral hangar glow
  mb.addBox(0, -L * 0.04, -H * 0.56, W * 0.055, L * 0.055, H * 0.08, 5);

  // --- 13 Blazing Cyan-White Executor Engine Thruster Nozzles ---
  // Iconic layout: 3 outer port, 3 outer starboard, 7 staggered center bank
  const enginePositions = [
    // Center staggered cluster (7)
    [0, yStern - 0.3, H * 0.12, 1.55],
    [-2.8, yStern - 0.2, H * 0.16, 1.45],
    [2.8, yStern - 0.2, H * 0.16, 1.45],
    [-5.5, yStern + 0.1, H * 0.10, 1.38],
    [5.5, yStern + 0.1, H * 0.10, 1.38],
    [-1.6, yStern - 0.1, -H * 0.14, 1.32],
    [1.6, yStern - 0.1, -H * 0.14, 1.32],
    // Outer port cluster (3)
    [-9.2, yStern + 1.8, H * 0.06, 1.35],
    [-11.8, yStern + 3.0, H * 0.04, 1.25],
    [-10.4, yStern + 2.4, -H * 0.14, 1.15],
    // Outer starboard cluster (3)
    [9.2, yStern + 1.8, H * 0.06, 1.35],
    [11.8, yStern + 3.0, H * 0.04, 1.25],
    [10.4, yStern + 2.4, -H * 0.14, 1.15],
  ];
  const s = L / 115.0;
  for (const [ex, ey, ez, er] of enginePositions) {
    // Dark thruster shroud bell
    mb.addCylinder([ex * s, ey + 2.4 * s, ez], [ex * s, ey - 1.2 * s, ez], er * 1.15 * s, er * 1.02 * s, 14, 1, true, false);
    // Glowing cyan-white ion core
    mb.addCylinder([ex * s, ey + 0.4 * s, ez], [ex * s, ey - 0.9 * s, ez], er * 0.84 * s, er * 0.80 * s, 14, 4, true, true);
  }

  return await mb.upload(name, matList, collection, false);
}

// ---------------------------------------------------------------------------
// 2. Dominion (Admiral Rogriss's Star Dreadnought — Bellator-inspired wedge)
// ---------------------------------------------------------------------------
export async function buildDominionDreadnought(name, mats, collection, opts = {}) {
  const L = opts.length || 72.0;
  const W = L * 0.44;
  const H = L * 0.085;
  const rng = makeRng(opts.seed || 7712);

  const matList = [mats.reaperHull, mats.imperialDark, mats.imperialHull, mats.windowsImperial, mats.engineCyan];
  const mb = new MeshBuilder();
  const yStern = -L * 0.48;
  const yBow = L * 0.52;

  // Broad stepped Star Dreadnought arrowhead hull
  mb.addStarWedge(yStern, yBow, W, W * 0.035, H * 0.30, H * 0.05, H * 0.04, 0, H * 0.62, H * 0.10, 0);
  // Swept raised flanking wing-armor plates
  mb.addStarWedge(yStern + L * 0.06, yBow - L * 0.14, W * 0.78, W * 0.10, H * 0.62, H * 0.25, H * 0.18, H * 0.08, H * 0.32, H * 0.10, 0);
  // Central dark reactor ridge & terraced spine (Bellator signature!)
  mb.addStarWedge(yStern + L * 0.05, yBow - L * 0.22, W * 0.30, W * 0.06, H * 0.90, H * 0.74, H * 0.32, H * 0.22, H * 0.48, H * 0.16, 1);
  mb.addStarWedge(yStern + L * 0.08, yBow - L * 0.34, W * 0.20, W * 0.045, H * 1.24, H * 1.12, H * 0.55, H * 0.45, H * 0.42, H * 0.18, 2);

  // Superstructure greeble blocks
  for (let i = 0; i < 160; i++) {
    const u = rng();
    const y = yStern + L * 0.08 + u * L * 0.64;
    const maxW = W * (0.22 * (1 - u) + 0.03 * u);
    const x = (rng() * 2 - 1) * maxW;
    const z = H * (0.48 + (1 - u) * 0.68);
    mb.addBox(x, y, z, (0.5 + rng() * 1.4) * (L / 72), (0.8 + rng() * 2.4) * (L / 72), (0.4 + rng() * 1.1) * (L / 72), rng() < 0.6 ? 1 : 2);
  }

  // Wide low-slung armored dreadnought bridge tower + twin shield domes
  const bY = -L * 0.26;
  const bZ = H * 1.56;
  mb.addBox(0, bY, bZ, W * 0.10, L * 0.06, H * 0.88, 1);
  mb.addBox(0, bY + L * 0.008, bZ + H * 0.56, W * 0.26, L * 0.042, H * 0.36, 2);
  mb.addBox(0, bY + L * 0.015, bZ + H * 0.58, W * 0.22, L * 0.025, H * 0.12, 3);
  for (let side of [-1, 1]) {
    mb.addEllipsoid(side * W * 0.082, bY + L * 0.008, bZ + H * 0.90, 0.9 * (L / 72), 0.9 * (L / 72), 0.85 * (L / 72), 12, 8, 2);
  }

  // 8 Massive glowing cyan engines across stern
  const s = L / 72;
  const eng = [[-7.2, 0.2, 1.5], [-4.2, 0.3, 1.7], [-1.4, 0.4, 1.85], [1.4, 0.4, 1.85], [4.2, 0.3, 1.7], [7.2, 0.2, 1.5], [-2.8, -1.6, 1.35], [2.8, -1.6, 1.35]];
  for (const [ex, ez, er] of eng) {
    mb.addCylinder([ex * s, yStern + 1.8 * s, ez * s], [ex * s, yStern - 0.8 * s, ez * s], er * 1.15 * s, er * 1.02 * s, 12, 1);
    mb.addCylinder([ex * s, yStern + 0.3 * s, ez * s], [ex * s, yStern - 0.6 * s, ez * s], er * 0.85 * s, er * 0.80 * s, 12, 4);
  }

  return await mb.upload(name, matList, collection, false);
}

// ---------------------------------------------------------------------------
// 3. Imperial II-class Star Destroyer (1,600 m iconic KDY wedge)
// ---------------------------------------------------------------------------
export async function buildISD2(name, mats, collection, opts = {}) {
  const L = opts.length || 24.0;
  const W = L * 0.615; // true 1.63:1 ISD-II proportion!
  const H = L * 0.145;
  const rng = makeRng(opts.seed || 1600);

  const matList = [mats.imperialHull, mats.imperialDark, mats.windowsImperial, mats.engineCyan, mats.hangarGlow];
  const mb = new MeshBuilder();
  const yStern = -L * 0.44;
  const yBow = L * 0.56;

  // Main upper & lower triangular wedge hull separated by deep equatorial trench
  mb.addStarWedge(yStern, yBow, W, W * 0.03, H * 0.36, H * 0.06, H * 0.04, 0.02, H * 0.58, H * 0.08, 0);
  mb.addStarWedge(yStern, yBow, W * 0.99, W * 0.03, -H * 0.26, -H * 0.06, -H * 0.04, -0.02, H * 0.46, H * 0.07, 0);
  // Dark recessed equatorial trench inset
  mb.addStarWedge(yStern + L * 0.01, yBow - L * 0.02, W * 0.94, W * 0.035, 0, 0, 0, 0, H * 0.16, H * 0.035, 1);

  // Equatorial trench glowing window strips along both flanks
  for (let side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const t0 = 0.08 + (i / 8) * 0.78;
      const t1 = t0 + 0.065;
      const y0 = yStern + L * t0, y1 = yStern + L * t1;
      const x0 = side * (W * 0.475 * (1 - t0) + W * 0.015 * t0);
      const x1 = side * (W * 0.475 * (1 - t1) + W * 0.015 * t1);
      const yaw = Math.atan2(x1 - x0, y1 - y0);
      mb.addBox((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0, 0.14 * (L / 24), Math.hypot(x1 - x0, y1 - y0), H * 0.08, 2, [0, 0, -yaw]);
    }
  }

  // 3-tier stepped KDY superstructure pyramid
  mb.addStarWedge(yStern + L * 0.05, yBow - L * 0.28, W * 0.56, W * 0.08, H * 0.78, H * 0.58, H * 0.34, H * 0.24, H * 0.44, H * 0.14, 0);
  mb.addStarWedge(yStern + L * 0.08, yBow - L * 0.44, W * 0.36, W * 0.09, H * 1.18, H * 1.00, H * 0.68, H * 0.58, H * 0.40, H * 0.20, 0);
  mb.addStarWedge(yStern + L * 0.11, yBow - L * 0.58, W * 0.22, W * 0.09, H * 1.52, H * 1.40, H * 1.08, H * 1.00, H * 0.34, H * 0.22, 1);

  // Superstructure flank windows & greebles
  const s = L / 24.0;
  for (let side of [-1, 1]) {
    mb.addBox(side * W * 0.19, yStern + L * 0.28, H * 0.90, 0.12 * s, L * 0.38, H * 0.12, 2, [0, 0, side * 0.25]);
    mb.addBox(side * W * 0.12, yStern + L * 0.22, H * 1.28, 0.12 * s, L * 0.26, H * 0.12, 2, [0, 0, side * 0.22]);
    // 4 heavy octuple barbette turbolaser turrets per flank (ISD-II trademark!)
    for (let k = 0; k < 4; k++) {
      const ty = yStern + L * (0.14 + k * 0.085);
      const tx = side * (W * 0.24 - k * W * 0.03);
      const tz = H * (0.94 - k * 0.06);
      mb.addBox(tx, ty, tz, 0.72 * s, 0.95 * s, 0.45 * s, 1);
      mb.addCylinder([tx, ty + 0.35 * s, tz + 0.12 * s], [tx, ty + 1.15 * s, tz + 0.18 * s], 0.08 * s, 0.06 * s, 6, 1);
    }
  }

  // Procedural hull greebles on terraces
  for (let i = 0; i < 95; i++) {
    const u = rng();
    const y = yStern + L * 0.08 + u * L * 0.65;
    const maxW = W * (0.28 * (1 - u) + 0.04 * u);
    const x = (rng() * 2 - 1) * maxW;
    const z = H * (0.48 + (1 - u) * 0.60);
    mb.addBox(x, y, z, (0.25 + rng() * 0.75) * s, (0.4 + rng() * 1.2) * s, (0.2 + rng() * 0.55) * s, rng() < 0.5 ? 1 : 0);
  }

  // --- Iconic Tall Bridge Neck + Wide T-Bridge + Dual Deflector Shield Domes ---
  const bY = yStern + L * 0.20;
  const neckBot = H * 1.62;
  const neckTop = H * 2.52;
  // Tapered armored neck (beveled trapezoidal prism via starWedge instead of plain box!)
  mb.addStarWedge(bY - L * 0.055, bY + L * 0.055, W * 0.13, W * 0.075, (neckBot + neckTop) * 0.5, (neckBot + neckTop) * 0.48, (neckBot + neckTop) * 0.5, (neckBot + neckTop) * 0.48, neckTop - neckBot, (neckTop - neckBot) * 0.94, 0);
  // Dark mechanical side-neck trench & sensor ribs
  mb.addBox(0, bY - L * 0.005, (neckBot + neckTop) * 0.5, W * 0.115, L * 0.045, (neckTop - neckBot) * 0.82, 1);
  mb.addBox(0, bY + L * 0.035, (neckBot + neckTop) * 0.52, W * 0.055, L * 0.02, (neckTop - neckBot) * 0.76, 2);
  // Wide chamfered T-shaped bridge head (beveled flanks + dark mechanical underside!)
  const headZ = neckTop + H * 0.22;
  mb.addStarWedge(bY - L * 0.032, bY + L * 0.058, W * 0.35, W * 0.26, headZ, headZ - H * 0.04, headZ, headZ - H * 0.04, H * 0.46, H * 0.38, 0);
  mb.addBox(0, bY + L * 0.008, headZ - H * 0.18, W * 0.30, L * 0.055, H * 0.14, 1); // dark lower collar
  mb.addBox(0, bY + L * 0.042, headZ - H * 0.02, W * 0.25, L * 0.028, H * 0.12, 2); // glowing bridge slit
  // Central tractor/comms tower (ISD-II signature horizontal T-crest!)
  mb.addBox(0, bY + L * 0.01, headZ + H * 0.38, W * 0.060, L * 0.028, H * 0.40, 1);
  mb.addBox(0, bY + L * 0.01, headZ + H * 0.60, W * 0.125, L * 0.016, H * 0.08, 0);
  // Twin spherical geodesic shield generator domes on armored stalks
  for (let side of [-1, 1]) {
    const dx = side * W * 0.115;
    mb.addCylinder([dx, bY + L * 0.015, headZ + H * 0.20], [dx, bY + L * 0.015, headZ + H * 0.44], 0.26 * s, 0.20 * s, 8, 1);
    mb.addEllipsoid(dx, bY + L * 0.015, headZ + H * 0.60, 0.66 * s, 0.66 * s, 0.62 * s, 14, 10, 0);
    // Geodesic collar ring around each dome
    mb.addCylinder([dx, bY + L * 0.015, headZ + H * 0.56], [dx, bY + L * 0.015, headZ + H * 0.64], 0.69 * s, 0.69 * s, 12, 1);
  }

  // Ventral solar ionization reactor bulb + illuminated ventral hangar bay
  mb.addEllipsoid(0, yStern + L * 0.26, -H * 0.42, W * 0.10, W * 0.10, H * 0.32, 14, 8, 1);
  mb.addBox(0, yStern + L * 0.48, -H * 0.34, W * 0.09, L * 0.12, H * 0.12, 4);

  // Rear Engine Bank: 3 giant main KDY Destroyer-I ion nozzles + 4 secondary nozzles!
  const mainEng = [[-2.9, 0.15, 1.15], [0, 0.15, 1.25], [2.9, 0.15, 1.15]];
  for (const [ex, ez, er] of mainEng) {
    mb.addCylinder([ex * s, yStern + 0.9 * s, ez * s], [ex * s, yStern - 0.65 * s, ez * s], er * 1.12 * s, er * 0.98 * s, 14, 1);
    mb.addCylinder([ex * s, yStern + 0.15 * s, ez * s], [ex * s, yStern - 0.55 * s, ez * s], er * 0.85 * s, er * 0.82 * s, 14, 3);
  }
  const secEng = [[-1.5, 1.35, 0.52], [1.5, 1.35, 0.52], [-1.5, -1.05, 0.52], [1.5, -1.05, 0.52]];
  for (const [ex, ez, er] of secEng) {
    mb.addCylinder([ex * s, yStern + 0.6 * s, ez * s], [ex * s, yStern - 0.45 * s, ez * s], er * 1.1 * s, er * 0.98 * s, 10, 1);
    mb.addCylinder([ex * s, yStern + 0.1 * s, ez * s], [ex * s, yStern - 0.38 * s, ez * s], er * 0.82 * s, er * 0.80 * s, 10, 3);
  }

  return await mb.upload(name, matList, collection, false);
}

// ---------------------------------------------------------------------------
// 4. Immobilizer 418 Interdictor Cruiser (600 m — 4 giant gravity-well domes!)
// ---------------------------------------------------------------------------
export async function buildInterdictor418(name, mats, collection, opts = {}) {
  const L = opts.length || 15.5;
  const W = L * 0.54;
  const H = L * 0.15;
  const withField = !!opts.withField;
  const rng = makeRng(opts.seed || 418);

  const matList = [
    mats.imperialHull,    // 0: primary wedge hull
    mats.imperialDark,    // 1: superstructure / dome collars / dark plating
    mats.windowsImperial, // 2: tiny viewport strips
    mats.engineCyan,      // 3: 3 ion engines
    mats.gravCollar,      // 4: glowing cyan gravity-well projector emitter ring
    mats.gravField,       // 5: subtle translucent Fresnel gravity-well field halo
  ];

  const mb = new MeshBuilder();
  const s = L / 15.5;
  const yStern = -L * 0.45;
  const yBow = L * 0.55;

  // Vindicator-derived sharp wedge hull + equatorial trench
  mb.addStarWedge(yStern, yBow, W, W * 0.04, H * 0.34, H * 0.06, H * 0.04, 0.01, H * 0.52, H * 0.10, 0);
  mb.addStarWedge(yStern, yBow, W * 0.98, W * 0.04, -H * 0.24, -H * 0.05, -H * 0.04, -0.01, H * 0.44, H * 0.09, 0);
  mb.addStarWedge(yStern + L * 0.01, yBow - L * 0.02, W * 0.92, W * 0.045, 0, 0, 0, 0, H * 0.14, H * 0.03, 1);

  // Mid-aft terraced spine housing
  mb.addStarWedge(yStern + L * 0.06, yBow - L * 0.30, W * 0.48, W * 0.10, H * 0.72, H * 0.52, H * 0.28, H * 0.20, H * 0.38, H * 0.14, 0);

  // *** THE 4 UNMISTAKABLE GRAVITY-WELL PROJECTOR DOMES (2x2 lore-accurate Immobilizer 418 layout!) ***
  // Recessed cleanly halfway into the sloped armored wedge so they protrude both dorsally & ventrally!
  const domeR = 1.06 * s;
  const domeCoords = [
    [-1.42 * s, yStern + L * 0.34, 0.08 * s],
    [ 1.42 * s, yStern + L * 0.34, 0.08 * s],
    [-1.12 * s, yStern + L * 0.56, 0.02 * s],
    [ 1.12 * s, yStern + L * 0.56, 0.02 * s],
  ];
  for (const [dx, dy, dz] of domeCoords) {
    // Dark recessed projector gimbal collars (dorsal & ventral)
    mb.addCylinder([dx, dy, dz - domeR * 0.72], [dx, dy, dz + domeR * 0.72], domeR * 1.10, domeR * 1.08, 18, 1);
    // Glowing cyan emitter rings hugging dorsal & ventral hull apertures
    mb.addCylinder([dx, dy, dz + domeR * 0.52], [dx, dy, dz + domeR * 0.64], domeR * 1.05, domeR * 1.02, 18, 4);
    mb.addCylinder([dx, dy, dz - domeR * 0.64], [dx, dy, dz - domeR * 0.52], domeR * 1.02, domeR * 1.05, 18, 4);
    // Sleek recessed gravity-well projector sphere protruding above & below hull!
    mb.addEllipsoid(dx, dy, dz, domeR, domeR, domeR * 1.12, 20, 14, 0);
    // Subtle translucent interdiction field shimmer on hero interdictor
    if (withField) {
      mb.addEllipsoid(dx, dy, dz, domeR * 1.22, domeR * 1.22, domeR * 1.32, 20, 14, 5);
    }
  }

  // Compact aft bridge tower (shorter and stubbier than an ISD!)
  const bY = yStern + L * 0.18;
  mb.addBox(0, bY, H * 1.18, W * 0.13, L * 0.11, H * 0.72, 1, [-0.10, 0, 0]);
  mb.addBox(0, bY + L * 0.012, H * 1.62, W * 0.34, L * 0.09, H * 0.40, 0);
  mb.addBox(0, bY + L * 0.03, H * 1.60, W * 0.28, L * 0.04, H * 0.14, 2);
  // Sensor domes on bridge roof
  for (let side of [-1, 1]) {
    mb.addEllipsoid(side * W * 0.10, bY + L * 0.01, H * 1.92, 0.36 * s, 0.36 * s, 0.34 * s, 10, 8, 0);
  }

  // Micro-greebles along bow & aft decks
  for (let i = 0; i < 42; i++) {
    const u = rng();
    const y = yStern + L * 0.08 + u * L * 0.74;
    if (Math.abs(y - (yStern + L * 0.44)) < 1.8 * s) continue;
    const x = (rng() * 2 - 1) * W * 0.22 * (1 - u * 0.7);
    mb.addBox(x, y, H * (0.45 - u * 0.28), (0.2 + rng() * 0.5) * s, (0.35 + rng() * 0.8) * s, (0.18 + rng() * 0.35) * s, rng() < 0.5 ? 1 : 0);
  }

  // 3 main ion engines
  for (const [ex, er] of [[-1.6, 0.72], [0, 0.82], [1.6, 0.72]]) {
    mb.addCylinder([ex * s, yStern + 0.6 * s, 0.05 * s], [ex * s, yStern - 0.45 * s, 0.05 * s], er * 1.12 * s, er * 0.98 * s, 12, 1);
    mb.addCylinder([ex * s, yStern + 0.1 * s, 0.05 * s], [ex * s, yStern - 0.38 * s, 0.05 * s], er * 0.84 * s, er * 0.80 * s, 12, 3);
  }

  return await mb.upload(name, matList, collection, false);
}

// ---------------------------------------------------------------------------
// 5. 181st Imperial Fighter Group TIE/IN Interceptor (crimson bloodstripes!)
// ---------------------------------------------------------------------------
export async function buildTIEInterceptor181(name, mats, collection, opts = {}) {
  const s = opts.scale || 1.0; // ~2.2 units long at scale 1.0
  const matList = [
    mats.tieFrame,       // 0: light blue-grey cockpit & wing frame struts
    mats.tieSolar,       // 1: glossy pitch-black solar wing panels
    mats.cockpitGlass,   // 2: octagonal dark cockpit glass
    mats.bloodstripe181, // 3: iconic 181st Fighter Group crimson bloodstripes!
    mats.imperialDark,   // 4: laser cannons & structural ribs
    mats.engineCyan,     // 5: twin ion engine micro-vents
  ];

  const mb = new MeshBuilder();

  // Spherical central ball cockpit pod
  mb.addEllipsoid(0, 0, 0, 0.44 * s, 0.46 * s, 0.44 * s, 16, 12, 0);
  // Front octagonal viewport recess + dark glass
  mb.addCylinder([0, 0.34 * s, 0], [0, 0.48 * s, 0], 0.29 * s, 0.23 * s, 8, 0);
  mb.addCylinder([0, 0.39 * s, 0], [0, 0.50 * s, 0], 0.22 * s, 0.19 * s, 8, 2);
  // Top hatch detail
  mb.addCylinder([0, 0, 0.38 * s], [0, 0, 0.47 * s], 0.18 * s, 0.15 * s, 8, 4);
  // Twin rear glowing ion vents
  mb.addCylinder([-0.11 * s, -0.38 * s, 0], [-0.11 * s, -0.47 * s, 0], 0.06 * s, 0.05 * s, 8, 5);
  mb.addCylinder([0.11 * s, -0.38 * s, 0], [0.11 * s, -0.47 * s, 0], 0.06 * s, 0.05 * s, 8, 5);

  // Horizontal wing pylons extending to port & starboard
  mb.addCylinder([-1.08 * s, 0, 0], [1.08 * s, 0, 0], 0.12 * s, 0.12 * s, 8, 0);
  mb.addBox(0, 0, 0, 2.08 * s, 0.26 * s, 0.12 * s, 4);

  // Build both bent forward-swept dagger solar wing assemblies (left & right)
  for (let side of [-1, 1]) {
    const xBase = side * 1.06 * s;
    // Upper & lower bent dagger blades (inward angle toward center spine!)
    for (let vert of [-1, 1]) {
      const zMid = vert * 0.05 * s;
      const zTip = vert * 0.92 * s;
      const xTip = side * 0.66 * s; // bends sharply inward!
      const thick = 0.042 * s;

      // Dagger silhouette: aft corner -> mid-outer -> forward dagger tip -> inner V-notch!
      const pOuter = [
        [xBase, -0.82 * s, zMid],
        [xBase, 0.52 * s, zMid],
        [xTip, 1.52 * s, zTip],   // razor forward-swept dagger tip!
        [xTip, -0.78 * s, zTip],  // aft upper/lower corner
      ];
      // Offset slightly in X along surface normal for wing thickness
      const nx = side * thick;
      const nz = vert * thick * 0.45;
      const pInner = pOuter.map(([px, py, pz]) => [px - nx, py, pz - nz]);
      const pOut2 = pOuter.map(([px, py, pz]) => [px + nx, py, pz + nz]);

      // Outer structural frame
      if (side * vert > 0) {
        mb.addLoft(pInner, pOut2, 0, true, true);
      } else {
        mb.addLoft(pOut2, pInner, 0, true, true);
      }

      // Inset glossy black solar cell panel (slightly inset along Y/Z, protruding 0.008 beyond frame)
      const insetPanel = [
        [xBase + side * 0.012 * s, -0.70 * s, zMid + vert * 0.08 * s],
        [xBase + side * 0.012 * s, 0.44 * s, zMid + vert * 0.08 * s],
        [xTip + side * 0.012 * s, 1.32 * s, zTip - vert * 0.07 * s],
        [xTip + side * 0.012 * s, -0.66 * s, zTip - vert * 0.07 * s],
      ];
      const pInS = insetPanel.map(([px, py, pz]) => [px - nx * 1.18, py, pz - nz * 1.18]);
      const pOutS = insetPanel.map(([px, py, pz]) => [px + nx * 1.18, py, pz + nz * 1.18]);
      if (side * vert > 0) {
        mb.addLoft(pInS, pOutS, 1, true, true);
      } else {
        mb.addLoft(pOutS, pInS, 1, true, true);
      }

      // Iconic 181st Imperial Fighter Group CRIMSON BLOODSTRIPE across the dagger wing!
      const xm = (xBase * 0.45 + xTip * 0.55);
      const zm = (zMid * 0.45 + zTip * 0.55);
      const tiltX = -side * vert * 0.42;
      mb.addBox(xm, 0.15 * s, zm, 0.115 * s, 1.45 * s, 0.15 * s, 3, [0, tiltX, 0]);

      // Wingtip laser cannon barrel mounted at the forward dagger tip!
      mb.addCylinder([xTip, 1.25 * s, zTip], [xTip, 1.88 * s, zTip], 0.036 * s, 0.024 * s, 6, 4);
    }
  }

  return await mb.upload(name, matList, collection, false);
}
