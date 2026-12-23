// SHOT 05 (0:36-0:44, 192 frames @ 24fps): ROGUE SQUADRON LOCKS S-FOILS IN ATTACK POSITION!
// Signature Star Wars hero tracking shot! Riding right beside three foreground Rogue Squadron T-65 X-wings
// as their wings mechanically split from 0° cruise into iconic ±18° X-attack configuration live on camera
// with Lusankya towering behind over Orinda's clouds!
// Dialogue (Tycho): "Copy, Lead. Rogue Squadron, lock S-foils in attack position. Stay tight on the dreadnought."
import { initShotScene, keyCameraTrack, keyShipTrack, FILM_DIR } from '../film_common.js';
import { buildXWingRigged, buildExecutorSSD, buildISD2 } from '../film_assets.js';

const SHOT = 'shot_05';
const FRAMES = 192;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 42.0,
  motionBlur: true,
});

// THREE RIGGED HERO ROGUE SQUADRON X-WINGS locking S-foils in staggered crisp choreography!
const xw1 = await buildXWingRigged('S05_Rogue1', mats, cols.rep, { scale: 1.25, initialAngleDeg: 0 });
const xw2 = await buildXWingRigged('S05_Rogue2', mats, cols.rep, { scale: 1.18, initialAngleDeg: 0 });
const xw3 = await buildXWingRigged('S05_Rogue3', mats, cols.rep, { scale: 1.12, initialAngleDeg: 0 });

// Smooth flight forward along +Y with subtle banking roll as wings lock open!
keyShipTrack(xw1.root, [
  { frame: 1, loc: [0, -68, 12], fwd: [0.16, 0.98, 0.04], roll: -0.18 },
  { frame: 96, loc: [5.5, -34, 13.5], fwd: [0.18, 0.98, 0.04], roll: -0.32 },
  { frame: FRAMES, loc: [12, 2, 15.2], fwd: [0.22, 0.97, 0.05], roll: -0.42 },
], 'BEZIER');
xw1.keySfoils(48, 92, 18.0); // Lead locks S-foils!

keyShipTrack(xw2.root, [
  { frame: 1, loc: [-2.2, -62.5, 13.8], fwd: [0.16, 0.98, 0.04], roll: -0.14 },
  { frame: 96, loc: [3.4, -28.5, 15.4], fwd: [0.18, 0.98, 0.04], roll: -0.26 },
  { frame: FRAMES, loc: [10.0, 7.5, 17.2], fwd: [0.22, 0.97, 0.05], roll: -0.38 },
], 'BEZIER');
xw2.keySfoils(58, 102, 18.0); // Wingman 2 locks right after Lead (clearly in frame!)

keyShipTrack(xw3.root, [
  { frame: 1, loc: [4.2, -62.0, 10.6], fwd: [0.16, 0.98, 0.04], roll: -0.22 },
  { frame: 96, loc: [9.8, -28.0, 12.2], fwd: [0.18, 0.98, 0.04], roll: -0.35 },
  { frame: FRAMES, loc: [16.5, 8.0, 14.0], fwd: [0.22, 0.97, 0.05], roll: -0.45 },
], 'BEZIER');
xw3.keySfoils(66, 110, 18.0); // Wingman 3 locks in cascade!

// Lusankya looming heroically to the right-background & Imperial fleet glinting far ahead!
const lusankya = await buildExecutorSSD('S05_Lusankya', mats, cols.rep, { length: 112, isRepublic: true, seed: 4401 });
keyShipTrack(lusankya, [
  { frame: 1, loc: [68, 48, 8], fwd: [0.14, 0.98, 0.04], roll: 0.24 },
  { frame: FRAMES, loc: [74, 88, 10], fwd: [0.14, 0.98, 0.04], roll: 0.24 },
]);
const reaperFar = await buildExecutorSSD('S05_ReaperFar', mats, cols.imp, { length: 112, isRepublic: false, seed: 1983 });
keyShipTrack(reaperFar, [
  { frame: 1, loc: [-65, 290, 48], fwd: [0.78, -0.58, -0.18], roll: 0.35 },
  { frame: FRAMES, loc: [-42, 272, 43], fwd: [0.78, -0.58, -0.18], roll: 0.35 },
]);
const isdFar = await buildISD2('S05_ISDFar', mats, cols.imp, { length: 24, seed: 1601 });
keyShipTrack(isdFar, [
  { frame: 1, loc: [-18, 220, 32], fwd: [0.72, -0.65, -0.16], roll: 0.30 },
  { frame: FRAMES, loc: [0, 204, 28], fwd: [0.72, -0.65, -0.16], roll: 0.30 },
]);

// Dynamic wing-camera tracking alongside Rogue Leader, sweeping from 3/4-rear-port to tight 3/4-aft as S-foils snap open!
keyCameraTrack(cam, [
  { frame: 1, loc: [-6.8, -75.5, 10.6], target: [0.4, -67.0, 12.0], roll: -0.04, lens: 40 },
  { frame: 96, loc: [-1.4, -42.5, 11.8], target: [6.0, -33.0, 13.5], roll: -0.06, lens: 44 },
  { frame: FRAMES, loc: [6.2, -7.2, 13.4], target: [12.5, 3.0, 15.2], roll: -0.08, lens: 46 },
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
    frames: [1, 80, 175],
  });
  return { shot: SHOT, blend: blendPath, preview: sheet.path };
}
return { shot: SHOT, blend: blendPath, frames: FRAMES };
