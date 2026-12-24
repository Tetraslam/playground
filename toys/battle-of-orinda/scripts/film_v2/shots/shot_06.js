import { stage, offset } from './act2.js';
import { keyCameraTrack } from '../shot_common_v2.js';

const SHOT = 'shot_06',
  FRAMES = 264;
const { cam, env, drift, fire, finish } = await stage(SHOT, FRAMES, { lens: 32 });
env.moon.location = [-170, 4200, 290];
env.rimObj.data.energy = 2.45;
env.sunObj.data.energy = 6;
const reaper = drift('Reaper', 'Reaper', 'imp', [-44, 116, 15], [14, -5, -4.2], 0.36);
const lus = drift('Lusankya', 'Lusankya', 'rep', [55, 166, 20], [-13, -7, -1], -0.46);
const flank = drift('ISD2', 'Rake', 'imp', [-74, 170, 35], [18, -7, -2], 0.34);
drift('ISD2', 'Picket', 'imp', [-54, 102, -8], [15, -6, -2], 0.37);
drift('Endurance', 'Endurance', 'rep', [80, 182, -10], [-15, -9, 1], -0.28);
drift('MC80B', 'Mon Cal', 'rep', [47, 137, -15], [-12, -6, 1], -0.21);
// The escorts open fire; the heavier batteries walk along each other's city decks.
await fire('green', flank(100), lus(160), {
  frameStart: 44,
  count: 26,
  spreadOrigin: 8,
  spreadTarget: 12,
  boltLen: 10,
  radius: 0.135,
});
for (let i = 0; i < 37; i++) {
  const f = 42 + i * 6,
    back = i % 2 === 1,
    ion = i % 6 === 3;
  const r = offset(reaper(back ? f + 16 : f), [12 * Math.sin(i * 3.7), -6, 3]);
  const l = offset(lus(back ? f : f + 16), [14 * Math.cos(i * 2.3), -6, 4]);
  await fire(back ? (ion ? 'cyan' : 'red') : 'green', back ? l : r, back ? r : l, {
    fLaunch: f,
    travelFrames: 16,
    boltLen: 10,
    radius: 0.14,
    impactRadius: 2.7,
    impactStyle: back && !ion ? 'hull' : 'shield',
    impactLightColor: i % 4 === 0 ? [1, 0.43, 0.09] : undefined,
  });
}
keyCameraTrack(
  cam,
  [
    { frame: 1, loc: [-17, -44, 22], target: [0, 128, 5], roll: 0.07 },
    { frame: FRAMES, loc: [14, -13, 17], target: [6, 127, 4], roll: 0.015 },
  ],
  {
    shakes: [
      { start: 58, end: 80, amp: 0.14 },
      { start: 130, end: 149, amp: 0.14 },
      { start: 220, end: 237, amp: 0.14 },
    ],
  },
);
return await finish(params.mode);
