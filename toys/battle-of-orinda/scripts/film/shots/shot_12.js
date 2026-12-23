// SHOT 12 — ENDURANCE CAUGHT IN THE CROSSFIRE (240 frames @ 24fps)
// Low-angle tracking orbit hugging intact Admiral Bell's fleet carrier Endurance as she glides slowly
// forward-left. Reaper looms upper-left and Dominion looms upper-right, both pouring relentless converged
// emerald-green turbolaser volleys onto her dorsal spine and bow flight deck while three secondary deck
// blasts tear along the hull. (Hull stays intact here — the breakup saves its climax for Shot 14!)
// Dialogue (Wedge): "Admiral Bell, they're bracketing you! Endurance, full burn out of that crossfire!"
import { initShotScene, keyCameraTrack, keyShipTrack, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildDominionDreadnought, buildEnduranceFracturable } from '../film_assets.js';
import { addAnimatedSalvo, addAnimatedExplosion } from '../film_vfx.js';

const SHOT = 'shot_12';
const FRAMES = 240;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 30.0,
  motionBlur: true,
  comp: { bloomThreshold: 2.8, bloomStrength: 0.30, streakThreshold: 7.5, streakStrength: 0.15 },
});

// --- HERO: ENDURANCE (length 23, INTACT throughout Shot 12) gliding slowly forward-left ---
// Roll tilts her dorsal spine & bow flight deck cleanly toward the low-angle camera below.
const endur = await buildEnduranceFracturable('S12_Endurance', mats, cols.rep, { length: 23, seed: 1040 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [11, 4, -0.2], fwd: [-0.84, -0.34, 0.06], roll: -0.60 },
  { frame: 120, loc: [4.1, 1.2, 0.3], fwd: [-0.84, -0.34, 0.06], roll: -0.62 },
  { frame: FRAMES, loc: [-3, -1.6, 0.8], fwd: [-0.84, -0.34, 0.06], roll: -0.64 },
], 'LINEAR');

// --- REAPER looming upper-left, batteries raking Endurance ---
const reaper = await buildExecutorSSD('S12_Reaper', mats, cols.imp, { length: 108, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-58, 92, 64], fwd: [0.70, -0.60, -0.28], roll: 0.30 },
  { frame: FRAMES, loc: [-44, 78, 58], fwd: [0.70, -0.60, -0.28], roll: 0.29 },
], 'BEZIER');

// --- DOMINION looming upper-right, converging fire from the far flank ---
const dominion = await buildDominionDreadnought('S12_Dominion', mats, cols.imp, { length: 70, seed: 7712 });
keyShipTrack(dominion, [
  { frame: 1, loc: [48, 84, 47], fwd: [-0.68, -0.66, -0.26], roll: -0.26 },
  { frame: FRAMES, loc: [42, 76, 44], fwd: [-0.68, -0.66, -0.26], roll: -0.25 },
], 'BEZIER');

// --- RELENTLESS CONVERGED EMERALD-GREEN TURBOLASER VOLLEYS FROM BOTH CAPITAL SHIPS ---
// Two staggered batteries per ship, impacts bursting orange across Endurance's hull.
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S12_ReapSalvoA',
  origin: [-52, 86, 58],
  target: [3, 0.5, 1.8],
  count: 30,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 23,
  boltLen: 9.0,
  radius: 0.14,
  spreadOrigin: 24,
  spreadTarget: 10,
  seed: 1211,
  impactMat: mats.blastOrange,
  impactRadius: 1.1,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S12_ReapSalvoB',
  origin: [-42, 76, 53],
  target: [1, 0.5, 2.0],
  count: 22,
  frameStart: 12,
  frameEnd: FRAMES,
  travelFrames: 21,
  boltLen: 8.0,
  radius: 0.12,
  spreadOrigin: 18,
  spreadTarget: 9,
  seed: 1222,
  impactMat: mats.blastOrange,
  impactRadius: 0.95,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S12_DomSalvoA',
  origin: [46, 80, 43],
  target: [3, 0.5, 1.8],
  count: 28,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 19,
  boltLen: 8.5,
  radius: 0.13,
  spreadOrigin: 20,
  spreadTarget: 10,
  seed: 1233,
  impactMat: mats.blastOrange,
  impactRadius: 1.05,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S12_DomSalvoB',
  origin: [40, 70, 39],
  target: [1, 0.5, 2.0],
  count: 20,
  frameStart: 16,
  frameEnd: FRAMES,
  travelFrames: 18,
  boltLen: 8.0,
  radius: 0.115,
  spreadOrigin: 16,
  spreadTarget: 9,
  seed: 1244,
  impactMat: mats.blastOrange,
  impactRadius: 0.9,
});

// --- THREE SECONDARY DECK EXPLOSIONS ERUPT ALONG THE HULL (frames 55, 118, 178) ---
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S12_DeckBlast1',
  center: [8.2, 1.8, 1.6],
  startFrame: 55,
  endFrame: 200,
  maxRadius: 3.0,
  withShockwave: false,
  debrisCount: 14,
  seed: 1251,
});
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S12_DeckBlast2',
  center: [4.5, 0.5, 1.8],
  startFrame: 118,
  endFrame: 240,
  maxRadius: 3.6,
  withShockwave: false,
  debrisCount: 14,
  seed: 1252,
});
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S12_DeckBlast3',
  center: [1.2, -1.2, 2.2],
  startFrame: 178,
  endFrame: 240,
  maxRadius: 2.6,
  withShockwave: false,
  debrisCount: 14,
  seed: 1253,
});

// --- URGENT SHAKY LOW-ANGLE ORBIT around Endurance ---
keyCameraTrack(cam, [
  { frame: 1, loc: [-9, -34, -8], target: [-4, 4, 4.5], roll: -0.02, lens: 30 },
  { frame: 80, loc: [-1, -37, -10.5], target: [-3, 4, 4], roll: 0.01, lens: 32 },
  { frame: 160, loc: [8, -34, -9.5], target: [4, 5, 4.5], roll: 0.02, lens: 32 },
  { frame: FRAMES, loc: [15, -29, -8], target: [9, 6, 4.5], roll: 0.03, lens: 30 },
], {
  interp: 'BEZIER',
  shakes: [
    { start: 54, end: 80, amp: 0.25 },
    { start: 116, end: 145, amp: 0.30 },
    { start: 176, end: 215, amp: 0.35 },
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
