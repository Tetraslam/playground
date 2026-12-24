// Run in an empty 960x540 session after building asset_isd2.blend.
import { createMaterialsV2 } from '../materials_v2.js';
import { buildEnvironmentV2 } from '../env/environment_v2.js';
import { setupFilmCompositorV2 } from '../post/post_v2.js';
import {
  addOpticalSalvoV2,
  addProtonTorpedoV2,
  addHyperspaceJumpV2,
  addHyperspaceReversionV2,
  addVolumetricExplosionV2,
} from './vfx_v2.js';

const folder = '/home/tetraslam/Programming/playground/toys/battle-of-orinda/renders/film_v2/assets/';
const s = C.scene;
const coll = D.collections.new('Optical tests');
s.collection.children.link(coll);
const mats = createMaterialsV2();
buildEnvironmentV2(coll);
const hull = D.libraries.load(folder + 'asset_isd2.blend', { collections: ['Hero_ISD2'] }).collections[0];
function ship(name, p, scale) {
  const ob = D.objects.new(name, null);
  ob.instance_type = 'COLLECTION';
  ob.instance_collection = hull;
  ob.location = p;
  ob.scale = [scale, scale, scale];
  coll.objects.link(ob);
  return ob;
}
const victim = ship('Target', [5, 5, -1.7], 1);
victim.rotation_euler = [0, -0.39, 1.12];
const incoming = ship('Runner', [0, 0, 0], 0.34);
await addHyperspaceReversionV2(coll, mats, incoming, [-7, 2, 3], [1, -0.3, -0.1], 0.39, 7, {
  postDrift: 2,
  frameEnd: 65,
  streakLen: 20,
  streakRad: 0.35,
});
await addHyperspaceJumpV2(
  coll,
  mats,
  ship('Departure', [0, 0, 0], 0.25),
  [-1, -1, 1],
  [1, 0.24, 0.16],
  0,
  145,
  { streakLen: 9, streakRad: 0.16, flashScale: 4, leapDist: 148, preDrift: 26 },
);
for (const [i, [origin, target, color, hit, impactStyle]] of [
  [[-10, -11, 2.5], [2, 0, -0.15], 'green', 18, 'shield'],
  [[-12, 1, 3], [7, 1, 1.1], 'green', 23],
  [[-13, 0, 2.7], [10, -1, -3], 'green', 27],
  [[9, 1, -1.1], [-13, 0, 1.1], 'red', 26],
  [[11, 0, -2], [-11, -2, -0.6], 'red', 24],
  [[-11, -1, 4], [6, 3, -0.8], 'green', 17, 'hull'],
].entries())
  await addOpticalSalvoV2(coll, mats, {
    prefix: 'Beam' + i,
    count: 1,
    origin,
    target,
    color,
    spreadOrigin: 0,
    spreadTarget: 0,
    fLaunch: hit - 12,
    fHit: hit,
    impactStyle,
    impactRadius: 1.48,
    boltLen: [3, 4.1, 2.65, 3.3, 2.6, 3.8][i],
    radius: 0.029,
  });
await addProtonTorpedoV2(coll, mats, {
  p0: [-12, -1, -4],
  p1: [4, 1, -1],
  fLaunch: 12,
  fHit: 36,
  radius: 0.09,
});
await addVolumetricExplosionV2(coll, mats, {
  center: [1, 0, 0],
  startFrame: 40,
  endFrame: 135,
  maxRadius: 4.35,
  seed: 1467,
  debrisCount: 315,
});
const camera = D.objects.new('Gate', D.cameras.new('Gate'));
coll.objects.link(camera);
camera.location = [0, -32, 1.45];
camera.rotation_euler = Vector([0, 32, -1.45]).to_track_quat('-Z', 'Y').to_euler();
camera.data.clip_end = 30000;
camera.data.lens = 42;
s.camera = camera;
s.render.engine = 'CYCLES';
s.cycles.device = 'GPU';
s.cycles.samples = 64;
s.cycles.use_denoising = true;
s.cycles.sample_clamp_indirect = 10;
s.cycles.max_bounces = 3;
s.cycles.transparent_max_bounces = 24;
s.view_settings.view_transform = 'AgX';
s.view_settings.look = 'AgX - Medium High Contrast';
setupFilmCompositorV2(s);
s.frame_set(20);
return await ba.render.contact_sheet({
  path: folder + 'vfx_check.png',
  frames: [20, 62, 152],
  cols: 3,
  preset: 'workbench',
  tile_width: 320,
  tile_height: 180,
});
