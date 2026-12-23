// SHOT 20 (ACT V, 0:52-1:14, 528 frames @ 24fps): AFTERMATH — IMPERIAL SHADOW OVER ORINDA
// Haunting, stately, slow orchestral pullback across the quiet orbital graveyard of Orinda. The charred broken
// fore & aft halves of Endurance drift silently apart above Orinda's glowing sapphire crescent, trailing faint
// embers and hull shards, while the colossal dark-steel arrowheads of Reaper, Dominion and 3 Imperial II-class
// Star Destroyers glide majestically from upper-left into triumphant orbital blockade formation under a quiet
// patrol of four crimson-striped 181st TIE Interceptors. Zero shake — pure Empire Strikes Back gravitas.
import bpy from 'bpy';
import { initShotScene, keyCameraTrack, keyShipTrack, addInstance, setActionInterpolation, FILM_DIR } from '../film_common.js';
import {
  buildEnduranceFracturable,
  buildExecutorSSD,
  buildDominionDreadnought,
  buildISD2,
  buildTIEInterceptor181,
} from '../film_assets.js';
import { MeshBuilder, makeRng } from '../../mesh_builder.js';

const SHOT = 'shot_20';
const FRAMES = 528;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 35.0,
  motionBlur: true,
  comp: { bloomThreshold: 2.8, bloomStrength: 0.28, streakThreshold: 7.0, streakStrength: 0.12 },
});

// --- BROKEN ENDURANCE (foreground-midground): already split, halves drifting silently apart ---
const END_L = 26;
const END_S = END_L / 20.0;
const endur = await buildEnduranceFracturable('S20_Endurance', mats, cols.rep, { length: END_L, seed: 1040 });
keyShipTrack(endur.root, [
  { frame: 1, loc: [6.5, 18.5, 4.2], fwd: [0.823, 0.566, 0.062], roll: -0.22 },
  { frame: FRAMES, loc: [5.2, 17.2, 3.6], fwd: [0.823, 0.566, 0.062], roll: -0.24 },
], 'BEZIER');

endur.keyBreakup(1, 2);

// Extend the split: visibly broken at frame 1, then slow inexorable separation across the full 22 seconds
const foreBase = [-1.4 * END_S, 3.8 * END_S, -1.6 * END_S];
const aftBase = [0.8 * END_S, -2.2 * END_S, 0.9 * END_S];
const foreRotBase = [-0.28, -0.34, 0.22];
const aftRotBase = [0.18, 0.24, -0.14];
const driftVec = [0.65, 0.12, -0.30];

endur.fore.location = foreBase.map((v) => v * 0.62);
endur.fore.rotation_euler = foreRotBase.map((v) => v * 0.62);
endur.fore.keyframe_insert('location', { frame: 1 });
endur.fore.keyframe_insert('rotation_euler', { frame: 1 });
endur.fore.location = foreBase.map((v, i) => v * 1.72 + driftVec[i]);
endur.fore.rotation_euler = [-0.44, -0.52, 0.34];
endur.fore.keyframe_insert('location', { frame: FRAMES });
endur.fore.keyframe_insert('rotation_euler', { frame: FRAMES });

endur.aft.location = aftBase.map((v) => v * 0.62);
endur.aft.rotation_euler = aftRotBase.map((v) => v * 0.62);
endur.aft.keyframe_insert('location', { frame: 1 });
endur.aft.keyframe_insert('rotation_euler', { frame: 1 });
endur.aft.location = aftBase.map((v, i) => v * 1.72 - driftVec[i]);
endur.aft.rotation_euler = [0.30, 0.40, -0.24];
endur.aft.keyframe_insert('location', { frame: FRAMES });
endur.aft.keyframe_insert('rotation_euler', { frame: FRAMES });

setActionInterpolation(endur.fore, 'BEZIER');
setActionInterpolation(endur.aft, 'BEZIER');

// --- FAINT EMBERS & DRIFTING HULL DEBRIS SHARDS AROUND ENDURANCE'S MOLTEN BREACH ---
const rng = makeRng(2007);

const shardMB = new MeshBuilder();
shardMB.addBox(0, 0, 0, 0.95, 0.34, 0.11, 0);
shardMB.addBox(0.32, 0.22, 0.05, 0.42, 0.72, 0.09, 0, [0.3, 0.2, 0.4]);
const shardProto = await shardMB.upload('S20_DebrisProto', [mats.imperialDark], cols.vfx, false);
shardProto.hide_render = true;
shardProto.hide_viewport = true;

const emberMB = new MeshBuilder();
emberMB.addEllipsoid(0, 0, 0, 0.20, 0.20, 0.20, 8, 6, 0);
const emberProto = await emberMB.upload('S20_EmberProto', [mats.moltenHull], cols.vfx, true);
emberProto.hide_render = true;
emberProto.hide_viewport = true;

for (let i = 0; i < 26; i++) {
  const ang = rng() * Math.PI * 2;
  const rad = 2.0 + rng() * 9.5;
  const p0 = [
    7.0 + Math.cos(ang) * rad * 1.15,
    19.0 + Math.sin(ang) * rad * 0.85,
    4.4 + (rng() - 0.5) * 6.0,
  ];
  const isEmber = i >= 16;
  const ob = bpy.data.objects.new(`S20_Debris_${i}`, isEmber ? emberProto.data : shardProto.data);
  cols.vfx.objects.link(ob);
  const sc = isEmber ? (0.5 + rng() * 1.0) : (0.5 + rng() * 1.25);
  ob.scale = [sc, sc * (0.7 + rng() * 0.6), sc];

  const vx = (rng() - 0.5) * 0.055 + 0.010;
  const vy = (rng() - 0.5) * 0.045 + 0.005;
  const vz = (rng() - 0.5) * 0.030 - 0.006;
  const p1 = [p0[0] + vx * FRAMES, p0[1] + vy * FRAMES, p0[2] + vz * FRAMES];
  const r0 = [rng() * 6.28, rng() * 6.28, rng() * 6.28];
  const r1 = [r0[0] + (rng() - 0.5) * 4.5, r0[1] + (rng() - 0.5) * 4.5, r0[2] + (rng() - 0.5) * 4.5];

  ob.location = p0;
  ob.rotation_euler = r0;
  ob.keyframe_insert('location', { frame: 1 });
  ob.keyframe_insert('rotation_euler', { frame: 1 });
  ob.location = p1;
  ob.rotation_euler = r1;
  ob.keyframe_insert('location', { frame: FRAMES });
  ob.keyframe_insert('rotation_euler', { frame: FRAMES });
  setActionInterpolation(ob, 'LINEAR');
}

// Faint warm ember glow breathing inside the breached hull
const emberLD = bpy.data.lights.new('S20_EmberGlow', 'POINT');
emberLD.energy = 340.0;
emberLD.color = [1.0, 0.34, 0.08];
emberLD.shadow_soft_size = 2.8;
const emberLO = bpy.data.objects.new('S20_EmberGlow', emberLD);
emberLO.location = [7.0, 18.4, 5.4];
cols.vfx.objects.link(emberLO);
for (const [f, e] of [[1, 320], [140, 410], [270, 295], [400, 385], [FRAMES, 320]]) {
  emberLD.energy = e;
  emberLD.keyframe_insert('energy', { frame: f });
}

// --- IMPERIAL BLOCKADE GLIDING MAJESTICALLY FROM UPPER-LEFT INTO FORMATION OVER ORINDA ---
const reaper = await buildExecutorSSD('S20_Reaper', mats, cols.imp, { length: 116, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-44, 128, 34], fwd: [0.877, 0.469, -0.102], roll: 0.30 },
  { frame: FRAMES, loc: [-8, 110, 27], fwd: [0.877, 0.469, -0.102], roll: 0.30 },
], 'BEZIER');

const dominion = await buildDominionDreadnought('S20_Dominion', mats, cols.imp, { length: 72, seed: 7712 });
keyShipTrack(dominion, [
  { frame: 1, loc: [-72, 152, 52], fwd: [0.86, 0.48, -0.08], roll: 0.28 },
  { frame: FRAMES, loc: [-28, 128, 40], fwd: [0.86, 0.48, -0.08], roll: 0.28 },
], 'BEZIER');

const isd1 = await buildISD2('S20_ISD1', mats, cols.imp, { length: 28, seed: 1601 });
keyShipTrack(isd1, [
  { frame: 1, loc: [-100, 128, 25], fwd: [0.86, 0.48, -0.09], roll: 0.26 },
  { frame: FRAMES, loc: [-42, 104, 20], fwd: [0.86, 0.48, -0.09], roll: 0.26 },
], 'BEZIER');

const isd2 = addInstance(isd1, 'S20_ISD2', cols.imp, [-108, 170, 44], [0.86, 0.48, -0.09], 0.24, 1.0);
keyShipTrack(isd2, [
  { frame: 1, loc: [-108, 170, 44], fwd: [0.86, 0.48, -0.09], roll: 0.24 },
  { frame: FRAMES, loc: [-60, 144, 30], fwd: [0.86, 0.48, -0.09], roll: 0.24 },
], 'BEZIER');

const isd3 = addInstance(isd1, 'S20_ISD3', cols.imp, [-64, 190, 52], [0.86, 0.48, -0.09], 0.22, 1.0);
keyShipTrack(isd3, [
  { frame: 1, loc: [-64, 190, 52], fwd: [0.86, 0.48, -0.09], roll: 0.22 },
  { frame: FRAMES, loc: [4, 160, 34], fwd: [0.86, 0.48, -0.09], roll: 0.22 },
], 'BEZIER');

// --- QUIET PATROL OF FOUR CRIMSON-STRIPED 181ST TIE INTERCEPTORS SWEEPING PAST ---
const tieProto = await buildTIEInterceptor181('S20_TIE1', mats, cols.imp, { scale: 1.9 });
const tieFwd = [-0.95, -0.22, -0.10];
keyShipTrack(tieProto, [
  { frame: 1, loc: [74, 46, 15], fwd: tieFwd, roll: 0.35 },
  { frame: FRAMES, loc: [22, 34, 9], fwd: tieFwd, roll: 0.35 },
], 'BEZIER');
const tieSpecs = [
  [[71, 48.5, 16.6], [19, 36.5, 10.6], 0.32],
  [[77, 49.5, 13.4], [25, 37.5, 7.4], 0.38],
  [[69, 43.0, 17.8], [17, 31.0, 11.8], 0.30],
];
tieSpecs.forEach(([p0, p1, roll], idx) => {
  const ob = addInstance(tieProto, `S20_TIE${idx + 2}`, cols.imp, p0, tieFwd, roll, 1.0);
  keyShipTrack(ob, [
    { frame: 1, loc: p0, fwd: tieFwd, roll },
    { frame: FRAMES, loc: p1, fwd: tieFwd, roll },
  ], 'BEZIER');
});

// --- SLOW BREATHTAKING 22-SECOND CINEMATIC PULLBACK: LENS 35 -> 30, ZERO SHAKE ---
keyCameraTrack(cam, [
  { frame: 1, loc: [-14, -46, 10], target: [6, 34, 8], roll: 0.02, lens: 35 },
  { frame: 264, loc: [-20.2, -76.2, 18.4], target: [3.0, 49.0, 12.0], roll: 0.0, lens: 32.5 },
  { frame: FRAMES, loc: [-26, -104, 26], target: [0, 62, 16], roll: -0.02, lens: 30 },
], { interp: 'BEZIER' });

C.view_layer.update();
const blendPath = `${FILM_DIR}/shots/${SHOT}.blend`;
await ba.session.save({ path: blendPath });

if (mode === 'preview' || mode === 'workbench') {
  const sheet = await ba.render.contact_sheet({
    path: `${FILM_DIR}/previews/${SHOT}_${mode}.png`,
    preset: mode === 'workbench' ? 'workbench' : 'scene',
    device: 'GPU',
    tile_width: 960,
    tile_height: 402,
    frames: [1, Math.round(FRAMES * 0.5), FRAMES - 2],
  });
  return { shot: SHOT, blend: blendPath, preview: sheet.path };
}
return { shot: SHOT, blend: blendPath, frames: FRAMES };
