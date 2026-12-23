// Master Scene Builder — Battle of Orinda (12 ABY)
// Run via: ba --session orinda script --root /home/tetraslam/Programming/playground/toys/battle-of-orinda scripts/build_scene.js
import bpy from 'bpy';
import { Vector, Euler } from 'mathutils';
import { createMaterials } from './materials.js';
import { buildExecutorSSD, buildDominionDreadnought, buildISD2, buildInterdictor418, buildTIEInterceptor181 } from './ships_imperial.js';
import { buildMC80B, buildEnduranceCarrier, buildAssaultFrigate, buildXWing } from './ships_republic.js';
import { buildEnvironment } from './environment.js';
import { buildBattleVFX } from './vfx.js';

const ROOT = '/home/tetraslam/Programming/playground/toys/battle-of-orinda';

function aimShip(ob, loc, fwdVec, rollRad = 0) {
  ob.location = loc;
  const f = Vector(fwdVec);
  f.normalize();
  const baseQ = f.to_track_quat('Y', 'Z');
  const rollQ = Euler([0, rollRad, 0], 'XYZ').to_quaternion();
  ob.rotation_euler = baseQ.matmul(rollQ).to_euler('XYZ');
}

function addInstance(protoObj, name, coll, loc, fwdVec, rollRad = 0, scale = 1.0) {
  const ob = bpy.data.objects.new(name, protoObj.data);
  ob.scale = [scale, scale, scale];
  aimShip(ob, loc, fwdVec, rollRad);
  coll.objects.link(ob);
  return ob;
}

function setupCompositor(scene) {
  const D = bpy.data;
  const t = D.node_groups.new('OrindaCompositor', 'CompositorNodeTree');
  t.interface.new_socket({ name: 'Image', in_out: 'OUTPUT', socket_type: 'NodeSocketColor' });

  const rl = t.nodes.new('CompositorNodeRLayers');
  const bloom = t.nodes.new('CompositorNodeGlare');
  bloom.inputs.get('Type').default_value = 'Bloom';
  bloom.inputs.get('Quality').default_value = 'High';
  bloom.inputs.get('Threshold').default_value = 3.2;
  bloom.inputs.get('Smoothness').default_value = 0.20;
  bloom.inputs.get('Size').default_value = 0.48;
  bloom.inputs.get('Strength').default_value = 0.24;
  bloom.inputs.get('Saturation').default_value = 1.15;

  const streaks = t.nodes.new('CompositorNodeGlare');
  streaks.inputs.get('Type').default_value = 'Streaks';
  streaks.inputs.get('Quality').default_value = 'High';
  streaks.inputs.get('Streaks').default_value = 2;
  streaks.inputs.get('Streaks Angle').default_value = 0.0;
  streaks.inputs.get('Iterations').default_value = 3;
  streaks.inputs.get('Threshold').default_value = 8.5;
  streaks.inputs.get('Fade').default_value = 0.88;
  streaks.inputs.get('Strength').default_value = 0.11;
  streaks.inputs.get('Color Modulation').default_value = 0.10;

  const out = t.nodes.new('NodeGroupOutput');
  t.links.new(rl.outputs.get('Image'), bloom.inputs.get('Image'));
  t.links.new(bloom.outputs.get('Image'), streaks.inputs.get('Image'));
  t.links.new(streaks.outputs.get('Image'), out.inputs.get('Image'));

  scene.compositing_node_group = t;
}

export async function buildBattleOfOrinda(opts = {}) {
  const width = opts.width || 1920;
  const height = opts.height || 804; // 2.39:1 Cinemascope anamorphic Star Wars aspect!
  const samples = opts.samples || 96;

  await ba.session.reset({ width, height, fps: 24 });

  const D = bpy.data;
  const C = bpy.context;
  const scene = C.scene;

  // Collections for clean organization
  const colEnv = D.collections.new('Environment');
  const colImp = D.collections.new('Imperial_Remnant_Fleet');
  const colRep = D.collections.new('New_Republic_Fleet');
  const colVfx = D.collections.new('Battle_VFX');
  scene.collection.children.link(colEnv);
  scene.collection.children.link(colImp);
  scene.collection.children.link(colRep);
  scene.collection.children.link(colVfx);

  const mats = createMaterials();

  // 1. Build Orinda Planet, Clouds, Rayleigh Atmosphere, Moon, Starfield, Lighting
  buildEnvironment(colEnv, ROOT + '/textures');

  // =========================================================================
  // 2. IMPERIAL REMNANT FLEET (Pellaeon, Rogriss, Turr Phennir)
  // =========================================================================

  // HERO 1: Reaper (Executor-class Star Dreadnought — Pellaeon's flagship, 19 km)
  // Full bridge tower + twin deflector domes + sunken city-sprawl + dagger bow framed cleanly inside upper-left!
  const reaper = await buildExecutorSSD('IMP_SSD_Reaper', mats, colImp, { length: 106, isRepublic: false, seed: 1983 });
  aimShip(reaper, [-34, 152, 27], [0.88, -0.30, -0.22], 0.42);

  // HERO 2: Dominion (Admiral Rogriss's Star Dreadnought — ambushing from Deep Core!)
  const dominion = await buildDominionDreadnought('IMP_SSD_Dominion', mats, colImp, { length: 68, seed: 7712 });
  aimShip(dominion, [-108, 240, 56], [0.82, -0.42, -0.20], 0.26);

  // 3 Imperial II-class Star Destroyers (lore-exact count!)
  const isd1 = await buildISD2('IMP_ISD2_1_Hero', mats, colImp, { length: 24.0, seed: 1601 });
  aimShip(isd1, [-40, 48, 12], [0.84, -0.32, -0.26], 0.36);

  const isd2 = addInstance(isd1, 'IMP_ISD2_2_PortFlank', colImp, [-88, 160, 18], [0.80, -0.42, -0.20], 0.26, 0.92);
  const isd3 = addInstance(isd1, 'IMP_ISD2_3_HighNet', colImp, [22, 168, 44], [0.42, -0.76, -0.34], -0.24, 0.92);

  // 6 Immobilizer 418 Interdictor Cruisers (lore-exact count! Hero #1 cleanly silhouetted above Lusankya!)
  const int1 = await buildInterdictor418('IMP_Interdictor_1_Hero', mats, colImp, { length: 16.5, withField: true, seed: 4181 });
  aimShip(int1, [20.5, -16, 13.8], [-0.56, -0.68, -0.24], -0.52);

  const intProto = await buildInterdictor418('IMP_Interdictor_2', mats, colImp, { length: 15.0, withField: false, seed: 4182 });
  aimShip(intProto, [-12, 32, 34], [0.48, -0.68, -0.30], 0.28);
  addInstance(intProto, 'IMP_Interdictor_3', colImp, [72, 68, 30], [-0.62, -0.62, -0.26], -0.30, 1.0);
  addInstance(intProto, 'IMP_Interdictor_4', colImp, [-66, 72, -10], [0.72, -0.48, 0.16], 0.34, 1.0);
  addInstance(intProto, 'IMP_Interdictor_5', colImp, [104, 142, 22], [-0.76, -0.48, -0.20], -0.22, 1.0);
  addInstance(intProto, 'IMP_Interdictor_6', colImp, [-8, 198, -14], [0.36, -0.82, 0.16], 0.16, 1.0);

  // 181st Imperial Fighter Group (TIE/IN Interceptors with crimson bloodstripes!)
  // Tight hunter pair cleanly framed in lower-left foreground — leaving ISD-II #1 100% unobstructed!
  const tieHero = await buildTIEInterceptor181('IMP_181st_TIE_IN_1_Hero', mats, colImp, { scale: 1.02 });
  const tie1Pos = [-9.8, -62.0, 11.4];
  aimShip(tieHero, tie1Pos, [0.64, 0.72, -0.10], 0.50);

  const tie2Pos = [-13.4, -56.5, 8.9];
  addInstance(tieHero, 'IMP_181st_TIE_IN_2_Hero', colImp, tie2Pos, [0.66, 0.70, -0.06], 0.38, 0.88);

  // Midground 181st TIE Interceptor flights weaving through the battle
  const tieSwarm = [
    [[-24, -22, 14], [0.75, 0.55, -0.22], 0.42, 0.78],
    [[-21, -18, 16.5], [0.72, 0.58, -0.20], 0.35, 0.76],
    [[26, -12, 17], [-0.55, -0.78, -0.18], -0.52, 0.74],
    [[29, -8, 15.2], [-0.58, -0.75, -0.22], -0.45, 0.72],
    [[-6, 16, 10], [0.68, 0.45, -0.42], 0.60, 0.72],
    [[-10, 22, 7.5], [0.72, 0.42, -0.35], 0.55, 0.70],
    [[14, 24, 18], [0.32, 0.85, -0.32], -0.38, 0.68],
    [[18, 28, 16.5], [0.28, 0.88, -0.28], -0.42, 0.66],
    [[-26, 48, 22], [0.85, -0.30, -0.35], 0.32, 0.68],
    [[-22, 54, 20], [0.82, -0.35, -0.38], 0.25, 0.65],
    [[38, 48, 8], [-0.45, 0.75, -0.32], -0.50, 0.68],
    [[42, 52, 6], [-0.42, 0.78, -0.28], -0.45, 0.65],
  ];
  tieSwarm.forEach(([pos, fwd, roll, sc], idx) => {
    addInstance(tieHero, `IMP_181st_TIE_IN_${idx + 3}`, colImp, pos, fwd, roll, sc);
  });

  // =========================================================================
  // 3. NEW REPUBLIC FLEET (Wedge Antilles, Admiral Areta Bell, Tycho Celchu)
  // =========================================================================

  // HERO 3: Lusankya (Executor-class Star Dreadnought — Wedge Antilles's flagship, 19 km)
  // Positive roll (+0.48 rad) tilts its glorious sunlit dorsal city-sprawl & twin bridge domes TOWARD camera & Sun!
  const lusankya = await buildExecutorSSD('NR_SSD_Lusankya', mats, colRep, { length: 108, isRepublic: true, seed: 4401 });
  aimShip(lusankya, [64, 114, -7], [0.62, -0.74, 0.10], 0.48);

  // HERO 4: Endurance (Endurance-class Fleet Carrier — breaking apart midships in crossfire!)
  const endurancePos = [-4, 48, -3.5];
  const endurance = await buildEnduranceCarrier('NR_Carrier_Endurance', mats, colRep, { length: 21.0, seed: 1040 });
  aimShip(endurance, endurancePos, [0.46, -0.80, -0.24], -0.42);

  // HERO 5: MC80B Mon Calamari Star Cruiser (shifted cleanly clear of X-wing #2!)
  const mc80bPos = [24, 34, -10.8];
  const mc80b = await buildMC80B('NR_MC80B_Cruiser', mats, colRep, { length: 23.0, seed: 8080 });
  aimShip(mc80b, mc80bPos, [0.58, -0.76, 0.14], -0.18);

  // Assault Frigate Mark I (angled dynamically into the fray on upper-right flank!)
  const afPos = [68, 44, 13];
  const assaultFrig = await buildAssaultFrigate('NR_Assault_Frigate', mats, colRep, { length: 14.5 });
  aimShip(assaultFrig, afPos, [-0.36, -0.88, -0.14], -0.28);

  // Update world matrices BEFORE anchoring surface impacts & targeting!
  C.view_layer.update();
  const toWorld = (ob, lx, ly, lz) => {
    const v = ob.matrix_world.matmul(Vector([lx, ly, lz]));
    return [v[0], v[1], v[2]];
  };

  // Exact world coordinates of Interdictor #1's forward-port dorsal gravity-well dome!
  const int1DomeWorld = toWorld(int1, -1.18, 1.55, 0.95);

  // HERO 6: Rogue Squadron — ALL 12 T-65 X-wing Starfighters!
  // Tight 3-ship hero attack wedge cleanly INSIDE the lower-foreground frame (zero overlap with MC80B!)
  const xwingHero = await buildXWing('NR_Rogue_1_XWing_Hero', mats, colRep, { scale: 1.08 });

  const xw1Pos = [-2.4, -67.5, 11.4];
  const xw1Fwd = [int1DomeWorld[0] - xw1Pos[0], int1DomeWorld[1] - xw1Pos[1], int1DomeWorld[2] - xw1Pos[2]];
  aimShip(xwingHero, xw1Pos, xw1Fwd, -0.32);

  const xw2Pos = [7.4, -64.5, 9.2];
  const xw2Fwd = [int1DomeWorld[0] - xw2Pos[0] + 1.2, int1DomeWorld[1] - xw2Pos[1], int1DomeWorld[2] - xw2Pos[2] + 0.4];
  addInstance(xwingHero, 'NR_Rogue_2_XWing_Hero', colRep, xw2Pos, xw2Fwd, 0.22, 1.00);

  const xw3Pos = [0.2, -57.5, 13.8];
  const xw3Fwd = [int1DomeWorld[0] - xw3Pos[0], int1DomeWorld[1] - xw3Pos[1], int1DomeWorld[2] - xw3Pos[2] - 0.3];
  addInstance(xwingHero, 'NR_Rogue_3_XWing_Hero', colRep, xw3Pos, xw3Fwd, -0.24, 0.90);

  // Remaining 9 X-wings of Rogue Squadron punching through the Interdictor gap!
  const rogueFlight = [
    [[9.5, -44, 11.2], [0.24, 0.94, -0.06], 0.36, 0.82],
    [[12.8, -39, 13.0], [0.18, 0.95, -0.10], 0.26, 0.78],
    [[5.2, -34, 6.2], [0.44, 0.86, 0.14], -0.44, 0.76],
    [[26.0, -34, 5.2], [-0.28, 0.92, 0.24], 0.42, 0.74],
    [[29.5, -28, 7.5], [-0.34, 0.90, 0.18], 0.32, 0.72],
    [[14.5, -6, 12.5], [0.58, 0.78, 0.12], -0.36, 0.70],
    [[30.0, 6, -4.5], [0.65, 0.72, 0.16], -0.25, 0.68],
    [[36.0, 12, -2.0], [0.62, 0.75, 0.14], -0.30, 0.66],
    [[48.0, 26, 2.5], [0.55, 0.80, 0.18], -0.22, 0.66],
  ];
  rogueFlight.forEach(([pos, fwd, roll, sc], idx) => {
    addInstance(xwingHero, `NR_Rogue_${idx + 4}_XWing`, colRep, pos, fwd, roll, sc);
  });

  // =========================================================================
  // 4. BATTLE VFX (Endurance Detonation, Broadsides, Proton Torpedoes!)
  // =========================================================================
  await buildBattleVFX(colVfx, mats, {
    enduranceBlast: toWorld(endurance, 0.0, 1.0, 0.5),
    reaperMid: toWorld(reaper, 0.0, 2.0, 2.5),
    reaperBow: toWorld(reaper, 0.0, 38.0, 1.0),
    lusankyaMid: toWorld(lusankya, 0.0, 4.0, 2.5),
    dominion: toWorld(dominion, 0.0, 10.0, 2.0),
    isd1: toWorld(isd1, 0.0, 2.0, 1.5),
    isd3: toWorld(isd3, 0.0, 4.0, 1.0),
    mc80b: mc80bPos,
    assaultFrigate: afPos,
    interdictor1: [20.5, -16, 13.8],
    interdictor1Dome: int1DomeWorld,
    // Exact hull-surface impact flare anchor coordinates!
    impInt1: toWorld(int1, -1.25, 1.65, 1.25),
    impLusankya1: toWorld(lusankya, -4.5, -6.0, 3.6),
    impLusankya2: toWorld(lusankya, 3.0, 16.0, 2.4),
    impReaper1: toWorld(reaper, 3.5, 10.0, 3.2),
    impReaper2: toWorld(reaper, -2.0, 32.0, 1.4),
    xwing1: xw1Pos,
    xwing2: xw2Pos,
    xwing3: xw3Pos,
    tie1: tie1Pos,
    tie2: tie2Pos,
  });

  // =========================================================================
  // 5. CINEMATIC 2.39:1 ANAMORPHIC CAMERA & CYCLES GPU RENDER SETUP
  // =========================================================================
  const camData = D.cameras.new('Hero_Anamorphic_Cam');
  camData.lens = 33.0;
  camData.sensor_width = 36.0;
  camData.clip_start = 0.2;
  camData.clip_end = 25000.0;
  camData.dof.use_dof = false; // deep sharp ILM miniature focus across fleet!

  const cam = D.objects.new('Hero_Anamorphic_Cam', camData);
  cam.location = [-1.5, -88.0, 15.5];
  const camTarget = Vector([8.0, 36.0, 4.5]);
  // Subtle Dutch roll (+2.5 deg) for high-energy battle momentum!
  const camBaseQ = camTarget.sub(cam.location).to_track_quat('-Z', 'Y');
  const camRollQ = Euler([0, 0, -0.044], 'XYZ').to_quaternion();
  cam.rotation_euler = camBaseQ.matmul(camRollQ).to_euler('XYZ');
  scene.collection.objects.link(cam);
  scene.camera = cam;

  // Cycles GPU + Denoising + AgX High-Contrast Color Management
  scene.render.engine = 'CYCLES';
  scene.cycles.device = 'GPU';
  scene.cycles.samples = samples;
  scene.cycles.use_adaptive_sampling = true;
  scene.cycles.adaptive_threshold = 0.015;
  scene.cycles.use_denoising = true;
  scene.cycles.max_bounces = 8;
  scene.cycles.diffuse_bounces = 3;
  scene.cycles.glossy_bounces = 4;
  scene.cycles.transmission_bounces = 6;
  scene.cycles.transparent_max_bounces = 12;
  scene.cycles.volume_bounces = 2;
  scene.cycles.volume_step_rate = 0.6;
  scene.cycles.sample_clamp_indirect = 12.0;

  scene.view_settings.view_transform = 'AgX';
  scene.view_settings.look = 'AgX - Medium High Contrast';
  scene.view_settings.exposure = 0.0;

  setupCompositor(scene);
  C.view_layer.update();

  await ba.session.save({ path: ROOT + '/renders/battle_of_orinda.blend' });
  return {
    objects: D.objects.length,
    materials: D.materials.length,
    blend: ROOT + '/renders/battle_of_orinda.blend',
  };
}

// Entry point when invoked directly by `ba script`
const mode = (typeof params !== 'undefined' && params.mode) ? params.mode : 'workbench';
const buildRes = await buildBattleOfOrinda({
  width: (typeof params !== 'undefined' && params.width) || 1920,
  height: (typeof params !== 'undefined' && params.height) || 804,
  samples: (typeof params !== 'undefined' && params.samples) || 96,
});

if (mode === 'workbench') {
  const wb = await ba.render.frame({
    path: ROOT + '/renders/r01_workbench.png',
    preset: 'workbench',
  });
  const sheet = await ba.render.contact_sheet({
    path: ROOT + '/renders/r01_angles.png',
    preset: 'workbench',
    tile_width: 640,
    tile_height: 360,
    views: [
      { label: 'Hero Cam', location: [-1.5, -88, 15.5], target: [7, 32, 2.5], lens: 35 },
      { label: 'Tactical Top', location: [0, 45, 290], target: [0, 45, 0], lens: 35 },
      { label: 'Reaper Close', location: [14, 48, 38], target: [-42, 98, 22], lens: 50 },
      { label: 'Fg XWing + Int1', location: [-14, -84, 19], target: [8, -32, 8], lens: 42 },
    ],
  });
  return { buildRes, wb: wb.stats, sheet: sheet.path };
} else if (mode === 'cycles') {
  const outName = (typeof params !== 'undefined' && params.out) || 'r02_cycles_draft.png';
  const fr = await ba.render.frame({
    path: ROOT + '/renders/' + outName,
    device: 'GPU',
  });
  return { buildRes, frame: fr.path, stats: fr.stats, device: fr.device, warnings: fr.warnings };
} else if (mode === 'final') {
  const hero = await ba.render.frame({
    path: ROOT + '/renders/r05_final_hero.png',
    device: 'GPU',
  });
  // Secondary dramatic low-angle close-up over Lusankya's arrowhead facing Reaper & exploding Endurance!
  C.scene.render.resolution_x = 1920;
  C.scene.render.resolution_y = 1080;
  C.scene.cycles.samples = 128;
  const closeup = await ba.render.frame({
    path: ROOT + '/renders/r05_capital_closeup.png',
    device: 'GPU',
    view: {
      location: [28, -50, -4],
      target: [-10, 78, 12],
      lens: 42,
      clip_start: 0.2,
      clip_end: 25000,
    },
  });
  // Build clean 2x2 iteration progression sheet natively via Baku render.contact_sheet!
  const iterSheet = await ba.render.contact_sheet({
    path: ROOT + '/renders/iteration_sheet.png',
    tile_width: 960,
    tile_height: 402,
    images: [
      ROOT + '/renders/r01_workbench.png',
      ROOT + '/renders/r02_cycles_draft.png',
      ROOT + '/renders/r03_cycles_v2.png',
      ROOT + '/renders/r05_final_hero.png',
    ],
  });
  return {
    buildRes,
    hero: { path: hero.path, stats: hero.stats, device: hero.device },
    closeup: { path: closeup.path, stats: closeup.stats },
    iterSheet: iterSheet.path,
  };
} else {
  return { buildRes };
}
