// New Republic fleet procedural 3D ship builders (Battle of Orinda, 12 ABY)
// Local convention for every ship: +Y = bow (forward), +Z = dorsal (up), +X = starboard (right).
import { MeshBuilder, makeRng } from './mesh_builder.js';

// ---------------------------------------------------------------------------
// 1. MC80B Mon Calamari Star Cruiser (1,200 m — organic blistered ellipsoid!)
// ---------------------------------------------------------------------------
export async function buildMC80B(name, mats, collection, opts = {}) {
  const L = opts.length || 22.0;
  const W = L * 0.30;
  const H = L * 0.19;
  const rng = makeRng(opts.seed || 8080);

  const matList = [
    mats.monCalHull,      // 0: organic pearlescent taupe Mon Calamari hull
    mats.imperialDark,    // 1: recessed mechanical engine shrouds & dark crevices
    mats.windowsRepublic, // 2: warm Mon Calamari viewport bands
    mats.engineCyan,      // 3: clustered blue-white rear thruster banks
    mats.hangarGlow,      // 4: flank hangar bay interior glow
  ];

  const mb = new MeshBuilder();
  const s = L / 22.0;

  // Primary sleek organic elongated hydrodynamic hull (30x18 smooth ellipsoid)
  mb.addEllipsoid(0, 0, 0, W * 0.50, L * 0.50, H * 0.48, 28, 16, 0);

  // Subtle dorsal & ventral streamlined keel bulges
  mb.addEllipsoid(0, -L * 0.04, H * 0.24, W * 0.34, L * 0.40, H * 0.28, 22, 12, 0);
  mb.addEllipsoid(0, -L * 0.08, -H * 0.20, W * 0.30, L * 0.34, H * 0.25, 20, 12, 0);

  // Sweeping lateral Mon Calamari wing-nacelle pods (MC80B trademark silhouette!)
  for (let side of [-1, 1]) {
    // Flared organic lateral wing fairing
    mb.addEllipsoid(side * W * 0.56, -L * 0.14, -H * 0.02, W * 0.26, L * 0.24, H * 0.18, 18, 10, 0, [0, side * 0.12, -side * 0.18]);
    // Outer wingtip engine nacelle pod
    mb.addEllipsoid(side * W * 0.78, -L * 0.22, -H * 0.04, W * 0.12, L * 0.17, H * 0.14, 14, 10, 0);
    // Wingtip thruster bell
    mb.addCylinder([side * W * 0.78, -L * 0.34, -H * 0.04], [side * W * 0.78, -L * 0.41, -H * 0.04], 0.65 * s, 0.58 * s, 12, 1);
    mb.addCylinder([side * W * 0.78, -L * 0.37, -H * 0.04], [side * W * 0.78, -L * 0.405, -H * 0.04], 0.52 * s, 0.48 * s, 12, 3);

    // Flank hangar bay recessed glow
    mb.addBox(side * W * 0.47, L * 0.08, 0, 0.28 * s, 2.2 * s, 0.42 * s, 4);
  }

  // Dorsal amidships command bridge blister pod
  mb.addEllipsoid(0, -L * 0.04, H * 0.56, W * 0.15, L * 0.12, H * 0.18, 16, 10, 0);
  mb.addBox(0, L * 0.01, H * 0.58, W * 0.16, L * 0.05, H * 0.07, 2);

  // Forward bow sensor cluster blister
  mb.addEllipsoid(0, L * 0.44, 0, W * 0.14, L * 0.10, H * 0.16, 14, 10, 0);

  // 52 Organic Rounded Shield & Turbolaser Hull Blisters (signature Mon Cal texture!)
  for (let i = 0; i < 52; i++) {
    const u = (rng() * 2 - 1) * 0.78; // along Y
    const y = u * L * 0.46;
    const env = Math.sqrt(Math.max(0.08, 1.0 - u * u));
    const ang = rng() * Math.PI * 2;
    const x = Math.cos(ang) * W * 0.44 * env;
    const z = Math.sin(ang) * H * 0.43 * env;
    const rx = (0.45 + rng() * 0.85) * s;
    const ry = (0.85 + rng() * 2.10) * s;
    const rz = (0.35 + rng() * 0.68) * s;
    mb.addEllipsoid(x, y, z, rx, ry, rz, 12, 8, 0);
    // Occasional warm illuminated viewport stripe on larger blisters
    if (ry > 1.8 * s && Math.abs(Math.cos(ang)) > 0.4) {
      mb.addBox(x * 1.04, y, z, rx * 0.4, ry * 0.75, rz * 0.28, 2);
    }
  }

  // Clustered rear main thruster bank (8 glowing blue-white Mon Cal thrusters!)
  const rearY = -L * 0.46;
  const eng = [
    [-1.4, 0.55, 0.72], [0, 0.72, 0.84], [1.4, 0.55, 0.72],
    [-1.4, -0.55, 0.72], [0, -0.72, 0.84], [1.4, -0.55, 0.72],
    [-2.5, 0.0, 0.58], [2.5, 0.0, 0.58],
  ];
  for (const [ex, ez, er] of eng) {
    mb.addCylinder([ex * s, rearY + 1.2 * s, ez * s], [ex * s, rearY - 0.55 * s, ez * s], er * 1.15 * s, er * 1.02 * s, 12, 1);
    mb.addCylinder([ex * s, rearY + 0.1 * s, ez * s], [ex * s, rearY - 0.48 * s, ez * s], er * 0.85 * s, er * 0.80 * s, 12, 3);
  }

  return await mb.upload(name, matList, collection, true);
}

// ---------------------------------------------------------------------------
// 2. Endurance-class Fleet Carrier (1,040 m — BROKEN & EXPLODING MIDSHIPS!)
//    Lore: stout New Class faceted wedge, saucer-topped aft bridge + forward tower
// ---------------------------------------------------------------------------
export async function buildEnduranceCarrier(name, mats, collection, opts = {}) {
  const L = opts.length || 20.0;
  const W = L * 0.46;
  const H = L * 0.175;
  const rng = makeRng(opts.seed || 1040);

  const matList = [
    mats.republicHull,    // 0: New Republic warm-grey titanium armor
    mats.imperialDark,    // 1: scorched dark superstructure / structural ribs
    mats.windowsRepublic, // 2: failing viewport strips
    mats.engineCyan,      // 3: sputtering rear drives
    mats.hangarGlow,      // 4: open bow flight-deck hangar bay
    mats.moltenHull,      // 5: blinding molten ruptured armor edges!
    mats.republicRed,     // 6: New Republic crimson hull stripe markings
  ];

  const mb = new MeshBuilder();
  const s = L / 20.0;

  // --- AFT SECTION (stern to midships catastrophic breach, slightly canted) ---
  const yStern = -L * 0.48;
  const yBreachAft = -L * 0.03;
  mb.addStarWedge(yStern, yBreachAft, W * 0.96, W * 0.72, H * 0.42, H * 0.12, H * 0.36, H * 0.10, H * 0.78, H * 0.68, 0);
  // New Republic crimson livery stripes on flanks
  for (let side of [-1, 1]) {
    mb.addBox(side * W * 0.34, yStern + L * 0.20, H * 0.48, 0.65 * s, L * 0.28, 0.16 * s, 6, [0, side * 0.28, -side * 0.12]);
  }
  // Aft terraced flight-control superstructure
  mb.addStarWedge(yStern + L * 0.06, yBreachAft - L * 0.05, W * 0.50, W * 0.26, H * 0.96, H * 0.76, H * 0.82, H * 0.68, H * 0.46, H * 0.36, 1);

  // Lore-accurate Endurance aft bridge tower topped by a CIRCULAR COMMAND SAUCER!
  const bY = yStern + L * 0.17;
  mb.addBox(0, bY, H * 1.48, W * 0.14, L * 0.11, H * 0.85, 0);
  mb.addBox(0, bY + L * 0.03, H * 1.48, W * 0.11, L * 0.05, H * 0.18, 2);
  // Circular command saucer atop bridge!
  mb.addCylinder([0, bY, H * 1.88], [0, bY, H * 2.12], W * 0.19, W * 0.16, 20, 0);
  mb.addCylinder([0, bY, H * 2.10], [0, bY, H * 2.22], W * 0.11, W * 0.06, 16, 1);

  // Rear engine bank (2 dimmed/damaged, 2 still glowing)
  const aftEng = [[-2.4, 0.2, 0.85, 3], [-0.8, 0.2, 0.90, 1], [0.8, 0.2, 0.90, 3], [2.4, 0.2, 0.85, 3]];
  for (const [ex, ez, er, mIdx] of aftEng) {
    mb.addCylinder([ex * s, yStern + 0.8 * s, ez * s], [ex * s, yStern - 0.5 * s, ez * s], er * 1.15 * s, er * 1.0 * s, 12, 1);
    mb.addCylinder([ex * s, yStern + 0.1 * s, ez * s], [ex * s, yStern - 0.42 * s, ez * s], er * 0.85 * s, er * 0.80 * s, 12, mIdx);
  }

  // --- FORE SECTION (broken away & canted forward-down-left from blast!) ---
  const yBreachFore = L * 0.13;
  const yBow = L * 0.54;
  // Shifted slightly forward/down to show the hull literally snapping apart!
  mb.addStarWedge(yBreachFore, yBow, W * 0.64, W * 0.18, H * 0.24, H * 0.02, H * 0.02, -H * 0.10, H * 0.62, H * 0.28, 0);
  // Wide open bow starfighter flight-deck trench (Endurance holds 4 wings of fighters!)
  mb.addBox(0, yBow - L * 0.06, H * 0.02, W * 0.15, L * 0.14, H * 0.20, 4);
  // Secondary smaller forward bridge tower (lore detail from Cracken's Threat Dossier!)
  mb.addBox(0, yBreachFore + L * 0.14, H * 0.72, W * 0.10, L * 0.08, H * 0.54, 0, [0.16, 0.10, 0]);
  mb.addBox(0, yBreachFore + L * 0.16, H * 0.96, W * 0.16, L * 0.06, H * 0.22, 1, [0.16, 0.10, 0]);

  // --- Exposed Molten Internal Ribs & Fractured Hull Plates at the Breach! ---
  for (let i = 0; i < 28; i++) {
    const rx = (rng() * 2 - 1) * W * 0.34;
    const ry = yBreachAft + rng() * (yBreachFore - yBreachAft);
    const rz = (rng() * 2 - 1) * H * 0.38;
    const isMolten = rng() < 0.55;
    mb.addBox(
      rx, ry, rz,
      (0.35 + rng() * 1.1) * s,
      (0.60 + rng() * 1.6) * s,
      (0.25 + rng() * 0.7) * s,
      isMolten ? 5 : 1,
      [(rng() - 0.5) * 1.2, (rng() - 0.5) * 1.2, (rng() - 0.5) * 1.2],
    );
  }

  return await mb.upload(name, matList, collection, false);
}

// ---------------------------------------------------------------------------
// 3. New Republic Assault Frigate Mark I (700 m — slender finned Dreadnaught refit)
// ---------------------------------------------------------------------------
export async function buildAssaultFrigate(name, mats, collection, opts = {}) {
  const L = opts.length || 14.0;
  const W = L * 0.20;
  const H = L * 0.28;
  const s = L / 14.0;

  const matList = [mats.republicHull, mats.imperialDark, mats.windowsRepublic, mats.engineCyan, mats.republicRed];
  const mb = new MeshBuilder();

  // Slender elongated Dreadnaught-derived fuselage spine
  mb.addStarWedge(-L * 0.45, L * 0.52, W * 0.95, W * 0.22, 0.1 * s, 0, 0, 0, H * 0.44, H * 0.18, 0);
  // Iconic tall vertical dorsal & ventral stabilizer blades!
  mb.addBox(0, -L * 0.08, H * 0.42, W * 0.16, L * 0.52, H * 0.56, 0, [-0.14, 0, 0]);
  mb.addBox(0, -L * 0.12, -H * 0.44, W * 0.14, L * 0.46, H * 0.58, 0, [0.16, 0, 0]);
  // Crimson stripe along dorsal fin
  mb.addBox(0, -L * 0.08, H * 0.50, W * 0.18, L * 0.34, H * 0.12, 4, [-0.14, 0, 0]);
  // Forward sensor ridge & glowing flank windows
  mb.addBox(0, L * 0.26, H * 0.20, W * 0.36, L * 0.26, H * 0.16, 1);
  mb.addBox(0, L * 0.06, 0.05 * s, W * 0.92, L * 0.48, H * 0.06, 2);

  // 3 protruding rear engine pods
  const eng = [[-1.1, 0.0, 0.52], [0, 0.65, 0.58], [1.1, 0.0, 0.52]];
  for (const [ex, ez, er] of eng) {
    mb.addCylinder([ex * s, -L * 0.36, ez * s], [ex * s, -L * 0.52, ez * s], er * 1.1 * s, er * 0.95 * s, 10, 1);
    mb.addCylinder([ex * s, -L * 0.46, ez * s], [ex * s, -L * 0.515, ez * s], er * 0.82 * s, er * 0.78 * s, 10, 3);
  }

  return await mb.upload(name, matList, collection, false);
}

// ---------------------------------------------------------------------------
// 4. T-65 X-wing Starfighter (Rogue Squadron — hero foreground crispness!)
// ---------------------------------------------------------------------------
export async function buildXWing(name, mats, collection, opts = {}) {
  const s = opts.scale || 1.0; // ~2.55 units long at scale 1.0
  const matList = [
    mats.xwingHull,    // 0: weathered off-white T-65 fuselage & S-foils
    mats.republicRed,  // 1: Rogue Squadron crimson hull & wing stripes
    mats.imperialDark, // 2: engine nacelles, laser barrels, vents
    mats.cockpitGlass, // 3: dark faceted canopy glass
    mats.r2Blue,       // 4: R2 astromech dome
    mats.engineXWing,  // 5: blazing hot pink-crimson fusial thrust!
  ];

  const mb = new MeshBuilder();

  // --- Faceted Hexagonal Tapered Fuselage (+Y = nose tip, -Y = stern) ---
  function hexRing(y, rx, rz, zOff = 0) {
    return [
      [-rx * 0.65, y, zOff + rz],
      [rx * 0.65, y, zOff + rz],
      [rx, y, zOff + rz * 0.10],
      [rx * 0.72, y, zOff - rz],
      [-rx * 0.72, y, zOff - rz],
      [-rx, y, zOff + rz * 0.10],
    ];
  }
  const fuselageRings = [
    hexRing(-0.92 * s, 0.28 * s, 0.22 * s, 0.02 * s), // aft engine block
    hexRing(-0.30 * s, 0.27 * s, 0.21 * s, 0.02 * s), // behind cockpit
    hexRing(0.18 * s, 0.23 * s, 0.18 * s, 0.01 * s),  // front of cockpit
    hexRing(0.95 * s, 0.14 * s, 0.11 * s, -0.02 * s), // long needle nose
    hexRing(1.48 * s, 0.065 * s, 0.055 * s, -0.04 * s), // nose cone
  ];
  mb.addRingLoft(fuselageRings, 0, true, true);
  // Dark nose sensor tip needle
  mb.addCylinder([0, 1.46 * s, -0.04 * s], [0, 1.66 * s, -0.05 * s], 0.055 * s, 0.015 * s, 8, 2);

  // Crimson Rogue Squadron nose stripes on port & starboard nose flanks
  for (let side of [-1, 1]) {
    mb.addBox(side * 0.145 * s, 0.72 * s, -0.01 * s, 0.03 * s, 0.88 * s, 0.075 * s, 1, [0, 0, side * 0.12]);
  }
  // Crimson dorsal fuselage chevron
  mb.addBox(0, 0.56 * s, 0.145 * s, 0.15 * s, 0.34 * s, 0.025 * s, 1, [0.09, 0, 0]);

  // --- Faceted Sloped Cockpit Canopy ---
  mb.addBox(0, -0.02 * s, 0.24 * s, 0.28 * s, 0.62 * s, 0.16 * s, 3, [0.16, 0, 0]);
  // Canopy side/top structural frames
  mb.addBox(0, -0.02 * s, 0.32 * s, 0.20 * s, 0.56 * s, 0.025 * s, 0, [0.16, 0, 0]);
  mb.addBox(0, 0.26 * s, 0.21 * s, 0.29 * s, 0.06 * s, 0.15 * s, 0, [0.35, 0, 0]);

  // --- Gleaming R2 Astromech Droid Dome Behind Cockpit! ---
  mb.addCylinder([0, -0.44 * s, 0.18 * s], [0, -0.44 * s, 0.27 * s], 0.105 * s, 0.105 * s, 12, 0);
  mb.addEllipsoid(0, -0.44 * s, 0.27 * s, 0.105 * s, 0.105 * s, 0.095 * s, 12, 8, 4);

  // --- 4 Split S-Foils Locked in Iconic X-Attack Position (±18° authentic ILM dihedral!) ---
  const sfoilAngle = 18 * (Math.PI / 180);
  for (let side of [-1, 1]) {
    for (let vert of [-1, 1]) {
      const ang = side * vert * sfoilAngle;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      // Transform helper from local wing coords (wx >= 0 outward, wy along ship, wz thickness) to ship space
      const toShip = (wx, wy, wz) => {
        const sx0 = side * (0.24 * s + wx * ca - wz * sa);
        const sz0 = vert * 0.06 * s + (wx * sa + wz * ca) * (side * vert > 0 ? 1 : -1) * vert * side;
        // Cleaner exact rotation around Y axis!
        const ry = -side * vert * sfoilAngle;
        const rx = side * wx;
        const rz = wz;
        const px = side * 0.24 * s + rx * Math.cos(ry) + rz * Math.sin(ry);
        const pz = vert * 0.065 * s - rx * Math.sin(ry) + rz * Math.cos(ry);
        return [px, wy, pz];
      };

      const wingSpan = 1.18 * s;
      const t = 0.026 * s;
      // Tapered wing planform (wide root, narrower tip)
      const botLoop = [
        toShip(0.0, -0.84 * s, -t),
        toShip(wingSpan, -0.76 * s, -t * 0.7),
        toShip(wingSpan, -0.26 * s, -t * 0.7),
        toShip(0.0, -0.10 * s, -t),
      ];
      const topLoop = [
        toShip(0.0, -0.84 * s, t),
        toShip(wingSpan, -0.76 * s, t * 0.7),
        toShip(wingSpan, -0.26 * s, t * 0.7),
        toShip(0.0, -0.10 * s, t),
      ];
      if (side < 0) {
        botLoop.reverse();
        topLoop.reverse();
      }
      mb.addLoft(botLoop, topLoop, 0, true, true);

      // Rogue Squadron red stripe across mid-wing
      const sBot = [
        toShip(wingSpan * 0.34, -0.80 * s, -t * 1.15),
        toShip(wingSpan * 0.56, -0.78 * s, -t * 1.15),
        toShip(wingSpan * 0.56, -0.22 * s, -t * 1.15),
        toShip(wingSpan * 0.34, -0.16 * s, -t * 1.15),
      ];
      const sTop = [
        toShip(wingSpan * 0.34, -0.80 * s, t * 1.15),
        toShip(wingSpan * 0.56, -0.78 * s, t * 1.15),
        toShip(wingSpan * 0.56, -0.22 * s, t * 1.15),
        toShip(wingSpan * 0.34, -0.16 * s, t * 1.15),
      ];
      if (side < 0) {
        sBot.reverse();
        sTop.reverse();
      }
      mb.addLoft(sBot, sTop, 1, true, true);

      // Cylindrical engine nacelle at the wing root (intake + ribbed barrel + hot pink-crimson thruster!)
      const engPos = toShip(0.18 * s, 0, vert * 0.085 * s);
      const ex = engPos[0], ez = engPos[2];
      // Front intake cowling
      mb.addCylinder([ex, -0.02 * s, ez], [ex, -0.44 * s, ez], 0.125 * s, 0.132 * s, 12, 0);
      // Dark ribbed exhaust tube
      mb.addCylinder([ex, -0.44 * s, ez], [ex, -1.04 * s, ez], 0.115 * s, 0.095 * s, 12, 2);
      // Blazing hot pink-crimson X-wing fusial thrust glow!
      mb.addCylinder([ex, -0.94 * s, ez], [ex, -1.06 * s, ez], 0.082 * s, 0.075 * s, 12, 5);

      // Wingtip Taim & Bak KX9 Laser Cannon + Flash Suppressor!
      const tipPos = toShip(wingSpan + 0.02 * s, 0, 0);
      const tx = tipPos[0], tz = tipPos[2];
      // Cannon housing pod
      mb.addCylinder([tx, -0.74 * s, tz], [tx, -0.22 * s, tz], 0.048 * s, 0.042 * s, 8, 2);
      // Long sleek laser barrel extending forward
      mb.addCylinder([tx, -0.22 * s, tz], [tx, 0.54 * s, tz], 0.024 * s, 0.018 * s, 8, 2);
      // Iconic flared flash suppressor tip
      mb.addBox(tx, 0.52 * s, tz, 0.065 * s, 0.14 * s, 0.025 * s, 2);
    }
  }

  return await mb.upload(name, matList, collection, false);
}
