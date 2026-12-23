import bpy from 'bpy';
import { lance, cradle } from './ships.js';
import * as M from './mats.js';
const D = bpy.data, C = bpy.context;
await ba.session.reset({ width: 1600, height: 900 });
const hullH = M.simple('t0', [0.2, 0.2, 0.22]);
const mats = [hullH, hullH, hullH, hullH, hullH, hullH];
const out = {};
for (const [name, mb, loc] of [['Lance', lance(7), [0, 0, 0]], ['Cradle', cradle(11), [0, 22, 0]]]) {
  const { ob, arrays } = mb.upload(name, mats);
  await bulk.mesh_upload(arrays);
  ob.location = loc;
  out[name] = { verts: mb.nv, faces: mb.S.length };
}
const sheet = await ba.render.contact_sheet({
  path: params.out, preset: 'workbench', tile_width: 800, tile_height: 450,
  views: [
    { label: 'Lance 3/4', location: [18, -22, 12], target: [0, 0, 0], lens: 40 },
    { label: 'Lance side', location: [0, -34, 2], target: [0, 0, 0], lens: 40 },
    { label: 'Cradle 3/4', location: [16, 2, 14], target: [0, 22, 0], lens: 35 },
    { label: 'Cradle top', location: [0, 22, 40], target: [0, 22, 0], lens: 35 },
  ],
});
return out;
