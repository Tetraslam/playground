import bpy from 'bpy';
import {
  V2_DIR,
  appendHeroAsset,
  loadAssetPrototype,
  spawnAssetInstance,
  keyShipTrack,
  initShotSceneV2,
} from '../shot_common_v2.js';
import { addOpticalSalvoV2 } from '../vfx/vfx_v2.js';

export const offset = (p, v, t = 1) => p.map((x, i) => x + t * v[i]);
export async function stage(shot, frames, opts) {
  const s = await initShotSceneV2({ width: 1920, height: 804, fps: 24, frameEnd: frames, ...opts });
  const { cols, scene } = s;
  const cache = {};
  function ship(type, name, side, scale = 1) {
    const slug = type === 'TIEInterceptor' ? 'tie_interceptor' : type.toLowerCase();
    const proto = (cache[type] ??= loadAssetPrototype('asset_' + slug, 'Hero_' + type));
    return spawnAssetInstance(proto, name, cols[side], [0, 0, 0], [0, 1, 0], 0, scale);
  }
  function drift(type, name, side, p, v, roll) {
    const ob = ship(type, name, side);
    const at = (f) => offset(p, v, (f - 1) / (frames - 1));
    keyShipTrack(
      ob,
      [1, frames].map((frame) => ({ frame, loc: at(frame), fwd: v, roll })),
    );
    return at;
  }
  function deck(name) {
    const col = 'Hero_Bridge_' + name;
    const asset = appendHeroAsset('asset_bridge_' + name.toLowerCase(), col, col + '_Root', cols.interiors);
    asset.root.location = [0, 0, 0];
    return asset.findChild('Holo_Net');
  }
  function pulse(name, p, color, keys) {
    const l = bpy.data.lights.new(name, 'POINT');
    const o = bpy.data.objects.new(name, l);
    cols.interiors.objects.link(o);
    o.location = p;
    o.visible_glossy = false;
    l.color = color;
    l.shadow_soft_size = 0.52;
    for (const [frame, power] of keys) {
      l.energy = power;
      l.keyframe_insert('energy', { frame });
    }
  }
  let n = 0;
  const fire = (color, origin, target, cfg) =>
    addOpticalSalvoV2(cols.vfx, s.mats, {
      prefix: shot + '_' + color + '_' + ++n,
      seed: 733 + n * 101,
      frameEnd: frames,
      color,
      origin,
      target,
      spreadOrigin: 0,
      spreadTarget: 0,
      count: 1,
      ...cfg,
    });
  async function finish(mode = 'preview') {
    const work = mode === 'workbench';
    const path = `${V2_DIR}/shots/${shot}.blend`;
    scene.frame_set(1);
    if (!work) {
      bpy.ops.file.pack_all();
      await ba.session.save({ path });
    }
    if (mode === 'build') return { shot, path, frames };
    const sheet = await ba.render.contact_sheet({
      path: `${V2_DIR}/previews/${shot}_${mode}.png`,
      frames: [1, Math.round(frames * 0.5), frames - 2],
      tile_width: 960,
      tile_height: 402,
      preset: work ? 'workbench' : 'scene',
      device: work ? 'AUTO' : 'GPU',
      samples: 32,
      cols: 1,
      gutter: 0,
      label_position: 'none',
    });
    return { shot, frames, path: sheet.path, warnings: sheet.warnings };
  }
  return { ...s, ship, drift, deck, pulse, fire, finish };
}
