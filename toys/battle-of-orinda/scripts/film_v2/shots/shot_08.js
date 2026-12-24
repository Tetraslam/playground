import { stage, offset } from './act2.js';
import { keyCameraTrack, keyShipTrack } from '../shot_common_v2.js';
import { Vector } from 'mathutils';

const SHOT = 'shot_08',
  FRAMES = 240;
const { cam, ship, drift, fire, env, pulse, finish } = await stage(SHOT, FRAMES, {
  lens: 28,
  shutter: 0.55,
});
drift('Reaper', 'Reaper', 'imp', [-7, 30, 12], [21, -3, 0], 0.09);
env.bounceObj.data.energy = 175000;
// A low, cool rake from below the flight deck catches the forward panels in shadow.
env.rimObj.rotation_euler = Vector([0.62, 0.78, 0.28]).to_track_quat('-Z', 'Y').to_euler();
env.rimObj.data.energy = 3.4;
env.rimObj.data.color = [0.72, 0.84, 1];
env.moon.location = [-2210, 4200, 104];
for (let i = -2; i <= 2; i++) {
  pulse('Hangar spill', [i * 10, 30, 7], [0.46, 0.76, 1], [[1, 850]]);
}
// Retreat with the dive, letting the lead pairs overtake the dolly first.
const rail = (f) => [0, -0.125 * f, -0.063 * f];
const lanes = [
  [-3, 13, 0],
  [4, 16, -1],
  [-8, 19, 1],
  [1.6, 21, 1],
  [8, 24, 0],
  [-4, 26, -0.8],
  [10, 29, 1],
  [-11, 32, -2],
  [3.3, 35, -0.5],
  [-2, 38, 1],
];
for (const [i, [x, y, z]] of lanes.entries()) {
  const tie = ship('TIEInterceptor', '181st ' + (i + 1), 'imp', 0.88);
  const side = Math.sign(x);
  function point(f) {
    const u = f / 240,
      depth = y - 28 * u;
    return offset(rail(f), [
      x * (1 - 0.55 * u) + side * (0.8 * Math.sin(6 * u + i) + 0.8),
      depth,
      z + 0.122 * depth - 1.4 * u + 0.6 * Math.cos(i + u * 7),
    ]);
  }
  const direction = (f) => offset(point(f + 1), point(f - 1), -1);
  keyShipTrack(
    tie,
    Array.from({ length: 13 }, (_, j) => {
      const frame = j * 20;
      return {
        frame,
        loc: point(frame),
        fwd: direction(frame),
        roll: side * 0.57 * Math.sin(j * 0.47 + i),
      };
    }),
    'BEZIER',
  );
  for (let f = -1 + i * 13; f < FRAMES && y - (28 * f) / 240 > 5; f += 60) {
    for (const dx of [-0.63, 0.63]) {
      const p = offset(point(f), [dx, -0.8, -0.28]);
      await fire('green', p, offset(p, direction(f), 65), {
        fLaunch: f,
        travelFrames: 12,
        radius: 0.026,
        boltLen: 2.6,
      });
    }
  }
}
keyCameraTrack(
  cam,
  [0, 120, 240].map((frame) => ({
    frame,
    loc: rail(frame),
    target: offset(rail(frame), [0, 20, 3.6 - frame * 0.016]),
    roll: 0.12 - frame * 0.001,
  })),
  { interp: 'LINEAR' },
);
return await finish(params.mode);
