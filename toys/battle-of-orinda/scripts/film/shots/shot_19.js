// SHOT 19 (ACT IV, 0:38-0:52, 336 frames @ 24fps): LUSANKYA & ROGUE SQUADRON JUMP TO HYPERSPACE!
// Triumphant, heroic wide profile sweep over Orinda's luminous cyan limb: the scarred 19-km Lusankya,
// MC80B cruiser, Assault Frigate and 6 Rogue Squadron X-wings line up the open corridor trading parting
// laser fire with Reaper & her ISD-II escorts — then snap into hyperspace in crisp staggered bursts:
// MC80B (f142) -> Assault Frigate (f164) -> Rogue X-wings (f184-206) -> LUSANKYA (f228, colossal sky-spanning
// blue-white jump) — leaving Reaper's green bolts streaking harmlessly through empty space!
import { initShotScene, keyCameraTrack, keyShipTrack, addInstance, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildMC80B, buildAssaultFrigate, buildXWing, buildISD2 } from '../film_assets.js';
import { addHyperspaceJump, addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_19';
const FRAMES = 336;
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
  comp: { bloomThreshold: 2.5, bloomStrength: 0.32, streakThreshold: 6.5, streakStrength: 0.16 },
});

// --- ESCAPE CORRIDOR AXIS: lower-left-mid -> upper-right-far [0.78, 0.56, 0.18] ---
const D0 = [0.78, 0.56, 0.18];
const dLen = Math.hypot(D0[0], D0[1], D0[2]);
const D = [D0[0] / dLen, D0[1] / dLen, D0[2] / dLen];
const P0 = [-44, 4, 3];
const along = (t, off) => [
  P0[0] + D[0] * t + off[0],
  P0[1] + D[1] * t + off[1],
  P0[2] + D[2] * t + off[2],
];

// --- IMPERIAL PURSUERS: REAPER & TWO ISD-IIs PRESSING FROM UPPER-LEFT ---
const reaper = await buildExecutorSSD('S19_Reaper', mats, cols.imp, { length: 116, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-55, 95, 48], fwd: [0.66, -0.60, -0.45], roll: 0.28 },
  { frame: FRAMES, loc: [-44, 86, 43], fwd: [0.66, -0.60, -0.45], roll: 0.28 },
], 'BEZIER');

const isd1 = await buildISD2('S19_ISD1', mats, cols.imp, { length: 26, seed: 1601 });
keyShipTrack(isd1, [
  { frame: 1, loc: [-26, 105, 40], fwd: [0.80, -0.51, -0.31], roll: 0.25 },
  { frame: FRAMES, loc: [-18, 96, 36], fwd: [0.80, -0.51, -0.31], roll: 0.25 },
], 'BEZIER');

const isd2 = addInstance(isd1, 'S19_ISD2', cols.imp, [-34, 152, 58], [0.82, -0.48, -0.29], 0.22, 1.0);
keyShipTrack(isd2, [
  { frame: 1, loc: [-34, 152, 58], fwd: [0.82, -0.48, -0.29], roll: 0.22 },
  { frame: FRAMES, loc: [-22, 140, 46], fwd: [0.82, -0.48, -0.29], roll: 0.22 },
], 'BEZIER');

// --- NEW REPUBLIC CORRIDOR: LUSANKYA (19 km), MC80B, ASSAULT FRIGATE & 6 X-WINGS ---
const lusankya = await buildExecutorSSD('S19_Lusankya', mats, cols.rep, { length: 112, isRepublic: true, seed: 4401 });
const lusLoc = along(92, [0, 0, -2]);
addHyperspaceJump(cols.rep, mats, lusankya, lusLoc, D, -0.22, 228, {
  preDrift: 12, leapDist: 560, streakRad: 10.5,
});

const mc80 = await buildMC80B('S19_MC80B', mats, cols.rep, { length: 23 });
const mcLoc = along(44, [0, 0, 3]);
addHyperspaceJump(cols.rep, mats, mc80, mcLoc, D, 0.16, 142, {
  preDrift: 12, leapDist: 520, streakRad: 4.6,
});

const af = await buildAssaultFrigate('S19_AssaultFrigate', mats, cols.rep, { length: 14.5 });
const afLoc = along(16, [0, 0, -3]);
addHyperspaceJump(cols.rep, mats, af, afLoc, D, 0.12, 164, {
  preDrift: 10, leapDist: 520, streakRad: 3.4,
});

// Six Rogue Squadron X-wings in crisp staggered hyperspace bursts (f184-f206); scale baked into mesh so
// addHyperspaceJump's scale keys ([1,1,1] -> stretch) preserve their 2x screen presence!
const xwProto = await buildXWing('S19_Rogue1', mats, cols.rep, { scale: 2.0 });
const xwSpecs = [
  [22, [-2, -2, 4.0], 0.28, 184],
  [27, [4, -2, 6.5], 0.24, 188],
  [31, [-7, 1, 3.0], 0.34, 192],
  [36, [2, -5, 7.5], 0.20, 197],
  [40, [-4, 3, 2.0], 0.30, 201],
  [46, [8, -3, 4.0], 0.22, 206],
];
for (let idx = 0; idx < xwSpecs.length; idx++) {
  const [t, off, roll, jumpFrame] = xwSpecs[idx];
  const loc = along(t, off);
  const ob = idx === 0
    ? xwProto
    : addInstance(xwProto, `S19_Rogue${idx + 1}`, cols.rep, loc, D, roll, 1.0);
  await addHyperspaceJump(cols.rep, mats, ob, loc, D, roll, jumpFrame, {
    preDrift: 10, leapDist: 520, streakRad: 2.4,
  });
}

// --- PARTING LASER EXCHANGE: GREEN FROM REAPER/ISDs, CRIMSON FROM THE NEW REPUBLIC SCREEN ---
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S19_FleetFire',
  origin: [10, 36, 12],
  target: [-40, 95, 44],
  count: 26,
  frameStart: 1,
  frameEnd: 210,
  travelFrames: 10,
  boltLen: 7.5,
  radius: 0.10,
  spreadOrigin: 30.0,
  spreadTarget: 24.0,
  seed: 191,
  impactMat: mats.blastOrange,
  impactRadius: 1.1,
});

await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S19_ReaperFire',
  origin: [-40, 82, 42],
  target: [10, 34, 13],
  count: 30,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 9,
  boltLen: 8.5,
  radius: 0.11,
  spreadOrigin: 18.0,
  spreadTarget: 30.0,
  seed: 192,
});

await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S19_ISDFlak',
  origin: [-22, 98, 37],
  target: [12, 32, 12],
  count: 22,
  frameStart: 130,
  frameEnd: FRAMES,
  travelFrames: 10,
  boltLen: 7.5,
  radius: 0.09,
  spreadOrigin: 10.0,
  spreadTarget: 26.0,
  seed: 193,
});

// Final harmless green volley streaking through the EMPTY corridor after Lusankya vanishes!
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S19_EmptySpaceVolley',
  origin: [-40, 82, 42],
  target: [14, 36, 14],
  count: 16,
  frameStart: 220,
  frameEnd: FRAMES,
  travelFrames: 9,
  boltLen: 8.5,
  radius: 0.11,
  spreadOrigin: 20.0,
  spreadTarget: 30.0,
  seed: 194,
});

// --- WIDE TRIUMPHANT PROFILE SWEEP OVER ORINDA'S LUMINOUS CYAN LIMB ---
keyCameraTrack(cam, [
  { frame: 1, loc: [-50, -58, 6], target: [-4, 20, 8], roll: 0.05, lens: 30 },
  { frame: 168, loc: [-36.5, -63, 5], target: [4.5, 27, 8.8], roll: 0.0, lens: 31.5 },
  { frame: FRAMES, loc: [-22, -66, 4], target: [14, 34, 10], roll: -0.04, lens: 33 },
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
