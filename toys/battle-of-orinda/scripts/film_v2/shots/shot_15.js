import { stage } from './act3.js';
import { keyShipTrack, keyAppendedEnduranceBreakup, keyRiggedXWingSfoils } from '../shot_common_v2.js';

const SHOT = 'shot_15',
  FRAMES = 288;
const { scene, horizon, ship, hero, fire, salvo, finish } = await stage(SHOT, FRAMES, { lens: 34 });
horizon(-2725, [1240, 4200, 590]);
const left = [-57, 177, 16],
  dread = [-30, 296, 46],
  right = [56, 173, 6];
const escort = [38, 137, -19],
  flank = [65, 158, -14],
  well = [8, 80, -5];
ship('Reaper', 'imp', left, [1, -0.72, -0.23], 0.54);
ship('Dominion', 'imp', dread, [1, -0.32, -0.12], 0.41);
for (const p of [
  [-83, 231, -6],
  [-14, 178, 13],
  [-41, 128, -11],
])
  ship('ISD2', 'imp', p, [1, -0.42, -0.18], 0.53);
scene['interdictor_field'] = 1.0;
for (const p of [well, [45, 261, 34], [10, 210, 24], [-45, 107, -15], [-18, 130, -21], [47, 113, -4]])
  ship('Interdictor418', 'imp', p, [-1, -0.6, 0.14], -0.53);
const flagship = ship('Lusankya', 'rep', right, [-1, -0.55, -0.19], -0.42);
keyShipTrack(flagship, [
  { frame: 1, loc: right, fwd: [-1, -0.55, -0.19], roll: -0.42 },
  { frame: FRAMES, loc: [49, 168, 5], fwd: [-1, -0.63, -0.16], roll: -0.64 },
]);
ship('MC80B', 'rep', escort, [-1, -0.36, 0.1], -0.24);
ship('AssaultFrigate', 'rep', flank, [-1, -0.75, 0.18], -0.38);
const endur = hero('Endurance', 'rep', [-13, 90, -3], [1, -0.34, -0.19], 0.33);
keyAppendedEnduranceBreakup(endur, 1, 2);
// Hold the second pose through the shutter on the opening frame.
scene.frame_set(2);
for (const part of ['Endurance_Fore', 'Endurance_Aft']) {
  const half = endur.findChild(part);
  for (const field of ['location', 'rotation_euler']) half.keyframe_insert(field, { frame: 1 });
}
scene.frame_set(1);
await fire('Soot', [-13, 90, -3], -96, 322, 7, 22);
await fire('Breach', [-16, 88, -1], -24, 158, 3.7, 16);
await fire('Fuel', [-10, 88, -3], 110, 365, 4.2, 14);
await fire('Stores', [-16, 87, -2], 243, 395, 3.3, 12);

// Stagger the pursuit so the rear element overtakes the camera mid-shot.
for (let i = 0; i < 3; i++) {
  const fighter = hero('XWing', 'rep', [0, 0, 0]);
  keyRiggedXWingSfoils(fighter, 1, 30 + i * 8);
  const p = [
    [-7, 17, -2],
    [-2, 23, -3.4],
    [5, 19, -1.6],
  ][i];
  const q = [
    [6, 58, 0],
    [8, 65, -2],
    [12, 60, -5],
  ][i];
  const fwd = q.map((x, k) => x - p[k]);
  keyShipTrack(fighter.root, [
    { frame: 1, loc: p, fwd, roll: 0.45 - i * 0.34 },
    { frame: FRAMES, loc: q, fwd, roll: -0.54 + i * 0.36 },
  ]);
  const hunter = ship('TIEInterceptor', 'imp', p, fwd);
  keyShipTrack(hunter, [
    { frame: 1, loc: [p[0] - 3, p[1] - 14, p[2] - 3], fwd, roll: -0.72 },
    { frame: FRAMES, loc: [q[0] - 5 + i * 2, q[1] - 21, q[2] + 2], fwd, roll: 0.72 },
  ]);
}
for (const origin of [left, dread]) {
  await salvo(origin, right, 'green', 53, { spreadOrigin: 34, spreadTarget: 30 });
  await salvo(right, origin, 'red', 48, { spreadOrigin: 37, spreadTarget: 26 });
}
await salvo(left, escort, 'green', 38);
await salvo(escort, left, 'cyan', 39);
await salvo(flank, dread, 'red', 31);
await salvo(well, [-14, 54, -5], 'green', 23, { radius: 0.047, boltLen: 3, travelFrames: 11 });
return await finish(params.mode, [
  { frame: 1, loc: [-2, -5, -0.4], target: [-3, 133, -0.5], roll: 0.04 },
  { frame: FRAMES, loc: [4, 3, 4], target: [3, 133, -1], roll: -0.03 },
]);
