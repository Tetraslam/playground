import { finale, point } from './finale.js';
import { keyCameraTrack, keySceneFloat } from '../shot_common_v2.js';
import { addProtonTorpedoV2, addVolumetricExplosionV2 } from '../vfx/vfx_v2.js';

const FRAMES = 336;
const { scene, cols, mats, cam, ship, finish, env } = await finale(
  'shot_18',
  FRAMES,
  params.mode ?? 'preview',
  { lens: 42 },
);
env.rimObj.data.energy = 1.15;
const heading = [-1, -0.54, -0.12];
const cruiser = ship('Interdictor418', 'Immobilizer', 1, [
  { frame: 1, loc: [2, 0, 0], fwd: heading, roll: -0.57 },
  { frame: 130, loc: [2, 0, 0], fwd: heading, roll: -0.57 },
  { frame: 185, loc: [1.75, 0, -0.24], fwd: [-1, -0.55, -0.18], roll: -0.68 },
  { frame: FRAMES, loc: [0, 1, -4.6], fwd: [-1, -0.56, -0.73], roll: -1.91 },
]);
keySceneFloat(scene, 'interdictor_field', [
  [1, 1],
  [122, 1],
  [126, 2.2],
  [134, 0.15],
  [140, 1.4],
  [148, 0],
  [FRAMES, 0],
]);
// The fringe follows the field already; extinguish the separate constant collar lamps too.
const projector = Array.from(cruiser.instance_collection.all_objects).find((o) =>
  o.name.endsWith('_Projectors'),
);
const collar = Array.from(projector.data.materials).find((m) => m.name.startsWith('V2_GravCollar')).node_tree;
const strength = Array.from(collar.nodes)
  .find((n) => n.type === 'EMISSION')
  .inputs.get('Strength');
const field = collar.nodes.new('ShaderNodeAttribute');
field.attribute_type = 'VIEW_LAYER';
field.attribute_name = 'interdictor_field';
const gain = collar.nodes.new('ShaderNodeMath');
gain.operation = 'MULTIPLY';
gain.inputs[1].default_value = strength.default_value;
collar.links.new(field.outputs.get('Fac'), gain.inputs[0]);
collar.links.new(gain.outputs[0], strength);
// The projector meshes are baked from a 24-unit dry dock.
const dock = (frame, xyz) =>
  point(
    scene,
    cruiser,
    frame,
    xyz.map((v) => (v * 16.5) / 24),
  );
const dome = dock(122, [-1.52, -0.87, 1.32]);
for (const i of [0, -1, 1]) {
  const keys = [
    [1, [-6, -16, 2.6], [0.48, 1, -0.32], 0.43],
    [52, [-4.2, -12, 0.86], [0.52, 1, -0.04], 0.06],
    [62, [-3.75, -11.2, 0.78], [0.56, 1, 0.03], -0.08],
    [107, [-1.25, -7, 2.1], [0.86, 1, 0.68], -0.64],
    [143, [3, -3, 5], [1, 0.83, 0.58], -1.12],
    [215, [16, 8, 9], [1, 1, 0.19], -0.12],
  ].map(([frame, [x, y, z], fwd, roll]) => ({
    frame,
    loc: [x + i * 1.55, y - i * 1.4, z - i * 0.65],
    fwd,
    roll: roll + i * 0.22,
  }));
  const fighter = ship('XWing', 'Rogue ' + (i + 2), 0.5, keys);
  if (i === 0)
    for (const [fLaunch, fHit, s] of [
      [52, 122, -1],
      [62, 130, 1],
    ]) {
      await addProtonTorpedoV2(cols.vfx, mats, {
        name: 'Proton' + fHit,
        p0: point(scene, fighter, fLaunch, [0.14 * s, 0.58, -0.1]),
        p1: dome,
        fLaunch,
        fHit,
        radius: 0.071,
      });
    }
}
for (const [startFrame, center, maxRadius, endFrame] of [
  [122, dome, 5.8, 227],
  [152, dock(152, [-1.91, -4.85, 1.69]), 2.6, 270],
  [184, dock(184, [0, -8.8, 3]), 2.15, 331],
]) {
  const electricCyan = startFrame === 122;
  const { volObj } = await addVolumetricExplosionV2(cols.vfx, mats, {
    name: 'Collapse' + startFrame,
    center,
    startFrame,
    endFrame,
    maxRadius,
    electricCyan,
    withShockwave: electricCyan,
    debrisCount: electricCyan ? 42 : 21,
    seed: startFrame,
  });
  // Thin the soot along the line of sight so the deck fires read through the first plume.
  const nodes = volObj.data.materials[0].node_tree.nodes;
  const density = Array.from(nodes)
    .find((n) => n.type === 'PRINCIPLED_VOLUME')
    .inputs.get('Density');
  density.links[0].from_node.inputs[1].default_value = (electricCyan ? 2.3 : 6) / maxRadius;
}
keyCameraTrack(
  cam,
  [
    { frame: 1, loc: [-7, -29, 5], target: [-1.6, 0, 0.5] },
    { frame: 122, loc: [-2, -22, 4], target: [0.66, 0, 0.4] },
    { frame: FRAMES, loc: [5, -32, 2], target: [0, 1, -4.6], roll: 0.32 },
  ],
  {
    shakes: [
      { start: 121, end: 154, amp: 0.15 },
      { start: 184, end: 197, amp: 0.048 },
    ],
  },
);
return await finish([70, 122, 130, 151]);
