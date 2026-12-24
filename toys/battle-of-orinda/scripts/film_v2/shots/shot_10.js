import { stage } from './act2.js';
import { keyCameraTrack, keyHierarchyVisibility } from '../shot_common_v2.js';

const SHOT = 'shot_10',
  FRAMES = 240;
const { cam, deck, drift, fire, pulse, env, finish } = await stage(SHOT, FRAMES, {
  lens: 29,
  dofFocusDist: 4.2,
  dofFstop: 5,
  clipStart: 0.025,
});
const holoNet = deck('Reaper');
// Contract the orbital pattern about the projected ship, clear of the planet.
holoNet.scale = [0.82, 0.82, 0.82];
holoNet.location = [0.145, -0.027, 0.36];
keyHierarchyVisibility(holoNet, 148, null);
pulse(
  'Gravity wells',
  [-2.35, 3.8, 1.65],
  [1, 0.014, 0.008],
  [
    [1, 0],
    [147, 0],
    [148, 94],
    [151, 35],
    [160, 8],
    [240, 6],
  ],
);
for (const o of [env.planet, env.clouds, env.atmo, env.outer]) o.location.z += 295;
drift('Lusankya', 'Lusankya', 'rep', [29, 152, 10], [-19, -8, 1], -0.38);
drift('Endurance', 'Endurance', 'rep', [-28, 116, 5], [-10, -6, -1], -0.24);
for (const [i, p] of [
  [0, [18, 150, 11]],
  [1, [-32, 116, 5]],
]) {
  const port = [i ? 15 : -13, 14, 0];
  const cfg = { count: i ? 16 : 25, frameEnd: 126, travelFrames: 18, radius: 0.09, boltLen: 10 };
  await fire('red', p, port, { ...cfg, spreadOrigin: i ? 8 : 38, spreadTarget: 13 });
  await fire('green', port, p, { ...cfg, spreadOrigin: 16, spreadTarget: i ? 8 : 38 });
}
keyCameraTrack(cam, [
  { frame: 1, loc: [-1.26, -2.91, 1.85], target: [-0.74, 5, 1.37] },
  { frame: 140, loc: [-2.78, -0.32, 1.76], target: [-1.03, 4.9, 1.38] },
  { frame: FRAMES, loc: [-2.96, 0.32, 1.74], target: [-1.08, 4.8, 1.35] },
]);
return await finish(params.mode);
