// SHOT 09 (1:14-1:24, 240 frames @ 24fps): DOGFIGHT OVER THE MC80B MON CALAMARI CRUISER
// High-speed sweeping camera gliding closely along the organic blistered dorsal hull of the New Republic MC80B
// Mon Calamari Star Cruiser over Orinda's blue limb! Four Rogue Squadron X-wings and five crimson-striped 181st
// TIE Interceptors weave over the blisters in tight banking pursuit, exchanging red & green laser streaks while
// the MC80B hammers an ISD-II looming in the upper background with crimson & cyan-blue ion broadsides!
import { initShotScene, keyCameraTrack, keyShipTrack, addInstance, FILM_DIR } from '../film_common.js';
import { buildMC80B, buildISD2, buildXWing, buildTIEInterceptor181 } from '../film_assets.js';
import { addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_09';
const FRAMES = 240;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 32.0,
  motionBlur: true,
  shutter: 0.5,
  comp: { bloomThreshold: 2.4, bloomStrength: 0.30, streakThreshold: 6.0, streakStrength: 0.16 },
});

// ---- New Republic MC80B Mon Calamari Star Cruiser gliding diagonally across Orinda's blue limb ----
const mc80 = await buildMC80B('S09_MC80B', mats, cols.rep, { length: 26, seed: 8080 });
keyShipTrack(mc80, [
  { frame: 1, loc: [0, -4, 0], fwd: [0.14, 0.985, 0.05], roll: 0.15 },
  { frame: FRAMES, loc: [2, 12, 1], fwd: [0.14, 0.985, 0.05], roll: 0.15 },
]);

// ---- Imperial ISD-II looming huge in the upper background, guns bearing down on the cruiser ----
const isd = await buildISD2('S09_ISDII', mats, cols.imp, { length: 38, seed: 1605 });
keyShipTrack(isd, [
  { frame: 1, loc: [32, 100, 11], fwd: [-0.78, -0.56, -0.28], roll: 0.22 },
  { frame: FRAMES, loc: [26, 94, 9], fwd: [-0.78, -0.56, -0.28], roll: 0.22 },
]);

// ---- 4 Rogue Squadron X-wings weaving hot over the dorsal blisters ----
const xwProto = await buildXWing('S09_XWing_Rogue1', mats, cols.rep, { scale: 0.92 });
const xwTracks = [
  {
    name: 'S09_XWing_Rogue1',
    keys: [
      { frame: 1, loc: [-3.8, -2, 7.2], fwd: [0.42, 0.90, -0.08], roll: 0.42 },
      { frame: 120, loc: [5.2, 12, 6.2], fwd: [0.06, 0.99, 0.05], roll: -0.30 },
      { frame: FRAMES, loc: [0.4, 27, 7.6], fwd: [-0.34, 0.93, -0.10], roll: -0.48 },
    ],
  },
  {
    name: 'S09_XWing_Rogue2',
    keys: [
      { frame: 1, loc: [-0.8, 3, 9.4], fwd: [0.35, 0.92, -0.12], roll: 0.50 },
      { frame: 120, loc: [7.6, 16, 8.6], fwd: [0.14, 0.98, 0.02], roll: -0.38 },
      { frame: FRAMES, loc: [3.8, 31, 7.0], fwd: [0.40, 0.90, -0.08], roll: 0.36 },
    ],
  },
  {
    name: 'S09_XWing_Rogue3',
    keys: [
      { frame: 1, loc: [-6.4, -4, 6.0], fwd: [0.38, 0.91, 0.10], roll: -0.25 },
      { frame: 120, loc: [1.8, 9, 5.8], fwd: [0.22, 0.97, -0.06], roll: 0.45 },
      { frame: FRAMES, loc: [6.8, 24, 7.4], fwd: [-0.20, 0.97, 0.04], roll: -0.35 },
    ],
  },
  {
    name: 'S09_XWing_Rogue4',
    keys: [
      { frame: 1, loc: [-7.2, 1, 8.6], fwd: [0.30, 0.94, -0.06], roll: 0.30 },
      { frame: 120, loc: [3.2, 11, 8.2], fwd: [0.25, 0.96, -0.10], roll: -0.42 },
      { frame: FRAMES, loc: [8.4, 25, 7.8], fwd: [0.12, 0.98, 0.08], roll: 0.40 },
    ],
  },
];
xwTracks.forEach((t, i) => {
  const ob = i === 0 ? xwProto : addInstance(xwProto, t.name, cols.rep, t.keys[0].loc, t.keys[0].fwd, t.keys[0].roll, 1.0);
  keyShipTrack(ob, t.keys);
});

// ---- 5 crimson-striped 181st TIE/IN Interceptors banking away in tight evasive pursuit curves ----
const tieProto = await buildTIEInterceptor181('S09_TIE181_01', mats, cols.imp, { scale: 0.90 });
const tieTracks = [
  {
    name: 'S09_TIE181_01',
    keys: [
      { frame: 1, loc: [3.2, 5.5, 7.4], fwd: [-0.30, 0.94, -0.06], roll: -0.45 },
      { frame: 120, loc: [-1.4, 18.5, 6.8], fwd: [-0.38, 0.91, 0.08], roll: 0.42 },
      { frame: FRAMES, loc: [5.4, 34, 8.0], fwd: [0.34, 0.93, -0.10], roll: -0.38 },
    ],
  },
  {
    name: 'S09_TIE181_02',
    keys: [
      { frame: 1, loc: [5.8, 8.5, 8.8], fwd: [-0.22, 0.96, 0.06], roll: -0.35 },
      { frame: 120, loc: [1.4, 22.0, 9.2], fwd: [0.20, 0.97, -0.04], roll: -0.44 },
      { frame: FRAMES, loc: [1.5, 37.5, 7.2], fwd: [-0.36, 0.92, 0.04], roll: 0.46 },
    ],
  },
  {
    name: 'S09_TIE181_03',
    keys: [
      { frame: 1, loc: [1.8, 2.5, 6.2], fwd: [-0.42, 0.90, -0.08], roll: -0.52 },
      { frame: 120, loc: [4.2, 15.0, 5.8], fwd: [-0.18, 0.97, 0.08], roll: 0.36 },
      { frame: FRAMES, loc: [-1.6, 31.0, 8.4], fwd: [-0.44, 0.88, -0.12], roll: -0.44 },
    ],
  },
  {
    name: 'S09_TIE181_04',
    keys: [
      { frame: 1, loc: [7.4, 10.0, 8.4], fwd: [-0.28, 0.93, 0.04], roll: 0.30 },
      { frame: 120, loc: [-0.4, 25.0, 7.8], fwd: [0.16, 0.97, -0.08], roll: -0.40 },
      { frame: FRAMES, loc: [6.4, 40.0, 8.4], fwd: [0.24, 0.94, 0.06], roll: 0.38 },
    ],
  },
  {
    name: 'S09_TIE181_05',
    keys: [
      { frame: 1, loc: [2.4, 1.0, 7.6], fwd: [-0.34, 0.92, -0.04], roll: 0.42 },
      { frame: 120, loc: [4.0, 13.0, 7.7], fwd: [0.10, 0.99, 0.04], roll: -0.34 },
      { frame: FRAMES, loc: [3.6, 28.5, 8.2], fwd: [-0.26, 0.94, -0.06], roll: -0.42 },
    ],
  },
];
tieTracks.forEach((t, i) => {
  const ob = i === 0 ? tieProto : addInstance(tieProto, t.name, cols.imp, t.keys[0].loc, t.keys[0].fwd, t.keys[0].roll, 1.0);
  keyShipTrack(ob, t.keys);
});

// ---- Rapid dogfight laser streaks (red X-wing cannons <-> green TIE cannons) ----
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S09_RogueRed',
  origin: [-2, 8, 7],
  target: [4, 32, 7.5],
  count: 80,
  frameStart: 16,
  frameEnd: 234,
  travelFrames: 7,
  boltLen: 5.5,
  radius: 0.075,
  spreadOrigin: 11,
  spreadTarget: 10,
  seed: 901,
  impactMat: mats.blastOrange,
  impactRadius: 0.35,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S09_TIERed',
  origin: [3, 34, 8],
  target: [0, 12, 6.8],
  count: 84,
  frameStart: 14,
  frameEnd: 234,
  travelFrames: 7,
  boltLen: 5.5,
  radius: 0.075,
  spreadOrigin: 11,
  spreadTarget: 10,
  seed: 902,
  impactMat: mats.blastOrange,
  impactRadius: 0.35,
});

// ---- MC80B fires crimson & electric cyan-blue broadsides up at the ISD-II; green return fire rains down ----
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S09_MC80Red',
  origin: [0, 2, 2],
  target: [28, 95, 10],
  count: 40,
  frameStart: 18,
  frameEnd: 232,
  travelFrames: 16,
  boltLen: 8.0,
  radius: 0.20,
  spreadOrigin: 6,
  spreadTarget: 10,
  seed: 903,
  impactMat: mats.blastOrange,
  impactRadius: 1.0,
});
await addAnimatedSalvo(cols.vfx, mats.ionBlue, {
  prefix: 'S09_MC80Ion',
  origin: [1, 4, 2],
  target: [28, 95, 10],
  count: 22,
  frameStart: 40,
  frameEnd: 226,
  travelFrames: 18,
  boltLen: 9.0,
  radius: 0.24,
  spreadOrigin: 6,
  spreadTarget: 9,
  seed: 904,
  impactMat: mats.ionBlue,
  impactRadius: 1.2,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S09_ISDIIGreen',
  origin: [28, 94, 9],
  target: [2, 10, 3],
  count: 36,
  frameStart: 26,
  frameEnd: 232,
  travelFrames: 16,
  boltLen: 8.0,
  radius: 0.20,
  spreadOrigin: 11,
  spreadTarget: 6,
  seed: 905,
  impactMat: mats.blastOrange,
  impactRadius: 0.9,
});

// ---- High-speed sweeping glide closely along the MC80B's dorsal blisters with subtle banking roll ----
keyCameraTrack(cam, [
  { frame: 1, loc: [-6.8, -14, 5.6], target: [1.4, 4, 4.4], roll: 0.05, lens: 32 },
  { frame: 120, loc: [-6.0, 0, 5.9], target: [2.4, 16, 4.2], roll: 0.0, lens: 30 },
  { frame: FRAMES, loc: [-4.2, 14, 5.4], target: [3.8, 30, 3.8], roll: -0.05, lens: 28 },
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
