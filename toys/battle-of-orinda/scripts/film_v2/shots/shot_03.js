import { stage } from './act1.js';
import { appendHeroAsset } from '../shot_common_v2.js';

const FRAMES = 216;
const { D, flight, dolly, limb, finish, cols, env } = await stage('shot_03', FRAMES, {
  dofFocusDist: 5.5, dofFstop: 4.5, exposure: -0.38,
});
const bridge = appendHeroAsset(
  'asset_bridge_reaper', 'Hero_Bridge_Reaper', 'Hero_Bridge_Reaper_Root', cols.interiors,
);
bridge.root.location = [0, 0, 0];
const net = bridge.findChild('Holo_Net');
net.hide_render = true;
net.hide_viewport = true;
bridge.findChild('Projector').location = [-2.87, 3.45, 0];
bridge.findChild('Chart bounce').location = [-2.87, 3.45, 1.03];
for (const light of bridge.objects.filter(o => o.type === 'LIGHT')) {
  if (light.name.startsWith('Portal')) light.data.energy *= 1.35;
  if (light.name.startsWith('Cove')) light.data.energy *= 0.64;
}
for (const mat of Array.from(D.materials)) {
  const gain = { Pearl: 2.4, Plot: 1.05, Ice: 2, V2_UIBridgeScreen: 1.1 }[mat.name.split('.')[0]];
  if (gain) mat.node_tree.nodes.get('Principled BSDF').inputs.get('Emission Strength').default_value = gain;
}

// Keep the planet behind his shoulders and the approaching wedge in the port bay.
limb(670, -2500);
env.rimObj.data.energy = 1.3;
env.moon.location = [1540, 4200, 295];
flight('lusankya', [-38, 488, 34], [-50, 467, 33], -0.61);
flight('endurance', [52, 264, 17], [38, 242, 16], -0.18);
flight('mc80b', [92, 228, 1], [81, 211, 0], -0.22);
dolly(
  [1, [-0.22, -4.76, 2.05], [0, 5.85, 1.17], 23],
  [FRAMES, [0, -3.24, 1.81], [0, 5.85, 1.15], 25],
);
return await finish(params.mode);
