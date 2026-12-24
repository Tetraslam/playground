import { stage, offset } from './act2.js';
import { keyCameraTrack, keyShipTrack } from '../shot_common_v2.js';

const SHOT = 'shot_09',
  FRAMES = 240;
const { cam, ship, drift, fire, env, finish } = await stage(SHOT, FRAMES, { lens: 25, clipStart: 0.02 });
env.moon.location = [-1530, 4200, 404];
env.rimObj.data.energy = 1.15;
ship('MC80B', 'Cruiser', 'rep');
const destroyer = drift('ISD2', 'Blockade', 'imp', [11, 51, 9], [-11, -6, -2], -0.38);
const rail = (f) => [-2.3 + 0.014 * f, -13 + 0.055 * f, 3.22 + 0.17 * Math.cos(f * 0.027)];
// Separate depth lanes let the closer pair cross the trailing flights in projection.
const flights = [
  [-0.9, 4.6, -0.32],
  [2.3, 6, 0.14],
  [-3.2, 8, 0.37],
  [1, 10, -0.64],
  [1.1, 5.3, -0.34],
  [-2.3, 7, -0.55],
  [3.9, 9, 0.4],
  [-0.9, 11, -0.35],
  [5, 13, -0.5],
];
for (const [i, [x, y, z]] of flights.entries()) {
  const rogue = i < 4;
  const fighter = ship(
    rogue ? 'XWing' : 'TIEInterceptor',
    (rogue ? 'Rogue ' : '181st ') + i,
    rogue ? 'rep' : 'imp',
    0.29,
  );
  const phase = (f) => f * 0.031 + i * 2.1;
  const point = (f) => offset(rail(f), [x + 1.36 * Math.sin(phase(f)), y, z + 0.42 * Math.cos(phase(f))]);
  const dir = (f) => offset(point(f + 1), point(f - 1), -1);
  keyShipTrack(
    fighter,
    Array.from({ length: 17 }, (_, j) => {
      const frame = j * 15;
      return { frame, loc: point(frame), fwd: dir(frame), roll: -0.74 * Math.sin(phase(frame)) };
    }),
    'BEZIER',
  );
  for (let f = i * 11 - 5; f < FRAMES; f += 68) {
    const origin = offset(point(f), dir(f), 2);
    await fire(rogue ? 'red' : 'green', origin, offset(origin, dir(f), 94), {
      fLaunch: f,
      travelFrames: 10,
      radius: 0.008,
      boltLen: 1.14,
    });
  }
}
for (let i = 0; i < 42; i++) {
  const f = i * 6 - 8;
  await fire(i % 3 ? 'red' : 'cyan', [i % 2 ? 1.4 : -1.4, -3 + 0.04 * f, 1.36], destroyer(f + 19), {
    fLaunch: f,
    travelFrames: 19,
    spreadTarget: 9,
    radius: 0.039,
    boltLen: 4.8,
  });
}
keyCameraTrack(
  cam,
  Array.from({ length: 9 }, (_, i) => {
    const frame = i * 30,
      loc = rail(frame);
    return {
      frame,
      loc,
      target: offset(loc, [0.43 - i * 0.09, 8, -0.48]),
      roll: 0.105 * Math.cos(i * 0.86),
    };
  }),
  { interp: 'LINEAR' },
);
return await finish(params.mode);
