// SHOT 01 (0:00-0:07, 168 frames @ 24fps): DEEP SPACE DRIFT OVER ORINDA + OPENING TITLE
// Slow majestic orbital reveal across Orinda's blazing cyan-sapphire limb, swirling storm bands,
// and cratered moon, with an understated silver-blue Star Wars theatrical title card floating in deep space.
import bpy from 'bpy';
import { Vector } from 'mathutils';
import { initShotScene, keyCameraTrack, keyVisibility, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildISD2 } from '../film_assets.js';
import { aimShip, keyShipTrack, addInstance } from '../film_common.js';

const SHOT = 'shot_01';
const FRAMES = 168;

async function buildTitlePlane(coll, textMain, textSub, cam) {
  // Subtle crisp 3D beveled Star Wars opening title floating in deep space ahead of camera
  const D = bpy.data;
  const matTitle = D.materials.new('OpeningTitleMat');
  matTitle.use_nodes = true;
  const nt = matTitle.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const mixSh = nt.nodes.new('ShaderNodeMixShader');
  const transp = nt.nodes.new('ShaderNodeBsdfTransparent');
  const em = nt.nodes.new('ShaderNodeEmission');
  em.inputs.get('Color').default_value = [0.76, 0.88, 1.0, 1.0];
  em.inputs.get('Strength').default_value = 3.2;

  const attr = nt.nodes.new('ShaderNodeAttribute');
  attr.attribute_type = 'VIEW_LAYER';
  attr.attribute_name = 'title_alpha';
  nt.links.new(attr.outputs.get('Fac'), mixSh.inputs.get('Fac'));
  nt.links.new(transp.outputs.get('BSDF'), mixSh.inputs[1]);
  nt.links.new(em.outputs.get('Emission'), mixSh.inputs[2]);
  nt.links.new(mixSh.outputs.get('Shader'), out.inputs.get('Surface'));

  // Key smooth fade-in (f12->f40) -> hold -> smooth fade-out (f108->f136)
  const sc = bpy.context.scene;
  sc['title_alpha'] = 0.5;
  for (const [f, v] of [[1, 0.0], [14, 0.0], [42, 1.0], [104, 1.0], [134, 0.0], [FRAMES, 0.0]]) {
    sc['title_alpha'] = v;
    sc.keyframe_insert('["title_alpha"]', { frame: f });
  }

  // Create main title text "O R I N D A" & subtitle "12 ABY  ·  THE MID RIM"
  const mkText = (name, body, size, zOff) => {
    const cu = D.curves.new(name + '_Curve', 'FONT');
    cu.body = body;
    cu.size = size;
    cu.align_x = 'CENTER';
    cu.align_y = 'CENTER';
    cu.space_character = 1.45;
    cu.extrude = 0.008;
    const ob = D.objects.new(name, cu);
    ob.data.materials.append(matTitle);
    ob.visible_shadow = false;
    ob.parent = cam;
    ob.location = [0, zOff, -14.0];
    ob.rotation_euler = [0, 0, 0];
    coll.objects.link(ob);
    return ob;
  };
  mkText('Title_Main', textMain, 1.15, 0.35);
  mkText('Title_Sub', textSub, 0.30, -0.58);
}

const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, scene, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 32.0,
  motionBlur: true,
});

// Distant looming silhouettes of the Imperial Remnant blockade gliding slowly across high orbit!
const reaper = await buildExecutorSSD('S01_Reaper', mats, cols.imp, { length: 110, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-190, 320, 48], fwd: [0.92, -0.22, -0.10], roll: 0.22 },
  { frame: FRAMES, loc: [-125, 295, 42], fwd: [0.92, -0.22, -0.10], roll: 0.24 },
]);
const isd = await buildISD2('S01_ISD1', mats, cols.imp, { length: 24, seed: 1601 });
keyShipTrack(isd, [
  { frame: 1, loc: [-140, 250, 26], fwd: [0.90, -0.25, -0.12], roll: 0.28 },
  { frame: FRAMES, loc: [-85, 228, 22], fwd: [0.90, -0.25, -0.12], roll: 0.28 },
]);
const isd2 = addInstance(isd, 'S01_ISD2', cols.imp, [-210, 390, 62], [0.92, -0.20, -0.10], 0.18, 0.95);
keyShipTrack(isd2, [
  { frame: 1, loc: [-210, 390, 62], fwd: [0.92, -0.20, -0.10], roll: 0.18 },
  { frame: FRAMES, loc: [-148, 368, 56], fwd: [0.92, -0.20, -0.10], roll: 0.18 },
]);

// Slow majestic downward orbital tilt revealing Orinda's glowing limb & distant Imperial shadows
keyCameraTrack(cam, [
  { frame: 1, loc: [0, -110, 88], target: [20, 140, 62], roll: 0.0, lens: 32 },
  { frame: 72, loc: [8, -98, 54], target: [24, 150, 12], roll: -0.02, lens: 33 },
  { frame: FRAMES, loc: [16, -86, 22], target: [-22, 160, -14], roll: -0.035, lens: 35 },
], { interp: 'BEZIER' });

await buildTitlePlane(cols.vfx, 'ORINDA', '12 ABY  —  THE MID RIM', cam);

C.view_layer.update();
const blendPath = `${FILM_DIR}/shots/${SHOT}.blend`;
await ba.session.save({ path: blendPath });

if (mode === 'preview' || mode === 'workbench') {
  const sheet = await ba.render.contact_sheet({
    path: `${FILM_DIR}/previews/${SHOT}_${mode}.png`,
    preset: mode === 'workbench' ? 'workbench' : 'scene',
    device: 'GPU',
    tile_width: 960,
    tile_height: 402,
    frames: [1, 64, 152],
  });
  return { shot: SHOT, blend: blendPath, preview: sheet.path };
}
return { shot: SHOT, blend: blendPath, frames: FRAMES };
