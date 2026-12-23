// Feature-film 3D interior sets:
// 1. Star Destroyer Command Bridge (Reaper & Lusankya) — iconic angular viewport bay,
//    sunken crew pits, obsidian floor reflections, 3D cyan holographic tactical table, backlit commander silhouette!
// 2. Rogue Leader T-65 X-wing Cockpit POV — angular canopy frame, glowing targeting computer HUD,
//    visible weathered nose cone & flashing wingtip cannons!
import bpy from 'bpy';
import { MeshBuilder } from '../mesh_builder.js';
import { keyVisibility } from './film_common.js';

function makeSimpleMat(name, color, metallic, roughness) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const bsdf = mat.node_tree.nodes.get('Principled BSDF');
  bsdf.inputs.get('Base Color').default_value = color;
  bsdf.inputs.get('Metallic').default_value = metallic;
  bsdf.inputs.get('Roughness').default_value = roughness;
  return mat;
}

function makeEmitMat(name, color, strength) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const em = nt.nodes.new('ShaderNodeEmission');
  em.inputs.get('Color').default_value = color;
  em.inputs.get('Strength').default_value = strength;
  nt.links.new(em.outputs.get('Emission'), out.inputs.get('Surface'));
  return mat;
}

function makeHologramMat(name, color, strength = 6.5) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const addSh = nt.nodes.new('ShaderNodeAddShader');
  const transp = nt.nodes.new('ShaderNodeBsdfTransparent');
  const em = nt.nodes.new('ShaderNodeEmission');
  em.inputs.get('Color').default_value = color;

  // Fresnel scanline hologram look!
  const lw = nt.nodes.new('ShaderNodeLayerWeight');
  lw.inputs.get('Blend').default_value = 0.35;
  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const wave = nt.nodes.new('ShaderNodeTexWave');
  wave.wave_type = 'BANDS';
  wave.bands_direction = 'Z';
  wave.inputs.get('Scale').default_value = 22.0;
  nt.links.new(tc.outputs.get('Object'), wave.inputs.get('Vector'));

  const scanMix = nt.nodes.new('ShaderNodeMath');
  scanMix.operation = 'MULTIPLY_ADD';
  scanMix.inputs[1].default_value = 0.55;
  scanMix.inputs[2].default_value = 0.45;
  nt.links.new(wave.outputs.get('Fac'), scanMix.inputs[0]);

  const mul1 = nt.nodes.new('ShaderNodeMath');
  mul1.operation = 'MULTIPLY';
  nt.links.new(lw.outputs.get('Facing'), mul1.inputs[0]);
  nt.links.new(scanMix.outputs.get('Value'), mul1.inputs[1]);

  const str = nt.nodes.new('ShaderNodeMath');
  str.operation = 'MULTIPLY';
  str.inputs[1].default_value = strength;
  nt.links.new(mul1.outputs.get('Value'), str.inputs[0]);

  nt.links.new(str.outputs.get('Value'), em.inputs.get('Strength'));
  nt.links.new(transp.outputs.get('BSDF'), addSh.inputs[0]);
  nt.links.new(em.outputs.get('Emission'), addSh.inputs[1]);
  nt.links.new(addSh.outputs.get('Shader'), out.inputs.get('Surface'));
  return mat;
}

// Smooth-shaded sculptural dark backlit officer silhouette (Empire Strikes Back / Rogue One bridge look!)
async function buildOfficerSilhouette(name, collection, parent, x, y, zFloor, matSilhouette, facingYaw = 0, handsBehind = true, hasCap = true) {
  const mb = new MeshBuilder();
  // Tapered boots & legs
  mb.addCylinder([-0.11, 0, 0.0], [-0.10, 0, 0.88], 0.075, 0.092, 14, 0);
  mb.addCylinder([ 0.11, 0, 0.0], [ 0.10, 0, 0.88], 0.075, 0.092, 14, 0);
  // Sculpted organic tapered naval tunic torso (smooth ellipsoid loft, zero blocky corners!)
  mb.addEllipsoid(0, 0, 1.18, 0.23, 0.135, 0.36, 20, 12, 0);
  mb.addEllipsoid(0, 0, 1.44, 0.27, 0.13, 0.11, 20, 10, 0); // natural sloped shoulder line!
  // Crisp standing Imperial officer collar
  mb.addCylinder([0, 0, 1.49], [0, 0, 1.59], 0.088, 0.076, 16, 0);
  // Natural tapered sleeves & hands clasped behind back (or angled forward over holo-table)
  if (handsBehind) {
    mb.addCylinder([-0.24, 0, 1.44], [-0.20, -0.09, 1.04], 0.062, 0.048, 12, 0);
    mb.addCylinder([ 0.24, 0, 1.44], [ 0.20, -0.09, 1.04], 0.062, 0.048, 12, 0);
    mb.addCylinder([-0.20, -0.09, 1.04], [0, -0.14, 0.96], 0.046, 0.042, 12, 0);
    mb.addCylinder([ 0.20, -0.09, 1.04], [0, -0.14, 0.96], 0.046, 0.042, 12, 0);
  } else {
    mb.addCylinder([-0.24, 0, 1.44], [-0.25, 0.18, 1.12], 0.062, 0.048, 12, 0);
    mb.addCylinder([ 0.24, 0, 1.44], [ 0.25, 0.18, 1.12], 0.062, 0.048, 12, 0);
  }
  // Sculpted smooth head + Imperial kepi officer cap visor (Pellaeon!)
  mb.addCylinder([0, 0, 1.56], [0, 0, 1.65], 0.062, 0.058, 14, 0);
  mb.addEllipsoid(0, 0.01, 1.75, 0.105, 0.122, 0.138, 22, 16, 0);
  if (hasCap) {
    mb.addCylinder([0, 0.01, 1.80], [0, 0.02, 1.90], 0.112, 0.104, 18, 0);
    mb.addEllipsoid(0, 0.11, 1.81, 0.10, 0.075, 0.018, 14, 8, 0); // crisp officer kepi visor!
  }

  const ob = await mb.upload(name, [matSilhouette], collection, true);
  ob.parent = parent;
  ob.location = [x, y, zFloor];
  ob.rotation_euler = [0, 0, facingYaw];
  return ob;
}

// ---------------------------------------------------------------------------
// 1. STAR DESTROYER COMMAND BRIDGE INTERIOR (Reaper / Lusankya)
//    Local space: +Y looks straight out the main panoramic viewport at the battle!
// ---------------------------------------------------------------------------
export async function buildBridgeInterior(name, collection, opts = {}) {
  const isImperial = opts.isImperial !== false;
  const origin = opts.location || [0, 0, 0];
  const yaw = opts.yaw || 0;

  const matDeck = makeSimpleMat(name + '_ObsidianDeck', [0.018, 0.020, 0.026, 1.0], 0.50, 0.10); // mirror-polished black Imperial bridge deck!
  const matWall = makeSimpleMat(name + '_WallSteel', isImperial ? [0.09, 0.10, 0.12, 1.0] : [0.13, 0.12, 0.11, 1.0], 0.55, 0.36);
  const matTrim = makeSimpleMat(name + '_DarkTrim', [0.035, 0.04, 0.05, 1.0], 0.65, 0.28);
  const matConsoleCyan = makeEmitMat(name + '_ConsoleCyan', [0.14, 0.72, 1.0, 1.0], 3.2);
  const matConsoleAmber = makeEmitMat(name + '_ConsoleAmber', [1.0, 0.46, 0.08, 1.0], 3.4);
  const matCeilStrip = makeEmitMat(name + '_CeilLight', isImperial ? [0.68, 0.82, 1.0, 1.0] : [1.0, 0.80, 0.62, 1.0], 2.2);
  const matAlertRed = makeEmitMat(name + '_AlertRed', [1.0, 0.07, 0.04, 1.0], opts.redAlert ? 8.5 : 0.2);
  // Pure dark velvet-navy/charcoal silhouette material so commander reads like a true dramatic backlit film figure!
  const matUniform = makeSimpleMat(name + '_OfficerSilhouette', [0.025, 0.030, 0.038, 1.0], 0.12, 0.52);
  const matCrewDark = makeSimpleMat(name + '_CrewSilhouette', [0.02, 0.024, 0.030, 1.0], 0.10, 0.60);

  const matList = [matDeck, matWall, matTrim, matConsoleCyan, matConsoleAmber, matCeilStrip, matAlertRed, matUniform, matCrewDark];

  const root = bpy.data.objects.new(name + '_Root', null);
  root.location = origin;
  root.rotation_euler = [0, 0, yaw];
  collection.objects.link(root);

  const mb = new MeshBuilder();

  // --- Central Command Walkway (Z = 0.0) & Flanking Sunken Crew Pits (Z = -0.95) ---
  mb.addBox(0, 1.2, -0.10, 2.8, 11.5, 0.20, 0);
  mb.addBox(0, 6.4, -0.10, 11.2, 2.4, 0.20, 0);
  for (let side of [-1, 1]) {
    mb.addBox(side * 3.4, 1.0, -1.05, 4.4, 9.8, 0.20, 2);
    mb.addBox(side * 1.46, 1.2, 0.06, 0.12, 9.6, 0.14, 2);
    mb.addBox(side * 1.46, 1.2, 0.14, 0.03, 9.2, 0.025, isImperial ? 3 : 4);
    for (let k = 0; k < 4; k++) {
      const cy = -1.8 + k * 2.1;
      mb.addBox(side * 2.85, cy, -0.35, 0.95, 1.65, 0.95, 1);
      mb.addBox(side * 2.55, cy, 0.14, 0.55, 1.45, 0.05, (k % 2 === 0) ? 3 : 4, [0, side * 0.45, 0]);
      // Seated crew silhouettes
      mb.addEllipsoid(side * 3.65, cy, -0.22, 0.20, 0.16, 0.32, 12, 8, 8);
      mb.addEllipsoid(side * 3.65, cy, 0.22, 0.10, 0.11, 0.13, 12, 8, 8);
    }
    mb.addBox(side * 5.6, 1.2, 1.8, 0.35, 12.5, 5.4, 1, [0, -side * 0.12, 0]);
    for (let k = 0; k < 5; k++) {
      const ry = -2.8 + k * 2.3;
      mb.addBox(side * 5.25, ry, 1.8, 0.28, 0.45, 5.0, 2, [0, -side * 0.12, 0]);
      mb.addBox(side * 5.36, ry + 1.1, 1.8, 0.05, 0.18, 2.0, opts.redAlert ? 6 : 5, [0, -side * 0.12, 0]);
    }
  }

  // --- Ceiling Canopy ---
  mb.addBox(0, 1.0, 4.15, 11.4, 12.5, 0.35, 1);
  for (let k = 0; k < 5; k++) {
    const cy = -2.2 + k * 2.1;
    mb.addBox(0, cy, 3.92, 9.6, 0.26, 0.16, 2);
    mb.addBox(0, cy + 0.55, 3.96, 5.8, 0.10, 0.03, 5);
  }
  mb.addBox(0, -4.6, 1.6, 11.8, 0.4, 5.6, 1);

  // --- Sloped Forward Panoramic Transparisteel Viewport Mullions (+Y = 7.4)! ---
  mb.addBox(0, 7.35, 0.52, 11.6, 0.55, 1.05, 1, [0.22, 0, 0]);
  mb.addBox(0, 7.15, 3.85, 11.6, 0.65, 0.85, 1, [-0.22, 0, 0]);
  // Delicate thin status indicator rail (subtle, never washes out view!)
  mb.addBox(0, 7.06, 1.03, 7.2, 0.05, 0.025, isImperial ? 3 : 4);
  for (const mx of [-4.9, -2.55, 2.55, 4.9]) {
    mb.addBox(mx, 7.28, 2.25, 0.26, 0.48, 3.25, 2, [-0.14, 0, 0]);
  }
  if (opts.redAlert) {
    for (const mx of [-2.42, 2.42]) {
      mb.addBox(mx, 7.12, 3.15, 0.07, 0.10, 0.48, 6);
    }
  }

  // --- Tactical Holo-Table Pedestal (Dark Obsidian Lens Surface + Thin Glowing Rim!) ---
  mb.addCylinder([0, 4.1, 0.0], [0, 4.1, 0.86], 1.12, 0.92, 24, 2);
  mb.addCylinder([0, 4.1, 0.86], [0, 4.1, 0.94], 1.15, 1.15, 24, 1);
  mb.addCylinder([0, 4.1, 0.935], [0, 4.1, 0.96], 0.96, 0.96, 24, 0); // dark obsidian optical projector plate (no whiteout!)
  // Thin crisp cyan emitter ring around projector edge
  mb.addCylinder([0, 4.1, 0.94], [0, 4.1, 0.965], 1.00, 0.97, 24, 3, false, false);

  const bridgeObj = await mb.upload(name + '_Architecture', matList, collection, false);
  bridgeObj.parent = root;

  // --- Sculpted Smooth-Shaded Backlit Commander Silhouette! ---
  if (opts.commander === 'pellaeon') {
    await buildOfficerSilhouette(name + '_Pellaeon', collection, root, 0.72, 6.05, 0.0, matUniform, 0.14, true, true);
  } else if (opts.commander === 'wedge') {
    await buildOfficerSilhouette(name + '_Wedge', collection, root, -0.78, 5.75, 0.0, matUniform, -0.18, false, false);
    await buildOfficerSilhouette(name + '_TacticalOfficer', collection, root, 1.25, 5.40, 0.0, matCrewDark, -0.45, false, false);
  }

  // --- Delicate Translucent 3D Cyan Holographic Battle Display floating above Holo-Table! ---
  const holoCyan = makeHologramMat(name + '_HoloCyan', [0.12, 0.78, 1.0, 1.0], 2.8);
  const holoRed = makeHologramMat(name + '_HoloRed', [1.0, 0.16, 0.10, 1.0], 4.2);
  const holoAmber = makeHologramMat(name + '_HoloAmber', [1.0, 0.56, 0.12, 1.0], 3.4);

  const hmb = new MeshBuilder();
  const hz = 1.38;
  // Crisp miniature Orinda hologram sphere (delicate, doesn't block viewports!)
  hmb.addEllipsoid(0, 4.1, hz - 0.18, 0.34, 0.34, 0.20, 22, 12, 0);
  // Miniature Reaper & Lusankya wireframe wedges facing off above Orinda!
  hmb.addStarWedge(3.82, 4.32, 0.15, 0.015, hz + 0.18, hz + 0.15, hz + 0.15, hz + 0.13, 0.05, 0.015, 0);
  hmb.addStarWedge(3.92, 4.42, 0.14, 0.015, hz + 0.06, hz + 0.04, hz + 0.04, hz + 0.02, 0.045, 0.015, 2);
  const holoMain = await hmb.upload(name + '_HoloMap', [holoCyan, holoRed, holoAmber], collection, true);
  holoMain.parent = root;
  holoMain.visible_shadow = false;

  // Separate Red Interdictor Net Hologram (snaps ON mid-shot when Pellaeon says "Spring the net"!)
  const netMB = new MeshBuilder();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const hx = Math.cos(a) * 0.52;
    const hy = 4.1 + Math.sin(a) * 0.44;
    netMB.addEllipsoid(hx, hy, hz + 0.08, 0.12, 0.12, 0.12, 14, 10, 0);
  }
  const holoNet = await netMB.upload(name + '_HoloInterdictorNet', [holoRed], collection, true);
  holoNet.parent = root;
  holoNet.visible_shadow = false;
  if (opts.netSnapFrame) {
    keyVisibility(holoNet, opts.netSnapFrame, null);
  } else if (!opts.showNet) {
    holoNet.hide_render = true;
    holoNet.hide_viewport = true;
  }

  // Subtle cyan holo uplight (refined energy = 45W so bridge stays dark & moody!)
  const holoLightData = bpy.data.lights.new(name + '_HoloLight', 'POINT');
  holoLightData.energy = 45.0;
  holoLightData.color = [0.16, 0.76, 1.0];
  holoLightData.shadow_soft_size = 0.4;
  const holoLight = bpy.data.objects.new(name + '_HoloLight', holoLightData);
  holoLight.parent = root;
  holoLight.location = [0, 4.1, 1.48];
  collection.objects.link(holoLight);

  if (opts.redAlert) {
    const alData = bpy.data.lights.new(name + '_RedAlertLight', 'POINT');
    alData.energy = 160.0;
    alData.color = [1.0, 0.10, 0.05];
    alData.shadow_soft_size = 0.8;
    const alObj = bpy.data.objects.new(name + '_RedAlertLight', alData);
    alObj.parent = root;
    alObj.location = [0, 5.2, 3.2];
    collection.objects.link(alObj);
    const fEnd = opts.frameEnd || 288;
    for (let f = 1; f <= fEnd; f += 12) {
      alData.energy = ((Math.floor(f / 12) % 2) === 0) ? 185.0 : 28.0;
      alData.keyframe_insert('energy', { frame: f });
    }
  }

  return { root, bridgeObj, holoMain, holoNet, holoLight };
}

// ---------------------------------------------------------------------------
// 2. T-65 X-WING COCKPIT INTERIOR POV (For Shot 16 Trench/Interdictor Run!)
//    Local camera mounts right at [0, 0, 0.14] looking along +Y!
// ---------------------------------------------------------------------------
export async function buildXWingCockpitPOV(name, mats, collection, opts = {}) {
  const matFrame = makeSimpleMat(name + '_CanopyFrame', [0.06, 0.065, 0.075, 1.0], 0.55, 0.34);
  const matDash = makeSimpleMat(name + '_DashDark', [0.035, 0.04, 0.045, 1.0], 0.40, 0.45);
  const matTargetRed = makeEmitMat(name + '_TargetHUD', [1.0, 0.16, 0.04, 1.0], 2.8);
  const matTargetAmber = makeEmitMat(name + '_TargetAmber', [1.0, 0.62, 0.08, 1.0], 2.4);
  const matInstCyan = makeEmitMat(name + '_InstCyan', [0.16, 0.80, 1.0, 1.0], 2.6);

  const matList = [
    matFrame,        // 0: angular dark cockpit struts
    matDash,         // 1: instrument coaming
    matTargetRed,    // 2: glowing red targeting reticle / dome wireframe
    matTargetAmber,  // 3: glowing amber distance bars
    matInstCyan,     // 4: cyan shield/sensor indicators
    mats.xwingHull,  // 5: weathered exterior X-wing nose extending forward!
    mats.republicRed,// 6: Rogue Squadron red nose markings!
    mats.imperialDark, // 7: exterior wingtip laser barrels visible on edges!
  ];

  const root = bpy.data.objects.new(name + '_Root', null);
  collection.objects.link(root);

  const mb = new MeshBuilder();

  // Sloped instrument dashboard coaming right below camera eye-line (Y = 0.65..1.15, Z = -0.35..-0.10)
  mb.addBox(0, 0.88, -0.26, 0.96, 0.62, 0.24, 1);
  // Left & right cockpit sidewalls
  for (let side of [-1, 1]) {
    mb.addBox(side * 0.52, 0.45, -0.18, 0.12, 1.35, 0.42, 1);
    // Glowing side switch arrays
    mb.addBox(side * 0.44, 0.55, -0.12, 0.04, 0.42, 0.06, side > 0 ? 4 : 3);
  }

  // Iconic Luke/Wedge-style Vector CRT Targeting Computer Monitor mounted right-of-center on dash!
  mb.addBox(0.22, 0.82, -0.05, 0.24, 0.16, 0.18, 0);
  mb.addBox(0.22, 0.735, -0.05, 0.19, 0.02, 0.13, 1);
  // Crisp thin red/amber CRT vector crosshairs + range bracket ticks (zero bright blob!)
  mb.addBox(0.22, 0.722, -0.05, 0.16, 0.005, 0.005, 2);
  mb.addBox(0.22, 0.722, -0.05, 0.005, 0.005, 0.105, 2);
  // Thin hollow amber vector lock diamond/box brackets around center crosshair
  mb.addBox(0.22, 0.721, -0.015, 0.075, 0.004, 0.004, 3);
  mb.addBox(0.22, 0.721, -0.085, 0.075, 0.004, 0.004, 3);
  mb.addBox(0.182, 0.721, -0.05, 0.004, 0.004, 0.070, 3);
  mb.addBox(0.258, 0.721, -0.05, 0.004, 0.004, 0.070, 3);
  // Tiny inner target pip
  mb.addBox(0.22, 0.720, -0.05, 0.014, 0.004, 0.014, 2);
  // Left dash shield status bars
  mb.addBox(-0.24, 0.74, -0.11, 0.22, 0.02, 0.045, 4);
  mb.addBox(-0.24, 0.74, -0.16, 0.18, 0.02, 0.032, 3);

  // Iconic Angular T-65 X-wing Canopy Struts framing the windscreen!
  // Front-bottom sill
  mb.addBox(0, 1.12, -0.08, 0.96, 0.09, 0.07, 0);
  // Upper forward canopy cross-bar
  mb.addBox(0, 0.82, 0.44, 0.74, 0.08, 0.065, 0);
  // Diagonal A-pillars framing the windshield!
  for (let side of [-1, 1]) {
    mb.addCylinder([side * 0.46, 1.12, -0.08], [side * 0.35, 0.82, 0.44], 0.038, 0.034, 8, 0);
    // Upper longitudinal roof rails sweeping back past camera
    mb.addCylinder([side * 0.35, 0.82, 0.44], [side * 0.38, -0.35, 0.46], 0.036, 0.036, 8, 0);
    // Lower side sill rails
    mb.addCylinder([side * 0.46, 1.12, -0.08], [side * 0.50, -0.35, -0.02], 0.042, 0.042, 8, 0);
  }

  // Visible Exterior Weathered X-wing Nose Cone extending forward outside the canopy!
  mb.addStarWedge(1.15, 4.25, 0.82, 0.18, -0.22, -0.28, -0.34, -0.38, 0.38, 0.16, 5);
  // Crimson Rogue Squadron nose stripes visible on exterior nose!
  for (let side of [-1, 1]) {
    mb.addBox(side * 0.24, 2.55, -0.14, 0.10, 1.65, 0.04, 6, [0.05, 0, side * 0.10]);
  }
  // Exterior Upper/Lower Wingtip Laser Cannons peeking into far-left & far-right peripheral view!
  for (let side of [-1, 1]) {
    for (let vert of [-1, 1]) {
      mb.addCylinder([side * 2.15, 0.35, vert * 0.65], [side * 2.15, 2.65, vert * 0.65], 0.055, 0.038, 8, 7);
      mb.addBox(side * 2.15, 2.60, vert * 0.65, 0.14, 0.28, 0.05, 7);
    }
  }

  const cockpitObj = await mb.upload(name + '_Cockpit', matList, collection, false);
  cockpitObj.parent = root;

  // Warm cockpit instrument fill light illuminating canopy frame
  const cLightData = bpy.data.lights.new(name + '_CockpitGlow', 'POINT');
  cLightData.energy = 14.0;
  cLightData.color = [1.0, 0.38, 0.16];
  cLightData.shadow_soft_size = 0.25;
  const cLight = bpy.data.objects.new(name + '_CockpitGlow', cLightData);
  cLight.parent = root;
  cLight.location = [0.0, 0.45, 0.08];
  collection.objects.link(cLight);

  return { root, cockpitObj, cLight };
}
