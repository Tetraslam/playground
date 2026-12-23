// Real animated 3D VFX library for "ORINDA (12 ABY)"
// Moving turbolasers (with Cycles 3D motion blur!), hyperspace reversions & jumps,
// expanding volumetric Endurance detonation + shockwave + ballistic debris, proton torpedoes!
import bpy from 'bpy';
import { Vector } from 'mathutils';
import { MeshBuilder, makeRng } from '../mesh_builder.js';
import { aimShip, keyVisibility, setActionInterpolation } from './film_common.js';

// Shared tapered laser bolt mesh builder (local +Y = forward, centered at 0)
async function makeBoltProto(name, len, radius, mat, coll) {
  const mb = new MeshBuilder();
  const h = len * 0.5;
  mb.addCylinder([0, -h, 0], [0, -h * 0.72, 0], radius * 0.25, radius, 8, 0, true, false);
  mb.addCylinder([0, -h * 0.72, 0], [0, h * 0.72, 0], radius, radius, 8, 0, false, false);
  mb.addCylinder([0, h * 0.72, 0], [0, h, 0], radius, radius * 0.22, 8, 0, false, true);
  const ob = await mb.upload(name, [mat], coll, true);
  ob.hide_render = true;
  ob.hide_viewport = true;
  return ob;
}

// Spawn a real moving animated salvo of Star Wars turbolaser/ion/laser bolts!
// Bolts actually fly from origin -> target across frames so Cycles motion blur streaks them naturally!
export async function addAnimatedSalvo(coll, mat, cfg) {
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
    spreadOrigin = 16.0,
    spreadTarget = 14.0,
    seed = 101,
    impactMat = null,
    impactRadius = 0.85,
    impactLightColor = null,
  } = cfg;

  const rng = makeRng(seed);
  const proto = await makeBoltProto(`${prefix}_Proto`, boltLen, radius, mat, coll);

  let impProto = null;
  if (impactMat) {
    const imb = new MeshBuilder();
    imb.addEllipsoid(0, 0, 0, impactRadius, impactRadius, impactRadius, 10, 8, 0);
    impProto = await imb.upload(`${prefix}_ImpProto`, [impactMat], coll, true);
    impProto.hide_render = true;
    impProto.hide_viewport = true;
  }

  const created = [];
  for (let i = 0; i < count; i++) {
    const ox = origin[0] + (rng() - 0.5) * spreadOrigin;
    const oy = origin[1] + (rng() - 0.5) * spreadOrigin;
    const oz = origin[2] + (rng() - 0.5) * spreadOrigin * 0.5;
    const tx = target[0] + (rng() - 0.5) * spreadTarget;
    const ty = target[1] + (rng() - 0.5) * spreadTarget;
    const tz = target[2] + (rng() - 0.5) * spreadTarget * 0.5;

    const dir = [tx - ox, ty - oy, tz - oz];
    // Stagger launch across shot duration (some already mid-flight at frameStart!)
    const f0 = Math.round(frameStart - travelFrames * 0.6 + rng() * (frameEnd - frameStart + travelFrames * 0.4));
    const tf = Math.max(6, Math.round(travelFrames * (0.8 + rng() * 0.4)));
    const f1 = f0 + tf;
    if (f1 < frameStart || f0 > frameEnd) continue;

    const b = bpy.data.objects.new(`${prefix}_${i}`, proto.data);
    coll.objects.link(b);
    aimShip(b, [ox, oy, oz], dir, 0);
    b.keyframe_insert('location', { frame: f0 });
    b.location = [tx, ty, tz];
    b.keyframe_insert('location', { frame: f1 });
    setActionInterpolation(b, 'LINEAR');
    keyVisibility(b, Math.max(1, f0), f1 + 1);
    created.push(b);

    // Timed impact flash right when the bolt slams into the target!
    if (impProto && f1 >= frameStart && f1 <= frameEnd && rng() < 0.45) {
      const fl = bpy.data.objects.new(`${prefix}_Imp_${i}`, impProto.data);
      fl.location = [tx, ty, tz];
      coll.objects.link(fl);
      fl.scale = [0.25, 0.25, 0.25];
      fl.keyframe_insert('scale', { frame: f1 });
      fl.scale = [1.35, 1.35, 1.35];
      fl.keyframe_insert('scale', { frame: f1 + 2 });
      fl.scale = [0.1, 0.1, 0.1];
      fl.keyframe_insert('scale', { frame: f1 + 7 });
      setActionInterpolation(fl, 'LINEAR');
      keyVisibility(fl, f1, f1 + 8);
    }
  }
  return created;
}

// Animated Proton Torpedo Pair (glowing cyan-white torpedo heads + luminous wakes!)
export async function addAnimatedProtonTorpedo(coll, mats, cfg) {
  const { name = 'Torpedo', p0, p1, fLaunch, fHit, radius = 0.22 } = cfg;
  const mb = new MeshBuilder();
  mb.addEllipsoid(0, 0, 0, radius, radius * 1.4, radius, 12, 8, 0);
  mb.addCylinder([0, -radius * 1.0, 0], [0, -radius * 18.0, 0], radius * 0.55, radius * 0.08, 10, 1);
  const ob = await mb.upload(name, [mats.blastWhite, mats.ionBlue], coll, true);

  const dir = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  aimShip(ob, p0, dir, 0);
  ob.keyframe_insert('location', { frame: fLaunch });
  ob.location = p1;
  ob.keyframe_insert('location', { frame: fHit });
  setActionInterpolation(ob, 'LINEAR');
  keyVisibility(ob, fLaunch, fHit + 1);

  // Moving cyan point light attached to torpedo!
  const ld = bpy.data.lights.new(name + '_Light', 'POINT');
  ld.energy = 850.0;
  ld.color = [0.22, 0.72, 1.0];
  ld.shadow_soft_size = 0.4;
  const lo = bpy.data.objects.new(name + '_Light', ld);
  lo.parent = ob;
  coll.objects.link(lo);
  keyVisibility(lo, fLaunch, fHit + 1);

  return ob;
}

// ---------------------------------------------------------------------------
// ANIMATED HYPERSPACE REVERSION (Dominion & 6 Interdictors snapping in!)
// ---------------------------------------------------------------------------
export async function addHyperspaceReversion(coll, mats, shipObj, finalLoc, fwdVec, rollRad, revertFrame, opts = {}) {
  const streakLen = opts.streakLen || 140.0;
  const streakRad = opts.streakRad || 2.8;
  const flashScale = opts.flashScale || 18.0;
  const dir = Vector(fwdVec);
  dir.normalize();
  const startLoc = [
    finalLoc[0] - dir[0] * streakLen * 1.6,
    finalLoc[1] - dir[1] * streakLen * 1.6,
    finalLoc[2] - dir[2] * streakLen * 1.6,
  ];
  const driftEnd = [
    finalLoc[0] + dir[0] * (opts.postDrift || 14.0),
    finalLoc[1] + dir[1] * (opts.postDrift || 14.0),
    finalLoc[2] + dir[2] * (opts.postDrift || 14.0),
  ];

  // 1. Ship hull snaps out of elongated pseudomotion into sharp physical scale!
  aimShip(shipObj, startLoc, fwdVec, rollRad);
  shipObj.scale = [0.65, 7.5, 0.65];
  shipObj.keyframe_insert('location', { frame: revertFrame });
  shipObj.keyframe_insert('scale', { frame: revertFrame });

  shipObj.location = finalLoc;
  shipObj.scale = [1.0, 1.0, 1.0];
  shipObj.keyframe_insert('location', { frame: revertFrame + 5 });
  shipObj.keyframe_insert('scale', { frame: revertFrame + 5 });

  shipObj.location = driftEnd;
  shipObj.keyframe_insert('location', { frame: opts.frameEnd || 288 });
  setActionInterpolation(shipObj, 'BEZIER');
  keyVisibility(shipObj, revertFrame, null);

  // 2. Blinding Cyan-White Hyperspace Star-Streak Cone racing into reversion point!
  const smb = new MeshBuilder();
  smb.addCylinder([0, -streakLen * 1.1, 0], [0, streakLen * 0.25, 0], streakRad * 0.15, streakRad, 14, 0);
  smb.addEllipsoid(0, streakLen * 0.20, 0, streakRad * 1.35, streakRad * 2.2, streakRad * 1.35, 14, 10, 1);
  const streak = await smb.upload(shipObj.name + '_HyperStreak', [mats.ionBlue, mats.blastWhite], coll, true);
  aimShip(streak, startLoc, fwdVec, rollRad);
  streak.scale = [0.4, 1.8, 0.4];
  streak.keyframe_insert('location', { frame: Math.max(1, revertFrame - 5) });
  streak.keyframe_insert('scale', { frame: Math.max(1, revertFrame - 5) });

  streak.location = finalLoc;
  streak.scale = [1.5, 0.35, 1.5];
  streak.keyframe_insert('location', { frame: revertFrame + 3 });
  streak.keyframe_insert('scale', { frame: revertFrame + 3 });

  streak.scale = [0.05, 0.05, 0.05];
  streak.keyframe_insert('scale', { frame: revertFrame + 9 });
  setActionInterpolation(streak, 'LINEAR');
  keyVisibility(streak, Math.max(1, revertFrame - 5), revertFrame + 10);

  // 3. Brief Cherenkov Reversion Flash Point Light!
  const ld = bpy.data.lights.new(shipObj.name + '_HyperFlash', 'POINT');
  ld.color = [0.45, 0.82, 1.0];
  ld.shadow_soft_size = flashScale * 0.4;
  const lo = bpy.data.objects.new(shipObj.name + '_HyperFlash', ld);
  lo.location = finalLoc;
  coll.objects.link(lo);
  ld.energy = 0.0;
  ld.keyframe_insert('energy', { frame: Math.max(1, revertFrame - 1) });
  ld.energy = 42000.0 * (flashScale / 18.0);
  ld.keyframe_insert('energy', { frame: revertFrame + 2 });
  ld.energy = 0.0;
  ld.keyframe_insert('energy', { frame: revertFrame + 14 });
}

// ---------------------------------------------------------------------------
// ANIMATED HYPERSPACE JUMP (Lusankya & Rogue Squadron leaping to lightspeed!)
// ---------------------------------------------------------------------------
export async function addHyperspaceJump(coll, mats, shipObj, startLoc, fwdVec, rollRad, jumpFrame, opts = {}) {
  const dir = Vector(fwdVec);
  dir.normalize();
  const leapDist = opts.leapDist || 480.0;
  const preGlideStart = [
    startLoc[0] - dir[0] * (opts.preDrift || 18.0),
    startLoc[1] - dir[1] * (opts.preDrift || 18.0),
    startLoc[2] - dir[2] * (opts.preDrift || 18.0),
  ];
  const leapEnd = [
    startLoc[0] + dir[0] * leapDist,
    startLoc[1] + dir[1] * leapDist,
    startLoc[2] + dir[2] * leapDist,
  ];

  // Approach cleanly -> accelerate -> stretch instantaneously into pseudomotion -> vanish!
  aimShip(shipObj, preGlideStart, fwdVec, rollRad);
  shipObj.scale = [1.0, 1.0, 1.0];
  shipObj.keyframe_insert('location', { frame: 1 });
  shipObj.keyframe_insert('scale', { frame: 1 });

  shipObj.location = startLoc;
  shipObj.scale = [1.0, 1.0, 1.0];
  shipObj.keyframe_insert('location', { frame: jumpFrame });
  shipObj.keyframe_insert('scale', { frame: jumpFrame });

  // Slight dramatic compression/windup then violent stretch!
  shipObj.location = [startLoc[0] + dir[0] * 14, startLoc[1] + dir[1] * 14, startLoc[2] + dir[2] * 14];
  shipObj.scale = [0.85, 2.2, 0.85];
  shipObj.keyframe_insert('location', { frame: jumpFrame + 4 });
  shipObj.keyframe_insert('scale', { frame: jumpFrame + 4 });

  shipObj.location = leapEnd;
  shipObj.scale = [0.35, 16.0, 0.35];
  shipObj.keyframe_insert('location', { frame: jumpFrame + 11 });
  shipObj.keyframe_insert('scale', { frame: jumpFrame + 11 });
  setActionInterpolation(shipObj, 'LINEAR');
  keyVisibility(shipObj, 1, jumpFrame + 12);

  // Blinding blue-white hyperspace departure streak!
  const streakRad = opts.streakRad || 4.2;
  const smb = new MeshBuilder();
  smb.addCylinder([0, -25, 0], [0, 260, 0], streakRad, streakRad * 0.12, 14, 0);
  smb.addEllipsoid(0, 0, 0, streakRad * 1.8, streakRad * 2.4, streakRad * 1.8, 14, 10, 1);
  const streak = await smb.upload(shipObj.name + '_JumpStreak', [mats.ionBlue, mats.blastWhite], coll, true);
  aimShip(streak, startLoc, fwdVec, rollRad);
  streak.scale = [0.2, 0.1, 0.2];
  streak.keyframe_insert('scale', { frame: jumpFrame + 2 });
  streak.scale = [1.6, 1.4, 1.6];
  streak.keyframe_insert('scale', { frame: jumpFrame + 7 });
  streak.scale = [0.05, 2.2, 0.05];
  streak.keyframe_insert('scale', { frame: jumpFrame + 15 });
  setActionInterpolation(streak, 'LINEAR');
  keyVisibility(streak, jumpFrame + 2, jumpFrame + 16);
}

// ---------------------------------------------------------------------------
// ANIMATED VOLUMETRIC EXPLOSION + OBLIQUE SHOCKWAVE + BALLISTIC FLYING DEBRIS!
// ---------------------------------------------------------------------------
function makeVolumetricFireMat(name, isElectricCyan = false) {
  const D = bpy.data;
  const mat = D.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const vol = nt.nodes.new('ShaderNodeVolumePrincipled');
  vol.inputs.get('Color').default_value = [0.07, 0.055, 0.045, 1.0];
  vol.inputs.get('Anisotropy').default_value = 0.35;

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const dist = nt.nodes.new('ShaderNodeVectorMath');
  dist.operation = 'LENGTH';
  nt.links.new(tc.outputs.get('Object'), dist.inputs[0]);

  const noise = nt.nodes.new('ShaderNodeTexNoise');
  noise.inputs.get('Scale').default_value = 3.2;
  noise.inputs.get('Detail').default_value = 9.0;
  noise.inputs.get('Roughness').default_value = 0.65;
  noise.inputs.get('Distortion').default_value = 0.72;
  nt.links.new(tc.outputs.get('Object'), noise.inputs.get('Vector'));

  const nOffset = nt.nodes.new('ShaderNodeMath');
  nOffset.operation = 'MULTIPLY_ADD';
  nOffset.inputs[1].default_value = 0.62;
  nOffset.inputs[2].default_value = -0.30;
  nt.links.new(noise.outputs.get('Fac'), nOffset.inputs[0]);

  const turbR = nt.nodes.new('ShaderNodeMath');
  turbR.operation = 'ADD';
  nt.links.new(dist.outputs.get('Value'), turbR.inputs[0]);
  nt.links.new(nOffset.outputs.get('Value'), turbR.inputs[1]);

  const densRamp = nt.nodes.new('ShaderNodeValToRGB');
  densRamp.color_ramp.elements[0].position = 0.14;
  densRamp.color_ramp.elements[0].color = [1.0, 1.0, 1.0, 1.0];
  const dMid = densRamp.color_ramp.elements.new(0.60);
  dMid.color = [0.55, 0.55, 0.55, 1.0];
  densRamp.color_ramp.elements[2].position = 0.92;
  densRamp.color_ramp.elements[2].color = [0.0, 0.0, 0.0, 1.0];
  nt.links.new(turbR.outputs.get('Value'), densRamp.inputs.get('Fac'));

  const densMul = nt.nodes.new('ShaderNodeMath');
  densMul.operation = 'MULTIPLY';
  densMul.inputs[1].default_value = 3.1;
  nt.links.new(densRamp.outputs.get('Color'), densMul.inputs[0]);
  nt.links.new(densMul.outputs.get('Value'), vol.inputs.get('Density'));

  const fireColor = nt.nodes.new('ShaderNodeValToRGB');
  fireColor.color_ramp.elements[0].position = 0.08;
  fireColor.color_ramp.elements[0].color = isElectricCyan ? [0.85, 0.96, 1.0, 1.0] : [1.0, 0.94, 0.72, 1.0];
  const f1 = fireColor.color_ramp.elements.new(0.28);
  f1.color = isElectricCyan ? [0.16, 0.68, 1.0, 1.0] : [1.0, 0.46, 0.07, 1.0];
  const f2 = fireColor.color_ramp.elements.new(0.48);
  f2.color = isElectricCyan ? [1.0, 0.36, 0.06, 1.0] : [0.82, 0.10, 0.015, 1.0];
  fireColor.color_ramp.elements[3].position = 0.65;
  fireColor.color_ramp.elements[3].color = [0.01, 0.003, 0.001, 1.0];
  nt.links.new(turbR.outputs.get('Value'), fireColor.inputs.get('Fac'));

  const fireStrRamp = nt.nodes.new('ShaderNodeValToRGB');
  fireStrRamp.color_ramp.elements[0].position = 0.08;
  fireStrRamp.color_ramp.elements[0].color = [1.0, 1.0, 1.0, 1.0];
  const s1 = fireStrRamp.color_ramp.elements.new(0.38);
  s1.color = [0.30, 0.30, 0.30, 1.0];
  fireStrRamp.color_ramp.elements[2].position = 0.62;
  fireStrRamp.color_ramp.elements[2].color = [0.0, 0.0, 0.0, 1.0];
  nt.links.new(turbR.outputs.get('Value'), fireStrRamp.inputs.get('Fac'));

  const strMul = nt.nodes.new('ShaderNodeMath');
  strMul.operation = 'MULTIPLY';
  strMul.inputs[1].default_value = 24.0;
  nt.links.new(fireStrRamp.outputs.get('Color'), strMul.inputs[0]);

  nt.links.new(fireColor.outputs.get('Color'), vol.inputs.get('Emission Color'));
  nt.links.new(strMul.outputs.get('Value'), vol.inputs.get('Emission Strength'));
  nt.links.new(vol.outputs.get('Volume'), out.inputs.get('Volume'));
  return mat;
}

function makeObliqueShockwaveMat(name, color) {
  const D = bpy.data;
  const mat = D.materials.new(name);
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

  const ringRamp = nt.nodes.new('ShaderNodeValToRGB');
  ringRamp.color_ramp.elements[0].position = 0.76;
  ringRamp.color_ramp.elements[0].color = [0, 0, 0, 1];
  const peak = ringRamp.color_ramp.elements.new(0.90);
  peak.color = [1.0, 1.0, 1.0, 1];
  ringRamp.color_ramp.elements[2].position = 0.99;
  ringRamp.color_ramp.elements[2].color = [0, 0, 0, 1];
  nt.links.new(len.outputs.get('Value'), ringRamp.inputs.get('Fac'));

  const noise = nt.nodes.new('ShaderNodeTexNoise');
  noise.inputs.get('Scale').default_value = 8.5;
  noise.inputs.get('Detail').default_value = 7.0;
  nt.links.new(tc.outputs.get('Object'), noise.inputs.get('Vector'));

  const mul = nt.nodes.new('ShaderNodeMath');
  mul.operation = 'MULTIPLY';
  nt.links.new(ringRamp.outputs.get('Color'), mul.inputs[0]);
  nt.links.new(noise.outputs.get('Fac'), mul.inputs[1]);

  const str = nt.nodes.new('ShaderNodeMath');
  str.operation = 'MULTIPLY';
  str.inputs[1].default_value = 2.4;
  nt.links.new(mul.outputs.get('Value'), str.inputs[0]);

  em.inputs.get('Color').default_value = color;
  nt.links.new(str.outputs.get('Value'), em.inputs.get('Strength'));
  nt.links.new(transp.outputs.get('BSDF'), addSh.inputs[0]);
  nt.links.new(em.outputs.get('Emission'), addSh.inputs[1]);
  nt.links.new(addSh.outputs.get('Shader'), out.inputs.get('Surface'));
  return mat;
}

export async function addAnimatedExplosion(coll, mats, cfg) {
  const {
    name = 'Blast',
    center,
    startFrame = 1,
    endFrame = 240,
    maxRadius = 7.5,
    electricCyan = false,
    withShockwave = true,
    debrisCount = 42,
    seed = 505,
  } = cfg;

  const C = bpy.context;
  const rng = makeRng(seed);

  // 1. Expanding volumetric fire + billowing soot cloud
  bpy.ops.mesh.primitive_uv_sphere_add({ segments: 40, ring_count: 20, radius: 1.0, location: center });
  const volObj = C.active_object;
  volObj.name = name + '_Volume';
  volObj.data.materials.append(makeVolumetricFireMat(name + '_VolMat', electricCyan));
  coll.objects.link(volObj);
  if (C.scene.collection.objects.get(volObj.name)) C.scene.collection.objects.unlink(volObj);

  volObj.scale = [0.6, 0.6, 0.6];
  volObj.rotation_euler = [0.2, -0.1, 0.0];
  volObj.keyframe_insert('scale', { frame: startFrame });
  volObj.keyframe_insert('rotation_euler', { frame: startFrame });

  volObj.scale = [maxRadius * 0.82, maxRadius * 0.74, maxRadius * 0.68];
  volObj.rotation_euler = [0.45, -0.30, 0.55];
  volObj.keyframe_insert('scale', { frame: startFrame + 28 });
  volObj.keyframe_insert('rotation_euler', { frame: startFrame + 28 });

  volObj.scale = [maxRadius * 1.18, maxRadius * 1.08, maxRadius * 1.00];
  volObj.rotation_euler = [0.75, -0.45, 1.15];
  volObj.keyframe_insert('scale', { frame: endFrame });
  volObj.keyframe_insert('rotation_euler', { frame: endFrame });
  setActionInterpolation(volObj, 'BEZIER');
  keyVisibility(volObj, startFrame, null);

  // 2. Expanding Oblique Plasma Shockwave Ring
  if (withShockwave) {
    bpy.ops.mesh.primitive_circle_add({ vertices: 64, radius: 1.0, fill_type: 'NGON', location: center });
    const ring = C.active_object;
    ring.name = name + '_Shockwave';
    ring.rotation_euler = [0.28, 0.34, -0.35];
    ring.visible_shadow = false;
    ring.data.materials.append(
      makeObliqueShockwaveMat(name + '_RingMat', electricCyan ? [0.28, 0.78, 1.0, 1.0] : [1.0, 0.44, 0.12, 1.0]),
    );
    coll.objects.link(ring);
    if (C.scene.collection.objects.get(ring.name)) C.scene.collection.objects.unlink(ring);

    ring.scale = [0.5, 0.5, 1.0];
    ring.keyframe_insert('scale', { frame: startFrame });
    ring.scale = [maxRadius * 2.2, maxRadius * 2.2, 1.0];
    ring.keyframe_insert('scale', { frame: Math.min(endFrame, startFrame + 55) });
    ring.scale = [maxRadius * 3.0, maxRadius * 3.0, 1.0];
    ring.keyframe_insert('scale', { frame: endFrame });
    setActionInterpolation(ring, 'BEZIER');
    keyVisibility(ring, startFrame, Math.min(endFrame + 2, startFrame + 95));
  }

  // 3. Dynamic Explosive Point Light (surges blindingly at ignition, settles to glowing fire!)
  const ld = bpy.data.lights.new(name + '_Light', 'POINT');
  ld.color = electricCyan ? [0.32, 0.76, 1.0] : [1.0, 0.42, 0.08];
  ld.shadow_soft_size = maxRadius * 0.45;
  const lo = bpy.data.objects.new(name + '_Light', ld);
  lo.location = [center[0], center[1] - 1.0, center[2] + 0.8];
  coll.objects.link(lo);
  ld.energy = 0.0;
  ld.keyframe_insert('energy', { frame: Math.max(1, startFrame - 1) });
  ld.energy = 46000.0 * (maxRadius / 7.5);
  ld.keyframe_insert('energy', { frame: startFrame + 4 });
  ld.energy = 24000.0 * (maxRadius / 7.5);
  ld.keyframe_insert('energy', { frame: startFrame + 32 });
  ld.energy = 9000.0 * (maxRadius / 7.5);
  ld.keyframe_insert('energy', { frame: endFrame });

  // 4. Ballistic Tumbling Hull Debris Shards & Molten Sparks!
  const shardProtoMB = new MeshBuilder();
  shardProtoMB.addBox(0, 0, 0, 0.85, 1.15, 0.16, 0);
  const shardProto = await shardProtoMB.upload(name + '_ShardProto', [mats.imperialDark], coll, false);
  shardProto.hide_render = true; shardProto.hide_viewport = true;

  const sparkProtoMB = new MeshBuilder();
  sparkProtoMB.addEllipsoid(0, 0, 0, 0.18, 0.18, 0.18, 6, 4, 0);
  const sparkProto = await sparkProtoMB.upload(name + '_SparkProto', [electricCyan ? mats.ionBlue : mats.blastOrange], coll, true);
  sparkProto.hide_render = true; sparkProto.hide_viewport = true;

  for (let i = 0; i < debrisCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const vx = Math.sin(phi) * Math.cos(theta);
    const vy = Math.sin(phi) * Math.sin(theta);
    const vz = Math.cos(phi);
    const isSpark = rng() < 0.48;
    const speed = maxRadius * (1.2 + rng() * 2.4);
    const ob = bpy.data.objects.new(`${name}_Debris_${i}`, isSpark ? sparkProto.data : shardProto.data);
    const sc = isSpark ? (0.6 + rng() * 1.1) : (0.45 + rng() * 1.45);
    ob.scale = [sc, sc * (0.7 + rng() * 0.7), sc];
    coll.objects.link(ob);

    ob.location = [center[0] + vx * 1.2, center[1] + vy * 1.2, center[2] + vz * 1.2];
    ob.rotation_euler = [rng() * 6.28, rng() * 6.28, rng() * 6.28];
    ob.keyframe_insert('location', { frame: startFrame });
    ob.keyframe_insert('rotation_euler', { frame: startFrame });

    ob.location = [center[0] + vx * speed, center[1] + vy * speed, center[2] + vz * speed];
    ob.rotation_euler = [ob.rotation_euler[0] + (rng() - 0.5) * 14, ob.rotation_euler[1] + (rng() - 0.5) * 14, ob.rotation_euler[2] + (rng() - 0.5) * 14];
    ob.keyframe_insert('location', { frame: endFrame });
    ob.keyframe_insert('rotation_euler', { frame: endFrame });
    setActionInterpolation(ob, 'LINEAR');
    keyVisibility(ob, startFrame, null);
  }

  return { volObj, light: lo };
}
