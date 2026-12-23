// SHOT 15 — WIDE HERO PANORAMA: THE BATTLE OF ORINDA TABLEAU (288 frames @ 24fps)
// Living, moving 24fps version of our signature Battle of Orinda hero panorama over Orinda's sunlit limb
// & cratered moon. Reaper (upper-left) & Dominion (far upper-left) + 3 ISD-IIs + 6 Interdictors (Hero #1
// right-center pulsing cyan gravity-well fields) press hard against Lusankya (mid-right banking across the
// cyan limb), Endurance's split glowing wreckage & drifting smoke/fire cloud center-left, MC80B
// lower-center-right, Assault Frigate far-right, and Rogue Squadron's 3 foreground X-wings + pursuing
// crimson-striped 181st TIE Interceptors sweeping forward toward Interdictor #1. Green/red/blue turbolaser
// salvos crisscross the void under a smooth sweeping orbital crane push.
// Dialogue (Wedge): "Rogue Squadron, punch through that Interdictor — clear a lane for the fleet!"
import { Vector } from 'mathutils';
import {
  initShotScene,
  keyCameraTrack,
  keyShipTrack,
  keySceneFloat,
  addInstance,
  setActionInterpolation,
  FILM_DIR,
} from '../film_common.js';
import {
  buildExecutorSSD,
  buildDominionDreadnought,
  buildISD2,
  buildInterdictorAnimated,
  buildInterdictor418,
  buildEnduranceFracturable,
  buildMC80B,
  buildAssaultFrigate,
  buildXWing,
  buildXWingRigged,
  buildTIEInterceptor181,
} from '../film_assets.js';
import { addAnimatedSalvo, addAnimatedExplosion } from '../film_vfx.js';

const SHOT = 'shot_15';
const FRAMES = 288;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, scene, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 32.0,
  motionBlur: true,
  comp: { bloomThreshold: 3.0, bloomStrength: 0.27, streakThreshold: 8.0, streakStrength: 0.13 },
});

const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const unit3 = (a) => {
  const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const toward = (p, q) => unit3([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);

// ===========================================================================
// 1. IMPERIAL REMNANT FLEET
// ===========================================================================
const reaper = await buildExecutorSSD('S15_Reaper', mats, cols.imp, { length: 106, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-34, 152, 27], fwd: [0.88, -0.30, -0.22], roll: 0.42 },
  { frame: FRAMES, loc: [-26, 142, 25], fwd: [0.88, -0.30, -0.22], roll: 0.40 },
], 'BEZIER');

const dominion = await buildDominionDreadnought('S15_Dominion', mats, cols.imp, { length: 68, seed: 7712 });
keyShipTrack(dominion, [
  { frame: 1, loc: [-108, 240, 56], fwd: [0.82, -0.42, -0.20], roll: 0.26 },
  { frame: FRAMES, loc: [-96, 228, 52], fwd: [0.82, -0.42, -0.20], roll: 0.24 },
], 'BEZIER');

const isd1 = await buildISD2('S15_ISD1', mats, cols.imp, { length: 24.0, seed: 1601 });
keyShipTrack(isd1, [
  { frame: 1, loc: [-40, 48, 12], fwd: [0.84, -0.32, -0.26], roll: 0.36 },
  { frame: FRAMES, loc: [-28, 40, 9], fwd: [0.84, -0.32, -0.26], roll: 0.31 },
], 'BEZIER');

const isd2 = addInstance(isd1, 'S15_ISD2', cols.imp, [-88, 160, 18], [0.80, -0.42, -0.20], 0.26, 0.92);
keyShipTrack(isd2, [
  { frame: 1, loc: [-88, 160, 18], fwd: [0.80, -0.42, -0.20], roll: 0.26 },
  { frame: FRAMES, loc: [-76, 148, 16], fwd: [0.80, -0.42, -0.20], roll: 0.24 },
], 'BEZIER');

const isd3 = addInstance(isd1, 'S15_ISD3', cols.imp, [22, 168, 44], [0.42, -0.76, -0.34], -0.24, 0.92);
keyShipTrack(isd3, [
  { frame: 1, loc: [22, 168, 44], fwd: [0.42, -0.76, -0.34], roll: -0.24 },
  { frame: FRAMES, loc: [30, 158, 42], fwd: [0.42, -0.76, -0.34], roll: -0.22 },
], 'BEZIER');

// --- 6 Immobilizer 418 Interdictors: Hero #1 right-center with live pulsing cyan gravity-well fields! ---
const int1 = await buildInterdictorAnimated('S15_Interdictor_1_Hero', mats, cols.imp, {
  length: 16.5,
  seed: 4181,
  fieldProp: 'interdictor_field',
});
const INT1_FWD = [-0.56, -0.68, -0.24];
keyShipTrack(int1.hull, [
  { frame: 1, loc: [20.5, -16, 13.8], fwd: INT1_FWD, roll: -0.52 },
  { frame: FRAMES, loc: [16, -21.5, 11.9], fwd: INT1_FWD, roll: -0.50 },
], 'BEZIER');

// Electric-cyan gravity wells swell and shimmer like a living field
keySceneFloat(scene, 'interdictor_field', [
  [1, 0.85], [48, 1.0], [96, 0.82], [144, 1.0], [192, 0.84], [240, 1.0], [FRAMES, 0.9],
]);

const int2 = await buildInterdictor418('S15_Interdictor_2', mats, cols.imp, { length: 15, withField: true, seed: 4182 });
keyShipTrack(int2, [
  { frame: 1, loc: [-12, 32, 34], fwd: [0.48, -0.68, -0.30], roll: 0.28 },
  { frame: FRAMES, loc: [-4, 24, 31], fwd: [0.48, -0.68, -0.30], roll: 0.26 },
], 'BEZIER');
const int3 = addInstance(int2, 'S15_Interdictor_3', cols.imp, [72, 68, 30], [-0.62, -0.62, -0.26], -0.30, 1.0);
keyShipTrack(int3, [
  { frame: 1, loc: [72, 68, 30], fwd: [-0.62, -0.62, -0.26], roll: -0.30 },
  { frame: FRAMES, loc: [64, 60, 28], fwd: [-0.62, -0.62, -0.26], roll: -0.28 },
], 'BEZIER');
const int4 = addInstance(int2, 'S15_Interdictor_4', cols.imp, [-66, 72, -10], [0.72, -0.48, 0.16], 0.34, 1.0);
keyShipTrack(int4, [
  { frame: 1, loc: [-66, 72, -10], fwd: [0.72, -0.48, 0.16], roll: 0.34 },
  { frame: FRAMES, loc: [-58, 66, -8], fwd: [0.72, -0.48, 0.16], roll: 0.32 },
], 'BEZIER');
const int5 = addInstance(int2, 'S15_Interdictor_5', cols.imp, [104, 142, 22], [-0.76, -0.48, -0.20], -0.22, 1.0);
keyShipTrack(int5, [
  { frame: 1, loc: [104, 142, 22], fwd: [-0.76, -0.48, -0.20], roll: -0.22 },
  { frame: FRAMES, loc: [94, 132, 20], fwd: [-0.76, -0.48, -0.20], roll: -0.20 },
], 'BEZIER');
const int6 = addInstance(int2, 'S15_Interdictor_6', cols.imp, [-8, 198, -14], [0.36, -0.82, 0.16], 0.16, 1.0);
keyShipTrack(int6, [
  { frame: 1, loc: [-8, 198, -14], fwd: [0.36, -0.82, 0.16], roll: 0.16 },
  { frame: FRAMES, loc: [0, 186, -12], fwd: [0.36, -0.82, 0.16], roll: 0.14 },
], 'BEZIER');

// ===========================================================================
// 2. NEW REPUBLIC FLEET
// ===========================================================================
// Lusankya: 19-km Executor banking heroically across Orinda's cyan limb!
const lusankya = await buildExecutorSSD('S15_Lusankya', mats, cols.rep, { length: 108, isRepublic: true, seed: 4401 });
keyShipTrack(lusankya, [
  { frame: 1, loc: [64, 114, -7], fwd: [0.62, -0.74, 0.10], roll: 0.48 },
  { frame: FRAMES, loc: [56, 102, -6], fwd: [0.62, -0.74, 0.10], roll: 0.44 },
], 'BEZIER');

// Endurance: split glowing wreckage drifting apart center-left, molten ribs exposed from frame 1!
const endur = await buildEnduranceFracturable('S15_Endurance_Wreck', mats, cols.rep, { length: 21, seed: 1040 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [-4, 48, -3.5], fwd: [0.46, -0.80, -0.24], roll: -0.42 },
  { frame: FRAMES, loc: [-9, 41, -4.0], fwd: [0.46, -0.80, -0.24], roll: -0.45 },
], 'BEZIER');
endur.keyBreakup(1, FRAMES);
// Already splintered at frame 1 (30% of full breakup), drifting further apart through the shot!
const sE = 21 / 20;
const pre = 0.30;
endur.fore.location = [-1.4 * sE * pre, 3.8 * sE * pre, -1.6 * sE * pre];
endur.fore.rotation_euler = [-0.28 * pre, -0.34 * pre, 0.22 * pre];
endur.aft.location = [0.8 * sE * pre, -2.2 * sE * pre, 0.9 * sE * pre];
endur.aft.rotation_euler = [0.18 * pre, 0.24 * pre, -0.14 * pre];
endur.fore.keyframe_insert('location', { frame: 1 });
endur.fore.keyframe_insert('rotation_euler', { frame: 1 });
endur.aft.keyframe_insert('location', { frame: 1 });
endur.aft.keyframe_insert('rotation_euler', { frame: 1 });
setActionInterpolation(endur.fore, 'BEZIER');
setActionInterpolation(endur.aft, 'BEZIER');

// MC80B Mon Calamari Cruiser lower-center-right & Assault Frigate far-right
const mc80 = await buildMC80B('S15_MC80B', mats, cols.rep, { length: 23, seed: 8080 });
keyShipTrack(mc80, [
  { frame: 1, loc: [24, 34, -10.8], fwd: [0.58, -0.76, 0.14], roll: -0.18 },
  { frame: FRAMES, loc: [31, 27, -9.5], fwd: [0.58, -0.76, 0.14], roll: -0.16 },
], 'BEZIER');

const af = await buildAssaultFrigate('S15_AssaultFrigate', mats, cols.rep, { length: 14.5 });
keyShipTrack(af, [
  { frame: 1, loc: [68, 44, 13], fwd: [-0.36, -0.88, -0.14], roll: -0.28 },
  { frame: FRAMES, loc: [60, 38, 11], fwd: [-0.36, -0.88, -0.14], roll: -0.26 },
], 'BEZIER');

// Exact world position of Hero Interdictor #1's forward-port dorsal gravity-well dome (Rogue Leader's target!)
scene.frame_set(1);
C.view_layer.update();
const domeVec = int1.hull.matrix_world.matmul(Vector([-1.18, 1.55, 0.95]));
const domeWorld = [domeVec[0], domeVec[1], domeVec[2]];
// Midpoint the dome travels to over the shot (hull drifts along INT1_FWD), so X-wing fire stays on target
const domeMid = add3(domeWorld, mul3(unit3(INT1_FWD), 3.8));

// ===========================================================================
// 3. ROGUE SQUADRON: 3 FOREGROUND HERO X-WINGS + MID-FLIGHT FLIGHT
// ===========================================================================
const xw1 = await buildXWingRigged('S15_Rogue1', mats, cols.rep, { scale: 1.08, initialAngleDeg: 18 });
const xw2 = await buildXWingRigged('S15_Rogue2', mats, cols.rep, { scale: 1.00, initialAngleDeg: 18 });
const xw3 = await buildXWingRigged('S15_Rogue3', mats, cols.rep, { scale: 0.90, initialAngleDeg: 18 });

const xw1Pos = [-2.4, -67.5, 11.4];
const xw1Fwd = toward(xw1Pos, domeWorld);
keyShipTrack(xw1.root, [
  { frame: 1, loc: xw1Pos, fwd: xw1Fwd, roll: -0.32 },
  { frame: 144, loc: add3(xw1Pos, add3(mul3(xw1Fwd, 17), [0.5, 0.0, 0.5])), fwd: xw1Fwd, roll: -0.20 },
  { frame: FRAMES, loc: add3(xw1Pos, mul3(xw1Fwd, 34)), fwd: xw1Fwd, roll: -0.30 },
], 'BEZIER');

const xw2Pos = [7.4, -64.5, 9.2];
const xw2Fwd = toward(xw2Pos, add3(domeWorld, [1.2, 0.0, 0.4]));
keyShipTrack(xw2.root, [
  { frame: 1, loc: xw2Pos, fwd: xw2Fwd, roll: 0.22 },
  { frame: 144, loc: add3(xw2Pos, add3(mul3(xw2Fwd, 16), [-0.4, 0.0, 0.45])), fwd: xw2Fwd, roll: 0.10 },
  { frame: FRAMES, loc: add3(xw2Pos, mul3(xw2Fwd, 32)), fwd: xw2Fwd, roll: 0.22 },
], 'BEZIER');

const xw3Pos = [0.2, -57.5, 13.8];
const xw3Fwd = toward(xw3Pos, add3(domeWorld, [0.0, 0.0, -0.3]));
keyShipTrack(xw3.root, [
  { frame: 1, loc: xw3Pos, fwd: xw3Fwd, roll: -0.24 },
  { frame: 144, loc: add3(xw3Pos, add3(mul3(xw3Fwd, 16), [-0.3, 0.0, 0.55])), fwd: xw3Fwd, roll: -0.12 },
  { frame: FRAMES, loc: add3(xw3Pos, mul3(xw3Fwd, 32)), fwd: xw3Fwd, roll: -0.26 },
], 'BEZIER');

// Mid-flight X-wing flight punching through the gap (instances of a plain T-65 proto)
const xwProto = await buildXWing('S15_XW_Mid_Proto', mats, cols.rep, { scale: 1.0 });
xwProto.hide_render = true;
xwProto.hide_viewport = true;
const rogueMid = [
  { p0: [9.5, -44, 11.2], fwd: [0.24, 0.94, -0.06], roll: 0.36, sc: 0.82, travel: 26 },
  { p0: [5.2, -34, 6.2], fwd: [0.44, 0.86, 0.14], roll: -0.44, sc: 0.76, travel: 28 },
  { p0: [26.0, -34, 5.2], fwd: [-0.28, 0.92, 0.24], roll: 0.42, sc: 0.74, travel: 26 },
];
for (let i = 0; i < rogueMid.length; i++) {
  const sp = rogueMid[i];
  const ob = addInstance(xwProto, `S15_RogueMid_${i + 1}`, cols.rep, sp.p0, sp.fwd, sp.roll, sp.sc);
  keyShipTrack(ob, [
    { frame: 1, loc: sp.p0, fwd: sp.fwd, roll: sp.roll },
    { frame: FRAMES, loc: add3(sp.p0, mul3(sp.fwd, sp.travel)), fwd: sp.fwd, roll: sp.roll * 0.85 },
  ], 'BEZIER');
}

// ===========================================================================
// 4. 181st IMPERIAL FIGHTER GROUP: CRIMSON-STRIPED TIE INTERCEPTORS PURSUING!
// ===========================================================================
const tieProto = await buildTIEInterceptor181('S15_TIE1_Hero', mats, cols.imp, { scale: 1.02 });
const tie1Pos = [-9.8, -62.0, 11.4];
const tie1Fwd = [0.64, 0.72, -0.10];
keyShipTrack(tieProto, [
  { frame: 1, loc: tie1Pos, fwd: tie1Fwd, roll: 0.50 },
  { frame: 144, loc: add3(tie1Pos, add3(mul3(tie1Fwd, 15), [0.4, -0.4, 0.4])), fwd: tie1Fwd, roll: 0.36 },
  { frame: FRAMES, loc: add3(tie1Pos, mul3(tie1Fwd, 30)), fwd: tie1Fwd, roll: 0.46 },
], 'BEZIER');

const tie2Pos = [-13.4, -56.5, 8.9];
const tie2Fwd = [0.66, 0.70, -0.06];
const tie2 = addInstance(tieProto, 'S15_TIE2_Hero', cols.imp, tie2Pos, tie2Fwd, 0.38, 0.88);
keyShipTrack(tie2, [
  { frame: 1, loc: tie2Pos, fwd: tie2Fwd, roll: 0.38 },
  { frame: 144, loc: add3(tie2Pos, add3(mul3(tie2Fwd, 15), [-0.3, 0.3, -0.3])), fwd: tie2Fwd, roll: 0.28 },
  { frame: FRAMES, loc: add3(tie2Pos, mul3(tie2Fwd, 31)), fwd: tie2Fwd, roll: 0.40 },
], 'BEZIER');

const tieSwarm = [
  { p0: [-17.5, -54, 13.2], fwd: [0.62, 0.74, -0.12], roll: 0.44, sc: 0.84, travel: 30 },
  { p0: [-22.0, -47, 6.8], fwd: [0.64, 0.72, -0.04], roll: 0.36, sc: 0.80, travel: 30 },
  { p0: [-5.5, -51, 15.8], fwd: [0.60, 0.76, -0.16], roll: 0.42, sc: 0.78, travel: 28 },
  { p0: [-27.0, -40, 10.5], fwd: [0.66, 0.70, -0.08], roll: 0.34, sc: 0.76, travel: 30 },
];
for (let i = 0; i < tieSwarm.length; i++) {
  const sp = tieSwarm[i];
  const ob = addInstance(tieProto, `S15_TIE_Swarm_${i + 1}`, cols.imp, sp.p0, sp.fwd, sp.roll, sp.sc);
  keyShipTrack(ob, [
    { frame: 1, loc: sp.p0, fwd: sp.fwd, roll: sp.roll },
    { frame: FRAMES, loc: add3(sp.p0, mul3(sp.fwd, sp.travel)), fwd: sp.fwd, roll: sp.roll * 0.85 },
  ], 'BEZIER');
}

// ===========================================================================
// 5. ENDURANCE'S DRIFTING VOLUMETRIC SMOKE & FIRE CLOUD (center-left)
// ===========================================================================
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S15_EnduranceInferno',
  center: [-4, 47, -2.0],
  startFrame: 1,
  endFrame: FRAMES,
  maxRadius: 8.6,
  withShockwave: true,
  debrisCount: 68,
  seed: 1551,
});
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S15_EnduranceSmokeA',
  center: [-12, 53, 1.5],
  startFrame: 36,
  endFrame: FRAMES,
  maxRadius: 6.2,
  withShockwave: false,
  debrisCount: 26,
  seed: 1552,
});
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S15_EnduranceSmokeB',
  center: [2, 42, -6.0],
  startFrame: 120,
  endFrame: FRAMES,
  maxRadius: 5.6,
  withShockwave: false,
  debrisCount: 22,
  seed: 1553,
});

// ===========================================================================
// 6. DYNAMIC MOVING GREEN / RED / BLUE TURBOLASER SALVOS CRISSCROSSING THE VOID
// ===========================================================================
// Reaper <-> Lusankya titanic broadside duel
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S15_ReaperToLus', origin: [-34, 150, 27], target: [62, 112, -6], count: 20,
  frameStart: 1, frameEnd: FRAMES, travelFrames: 16, boltLen: 6.5, radius: 0.115,
  spreadOrigin: 26, spreadTarget: 24, seed: 1501, impactMat: mats.blastOrange, impactRadius: 1.1,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S15_LusToReaper', origin: [64, 112, -5], target: [-34, 150, 27], count: 20,
  frameStart: 1, frameEnd: FRAMES, travelFrames: 16, boltLen: 6.5, radius: 0.115,
  spreadOrigin: 24, spreadTarget: 26, seed: 1503, impactMat: mats.blastOrange, impactRadius: 1.1,
});
// Dominion <-> Lusankya long-range duel
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S15_DomToLus', origin: [-102, 234, 53], target: [62, 114, -5], count: 14,
  frameStart: 8, frameEnd: FRAMES, travelFrames: 24, boltLen: 7.5, radius: 0.13,
  spreadOrigin: 22, spreadTarget: 24, seed: 1502, impactMat: mats.blastOrange, impactRadius: 1.2,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S15_LusToDom', origin: [66, 114, -4], target: [-104, 236, 54], count: 12,
  frameStart: 16, frameEnd: FRAMES, travelFrames: 24, boltLen: 7.5, radius: 0.13,
  spreadOrigin: 22, spreadTarget: 22, seed: 1504, impactMat: mats.blastOrange, impactRadius: 1.2,
});
// ISD-IIs & Dominion hammering the wreck / MC80B / Lusankya
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S15_ISD1ToWreck', origin: [-38, 46, 11], target: [4, 46, -4], count: 12,
  frameStart: 6, frameEnd: FRAMES, travelFrames: 14, boltLen: 5.0, radius: 0.085,
  spreadOrigin: 6, spreadTarget: 8, seed: 1505, impactMat: mats.blastOrange, impactRadius: 0.9,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S15_ISD1ToMC80', origin: [-34, 44, 10], target: [26, 34, -10], count: 10,
  frameStart: 20, frameEnd: FRAMES, travelFrames: 14, boltLen: 5.0, radius: 0.085,
  spreadOrigin: 6, spreadTarget: 7, seed: 1506, impactMat: mats.blastOrange, impactRadius: 0.85,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S15_ISD3ToLus', origin: [20, 164, 42], target: [60, 118, -4], count: 10,
  frameStart: 14, frameEnd: FRAMES, travelFrames: 16, boltLen: 5.5, radius: 0.09,
  spreadOrigin: 8, spreadTarget: 16, seed: 1507, impactMat: mats.blastOrange, impactRadius: 1.0,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S15_ISD2ToLus', origin: [-84, 154, 18], target: [60, 114, -6], count: 8,
  frameStart: 22, frameEnd: FRAMES, travelFrames: 18, boltLen: 6.0, radius: 0.095,
  spreadOrigin: 12, spreadTarget: 18, seed: 1508, impactMat: mats.blastOrange, impactRadius: 1.0,
});
// New Republic crimson & ion return fire
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S15_MC80ToISD1', origin: [24, 34, -9.5], target: [-38, 46, 10], count: 10,
  frameStart: 10, frameEnd: FRAMES, travelFrames: 13, boltLen: 4.6, radius: 0.08,
  spreadOrigin: 5, spreadTarget: 7, seed: 1509, impactMat: mats.blastOrange, impactRadius: 0.85,
});
await addAnimatedSalvo(cols.vfx, mats.ionBlue, {
  prefix: 'S15_MC80IonInt1', origin: [24, 32, -9], target: [20, -15, 13], count: 8,
  frameStart: 30, frameEnd: FRAMES, travelFrames: 14, boltLen: 5.2, radius: 0.10,
  spreadOrigin: 5, spreadTarget: 5, seed: 1510, impactMat: mats.ionBlue, impactRadius: 0.9,
});
await addAnimatedSalvo(cols.vfx, mats.ionBlue, {
  prefix: 'S15_LusIonInt1', origin: [72, 100, -2], target: [22, -17, 12], count: 8,
  frameStart: 40, frameEnd: FRAMES, travelFrames: 14, boltLen: 6.5, radius: 0.11,
  spreadOrigin: 12, spreadTarget: 6, seed: 1514, impactMat: mats.ionBlue, impactRadius: 0.9,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S15_AssaultToISD3', origin: [68, 42, 12], target: [24, 162, 42], count: 10,
  frameStart: 18, frameEnd: FRAMES, travelFrames: 18, boltLen: 5.2, radius: 0.085,
  spreadOrigin: 5, spreadTarget: 10, seed: 1511, impactMat: mats.blastOrange, impactRadius: 0.95,
});
// Hero foreground dogfight: Interdictor #1 flak vs Rogue Squadron / 181st, and Rogue crimson lasers into the dome!
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S15_Int1Flak', origin: [20, -16, 13.5], target: [-2, -64, 11], count: 10,
  frameStart: 4, frameEnd: FRAMES, travelFrames: 9, boltLen: 4.6, radius: 0.075,
  spreadOrigin: 5, spreadTarget: 9, seed: 1512, impactMat: mats.blastOrange, impactRadius: 0.7,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S15_RogueLasers', origin: [6, -46, 11.5], target: domeMid, count: 16,
  frameStart: 1, frameEnd: FRAMES, travelFrames: 8, boltLen: 4.8, radius: 0.06,
  spreadOrigin: 10, spreadTarget: 3.5, seed: 1513, impactMat: mats.blastOrange, impactRadius: 0.8,
});

// ===========================================================================
// 7. SMOOTH SWEEPING ORBITAL CRANE PUSH
// ===========================================================================
keyCameraTrack(cam, [
  { frame: 1, loc: [-4, -92, 16], target: [6, 36, 5.0], roll: -0.035, lens: 32 },
  { frame: 144, loc: [1, -85.5, 14.8], target: [8, 36, 4.6], roll: -0.044, lens: 33 },
  { frame: FRAMES, loc: [6, -78, 13.5], target: [9, 36, 4.2], roll: -0.050, lens: 34.5 },
], { interp: 'BEZIER' });

C.view_layer.update();
const blendPath = `${FILM_DIR}/shots/${SHOT}.blend`;
await ba.session.save({ path: blendPath });

if (mode === 'preview' || mode === 'workbench') {
  const sheet = await ba.render.contact_sheet({
    path: `${FILM_DIR}/previews/${SHOT}_${mode}.png`,
    preset: mode === 'workbench' ? 'workbench' : 'scene',
    device: 'GPU',
    tile_width: 960,
    tile_height: 402,
    frames: [1, Math.round(FRAMES * 0.5), FRAMES - 2],
  });
  return { shot: SHOT, blend: blendPath, preview: sheet.path };
}
return { shot: SHOT, blend: blendPath, frames: FRAMES };
