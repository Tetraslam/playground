// SHOT 08 (1:04-1:14, 240 frames @ 24fps): 181ST INTERCEPTOR DIVE FROM REAPER'S SHADOW
// Thrilling dynamic tracking shot beneath Reaper's colossal dark-steel ventral hull filling the top half of frame!
// A screaming squadron of 10 crimson-striped 181st TIE/IN Interceptors dives steeply out of Reaper's shadow
// (Z 34 -> -14), banking hard straight past the camera with real 3D motion blur, green laser bolts streaking ahead!
import { initShotScene, keyCameraTrack, keyShipTrack, addInstance, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildTIEInterceptor181 } from '../film_assets.js';
import { addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_08';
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
  shutter: 0.6,
  comp: { bloomThreshold: 2.4, bloomStrength: 0.30, streakThreshold: 6.5, streakStrength: 0.16 },
});

// ---- Reaper's colossal dark-steel hull towering across the entire top half of frame! ----
const reaper = await buildExecutorSSD('S08_Reaper', mats, cols.imp, { length: 120, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [0, 68, 36], fwd: [0.97, -0.20, -0.05], roll: 0.15 },
  { frame: FRAMES, loc: [5, 64, 34.5], fwd: [0.97, -0.20, -0.05], roll: 0.15 },
]);

// ---- 10 crimson-striped 181st Fighter Group TIE/IN Interceptors diving out of Reaper's ventral shadow ----
// Base dive path: Z 33 -> 11 -> -14 while screaming forward past the camera lane (y 40 -> -46)!
const tieProto = await buildTIEInterceptor181('S08_TIE181_01', mats, cols.imp, { scale: 1.55 });
const tieOffsets = [
  // [dx, dy, dz, roll] — staggered dive lanes, three scream right past the lens!
  [3.0, 0.0, 5.0, 0.55],    // near-miss #1: thunders just over the lens!
  [12.0, 4.0, 3.0, 0.44],
  [19.0, -3.0, 0.0, 0.30],
  [7.0, 6.0, -4.0, -0.48],
  [-10.0, 2.0, 2.0, -0.38],
  [-16.0, -3.0, -2.0, -0.44],
  [-12.0, 6.0, 4.0, -0.52],
  [16.0, 5.0, -5.0, 0.40],
  [-19.0, 5.0, -4.0, -0.34],
  [6.0, 7.0, 2.0, 0.60],    // near-miss #2: skims just starboard of the lens!
];
tieOffsets.forEach(([dx, dy, dz, roll], i) => {
  const loc1 = [0 + dx, 40 + dy, 33 + dz];
  const loc2 = [0 + dx * 1.03, 6 + dy * 0.6, 11 + dz];
  const loc3 = [0 + dx * 1.1, -46 + dy * 0.4, -14 + dz * 0.9];
  const fwd1 = [0.0, -0.84, -0.54];
  const fwd2 = [0.0, -0.90, -0.44];
  const fwd3 = [0.03, -0.97, -0.22];
  const ob = i === 0 ? tieProto : addInstance(tieProto, `S08_TIE181_${String(i + 1).padStart(2, '0')}`, cols.imp, loc1, fwd1, roll, 1.0);
  keyShipTrack(ob, [
    { frame: 1, loc: loc1, fwd: fwd1, roll },
    { frame: 120, loc: loc2, fwd: fwd2, roll: roll * 0.62 },
    { frame: FRAMES, loc: loc3, fwd: fwd3, roll: roll * 0.85 },
  ]);
});

// ---- Vivid emerald-green laser bolts streaking ahead of the swarm toward the distant New Republic ships ----
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S08_TIE181_VolleyA',
  origin: [-4, 4, 10],
  target: [-20, -150, -40],
  count: 40,
  frameStart: 70,
  frameEnd: 238,
  travelFrames: 14,
  boltLen: 14.0,
  radius: 0.22,
  spreadOrigin: 22,
  spreadTarget: 22,
  seed: 811,
  impactMat: mats.blastOrange,
  impactRadius: 1.2,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S08_TIE181_VolleyB',
  origin: [8, -8, 2],
  target: [-8, -160, -44],
  count: 28,
  frameStart: 92,
  frameEnd: 238,
  travelFrames: 12,
  boltLen: 12.0,
  radius: 0.18,
  spreadOrigin: 16,
  spreadTarget: 18,
  seed: 812,
  impactMat: mats.blastOrange,
  impactRadius: 1.0,
});

// ---- Camera tracks smoothly from Reaper's belly overhead down into the howling interceptor swarm ----
keyCameraTrack(cam, [
  { frame: 1, loc: [-2, -14, 5], target: [0, 70, 24], roll: 0.02, lens: 32 },
  { frame: 120, loc: [-2, -12, 5], target: [1, 10, 12], roll: -0.07, lens: 30 },
  { frame: FRAMES, loc: [0, -8, 4], target: [2, -40, -10], roll: 0.05, lens: 28 },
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
