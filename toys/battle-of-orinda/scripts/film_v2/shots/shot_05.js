import { stage } from './act1.js';
import { appendHeroAsset, keyRiggedXWingSfoils, keyShipTrack } from '../shot_common_v2.js';

const FRAMES = 192;
const { D, cols, flight, dolly, finish, bounce } = await stage('shot_05', FRAMES, { shutter: 0.24 });
bounce([9, -44, -10], [0, 20, 0], 13600, 66);
const travel = (frame) => 0.3 * (frame - 1);
const azimuth = (t) => 0.83 - 2.11 * (1 - (1 - t) ** 2.6);

// Track in the formation's moving frame, crossing the wing line before lock.
for (const [first, last, side, bank] of [
  [48, 92, 0, 0.12],
  [58, 102, -1, 0.16],
  [66, 110, 1, -0.19],
]) {
  const fighter = appendHeroAsset('asset_xwing', 'Hero_XWing', 'Hero_XWing_Root', cols.rep);
  keyRiggedXWingSfoils(fighter, first, last);
  const track = [];
  for (let frame = 1; frame <= FRAMES; frame++) {
    const t = (frame - 1) / (FRAMES - 1);
    const a = azimuth(t);
    const depth = Math.abs(side) * 6;
    const separation = side * 4.08;
    const x = -depth * Math.cos(a) - separation * Math.sin(a);
    const y = -depth * Math.sin(a) + separation * Math.cos(a);
    track.push({
      frame, loc: [x, y + travel(frame), -depth * (0.22 - 0.1 * t) + side * 1.13],
      fwd: [0, 1, 0], roll: bank + 0.09 * Math.sin(6 * t) - 0.15 * t,
    });
  }
  keyShipTrack(fighter.root, track);
}
flight('lusankya', [-28, 161, 2], [-38, 180, 1], 0.15);
flight('reaper', [-228, 375, 13], [-201, 357, 10], 0.38);
for (const mat of Array.from(D.materials)) {
  const nodes = mat.node_tree?.nodes;
  if (mat.name.startsWith('Chalk lacquer')) {
    const grime = nodes.get('Color Ramp').color_ramp.elements[0];
    grime.position = 0.41;
    grime.color = [0.21, 0.2, 0.18, 1];
    nodes.get('Noise Texture').inputs.get('Scale').default_value = 49;
  }
  if (mat.name.split('.')[0] === 'V2_EngineXWing')
    nodes.get('Emission').inputs.get('Strength').default_value = 18;
  if (mat.name === 'Lusankya_Fusion') {
    for (const n of Array.from(nodes))
      if (n.type === 'MATH' && n.operation === 'MULTIPLY') n.inputs[1].default_value = 2.3;
  }
}

// Sample the arc so the moving camera never eases away from the lead ship.
const positions = [];
for (let f = 1; f <= FRAMES; f++) {
  const t = (f - 1) / (FRAMES - 1);
  const angle = azimuth(t);
  const r = 4.64 + 1.45 * t;
  const y = travel(f);
  positions.push([
    f, [r * Math.cos(angle), y + r * Math.sin(angle), 1.03 - 0.62 * t],
    [0, y - 0.1, 0.04], 31 + 3 * t, -0.045,
  ]);
}
dolly(...positions);
return await finish(params.mode);
