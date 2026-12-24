// Standard 4-Angle ILM Studio Lookdev Rig for Film v2 Hero Asset Approval
// Usage inside any asset script:
//   await renderAssetLookdev(assetName, rootObj, extentRadius, { macroTarget, macroDist, aftDist });
import bpy from 'bpy';
import { Vector } from 'mathutils';

export const V2_ROOT = '/home/tetraslam/Programming/playground/toys/battle-of-orinda';
export const V2_ASSETS = V2_ROOT + '/renders/film_v2/assets';
export const V2_TEXTURES = V2_ROOT + '/renders/film_v2/textures';

export function setupLookdevWorldAndLights(scene) {
  const D = bpy.data;
  const col = D.collections.new('Lookdev_Rig_Temp');
  scene.collection.children.link(col);

  // Pitch-dark subtle starfield space backdrop
  const world = scene.world || D.worlds.new('LookdevSpace');
  scene.world = world;
  world.use_nodes = true;
  const nt = world.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputWorld');
  const bg = nt.nodes.new('ShaderNodeBackground');
  bg.inputs.get('Color').default_value = [0.008, 0.012, 0.020, 1.0];
  bg.inputs.get('Strength').default_value = 0.22;
  nt.links.new(bg.outputs.get('Background'), out.inputs.get('Surface'));

  // Hard crisp Orinda Star Solar Key (upper-right-front)
  const sunD = D.lights.new('Lookdev_Key_Sun', 'SUN');
  sunD.energy = 5.0;
  sunD.color = [1.0, 0.96, 0.90];
  sunD.angle = 0.008;
  const sunO = D.objects.new('Lookdev_Key_Sun', sunD);
  sunO.rotation_euler = Vector([-0.72, -0.45, -0.52]).to_track_quat('-Z', 'Y').to_euler();
  col.objects.link(sunO);

  // Cool Sapphire Orinda Planet-Shine Bounce from below
  const bncD = D.lights.new('Lookdev_Planet_Bounce', 'SUN');
  bncD.energy = 0.85;
  bncD.color = [0.22, 0.56, 1.0];
  bncD.angle = 0.35;
  const bncO = D.objects.new('Lookdev_Planet_Bounce', bncD);
  bncO.rotation_euler = Vector([0.25, 0.15, 0.95]).to_track_quat('-Z', 'Y').to_euler();
  col.objects.link(bncO);

  // Subtle Steel Rim from back-left
  const rimD = D.lights.new('Lookdev_Back_Rim', 'SUN');
  rimD.energy = 0.95;
  rimD.color = [0.68, 0.80, 1.0];
  rimD.angle = 0.025;
  const rimO = D.objects.new('Lookdev_Back_Rim', rimD);
  rimO.rotation_euler = Vector([0.65, 0.55, -0.42]).to_track_quat('-Z', 'Y').to_euler();
  col.objects.link(rimO);

  // Cycles OPTIX GPU + AgX + Subtle Bloom Compositor
  scene.render.engine = 'CYCLES';
  scene.cycles.device = 'GPU';
  scene.cycles.samples = 48;
  scene.cycles.use_adaptive_sampling = true;
  scene.cycles.adaptive_threshold = 0.02;
  scene.cycles.use_denoising = true;
  scene.cycles.max_bounces = 6;
  scene.view_settings.view_transform = 'AgX';
  scene.view_settings.look = 'AgX - Medium High Contrast';

  const comp = D.node_groups.new('LookdevComp', 'CompositorNodeTree');
  comp.interface.new_socket({ name: 'Image', in_out: 'OUTPUT', socket_type: 'NodeSocketColor' });
  const rl = comp.nodes.new('CompositorNodeRLayers');
  const gl = comp.nodes.new('CompositorNodeGlare');
  gl.inputs.get('Type').default_value = 'Bloom';
  gl.inputs.get('Quality').default_value = 'High';
  gl.inputs.get('Threshold').default_value = 3.2;
  gl.inputs.get('Size').default_value = 0.45;
  gl.inputs.get('Strength').default_value = 0.22;
  const gOut = comp.nodes.new('NodeGroupOutput');
  comp.links.new(rl.outputs.get('Image'), gl.inputs.get('Image'));
  comp.links.new(gl.outputs.get('Image'), gOut.inputs.get('Image'));
  scene.compositing_node_group = comp;

  return col;
}

// Saves the CLEAN standalone asset .blend (WITHOUT temp lookdev lights!) AND renders a 4-angle Cycles GPU lookdev sheet!
export async function saveAndRenderAsset(assetSlug, heroCollectionName, extentRadius, opts = {}) {
  const D = bpy.data;
  const C = bpy.context;
  const scene = C.scene;
  C.view_layer.update();

  // Pack all external textures into the standalone .blend so appending into any shot is 100% self-contained!
  try { bpy.ops.file.pack_all(); } catch (_) {}

  // Save clean standalone .blend FIRST (only the Hero_<Name> collection, zero temp lights!)
  const blendPath = `${V2_ASSETS}/${assetSlug}.blend`;
  await ba.session.save({ path: blendPath });

  // Now attach temp lookdev lights/world and render 4-angle Cycles GPU sheet!
  const tempCol = setupLookdevWorldAndLights(scene);
  const r = extentRadius;
  const center = opts.center || [0, 0, 0];
  const macroTarget = opts.macroTarget || [0, r * 0.15, r * 0.12];
  const macroDist = opts.macroDist || r * 0.65;
  const views = opts.views || [
    { label: 'Hero 3/4', location: [center[0] + r * 1.45, center[1] + r * 1.35, center[2] + r * 0.68], target: center, lens: 42 },
    { label: 'Macro Detail', location: [macroTarget[0] + macroDist * 0.85, macroTarget[1] + macroDist * 0.55, macroTarget[2] + macroDist * 0.45], target: macroTarget, lens: 55 },
    { label: 'Side Profile', location: [center[0] + r * 2.15, center[1], center[2] + r * 0.12], target: center, lens: 45 },
    { label: 'Aft Engines', location: [center[0] - r * 0.85, center[1] - r * 1.65, center[2] + r * 0.48], target: [center[0], center[1] - r * 0.35, center[2]], lens: 42 },
  ];

  const sheetPath = `${V2_ASSETS}/${assetSlug}_lookdev.png`;
  const sheet = await ba.render.contact_sheet({
    path: sheetPath,
    preset: 'scene',
    device: 'GPU',
    tile_width: 960,
    tile_height: 540,
    views,
  });

  return {
    asset: assetSlug,
    collection: heroCollectionName,
    blend: blendPath,
    lookdev: sheet.path,
  };
}
