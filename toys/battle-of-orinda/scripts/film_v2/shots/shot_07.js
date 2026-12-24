import { stage } from './act2.js';
import { keyCameraTrack } from '../shot_common_v2.js';

const SHOT = 'shot_07',
  FRAMES = 216;
const { D, cam, deck, drift, fire, pulse, env, finish } = await stage(SHOT, FRAMES, {
  lens: 24,
  dofFocusDist: 5.5,
  dofFstop: 4.5,
  clipStart: 0.03,
});
const net = deck('Lusankya');
net.hide_render = net.hide_viewport = true;
const wedge = D.objects.get('Deck commander');
wedge.location.y = 4.62;
wedge.scale.x = 0.93;
for (const [frame, yaw] of [
  [1, 0.23],
  [42, 0.23],
  [55, 0.68],
  [96, 0.42],
  [130, 0.42],
  [146, 0.83],
  [200, 0.38],
]) {
  wedge.rotation_euler.z = yaw;
  wedge.keyframe_insert('rotation_euler', { frame });
}
D.materials
  .get('Pearl')
  .node_tree.nodes.get('Principled BSDF')
  .inputs.get('Emission Strength').default_value = 2;
pulse('Rim on uniform', [-0.66, 5.32, 1.94], [0.33, 0.66, 1], [[1, 52]]);
env.rimObj.data.energy = 1.28;
for (const o of [env.planet, env.clouds, env.atmo, env.outer]) o.location.z += 264;
drift('Reaper', 'Reaper', 'imp', [-27, 136, 11], [24, -12, -2], 0.38);
drift('ISD2', 'Vanguard', 'imp', [32, 97, 3], [12, -8, -1], 0.34);
await fire('green', [-24, 128, 10], [11, 10, 1], {
  count: 65,
  spreadOrigin: 36,
  spreadTarget: 20,
  travelFrames: 18,
  boltLen: 11,
  radius: 0.098,
});
await fire('green', [36, 94, 4], [-13, 13, 2], {
  count: 37,
  spreadOrigin: 10,
  spreadTarget: 10,
  travelFrames: 16,
  boltLen: 8,
  radius: 0.079,
});
const shakes = [];
for (const [start, end, sign] of [
  [42, 68, 1],
  [130, 162, -1],
]) {
  shakes.push({ start, end, amp: 0.085 });
  await fire('green', [-23 * sign, 119, 10], [sign * 3, 9, 2], {
    fLaunch: start - 14,
    fHit: start + 5,
    boltLen: 16,
    radius: 0.13,
  });
  pulse(
    'Flash through glass',
    [sign * 2, 6.6, 2.4],
    [0.035, 1, 0.14],
    [
      [start, 0],
      [start + 5, 660],
      [start + 8, 70],
      [start + 11, 300],
      [end, 0],
    ],
  );
}
for (const sign of [-1, 1]) {
  pulse(
    'General quarters',
    [sign * 1.9, 2, 2.95],
    [1, 0.009, 0.004],
    Array.from({ length: 13 }, (_, i) => [1 + i * 18, i % 2 ? 380 : 14]),
  );
}
keyCameraTrack(
  cam,
  [
    { frame: 1, loc: [0.46, -4.6, 1.74], target: [-0.18, 5.7, 1.24], lens: 24 },
    { frame: FRAMES, loc: [-0.68, -1.6, 1.48], target: [-0.36, 5.8, 1.12], lens: 26 },
  ],
  { shakes },
);
return await finish(params.mode);
