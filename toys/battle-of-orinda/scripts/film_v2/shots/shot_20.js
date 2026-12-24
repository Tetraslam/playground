import { finale } from './finale.js';
import { appendHeroAsset, aimShip, keyAppendedEnduranceBreakup, keyCameraTrack } from '../shot_common_v2.js';
import { CADMeshBuilder, makeRng } from '../cad_lib.js';

const FRAMES = 528;
const { D, cols, mats, cam, ship, finish, env } = await finale('shot_20', FRAMES, params.mode ?? 'preview', {
  lens: 35,
});
env.rimObj.data.energy = 2.1;
env.moon.location = [-1800, 4200, 390];
const endur = appendHeroAsset('asset_endurance', 'Hero_Endurance', 'Hero_Endurance_Root', cols.rep);
aimShip(endur.root, [0, 0, 0], [1, 0.22, -0.17], 0.27);
keyAppendedEnduranceBreakup(endur, 1, 2);
const ribs = endur.findChild('InternalBreak');
const opposite = D.objects.new('Forward fracture', ribs.data);
cols.rep.objects.link(opposite);
opposite.parent = endur.findChild('Endurance_Fore');
opposite.rotation_euler = [0, 0, Math.PI];
const heat = Array.from(ribs.data.materials)
  .find((m) => m.name.startsWith('V2_MoltenHull'))
  .node_tree.nodes.get('Emission')
  .inputs.get('Strength');
for (const [frame, power] of [
  [1, 4.5],
  [128, 2.8],
  [320, 1.3],
  [FRAMES, 0.47],
]) {
  heat.default_value = power;
  heat.keyframe_insert('default_value', { frame });
}
// Replace both breakup keys: the cut starts well after the separation.
for (const [name, sign] of [
  ['Fore', 1],
  ['Aft', -1],
]) {
  const half = endur.findChild('Endurance_' + name);
  half.animation_data_clear();
  for (const [frame, d] of [
    [1, 1],
    [FRAMES, 1.85],
  ]) {
    half.location = [-sign * d, sign * 3 * d, -sign * 1.2 * d];
    half.rotation_euler = [-0.16 * d, -sign * 0.3 * d, sign * 0.17 * d];
    for (const attr of ['location', 'rotation_euler']) half.keyframe_insert(attr, { frame });
  }
}
const rand = makeRng(2012);
const wreck = new CADMeshBuilder();
wreck.addBox(0, 0, 0, 1, 0.37, 0.17);
const shard = await wreck.upload('Fracture', [mats.imperialDark], cols.vfx);
for (let i = 0; i < 98; i++) {
  const piece = i === 0 ? shard : D.objects.new('Spall', shard.data);
  if (i) cols.vfx.objects.link(piece);
  const size = 0.05 + 0.59 * rand() ** 4;
  piece.scale = [size, size, size];
  const offset = [(rand() - 0.5) * 11, (rand() - 0.5) * 16, (rand() - 0.5) * 6];
  for (const [frame, d] of [
    [1, 1],
    [FRAMES, 2.2],
  ]) {
    piece.location = offset.map((x) => x * d);
    piece.rotation_euler = [rand() * 5, rand() * 5, rand() * 5];
    for (const attr of ['location', 'rotation_euler']) piece.keyframe_insert(attr, { frame });
  }
}
const light = D.lights.new('Dying breach', 'POINT');
const ember = D.objects.new(light.name, light);
cols.vfx.objects.link(ember);
ember.parent = endur.findChild('Endurance_Aft');
ember.location = [0, 0.4, 0.7];
light.color = [1, 0.16, 0.012];
light.shadow_soft_size = 0.8;
for (let frame = 1; frame <= FRAMES; frame += 7) {
  light.energy = (90 + rand() * 100) * (1 - (0.77 * frame) / FRAMES);
  light.keyframe_insert('energy', { frame });
}
for (const [type, x, y, z] of [
  ['Reaper', -23, 78, 18],
  ['Dominion', 49, 116, 29],
  ['ISD2', -54, 42, 5],
  ['ISD2', 54, 40, 4],
  ['ISD2', 23, 62, 1],
]) {
  ship(type, 'Blockade ' + type, 1, [
    { frame: 1, loc: [x - 62, y + 24, z + 6], fwd: [1, -0.38, -0.1], roll: 0.33 },
    { frame: FRAMES, loc: [x, y, z], fwd: [1, -0.38, -0.1], roll: 0.33 },
  ]);
}
for (let i = 0; i < 4; i++) {
  const y = -12 + 3 * i,
    z = 2.8 + 1.4 * (i % 2);
  ship('TIEInterceptor', 'Patrol ' + i, 0.83, [
    { frame: 1, loc: [-37 - 6 * i, y, z], fwd: [1, -0.21, 0.03], roll: 0.14 },
    { frame: FRAMES, loc: [59 - 6 * i, y - 20, z + 3], fwd: [1, -0.21, 0.03], roll: -0.19 },
  ]);
}
keyCameraTrack(
  cam,
  [
    { frame: 1, loc: [-6, -28, 6], target: [0, 0, 0], lens: 35 },
    { frame: FRAMES, loc: [14, -102, 9], target: [3, 0, 8], lens: 30 },
  ],
  { interp: 'LINEAR' },
);
return await finish([90, 204, 315]);
