import bpy from 'bpy';

// Tap each optical pass from the same linear negative. Bloom must never
// retrigger streaks, especially over large fireballs.
export function setupFilmCompositorV2(scene, opts = {}) {
  const tree = bpy.data.node_groups.new('Orinda · optical print', 'CompositorNodeTree');
  tree.interface.new_socket({ name: 'Image', in_out: 'OUTPUT', socket_type: 'NodeSocketColor' });
  function node(type, x, y, values = {}) {
    const n = tree.nodes.new(type);
    n.location = [x, y];
    for (const [key, value] of Object.entries(values)) n.inputs.get(key).default_value = value;
    return n;
  }
  const link = (out, n, key) => tree.links.new(out, n.inputs.get(key));
  const raw = node('CompositorNodeRLayers', -1100, 250).outputs.get('Image');
  let image = raw;
  function combine(mode, factor, layer, x) {
    const n = node('ShaderNodeMix', x, 250);
    n.data_type = 'RGBA';
    n.blend_type = mode;
    n.inputs.get('Factor').default_value = factor;
    link(image, n, 'A');
    link(layer, n, 'B');
    image = n.outputs.get('Result');
  }
  const passes = [
    { Type: 'Bloom', Threshold: 2.8, Size: 0.42, Strength: 0.24 },
    { Type: 'Bloom', Threshold: 5.5, Size: 0.78, Strength: 0.1 },
    {
      Type: 'Streaks',
      Threshold: 8.5,
      Streaks: 2,
      'Streaks Angle': 0,
      Fade: 0.9,
      Strength: 0.14,
      Tint: [0.42, 0.68, 1, 1],
      'Color Modulation': 0,
      Iterations: 4,
    },
  ];
  passes.forEach((settings, i) => {
    const n = node('CompositorNodeGlare', -820 + i * 205, -80, { Quality: 'High', ...settings });
    link(raw, n, 'Image');
    combine('ADD', 1, n.outputs.get('Glare'), -620 + i * 205);
  });
  const lens = node('CompositorNodeLensdist', 0, 250, {
    Distortion: opts.distortion ?? -0.006,
    Dispersion: opts.dispersion ?? 0.004,
    Fit: true,
  });
  link(image, lens, 'Image');
  image = lens.outputs.get('Image');
  const width = (scene.render.resolution_x * scene.render.resolution_percentage) / 100;
  const ellipse = node('CompositorNodeEllipseMask', -180, -100, { Size: [1.14, 0.84] });
  const blur = node('CompositorNodeBlur', 20, -100, { Size: [width * 0.26, width * 0.26] });
  link(ellipse.outputs.get('Mask'), blur, 'Image');
  combine('MULTIPLY', opts.vignette ?? 0.17, blur.outputs.get('Image'), 250);
  link(image, node('NodeGroupOutput', 480, 250), 'Image');
  scene.compositing_node_group = tree;
  return tree;
}
