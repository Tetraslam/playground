import { stage } from './act1.js';

const FRAMES = 240;
const { D, flight, dolly, limb, env, bounce, finish } = await stage('shot_04', FRAMES, { shutter: 0.23 });
limb(490, -2780);
env.moon.location = [3290, 4200, 310];
env.rimObj.data.energy = 1.25;
bounce([-72, -75, -14], [5, 120, 6], 248000, 180);

// Counter the Imperial screen direction. The near carrier turns its open bay
// toward the lens while Lusankya presents the full length of the dorsal trench.
flight('lusankya', [36, 157, 12], [-9, 126, 14], -0.48);
flight('endurance', [-10, 82, -1], [-29, 47, 2.6], -0.14);
flight('mc80b', [33, 99, -7], [0, 75, -6], -0.28);
flight('assault_frigate', [-17, 131, 22], [-49, 107, 23], -0.41);
for (let i = 0; i < 6; i++) {
  const rank = i % 3;
  const x = 36 + rank * 5 + Math.floor(i / 3) * 15;
  const y = 53 + rank * 3;
  const z = -3 - rank * 0.9 + Math.floor(i / 3) * 2;
  flight('xwing', [x, y, z], [x - 100, y - 41, z + 4], -0.44, 0.79);
}
for (const mat of Array.from(D.materials)) {
  if (mat.name.startsWith('V2_HangarGlow'))
    mat.node_tree.nodes.get('Emission').inputs.get('Strength').default_value = 1.7;
  if (mat.name.startsWith('V2_MonCalHull')) {
    const nodes = mat.node_tree.nodes;
    nodes.get('Principled BSDF').inputs.get('Specular IOR Level').default_value = 0.18;
    nodes.get('Color Ramp').color_ramp.elements[0].color = [0.36, 0.35, 0.34, 1];
  }
}
dolly(
  [1, [0, -10, -3], [12, 110, 6], 35, 0.035],
  [120, [-13, -4, 3], [-2, 116, 6], 36, 0],
  [FRAMES, [-33, 0, 9], [-12, 120, 5], 34, -0.045],
);
return await finish(params.mode);
