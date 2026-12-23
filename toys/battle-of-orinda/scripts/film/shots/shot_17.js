// SHOT 17 (ACT IV, 0:12-0:24, 288 frames @ 24fps): THE CHASE — 181ST INTERCEPTORS ON ROGUE SQUADRON'S TAIL
// High-energy banking chase tracking right behind 3 Rogue Squadron X-wings weaving toward Interdictor #1 while
// 3 crimson-bloodstriped 181st TIE/IN Interceptors scream in hot pursuit from the foreground, emerald laser streaks
// clipping past the S-foils, an Imperial II-class Star Destroyer looming overhead-left firing flak, and Orinda's
// blazing blue limb tilting dramatically underneath!
import { initShotScene, keyCameraTrack, keyShipTrack, keySceneFloat, addInstance, FILM_DIR } from '../film_common.js';
import { buildXWing, buildTIEInterceptor181, buildInterdictorAnimated, buildISD2 } from '../film_assets.js';
import { addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_17';
const FRAMES = 288;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, scene, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 28.0,
  motionBlur: true,
  comp: { bloomThreshold: 2.6, bloomStrength: 0.30, streakThreshold: 7.0, streakStrength: 0.15 },
});

// --- THREE ROGUE SQUADRON T-65 X-WINGS WEAVING AHEAD ---
const xwProto = await buildXWing('S17_Rogue1', mats, cols.rep, { scale: 1.05 });
keyShipTrack(xwProto, [
  { frame: 1, loc: [2.0, -86.0, 13.6], fwd: [0.22, 0.97, 0.04], roll: -0.30 },
  { frame: 72, loc: [1.5, -71.0, 15.0], fwd: [0.30, 0.95, 0.06], roll: 0.34 },
  { frame: 144, loc: [10.1, -55.0, 10.8], fwd: [0.18, 0.98, 0.0], roll: -0.28 },
  { frame: 216, loc: [16.0, -39.0, 15.2], fwd: [0.28, 0.96, 0.06], roll: 0.30 },
  { frame: FRAMES, loc: [19.5, -23.0, 14.4], fwd: [0.20, 0.98, 0.03], roll: -0.24 },
], 'BEZIER');

const rogue2 = addInstance(xwProto, 'S17_Rogue2', cols.rep, [-3.8, -88.5, 14.4], [0.22, 0.97, 0.05], -0.18, 1.0);
keyShipTrack(rogue2, [
  { frame: 1, loc: [-3.8, -88.5, 14.4], fwd: [0.22, 0.97, 0.05], roll: -0.18 },
  { frame: 72, loc: [-3.8, -72.0, 13.8], fwd: [0.26, 0.96, 0.03], roll: 0.40 },
  { frame: 144, loc: [4.6, -57.0, 14.9], fwd: [0.20, 0.98, 0.04], roll: -0.34 },
  { frame: 216, loc: [13.5, -40.5, 14.0], fwd: [0.26, 0.96, 0.03], roll: 0.28 },
  { frame: FRAMES, loc: [15.5, -24.5, 15.8], fwd: [0.22, 0.97, 0.04], roll: -0.30 },
], 'BEZIER');

const rogue3 = addInstance(xwProto, 'S17_Rogue3', cols.rep, [6.5, -90.0, 15.4], [0.24, 0.97, 0.05], -0.34, 1.0);
keyShipTrack(rogue3, [
  { frame: 1, loc: [6.5, -90.0, 15.4], fwd: [0.24, 0.97, 0.05], roll: -0.34 },
  { frame: 72, loc: [13.0, -74.0, 15.4], fwd: [0.34, 0.94, 0.04], roll: 0.26 },
  { frame: 144, loc: [13.8, -58.5, 16.4], fwd: [0.16, 0.98, 0.05], roll: -0.24 },
  { frame: 216, loc: [21.2, -42.0, 15.2], fwd: [0.30, 0.95, 0.03], roll: 0.34 },
  { frame: FRAMES, loc: [23.0, -26.0, 16.8], fwd: [0.24, 0.97, 0.04], roll: -0.20 },
], 'BEZIER');

// --- THREE 181ST TIE/IN INTERCEPTORS SCREAMING IN HOT PURSUIT (foreground flanks!) ---
const tieProto = await buildTIEInterceptor181('S17_TIE1', mats, cols.imp, { scale: 1.05 });
keyShipTrack(tieProto, [
  { frame: 1, loc: [-5.5, -97.0, 10.0], fwd: [0.16, 0.98, 0.04], roll: 0.36 },
  { frame: 72, loc: [-2.5, -80.5, 11.4], fwd: [0.12, 0.99, 0.02], roll: -0.30 },
  { frame: 144, loc: [3.1, -65.0, 10.2], fwd: [0.20, 0.98, 0.03], roll: 0.34 },
  { frame: 216, loc: [7.2, -49.0, 11.8], fwd: [0.14, 0.99, 0.03], roll: -0.28 },
  { frame: FRAMES, loc: [12.5, -33.0, 11.8], fwd: [0.18, 0.98, 0.04], roll: 0.30 },
], 'BEZIER');

const tie2 = addInstance(tieProto, 'S17_TIE2', cols.imp, [6.5, -98.0, 12.8], [0.18, 0.98, 0.05], -0.32, 1.0);
keyShipTrack(tie2, [
  { frame: 1, loc: [6.5, -98.0, 12.8], fwd: [0.18, 0.98, 0.05], roll: -0.32 },
  { frame: 72, loc: [10.0, -81.5, 13.4], fwd: [0.20, 0.98, 0.03], roll: 0.28 },
  { frame: 144, loc: [15.0, -66.0, 12.9], fwd: [0.16, 0.98, 0.04], roll: -0.30 },
  { frame: 216, loc: [19.5, -50.0, 13.8], fwd: [0.22, 0.97, 0.03], roll: 0.26 },
  { frame: FRAMES, loc: [24.0, -34.0, 13.6], fwd: [0.18, 0.98, 0.03], roll: -0.32 },
], 'BEZIER');

const tie3 = addInstance(tieProto, 'S17_TIE3', cols.imp, [1.0, -96.0, 9.6], [0.14, 0.99, 0.03], -0.26, 1.0);
keyShipTrack(tie3, [
  { frame: 1, loc: [1.0, -96.0, 9.6], fwd: [0.14, 0.99, 0.03], roll: -0.26 },
  { frame: 72, loc: [4.8, -80.0, 10.4], fwd: [0.10, 0.99, 0.02], roll: 0.34 },
  { frame: 144, loc: [9.0, -65.0, 10.0], fwd: [0.18, 0.98, 0.03], roll: -0.30 },
  { frame: 216, loc: [13.5, -49.0, 10.8], fwd: [0.12, 0.99, 0.04], roll: 0.32 },
  { frame: FRAMES, loc: [18.0, -33.0, 10.8], fwd: [0.16, 0.98, 0.03], roll: -0.28 },
], 'BEZIER');

// --- INTERDICTOR #1 AHEAD — THE RUN'S OBJECTIVE ---
const interdictor = await buildInterdictorAnimated('S17_Interdictor1', mats, cols.imp, {
  length: 20,
  fieldProp: 'interdictor_field',
  seed: 4181,
});
keyShipTrack(interdictor.hull, [
  { frame: 1, loc: [16, -6, 17], fwd: [0.10, -0.94, -0.32], roll: 0.28 },
  { frame: FRAMES, loc: [16, -2, 17], fwd: [0.10, -0.94, -0.32], roll: 0.32 },
], 'BEZIER');
keySceneFloat(scene, interdictor.propName, [
  [1, 1.0], [80, 1.18], [160, 0.96], [240, 1.15], [FRAMES, 1.0],
]);

// --- IMPERIAL II-CLASS STAR DESTROYER LOOMING OMINOUSLY OVERHEAD-LEFT ---
const isd = await buildISD2('S17_ISD_Loom', mats, cols.imp, { length: 26, seed: 1601 });
keyShipTrack(isd, [
  { frame: 1, loc: [-12, 28, 38], fwd: [0.83, 0.48, -0.25], roll: 0.34 },
  { frame: 144, loc: [-8, 22, 34], fwd: [0.83, 0.48, -0.25], roll: 0.32 },
  { frame: FRAMES, loc: [-2, 14, 28], fwd: [0.83, 0.48, -0.25], roll: 0.30 },
], 'BEZIER');

// --- FIERCE EMERALD TIE LASER STREAKS CLIPPING PAST THE X-WINGS' S-FOILS ---
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S17_TIE_FireA',
  origin: [2, -88, 12.5],
  target: [8, -62, 13.5],
  count: 36,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 6,
  boltLen: 6.5,
  radius: 0.07,
  spreadOrigin: 11.0,
  spreadTarget: 11.0,
  seed: 171,
});

await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S17_TIE_FireB',
  origin: [8, -54, 13.0],
  target: [16, -26, 14.0],
  count: 28,
  frameStart: 120,
  frameEnd: FRAMES,
  travelFrames: 6,
  boltLen: 6.5,
  radius: 0.07,
  spreadOrigin: 11.0,
  spreadTarget: 12.0,
  seed: 175,
});

// --- STAR DESTROYER GREEN FLAK + INTERDICTOR FIRE ---
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S17_ISD_Flak',
  origin: [-10, 26, 34],
  target: [8, -52, 13],
  count: 22,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 11,
  boltLen: 9.0,
  radius: 0.12,
  spreadOrigin: 8.0,
  spreadTarget: 24.0,
  seed: 172,
  impactMat: mats.blastOrange,
  impactRadius: 1.0,
});

await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S17_Interdictor_Fire',
  origin: [16, -2, 18],
  target: [10, -55, 13.5],
  count: 16,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 10,
  boltLen: 8.0,
  radius: 0.09,
  spreadOrigin: 6.0,
  spreadTarget: 22.0,
  seed: 173,
});

// --- ROGUE SQUADRON CRIMSON COUNTER-FIRE ---
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S17_XW_Counter',
  origin: [8, -62, 13.5],
  target: [2, -88, 12],
  count: 20,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 6,
  boltLen: 6.0,
  radius: 0.07,
  spreadOrigin: 10.0,
  spreadTarget: 10.0,
  seed: 174,
});

await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S17_XW_Attack',
  origin: [10, -58, 13.5],
  target: [16, -12, 16],
  count: 18,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 9,
  boltLen: 7.0,
  radius: 0.075,
  spreadOrigin: 10.0,
  spreadTarget: 10.0,
  seed: 176,
  impactMat: mats.blastOrange,
  impactRadius: 0.9,
});

// --- DYNAMIC HIGH-ENERGY CHASE CAMERA: SHARP BANKING ROLL + SUBTLE COMBAT TREMOR ---
keyCameraTrack(cam, [
  { frame: 1, loc: [0, -112, 12], target: [5.5, -72, 13.4], roll: 0.14, lens: 28 },
  { frame: 72, loc: [4.0, -96, 12.8], target: [3.5, -56, 14.6], roll: -0.22, lens: 28 },
  { frame: 144, loc: [8.6, -80, 12.4], target: [12.0, -40, 12.8], roll: 0.20, lens: 28 },
  { frame: 216, loc: [13.0, -64, 13.4], target: [17.0, -24, 14.8], roll: -0.18, lens: 28 },
  { frame: FRAMES, loc: [17.5, -48, 13.8], target: [22.0, -8, 13.6], roll: 0.12, lens: 28 },
], {
  interp: 'BEZIER',
  shakes: [
    { start: 1, end: FRAMES, amp: 0.22 },
    { start: 130, end: 235, amp: 0.18 },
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
