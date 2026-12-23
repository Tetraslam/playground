// SHOT 11 — HYPERSPACE REVERSION: DOMINION & SIX INTERDICTORS SNAP IN! (288 frames @ 24fps)
// Jaw-dropping ambush reveal across dark space over Orinda's limb, with the distant New Republic fleet
// (Lusankya & intact Endurance) far lower-right. Frame 28: Colossal Star Dreadnought Dominion tears
// out of hyperspace center-left; frames 52..112: all six Immobilizer 418 Interdictors snap out in an
// unmistakable enclosing arc, their gravity-well globes flaring electric cyan as Admiral Rogriss reports:
// "Six Interdictors projecting full gravity wells. No one leaves the Orinda system."
import { initShotScene, keyCameraTrack, keyShipTrack, keySceneFloat, keyVisibility, FILM_DIR } from '../film_common.js';
import {
  buildExecutorSSD,
  buildEnduranceFracturable,
  buildDominionDreadnought,
  buildInterdictor418,
  buildInterdictorAnimated,
} from '../film_assets.js';
import { addHyperspaceReversion, addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_11';
const FRAMES = 288;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, scene, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 29.0,
  motionBlur: true,
  comp: { bloomThreshold: 2.8, bloomStrength: 0.30, streakThreshold: 7.5, streakStrength: 0.15 },
});

// --- DISTANT NEW REPUBLIC FLEET: Lusankya & intact Endurance far lower-right ---
const lusankya = await buildExecutorSSD('S11_Lusankya', mats, cols.rep, { length: 105, isRepublic: true, seed: 4401 });
keyShipTrack(lusankya, [
  { frame: 1, loc: [130, 286, -50], fwd: [-0.72, -0.66, 0.06], roll: -0.30 },
  { frame: FRAMES, loc: [116, 270, -48], fwd: [-0.72, -0.66, 0.06], roll: -0.30 },
], 'BEZIER');

const endur = await buildEnduranceFracturable('S11_Endurance', mats, cols.rep, { length: 21 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [92, 206, -20], fwd: [-0.76, -0.64, 0.08], roll: 0.18 },
  { frame: FRAMES, loc: [78, 190, -17], fwd: [-0.76, -0.64, 0.08], roll: 0.18 },
], 'BEZIER');

// --- FRAME 28: COLOSSAL STAR DREADNOUGHT DOMINION TEARS OUT OF HYPERSPACE CENTER-LEFT! ---
const dominion = await buildDominionDreadnought('S11_Dominion', mats, cols.imp, { length: 76, seed: 7712 });
await addHyperspaceReversion(
  cols.imp, mats, dominion,
  [-28, 128, 22], [0.68, -0.68, -0.18], 0.28, 28,
  { streakLen: 180, streakRad: 4.5, flashScale: 28, frameEnd: FRAMES },
);

// --- FRAMES 52..112: ALL SIX IMMOBILIZER 418 INTERDICTORS SNAP INTO AN ENCLOSING ARC! ---
// Hero #1 (right-center, nearest) uses the live animated gravity-well field; the other five carry the
// translucent static shimmer and wrap the entire sky around the New Republic fleet.
const idSpecs = [
  { name: 'S11_Interdictor_2',      loc: [-96, 78, 14],  fwd: [0.68, -0.70, -0.16], roll: -0.18, revert: 52,  len: 17.0, streak: 96,  hero: false },
  { name: 'S11_Interdictor_1_Hero', loc: [16, 44, 8],    fwd: [0.62, -0.76, -0.14], roll: 0.22,  revert: 64,  len: 19.0, streak: 110, hero: true  },
  { name: 'S11_Interdictor_3',      loc: [-70, 70, 31],  fwd: [0.64, -0.74, -0.14], roll: 0.30,  revert: 76,  len: 16.5, streak: 92,  hero: false },
  { name: 'S11_Interdictor_4',      loc: [49, 103, 39],  fwd: [0.70, -0.68, -0.15], roll: -0.26, revert: 88,  len: 17.5, streak: 98,  hero: false },
  { name: 'S11_Interdictor_5',      loc: [-9, 94, -9],   fwd: [0.66, -0.72, -0.12], roll: 0.20,  revert: 100, len: 17.0, streak: 96,  hero: false },
  { name: 'S11_Interdictor_6',      loc: [-66, 61, -11], fwd: [0.64, -0.74, -0.16], roll: -0.24, revert: 112, len: 16.5, streak: 92,  hero: false },
];

for (let i = 0; i < idSpecs.length; i++) {
  const sp = idSpecs[i];
  let shipObj;
  let fieldObj = null;
  if (sp.hero) {
    const h = await buildInterdictorAnimated(sp.name, mats, cols.imp, {
      length: sp.len,
      seed: 4181,
      fieldProp: 'interdictor_field',
    });
    shipObj = h.hull;
    fieldObj = h.fieldObj;
  } else {
    shipObj = await buildInterdictor418(sp.name, mats, cols.imp, {
      length: sp.len,
      withField: true,
      seed: 4180 + i,
    });
  }
  await addHyperspaceReversion(
    cols.imp, mats, shipObj,
    sp.loc, sp.fwd, sp.roll, sp.revert,
    {
      streakLen: sp.streak,
      streakRad: sp.hero ? 2.0 : 1.7,
      flashScale: sp.hero ? 13 : 11,
      postDrift: 8,
      frameEnd: FRAMES,
    },
  );
  // Parent-visibility is not inherited in Cycles renders: explicitly hide the field shell until reversion!
  if (fieldObj) keyVisibility(fieldObj, sp.revert, null);
}

// Hero Interdictor #1's 4 gravity-well globes flare bright electric cyan right as Rogriss confirms full gravity wells!
keySceneFloat(scene, 'interdictor_field', [[1, 0.0], [118, 0.0], [156, 1.0], [FRAMES, 1.0]]);

// --- AFTER THE NET CLOSES: long-range broadsides erupt across the trapped gap! ---
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S11_DomSalvo',
  origin: [-24, 122, 21],
  target: [112, 250, -36],
  count: 12,
  frameStart: 150,
  frameEnd: FRAMES,
  travelFrames: 18,
  boltLen: 7.0,
  radius: 0.16,
  spreadOrigin: 16,
  spreadTarget: 26,
  seed: 1101,
  impactMat: mats.blastOrange,
  impactRadius: 1.3,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S11_IdSalvo',
  origin: [16, 46, 8],
  target: [84, 194, -18],
  count: 10,
  frameStart: 168,
  frameEnd: FRAMES,
  travelFrames: 15,
  boltLen: 6.0,
  radius: 0.13,
  spreadOrigin: 10,
  spreadTarget: 20,
  seed: 1102,
  impactMat: mats.blastOrange,
  impactRadius: 1.2,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S11_RepSalvo',
  origin: [112, 250, -36],
  target: [-24, 124, 20],
  count: 10,
  frameStart: 172,
  frameEnd: FRAMES,
  travelFrames: 20,
  boltLen: 7.5,
  radius: 0.17,
  spreadOrigin: 28,
  spreadTarget: 18,
  seed: 1103,
  impactMat: mats.blastOrange,
  impactRadius: 1.3,
});

// --- CAMERA: smooth dramatic pull-back & pan with shock shakes at Dominion (f28) and the first Interdictor snap (f76) ---
keyCameraTrack(cam, [
  { frame: 1, loc: [12, -84, 14], target: [-12, 118, 17], roll: 0.025, lens: 29 },
  { frame: 100, loc: [0, -106, 11], target: [-22, 120, 15], roll: -0.01, lens: 27.5 },
  { frame: FRAMES, loc: [-14, -136, 8], target: [-32, 118, 13.5], roll: -0.03, lens: 31 },
], {
  interp: 'BEZIER',
  shakes: [
    { start: 22, end: 48, amp: 0.55 },
    { start: 68, end: 96, amp: 0.42 },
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
