import { stage } from './act3.js';
import { keyAppendedEnduranceBreakup } from '../shot_common_v2.js';

const SHOT = 'shot_14',
  FRAMES = 336;
const { horizon, ship, hero, fire, salvo, finish } = await stage(SHOT, FRAMES, { lens: 42 });
horizon(-2720, [2560, 4200, 1111]);
const endur = hero('Endurance', 'rep', [0, 42, 0], [1, -0.49, -0.19], 0.38);
keyAppendedEnduranceBreakup(endur, 88, 336);
const left = [-81, 236, 29],
  right = [62, 202, 18],
  ally = [37, 372, 49];
ship('Reaper', 'imp', left, [1, -0.65, -0.23], 0.49);
ship('Dominion', 'imp', right, [-1, -0.59, -0.2], -0.47);
ship('Lusankya', 'rep', ally, [-1, -0.92, -0.11], -0.39);
await fire('Keel', [-5, 41, 0], 18, 105, 2.7, 19);
await fire('Forward', [5, 38, -1.6], 56, 137, 3.2, 16);
await fire('Reactor', [0, 40.4, 0.3], 88, 336, 9.5, 72, true);
await fire('Aftershock', [-5, 41.8, 1.8], 134, 336, 4.8, 28);
await fire('Embers', [-3, 41, 1.4], 268, 433, 3.4, 11);
for (const origin of [left, right]) {
  await salvo(origin, [0, 42, 0], 'green', 19, {
    frameEnd: 90,
    impactStyle: 'hull',
    impactRadius: 0.86,
    sparkCount: 6,
    spreadTarget: 5,
    radius: 0.076,
  });
  await salvo(origin, ally, 'green', 35, { spreadTarget: 36, radius: 0.14, boltLen: 14 });
  await salvo(ally, origin, 'red', 37, { spreadOrigin: 36, radius: 0.14, boltLen: 14 });
}
return await finish(
  params.mode,
  [
    { frame: 1, loc: [-3, 3, 1], target: [0, 42, 1.35], roll: 0.037 },
    { frame: FRAMES, loc: [5, -19, 1.8], target: [0, 42, 1.25], roll: -0.047 },
  ],
  [{ start: 86, end: 144, amp: 0.55 }],
);
