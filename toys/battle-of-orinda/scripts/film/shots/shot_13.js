// SHOT 13 — LUSANKYA BRIDGE: BOXED IN & DESPERATE ORDER (288 frames @ 24fps)
// Intense red-alert interior on Lusankya's bridge. The glowing red 6-sphere Interdictor cage flashes
// ominously around the cyan hologram on the tactical table while, outside the panoramic viewport, Endurance
// burns in the crossfire between Reaper (left) and Dominion (right). Wedge leans over the holo-table as
// the red alert strobes and the deck shudders with every distant hit.
// Dialogue (Wedge): "They've boxed us in — every ship, hit their flank! Endurance, get clear of that crossfire!"
import bpy from 'bpy';
import { initShotScene, keyCameraTrack, keyShipTrack, addInstance, FILM_DIR } from '../film_common.js';
import {
  buildExecutorSSD,
  buildDominionDreadnought,
  buildEnduranceFracturable,
  buildInterdictor418,
} from '../film_assets.js';
import { buildBridgeInterior } from '../film_interiors.js';
import { addAnimatedSalvo, addAnimatedExplosion } from '../film_vfx.js';

const SHOT = 'shot_13';
const FRAMES = 288;
const samples = (typeof params !== 'undefined' && params.samples) || 64; // interior needs slightly cleaner samples!
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 25.0,
  clipStart: 0.05,
  motionBlur: false,
  comp: { bloomThreshold: 2.2, bloomStrength: 0.28, streakThreshold: 6.5, streakStrength: 0.14 },
});

// --- LUSANKYA BRIDGE INTERIOR: red alert, Wedge + tactical officer, red Interdictor cage live on the holo-table! ---
await buildBridgeInterior('S13_Lusankya_Bridge', cols.interiors, {
  isImperial: false,
  commander: 'wedge',
  location: [0, 0, 0],
  yaw: 0,
  showNet: true,
  redAlert: true,
  frameEnd: FRAMES,
});

// Make the red 6-sphere Interdictor cage flash ominously (alternate high / low emission every half-second).
const cageMat = bpy.data.materials.get('S13_Lusankya_Bridge_HoloRed');
if (cageMat && cageMat.node_tree) {
  try {
    for (const n of Array.from(cageMat.node_tree.nodes)) {
      if (n.operation === 'MULTIPLY' && n.inputs && n.inputs[1] && Math.abs(n.inputs[1].default_value - 4.2) < 0.01) {
        for (let f = 1; f <= FRAMES; f += 12) {
          n.inputs[1].default_value = ((Math.floor(f / 12) % 2) === 0) ? 9.5 : 1.5;
          n.inputs[1].keyframe_insert('default_value', { frame: f });
        }
      }
    }
  } catch (_) {
    // Red-alert light strobe still carries the pulse if socket keyframing is unavailable.
  }
}

// --- OUTSIDE THE VIEWPORT: Endurance burning between Reaper and Dominion ---
const endur = await buildEnduranceFracturable('S13_Endurance', mats, cols.rep, { length: 24, seed: 1040 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [8, 120, 2], fwd: [-0.80, -0.55, 0.06], roll: -0.22 },
  { frame: FRAMES, loc: [2, 100, -1], fwd: [-0.80, -0.55, 0.06], roll: -0.26 },
], 'BEZIER');

const reaper = await buildExecutorSSD('S13_Reaper', mats, cols.imp, { length: 100, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-60, 166, 20], fwd: [0.70, -0.62, -0.20], roll: 0.30 },
  { frame: FRAMES, loc: [-48, 152, 14], fwd: [0.70, -0.62, -0.20], roll: 0.28 },
], 'BEZIER');

const dominion = await buildDominionDreadnought('S13_Dominion', mats, cols.imp, { length: 74, seed: 7712 });
keyShipTrack(dominion, [
  { frame: 1, loc: [62, 176, 18], fwd: [-0.66, -0.62, -0.24], roll: -0.26 },
  { frame: FRAMES, loc: [48, 160, 12], fwd: [-0.66, -0.62, -0.24], roll: -0.24 },
], 'BEZIER');

// Distant Interdictor silhouettes sealing the system behind the carrier
const intA = await buildInterdictor418('S13_Interdictor_A', mats, cols.imp, { length: 18, withField: true, seed: 4181 });
keyShipTrack(intA, [
  { frame: 1, loc: [-32, 250, 16], fwd: [0.52, -0.80, -0.16], roll: 0.20 },
  { frame: FRAMES, loc: [-26, 238, 14], fwd: [0.52, -0.80, -0.16], roll: 0.20 },
], 'BEZIER');
const intB = addInstance(intA, 'S13_Interdictor_B', cols.imp, [58, 240, 14], [-0.50, -0.82, -0.18], -0.20, 1.0);
keyShipTrack(intB, [
  { frame: 1, loc: [58, 240, 14], fwd: [-0.50, -0.82, -0.18], roll: -0.20 },
  { frame: FRAMES, loc: [52, 228, 12], fwd: [-0.50, -0.82, -0.18], roll: -0.20 },
], 'BEZIER');

// --- ENEMY TURBOLASER VOLLEYS INTO ENDURANCE + LUSANKYA'S CRIMSON RETURN FIRE ---
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S13_ReapSalvo',
  origin: [-56, 156, 20],
  target: [6, 112, 2],
  count: 14,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 14,
  boltLen: 7.0,
  radius: 0.16,
  spreadOrigin: 18,
  spreadTarget: 8,
  seed: 1311,
  impactMat: mats.blastOrange,
  impactRadius: 1.2,
});
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S13_DomSalvo',
  origin: [54, 160, 14],
  target: [6, 112, 2],
  count: 14,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 12,
  boltLen: 7.0,
  radius: 0.15,
  spreadOrigin: 16,
  spreadTarget: 8,
  seed: 1322,
  impactMat: mats.blastOrange,
  impactRadius: 1.2,
});
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S13_LusankyaReturn',
  origin: [12, 42, -4],
  target: [50, 154, 12],
  count: 8,
  frameStart: 30,
  frameEnd: FRAMES,
  travelFrames: 10,
  boltLen: 8.0,
  radius: 0.15,
  spreadOrigin: 10,
  spreadTarget: 14,
  seed: 1333,
  impactMat: mats.blastOrange,
  impactRadius: 1.1,
});

// --- ENDURANCE BURNING OUTSIDE: staged rolling explosions keep the hull wrapped in fire ---
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S13_EndBlast1',
  center: [8, 118, 4],
  startFrame: 14,
  endFrame: 200,
  maxRadius: 3.4,
  withShockwave: false,
  debrisCount: 16,
  seed: 1341,
});
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S13_EndBlast2',
  center: [6, 113, 2],
  startFrame: 84,
  endFrame: 240,
  maxRadius: 4.2,
  withShockwave: true,
  debrisCount: 22,
  seed: 1342,
});
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S13_EndBlast3',
  center: [4.5, 108, 2],
  startFrame: 158,
  endFrame: 288,
  maxRadius: 3.6,
  withShockwave: false,
  debrisCount: 18,
  seed: 1343,
});
await addAnimatedExplosion(cols.vfx, mats, {
  name: 'S13_EndBlast4',
  center: [3, 104, 1],
  startFrame: 226,
  endFrame: 288,
  maxRadius: 2.8,
  withShockwave: false,
  debrisCount: 14,
  seed: 1344,
});

// --- CAMERA: urgent push-in keeping the flashing cage & the burning Endurance outside in frame, with impact shudder ---
keyCameraTrack(cam, [
  { frame: 1, loc: [-1.35, -0.72, 2.16], target: [0.35, 6.2, 1.70], roll: 0.0, lens: 25 },
  { frame: 96, loc: [-1.12, -0.15, 2.07], target: [0.26, 6.0, 1.58], roll: -0.012, lens: 27.5 },
  { frame: 192, loc: [-0.90, 0.42, 1.98], target: [0.18, 5.8, 1.44], roll: 0.014, lens: 30.5 },
  { frame: FRAMES, loc: [-0.72, 0.95, 1.92], target: [0.10, 5.6, 1.34], roll: -0.008, lens: 33.5 },
], {
  interp: 'BEZIER',
  shakes: [
    { start: 14, end: 40, amp: 0.045 },
    { start: 82, end: 114, amp: 0.06 },
    { start: 156, end: 186, amp: 0.05 },
    { start: 222, end: 256, amp: 0.065 },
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
