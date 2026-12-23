// Core film production engine for "ORINDA (12 ABY)" — Blender 5.3 / Baku Psychoscript
import bpy from 'bpy';
import { Vector, Euler } from 'mathutils';
import { createMaterials } from '../materials.js';
import { buildEnvironment } from '../environment.js';

export const ROOT = '/home/tetraslam/Programming/playground/toys/battle-of-orinda';
export const FILM_DIR = ROOT + '/renders/film';
export const REEL_DIR = FILM_DIR + '/reel';

export function aimQuat(fwdVec, rollRad = 0) {
  const f = Vector(fwdVec);
  f.normalize();
  const baseQ = f.to_track_quat('Y', 'Z');
  const rollQ = Euler([0, rollRad, 0], 'XYZ').to_quaternion();
  return baseQ.matmul(rollQ);
}

export function aimShip(ob, loc, fwdVec, rollRad = 0) {
  ob.location = loc;
  ob.rotation_mode = 'QUATERNION';
  ob.rotation_quaternion = aimQuat(fwdVec, rollRad);
}

export function addInstance(protoObj, name, coll, loc, fwdVec, rollRad = 0, scale = 1.0) {
  const ob = bpy.data.objects.new(name, protoObj.data);
  ob.scale = [scale, scale, scale];
  aimShip(ob, loc, fwdVec, rollRad);
  coll.objects.link(ob);
  return ob;
}

// Smoothly keyframe ship location & quaternion orientation across [{frame, loc, fwd, roll, interp?}]
// Enforces shortest-path quaternion hemisphere continuity so ships never flip 360 deg!
export function keyShipTrack(ob, keys, defaultInterp = 'LINEAR') {
  ob.rotation_mode = 'QUATERNION';
  let prevQ = null;
  for (const k of keys) {
    ob.location = k.loc;
    let q = aimQuat(k.fwd, k.roll || 0);
    if (prevQ) {
      const dot = prevQ[0] * q[0] + prevQ[1] * q[1] + prevQ[2] * q[2] + prevQ[3] * q[3];
      if (dot < 0) q = q.mul(-1);
    }
    prevQ = q;
    ob.rotation_quaternion = q;
    ob.keyframe_insert('location', { frame: k.frame });
    ob.keyframe_insert('rotation_quaternion', { frame: k.frame });
  }
  setActionInterpolation(ob, defaultInterp);
}

// Keyframe camera position + look-at target + roll across [{frame, loc, target, roll?, lens?}]
// Optional shake: [{frame, amp}] adds subtle handheld/impact tremor without breaking smooth spline!
export function keyCameraTrack(cam, keys, opts = {}) {
  cam.rotation_mode = 'QUATERNION';
  const interp = opts.interp || 'BEZIER';
  const shakes = opts.shakes || [];
  let prevQ = null;

  // Build dense per-frame sampling when shake is active, otherwise sparse smooth keys
  const hasShake = shakes.length > 0;
  if (!hasShake) {
    for (const k of keys) {
      cam.location = k.loc;
      const dir = Vector(k.target).sub(Vector(k.loc));
      dir.normalize();
      const baseQ = dir.to_track_quat('-Z', 'Y');
      const rollQ = Euler([0, 0, k.roll || 0], 'XYZ').to_quaternion();
      let q = baseQ.matmul(rollQ);
      if (prevQ) {
        const dot = prevQ[0] * q[0] + prevQ[1] * q[1] + prevQ[2] * q[2] + prevQ[3] * q[3];
        if (dot < 0) q = q.mul(-1);
      }
      prevQ = q;
      cam.rotation_quaternion = q;
      cam.keyframe_insert('location', { frame: k.frame });
      cam.keyframe_insert('rotation_quaternion', { frame: k.frame });
      if (k.lens !== undefined) {
        cam.data.lens = k.lens;
        cam.data.keyframe_insert('lens', { frame: k.frame });
      }
    }
    setActionInterpolation(cam, interp);
    return;
  }

  // Dense per-frame interpolation + deterministic camera impact shake!
  const fStart = keys[0].frame;
  const fEnd = keys[keys.length - 1].frame;
  const evalAt = (f) => {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1].frame < f) i++;
    const a = keys[i], b = keys[i + 1];
    const span = Math.max(1e-5, b.frame - a.frame);
    let t = Math.max(0, Math.min(1, (f - a.frame) / span));
    // Smoothstep ease
    if (interp === 'BEZIER') t = t * t * (3 - 2 * t);
    const lerp3 = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    const loc = lerp3(a.loc, b.loc);
    const target = lerp3(a.target, b.target);
    const roll = (a.roll || 0) + ((b.roll || 0) - (a.roll || 0)) * t;
    const lens = a.lens !== undefined && b.lens !== undefined ? a.lens + (b.lens - a.lens) * t : (a.lens || cam.data.lens);
    return { loc, target, roll, lens };
  };

  for (let f = fStart; f <= fEnd; f++) {
    const s = evalAt(f);
    let amp = 0;
    for (const sh of shakes) {
      if (f >= sh.start && f <= sh.end) {
        const u = (f - sh.start) / Math.max(1, sh.end - sh.start);
        const env = Math.sin(u * Math.PI) * Math.pow(1 - u * 0.55, 1.5);
        amp += sh.amp * env;
      }
    }
    const sx = amp * Math.sin(f * 2.71 + 0.3);
    const sy = amp * Math.cos(f * 3.43 + 1.1) * 0.5;
    const sz = amp * Math.sin(f * 4.17 + 2.2);
    const sr = amp * 0.045 * Math.cos(f * 3.13);

    cam.location = [s.loc[0] + sx, s.loc[1] + sy, s.loc[2] + sz];
    const dir = Vector([s.target[0] + sx * 0.4, s.target[1], s.target[2] + sz * 0.4]).sub(Vector(cam.location));
    dir.normalize();
    const baseQ = dir.to_track_quat('-Z', 'Y');
    const rollQ = Euler([0, 0, s.roll + sr], 'XYZ').to_quaternion();
    let q = baseQ.matmul(rollQ);
    if (prevQ) {
      const dot = prevQ[0] * q[0] + prevQ[1] * q[1] + prevQ[2] * q[2] + prevQ[3] * q[3];
      if (dot < 0) q = q.mul(-1);
    }
    prevQ = q;
    cam.rotation_quaternion = q;
    cam.keyframe_insert('location', { frame: f });
    cam.keyframe_insert('rotation_quaternion', { frame: f });
    if (keys.some(k => k.lens !== undefined)) {
      cam.data.lens = s.lens;
      cam.data.keyframe_insert('lens', { frame: f });
    }
  }
  setActionInterpolation(cam, 'LINEAR');
}

export function setActionInterpolation(ob, interp = 'LINEAR') {
  if (!ob.animation_data || !ob.animation_data.action) return;
  const act = ob.animation_data.action;
  try {
    const layer = act.layers.get(0);
    const strip = layer.strips.get(0);
    const slot = act.slots.get(0);
    const bag = strip.channelbag(slot);
    for (const fc of Array.from(bag.fcurves)) {
      for (const kp of Array.from(fc.keyframe_points)) {
        kp.interpolation = interp;
      }
      fc.update();
    }
  } catch (_) {
    // Fallback if empty action
  }
}

export function keyVisibility(ob, showFrame, hideFrame = null) {
  if (showFrame > 1) {
    ob.hide_render = true;
    ob.hide_viewport = true;
    ob.keyframe_insert('hide_render', { frame: 1 });
    ob.keyframe_insert('hide_viewport', { frame: 1 });
  }
  ob.hide_render = false;
  ob.hide_viewport = false;
  ob.keyframe_insert('hide_render', { frame: showFrame });
  ob.keyframe_insert('hide_viewport', { frame: showFrame });
  if (hideFrame !== null) {
    ob.hide_render = true;
    ob.hide_viewport = true;
    ob.keyframe_insert('hide_render', { frame: hideFrame });
    ob.keyframe_insert('hide_viewport', { frame: hideFrame });
  }
}

// Key a custom float scene property for per-frame shader animation (zero shader recompilation!)
export function keySceneFloat(scene, propName, keys) {
  // Always initialize non-integer so Blender creates a FLOAT custom property
  scene[propName] = 0.5;
  for (const [frame, val] of keys) {
    scene[propName] = val;
    scene.keyframe_insert(`["${propName}"]`, { frame });
  }
}

export function setupFilmCompositor(scene, opts = {}) {
  const D = bpy.data;
  const t = D.node_groups.new('OrindaFilmCompositor', 'CompositorNodeTree');
  t.interface.new_socket({ name: 'Image', in_out: 'OUTPUT', socket_type: 'NodeSocketColor' });

  const rl = t.nodes.new('CompositorNodeRLayers');

  const bloom = t.nodes.new('CompositorNodeGlare');
  bloom.inputs.get('Type').default_value = 'Bloom';
  bloom.inputs.get('Quality').default_value = 'High';
  bloom.inputs.get('Threshold').default_value = opts.bloomThreshold ?? 3.0;
  bloom.inputs.get('Smoothness').default_value = 0.22;
  bloom.inputs.get('Size').default_value = opts.bloomSize ?? 0.50;
  bloom.inputs.get('Strength').default_value = opts.bloomStrength ?? 0.26;
  bloom.inputs.get('Saturation').default_value = 1.12;

  const streaks = t.nodes.new('CompositorNodeGlare');
  streaks.inputs.get('Type').default_value = 'Streaks';
  streaks.inputs.get('Quality').default_value = 'High';
  streaks.inputs.get('Streaks').default_value = 2;
  streaks.inputs.get('Streaks Angle').default_value = 0.0;
  streaks.inputs.get('Iterations').default_value = 3;
  streaks.inputs.get('Threshold').default_value = opts.streakThreshold ?? 8.0;
  streaks.inputs.get('Fade').default_value = 0.89;
  streaks.inputs.get('Strength').default_value = opts.streakStrength ?? 0.13;
  streaks.inputs.get('Color Modulation').default_value = 0.12;

  const out = t.nodes.new('NodeGroupOutput');
  t.links.new(rl.outputs.get('Image'), bloom.inputs.get('Image'));
  t.links.new(bloom.outputs.get('Image'), streaks.inputs.get('Image'));
  t.links.new(streaks.outputs.get('Image'), out.inputs.get('Image'));

  scene.compositing_node_group = t;
}

export async function initShotScene(opts = {}) {
  const width = opts.width || 1920;
  const height = opts.height || 804; // 2.39:1 Cinemascope anamorphic
  const fps = opts.fps || 24;
  const frameStart = opts.frameStart || 1;
  const frameEnd = opts.frameEnd || 192;
  const samples = opts.samples || 48;

  await ba.session.reset({ width, height, fps });
  const D = bpy.data;
  const C = bpy.context;
  const scene = C.scene;
  scene.frame_start = frameStart;
  scene.frame_end = frameEnd;
  scene.frame_set(frameStart);

  const cols = {
    env: D.collections.new('Environment'),
    imp: D.collections.new('Imperial_Remnant_Fleet'),
    rep: D.collections.new('New_Republic_Fleet'),
    interiors: D.collections.new('Interiors'),
    vfx: D.collections.new('Battle_VFX'),
  };
  for (const c of Object.values(cols)) scene.collection.children.link(c);

  const mats = createMaterials();
  const env = buildEnvironment(cols.env, ROOT + '/textures');

  // Camera
  const camData = D.cameras.new('Film_Anamorphic_Cam');
  camData.lens = opts.lens || 35.0;
  camData.sensor_width = 36.0;
  camData.clip_start = opts.clipStart || 0.15;
  camData.clip_end = 25000.0;
  const cam = D.objects.new('Film_Anamorphic_Cam', camData);
  scene.collection.objects.link(cam);
  scene.camera = cam;

  // Cycles OPTIX GPU + OIDN + real 3D Motion Blur + AgX
  scene.render.engine = 'CYCLES';
  scene.cycles.device = 'GPU';
  scene.cycles.samples = samples;
  scene.cycles.use_adaptive_sampling = true;
  scene.cycles.adaptive_threshold = opts.adaptiveThreshold ?? 0.022;
  scene.cycles.use_denoising = true;
  scene.cycles.max_bounces = 6;
  scene.cycles.diffuse_bounces = 2;
  scene.cycles.glossy_bounces = 3;
  scene.cycles.transmission_bounces = 4;
  scene.cycles.transparent_max_bounces = 10;
  scene.cycles.volume_bounces = 1;
  scene.cycles.volume_step_rate = 0.85;
  scene.cycles.sample_clamp_indirect = 10.0;

  // Authentic cinema 180-degree shutter motion blur!
  scene.render.use_motion_blur = opts.motionBlur !== false;
  scene.render.motion_blur_shutter = opts.shutter ?? 0.45;

  scene.view_settings.view_transform = 'AgX';
  scene.view_settings.look = opts.look || 'AgX - Medium High Contrast';
  scene.view_settings.exposure = opts.exposure ?? 0.0;

  setupFilmCompositor(scene, opts.comp || {});

  return { D, C, scene, cols, mats, env, cam };
}
