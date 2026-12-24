import { Vector } from 'mathutils';
import {
  V2_DIR, initShotSceneV2, keyShipTrack, keyCameraTrack,
  loadAssetPrototype, spawnAssetInstance,
} from '../shot_common_v2.js';

const names = {
  reaper: 'Reaper', isd2: 'ISD2', tie_interceptor: 'TIEInterceptor',
  lusankya: 'Lusankya', endurance: 'Endurance', mc80b: 'MC80B',
  assault_frigate: 'AssaultFrigate', xwing: 'XWing',
};

export async function stage(shot, end, options = {}) {
  const kit = await initShotSceneV2({
    width: 1920, height: 804, fps: 24, frameEnd: end, ...options,
  });
  const { scene, cols, cam, env } = kit;
  // Move the broad planetary reflection onto the camera-facing plates.
  function bounce(location, target, power, diameter) {
    const light = env.bounceObj;
    light.location = location;
    light.rotation_euler = Vector(target).sub(light.location).to_track_quat('-Z', 'Y').to_euler();
    light.data.energy = power;
    light.data.size = diameter;
    light.data.color = [0.36, 0.61, 1];
  }
  const prototypes = {};
  function flight(id, start, stop, roll, scale = 1, first = 1, last = end) {
    const proto = prototypes[id] ??= loadAssetPrototype('asset_' + id, 'Hero_' + names[id]);
    const fleet = ['isd2', 'reaper', 'tie_interceptor'].includes(id) ? cols.imp : cols.rep;
    const fwd = stop.map((v, i) => v - start[i]);
    const ship = spawnAssetInstance(proto, names[id], fleet, start, fwd, roll, scale);
    keyShipTrack(ship, [
      { frame: first, loc: start, fwd, roll },
      { frame: last, loc: stop, fwd, roll },
    ]);
    return ship;
  }
  function dolly(...positions) {
    keyCameraTrack(cam, positions.map(([frame, loc, target, lens, roll = 0]) =>
      ({ frame, loc, target, lens, roll })));
  }
  function limb(x, z) {
    for (const shell of [env.planet, env.clouds, env.atmo, env.outer])
      shell.location = [x, 2250, z];
  }
  async function finish(mode = 'preview') {
    if (!['build', 'preview', 'workbench'].includes(mode)) throw new Error(mode);
    scene.frame_set(1);
    const path = `${V2_DIR}/shots/${shot}.blend`;
    const proof = mode === 'workbench';
    if (!proof) await ba.session.save({ path });
    if (mode === 'build') return path;
    const sheet = await ba.render.contact_sheet({
      path: `${V2_DIR}/previews/${shot}_${proof ? 'workbench' : 'preview'}.png`,
      frames: [1, Math.round(end / 2), end - 2],
      tile_width: 960, tile_height: 402, cols: 1, label_position: 'none', gutter: 4,
      samples: 32, preset: proof ? 'workbench' : 'scene', device: proof ? 'AUTO' : 'GPU',
    });
    return [sheet.path, sheet.device, sheet.warnings];
  }
  return { ...kit, flight, dolly, limb, bounce, finish };
}
