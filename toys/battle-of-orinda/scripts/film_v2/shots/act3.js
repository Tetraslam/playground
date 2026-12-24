import {
  V2_DIR,
  initShotSceneV2,
  appendHeroAsset,
  aimShip,
  loadAssetPrototype,
  spawnAssetInstance,
  keyCameraTrack,
} from '../shot_common_v2.js';
import { addOpticalSalvoV2, addVolumetricExplosionV2 } from '../vfx/vfx_v2.js';
import { Vector } from 'mathutils';
import bpy from 'bpy';

export async function stage(shot, frames, opts = {}) {
  const ctx = await initShotSceneV2({
    width: 1920,
    height: 804,
    fps: 24,
    frameEnd: frames,
    shutter: 0.32,
    ...opts,
  });
  const { scene, cols, env, cam, mats } = ctx;
  // Catch the black port armour without lighting the back of the moon.
  const fill = ctx.D.lights.new('Port bounce', 'AREA');
  fill.color = [0.58, 0.74, 1];
  fill.energy = 490000;
  fill.size = 126;
  const card = ctx.D.objects.new('Port bounce', fill);
  card.location = [-116, -22, 99];
  card.rotation_euler = Vector([116, 132, -99]).to_track_quat('-Z', 'Y').to_euler();
  cols.env.objects.link(card);
  const prototypes = {};
  const file = (name) =>
    'asset_' +
    name
      .toLowerCase()
      .replace('tieinterceptor', 'tie_interceptor')
      .replace('assaultfrigate', 'assault_frigate');
  function hero(name, fleet, p, d = [0, 1, 0], roll = 0) {
    const h = appendHeroAsset(file(name), 'Hero_' + name, 'Hero_' + name + '_Root', cols[fleet]);
    aimShip(h.root, p, d, roll);
    return h;
  }
  function ship(name, fleet, p, d, roll = 0) {
    const proto = (prototypes[name] ??= loadAssetPrototype(file(name), 'Hero_' + name));
    return spawnAssetInstance(proto, name, cols[fleet], p, d, roll);
  }
  function horizon(z, moon) {
    for (const shell of [env.planet, env.clouds, env.atmo, env.outer]) shell.location.z = z;
    env.moon.location = moon;
  }
  let seed = 3100;
  const salvo = (origin, target, color, count, cfg = {}) =>
    addOpticalSalvoV2(cols.vfx, mats, {
      prefix: `${shot}_${++seed}`,
      seed,
      origin,
      target,
      color,
      count,
      frameEnd: frames,
      travelFrames: 23,
      boltLen: 9,
      radius: 0.1,
      spreadOrigin: 10,
      spreadTarget: 6,
      ...cfg,
    });
  async function fire(
    name,
    center,
    startFrame,
    endFrame,
    maxRadius,
    debrisCount = 12,
    withShockwave = false,
  ) {
    const blast = await addVolumetricExplosionV2(cols.vfx, mats, {
      name,
      center,
      startFrame,
      endFrame,
      maxRadius,
      debrisCount,
      withShockwave,
      seed: ++seed,
    });
    // Preserve the reach of the debris jets but keep the optically thick
    // combustion region inside the silhouette of the broken hull.
    const volume = blast.volObj;
    volume.delta_scale = withShockwave ? [0.68, 0.58, 0.65] : [0.82, 0.72, 0.86];
    const mat = volume.data.materials[0];
    const vol = Array.from(mat.node_tree.nodes).find((n) => n.bl_idname === 'ShaderNodeVolumePrincipled');
    const extinction = vol.inputs.get('Density').links[0].from_node;
    extinction.inputs[1].default_value *= withShockwave ? 0.24 : 0.46;
    scene.cycles.volume_step_rate = 2;
    scene.cycles.volume_bounces = 1;
    return blast;
  }
  async function finish(mode, keys, shakes = []) {
    // Preserve the asset's animated caustic mask; give it headroom at fleet distance.
    for (const mat of Array.from(ctx.D.materials)) {
      if (!mat.name.startsWith('Interdiction fringe')) continue;
      const tint = mat.node_tree.nodes.get('Emission').inputs[0];
      const [r, g, b] = tint.default_value;
      tint.default_value = [r * 9, g * 9, b * 9, 1];
    }
    keyCameraTrack(cam, keys, { shakes });
    scene.frame_set(1);
    const work = mode === 'workbench';
    const path = `${V2_DIR}/shots/${shot}.blend`;
    if (!work) {
      bpy.ops.file.pack_all();
      await ba.session.save({ path });
    }
    if (mode === 'build') return { path };
    const sheet = await ba.render.contact_sheet({
      path: `${V2_DIR}/previews/${shot}_${work ? 'workbench' : 'preview'}.png`,
      frames: [1, Math.round(frames * 0.5), frames - 2],
      tile_width: 960,
      tile_height: 402,
      cols: 1,
      gutter: 0,
      label_position: 'none',
      preset: work ? 'workbench' : 'scene',
      samples: 32,
      device: work ? 'AUTO' : 'GPU',
    });
    return { path, sheet: sheet.path, warnings: sheet.warnings };
  }
  return { ...ctx, hero, ship, horizon, salvo, fire, finish };
}
