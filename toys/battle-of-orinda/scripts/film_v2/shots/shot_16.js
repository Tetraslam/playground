import { finale, point } from './finale.js';
import { appendHeroAsset, keyShipTrack, keySceneFloat } from '../shot_common_v2.js';
import { CADMeshBuilder } from '../cad_lib.js';

const FRAMES = 288;
const { scene, cols, cam, ship, bolt, finish, env, mats } = await finale(
  'shot_16',
  FRAMES,
  params.mode ?? 'preview',
  { lens: 26, clipStart: 0.04, dofFocusDist: 1.8, dofFstop: 5.6 },
);
const cockpit = appendHeroAsset(
  'asset_xwing_cockpit',
  'Hero_XWing_Cockpit',
  'Hero_XWing_Cockpit_Root',
  cols.interiors,
);
// Put the 0.48-unit screen at the 1.8-unit focal plane. Preserve its angular size.
cockpit.root.scale = [3.75, 3.75, 3.75];
for (const ob of cockpit.objects) if (ob.type === 'LIGHT') ob.data.energy *= 3.75 ** 2;
env.rimObj.data.energy = 1.1;
const brackets = new CADMeshBuilder();
for (const x of [-1, 1])
  for (const z of [-1, 1]) {
    brackets.addBox(x * 0.046, 0, z * 0.041, 0.009, 0.0002, 0.001);
    brackets.addBox(x * 0.05, 0, z * 0.037, 0.001, 0.0002, 0.009);
  }
const reticle = await brackets.upload('Range gate', [mats.moltenHull], cols.interiors);
reticle.parent = cockpit.root;
reticle.location = [0.169, 0.5155, 0.055];
reticle.rotation_euler = [0, 0, 0.238];
for (const [frame, k] of [
  [1, 1.39],
  [155, 1.14],
  [212, 0.95],
  [220, 1.05],
  [227, 0.95],
  [288, 0.95],
]) {
  reticle.scale = [k, 1, k];
  reticle.keyframe_insert('scale', { frame });
}
cam.parent = cockpit.root;
cam.location = [0, 0.04, 0.14];
cam.rotation_euler = [Math.PI / 2, 0, 0];
cam.data.shift_y = -0.074;
keySceneFloat(scene, 'interdictor_field', [
  [1, 1],
  [FRAMES, 1],
]);
ship('Interdictor418', 'Immobilizer', 5, [
  { frame: 1, loc: [0, 0, 0], fwd: [-1, -0.44, -0.12], roll: -0.46 },
]);
const path = (frame) => {
  const x = 5 * Math.sin(frame / 31),
    y = -230 + frame * 0.58,
    z = 12 + 3 * Math.cos(frame / 27);
  return { frame, loc: [x, y, z], fwd: [x / y + 0.2, 1, z / y - 0.056], roll: 0.19 * Math.cos(frame / 29) };
};
const times = Array.from({ length: 25 }, (_, i) => Math.max(1, i * 12));
keyShipTrack(cockpit.root, times.map(path), 'BEZIER');
for (const side of [-1, 1]) {
  ship(
    'XWing',
    'Rogue ' + (3 + side),
    1.52,
    times.map((frame) => {
      const peel = Math.max(0, frame - (side > 0 ? 182 : 235)) / 48;
      const depth = 7.8 + 1.35 * Math.cos(frame / 38 + side);
      const loc = point(scene, cockpit.root, frame, [
        side * depth * (0.39 + 0.048 * Math.sin(frame / 32) + peel * 0.36),
        depth,
        depth * ((side > 0 ? 0.127 : -0.105) + 0.019 * Math.cos(frame / 34) + peel * 0.11),
      ]);
      return {
        frame,
        loc,
        fwd: [0.15 + side * peel, 1, -0.1 + peel * 0.32],
        roll: 0.42 * Math.sin(frame / 21 + side) + side * peel,
      };
    }),
  );
  for (let f = 5 + side * 3; f < FRAMES; f += 19) {
    await bolt(
      'KX9',
      point(scene, cockpit.root, f, [side * 3.07, 3.88, 0.004]),
      [side * 5, 0, 4],
      f,
      15,
      0.069,
      8,
      'red',
    );
    await bolt(
      'Flak',
      [side * 24, -5, 3],
      point(scene, cockpit.root, f, [side * 2, -2, 1.6 * Math.sin(f)]),
      f - 13,
      13,
      0.1,
      10,
    );
  }
}
return await finish([47, 156, 265]);
