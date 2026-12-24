import { finale, point } from './finale.js';
import { keyCameraTrack, keySceneFloat } from '../shot_common_v2.js';

const FRAMES = 288;
const { scene, cam, ship, bolt, finish, env } = await finale('shot_17', FRAMES, params.mode ?? 'preview', {
  lens: 29,
  shutter: 0.55,
});
env.rimObj.data.energy = 1.3;
keySceneFloat(scene, 'interdictor_field', [
  [1, 1],
  [FRAMES, 1],
]);
ship('Interdictor418', 'Immobilizer', 3.4, [
  { frame: 1, loc: [7, 73, 7], fwd: [-1, -0.52, -0.06], roll: -0.55 },
]);
ship('ISD2', 'Overwatch', 4, [{ frame: 1, loc: [-35, 8, 16], fwd: [0.74, -1, -0.12], roll: 0.18 }]);
const times = Array.from({ length: 25 }, (_, i) => Math.max(1, i * 12));
const y = (f) => -101 + 0.35 * f;
const weave = (f) => 2.8 * Math.sin(f / 33);
keyCameraTrack(
  cam,
  times.map((frame) => ({
    frame,
    loc: [weave(frame), y(frame), 1],
    target: [weave(frame + 9), y(frame) + 28, 0],
    roll: 0.14 * Math.sin(frame / 27),
  })),
  { interp: 'LINEAR' },
);
for (const i of [-1, 0, 1]) {
  const rogue = ship(
    'XWing',
    'Rogue ' + (i + 2),
    1.12,
    times.map((frame) => {
      const a = frame / 21 + 2 * i;
      const d = 22 - 3 * Math.abs(i) + 2 * Math.cos(a);
      return {
        frame,
        loc: point(scene, cam, frame, [
          d * (i * 0.274 + 0.06 * Math.sin(a)),
          d * (0.034 * Math.sin(a * 1.23) - 0.034),
          -d,
        ]),
        fwd: [0.18 * Math.cos(a), 1, 0.13 * Math.cos(a * 1.23)],
        roll: 0.61 * Math.sin(a),
      };
    }),
  );
  const hunter = ship(
    'TIEInterceptor',
    '181st ' + (i + 2),
    0.84,
    times.map((frame) => {
      const a = frame / 29 + i;
      const d = 11.2 + 1.35 * Math.cos(a);
      return {
        frame,
        loc: point(scene, cam, frame, [
          d * (i * 0.425 + 0.069 * Math.sin(a)),
          d * ((i === 0 ? -0.158 : 0.105) + 0.027 * Math.cos(a)),
          -d,
        ]),
        fwd: [0.13 * Math.cos(a), 1, -i * 0.05],
        roll: -0.52 * Math.cos(a),
      };
    }),
  );
  for (let f = -6 + 5 * (i + 1); f < FRAMES; f += 17) {
    const side = Math.sin(f) > 0 ? 1 : -1;
    const start = point(scene, hunter, f, [side * 0.7, 0.76, 0.38]);
    const miss = point(scene, rogue, f + 6, [side * 1.65, 0, 0.33]);
    await bolt(
      'Pursuit',
      start,
      miss.map((v, j) => 2 * v - start[j]),
      f,
      12,
      0.052,
      4.2,
    );
    if (i === 0)
      await bolt('Broadside', [-19, 2, 12], point(scene, rogue, f + 12, [3, 0, -4]), f, 12, 0.075, 7);
  }
}
return await finish([62, 162, 239]);
