// ILM-inspired Cycles PBR shaders for Battle of Orinda (12 ABY)
import bpy from 'bpy';

function setSock(node, name, val) {
  const s = node.inputs.get(name);
  if (s) s.default_value = val;
}

function makeHullMaterial(name, opts) {
  const D = bpy.data;
  const mat = D.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  nt.links.new(bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));

  const texCoord = nt.nodes.new('ShaderNodeTexCoord');
  const mapping = nt.nodes.new('ShaderNodeMapping');
  mapping.inputs.get('Scale').default_value = [opts.panelScale, opts.panelScale, opts.panelScale];
  nt.links.new(texCoord.outputs.get('Object'), mapping.inputs.get('Vector'));

  // Primary KDY / Aztec rectangular hull plating via Brick Texture
  const brick1 = nt.nodes.new('ShaderNodeTexBrick');
  brick1.offset = 0.5;
  brick1.squash = 1.0;
  brick1.inputs.get('Scale').default_value = opts.brickScale || 3.8;
  brick1.inputs.get('Mortar Size').default_value = opts.mortarSize || 0.016;
  brick1.inputs.get('Mortar Smooth').default_value = 0.15;
  brick1.inputs.get('Bias').default_value = 0.0;
  brick1.inputs.get('Brick Width').default_value = 0.68;
  brick1.inputs.get('Row Height').default_value = 0.28;
  brick1.inputs.get('Color1').default_value = opts.colorA;
  brick1.inputs.get('Color2').default_value = opts.colorB;
  brick1.inputs.get('Mortar').default_value = opts.mortarColor;
  nt.links.new(mapping.outputs.get('Vector'), brick1.inputs.get('Vector'));

  // Secondary rotated/scaled panel layer for Aztec micro-variation
  const map2 = nt.nodes.new('ShaderNodeMapping');
  map2.inputs.get('Scale').default_value = [opts.panelScale * 2.3, opts.panelScale * 2.3, opts.panelScale * 2.3];
  map2.inputs.get('Rotation').default_value = [0, 0, Math.PI * 0.5];
  nt.links.new(texCoord.outputs.get('Object'), map2.inputs.get('Vector'));

  const brick2 = nt.nodes.new('ShaderNodeTexBrick');
  brick2.inputs.get('Scale').default_value = opts.brickScale || 3.8;
  brick2.inputs.get('Mortar Size').default_value = (opts.mortarSize || 0.016) * 0.85;
  brick2.inputs.get('Color1').default_value = opts.colorB;
  brick2.inputs.get('Color2').default_value = opts.colorC || opts.colorA;
  brick2.inputs.get('Mortar').default_value = opts.mortarColor;
  nt.links.new(map2.outputs.get('Vector'), brick2.inputs.get('Vector'));

  // Subtle grime & combat scorch noise
  const noise = nt.nodes.new('ShaderNodeTexNoise');
  noise.inputs.get('Scale').default_value = opts.grimeScale || 1.4;
  noise.inputs.get('Detail').default_value = 8.0;
  noise.inputs.get('Roughness').default_value = 0.62;
  nt.links.new(mapping.outputs.get('Vector'), noise.inputs.get('Vector'));

  const mixPanels = nt.nodes.new('ShaderNodeMix');
  mixPanels.data_type = 'RGBA';
  mixPanels.blend_type = 'MIX';
  mixPanels.inputs.get('Factor').default_value = 0.42;
  nt.links.new(brick1.outputs.get('Color'), mixPanels.inputs.get('A'));
  nt.links.new(brick2.outputs.get('Color'), mixPanels.inputs.get('B'));

  // Multiply subtle grime darkening
  const grimeRamp = nt.nodes.new('ShaderNodeValToRGB');
  grimeRamp.color_ramp.elements[0].position = 0.25;
  grimeRamp.color_ramp.elements[0].color = [0.76, 0.77, 0.79, 1.0];
  grimeRamp.color_ramp.elements[1].position = 0.78;
  grimeRamp.color_ramp.elements[1].color = [1.04, 1.04, 1.04, 1.0];
  nt.links.new(noise.outputs.get('Fac'), grimeRamp.inputs.get('Fac'));

  const mixGrime = nt.nodes.new('ShaderNodeMix');
  mixGrime.data_type = 'RGBA';
  mixGrime.blend_type = 'MULTIPLY';
  mixGrime.inputs.get('Factor').default_value = 0.65;
  nt.links.new(mixPanels.outputs.get('Result'), mixGrime.inputs.get('A'));
  nt.links.new(grimeRamp.outputs.get('Color'), mixGrime.inputs.get('B'));

  // Ambient Occlusion crevice darkening for rich greeble relief
  const ao = nt.nodes.new('ShaderNodeAmbientOcclusion');
  ao.samples = 8;
  ao.inputs.get('Distance').default_value = opts.aoDist || 1.2;
  nt.links.new(mixGrime.outputs.get('Result'), ao.inputs.get('Color'));

  const mixAO = nt.nodes.new('ShaderNodeMix');
  mixAO.data_type = 'RGBA';
  mixAO.blend_type = 'MULTIPLY';
  mixAO.inputs.get('Factor').default_value = 0.68;
  nt.links.new(mixGrime.outputs.get('Result'), mixAO.inputs.get('A'));
  nt.links.new(ao.outputs.get('AO'), mixAO.inputs.get('B'));
  nt.links.new(mixAO.outputs.get('Result'), bsdf.inputs.get('Base Color'));

  // Roughness variation across armor panels + grime
  const roughRamp = nt.nodes.new('ShaderNodeValToRGB');
  roughRamp.color_ramp.elements[0].position = 0.2;
  roughRamp.color_ramp.elements[0].color = [opts.roughMin, opts.roughMin, opts.roughMin, 1.0];
  roughRamp.color_ramp.elements[1].position = 0.82;
  roughRamp.color_ramp.elements[1].color = [opts.roughMax, opts.roughMax, opts.roughMax, 1.0];
  nt.links.new(noise.outputs.get('Fac'), roughRamp.inputs.get('Fac'));
  nt.links.new(roughRamp.outputs.get('Color'), bsdf.inputs.get('Roughness'));

  setSock(bsdf, 'Metallic', opts.metallic);
  setSock(bsdf, 'Specular IOR Level', 0.55);

  // Crisp panel seam bump
  const bumpMath = nt.nodes.new('ShaderNodeMath');
  bumpMath.operation = 'ADD';
  nt.links.new(brick1.outputs.get('Fac'), bumpMath.inputs[0]);
  nt.links.new(brick2.outputs.get('Fac'), bumpMath.inputs[1]);

  const bump = nt.nodes.new('ShaderNodeBump');
  bump.inputs.get('Strength').default_value = opts.bumpStrength || 0.26;
  bump.inputs.get('Distance').default_value = 0.04;
  nt.links.new(bumpMath.outputs.get('Value'), bump.inputs.get('Height'));
  nt.links.new(bump.outputs.get('Normal'), bsdf.inputs.get('Normal'));

  return mat;
}

function makeSimplePBR(name, color, metallic, roughness, spec = 0.5) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const bsdf = mat.node_tree.nodes.get('Principled BSDF');
  setSock(bsdf, 'Base Color', color);
  setSock(bsdf, 'Metallic', metallic);
  setSock(bsdf, 'Roughness', roughness);
  setSock(bsdf, 'Specular IOR Level', spec);
  return mat;
}

function makeEmissionMat(name, color, strength) {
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

function makeWindowStripMat(name, warmColor, coolColor, scale, density, strength) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  setSock(bsdf, 'Base Color', [0.05, 0.06, 0.08, 1.0]);
  setSock(bsdf, 'Roughness', 0.25);
  setSock(bsdf, 'Metallic', 0.5);

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const mapping = nt.nodes.new('ShaderNodeMapping');
  // Stretch slightly horizontally so deck porthole rows read cleanly at capital-ship scale!
  mapping.inputs.get('Scale').default_value = [1.0, 1.0, 2.2];
  nt.links.new(tc.outputs.get('Object'), mapping.inputs.get('Vector'));

  const brick = nt.nodes.new('ShaderNodeTexBrick');
  brick.offset = 0.4;
  brick.inputs.get('Scale').default_value = scale;
  brick.inputs.get('Mortar Size').default_value = 0.22;
  brick.inputs.get('Mortar Smooth').default_value = 0.02;
  brick.inputs.get('Brick Width').default_value = 0.28;
  brick.inputs.get('Row Height').default_value = 0.16;
  brick.inputs.get('Color1').default_value = [1, 1, 1, 1];
  brick.inputs.get('Color2').default_value = [0.65, 0.65, 0.65, 1];
  brick.inputs.get('Mortar').default_value = [0, 0, 0, 1];
  nt.links.new(mapping.outputs.get('Vector'), brick.inputs.get('Vector'));

  // Randomize lit vs dark rooms with crisp noise threshold
  const noise = nt.nodes.new('ShaderNodeTexNoise');
  noise.inputs.get('Scale').default_value = scale * 0.65;
  noise.inputs.get('Detail').default_value = 2.0;
  nt.links.new(mapping.outputs.get('Vector'), noise.inputs.get('Vector'));

  const ramp = nt.nodes.new('ShaderNodeValToRGB');
  ramp.color_ramp.elements[0].position = 1.0 - density;
  ramp.color_ramp.elements[0].color = [0, 0, 0, 1];
  ramp.color_ramp.elements[1].position = Math.min(0.99, 1.0 - density + 0.06);
  ramp.color_ramp.elements[1].color = [1, 1, 1, 1];
  nt.links.new(noise.outputs.get('Fac'), ramp.inputs.get('Fac'));

  // Color temperature variation between warm ivory & cool ice-blue
  const colorMix = nt.nodes.new('ShaderNodeMix');
  colorMix.data_type = 'RGBA';
  colorMix.inputs.get('A').default_value = warmColor;
  colorMix.inputs.get('B').default_value = coolColor;
  nt.links.new(noise.outputs.get('Fac'), colorMix.inputs.get('Factor'));

  const maskMul = nt.nodes.new('ShaderNodeMath');
  maskMul.operation = 'MULTIPLY';
  nt.links.new(brick.outputs.get('Color'), maskMul.inputs[0]);
  nt.links.new(ramp.outputs.get('Color'), maskMul.inputs[1]);

  const strMul = nt.nodes.new('ShaderNodeMath');
  strMul.operation = 'MULTIPLY';
  strMul.inputs[1].default_value = strength;
  nt.links.new(maskMul.outputs.get('Value'), strMul.inputs[0]);

  nt.links.new(colorMix.outputs.get('Result'), bsdf.inputs.get('Emission Color'));
  nt.links.new(strMul.outputs.get('Value'), bsdf.inputs.get('Emission Strength'));
  nt.links.new(bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));
  return mat;
}

function makeMonCalMat() {
  const mat = bpy.data.materials.new('MonCalHull');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  nt.links.new(bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const vor = nt.nodes.new('ShaderNodeTexVoronoi');
  vor.feature = 'F1';
  vor.inputs.get('Scale').default_value = 3.2;
  nt.links.new(tc.outputs.get('Object'), vor.inputs.get('Vector'));

  const vorEdge = nt.nodes.new('ShaderNodeTexVoronoi');
  vorEdge.feature = 'DISTANCE_TO_EDGE';
  vorEdge.inputs.get('Scale').default_value = 3.2;
  nt.links.new(tc.outputs.get('Object'), vorEdge.inputs.get('Vector'));

  const ramp = nt.nodes.new('ShaderNodeValToRGB');
  ramp.color_ramp.elements[0].position = 0.0;
  ramp.color_ramp.elements[0].color = [0.46, 0.43, 0.37, 1.0];
  ramp.color_ramp.elements[1].position = 1.0;
  ramp.color_ramp.elements[1].color = [0.64, 0.60, 0.53, 1.0];
  nt.links.new(vor.outputs.get('Color'), ramp.inputs.get('Fac'));

  const seamRamp = nt.nodes.new('ShaderNodeValToRGB');
  seamRamp.color_ramp.elements[0].position = 0.0;
  seamRamp.color_ramp.elements[0].color = [0.22, 0.21, 0.19, 1.0];
  seamRamp.color_ramp.elements[1].position = 0.045;
  seamRamp.color_ramp.elements[1].color = [1.0, 1.0, 1.0, 1.0];
  nt.links.new(vorEdge.outputs.get('Distance'), seamRamp.inputs.get('Fac'));

  const mul = nt.nodes.new('ShaderNodeMix');
  mul.data_type = 'RGBA';
  mul.blend_type = 'MULTIPLY';
  mul.inputs.get('Factor').default_value = 0.8;
  nt.links.new(ramp.outputs.get('Color'), mul.inputs.get('A'));
  nt.links.new(seamRamp.outputs.get('Color'), mul.inputs.get('B'));

  const ao = nt.nodes.new('ShaderNodeAmbientOcclusion');
  ao.samples = 8;
  ao.inputs.get('Distance').default_value = 1.5;
  const mulAO = nt.nodes.new('ShaderNodeMix');
  mulAO.data_type = 'RGBA';
  mulAO.blend_type = 'MULTIPLY';
  mulAO.inputs.get('Factor').default_value = 0.65;
  nt.links.new(mul.outputs.get('Result'), mulAO.inputs.get('A'));
  nt.links.new(ao.outputs.get('AO'), mulAO.inputs.get('B'));
  nt.links.new(mulAO.outputs.get('Result'), bsdf.inputs.get('Base Color'));

  setSock(bsdf, 'Metallic', 0.18);
  setSock(bsdf, 'Roughness', 0.38);
  setSock(bsdf, 'Coat Weight', 0.12);

  const bump = nt.nodes.new('ShaderNodeBump');
  bump.inputs.get('Strength').default_value = 0.22;
  bump.inputs.get('Distance').default_value = 0.03;
  nt.links.new(seamRamp.outputs.get('Color'), bump.inputs.get('Height'));
  nt.links.new(bump.outputs.get('Normal'), bsdf.inputs.get('Normal'));
  return mat;
}

function makeGravityWellFieldMat() {
  const mat = bpy.data.materials.new('GravityWellField');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const mixSh = nt.nodes.new('ShaderNodeMixShader');
  const transp = nt.nodes.new('ShaderNodeBsdfTransparent');
  const em = nt.nodes.new('ShaderNodeEmission');
  em.inputs.get('Color').default_value = [0.22, 0.58, 1.0, 1.0];
  em.inputs.get('Strength').default_value = 4.5;

  const lw = nt.nodes.new('ShaderNodeLayerWeight');
  lw.inputs.get('Blend').default_value = 0.25;
  const pow = nt.nodes.new('ShaderNodeMath');
  pow.operation = 'POWER';
  pow.inputs[1].default_value = 3.2;
  nt.links.new(lw.outputs.get('Facing'), pow.inputs[0]);

  const mul = nt.nodes.new('ShaderNodeMath');
  mul.operation = 'MULTIPLY';
  mul.inputs[1].default_value = 0.42;
  nt.links.new(pow.outputs.get('Value'), mul.inputs[0]);

  nt.links.new(mul.outputs.get('Value'), mixSh.inputs.get('Fac'));
  nt.links.new(transp.outputs.get('BSDF'), mixSh.inputs[1]);
  nt.links.new(em.outputs.get('Emission'), mixSh.inputs[2]);
  nt.links.new(mixSh.outputs.get('Shader'), out.inputs.get('Surface'));
  return mat;
}

export function createMaterials() {
  return {
    // 0: Standard Imperial Star Destroyer KDY durasteel (calibrated so sunlit armor retains crisp Aztec panel detail!)
    imperialHull: makeHullMaterial('ImperialHull', {
      panelScale: 0.45,
      brickScale: 3.8,
      mortarSize: 0.018,
      colorA: [0.46, 0.49, 0.54, 1.0],
      colorB: [0.36, 0.39, 0.44, 1.0],
      colorC: [0.53, 0.56, 0.61, 1.0],
      mortarColor: [0.10, 0.12, 0.15, 1.0],
      metallic: 0.32,
      roughMin: 0.30,
      roughMax: 0.54,
      aoDist: 1.5,
      bumpStrength: 0.32,
    }),
    // 1: Dark gunmetal superstructure / trenches / city-sprawl recesses
    imperialDark: makeHullMaterial('ImperialDark', {
      panelScale: 0.9,
      brickScale: 4.5,
      mortarSize: 0.02,
      colorA: [0.16, 0.18, 0.21, 1.0],
      colorB: [0.11, 0.13, 0.16, 1.0],
      colorC: [0.22, 0.24, 0.28, 1.0],
      mortarColor: [0.04, 0.05, 0.06, 1.0],
      metallic: 0.48,
      roughMin: 0.28,
      roughMax: 0.50,
      aoDist: 1.8,
      bumpStrength: 0.34,
    }),
    // 2: Executor-class Reaper moody dark steel-blue hull armor
    reaperHull: makeHullMaterial('ReaperHull', {
      panelScale: 0.14,
      brickScale: 4.2,
      mortarSize: 0.014,
      colorA: [0.34, 0.38, 0.44, 1.0],
      colorB: [0.25, 0.29, 0.35, 1.0],
      colorC: [0.41, 0.45, 0.51, 1.0],
      mortarColor: [0.09, 0.11, 0.14, 1.0],
      metallic: 0.36,
      roughMin: 0.28,
      roughMax: 0.50,
      aoDist: 2.8,
      bumpStrength: 0.30,
    }),
    // 3: New Republic hull (Lusankya / Endurance / X-wing weathered warm-titanium)
    republicHull: makeHullMaterial('RepublicHull', {
      panelScale: 0.22,
      brickScale: 4.0,
      mortarSize: 0.015,
      colorA: [0.62, 0.61, 0.58, 1.0],
      colorB: [0.50, 0.50, 0.48, 1.0],
      colorC: [0.70, 0.68, 0.65, 1.0],
      mortarColor: [0.16, 0.15, 0.14, 1.0],
      metallic: 0.24,
      roughMin: 0.32,
      roughMax: 0.58,
      aoDist: 2.2,
      bumpStrength: 0.26,
    }),
    // 4: Fighter-scale weathered X-wing off-white hull
    xwingHull: makeHullMaterial('XWingHull', {
      panelScale: 2.2,
      brickScale: 3.0,
      mortarSize: 0.018,
      colorA: [0.72, 0.70, 0.65, 1.0],
      colorB: [0.60, 0.58, 0.53, 1.0],
      colorC: [0.78, 0.75, 0.70, 1.0],
      mortarColor: [0.22, 0.20, 0.19, 1.0],
      metallic: 0.16,
      roughMin: 0.36,
      roughMax: 0.64,
      aoDist: 0.35,
      bumpStrength: 0.22,
    }),
    // 5: Mon Calamari MC80B organic paneled hull
    monCalHull: makeMonCalMat(),
    // 6: Rogue Squadron / New Republic crimson stripe
    republicRed: makeSimplePBR('RepublicRed', [0.54, 0.055, 0.045, 1.0], 0.12, 0.44),
    // 7: 181st Imperial Fighter Group crimson bloodstripe
    bloodstripe181: makeSimplePBR('Bloodstripe181', [0.46, 0.03, 0.03, 1.0], 0.18, 0.36),
    // 8: TIE Interceptor blue-grey frame
    tieFrame: makeSimplePBR('TIEFrame', [0.38, 0.44, 0.52, 1.0], 0.38, 0.36),
    // 9: TIE dark glossy solar wing panels
    tieSolar: makeSimplePBR('TIESolar', [0.025, 0.03, 0.045, 1.0], 0.55, 0.16, 0.8),
    // 10: Glossy dark canopy glass
    cockpitGlass: makeSimplePBR('CockpitGlass', [0.02, 0.028, 0.04, 1.0], 0.25, 0.06, 0.9),
    // 11: R2 Astromech royal blue
    r2Blue: makeSimplePBR('R2Blue', [0.05, 0.18, 0.58, 1.0], 0.65, 0.24),
    // 12: Capital ship tiny illuminated window strips (Imperial cool-biased — crisp city-scale pinpricks!)
    windowsImperial: makeWindowStripMat(
      'WindowsImperial',
      [1.0, 0.90, 0.68, 1.0],
      [0.72, 0.90, 1.0, 1.0],
      4.2,
      0.58,
      14.0,
    ),
    // 13: Capital ship tiny illuminated window strips (New Republic warm-biased)
    windowsRepublic: makeWindowStripMat(
      'WindowsRepublic',
      [1.0, 0.82, 0.50, 1.0],
      [0.84, 0.94, 1.0, 1.0],
      4.0,
      0.62,
      14.0,
    ),
    // 14: Imperial / Capital blue-white ion thruster glow
    engineCyan: makeEmissionMat('EngineCyan', [0.34, 0.78, 1.0, 1.0], 24.0),
    // 15: X-wing hot pink-crimson fusial engine glow
    engineXWing: makeEmissionMat('EngineXWing', [1.0, 0.18, 0.28, 1.0], 30.0),
    // 16: Gravity-well projector collar glow
    gravCollar: makeEmissionMat('GravCollar', [0.22, 0.58, 1.0, 1.0], 8.5),
    // 17: Gravity-well translucent projection halo
    gravField: makeGravityWellFieldMat(),
    // 18: Warm hangar interior light
    hangarGlow: makeEmissionMat('HangarGlow', [1.0, 0.74, 0.38, 1.0], 7.5),
    // 19: Molten scorched breach edges on Endurance
    moltenHull: makeEmissionMat('MoltenHull', [1.0, 0.26, 0.03, 1.0], 22.0),
    // 20: Imperial emerald-green turbolaser core (saturated ILM green, not blown-out white!)
    laserGreen: makeEmissionMat('LaserGreen', [0.09, 1.0, 0.14, 1.0], 26.0),
    // 21: New Republic crimson-red turbolaser core (saturated ILM crimson!)
    laserRed: makeEmissionMat('LaserRed', [1.0, 0.07, 0.04, 1.0], 28.0),
    // 22: Ion cannon / Proton torpedo electric cyan-blue core
    ionBlue: makeEmissionMat('IonBlue', [0.14, 0.62, 1.0, 1.0], 32.0),
    // 23: White-hot blast core
    blastWhite: makeEmissionMat('BlastWhite', [1.0, 0.86, 0.54, 1.0], 48.0),
    // 24: Fiery orange explosion plasma
    blastOrange: makeEmissionMat('BlastOrange', [1.0, 0.28, 0.03, 1.0], 24.0),
  };
}
