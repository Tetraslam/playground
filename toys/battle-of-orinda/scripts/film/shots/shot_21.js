// SHOT 21 (END CREDITS, 1:14-1:26, 288 frames @ 24fps): END CREDITS OVER ORINDA'S WANING CRESCENT
// Clean, serene deep-space closing shot drifting slowly across Orinda's twilight blue atmospheric crescent & starfield
// as crisp silver-blue 3D theatrical end credits fade in (f24-f60), hold gracefully, and fade gently to pure black
// (f220-f264) — driven by the exact `title_alpha` keyed scene attribute pattern from shot_01.js!
import bpy from 'bpy';
import { initShotScene, keyCameraTrack, FILM_DIR } from '../film_common.js';
import { MeshBuilder } from '../../mesh_builder.js';

const SHOT = 'shot_21';
const FRAMES = 288;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 30.0,
  motionBlur: true,
  comp: { bloomThreshold: 2.4, bloomStrength: 0.30, streakThreshold: 6.5, streakStrength: 0.14 },
});

// --- SILVER-BLUE 3D THEATRICAL END CREDITS PINNED IN FRONT OF THE CAMERA ---
const matTitle = bpy.data.materials.new('EndCreditsTitleMat');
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

// --- FRAME-WIDE GENTLE FADE-TO-BLACK VEIL (INVERSE OF title_alpha) SO THE FILM CLOSES ON PURE BLACK ---
const matVeil = bpy.data.materials.new('EndCreditsFadeVeilMat');
matVeil.use_nodes = true;
const vnt = matVeil.node_tree;
vnt.nodes.clear();
const vOut = vnt.nodes.new('ShaderNodeOutputMaterial');
const vMix = vnt.nodes.new('ShaderNodeMixShader');
const vTransp = vnt.nodes.new('ShaderNodeBsdfTransparent');
const vEmit = vnt.nodes.new('ShaderNodeEmission');
vEmit.inputs.get('Color').default_value = [0.0, 0.0, 0.0, 1.0];
vEmit.inputs.get('Strength').default_value = 0.0;
const vAttr = vnt.nodes.new('ShaderNodeAttribute');
vAttr.attribute_type = 'VIEW_LAYER';
vAttr.attribute_name = 'title_alpha';
const vInv = vnt.nodes.new('ShaderNodeMath');
vInv.operation = 'SUBTRACT';
vInv.inputs[0].default_value = 1.0;
vnt.links.new(vAttr.outputs.get('Fac'), vInv.inputs[1]);
vnt.links.new(vInv.outputs.get('Value'), vMix.inputs.get('Fac'));
vnt.links.new(vTransp.outputs.get('BSDF'), vMix.inputs[1]);
vnt.links.new(vEmit.outputs.get('Emission'), vMix.inputs[2]);
vnt.links.new(vMix.outputs.get('Shader'), vOut.inputs.get('Surface'));

// Key smooth fade-in (f24->f60) -> hold -> gentle fade to pure black (f220->f264)
const sc = bpy.context.scene;
sc['title_alpha'] = 0.5;
for (const [f, v] of [[1, 0.0], [24, 0.0], [60, 1.0], [220, 1.0], [264, 0.0], [FRAMES, 0.0]]) {
  sc['title_alpha'] = v;
  sc.keyframe_insert('["title_alpha"]', { frame: f });
}

const mkText = (name, body, size, zOff, spaceChar) => {
  const cu = bpy.data.curves.new(name + '_Curve', 'FONT');
  cu.body = body;
  cu.size = size;
  cu.align_x = 'CENTER';
  cu.align_y = 'CENTER';
  cu.space_character = spaceChar;
  cu.extrude = 0.008;
  const ob = bpy.data.objects.new(name, cu);
  ob.data.materials.append(matTitle);
  ob.visible_shadow = false;
  ob.parent = cam;
  ob.location = [0, zOff, -14.0];
  ob.rotation_euler = [0, 0, 0];
  cols.vfx.objects.link(ob);
  return ob;
};

mkText('Credits_Main', 'ORINDA', 1.15, 1.34, 1.62);
mkText('Credits_Sub1', '12 ABY  —  STAR WARS LEGENDS', 0.35, 0.52, 1.28);
mkText('Credits_Sub2', 'A FAN-ART CINEMATIC SHORT', 0.25, -0.02, 1.30);
mkText('Credits_Sub3', 'BUILT WITH BLENDER 5.3 · BAKU · SAKUGA', 0.21, -0.50, 1.26);

// Full-frame fade veil plane sitting 1.4 units ahead of the lens (covers entire 2.39:1 frustum)
const veilMB = new MeshBuilder();
veilMB.addBox(0, 0, 0, 6.0, 3.4, 0.002, 0);
const veil = await veilMB.upload('EndCredits_FadeVeil', [matVeil], cols.vfx, false);
veil.parent = cam;
veil.location = [0, 0, -1.4];
veil.rotation_euler = [0, 0, 0];
veil.visible_shadow = false;

// --- SERENE SLOW DRIFT ACROSS ORINDA'S TWILIGHT CRESCENT & STARFIELD ---
keyCameraTrack(cam, [
  { frame: 1, loc: [14, -62, 12], target: [18, 40, 6], roll: 0.0, lens: 30 },
  { frame: 144, loc: [9, -73, 10.5], target: [22, 40, 7], roll: -0.01, lens: 30 },
  { frame: FRAMES, loc: [4, -84, 9], target: [26, 40, 8], roll: -0.02, lens: 30 },
], { interp: 'BEZIER' });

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
    frames: [1, Math.round(FRAMES * 0.5), FRAMES - 2],
  });
  return { shot: SHOT, blend: blendPath, preview: sheet.path };
}
return { shot: SHOT, blend: blendPath, frames: FRAMES };
