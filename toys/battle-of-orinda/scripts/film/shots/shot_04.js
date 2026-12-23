// SHOT 04 (0:26-0:36, 240 frames @ 24fps): NEW REPUBLIC FLEET BREAKS OVER ORINDA'S LIMB
// Heroic sweeping crane across Orinda's sunlit sapphire horizon: Lusankya (19 km), intact Endurance
// (distinctive saucer-topped bridge tower!), MC80B Mon Calamari Cruiser, Assault Frigate, and X-wing screen!
// Dialogue (Wedge): "All ships, form up on Lusankya. Admiral Bell, keep Endurance behind my port flank. Hold your wings until we break Pellaeon's center."
import { initShotScene, keyCameraTrack, keyShipTrack, addInstance, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildEnduranceFracturable, buildMC80B, buildAssaultFrigate, buildXWing } from '../film_assets.js';

const SHOT = 'shot_04';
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
});

// Lusankya gliding majestically from right-back toward left-forward across Orinda's cyan limb!
// Negative roll (-0.38) tilts her sunlit dorsal city-sprawl & twin bridge domes cleanly toward camera!
const lusankya = await buildExecutorSSD('S04_Lusankya', mats, cols.rep, { length: 112, isRepublic: true, seed: 4401 });
keyShipTrack(lusankya, [
  { frame: 1, loc: [58, 124, 14], fwd: [-0.82, -0.52, 0.08], roll: -0.36 },
  { frame: FRAMES, loc: [-4, 84, 20], fwd: [-0.82, -0.52, 0.08], roll: -0.40 },
]);

// Intact Fleet Carrier Endurance tucked cleanly behind Lusankya's port flank!
const endur = await buildEnduranceFracturable('S04_Endurance', mats, cols.rep, { length: 22 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [24, 48, 2], fwd: [-0.82, -0.52, 0.10], roll: 0.20 },
  { frame: FRAMES, loc: [-36, 10, 8], fwd: [-0.82, -0.52, 0.10], roll: 0.20 },
]);

// MC80B Mon Calamari Star Cruiser skimming low above the swirling cloud tops!
const mc80 = await buildMC80B('S04_MC80B', mats, cols.rep, { length: 23 });
keyShipTrack(mc80, [
  { frame: 1, loc: [62, 56, -12], fwd: [-0.82, -0.52, 0.10], roll: 0.16 },
  { frame: FRAMES, loc: [2, 18, -6], fwd: [-0.82, -0.52, 0.10], roll: 0.16 },
]);

// Assault Frigate Mark I high escort
const af = await buildAssaultFrigate('S04_AssaultFrigate', mats, cols.rep, { length: 14.5 });
keyShipTrack(af, [
  { frame: 1, loc: [10, 82, 26], fwd: [-0.82, -0.52, 0.10], roll: 0.18 },
  { frame: FRAMES, loc: [-50, 44, 32], fwd: [-0.82, -0.52, 0.10], roll: 0.18 },
]);

// Escort flight of 6 X-wings streaking past camera in formation!
const xwProto = await buildXWing('S04_XW_1', mats, cols.rep, { scale: 0.85 });
const xwSpecs = [
  [[28, -14, 1], [-58, -68, 12], 0.25],
  [[32, -10, 3.5], [-54, -64, 14.5], 0.22],
  [[36, -16, -1.5], [-50, -70, 9.5], 0.28],
  [[44, -8, 6], [-42, -62, 17], 0.18],
  [[48, -12, 8.5], [-38, -66, 19.5], 0.20],
  [[52, -4, 4], [-34, -58, 15], 0.24],
];
xwSpecs.forEach(([p0, p1, roll], idx) => {
  const ob = idx === 0 ? xwProto : addInstance(xwProto, `S04_XW_${idx + 1}`, cols.rep, p0, [-0.82, -0.52, 0.12], roll, 0.85);
  keyShipTrack(ob, [
    { frame: 1, loc: p0, fwd: [-0.82, -0.52, 0.12], roll },
    { frame: FRAMES, loc: p1, fwd: [-0.82, -0.52, 0.12], roll },
  ]);
});

// Sweeping heroic orbital crane arcing smoothly around Endurance & Lusankya's sunlit bow!
keyCameraTrack(cam, [
  { frame: 1, loc: [-36, -42, -4], target: [34, 72, 6], roll: 0.03, lens: 32 },
  { frame: FRAMES, loc: [-62, -14, 14], target: [-6, 56, 12], roll: -0.02, lens: 35 },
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
    frames: [1, 120, 238],
  });
  return { shot: SHOT, blend: blendPath, preview: sheet.path };
}
return { shot: SHOT, blend: blendPath, frames: FRAMES };
