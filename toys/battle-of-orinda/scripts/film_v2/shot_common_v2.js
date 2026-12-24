// Master v2 Shot Assembly Engine for ORINDA (12 ABY) v2
// Appends approved standalone film-grade .blend hero assets, supports zero-overhead Collection Instancing,
// smooth shortest-path quaternion splines, cinema camera shake, optical DOF, Environment v2, and Post v2!
import bpy from 'bpy';
import { Vector, Euler } from 'mathutils';
import { createMaterialsV2 } from './materials_v2.js';
import { buildEnvironmentV2 } from './env/environment_v2.js';
import { setupFilmCompositorV2 } from './post/post_v2.js';

export const V2_ROOT = '/home/tetraslam/Programming/playground/toys/battle-of-orinda';
export const V2_DIR = V2_ROOT + '/renders/film_v2';
export const V2_ASSETS = V2_DIR + '/assets';
export const V2_REEL = V2_DIR + '/reel';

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
  } catch (_) {}
}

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

export function keyCameraTrack(cam, keys, opts = {}) {
  cam.rotation_mode = 'QUATERNION';
  const interp = opts.interp || 'BEZIER';
  const shakes = opts.shakes || [];
  let prevQ = null;

  if (shakes.length === 0) {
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

  const fStart = keys[0].frame;
  const fEnd = keys[keys.length - 1].frame;
  const evalAt = (f) => {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1].frame < f) i++;
    const a = keys[i], b = keys[i + 1];
    const span = Math.max(1e-5, b.frame - a.frame);
    let t = Math.max(0, Math.min(1, (f - a.frame) / span));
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

// Key visibility on an entire appended hero hierarchy (root + all descendant objects!)
export function keyHierarchyVisibility(rootObj, showFrame, hideFrame = null) {
  const stack = [rootObj];
  while (stack.length > 0) {
    const cur = stack.pop();
    keyVisibility(cur, showFrame, hideFrame);
    for (const ch of Array.from(cur.children)) stack.push(ch);
  }
}

export function keySceneFloat(scene, propName, keys) {
  scene[propName] = 0.5;
  for (const [frame, val] of keys) {
    scene[propName] = val;
    scene.keyframe_insert(`["${propName}"]`, { frame });
  }
}

// Append an editable copy of a standalone film_v2 hero asset .blend collection!
// Returns { collection, root, findChild(substr) }
export function appendHeroAsset(assetSlug, collectionName, rootPrefix, parentCollection = null) {
  const D = bpy.data;
  const C = bpy.context;
  const libPath = `${V2_ASSETS}/${assetSlug}.blend`;
  const got = D.libraries.load(libPath, { collections: [collectionName] });
  const col = got.collections[0];
  if (!col) throw new Error(`Collection ${collectionName} not found in ${libPath}`);
  (parentCollection || C.scene.collection).children.link(col);

  const objs = Array.from(col.all_objects);
  let root = objs.find(o => o.name === rootPrefix || o.name.startsWith(rootPrefix + '.')) || objs.find(o => !o.parent);
  if (!root) throw new Error(`Root object ${rootPrefix} not found in ${collectionName}`);

  const findChild = (substr) => objs.find(o => o.name.includes(substr)) || null;
  return { collection: col, root, objects: objs, findChild };
}

// Load a standalone asset collection as an unlinked prototype for fast zero-VRAM Collection Instancing!
export function loadAssetPrototype(assetSlug, collectionName) {
  const D = bpy.data;
  const libPath = `${V2_ASSETS}/${assetSlug}.blend`;
  const got = D.libraries.load(libPath, { collections: [collectionName] });
  const col = got.collections[0];
  if (!col) throw new Error(`Prototype collection ${collectionName} not found in ${libPath}`);
  return col;
}

// Spawn a lightweight zero-VRAM Collection Instance of a loaded prototype collection!
export function spawnAssetInstance(protoCollection, name, targetCollection, loc, fwdVec, rollRad = 0, scale = 1.0) {
  const ob = bpy.data.objects.new(name, null);
  ob.instance_type = 'COLLECTION';
  ob.instance_collection = protoCollection;
  ob.scale = [scale, scale, scale];
  aimShip(ob, loc, fwdVec, rollRad);
  targetCollection.objects.link(ob);
  return ob;
}

// Animate a rigged appended Hero_XWing's 4 hinged S-foils (`SFoil_RT`, `SFoil_LT`, `SFoil_RB`, `SFoil_LB`)
export function keyRiggedXWingSfoils(assetHandle, fClosed, fOpen, openDeg = 18.0) {
  const radOpen = openDeg * (Math.PI / 180);
  const defs = [
    ['SFoil_RT', -1],
    ['SFoil_LT',  1],
    ['SFoil_RB',  1],
    ['SFoil_LB', -1],
  ];
  for (const [sub, sign] of defs) {
    const ob = assetHandle.findChild(sub);
    if (!ob) continue;
    ob.rotation_mode = 'XYZ';
    ob.rotation_euler = [0, 0, 0];
    ob.keyframe_insert('rotation_euler', { index: 1, frame: fClosed });
    ob.rotation_euler = [0, sign * radOpen, 0];
    ob.keyframe_insert('rotation_euler', { index: 1, frame: fOpen });
    setActionInterpolation(ob, 'BEZIER');
  }
}

// Animate a fracturable appended Hero_Endurance splitting violently in half!
export function keyAppendedEnduranceBreakup(assetHandle, fSplit, fEnd) {
  const fore = assetHandle.findChild('Endurance_Fore');
  const aft = assetHandle.findChild('Endurance_Aft');
  const molten = assetHandle.findChild('InternalBreak');
  if (molten) {
    keyVisibility(molten, fSplit, null);
  }
  if (fore) {
    fore.location = [0, 0, 0];
    fore.rotation_euler = [0, 0, 0];
    fore.keyframe_insert('location', { frame: fSplit });
    fore.keyframe_insert('rotation_euler', { frame: fSplit });
    fore.location = [-1.5, 4.0, -1.7];
    fore.rotation_euler = [-0.28, -0.35, 0.24];
    fore.keyframe_insert('location', { frame: fEnd });
    fore.keyframe_insert('rotation_euler', { frame: fEnd });
    setActionInterpolation(fore, 'BEZIER');
  }
  if (aft) {
    aft.location = [0, 0, 0];
    aft.rotation_euler = [0, 0, 0];
    aft.keyframe_insert('location', { frame: fSplit });
    aft.keyframe_insert('rotation_euler', { frame: fSplit });
    aft.location = [0.9, -2.4, 1.0];
    aft.rotation_euler = [0.18, 0.24, -0.14];
    aft.keyframe_insert('location', { frame: fEnd });
    aft.keyframe_insert('rotation_euler', { frame: fEnd });
    setActionInterpolation(aft, 'BEZIER');
  }
}

export async function initShotSceneV2(opts = {}) {
  const width = opts.width || 1920;
  const height = opts.height || 804;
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

  const mats = createMaterialsV2();
  const env = buildEnvironmentV2(cols.env, opts.env || {});

  const camData = D.cameras.new('Film_V2_Anamorphic_Cam');
  camData.lens = opts.lens || 35.0;
  camData.sensor_width = 36.0;
  camData.clip_start = opts.clipStart || 0.12;
  camData.clip_end = 25000.0;
  if (opts.dofFocusDist) {
    camData.dof.use_dof = true;
    camData.dof.focus_distance = opts.dofFocusDist;
    camData.dof.aperture_fstop = opts.dofFstop || 4.0;
  }
  const cam = D.objects.new('Film_V2_Anamorphic_Cam', camData);
  scene.collection.objects.link(cam);
  scene.camera = cam;

  // Cycles OPTIX GPU + OpenImageDenoise + 180-deg cinema motion blur + AgX
  scene.render.engine = 'CYCLES';
  scene.cycles.device = 'GPU';
  scene.cycles.samples = samples;
  scene.cycles.use_adaptive_sampling = true;
  scene.cycles.adaptive_threshold = opts.adaptiveThreshold ?? 0.02;
  scene.cycles.use_denoising = true;
  scene.cycles.max_bounces = 6;
  scene.cycles.diffuse_bounces = 2;
  scene.cycles.glossy_bounces = 3;
  scene.cycles.transmission_bounces = 4;
  scene.cycles.transparent_max_bounces = 12;
  scene.cycles.volume_bounces = 2;
  scene.cycles.volume_step_rate = 0.75;
  scene.cycles.sample_clamp_indirect = 10.0;

  scene.render.use_motion_blur = opts.motionBlur !== false;
  scene.render.motion_blur_shutter = opts.shutter ?? 0.45;

  scene.view_settings.view_transform = 'AgX';
  scene.view_settings.look = opts.look || 'AgX - Medium High Contrast';
  scene.view_settings.exposure = opts.exposure ?? 0.0;

  setupFilmCompositorV2(scene, opts.comp || {});

  return { D, C, scene, cols, mats, env, cam };
}
