// SHOT 03 (0:17-0:26, 216 frames @ 24fps): REAPER COMMAND BRIDGE INTERIOR
// Atmospheric push-in inside the dark KDY command bridge of Reaper! Backlit silhouette of
// Fleet Admiral Gilad Pellaeon standing hands-clasped before the panoramic viewport & cyan 3D holo-table,
// watching Lusankya and the New Republic fleet approach across Orinda's glowing limb outside!
// Dialogue (Pellaeon): "General Antilles has brought the Lusankya. Hold the reserve at the outer rim... wait for my mark."
import { initShotScene, keyCameraTrack, keyShipTrack, addInstance, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildEnduranceFracturable, buildMC80B } from '../film_assets.js';
import { buildBridgeInterior } from '../film_interiors.js';

const SHOT = 'shot_03';
const FRAMES = 216;
const samples = (typeof params !== 'undefined' && params.samples) || 64; // interior needs slightly cleaner samples!
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 32.0,
  clipStart: 0.05,
  motionBlur: false,
  comp: { bloomThreshold: 2.2, bloomStrength: 0.28, streakThreshold: 6.5, streakStrength: 0.14 },
});

// Build Reaper's iconic Star Destroyer Command Bridge right at origin facing +Y!
await buildBridgeInterior('S03_Reaper_Bridge', cols.interiors, {
  isImperial: true,
  commander: 'pellaeon',
  location: [0, 0, 0],
  yaw: 0,
  showNet: false,
  redAlert: false,
});

// Outside the panoramic transparisteel viewports: Lusankya, Endurance & MC80B approaching across Orinda's horizon!
const lusankya = await buildExecutorSSD('S03_Lusankya', mats, cols.rep, { length: 105, isRepublic: true, seed: 4401 });
keyShipTrack(lusankya, [
  { frame: 1, loc: [52, 240, 12], fwd: [-0.72, -0.66, 0.08], roll: -0.28 },
  { frame: FRAMES, loc: [20, 210, 15], fwd: [-0.72, -0.66, 0.08], roll: -0.32 },
]);

const endur = await buildEnduranceFracturable('S03_Endurance', mats, cols.rep, { length: 21 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [-26, 200, 4], fwd: [-0.65, -0.72, 0.06], roll: -0.18 },
  { frame: FRAMES, loc: [-48, 174, 7], fwd: [-0.65, -0.72, 0.06], roll: -0.18 },
]);

const mc80 = await buildMC80B('S03_MC80B', mats, cols.rep, { length: 23 });
keyShipTrack(mc80, [
  { frame: 1, loc: [-4, 175, -8], fwd: [-0.68, -0.70, 0.08], roll: -0.14 },
  { frame: FRAMES, loc: [-28, 148, -5], fwd: [-0.68, -0.70, 0.08], roll: -0.14 },
]);

// Wide stately Empire-Strikes-Back bridge dolly! Pellaeon's backlit silhouette stands off-center-right
// framing the cyan 3D holo-table & Lusankya's fleet closing across the panoramic viewport!
keyCameraTrack(cam, [
  { frame: 1, loc: [-1.15, -0.4, 2.05], target: [0.25, 6.2, 1.62], roll: 0.0, lens: 26 },
  { frame: FRAMES, loc: [-0.85, 2.1, 1.88], target: [0.45, 6.8, 1.66], roll: 0.0, lens: 30 },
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
    frames: [1, 108, 214],
  });
  return { shot: SHOT, blend: blendPath, preview: sheet.path };
}
return { shot: SHOT, blend: blendPath, frames: FRAMES };
