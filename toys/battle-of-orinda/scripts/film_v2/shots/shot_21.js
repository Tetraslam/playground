import { finale } from './finale.js';
import { keyCameraTrack } from '../shot_common_v2.js';

const FRAMES = 288;
const { D, scene, cam, cols, finish, env } = await finale('shot_21', FRAMES, params.mode ?? 'preview', {
  lens: 33,
  comp: { dispersion: 0.001, distortion: 0 },
});
for (const shell of [env.planet, env.clouds, env.atmo, env.outer]) shell.location = [1050, 2250, -2990];
env.moon.location = [1190, 4200, 230];
keyCameraTrack(
  cam,
  [
    { frame: 1, loc: [0, -10, 0], target: [-40, 1000, -54], roll: -0.09 },
    { frame: FRAMES, loc: [-18, -10, 3], target: [-38, 1000, -63], roll: -0.072 },
  ],
  { interp: 'LINEAR' },
);
const silver = D.materials.new('Cold silver');
silver.use_nodes = true;
const metal = silver.node_tree.nodes.get('Principled BSDF');
metal.inputs.get('Metallic').default_value = 0.78;
metal.inputs.get('Emission Color').default_value = [0.56, 0.76, 1, 1];
metal.inputs.get('Emission Strength').default_value = 1.7;
for (const [text, size, y, spacing] of [
  ['ORINDA', 0.57, 0.73, 1.47],
  ['12 ABY  —  STAR WARS LEGENDS', 0.145, 0.23, 1.3],
  ['A FAN-ART CINEMATIC SHORT', 0.126, -0.22, 1.2],
  ['BUILT WITH BLENDER 5.3 · BAKU · SAKUGA', 0.113, -0.49, 1.15],
]) {
  const font = D.curves.new(text, 'FONT');
  font.body = text;
  font.size = size;
  font.space_character = spacing;
  font.align_x = 'CENTER';
  font.align_y = 'CENTER';
  font.extrude = size * 0.022;
  font.bevel_depth = size * 0.005;
  font.materials.append(silver);
  const line = D.objects.new(text, font);
  cols.interiors.objects.link(line);
  line.parent = cam;
  line.location = [-0.51, y + 0.14, -8];
  line.visible_shadow = false;
}
// Fade the entire print, including the starfield and all glare passes.
const tree = scene.compositing_node_group;
const output = Array.from(tree.nodes)
  .find((n) => n.type === 'GROUP_OUTPUT')
  .inputs.get('Image');
const source = output.links[0].from_socket;
const dissolve = tree.nodes.new('ShaderNodeMix');
dissolve.data_type = 'RGBA';
dissolve.inputs.get('A').default_value = [0, 0, 0, 1];
tree.links.new(source, dissolve.inputs.get('B'));
tree.links.new(dissolve.outputs.get('Result'), output);
const alpha = dissolve.inputs.get('Factor');
for (const [frame, value] of [
  [1, 0],
  [24, 0],
  [60, 1],
  [220, 1],
  [264, 0],
  [FRAMES, 0],
]) {
  alpha.default_value = value;
  alpha.keyframe_insert('default_value', { frame });
}
return await finish([42, 60, 242, 264]);
