// SHOT 07 (0:55-1:04, 216 frames @ 24fps): LUSANKYA COMMAND BRIDGE UNDER FIRE
// Inside Lusankya's New Republic command bridge: red alert strobes, cyan holo-table glowing in the foreground,
// General Wedge Antilles' backlit silhouette standing before the panoramic viewport as Reaper and an ISD-II
// loom across the transparisteel and pour emerald turbolaser fire straight at the bridge! Sharp impact shakes!
import bpy from 'bpy';
import { initShotScene, keyCameraTrack, keyShipTrack, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildISD2 } from '../film_assets.js';
import { buildBridgeInterior } from '../film_interiors.js';
import { addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_07';
const FRAMES = 216;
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
  comp: { bloomThreshold: 2.2, bloomStrength: 0.30, streakThreshold: 6.0, streakStrength: 0.15 },
});

// Build Lusankya's command bridge at origin facing +Y, with red-alert lighting throughout the shot!
await buildBridgeInterior('S07_Lusankya_Bridge', cols.interiors, {
  isImperial: false,
  commander: 'wedge',
  location: [0, 0, 0],
  yaw: 0,
  showNet: false,
  redAlert: true,
  frameEnd: FRAMES,
});

// ---- Outside the panoramic viewport (+Y): colossal Reaper + ISD-II looming across the windows ----
const reaper = await buildExecutorSSD('S07_Reaper', mats, cols.imp, { length: 112, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-28, 185, 18], fwd: [-0.78, -0.62, 0.04], roll: -0.30 },
  { frame: FRAMES, loc: [-8, 175, 14], fwd: [-0.78, -0.62, 0.04], roll: -0.30 },
]);

const isd = await buildISD2('S07_ISDII', mats, cols.imp, { length: 38, seed: 1604 });
keyShipTrack(isd, [
  { frame: 1, loc: [42, 126, 2], fwd: [-0.86, -0.50, 0.02], roll: -0.30 },
  { frame: FRAMES, loc: [28, 118, 5], fwd: [-0.86, -0.50, 0.02], roll: -0.30 },
]);

// ---- Vivid emerald-green turbolaser salvos pouring straight toward the bridge viewport ----
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S07_ReapStrafe',
  origin: [-24, 180, 16],
  target: [0.5, 10.5, 2.15],
  count: 36,
  frameStart: 30,
  frameEnd: 212,
  travelFrames: 12,
  boltLen: 8.5,
  radius: 0.12,
  spreadOrigin: 34,
  spreadTarget: 2.4,
  seed: 711,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S07_ISDStrafe',
  origin: [40, 120, 3],
  target: [-0.9, 11.5, 1.75],
  count: 26,
  frameStart: 44,
  frameEnd: 212,
  travelFrames: 11,
  boltLen: 8.0,
  radius: 0.12,
  spreadOrigin: 20,
  spreadTarget: 2.2,
  seed: 712,
});
// Green fire streaking diagonally across the viewport exterior + red return fire from Lusankya's port batteries
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S07_ReapCross',
  origin: [-10, 178, 12],
  target: [-42, 104, 8],
  count: 18,
  frameStart: 22,
  frameEnd: 206,
  travelFrames: 11,
  boltLen: 10.0,
  radius: 0.26,
  spreadOrigin: 30,
  spreadTarget: 14,
  seed: 713,
  impactMat: mats.blastOrange,
  impactRadius: 1.0,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S07_LusRedReturn',
  origin: [-18, 52, 10],
  target: [8, 150, 10],
  count: 16,
  frameStart: 60,
  frameEnd: 210,
  travelFrames: 10,
  boltLen: 10.0,
  radius: 0.22,
  spreadOrigin: 14,
  spreadTarget: 26,
  seed: 714,
});

// ---- Green turbolaser flashes strobing across the bridge & silhouettes! ----
function addGreenStrobeLight(name, loc, peak, flashFrames, softSize) {
  const ld = bpy.data.lights.new(name, 'POINT');
  ld.color = [0.16, 1.0, 0.26];
  ld.shadow_soft_size = softSize;
  ld.energy = 0.0;
  ld.keyframe_insert('energy', { frame: 1 });
  for (const f of flashFrames) {
    const a = Math.max(2, f - 2);
    const b = Math.min(FRAMES, f + 5);
    ld.energy = 0.0;
    ld.keyframe_insert('energy', { frame: a });
    ld.energy = peak;
    ld.keyframe_insert('energy', { frame: f });
    ld.energy = 0.0;
    ld.keyframe_insert('energy', { frame: b });
  }
  const lo = bpy.data.objects.new(name, ld);
  lo.location = loc;
  cols.vfx.objects.link(lo);
  return lo;
}

addGreenStrobeLight('S07_GreenStrobe_L', [-1.7, 6.5, 2.9], 300.0, [34, 46, 58, 70, 132, 144, 156, 180, 198], 1.2);
addGreenStrobeLight('S07_GreenStrobe_R', [1.6, 6.3, 2.6], 240.0, [40, 52, 64, 76, 138, 150, 162, 188, 206], 1.2);
addGreenStrobeLight('S07_GreenStrobe_Out', [-6.0, 15.0, 6.5], 3200.0, [48, 60, 142, 154], 2.0);

// ---- Dynamic camera push along Lusankya's walkway, past the cyan holo-table & backlit Wedge silhouette ----
keyCameraTrack(cam, [
  { frame: 1, loc: [-1.0, -0.2, 1.95], target: [-0.42, 6.4, 1.52], roll: 0.0, lens: 26 },
  { frame: FRAMES, loc: [-0.55, 2.2, 1.82], target: [-0.30, 7.0, 1.46], roll: 0.0, lens: 30 },
], {
  interp: 'BEZIER',
  shakes: [{ start: 42, end: 68, amp: 0.09 }, { start: 130, end: 162, amp: 0.12 }],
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
