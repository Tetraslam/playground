import { stage } from './act3.js';
import { keySceneFloat } from '../shot_common_v2.js';
import { addHyperspaceReversionV2 } from '../vfx/vfx_v2.js';

const SHOT = 'shot_11',
  FRAMES = 288;
const { scene, cols, mats, horizon, ship, finish, salvo } = await stage(SHOT, FRAMES, { lens: 38 });
horizon(-2760, [1040, 4200, 452]);
const ally = [83, 281, -22],
  carrier = [32, 147, -18.5];
ship('Lusankya', 'rep', ally, [-1, -0.6, 0.11], -0.46);
ship('Endurance', 'rep', carrier, [-1, -0.3, 0.02], -0.32);
const ambush = [
  [[-26, 105, 5], [1, -0.82, -0.18], 0.52],
  [[21, 80, 2], [-1, -0.42, -0.16], -0.59],
  [[-51, 145, -12], [1, -0.3, 0.09], 0.42],
  [[-9, 113, 17], [1, -0.64, -0.25], 0.61],
  [[83, 238, 19], [-1, -0.6, -0.18], -0.45],
  [[-4, 83, -11], [1, -0.7, 0.15], 0.51],
  [[5, 120, 11], [-1, -0.32, -0.21], -0.5],
];
for (const [i, [p, d, roll]] of ambush.entries()) {
  const o = ship(i ? 'Interdictor418' : 'Dominion', 'imp', p, d, roll);
  await addHyperspaceReversionV2(cols.vfx, mats, o, p, d, roll, i ? 40 + i * 12 : 28, {
    streakRad: i ? 1.5 : 4,
    flashScale: i ? 9 : 24,
    postDrift: i ? 2 : 5,
  });
}
keySceneFloat(scene, 'interdictor_field', [
  [1, 0],
  [118, 0],
  [156, 1],
  [FRAMES, 1],
]);
for (const i of [0, 2, 3, 5, 6])
  await salvo(ambush[i][0], i % 2 ? ally : carrier, 'green', i ? 12 : 29, {
    frameStart: 166,
    spreadOrigin: i ? 5 : 20,
    radius: 0.076,
  });
return await finish(
  params.mode,
  [
    { frame: 1, loc: [3, 8, 0], target: [8, 130, 1], roll: 0.04 },
    { frame: FRAMES, loc: [-6, -16, 3], target: [-1, 130, 0], roll: -0.035 },
  ],
  [
    { start: 28, end: 48, amp: 0.48 },
    { start: 74, end: 92, amp: 0.28 },
  ],
);
