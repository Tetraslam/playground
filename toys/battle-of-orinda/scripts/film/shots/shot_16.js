// SHOT 16 (ACT IV, 0:00-0:12, 288 frames @ 24fps): X-WING COCKPIT POV — CHARGING THE INTERDICTOR
// Iconic trench-run POV from inside Rogue Leader's T-65 cockpit: weaving and banking straight toward
// Immobilizer 418 Interdictor #1 as its four cyan gravity-well globes pulse ahead, wingmen streak past
// the windshield flanks, crimson wingtip bolts lance forward, and green turbolaser fire whips past the glass!
import { initShotScene, keyCameraTrack, keyShipTrack, keySceneFloat, addInstance, FILM_DIR } from '../film_common.js';
import { buildXWingCockpitPOV } from '../film_interiors.js';
import { buildInterdictorAnimated, buildXWing } from '../film_assets.js';
import { addAnimatedSalvo } from '../film_vfx.js';

const SHOT = 'shot_16';
const FRAMES = 288;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, scene, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 26.0,
  clipStart: 0.05,
  motionBlur: true,
  comp: { bloomThreshold: 2.6, bloomStrength: 0.30, streakThreshold: 7.0, streakStrength: 0.14 },
});

// --- ROGUE LEADER T-65 COCKPIT INTERIOR POV ---
const cockpit = await buildXWingCockpitPOV('S16_Rogue1_Cockpit', mats, cols.interiors);

// Mount the film camera rigidly inside the cockpit canopy, staring forward along +Y!
cam.parent = cockpit.root;
cam.rotation_mode = 'XYZ';
cam.location = [0, 0.04, 0.14];
cam.rotation_euler = [Math.PI / 2, 0, 0];
cam.data.lens = 26.0;
cam.data.clip_start = 0.05;

// Subtle high-G canopy buffet tremor (local rotation only, base aim locked on +Y)
const buffetFrames = [];
for (let f = 1; f < FRAMES; f += 4) buffetFrames.push(f);
buffetFrames.push(FRAMES);
for (const f of buffetFrames) {
  const pitch = 0.0024 * Math.sin(f * 1.93 + 0.4) + 0.0011 * Math.sin(f * 5.1 + 2.1);
  const yaw = 0.0020 * Math.cos(f * 2.37 + 1.2);
  const roll = 0.0026 * Math.sin(f * 2.71 + 0.8);
  cam.rotation_euler = [Math.PI / 2 + pitch, yaw, roll];
  cam.keyframe_insert('rotation_euler', { frame: f });
}

// Fly the cockpit aggressively forward & weaving/banking straight at Interdictor #1!
keyShipTrack(cockpit.root, [
  { frame: 1, loc: [0, -95, 10], fwd: [0.15, 0.98, 0.03], roll: -0.22 },
  { frame: 96, loc: [4.2, -64, 11.6], fwd: [0.25, 0.96, 0.05], roll: 0.26 },
  { frame: 192, loc: [8.4, -46.5, 12.4], fwd: [0.14, 0.98, 0.04], roll: -0.02 },
  { frame: FRAMES, loc: [12, -32, 13], fwd: [0.21, 0.97, 0.04], roll: -0.14 },
], 'BEZIER');

// --- HERO IMMOBILIZER 418 INTERDICTOR #1 AHEAD (pulsing cyan gravity-well globes!) ---
const interdictor = await buildInterdictorAnimated('S16_Interdictor1', mats, cols.imp, {
  length: 19,
  fieldProp: 'interdictor_field',
  seed: 4181,
});
keyShipTrack(interdictor.hull, [
  { frame: 1, loc: [18, -6, 14], fwd: [0.62, -0.74, -0.26], roll: 0.22 },
  { frame: FRAMES, loc: [17.6, -4.2, 14.2], fwd: [0.62, -0.74, -0.26], roll: 0.30 },
], 'BEZIER');
keySceneFloat(scene, interdictor.propName, [
  [1, 1.0], [70, 1.22], [140, 0.94], [210, 1.18], [FRAMES, 1.0],
]);

// --- TWO ROGUE WINGMEN STREAKING ACROSS THE WINDSHIELD FLANKS AHEAD ---
const xwProto = await buildXWing('S16_Rogue2', mats, cols.rep, { scale: 1.0 });

const wingLeft = addInstance(xwProto, 'S16_Rogue3', cols.rep, [-4.0, -80.0, 11.3], [0.10, 0.99, 0.04], 0.30, 0.95);
keyShipTrack(wingLeft, [
  { frame: 1, loc: [-4.0, -80.0, 11.3], fwd: [0.10, 0.99, 0.04], roll: 0.30 },
  { frame: 96, loc: [-0.6, -47.0, 12.6], fwd: [0.28, 0.96, 0.02], roll: -0.26 },
  { frame: 192, loc: [4.5, -29.0, 12.6], fwd: [0.14, 0.99, 0.01], roll: 0.22 },
  { frame: FRAMES, loc: [6.5, -12.0, 12.8], fwd: [0.12, 0.99, 0.02], roll: -0.18 },
], 'BEZIER');

const wingRight = addInstance(xwProto, 'S16_Rogue4', cols.rep, [9.5, -79.0, 8.6], [0.10, 0.99, 0.04], -0.28, 0.95);
keyShipTrack(wingRight, [
  { frame: 1, loc: [9.5, -79.0, 8.6], fwd: [0.10, 0.99, 0.04], roll: -0.28 },
  { frame: 96, loc: [12.5, -47.0, 9.8], fwd: [0.28, 0.96, 0.02], roll: 0.24 },
  { frame: 192, loc: [18.5, -28.0, 10.2], fwd: [0.29, 0.955, 0.02], roll: -0.22 },
  { frame: FRAMES, loc: [25.5, -15.5, 9.0], fwd: [0.28, 0.96, 0.02], roll: 0.16 },
], 'BEZIER');

// --- CRIMSON WINGTIP CANNON BOLTS FIRING OUTWARD TOWARD THE INTERDICTOR ---
await addAnimatedSalvo(cols.vfx, mats.laserRed, {
  prefix: 'S16_RedCannon',
  origin: [7, -42, 12],
  target: [18, -6, 14],
  count: 28,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 10,
  boltLen: 7.0,
  radius: 0.075,
  spreadOrigin: 8.0,
  spreadTarget: 9.0,
  seed: 161,
  impactMat: mats.blastOrange,
  impactRadius: 0.85,
});

// --- EMERALD GREEN TURBOLASER & TIE FIRE WHIPPING PAST THE CANOPY GLASS ---
await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S16_Turbolaser',
  origin: [20, 1, 15],
  target: [4, -58, 11.5],
  count: 30,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 10,
  boltLen: 8.5,
  radius: 0.10,
  spreadOrigin: 8.0,
  spreadTarget: 26.0,
  seed: 162,
});

await addAnimatedSalvo(cols.vfx, mats.laserGreen, {
  prefix: 'S16_FlankFire',
  origin: [-8, -2, 22],
  target: [6, -50, 12],
  count: 16,
  frameStart: 1,
  frameEnd: FRAMES,
  travelFrames: 11,
  boltLen: 7.5,
  radius: 0.09,
  spreadOrigin: 10.0,
  spreadTarget: 20.0,
  seed: 163,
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
