// ba --session astra_env script scripts/film_v2/env/lookdev.js
import { buildEnvironmentV2 } from './environment_v2.js';
import { Vector } from 'mathutils';

const folder = '/home/tetraslam/Programming/playground/toys/battle-of-orinda/renders/film_v2/assets/';
const views = [
  ['Wide Horizon Limb', [0, 0, 0], [500, 2250, -330], 31],
  ['Terminator Sunset & City Lights', [-1930, 56, -710], [-820, 1440, -575], 48],
  ['Moon Close-Up', [1360, 3220, 477], [1120, 4200, 380], 53],
  ['High Orbital Overview', [450, -8600, 1340], [240, 2250, -2880], 36],
].map(([label, location, target, lens]) => ({ label, location, target, lens, clip_end: 30000 }));
const scene = C.scene;
const collection = D.collections.get('Environment') || D.collections.new('Environment');
if (!scene.collection.children.get(collection.name)) scene.collection.children.link(collection);
for (const obj of Array.from(collection.objects)) D.objects.remove(obj, { do_unlink: true });
buildEnvironmentV2(collection);
const camera =
  D.objects.get('Orbital Preview') || D.objects.new('Orbital Preview', D.cameras.new('Orbital Preview'));
if (!scene.collection.objects.get(camera.name)) scene.collection.objects.link(camera);
scene.camera = camera;
camera.location = views[0].location;
camera.rotation_euler = Vector(views[0].target).sub(camera.location).to_track_quat('-Z', 'Y').to_euler();
camera.data.lens = views[0].lens;
camera.data.clip_end = views[0].clip_end;
scene.render.engine = 'CYCLES';
scene.cycles.device = 'GPU';
scene.cycles.samples = 64;
scene.cycles.use_denoising = false;
scene.cycles.max_bounces = 2;
scene.view_settings.view_transform = 'AgX';
scene.view_settings.look = 'AgX - Medium High Contrast';
const grid = { views, cols: 2, gutter: 0, label_position: 'none' };
if (params.check)
  return await ba.render.contact_sheet({
    ...grid,
    path: folder + 'env_check.png',
    preset: 'workbench',
    tile_width: 320,
    tile_height: 180,
  });
await ba.session.save({ path: folder + 'env_orinda.blend' });
return await ba.render.contact_sheet({
  ...grid,
  path: folder + 'env_orinda_lookdev.png',
  preset: 'scene',
  device: 'GPU',
  tile_width: 960,
  tile_height: 540,
});
