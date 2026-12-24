import { stage } from './act1.js';
import { keySceneFloat } from '../shot_common_v2.js';

const FRAMES = 168;
const { D, cam, scene, cols, env, flight, dolly, bounce, finish } = await stage('shot_01', FRAMES);
bounce([-158, 148, -22], [-130, 350, 25], 470000, 190);
env.rimObj.data.energy = 1.4;
env.moon.location = [1440, 4200, 90];
flight('reaper', [-156, 405, 27], [-109, 385, 18], 0.39);
flight('isd2', [-113, 274, 4], [-71, 257, -3], 0.32);
flight('isd2', [-134, 440, 43], [-96, 424, 30], 0.38);
dolly(
  [1, [0, 0, 0], [0, 200, 2], 31, -0.09],
  [84, [4, 11, 0], [7, 211, -12], 33, -0.06],
  [FRAMES, [10, 23, 0], [12, 223, -22], 34, -0.035],
);

// A camera-space optical matte: only camera rays can see the type.
keySceneFloat(scene, 'title_alpha', [[14, 0], [42, 1], [104, 1], [134, 0]]);
const mat = D.materials.new('Silver print');
mat.use_nodes = true;
const { nodes, links } = mat.node_tree;
nodes.clear();
const alpha = nodes.new('ShaderNodeAttribute');
alpha.attribute_type = 'VIEW_LAYER';
alpha.attribute_name = 'title_alpha';
const ink = nodes.new('ShaderNodeEmission');
ink.inputs[0].default_value = [0.66, 0.83, 1, 1];
ink.inputs[1].default_value = 1.75;
const mix = nodes.new('ShaderNodeMixShader');
links.new(alpha.outputs.get('Fac'), mix.inputs[0]);
links.new(nodes.new('ShaderNodeBsdfTransparent').outputs[0], mix.inputs[1]);
links.new(ink.outputs[0], mix.inputs[2]);
links.new(mix.outputs[0], nodes.new('ShaderNodeOutputMaterial').inputs[0]);
for (const [body, size, y, spacing] of [
  ['ORINDA', 0.143, 0.16, 1.56],
  ['12 ABY  —  THE MID RIM', 0.037, 0.035, 1.25],
]) {
  const text = D.curves.new(body, 'FONT');
  text.body = body;
  text.size = size;
  text.space_character = spacing;
  text.align_x = 'CENTER';
  text.align_y = 'CENTER';
  text.extrude = 0.0007;
  text.bevel_depth = 0.0002;
  text.materials.append(mat);
  const ob = D.objects.new(body, text);
  cols.vfx.objects.link(ob);
  ob.parent = cam;
  ob.location = [0, y, -2];
  ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = false;
}
return await finish(params.mode);
