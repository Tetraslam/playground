// SHOT 06 (0:44-0:55, 264 frames @ 24fps): FIRST BROADSIDE EXCHANGE — REAPER vs LUSANKYA
// Wide epic 2.39:1 diagonal establishing battle shot over Orinda's sunlit limb!
// Fleet Admiral Pellaeon's Executor-class dreadnought Reaper sweeps across upper-left with two ISD-II escorts,
// exchanging full emerald turbolaser broadsides with General Antilles' Lusankya (intact Endurance & MC80B trailing)
// who answers with crimson turbolaser and electric cyan-blue ion cannon fire. Orbital crane tracks inward with shake!
import { initShotScene, keyCameraTrack, keyShipTrack, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildISD2, buildEnduranceFracturable, buildMC80B } from '../film_assets.js';
import { addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_06';
const FRAMES = 264;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 28.0,
  motionBlur: true,
  shutter: 0.5,
});

// ---- Imperial Remnant line: Reaper (Executor-class SSD) leading two flanking ISD-II escorts ----
const reaper = await buildExecutorSSD('S06_Reaper', mats, cols.imp, { length: 110, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-46, 130, 32], fwd: [0.88, -0.30, -0.20], roll: 0.42 },
  { frame: FRAMES, loc: [-28, 122, 28], fwd: [0.88, -0.30, -0.20], roll: 0.42 },
]);

const isd1 = await buildISD2('S06_ISD1', mats, cols.imp, { length: 26, seed: 1601 });
keyShipTrack(isd1, [
  { frame: 1, loc: [-92, 160, 46], fwd: [0.90, -0.28, -0.18], roll: 0.38 },
  { frame: FRAMES, loc: [-70, 148, 39], fwd: [0.90, -0.28, -0.18], roll: 0.38 },
]);

const isd2 = await buildISD2('S06_ISD2', mats, cols.imp, { length: 24, seed: 1602 });
keyShipTrack(isd2, [
  { frame: 1, loc: [-10, 146, 14], fwd: [0.84, -0.36, -0.22], roll: 0.44 },
  { frame: FRAMES, loc: [12, 136, 9], fwd: [0.84, -0.36, -0.22], roll: 0.44 },
]);

// ---- New Republic line: Lusankya closing from mid-right with Endurance & MC80B trailing behind ----
const lusankya = await buildExecutorSSD('S06_Lusankya', mats, cols.rep, { length: 110, isRepublic: true, seed: 4401 });
keyShipTrack(lusankya, [
  { frame: 1, loc: [72, 118, -6], fwd: [0.58, -0.78, 0.08], roll: 0.46 },
  { frame: FRAMES, loc: [52, 108, -4], fwd: [0.58, -0.78, 0.08], roll: 0.46 },
]);

const endur = await buildEnduranceFracturable('S06_Endurance', mats, cols.rep, { length: 21, seed: 1040 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [104, 136, -12], fwd: [0.58, -0.78, 0.08], roll: 0.30 },
  { frame: FRAMES, loc: [84, 126, -9], fwd: [0.58, -0.78, 0.08], roll: 0.30 },
]);

const mc80 = await buildMC80B('S06_MC80B', mats, cols.rep, { length: 22, seed: 8080 });
keyShipTrack(mc80, [
  { frame: 1, loc: [84, 160, -24], fwd: [0.58, -0.78, 0.08], roll: 0.28 },
  { frame: FRAMES, loc: [62, 150, -19], fwd: [0.58, -0.78, 0.08], roll: 0.28 },
]);

// ---- MASSIVE TURBOLASER BROADSIDE EXCHANGE (opens around frame 45) ----
// Imperial emerald-green volleys from Reaper & both ISD-II escorts hammering Lusankya's shields
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S06_ReapGreen',
  origin: [-42, 128, 28],
  target: [66, 114, -4],
  count: 56,
  frameStart: 45,
  frameEnd: 256,
  travelFrames: 15,
  boltLen: 11.0,
  radius: 0.30,
  spreadOrigin: 46,
  spreadTarget: 32,
  seed: 601,
  impactMat: mats.blastOrange,
  impactRadius: 1.7,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S06_ISD1Green',
  origin: [-74, 146, 40],
  target: [68, 114, -2],
  count: 30,
  frameStart: 56,
  frameEnd: 256,
  travelFrames: 15,
  boltLen: 9.0,
  radius: 0.24,
  spreadOrigin: 26,
  spreadTarget: 26,
  seed: 602,
  impactMat: mats.blastOrange,
  impactRadius: 1.4,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S06_ISD2Green',
  origin: [-8, 142, 20],
  target: [64, 112, -6],
  count: 28,
  frameStart: 60,
  frameEnd: 256,
  travelFrames: 15,
  boltLen: 9.0,
  radius: 0.24,
  spreadOrigin: 24,
  spreadTarget: 26,
  seed: 603,
  impactMat: mats.blastOrange,
  impactRadius: 1.4,
});

// New Republic crimson turbolaser broadsides from Lusankya roaring back into Reaper's line
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S06_LusRed',
  origin: [68, 114, -2],
  target: [-40, 126, 28],
  count: 56,
  frameStart: 52,
  frameEnd: 256,
  travelFrames: 14,
  boltLen: 11.0,
  radius: 0.30,
  spreadOrigin: 40,
  spreadTarget: 40,
  seed: 604,
  impactMat: mats.blastOrange,
  impactRadius: 1.8,
});
// Electric cyan-blue ion cannon volleys from Lusankya
await addAnimatedSalvo(cols.vfx, mats.ionBlue, {
  prefix: 'S06_LusIon',
  origin: [62, 118, -4],
  target: [-38, 128, 30],
  count: 24,
  frameStart: 72,
  frameEnd: 250,
  travelFrames: 16,
  boltLen: 13.0,
  radius: 0.38,
  spreadOrigin: 34,
  spreadTarget: 30,
  seed: 605,
  impactMat: mats.ionBlue,
  impactRadius: 2.1,
});

// ---- Sweeping orbital crane tracking inward with broadside impact shake ----
keyCameraTrack(cam, [
  { frame: 1, loc: [8, -72, 29], target: [13, 118, 13], roll: 0.02, lens: 28 },
  { frame: 132, loc: [13, -50, 22], target: [15, 112, 10], roll: 0.0, lens: 30 },
  { frame: FRAMES, loc: [17, -28, 15], target: [21, 106, 8], roll: -0.02, lens: 31 },
], { interp: 'BEZIER', shakes: [{ start: 70, end: 240, amp: 0.14 }] });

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
