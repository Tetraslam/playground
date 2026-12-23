// Film-grade v2 animated & rigged 3D hero ship builders for "ORINDA (12 ABY)"
import bpy from 'bpy';
import { MeshBuilder, makeRng } from '../mesh_builder.js';
import { buildExecutorSSD, buildDominionDreadnought, buildISD2, buildInterdictor418, buildTIEInterceptor181 } from '../ships_imperial.js';
import { buildMC80B, buildAssaultFrigate, buildXWing } from '../ships_republic.js';
import { setActionInterpolation } from './film_common.js';

export { buildExecutorSSD, buildDominionDreadnought, buildISD2, buildInterdictor418, buildTIEInterceptor181, buildMC80B, buildAssaultFrigate, buildXWing };

// ---------------------------------------------------------------------------
// 1. RIGGED T-65 X-WING v2 WITH ANIMATED S-FOILS (Locks 0° -> ±18° live!)
// ---------------------------------------------------------------------------
export async function buildXWingRigged(name, mats, collection, opts = {}) {
  const s = opts.scale || 1.0;
  const matList = [
    mats.xwingHull,    // 0: weathered off-white T-65 fuselage & S-foils
    mats.republicRed,  // 1: Rogue Squadron crimson stripes
    mats.imperialDark, // 2: engine nacelles, laser barrels, vents
    mats.cockpitGlass, // 3: glossy dark canopy glass
    mats.r2Blue,       // 4: R2 astromech dome
    mats.engineXWing,  // 5: blazing hot pink-crimson fusial thrust!
  ];

  // Root fuselage mesh (everything except the 4 hinged S-foils)
  const body = new MeshBuilder();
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
  body.addRingLoft([
    hexRing(-0.92 * s, 0.28 * s, 0.22 * s, 0.02 * s),
    hexRing(-0.30 * s, 0.27 * s, 0.21 * s, 0.02 * s),
    hexRing(0.18 * s, 0.23 * s, 0.18 * s, 0.01 * s),
    hexRing(0.95 * s, 0.14 * s, 0.11 * s, -0.02 * s),
    hexRing(1.48 * s, 0.065 * s, 0.055 * s, -0.04 * s),
  ], 0, true, true);
  body.addCylinder([0, 1.46 * s, -0.04 * s], [0, 1.68 * s, -0.05 * s], 0.055 * s, 0.014 * s, 8, 2);

  // Crimson Rogue Squadron nose stripes & dorsal chevron
  for (let side of [-1, 1]) {
    body.addBox(side * 0.145 * s, 0.72 * s, -0.01 * s, 0.03 * s, 0.90 * s, 0.075 * s, 1, [0, 0, side * 0.12]);
  }
  body.addBox(0, 0.56 * s, 0.145 * s, 0.15 * s, 0.34 * s, 0.025 * s, 1, [0.09, 0, 0]);
  // Proton torpedo launcher ports flanking lower nose
  for (let side of [-1, 1]) {
    body.addCylinder([side * 0.12 * s, 0.45 * s, -0.10 * s], [side * 0.12 * s, 0.62 * s, -0.10 * s], 0.032 * s, 0.028 * s, 8, 2);
  }
  // Faceted canopy + pilot helmet silhouette inside
  body.addBox(0, -0.02 * s, 0.24 * s, 0.28 * s, 0.62 * s, 0.16 * s, 3, [0.16, 0, 0]);
  body.addBox(0, -0.02 * s, 0.32 * s, 0.20 * s, 0.56 * s, 0.025 * s, 0, [0.16, 0, 0]);
  body.addBox(0, 0.26 * s, 0.21 * s, 0.29 * s, 0.06 * s, 0.15 * s, 0, [0.35, 0, 0]);
  // Aft dark recessed reactor/maintenance bulkhead plate between the 4 engines (eliminates flat grey hex cap!)
  body.addCylinder([0, -0.925 * s, 0.02 * s], [0, -0.955 * s, 0.02 * s], 0.21 * s, 0.19 * s, 8, 2);
  body.addBox(0, -0.95 * s, 0.02 * s, 0.36 * s, 0.04 * s, 0.10 * s, 2);
  body.addBox(0, -0.95 * s, 0.02 * s, 0.10 * s, 0.04 * s, 0.30 * s, 2);
  // Gleaming R2 astromech dome
  body.addCylinder([0, -0.44 * s, 0.18 * s], [0, -0.44 * s, 0.27 * s], 0.105 * s, 0.105 * s, 12, 0);
  body.addEllipsoid(0, -0.44 * s, 0.27 * s, 0.105 * s, 0.105 * s, 0.095 * s, 12, 8, 4);

  const root = await body.upload(name, matList, collection, false);

  // Build 4 hinged S-foil wing sub-objects (local origin = wing hinge at fuselage flank!)
  const foils = [];
  for (let side of [-1, 1]) {
    for (let vert of [-1, 1]) {
      const fmb = new MeshBuilder();
      const wingSpan = 1.20 * s;
      const t = 0.026 * s;
      const xOut = side * wingSpan;

      const botLoop = [
        [0, -0.84 * s, -t],
        [xOut, -0.76 * s, -t * 0.7],
        [xOut, -0.26 * s, -t * 0.7],
        [0, -0.10 * s, -t],
      ];
      const topLoop = [
        [0, -0.84 * s, t],
        [xOut, -0.76 * s, t * 0.7],
        [xOut, -0.26 * s, t * 0.7],
        [0, -0.10 * s, t],
      ];
      if (side < 0) { botLoop.reverse(); topLoop.reverse(); }
      fmb.addLoft(botLoop, topLoop, 0, true, true);

      // Crimson Rogue stripe
      const sBot = [
        [side * wingSpan * 0.34, -0.80 * s, -t * 1.16],
        [side * wingSpan * 0.56, -0.78 * s, -t * 1.16],
        [side * wingSpan * 0.56, -0.22 * s, -t * 1.16],
        [side * wingSpan * 0.34, -0.16 * s, -t * 1.16],
      ];
      const sTop = [
        [side * wingSpan * 0.34, -0.80 * s, t * 1.16],
        [side * wingSpan * 0.56, -0.78 * s, t * 1.16],
        [side * wingSpan * 0.56, -0.22 * s, t * 1.16],
        [side * wingSpan * 0.34, -0.16 * s, t * 1.16],
      ];
      if (side < 0) { sBot.reverse(); sTop.reverse(); }
      fmb.addLoft(sBot, sTop, 1, true, true);

      // Engine nacelle at wing root + blazing hot pink-crimson thruster + exhaust cone!
      const ex = side * 0.18 * s;
      const ez = vert * 0.095 * s;
      fmb.addCylinder([ex, -0.02 * s, ez], [ex, -0.44 * s, ez], 0.125 * s, 0.132 * s, 12, 0);
      fmb.addCylinder([ex, -0.44 * s, ez], [ex, -1.04 * s, ez], 0.115 * s, 0.095 * s, 12, 2);
      fmb.addCylinder([ex, -0.94 * s, ez], [ex, -1.07 * s, ez], 0.084 * s, 0.075 * s, 12, 5);
      // Subtle luminous tapered engine afterburner core cone
      fmb.addCylinder([ex, -1.06 * s, ez], [ex, -1.55 * s, ez], 0.062 * s, 0.012 * s, 10, 5);

      // Wingtip Taim & Bak KX9 laser cannon + flash suppressor
      const tx = side * (wingSpan + 0.02 * s);
      fmb.addCylinder([tx, -0.74 * s, 0], [tx, -0.22 * s, 0], 0.048 * s, 0.042 * s, 8, 2);
      fmb.addCylinder([tx, -0.22 * s, 0], [tx, 0.56 * s, 0], 0.024 * s, 0.018 * s, 8, 2);
      fmb.addBox(tx, 0.54 * s, 0, 0.068 * s, 0.14 * s, 0.026 * s, 2);

      const tag = `${side > 0 ? 'R' : 'L'}${vert > 0 ? 'T' : 'B'}`;
      const foilObj = await fmb.upload(`${name}_SFoil_${tag}`, matList, collection, false);
      foilObj.parent = root;
      foilObj.location = [side * 0.24 * s, 0, vert * 0.055 * s];
      foilObj.rotation_mode = 'XYZ';
      // sign for Y-axis rotation: +side*vert => negative Y rotates outer tip UP for +X and DOWN for -X?
      // Check: around +Y, (x, 0, z) -> (x*cos + z*sin, 0, -x*sin + z*cos). So for x>0 (+side), negative ry lifts z UP!
      const rotSign = -side * vert;
      foils.push({ obj: foilObj, rotSign });
    }
  }

  function setSfoilsDeg(deg) {
    const rad = deg * (Math.PI / 180);
    for (const f of foils) {
      f.obj.rotation_euler = [0, f.rotSign * rad, 0];
    }
  }

  function keySfoils(fClosed, fOpen, openDeg = 18.0) {
    const radOpen = openDeg * (Math.PI / 180);
    for (const f of foils) {
      f.obj.rotation_euler = [0, 0, 0];
      f.obj.keyframe_insert('rotation_euler', { index: 1, frame: fClosed });
      f.obj.rotation_euler = [0, f.rotSign * radOpen, 0];
      f.obj.keyframe_insert('rotation_euler', { index: 1, frame: fOpen });
      setActionInterpolation(f.obj, 'BEZIER');
    }
  }

  setSfoilsDeg(opts.initialAngleDeg ?? 18.0);
  return { root, foils, setSfoilsDeg, keySfoils };
}

// ---------------------------------------------------------------------------
// 2. FRACTURABLE ENDURANCE-CLASS FLEET CARRIER v2 (Intact -> Splits Live!)
// ---------------------------------------------------------------------------
export async function buildEnduranceFracturable(name, mats, collection, opts = {}) {
  const L = opts.length || 21.0;
  const W = L * 0.46;
  const H = L * 0.175;
  const s = L / 20.0;
  const rng = makeRng(opts.seed || 1040);

  const matList = [
    mats.republicHull,    // 0: New Republic titanium armor
    mats.imperialDark,    // 1: superstructure / ribs
    mats.windowsRepublic, // 2: viewport strips
    mats.engineCyan,      // 3: rear ion drives
    mats.hangarGlow,      // 4: open bow starfighter flight deck
    mats.moltenHull,      // 5: molten internal fracture bulkhead!
    mats.republicRed,     // 6: New Republic crimson hull stripe
  ];

  // Empty parent root so the whole carrier can fly smoothly while fore & aft split apart!
  const root = bpy.data.objects.new(name + '_Root', null);
  collection.objects.link(root);

  const yStern = -L * 0.48;
  const ySplit = L * 0.04;
  const yBow = L * 0.52;

  // --- AFT HALF (stern to midships split + circular command saucer bridge tower!) ---
  const aftMB = new MeshBuilder();
  aftMB.addStarWedge(yStern, ySplit, W * 0.96, W * 0.68, H * 0.42, H * 0.12, H * 0.34, H * 0.09, H * 0.78, H * 0.66, 0);
  for (let side of [-1, 1]) {
    aftMB.addBox(side * W * 0.34, yStern + L * 0.22, H * 0.46, 0.65 * s, L * 0.30, 0.16 * s, 6, [0, side * 0.28, -side * 0.12]);
    aftMB.addBox(side * W * 0.44, yStern + L * 0.24, H * 0.12, 0.15 * s, L * 0.38, H * 0.14, 2, [0, 0, -side * 0.12]);
  }
  aftMB.addStarWedge(yStern + L * 0.06, ySplit - L * 0.04, W * 0.50, W * 0.26, H * 0.96, H * 0.76, H * 0.80, H * 0.66, H * 0.46, H * 0.36, 1);
  // Lore-accurate Endurance aft bridge tower topped by CIRCULAR COMMAND SAUCER!
  const bY = yStern + L * 0.18;
  aftMB.addBox(0, bY, H * 1.48, W * 0.14, L * 0.11, H * 0.86, 0);
  aftMB.addBox(0, bY + L * 0.032, H * 1.48, W * 0.12, L * 0.05, H * 0.18, 2);
  aftMB.addCylinder([0, bY, H * 1.88], [0, bY, H * 2.12], W * 0.20, W * 0.16, 22, 0);
  aftMB.addCylinder([0, bY, H * 2.10], [0, bY, H * 2.24], W * 0.11, W * 0.06, 16, 1);
  // 4 Rear engines
  for (const [ex, ez, er] of [[-2.4, 0.2, 0.85], [-0.8, 0.2, 0.92], [0.8, 0.2, 0.92], [2.4, 0.2, 0.85]]) {
    aftMB.addCylinder([ex * s, yStern + 0.8 * s, ez * s], [ex * s, yStern - 0.5 * s, ez * s], er * 1.15 * s, er * 1.0 * s, 12, 1);
    aftMB.addCylinder([ex * s, yStern + 0.1 * s, ez * s], [ex * s, yStern - 0.42 * s, ez * s], er * 0.85 * s, er * 0.80 * s, 12, 3);
  }
  const aft = await aftMB.upload(name + '_Aft', matList, collection, false);
  aft.parent = root;

  // --- FORE HALF (midships split to wide open bow hangar bay + secondary forward tower!) ---
  const foreMB = new MeshBuilder();
  foreMB.addStarWedge(ySplit, yBow, W * 0.68, W * 0.20, H * 0.34, H * 0.09, H * 0.08, 0.0, H * 0.66, H * 0.30, 0);
  // Wide open bow flight-deck hangar bay (Endurance carries 4 starfighter wings!)
  foreMB.addBox(0, yBow - L * 0.07, H * 0.08, W * 0.18, L * 0.15, H * 0.22, 4);
  // Secondary forward command tower
  foreMB.addBox(0, ySplit + L * 0.16, H * 0.72, W * 0.10, L * 0.08, H * 0.56, 0);
  foreMB.addBox(0, ySplit + L * 0.18, H * 0.98, W * 0.16, L * 0.06, H * 0.22, 1);
  foreMB.addBox(0, ySplit + L * 0.20, H * 0.98, W * 0.13, L * 0.03, H * 0.09, 2);
  const fore = await foreMB.upload(name + '_Fore', matList, collection, false);
  fore.parent = root;

  // Separate molten fracture bulkheads — hidden while intact, revealed ONLY when hull snaps apart!
  const molMB = new MeshBuilder();
  for (let i = 0; i < 24; i++) {
    molMB.addBox((rng() * 2 - 1) * W * 0.26, ySplit + (rng() - 0.5) * 0.6 * s, (rng() * 2 - 1) * H * 0.22, (0.35 + rng() * 0.85) * s, 0.45 * s, (0.2 + rng() * 0.45) * s, rng() < 0.62 ? 5 : 1);
  }
  const molten = await molMB.upload(name + '_MoltenBreach', matList, collection, false);
  molten.parent = aft;
  molten.hide_render = true;
  molten.hide_viewport = true;

  // Animate clean breakup starting at fSplit -> drifting apart & canting violently through fEnd!
  function keyBreakup(fSplit, fEnd) {
    molten.hide_render = true;
    molten.hide_viewport = true;
    molten.keyframe_insert('hide_render', { frame: 1 });
    molten.keyframe_insert('hide_viewport', { frame: 1 });
    molten.hide_render = false;
    molten.hide_viewport = false;
    molten.keyframe_insert('hide_render', { frame: fSplit });
    molten.keyframe_insert('hide_viewport', { frame: fSplit });

    fore.location = [0, 0, 0];
    fore.rotation_euler = [0, 0, 0];
    aft.location = [0, 0, 0];
    aft.rotation_euler = [0, 0, 0];
    fore.keyframe_insert('location', { frame: fSplit });
    fore.keyframe_insert('rotation_euler', { frame: fSplit });
    aft.keyframe_insert('location', { frame: fSplit });
    aft.keyframe_insert('rotation_euler', { frame: fSplit });

    fore.location = [-1.4 * s, 3.8 * s, -1.6 * s];
    fore.rotation_euler = [-0.28, -0.34, 0.22];
    aft.location = [0.8 * s, -2.2 * s, 0.9 * s];
    aft.rotation_euler = [0.18, 0.24, -0.14];
    fore.keyframe_insert('location', { frame: fEnd });
    fore.keyframe_insert('rotation_euler', { frame: fEnd });
    aft.keyframe_insert('location', { frame: fEnd });
    aft.keyframe_insert('rotation_euler', { frame: fEnd });

    setActionInterpolation(fore, 'BEZIER');
    setActionInterpolation(aft, 'BEZIER');
  }

  return { root, fore, aft, molten, keyBreakup };
}

// ---------------------------------------------------------------------------
// 3. ANIMATED INTERDICTOR 418 (Pulsing / Collapsing Gravity-Well Field!)
// ---------------------------------------------------------------------------
export async function buildInterdictorAnimated(name, mats, collection, opts = {}) {
  const L = opts.length || 16.5;
  const s = L / 15.5;
  const propName = opts.fieldProp || 'interdictor_field';

  // Build hull without static field, then attach a separately animated field shell!
  const hull = await buildInterdictor418(name, mats, collection, { length: L, withField: false, seed: opts.seed || 4181 });

  // Build dynamic Fresnel gravity-well field material driven by keyed scene property `propName`!
  const D = bpy.data;
  const mat = D.materials.new(name + '_AnimGravField');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const mixSh = nt.nodes.new('ShaderNodeMixShader');
  const transp = nt.nodes.new('ShaderNodeBsdfTransparent');
  const em = nt.nodes.new('ShaderNodeEmission');
  em.inputs.get('Color').default_value = [0.18, 0.62, 1.0, 1.0];
  em.inputs.get('Strength').default_value = 7.5;

  const lw = nt.nodes.new('ShaderNodeLayerWeight');
  lw.inputs.get('Blend').default_value = 0.25;
  const pow = nt.nodes.new('ShaderNodeMath');
  pow.operation = 'POWER';
  pow.inputs[1].default_value = 2.8;
  nt.links.new(lw.outputs.get('Facing'), pow.inputs[0]);

  const attr = nt.nodes.new('ShaderNodeAttribute');
  attr.attribute_type = 'VIEW_LAYER';
  attr.attribute_name = propName;

  const mul1 = nt.nodes.new('ShaderNodeMath');
  mul1.operation = 'MULTIPLY';
  nt.links.new(pow.outputs.get('Value'), mul1.inputs[0]);
  nt.links.new(attr.outputs.get('Fac'), mul1.inputs[1]);

  const mul2 = nt.nodes.new('ShaderNodeMath');
  mul2.operation = 'MULTIPLY';
  mul2.inputs[1].default_value = 0.55;
  nt.links.new(mul1.outputs.get('Value'), mul2.inputs[0]);

  nt.links.new(mul2.outputs.get('Value'), mixSh.inputs.get('Fac'));
  nt.links.new(transp.outputs.get('BSDF'), mixSh.inputs[1]);
  nt.links.new(em.outputs.get('Emission'), mixSh.inputs[2]);
  nt.links.new(mixSh.outputs.get('Shader'), out.inputs.get('Surface'));

  // Build 4 shimmering field globes matching exact 2x2 Immobilizer 418 dome layout!
  const fmb = new MeshBuilder();
  const yStern = -L * 0.45;
  const domeR = 1.06 * s;
  for (const [dx, dy, dz] of [
    [-1.42 * s, yStern + L * 0.34, 0.08 * s],
    [ 1.42 * s, yStern + L * 0.34, 0.08 * s],
    [-1.12 * s, yStern + L * 0.56, 0.02 * s],
    [ 1.12 * s, yStern + L * 0.56, 0.02 * s],
  ]) {
    fmb.addEllipsoid(dx, dy, dz, domeR * 1.28, domeR * 1.28, domeR * 1.38, 22, 14, 0);
  }
  const fieldObj = await fmb.upload(name + '_FieldShell', [mat], collection, true);
  fieldObj.parent = hull;
  fieldObj.visible_shadow = false;

  return { hull, fieldObj, propName };
}
