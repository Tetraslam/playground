// SHOT 18 (ACT IV, 0:24-0:38, 336 frames @ 24fps): PROTON TORPEDO IMPACT & INTERDICTOR GRAVITY-WELL COLLAPSE!
// Climax of Rogue Squadron's attack run: Rogue Leader & wingmen dive across the lower-left foreground and launch
// two glowing cyan-white proton torpedoes at frames 52 & 62 into Immobilizer 418 Interdictor #1's forward dorsal
// gravity-well dome (impact frames 122 & 130), then pull up sharply over the bridge as the cyan interdiction field
// surges, flickers violently and collapses while the Interdictor rolls steeply away in a chain-reaction inferno!
import { initShotScene, keyCameraTrack, keyShipTrack, keySceneFloat, addInstance, aimQuat, FILM_DIR } from '../film_common.js';
import { buildInterdictorAnimated, buildXWing } from '../film_assets.js';
import { addAnimatedProtonTorpedo, addAnimatedExplosion, addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_18';
const FRAMES = 336;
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
  comp: { bloomThreshold: 2.5, bloomStrength: 0.32, streakThreshold: 7.0, streakStrength: 0.15 },
});

// Pure-JS quaternion rotate helper (matches Blender mathutils Quaternion [w,x,y,z] indexing)
function qRotate(q, v) {
  const w = q[0], x = q[1], y = q[2], z = q[3];
  const cx = y * v[2] - z * v[1];
  const cy = z * v[0] - x * v[2];
  const cz = x * v[1] - y * v[0];
  const ccx = y * cz - z * cy;
  const ccy = z * cx - x * cz;
  const ccz = x * cy - y * cx;
  return [
    v[0] + 2 * (w * cx + ccx),
    v[1] + 2 * (w * cy + ccy),
    v[2] + 2 * (w * cz + ccz),
  ];
}

// --- HERO INTERDICTOR #1 (center-right, banked so all 4 gravity-well domes face camera!) ---
const INT_L = 18;
const INT_S = INT_L / 15.5;
const BASE_LOC = [14, 24, 8];
const BASE_FWD = [0.26, -0.601, -0.756];
const BASE_ROLL = -0.6;
const qBase = aimQuat(BASE_FWD, BASE_ROLL);

// Forward-port dorsal gravity-well dome outer surface at hit pose (frames 122-152 exact!)
const domeLocal = [-1.12 * INT_S, -INT_L * 0.45 + INT_L * 0.56, 0.02 * INT_S + 1.06 * INT_S * 1.05];
const domeOff = qRotate(qBase, domeLocal);
const domeWorld = [BASE_LOC[0] + domeOff[0], BASE_LOC[1] + domeOff[1], BASE_LOC[2] + domeOff[2]];
const dorsalN = qRotate(qBase, [0, 0, 1]);
const blastCenter = [
  domeWorld[0] + dorsalN[0] * 0.35,
  domeWorld[1] + dorsalN[1] * 0.35,
  domeWorld[2] + dorsalN[2] * 0.35,
];

const interdictor = await buildInterdictorAnimated('S18_Interdictor1', mats, cols.imp, {
  length: INT_L,
  fieldProp: 'interdictor_field',
  seed: 4181,
});
keyShipTrack(interdictor.hull, [
  { frame: 1, loc: [14, 26, 8.4], fwd: BASE_FWD, roll: -0.58 },
  { frame: 122, loc: BASE_LOC, fwd: BASE_FWD, roll: BASE_ROLL },
  { frame: 130, loc: BASE_LOC, fwd: BASE_FWD, roll: BASE_ROLL },
  { frame: 152, loc: BASE_LOC, fwd: BASE_FWD, roll: BASE_ROLL },
  { frame: 178, loc: [14.5, 24.6, 7.6], fwd: [0.30, -0.56, -0.77], roll: -0.75 },
  { frame: 216, loc: [16.2, 26.6, 5.2], fwd: [0.40, -0.42, -0.81], roll: -1.15 },
  { frame: 264, loc: [18.8, 30.0, 0.4], fwd: [0.55, -0.18, -0.82], roll: -1.75 },
  { frame: FRAMES, loc: [23.0, 36.0, -7.5], fwd: [0.68, 0.10, -0.73], roll: -2.45 },
], 'BEZIER');

// The glowing cyan interdiction field SURGES (2.2), flickers violently, and collapses to ZERO!
keySceneFloat(scene, interdictor.propName, [
  [1, 1.0], [122, 1.0], [126, 2.2], [134, 0.15], [140, 1.4], [148, 0.0], [FRAMES, 0.0],
]);

// --- ROGUE LEADER & TWO WINGMEN: LOWER-LEFT FOREGROUND DIVE -> SHARP PULL-UP OVER THE BRIDGE ---
const rl = await buildXWing('S18_Rogue1', mats, cols.rep, { scale: 1.05 });
keyShipTrack(rl, [
  { frame: 1, loc: [-13.0, -28.0, 4.5], fwd: [0.66, 0.70, -0.30], roll: 0.42 },
  { frame: 52, loc: [-11.0, -24.2, 3.9], fwd: [0.68, 0.68, -0.28], roll: 0.36 },
  { frame: 62, loc: [-10.7, -22.9, 3.5], fwd: [0.66, 0.70, -0.26], roll: 0.32 },
  { frame: 96, loc: [-7.5, -21.5, 2.4], fwd: [0.60, 0.76, 0.05], roll: 0.14 },
  { frame: 130, loc: [-3.5, -14.0, 3.2], fwd: [0.56, 0.76, 0.32], roll: -0.06 },
  { frame: 165, loc: [4.5, -1.5, 9.5], fwd: [0.52, 0.72, 0.46], roll: -0.24 },
  { frame: 196, loc: [13.0, 21.0, 18.2], fwd: [0.48, 0.74, 0.46], roll: -0.34 },
  { frame: 240, loc: [25.0, 50.0, 20.5], fwd: [0.44, 0.84, 0.30], roll: -0.28 },
  { frame: FRAMES, loc: [54.0, 108.0, 20.0], fwd: [0.40, 0.90, 0.18], roll: -0.22 },
], 'BEZIER');

const r2 = addInstance(rl, 'S18_Rogue2', cols.rep, [-15.0, -26.0, 3.6], [0.66, 0.70, -0.30], 0.45, 1.0);
keyShipTrack(r2, [
  { frame: 1, loc: [-15.0, -26.0, 3.6], fwd: [0.66, 0.70, -0.30], roll: 0.45 },
  { frame: 52, loc: [-13.2, -22.6, 3.0], fwd: [0.68, 0.68, -0.28], roll: 0.38 },
  { frame: 62, loc: [-12.6, -21.4, 2.7], fwd: [0.66, 0.70, -0.26], roll: 0.34 },
  { frame: 96, loc: [-9.5, -19.8, 1.4], fwd: [0.60, 0.76, 0.05], roll: 0.18 },
  { frame: 130, loc: [-5.5, -12.5, 2.4], fwd: [0.56, 0.76, 0.32], roll: -0.02 },
  { frame: 165, loc: [3.0, 0.5, 8.5], fwd: [0.52, 0.72, 0.46], roll: -0.20 },
  { frame: 196, loc: [11.5, 20.0, 17.0], fwd: [0.48, 0.74, 0.46], roll: -0.30 },
  { frame: 240, loc: [24.0, 49.0, 20.0], fwd: [0.44, 0.84, 0.30], roll: -0.26 },
  { frame: FRAMES, loc: [53.0, 107.0, 19.6], fwd: [0.40, 0.90, 0.18], roll: -0.20 },
], 'BEZIER');

const r3 = addInstance(rl, 'S18_Rogue3', cols.rep, [-10.5, -30.0, 5.2], [0.66, 0.70, -0.30], 0.38, 1.0);
keyShipTrack(r3, [
  { frame: 1, loc: [-10.5, -30.0, 5.2], fwd: [0.66, 0.70, -0.30], roll: 0.38 },
  { frame: 52, loc: [-8.5, -26.2, 4.6], fwd: [0.68, 0.68, -0.28], roll: 0.32 },
  { frame: 62, loc: [-8.2, -24.9, 4.2], fwd: [0.66, 0.70, -0.26], roll: 0.28 },
  { frame: 96, loc: [-5.0, -23.2, 3.2], fwd: [0.60, 0.76, 0.05], roll: 0.10 },
  { frame: 130, loc: [-1.0, -15.8, 4.2], fwd: [0.56, 0.76, 0.32], roll: -0.12 },
  { frame: 165, loc: [6.5, -3.0, 9.8], fwd: [0.52, 0.72, 0.46], roll: -0.28 },
  { frame: 196, loc: [15.0, 19.5, 17.8], fwd: [0.48, 0.74, 0.46], roll: -0.38 },
  { frame: 240, loc: [27.0, 49.0, 21.0], fwd: [0.44, 0.84, 0.30], roll: -0.30 },
  { frame: FRAMES, loc: [56.0, 107.0, 20.5], fwd: [0.40, 0.90, 0.18], roll: -0.24 },
], 'BEZIER');

// --- TWO GLOWING CYAN-WHITE PROTON TORPEDOES: LAUNCH f52 & f62 -> IMPACT f122 & f130 ---
await addAnimatedProtonTorpedo(cols.vfx, mats, {
  name: 'S18_Torpedo1',
  p0: [-10.1, -23.3, 3.3],
  p1: [domeWorld[0] + 0.05, domeWorld[1] - 0.15, domeWorld[2] - 0.05],
  fLaunch: 52,
  fHit: 122,
  radius: 0.26,
});
await addAnimatedProtonTorpedo(cols.vfx, mats, {
  name: 'S18_Torpedo2',
  p0: [-9.8, -22.0, 2.9],
  p1: [domeWorld[0] + 0.32, domeWorld[1] - 0.28, domeWorld[2] + 0.24],
  fLaunch: 62,
  fHit: 130,
  radius: 0.26,
});

// --- GRAVITY-WELL COLLAPSE: ELECTRIC CYAN CHAIN-REACTION BLAST + SECONDARY FIERY HULL EXPLOSIONS ---
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S18_GravityWellCollapse',
  center: blastCenter,
  startFrame: 122,
  endFrame: FRAMES,
  maxRadius: 5.5,
  electricCyan: true,
  withShockwave: true,
  debrisCount: 38,
  seed: 581,
});

await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S18_HullBlast2',
  center: [13.6, 23.0, 9.2],
  startFrame: 152,
  endFrame: FRAMES,
  maxRadius: 4.5,
  electricCyan: false,
  withShockwave: false,
  debrisCount: 26,
  seed: 682,
});

await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S18_HullBlast3',
  center: [14.2, 23.6, 9.8],
  startFrame: 184,
  endFrame: FRAMES,
  maxRadius: 3.0,
  electricCyan: false,
  withShockwave: false,
  debrisCount: 16,
  seed: 783,
});

// --- LIGHT ESCORT LASER EXCHANGE AROUND THE RUN (pre-impact) ---
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S18_RogueFire',
  origin: [-10, -24, 4],
  target: [15, 22, 8],
  count: 12,
  frameStart: 1,
  frameEnd: 100,
  travelFrames: 9,
  boltLen: 7.0,
  radius: 0.07,
  spreadOrigin: 6.0,
  spreadTarget: 6.0,
  seed: 181,
  impactMat: mats.blastOrange,
  impactRadius: 0.8,
});

await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S18_InterdictorFlak',
  origin: [15, 22, 9],
  target: [-8, -26, 4],
  count: 14,
  frameStart: 1,
  frameEnd: 130,
  travelFrames: 9,
  boltLen: 8.0,
  radius: 0.085,
  spreadOrigin: 6.0,
  spreadTarget: 14.0,
  seed: 182,
});

// --- CAMERA: TRACKS THE DIVE, TORPEDO RUN & COLLAPSE WITH IMPACT TREMORS ---
keyCameraTrack(cam, [
  { frame: 1, loc: [-10, -42, 7], target: [0, 16, 7], roll: 0.0, lens: 32 },
  { frame: 122, loc: [-6, -36, 6], target: [4, 18, 8], roll: 0.02, lens: 32 },
  { frame: 220, loc: [-4.5, -32.5, 7], target: [7, 20, 6], roll: -0.03, lens: 32.5 },
  { frame: FRAMES, loc: [-2, -26, 9], target: [10, 22, 2], roll: -0.05, lens: 33 },
], {
  interp: 'BEZIER',
  shakes: [
    { start: 122, end: 172, amp: 0.36 },
    { start: 152, end: 192, amp: 0.24 },
    { start: 184, end: 222, amp: 0.18 },
  ],
});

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
