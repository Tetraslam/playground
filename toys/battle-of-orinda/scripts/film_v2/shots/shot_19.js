import { finale, point } from './finale.js';
import { keyCameraTrack } from '../shot_common_v2.js';
import { addHyperspaceJumpV2 } from '../vfx/vfx_v2.js';

const FRAMES = 336;
const { cam, cols, scene, mats, ship, bolt, finish, env } = await finale(
  'shot_19',
  FRAMES,
  params.mode ?? 'preview',
  { lens: 38 },
);
env.rimObj.data.energy = 1.9;
env.moon.location = [1460, 4200, 60];
const axis = [1, 0.52, 0.092];
const blockade = [
  ['Reaper', [-86, 94, 19]],
  ['ISD2', [-72, 34, 6]],
  ['ISD2', [-9, 62, 11]],
].map(([type, [x, y, z]], i) =>
  ship(type, 'Pursuit ' + i, 1, [
    { frame: 1, loc: [x, y, z], fwd: [1, -0.29, -0.065], roll: 0.28 },
    { frame: FRAMES, loc: [x + 49, y - 15, z - 3], fwd: [1, -0.29, -0.065], roll: 0.28 },
  ]),
);
async function escape(type, loc, frame, radius, length, scale = 1) {
  const vessel = ship(type, type + ' ' + frame, scale);
  const tunnel = await addHyperspaceJumpV2(cols.vfx, mats, vessel, loc, axis, 0.27, frame, {
    streakRad: radius,
    streakLen: length,
    flashScale: radius * 3.2,
    preDrift: 24,
    leapDist: length * 5,
  });
  // Let the pin light hang in the empty corridor after the cone collapses.
  tunnel.scale = [0.001, 1.7, 0.001];
  tunnel.keyframe_insert('scale', { frame: frame + 11 });
}
await escape('MC80B', [44, 24, 9], 142, 1.6, 100);
await escape('AssaultFrigate', [55, -3, -5], 164, 1.15, 83);
for (const [i, f] of [184, 188, 193, 197, 202, 206].entries()) {
  await escape('XWing', [8 + i * 6, -50 + (i % 2) * 8, -6.5 + (i % 2) * 2.6 + i * 0.53], f, 0.42, 56, 1.26);
}
await escape('Lusankya', [14, 0, 0], 228, 4.8, 280);
for (let f = 2; f < 315; f += 9) {
  const i = Math.floor(f / 9) % 3;
  const origin = point(scene, blockade[i], f, [-2, i === 0 ? 26 : 6, 1]);
  await bolt('Last volley', origin, [68, -36, -11 + 8 * Math.sin(f)], f, 28, 0.17, 14);
}
keyCameraTrack(cam, [
  { frame: 1, loc: [-24, -154, 26], target: [-2, 0, 0], roll: 0.035 },
  { frame: 228, loc: [9, -143, 18], target: [10, 0, 0], roll: -0.035 },
  { frame: FRAMES, loc: [21, -139, 15], target: [5, 0, 2], roll: -0.055 },
]);
return await finish([150, 172, 199, 235, 238]);
