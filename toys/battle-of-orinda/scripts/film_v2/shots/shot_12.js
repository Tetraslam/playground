import { stage } from './act3.js';

const SHOT = 'shot_12',
  FRAMES = 240;
const { D, cols, horizon, ship, hero, fire, salvo, finish } = await stage(SHOT, FRAMES, { lens: 32 });
horizon(-2760, [0, 4200, 1100]);
const carrier = hero('Endurance', 'rep', [0, 26, 0], [-0.51, -1, -0.02], -0.22);
for (const x of [-1, 1]) {
  const lamp = D.lights.new('Ready line', 'AREA');
  lamp.color = [0.79, 0.89, 1];
  lamp.energy = 11;
  lamp.size = 0.9;
  const fixture = D.objects.new('Ready line', lamp);
  cols.rep.objects.link(fixture);
  fixture.parent = carrier.root;
  fixture.location = [x, 10.35, 0.33];
}
const left = [-54, 166, 36],
  right = [47, 127, 29];
ship('Reaper', 'imp', left, [1, -0.75, -0.26], 0.43);
ship('Dominion', 'imp', right, [-1, -0.57, -0.24], -0.58);
const breaches = [
  [-1, 20.6, 1.2],
  [4.6, 29, 1.7],
  [-3.3, 24, -1],
];
for (const [i, f] of [55, 118, 178].entries()) {
  await fire('FlightDeck' + i, breaches[i], f, f + 99, [2.5, 3, 3.5][i], 27);
}
for (const [i, origin] of [left, right].entries()) {
  for (const [j, impactStyle] of ['shield', 'hull'].entries()) {
    await salvo(origin, breaches[(i + j) % 3], 'green', 16, {
      impactStyle,
      impactRadius: 0.73,
      sparkCount: 6,
      spreadTarget: 2.2,
      spreadOrigin: 17,
      travelFrames: 29,
      boltLen: 6,
      radius: 0.066,
    });
  }
  await salvo(origin, [0, 26, 0], 'green', 38, { spreadOrigin: 21, spreadTarget: 8, radius: 0.069 });
}
return await finish(
  params.mode,
  [
    { frame: 1, loc: [-7, 5, -0.6], target: [-3.8, 26, 1.55], roll: -0.035 },
    { frame: FRAMES, loc: [6, -1, -2.5], target: [1.4, 26, 1.04], roll: 0.045 },
  ],
  [
    { start: 1, end: 240, amp: 0.04 },
    ...[55, 118, 178].map((start) => ({ start, end: start + 21, amp: 0.16 })),
  ],
);
