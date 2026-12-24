import { stage } from './act3.js';

const SHOT = 'shot_13',
  FRAMES = 288;
const { horizon, ship, hero, fire, salvo, finish } = await stage(SHOT, FRAMES, {
  lens: 25,
  dofFocusDist: 5.5,
  dofFstop: 4.5,
});
horizon(-2620, [-1010, 4200, 534]);
const bridge = hero('Bridge_Lusankya', 'interiors', [0, 0, 0]);
bridge.findChild('Deck commander').location.y = 4.85;
const net = bridge.findChild('Holo_Net');
net.hide_render = net.hide_viewport = false;
for (const o of bridge.objects) {
  if (!/^(Beacon|Cove|Chart bounce)/.test(o.name)) continue;
  const base = o.data.energy;
  for (let f = 1; f <= FRAMES + 1; f += 12) {
    o.data.energy = base * (f % 24 === 1 ? 0.94 : 0.13);
    o.data.keyframe_insert('energy', { frame: f });
  }
}
// Pulse the separate field mesh around the centre of its six emitters.
for (let f = 1; f <= FRAMES + 1; f += 12) {
  const s = f % 24 === 1 ? 1.12 : 0.9;
  net.scale = [s, s, s];
  net.location = [0.366, -0.15, 1.821].map((v) => v * (1 - s));
  for (const prop of ['location', 'scale']) net.keyframe_insert(prop, { frame: f });
}
const left = [-106, 268, 19],
  right = [101, 241, 21],
  carrier = [18, 91, 8];
ship('Endurance', 'rep', carrier, [1, -0.52, -0.18], 0.39);
ship('Reaper', 'imp', left, [1, -0.6, -0.1], 0.5);
ship('Dominion', 'imp', right, [-1, -0.4, -0.2], -0.4);
for (const origin of [left, right]) {
  await salvo(origin, carrier, 'green', 56, { radius: 0.16, spreadOrigin: 22 });
  await salvo([Math.sign(origin[0]) * 16, 18, -4], origin, 'red', 35, { radius: 0.125 });
}
for (const [i, f] of [-29, 69, 170, 249].entries())
  await fire('Outside' + i, [16 + i * 1.6, 89, 8.9], f, f + 162, 3.6, 8);
return await finish(
  params.mode,
  [
    { frame: 1, loc: [-0.21, -3.82, 1.81], target: [-0.17, 5, 1.24] },
    { frame: FRAMES, loc: [-1.25, 0.1, 1.53], target: [-0.82, 5, 1.29] },
  ],
  [70, 171, 250].map((start) => ({ start, end: start + 20, amp: 0.039 })),
);
