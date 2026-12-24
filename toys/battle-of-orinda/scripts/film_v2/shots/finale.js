import bpy from 'bpy';
import { Vector } from 'mathutils';
import {
  V2_DIR,
  initShotSceneV2,
  loadAssetPrototype,
  spawnAssetInstance,
  keyShipTrack,
} from '../shot_common_v2.js';
import { addOpticalSalvoV2 } from '../vfx/vfx_v2.js';

export function point(scene, ob, frame, local = [0, 0, 0]) {
  scene.frame_set(frame);
  return Array.from(ob.matrix_world.matmul(Vector(local)));
}

export async function finale(shot, frames, mode, opts) {
  const ctx = await initShotSceneV2({ width: 1920, height: 804, fps: 24, frameEnd: frames, ...opts });
  const { scene, cols, mats } = ctx;
  const prototypes = {};
  function ship(type, name, scale, keys) {
    const slug =
      { XWing: 'xwing', TIEInterceptor: 'tie_interceptor', AssaultFrigate: 'assault_frigate' }[type] ??
      type.toLowerCase();
    const fleet = ['XWing', 'MC80B', 'AssaultFrigate', 'Lusankya'].includes(type) ? cols.rep : cols.imp;
    const proto = (prototypes[type] ??= loadAssetPrototype('asset_' + slug, 'Hero_' + type));
    const root = spawnAssetInstance(proto, name, fleet, [0, 0, 0], [0, 1, 0], 0, scale);
    if (keys) keyShipTrack(root, keys, 'BEZIER');
    return root;
  }
  const bolt = (prefix, origin, target, fLaunch, travelFrames, radius, boltLen, color = 'green') =>
    addOpticalSalvoV2(cols.vfx, mats, {
      prefix,
      origin,
      target,
      fLaunch,
      travelFrames,
      radius,
      boltLen,
      color,
      count: 1,
      spreadOrigin: 0,
      spreadTarget: 0,
    });
  async function finish(beats) {
    scene.frame_set(1);
    const path = `${V2_DIR}/shots/${shot}.blend`;
    const wb = mode === 'workbench';
    if (!wb && mode !== 'beats') {
      bpy.ops.file.pack_all();
      await ba.session.save({ path });
    }
    if (mode === 'build') return { path };
    const result = await ba.render.contact_sheet({
      path: `${V2_DIR}/previews/${shot}_${mode}.png`,
      frames: mode === 'beats' ? beats : [1, Math.round(frames * 0.5), frames - 2],
      cols: 1,
      tile_width: 960,
      tile_height: 402,
      ...(wb ? { preset: 'workbench' } : { preset: 'scene', device: 'GPU', samples: 32 }),
    });
    return { path: result.path, device: result.device };
  }
  return { ...ctx, ship, bolt, finish };
}
