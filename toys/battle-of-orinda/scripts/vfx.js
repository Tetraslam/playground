// Battle VFX: Turbolaser salvos, Ion beams, Proton torpedoes, Impact flares,
// and the catastrophic volumetric + debris detonation of the fleet carrier Endurance!
import bpy from 'bpy';
import { Vector } from 'mathutils';
import { MeshBuilder, makeRng } from './mesh_builder.js';

function makeVolumetricExplosionMat() {
  const D = bpy.data;
  const mat = D.materials.new('EnduranceExplosionVolume');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const vol = nt.nodes.new('ShaderNodeVolumePrincipled');
  vol.inputs.get('Color').default_value = [0.08, 0.06, 0.05, 1.0]; // dense dark blast soot
  vol.inputs.get('Anisotropy').default_value = 0.35;

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  // Object space centered at 0, radius ~ 1
  const dist = nt.nodes.new('ShaderNodeVectorMath');
  dist.operation = 'LENGTH';
  nt.links.new(tc.outputs.get('Object'), dist.inputs[0]);

  const noise = nt.nodes.new('ShaderNodeTexNoise');
  noise.inputs.get('Scale').default_value = 3.2;
  noise.inputs.get('Detail').default_value = 10.0;
  noise.inputs.get('Roughness').default_value = 0.65;
  noise.inputs.get('Distortion').default_value = 0.75;
  nt.links.new(tc.outputs.get('Object'), noise.inputs.get('Vector'));

  // Perturb radial distance with turbulent 3D billow noise
  const nOffset = nt.nodes.new('ShaderNodeMath');
  nOffset.operation = 'MULTIPLY_ADD';
  nOffset.inputs[1].default_value = 0.62;
  nOffset.inputs[2].default_value = -0.30;
  nt.links.new(noise.outputs.get('Fac'), nOffset.inputs[0]);

  const turbR = nt.nodes.new('ShaderNodeMath');
  turbR.operation = 'ADD';
  nt.links.new(dist.outputs.get('Value'), turbR.inputs[0]);
  nt.links.new(nOffset.outputs.get('Value'), turbR.inputs[1]);

  // Density falls off smoothly to 0 before bounding box boundary (r = 0.92)
  const densRamp = nt.nodes.new('ShaderNodeValToRGB');
  densRamp.color_ramp.elements[0].position = 0.15;
  densRamp.color_ramp.elements[0].color = [1.0, 1.0, 1.0, 1.0];
  const dMid = densRamp.color_ramp.elements.new(0.62);
  dMid.color = [0.55, 0.55, 0.55, 1.0];
  densRamp.color_ramp.elements[2].position = 0.92;
  densRamp.color_ramp.elements[2].color = [0.0, 0.0, 0.0, 1.0];
  nt.links.new(turbR.outputs.get('Value'), densRamp.inputs.get('Fac'));

  const densMul = nt.nodes.new('ShaderNodeMath');
  densMul.operation = 'MULTIPLY';
  densMul.inputs[1].default_value = 3.2;
  nt.links.new(densRamp.outputs.get('Color'), densMul.inputs[0]);
  nt.links.new(densMul.outputs.get('Value'), vol.inputs.get('Density'));

  // Fiery emission color ramp: white-hot core -> bright golden yellow -> roaring orange -> deep crimson -> dark soot
  const fireColor = nt.nodes.new('ShaderNodeValToRGB');
  fireColor.color_ramp.elements[0].position = 0.08;
  fireColor.color_ramp.elements[0].color = [1.0, 0.94, 0.72, 1.0];
  const f1 = fireColor.color_ramp.elements.new(0.26);
  f1.color = [1.0, 0.48, 0.08, 1.0];
  const f2 = fireColor.color_ramp.elements.new(0.46);
  f2.color = [0.85, 0.12, 0.015, 1.0];
  fireColor.color_ramp.elements[3].position = 0.64;
  fireColor.color_ramp.elements[3].color = [0.01, 0.003, 0.001, 1.0];
  nt.links.new(turbR.outputs.get('Value'), fireColor.inputs.get('Fac'));

  // Emission strength intense in center, dropping cleanly to dark charred smoke outside
  const fireStrRamp = nt.nodes.new('ShaderNodeValToRGB');
  fireStrRamp.color_ramp.elements[0].position = 0.08;
  fireStrRamp.color_ramp.elements[0].color = [1.0, 1.0, 1.0, 1.0];
  const s1 = fireStrRamp.color_ramp.elements.new(0.36);
  s1.color = [0.28, 0.28, 0.28, 1.0];
  fireStrRamp.color_ramp.elements[2].position = 0.60;
  fireStrRamp.color_ramp.elements[2].color = [0.0, 0.0, 0.0, 1.0];
  nt.links.new(turbR.outputs.get('Value'), fireStrRamp.inputs.get('Fac'));

  const strMul = nt.nodes.new('ShaderNodeMath');
  strMul.operation = 'MULTIPLY';
  strMul.inputs[1].default_value = 22.0;
  nt.links.new(fireStrRamp.outputs.get('Color'), strMul.inputs[0]);

  nt.links.new(fireColor.outputs.get('Color'), vol.inputs.get('Emission Color'));
  nt.links.new(strMul.outputs.get('Value'), vol.inputs.get('Emission Strength'));
  nt.links.new(vol.outputs.get('Volume'), out.inputs.get('Volume'));
  return mat;
}

function makeShockwaveRingMat() {
  const D = bpy.data;
  const mat = D.materials.new('EnduranceShockwaveRing');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const addSh = nt.nodes.new('ShaderNodeAddShader');
  const transp = nt.nodes.new('ShaderNodeBsdfTransparent');
  const em = nt.nodes.new('ShaderNodeEmission');

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const len = nt.nodes.new('ShaderNodeVectorMath');
  len.operation = 'LENGTH';
  nt.links.new(tc.outputs.get('Object'), len.inputs[0]);

  // Razor-thin delicate fiery plasma shockwave band between radius 0.80 and 0.96
  const ringRamp = nt.nodes.new('ShaderNodeValToRGB');
  ringRamp.color_ramp.elements[0].position = 0.76;
  ringRamp.color_ramp.elements[0].color = [0, 0, 0, 1];
  const peak = ringRamp.color_ramp.elements.new(0.90);
  peak.color = [1.0, 1.0, 1.0, 1];
  ringRamp.color_ramp.elements[2].position = 0.99;
  ringRamp.color_ramp.elements[2].color = [0, 0, 0, 1];
  nt.links.new(len.outputs.get('Value'), ringRamp.inputs.get('Fac'));

  const noise = nt.nodes.new('ShaderNodeTexNoise');
  noise.inputs.get('Scale').default_value = 9.0;
  noise.inputs.get('Detail').default_value = 8.0;
  nt.links.new(tc.outputs.get('Object'), noise.inputs.get('Vector'));

  const mul = nt.nodes.new('ShaderNodeMath');
  mul.operation = 'MULTIPLY';
  nt.links.new(ringRamp.outputs.get('Color'), mul.inputs[0]);
  nt.links.new(noise.outputs.get('Fac'), mul.inputs[1]);

  const str = nt.nodes.new('ShaderNodeMath');
  str.operation = 'MULTIPLY';
  str.inputs[1].default_value = 1.8;
  nt.links.new(mul.outputs.get('Value'), str.inputs[0]);

  em.inputs.get('Color').default_value = [1.0, 0.42, 0.12, 1.0];
  nt.links.new(str.outputs.get('Value'), em.inputs.get('Strength'));
  nt.links.new(transp.outputs.get('BSDF'), addSh.inputs[0]);
  nt.links.new(em.outputs.get('Emission'), addSh.inputs[1]);
  nt.links.new(addSh.outputs.get('Shader'), out.inputs.get('Surface'));
  return mat;
}

// Helper: add a clean tapered Star Wars energy bolt along segment [p0 -> p1]
function addBolt(mb, p0, p1, radius, matIdx) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  const q0 = [p0[0] + dx * 0.12, p0[1] + dy * 0.12, p0[2] + dz * 0.12];
  const q1 = [p0[0] + dx * 0.88, p0[1] + dy * 0.88, p0[2] + dz * 0.88];
  mb.addCylinder(p0, q0, radius * 0.25, radius, 8, matIdx, true, false);
  mb.addCylinder(q0, q1, radius, radius, 8, matIdx, false, false);
  mb.addCylinder(q1, p1, radius, radius * 0.22, 8, matIdx, false, true);
}

// Spawn a volley of spaced staggered bolts traveling from origin region toward target region
function addSalvo(mb, rng, origin, target, count, boltLen, radius, spreadOrigin, spreadTarget, matIdx) {
  for (let i = 0; i < count; i++) {
    const ox = origin[0] + (rng() - 0.5) * spreadOrigin;
    const oy = origin[1] + (rng() - 0.5) * spreadOrigin;
    const oz = origin[2] + (rng() - 0.5) * spreadOrigin * 0.5;
    const tx = target[0] + (rng() - 0.5) * spreadTarget;
    const ty = target[1] + (rng() - 0.5) * spreadTarget;
    const tz = target[2] + (rng() - 0.5) * spreadTarget * 0.5;
    const vx = tx - ox, vy = ty - oy, vz = tz - oz;
    const dist = Math.hypot(vx, vy, vz) || 1;
    const ux = vx / dist, uy = vy / dist, uz = vz / dist;
    const t = 0.06 + rng() * 0.84;
    const cx = ox + vx * t;
    const cy = oy + vy * t;
    const cz = oz + vz * t;
    const len = boltLen * (0.75 + rng() * 0.55);
    addBolt(
      mb,
      [cx - ux * len * 0.5, cy - uy * len * 0.5, cz - uz * len * 0.5],
      [cx + ux * len * 0.5, cy + uy * len * 0.5, cz + uz * len * 0.5],
      radius,
      matIdx,
    );
  }
}

export async function buildBattleVFX(collection, mats, anchors) {
  const D = bpy.data;
  const C = bpy.context;
  const rng = makeRng(12048);

  // =========================================================================
  // 1. Catastrophic Midships Detonation of Fleet Carrier Endurance!
  // =========================================================================
  const expPos = anchors.enduranceBlast;

  // Volumetric fireball + dark blast smoke cloud sphere (tighter so Reaper & Lusankya silhouettes stay clear!)
  bpy.ops.mesh.primitive_uv_sphere_add({ segments: 48, ring_count: 24, radius: 1.0, location: expPos });
  const volObj = C.active_object;
  volObj.name = 'Endurance_Volumetric_Blast';
  volObj.scale = [6.8, 6.2, 5.6];
  volObj.rotation_euler = [0.35, -0.25, 0.62];
  volObj.data.materials.append(makeVolumetricExplosionMat());
  collection.objects.link(volObj);
  if (C.scene.collection.objects.get(volObj.name)) C.scene.collection.objects.unlink(volObj);

  // Secondary smaller trailing deck detonation aft of main rupture
  bpy.ops.mesh.primitive_uv_sphere_add({ segments: 32, ring_count: 16, radius: 1.0, location: [expPos[0] - 4.0, expPos[1] + 2.2, expPos[2] + 1.4] });
  const volObj2 = C.active_object;
  volObj2.name = 'Endurance_Secondary_Blast';
  volObj2.scale = [3.5, 3.2, 3.0];
  volObj2.data.materials.append(volObj.data.materials[0]);
  collection.objects.link(volObj2);
  if (C.scene.collection.objects.get(volObj2.name)) C.scene.collection.objects.unlink(volObj2);

  // Expanding translucent fiery shockwave ring — oblique 3D perspective edge-on!
  bpy.ops.mesh.primitive_circle_add({ vertices: 64, radius: 1.0, fill_type: 'NGON', location: expPos });
  const ringObj = C.active_object;
  ringObj.name = 'Endurance_Shockwave_Ring';
  ringObj.scale = [13.5, 13.5, 1.0];
  ringObj.rotation_euler = [0.22, 0.36, -0.35];
  ringObj.visible_shadow = false;
  ringObj.data.materials.append(makeShockwaveRingMat());
  collection.objects.link(ringObj);
  if (C.scene.collection.objects.get(ringObj.name)) C.scene.collection.objects.unlink(ringObj);

  // Fiery dynamic orange-amber point lights inside the detonation (lights surrounding hulls!)
  const blastLightData = D.lights.new('Endurance_Blast_Light', 'POINT');
  blastLightData.energy = 26000.0;
  blastLightData.color = [1.0, 0.42, 0.08];
  blastLightData.shadow_soft_size = 3.2;
  const blastLight = D.objects.new('Endurance_Blast_Light', blastLightData);
  blastLight.location = [expPos[0] + 0.5, expPos[1] - 1.5, expPos[2] + 1.0];
  collection.objects.link(blastLight);

  // Tumbling hull debris + blinding incandescent plasma core + hot sparks
  const debrisMB = new MeshBuilder();
  const debrisMats = [mats.republicHull, mats.imperialDark, mats.moltenHull, mats.blastWhite, mats.blastOrange];
  // Irregular blazing central core blobs
  debrisMB.addEllipsoid(expPos[0], expPos[1], expPos[2], 2.4, 2.1, 1.9, 14, 10, 3);
  for (let i = 0; i < 8; i++) {
    const a = rng() * Math.PI * 2;
    const z = (rng() - 0.5) * 3.0;
    const r = 1.2 + rng() * 2.2;
    debrisMB.addEllipsoid(
      expPos[0] + Math.cos(a) * r,
      expPos[1] + Math.sin(a) * r,
      expPos[2] + z,
      0.8 + rng() * 1.1, 0.7 + rng() * 1.0, 0.7 + rng() * 0.9,
      10, 8, rng() < 0.45 ? 3 : 4,
    );
  }
  // 75 flying hull plates & glowing molten sparks bursting outward!
  for (let i = 0; i < 75; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const dist = 3.5 + Math.pow(rng(), 0.75) * 16.5;
    const px = expPos[0] + Math.sin(phi) * Math.cos(theta) * dist;
    const py = expPos[1] + Math.sin(phi) * Math.sin(theta) * dist;
    const pz = expPos[2] + Math.cos(phi) * dist;
    const isSpark = rng() < 0.42;
    if (isSpark) {
      debrisMB.addEllipsoid(px, py, pz, 0.14 + rng() * 0.22, 0.14 + rng() * 0.22, 0.14 + rng() * 0.22, 6, 4, rng() < 0.5 ? 3 : 4);
    } else {
      debrisMB.addBox(
        px, py, pz,
        0.35 + rng() * 1.4,
        0.25 + rng() * 1.6,
        0.08 + rng() * 0.35,
        rng() < 0.28 ? 2 : (rng() < 0.65 ? 0 : 1),
        [rng() * 6.28, rng() * 6.28, rng() * 6.28],
      );
    }
  }
  await debrisMB.upload('Endurance_Blast_Debris', debrisMats, collection, false);

  // =========================================================================
  // 2. Choreographed Capital Ship & Starfighter Weapons Fire!
  // =========================================================================
  const weaponsMB = new MeshBuilder();
  const weaponMats = [
    mats.laserGreen,  // 0: Imperial turbolasers & TIE Interceptor lasers
    mats.laserRed,    // 1: New Republic turbolasers & X-wing lasers
    mats.ionBlue,     // 2: Ion cannons & Rogue Squadron proton torpedoes!
    mats.blastWhite,  // 3: Impact flare white cores
    mats.blastOrange, // 4: Hull/shield impact orange bursts
  ];

  // --- Reaper <-> Lusankya Titanic Broadside Duel! (Sharp, disciplined ILM turbolaser volleys) ---
  // Imperial emerald-green heavy turbolaser volleys from Reaper into Lusankya
  addSalvo(weaponsMB, rng, anchors.reaperMid, anchors.lusankyaMid, 16, 6.2, 0.085, 22, 20, 0);
  addSalvo(weaponsMB, rng, anchors.reaperBow, anchors.enduranceBlast, 9, 5.4, 0.080, 10, 7, 0);
  // New Republic crimson-red turbolaser & electric blue ion broadsides from Lusankya back into Reaper!
  addSalvo(weaponsMB, rng, anchors.lusankyaMid, anchors.reaperMid, 14, 6.0, 0.085, 20, 22, 1);
  addSalvo(weaponsMB, rng, anchors.lusankyaMid, anchors.reaperBow, 6, 5.2, 0.095, 14, 12, 2);

  // --- Dominion & ISD-II Escorts hammering Endurance & Lusankya ---
  addSalvo(weaponsMB, rng, anchors.isd1, anchors.enduranceBlast, 7, 4.4, 0.072, 7, 7, 0);
  addSalvo(weaponsMB, rng, anchors.isd1, anchors.mc80b, 6, 4.6, 0.072, 7, 8, 0);
  addSalvo(weaponsMB, rng, anchors.dominion, anchors.lusankyaMid, 8, 6.8, 0.090, 12, 18, 0);
  addSalvo(weaponsMB, rng, anchors.isd3, anchors.lusankyaMid, 6, 5.4, 0.072, 7, 14, 0);

  // --- MC80B & Assault Frigate returning crimson turbolasers + ion bolts ---
  addSalvo(weaponsMB, rng, anchors.mc80b, anchors.isd1, 6, 4.4, 0.072, 6, 8, 1);
  addSalvo(weaponsMB, rng, anchors.mc80b, anchors.interdictor1, 5, 4.0, 0.078, 5, 5, 2);
  addSalvo(weaponsMB, rng, anchors.assaultFrigate, anchors.isd3, 5, 4.4, 0.068, 5, 8, 1);

  // --- HERO FOREGROUND ACTION: Rogue Squadron X-wings punching Interdictor #1! ---
  const domeTarget = anchors.interdictor1Dome;
  // Lead X-wing #1 firing twin crimson laser pairs + launching TWO glowing cyan proton torpedoes!
  const xw1 = anchors.xwing1;
  const xw2 = anchors.xwing2;
  const xw3 = anchors.xwing3;

  // Helper to place exact directed streaks from fighter toward target
  const shootDirected = (src, dst, fracStart, fracEnd, rad, matIdx, offset = [0, 0, 0]) => {
    const s0 = [src[0] + offset[0], src[1] + offset[1], src[2] + offset[2]];
    const d0 = [dst[0] + offset[0] * 0.2, dst[1] + offset[1] * 0.2, dst[2] + offset[2] * 0.2];
    const p0 = [
      s0[0] + (d0[0] - s0[0]) * fracStart,
      s0[1] + (d0[1] - s0[1]) * fracStart,
      s0[2] + (d0[2] - s0[2]) * fracStart,
    ];
    const p1 = [
      s0[0] + (d0[0] - s0[0]) * fracEnd,
      s0[1] + (d0[1] - s0[1]) * fracEnd,
      s0[2] + (d0[2] - s0[2]) * fracEnd,
    ];
    addBolt(weaponsMB, p0, p1, rad, matIdx);
  };

  // X-wing #1 blazing crimson wingtip laser bolts toward Interdictor #1
  shootDirected(xw1, domeTarget, 0.14, 0.26, 0.036, 1, [0.85, 0.35, 0.35]);
  shootDirected(xw1, domeTarget, 0.16, 0.28, 0.036, 1, [-0.85, 0.35, -0.35]);
  shootDirected(xw1, domeTarget, 0.50, 0.62, 0.042, 1, [0.45, 0.2, -0.3]);
  // X-wing #2 firing crimson lasers
  shootDirected(xw2, domeTarget, 0.20, 0.32, 0.036, 1, [-0.7, 0.25, 0.35]);
  shootDirected(xw2, domeTarget, 0.56, 0.68, 0.040, 1, [0.6, 0.25, -0.25]);
  // X-wing #3 firing crimson lasers
  shootDirected(xw3, domeTarget, 0.24, 0.38, 0.036, 1, [0.45, 0.2, 0.25]);

  // TWO GLOWING PROTON TORPEDOES arcing from Lead X-wing #1 into Interdictor #1's gravity-well dome!
  for (const [f, off] of [[0.40, [0.30, 0, -0.12]], [0.78, [-0.22, 0, 0.10]]]) {
    const px = xw1[0] + (domeTarget[0] - xw1[0]) * f + off[0];
    const py = xw1[1] + (domeTarget[1] - xw1[1]) * f + off[1];
    const pz = xw1[2] + (domeTarget[2] - xw1[2]) * f + off[2];
    // Crisp glowing white-blue torpedo head
    weaponsMB.addEllipsoid(px, py, pz, 0.15, 0.15, 0.15, 10, 8, 3);
    weaponsMB.addEllipsoid(px, py, pz, 0.22, 0.22, 0.22, 10, 8, 2);
    // Luminous cyan torpedo plasma wake tail
    shootDirected(xw1, domeTarget, Math.max(0.08, f - 0.12), f, 0.048, 2, off);
  }

  // Pursuing 181st TIE Interceptors slashing blazing EMERALD-GREEN laser bolts past foreground X-wings!
  shootDirected(anchors.tie1, xw1, 0.18, 0.44, 0.034, 0, [0.38, 0.15, 0.30]);
  shootDirected(anchors.tie1, xw1, 0.20, 0.46, 0.034, 0, [-0.38, 0.15, -0.30]);
  shootDirected(anchors.tie1, [xw1[0] + 3.2, xw1[1] + 5.0, xw1[2] + 0.8], 0.44, 0.76, 0.038, 0, [0.25, 0, 0.15]);
  shootDirected(anchors.tie2, xw3, 0.16, 0.38, 0.032, 0, [0.35, 0.15, -0.25]);
  shootDirected(anchors.tie2, xw3, 0.18, 0.40, 0.032, 0, [-0.35, 0.15, 0.25]);

  // --- Impact Shield/Hull Explosion Flares (100% surface-anchored via ship matrix_world — zero floating flares!) ---
  const impacts = [
    // Direct Rogue Squadron proton torpedo impact flare on Interdictor #1's forward gravity-well dome!
    { pos: anchors.impInt1, r: 0.70, color: [1.0, 0.52, 0.14], lightE: 620 },
    // Heavy green turbolaser impacts slamming Lusankya's dorsal armor!
    { pos: anchors.impLusankya1, r: 1.15, color: [1.0, 0.50, 0.12], lightE: 1800 },
    { pos: anchors.impLusankya2, r: 0.92, color: [0.35, 0.95, 0.35], lightE: 1200 },
    // New Republic red/ion impacts striking Reaper's forward & mid hull!
    { pos: anchors.impReaper1, r: 1.10, color: [1.0, 0.44, 0.10], lightE: 1800 },
    { pos: anchors.impReaper2, r: 0.85, color: [0.25, 0.72, 1.0], lightE: 1100 },
  ];
  for (let i = 0; i < impacts.length; i++) {
    const imp = impacts[i];
    const [ix, iy, iz] = imp.pos;
    // Clustered organic incandescent plasma puffs + tiny micro-sparks
    weaponsMB.addEllipsoid(ix, iy, iz, imp.r * 0.42, imp.r * 0.42, imp.r * 0.38, 10, 8, 3);
    for (let k = 0; k < 5; k++) {
      const ox = (rng() - 0.5) * imp.r * 0.85;
      const oy = (rng() - 0.5) * imp.r * 0.85;
      const oz = (rng() - 0.5) * imp.r * 0.65;
      const pr = imp.r * (0.28 + rng() * 0.34);
      weaponsMB.addEllipsoid(ix + ox, iy + oy, iz + oz, pr, pr, pr * 0.85, 8, 6, k < 2 ? 3 : 4);
    }
    for (let k = 0; k < 12; k++) {
      const a = rng() * Math.PI * 2, b = (rng() - 0.5) * Math.PI;
      const d = imp.r * (0.8 + rng() * 1.4);
      const sr = imp.r * (0.04 + rng() * 0.06);
      weaponsMB.addEllipsoid(
        ix + Math.cos(a) * Math.cos(b) * d,
        iy + Math.sin(a) * Math.cos(b) * d,
        iz + Math.sin(b) * d,
        sr, sr, sr, 6, 4, rng() < 0.4 ? 3 : 4,
      );
    }
    const ld = D.lights.new(`Impact_Light_${i}`, 'POINT');
    ld.energy = imp.lightE;
    ld.color = imp.color;
    ld.shadow_soft_size = imp.r;
    const lo = D.objects.new(`Impact_Light_${i}`, ld);
    lo.location = [ix, iy - imp.r * 0.8, iz + imp.r * 0.8];
    collection.objects.link(lo);
  }

  await weaponsMB.upload('Battle_Weapons_Fire', weaponMats, collection, false);
}
