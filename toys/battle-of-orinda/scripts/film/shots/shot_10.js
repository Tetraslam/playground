// SHOT 10 (1:24-1:34, 240 frames @ 24fps): REAPER BRIDGE — PELLAEON SPRINGS THE TRAP
// Tense slow push-in along the left side of the glowing cyan holo-table inside Reaper's dark, gleaming bridge.
// Fleet Admiral Pellaeon stands calm and backlit before the panoramic viewport as Lusankya & Endurance trade
// furious green/red crossfire over Orinda's horizon — then at frame 148 ("Spring the net") SIX glowing red
// Interdictor spheres SNAP ON around Lusankya on the cyan 3D holographic tactical table!
import bpy from 'bpy';
import { initShotScene, keyCameraTrack, keyShipTrack, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildEnduranceFracturable } from '../film_assets.js';
import { buildBridgeInterior } from '../film_interiors.js';
import { addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_10';
const FRAMES = 240;
const samples = (typeof params !== 'undefined' && params.samples) || 64; // interior needs slightly cleaner samples!
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 26.0,
  clipStart: 0.05,
  motionBlur: false,
  comp: { bloomThreshold: 2.2, bloomStrength: 0.30, streakThreshold: 6.0, streakStrength: 0.16 },
});

// Build Reaper's dark gleaming command bridge facing +Y; red Interdictor net hologram snaps ON at frame 148!
await buildBridgeInterior('S10_Reaper_Bridge', cols.interiors, {
  isImperial: true,
  commander: 'pellaeon',
  location: [0, 0, 0],
  yaw: 0,
  showNet: false,
  redAlert: false,
  netSnapFrame: 148,
  frameEnd: FRAMES,
});

// ---- Outside the panoramic viewport: Lusankya & Endurance locked in furious crossfire over Orinda's horizon ----
const lusankya = await buildExecutorSSD('S10_Lusankya', mats, cols.rep, { length: 100, isRepublic: true, seed: 4401 });
keyShipTrack(lusankya, [
  { frame: 1, loc: [46, 235, 12], fwd: [-0.74, -0.66, 0.06], roll: -0.28 },
  { frame: FRAMES, loc: [18, 208, 15], fwd: [-0.74, -0.66, 0.06], roll: -0.28 },
]);

const endur = await buildEnduranceFracturable('S10_Endurance', mats, cols.rep, { length: 21, seed: 1040 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [-20, 196, 2], fwd: [-0.66, -0.72, 0.06], roll: -0.18 },
  { frame: FRAMES, loc: [-40, 172, 6], fwd: [-0.66, -0.72, 0.06], roll: -0.18 },
]);

// ---- Furious crossfire: Reaper's green batteries vs Lusankya's red/ion & Endurance's red batteries ----
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S10_ReapGreenA',
  origin: [12, 62, 4],
  target: [32, 220, 13],
  count: 48,
  frameStart: 12,
  frameEnd: 236,
  travelFrames: 13,
  boltLen: 12.0,
  radius: 0.42,
  spreadOrigin: 30,
  spreadTarget: 30,
  seed: 1011,
  impactMat: mats.blastOrange,
  impactRadius: 1.6,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S10_ReapGreenB',
  origin: [-14, 72, -6],
  target: [30, 220, 12],
  count: 30,
  frameStart: 30,
  frameEnd: 232,
  travelFrames: 13,
  boltLen: 11.0,
  radius: 0.36,
  spreadOrigin: 24,
  spreadTarget: 28,
  seed: 1012,
  impactMat: mats.blastOrange,
  impactRadius: 1.5,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S10_LusRed',
  origin: [34, 222, 12],
  target: [6, 62, 2],
  count: 48,
  frameStart: 20,
  frameEnd: 236,
  travelFrames: 12,
  boltLen: 12.0,
  radius: 0.42,
  spreadOrigin: 30,
  spreadTarget: 22,
  seed: 1013,
  impactMat: mats.blastOrange,
  impactRadius: 1.2,
});
await addAnimatedSalvo(cols.vfx, mats.ionBlue, {
  prefix: 'S10_LusIon',
  origin: [24, 214, 10],
  target: [8, 60, 2],
  count: 22,
  frameStart: 48,
  frameEnd: 226,
  travelFrames: 14,
  boltLen: 14.0,
  radius: 0.50,
  spreadOrigin: 26,
  spreadTarget: 18,
  seed: 1014,
  impactMat: mats.ionBlue,
  impactRadius: 1.6,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S10_EndRed',
  origin: [-26, 188, 3],
  target: [8, 66, 2],
  count: 24,
  frameStart: 36,
  frameEnd: 230,
  travelFrames: 12,
  boltLen: 9.0,
  radius: 0.28,
  spreadOrigin: 16,
  spreadTarget: 18,
  seed: 1015,
  impactMat: mats.blastOrange,
  impactRadius: 1.0,
});

// ---- Crimson pulse flash as the six Interdictor spheres snap ON at frame 148 ----
const netFlashData = bpy.data.lights.new('S10_NetSnapFlash', 'POINT');
netFlashData.color = [1.0, 0.14, 0.08];
netFlashData.shadow_soft_size = 0.55;
const netFlashKeys = [[1, 0.0], [146, 0.0], [149, 240.0], [153, 85.0], [160, 26.0], [FRAMES, 20.0]];
for (const [f, e] of netFlashKeys) {
  netFlashData.energy = e;
  netFlashData.keyframe_insert('energy', { frame: f });
}
const netFlash = bpy.data.objects.new('S10_NetSnapFlash', netFlashData);
netFlash.location = [0, 4.1, 1.5];
cols.interiors.objects.link(netFlash);

// ---- Tense slow push-in along the left side of the holo-table toward Pellaeon & the raging battle ----
keyCameraTrack(cam, [
  { frame: 1, loc: [-1.05, 1.0, 1.85], target: [0.15, 6.3, 1.42], roll: 0.0, lens: 26 },
  { frame: FRAMES, loc: [-0.55, 2.8, 1.62], target: [0.35, 6.6, 1.32], roll: 0.0, lens: 30 },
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
