// SHOT 14 — CATASTROPHIC DESTRUCTION OF THE ENDURANCE (336 frames @ 14.0s @ 24fps) — THE SHOWSTOPPER
// Slow, devastating wide-medium tracking sweep past Endurance (length 24), framed center above Orinda's
// blazing sapphire limb with Reaper, Dominion and Lusankya trading distant broadsides across the upper sky.
// Frames 1-75: two fierce secondary hull detonations tear along her keel under green turbolaser fire.
// Frame 88: CRITICAL REACTOR DETONATION! Her bow and stern physically split and cant violently apart,
// exposing glowing molten internal ribs as a colossal volumetric plasma fireball, oblique shockwave ring
// and 72 ballistic tumbling hull plates erupt dead-center. Frame 132: trailing secondary blast on the
// torn aft section. Camera executes a slow majestic stunned pullback with heavy shockwave tremor at 88-138.
// Dialogue (Wedge): "...Admiral Bell? ...Admiral Bell, come in!"  (comm: static)
import { initShotScene, keyCameraTrack, keyShipTrack, setActionInterpolation, FILM_DIR } from '../film_common.js';
import { buildEnduranceFracturable, buildExecutorSSD, buildDominionDreadnought } from '../film_assets.js';
import { addAnimatedSalvo, addAnimatedExplosion } from '../film_vfx.js';

const SHOT = 'shot_14';
const FRAMES = 336;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 33.0,
  motionBlur: true,
  comp: { bloomThreshold: 2.6, bloomStrength: 0.32, streakThreshold: 7.0, streakStrength: 0.14 },
});

// --- HERO: ENDURANCE (length 24) center-frame at [0, 42, 4], framed cleanly above Orinda's blazing limb ---
const endur = await buildEnduranceFracturable('S14_Endurance', mats, cols.rep, { length: 24, seed: 1040 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [0, 42, 4], fwd: [0.48, -0.82, -0.18], roll: -0.34 },
  { frame: 88, loc: [0, 42, 4], fwd: [0.48, -0.82, -0.18], roll: -0.34 },
  { frame: FRAMES, loc: [-0.6, 41.4, 3.6], fwd: [0.48, -0.82, -0.18], roll: -0.37 },
], 'LINEAR');

// FRAME 88: the hull physically splits, exposing the molten breach; by frame 150 the bow & stern have canted
// violently apart, then drift apart further through the end of the shot.
endur.keyBreakup(88, FRAMES);
const sE = 24 / 20; // internal scale factor used by buildEnduranceFracturable
const cant = 0.45;  // fraction of the final displacement reached rapidly by frame 150
endur.fore.location = [-1.4 * sE * cant, 3.8 * sE * cant, -1.6 * sE * cant];
endur.fore.rotation_euler = [-0.28 * cant, -0.34 * cant, 0.22 * cant];
endur.aft.location = [0.8 * sE * cant, -2.2 * sE * cant, 0.9 * sE * cant];
endur.aft.rotation_euler = [0.18 * cant, 0.24 * cant, -0.14 * cant];
endur.fore.keyframe_insert('location', { frame: 150 });
endur.fore.keyframe_insert('rotation_euler', { frame: 150 });
endur.aft.keyframe_insert('location', { frame: 150 });
endur.aft.keyframe_insert('rotation_euler', { frame: 150 });
setActionInterpolation(endur.fore, 'BEZIER');
setActionInterpolation(endur.aft, 'BEZIER');

// --- DISTANT CAPITAL SHIPS trading broadsides across the upper sky ---
// REAPER upper-left, bow pointing right-down toward the carrier
const reaper = await buildExecutorSSD('S14_Reaper', mats, cols.imp, { length: 100, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-6, 234, 49], fwd: [0.40, -0.88, -0.18], roll: 0.34 },
  { frame: FRAMES, loc: [8, 216, 44], fwd: [0.40, -0.88, -0.18], roll: 0.32 },
], 'BEZIER');

// LUSANKYA center-top, sunlit dorsal city-sprawl banking down toward the fight
const lusankya = await buildExecutorSSD('S14_Lusankya', mats, cols.rep, { length: 105, isRepublic: true, seed: 4401 });
keyShipTrack(lusankya, [
  { frame: 1, loc: [121, 284, 60], fwd: [-0.62, -0.76, 0.06], roll: 0.42 },
  { frame: FRAMES, loc: [104, 262, 55], fwd: [-0.62, -0.76, 0.06], roll: 0.40 },
], 'BEZIER');

// DOMINION upper-right, pressing in from the far flank
const dominion = await buildDominionDreadnought('S14_Dominion', mats, cols.imp, { length: 74, seed: 7712 });
keyShipTrack(dominion, [
  { frame: 1, loc: [137, 161, 41], fwd: [-0.56, -0.80, -0.22], roll: -0.30 },
  { frame: FRAMES, loc: [124, 146, 37], fwd: [-0.56, -0.80, -0.22], roll: -0.28 },
], 'BEZIER');

// --- FRAMES 1-75: TWO FIERCE SECONDARY HULL DETONATIONS TEAR ALONG ENDURANCE'S KEEL ---
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S14_KeelBlast1',
  center: [-1.9, 44.3, 3.0],
  startFrame: 18,
  endFrame: 205,
  maxRadius: 3.2,
  withShockwave: false,
  debrisCount: 24,
  seed: 1411,
});
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S14_KeelBlast2',
  center: [2.2, 37.6, 1.8],
  startFrame: 56,
  endFrame: 215,
  maxRadius: 3.2,
  withShockwave: false,
  debrisCount: 24,
  seed: 1412,
});

// --- FRAME 88: CRITICAL REACTOR DETONATION — colossal volumetric plasma, oblique shockwave, 72 debris plates ---
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S14_ReactorDetonation',
  center: [0.5, 41.2, 4.2],
  startFrame: 88,
  endFrame: FRAMES,
  maxRadius: 9.8,
  withShockwave: true,
  debrisCount: 72,
  seed: 1488,
});
// Fast fresh debris / plasma burst right at ignition so shards streak outward with real speed on camera
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S14_FractureBurst',
  center: [0.5, 41.2, 4.2],
  startFrame: 88,
  endFrame: 138,
  maxRadius: 4.4,
  withShockwave: false,
  debrisCount: 36,
  seed: 1490,
});

// --- FRAME 132: SECONDARY TRAILING BLAST ON THE TORN AFT SECTION ---
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S14_TrailingBlast',
  center: [-3.2, 47.6, 6.2],
  startFrame: 132,
  endFrame: 240,
  maxRadius: 5.0,
  withShockwave: false,
  debrisCount: 24,
  seed: 1413,
});

// --- GREEN TURBOLASER HAMMER: Reaper & Dominion rake Endurance before, during and after the detonation ---
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S14_ReapSalvoA',
  origin: [-4, 214, 46],
  target: [0, 42, 4],
  count: 26,
  frameStart: 1,
  frameEnd: 128,
  travelFrames: 26,
  boltLen: 8.0,
  radius: 0.15,
  spreadOrigin: 20,
  spreadTarget: 10,
  seed: 1411,
  impactMat: mats.blastOrange,
  impactRadius: 1.2,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S14_DomSalvoA',
  origin: [124, 148, 36],
  target: [0.5, 41.5, 4],
  count: 26,
  frameStart: 1,
  frameEnd: 128,
  travelFrames: 20,
  boltLen: 7.5,
  radius: 0.14,
  spreadOrigin: 16,
  spreadTarget: 10,
  seed: 1422,
  impactMat: mats.blastOrange,
  impactRadius: 1.15,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S14_ReapSalvoB',
  origin: [-4, 214, 46],
  target: [0, 42, 4],
  count: 14,
  frameStart: 150,
  frameEnd: FRAMES,
  travelFrames: 26,
  boltLen: 8.0,
  radius: 0.15,
  spreadOrigin: 20,
  spreadTarget: 14,
  seed: 1423,
  impactMat: mats.blastOrange,
  impactRadius: 1.1,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S14_DomSalvoB',
  origin: [124, 148, 36],
  target: [0.5, 41.5, 4],
  count: 14,
  frameStart: 160,
  frameEnd: FRAMES,
  travelFrames: 20,
  boltLen: 7.5,
  radius: 0.14,
  spreadOrigin: 16,
  spreadTarget: 14,
  seed: 1424,
  impactMat: mats.blastOrange,
  impactRadius: 1.1,
});

// --- DISTANT BROADSIDES: Lusankya <-> Reaper and Lusankya <-> Dominion across the upper sky ---
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S14_LusToReaper',
  origin: [98, 262, 56],
  target: [0, 222, 46],
  count: 12,
  frameStart: 10,
  frameEnd: FRAMES,
  travelFrames: 22,
  boltLen: 10.0,
  radius: 0.30,
  spreadOrigin: 20,
  spreadTarget: 24,
  seed: 1431,
  impactMat: mats.blastOrange,
  impactRadius: 1.6,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S14_ReaperToLus',
  origin: [0, 222, 46],
  target: [98, 262, 56],
  count: 12,
  frameStart: 24,
  frameEnd: FRAMES,
  travelFrames: 22,
  boltLen: 10.0,
  radius: 0.30,
  spreadOrigin: 24,
  spreadTarget: 20,
  seed: 1432,
  impactMat: mats.blastOrange,
  impactRadius: 1.6,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S14_LusToDom',
  origin: [100, 260, 54],
  target: [128, 150, 38],
  count: 12,
  frameStart: 20,
  frameEnd: FRAMES,
  travelFrames: 18,
  boltLen: 10.0,
  radius: 0.30,
  spreadOrigin: 20,
  spreadTarget: 18,
  seed: 1433,
  impactMat: mats.blastOrange,
  impactRadius: 1.5,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S14_DomToLus',
  origin: [128, 150, 38],
  target: [100, 260, 54],
  count: 12,
  frameStart: 36,
  frameEnd: FRAMES,
  travelFrames: 18,
  boltLen: 10.0,
  radius: 0.30,
  spreadOrigin: 18,
  spreadTarget: 20,
  seed: 1434,
  impactMat: mats.blastOrange,
  impactRadius: 1.5,
});

// --- CAMERA: slow majestic stunned pullback from close bow-quarter to a wide memorial tableau; heavy shockwave tremor at 88-138 ---
keyCameraTrack(cam, [
  { frame: 1, loc: [-14, -6, 5.5], target: [4, 40, 5.5], roll: 0.015, lens: 32 },
  { frame: 88, loc: [-18, -14, 5.0], target: [3, 40, 5.0], roll: 0.0, lens: 31 },
  { frame: FRAMES, loc: [-30, -36, 3.5], target: [3, 40, 4.5], roll: -0.02, lens: 30 },
], {
  interp: 'BEZIER',
  shakes: [
    { start: 86, end: 144, amp: 0.55 },
    { start: 140, end: 180, amp: 0.22 },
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
