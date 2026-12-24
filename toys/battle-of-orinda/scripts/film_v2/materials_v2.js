// Feature-Film ILM PBR & Optical Shader Library for ORINDA (12 ABY) v2
// Combines bespoke 4K Sakuga photographic Aztec hull/bump/UI textures with AO crevice grime & optical Fresnel effects!
import bpy from 'bpy';

export const V2_TEX = '/home/tetraslam/Programming/playground/toys/battle-of-orinda/renders/film_v2/textures';

function setSock(node, name, val) {
  const s = node.inputs.get(name);
  if (s) s.default_value = val;
}

function tryLoadImage(path, colorspace = 'sRGB') {
  try {
    const img = bpy.data.images.load(path, { check_existing: true });
    img.colorspace_settings.name = colorspace;
    return img;
  } catch (_) {
    return null;
  }
}

// Photorealistic ILM Durasteel Hull Material (4K Aztec Albedo + Bump + Procedural Grime + AO Crevices!)
function makePhotorealHullMat(name, opts) {
  const D = bpy.data;
  const mat = D.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  nt.links.new(bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const mapping = nt.nodes.new('ShaderNodeMapping');
  const uvScale = opts.uvScale || 1.0;
  mapping.inputs.get('Scale').default_value = [uvScale, uvScale, uvScale];
  nt.links.new(tc.outputs.get('UV'), mapping.inputs.get('Vector'));

  const albedoImg = tryLoadImage(`${V2_TEX}/hull_aztec_albedo.jpg`, 'sRGB');
  const bumpImg = tryLoadImage(`${V2_TEX}/hull_aztec_bump.jpg`, 'Non-Color');

  let baseColorOut;
  let bumpHeightOut;

  if (albedoImg && bumpImg) {
    const texCol = nt.nodes.new('ShaderNodeTexImage');
    texCol.image = albedoImg;
    nt.links.new(mapping.outputs.get('Vector'), texCol.inputs.get('Vector'));

    const texBump = nt.nodes.new('ShaderNodeTexImage');
    texBump.image = bumpImg;
    nt.links.new(mapping.outputs.get('Vector'), texBump.inputs.get('Vector'));

    // Tint photographic Aztec plating to exact faction/ship hull color via Multiply + Hue/Value shift
    const tintMix = nt.nodes.new('ShaderNodeMix');
    tintMix.data_type = 'RGBA';
    tintMix.blend_type = 'MULTIPLY';
    tintMix.inputs.get('Factor').default_value = 0.85;
    tintMix.inputs.get('B').default_value = opts.tint;
    nt.links.new(texCol.outputs.get('Color'), tintMix.inputs.get('A'));
    baseColorOut = tintMix.outputs.get('Result');
    bumpHeightOut = texBump.outputs.get('Color');
  } else {
    // Crisp multi-scale procedural fallback if textures not yet generated
    const brick = nt.nodes.new('ShaderNodeTexBrick');
    brick.inputs.get('Scale').default_value = 4.5;
    brick.inputs.get('Mortar Size').default_value = 0.014;
    brick.inputs.get('Color1').default_value = opts.tint;
    brick.inputs.get('Color2').default_value = [opts.tint[0] * 0.82, opts.tint[1] * 0.83, opts.tint[2] * 0.85, 1.0];
    brick.inputs.get('Mortar').default_value = [0.08, 0.09, 0.11, 1.0];
    nt.links.new(mapping.outputs.get('Vector'), brick.inputs.get('Vector'));
    baseColorOut = brick.outputs.get('Color');
    bumpHeightOut = brick.outputs.get('Fac');
  }

  // Multi-scale carbon combat grime & weathering streaks (Object space so no tiling repetition!)
  const objNoise = nt.nodes.new('ShaderNodeTexNoise');
  objNoise.inputs.get('Scale').default_value = opts.grimeScale || 0.35;
  objNoise.inputs.get('Detail').default_value = 10.0;
  objNoise.inputs.get('Roughness').default_value = 0.65;
  nt.links.new(tc.outputs.get('Object'), objNoise.inputs.get('Vector'));

  const grimeRamp = nt.nodes.new('ShaderNodeValToRGB');
  grimeRamp.color_ramp.elements[0].position = 0.28;
  grimeRamp.color_ramp.elements[0].color = [opts.grimeDark ?? 0.68, opts.grimeDark ?? 0.68, (opts.grimeDark ?? 0.68) * 1.02, 1.0];
  grimeRamp.color_ramp.elements[1].position = 0.76;
  grimeRamp.color_ramp.elements[1].color = [1.05, 1.05, 1.05, 1.0];
  nt.links.new(objNoise.outputs.get('Fac'), grimeRamp.inputs.get('Fac'));

  const grimeMul = nt.nodes.new('ShaderNodeMix');
  grimeMul.data_type = 'RGBA';
  grimeMul.blend_type = 'MULTIPLY';
  grimeMul.inputs.get('Factor').default_value = opts.grimeFactor ?? 0.72;
  nt.links.new(baseColorOut, grimeMul.inputs.get('A'));
  nt.links.new(grimeRamp.outputs.get('Color'), grimeMul.inputs.get('B'));

  // Ambient Occlusion crevice darkening — brings out every micro-greeble & trench shadow!
  const ao = nt.nodes.new('ShaderNodeAmbientOcclusion');
  ao.samples = 12;
  ao.inputs.get('Distance').default_value = opts.aoDist || 1.8;

  const aoRamp = nt.nodes.new('ShaderNodeValToRGB');
  aoRamp.color_ramp.elements[0].position = 0.15;
  aoRamp.color_ramp.elements[0].color = [0.20, 0.22, 0.26, 1.0];
  aoRamp.color_ramp.elements[1].position = 0.88;
  aoRamp.color_ramp.elements[1].color = [1.0, 1.0, 1.0, 1.0];
  nt.links.new(ao.outputs.get('AO'), aoRamp.inputs.get('Fac'));

  const aoMul = nt.nodes.new('ShaderNodeMix');
  aoMul.data_type = 'RGBA';
  aoMul.blend_type = 'MULTIPLY';
  aoMul.inputs.get('Factor').default_value = 0.82;
  nt.links.new(grimeMul.outputs.get('Result'), aoMul.inputs.get('A'));
  nt.links.new(aoRamp.outputs.get('Color'), aoMul.inputs.get('B'));
  nt.links.new(aoMul.outputs.get('Result'), bsdf.inputs.get('Base Color'));

  // Roughness variation from grime + panel texture (micro-specular grazing glints!)
  const roughRamp = nt.nodes.new('ShaderNodeValToRGB');
  roughRamp.color_ramp.elements[0].position = 0.22;
  roughRamp.color_ramp.elements[0].color = [opts.roughMin ?? 0.26, opts.roughMin ?? 0.26, opts.roughMin ?? 0.26, 1.0];
  roughRamp.color_ramp.elements[1].position = 0.80;
  roughRamp.color_ramp.elements[1].color = [opts.roughMax ?? 0.56, opts.roughMax ?? 0.56, opts.roughMax ?? 0.56, 1.0];
  nt.links.new(objNoise.outputs.get('Fac'), roughRamp.inputs.get('Fac'));
  nt.links.new(roughRamp.outputs.get('Color'), bsdf.inputs.get('Roughness'));

  setSock(bsdf, 'Metallic', opts.metallic ?? 0.34);
  setSock(bsdf, 'Specular IOR Level', 0.58);
  setSock(bsdf, 'Coat Weight', opts.coat ?? 0.08);
  setSock(bsdf, 'Coat Roughness', 0.25);

  const bump = nt.nodes.new('ShaderNodeBump');
  bump.inputs.get('Strength').default_value = opts.bumpStrength ?? 0.32;
  bump.inputs.get('Distance').default_value = 0.04;
  nt.links.new(bumpHeightOut, bump.inputs.get('Height'));
  nt.links.new(bump.outputs.get('Normal'), bsdf.inputs.get('Normal'));

  return mat;
}

function makeSimplePBR(name, color, metallic, roughness, coat = 0.0) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const bsdf = mat.node_tree.nodes.get('Principled BSDF');
  setSock(bsdf, 'Base Color', color);
  setSock(bsdf, 'Metallic', metallic);
  setSock(bsdf, 'Roughness', roughness);
  setSock(bsdf, 'Coat Weight', coat);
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

// Feathered Optical Plasma Halo (for outer turbolaser sheath — fades smoothly to zero at silhouette edges!)
export function makeFeatheredPlasmaMat(name, color, strength = 18.0, power = 2.6) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const addSh = nt.nodes.new('ShaderNodeAddShader');
  const transp = nt.nodes.new('ShaderNodeBsdfTransparent');
  const em = nt.nodes.new('ShaderNodeEmission');
  em.inputs.get('Color').default_value = color;

  // Inverted Fresnel (brightest along centerline, smoothly 0 at edges!)
  const lw = nt.nodes.new('ShaderNodeLayerWeight');
  lw.inputs.get('Blend').default_value = 0.5;
  const inv = nt.nodes.new('ShaderNodeMath');
  inv.operation = 'SUBTRACT';
  inv.inputs[0].default_value = 1.0;
  nt.links.new(lw.outputs.get('Facing'), inv.inputs[1]);

  const pow = nt.nodes.new('ShaderNodeMath');
  pow.operation = 'POWER';
  pow.inputs[1].default_value = power;
  nt.links.new(inv.outputs.get('Value'), pow.inputs[0]);

  const str = nt.nodes.new('ShaderNodeMath');
  str.operation = 'MULTIPLY';
  str.inputs[1].default_value = strength;
  nt.links.new(pow.outputs.get('Value'), str.inputs[0]);

  nt.links.new(str.outputs.get('Value'), em.inputs.get('Strength'));
  nt.links.new(transp.outputs.get('BSDF'), addSh.inputs[0]);
  nt.links.new(em.outputs.get('Emission'), addSh.inputs[1]);
  nt.links.new(addSh.outputs.get('Shader'), out.inputs.get('Surface'));
  return mat;
}

// Textured Glowing UI Monitor Material (for Bridge Crew Pits & X-Wing Targeting Computer CRT!)
export function makeScreenUIMat(name, texFilename, strength = 4.5, fallbackColor = [0.15, 0.75, 1.0, 1.0]) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  setSock(bsdf, 'Base Color', [0.01, 0.012, 0.016, 1.0]);
  setSock(bsdf, 'Roughness', 0.08);
  setSock(bsdf, 'Coat Weight', 0.8);
  setSock(bsdf, 'Emission Strength', strength);

  const img = tryLoadImage(`${V2_TEX}/${texFilename}`, 'sRGB');
  if (img) {
    const tex = nt.nodes.new('ShaderNodeTexImage');
    tex.image = img;
    nt.links.new(tex.outputs.get('Color'), bsdf.inputs.get('Emission Color'));
  } else {
    setSock(bsdf, 'Emission Color', fallbackColor);
  }
  nt.links.new(bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));
  return mat;
}

// Real Transparent Tinted Canopy Glass (lets pilot & interior cockpit glow show through!)
function makeCanopyGlassMat() {
  const mat = bpy.data.materials.new('CanopyGlassV2');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const mixSh = nt.nodes.new('ShaderNodeMixShader');
  const transp = nt.nodes.new('ShaderNodeBsdfTransparent');
  transp.inputs.get('Color').default_value = [0.68, 0.76, 0.82, 1.0];
  const glossy = nt.nodes.new('ShaderNodeBsdfGlossy');
  glossy.inputs.get('Color').default_value = [0.82, 0.90, 1.0, 1.0];
  glossy.inputs.get('Roughness').default_value = 0.04;

  const fres = nt.nodes.new('ShaderNodeFresnel');
  fres.inputs.get('IOR').default_value = 1.52;
  nt.links.new(fres.outputs.get('Fac'), mixSh.inputs.get('Fac'));
  nt.links.new(transp.outputs.get('BSDF'), mixSh.inputs[1]);
  nt.links.new(glossy.outputs.get('BSDF'), mixSh.inputs[2]);
  nt.links.new(mixSh.outputs.get('Shader'), out.inputs.get('Surface'));
  return mat;
}

// High-Density Tiny Capital Ship Viewport Constellations
function makeWindowConstellationMat(name, warmCol, coolCol, scale, density, strength) {
  const mat = bpy.data.materials.new(name);
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  setSock(bsdf, 'Base Color', [0.03, 0.036, 0.045, 1.0]);
  setSock(bsdf, 'Roughness', 0.22);
  setSock(bsdf, 'Metallic', 0.55);

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const mapping = nt.nodes.new('ShaderNodeMapping');
  mapping.inputs.get('Scale').default_value = [1.0, 1.0, 2.6];
  nt.links.new(tc.outputs.get('Object'), mapping.inputs.get('Vector'));

  const brick = nt.nodes.new('ShaderNodeTexBrick');
  brick.offset = 0.42;
  brick.inputs.get('Scale').default_value = scale;
  brick.inputs.get('Mortar Size').default_value = 0.24;
  brick.inputs.get('Mortar Smooth').default_value = 0.01;
  brick.inputs.get('Brick Width').default_value = 0.24;
  brick.inputs.get('Row Height').default_value = 0.14;
  brick.inputs.get('Color1').default_value = [1, 1, 1, 1];
  brick.inputs.get('Color2').default_value = [0.6, 0.6, 0.6, 1];
  brick.inputs.get('Mortar').default_value = [0, 0, 0, 1];
  nt.links.new(mapping.outputs.get('Vector'), brick.inputs.get('Vector'));

  const noise = nt.nodes.new('ShaderNodeTexNoise');
  noise.inputs.get('Scale').default_value = scale * 0.7;
  noise.inputs.get('Detail').default_value = 2.0;
  nt.links.new(mapping.outputs.get('Vector'), noise.inputs.get('Vector'));

  const ramp = nt.nodes.new('ShaderNodeValToRGB');
  ramp.color_ramp.elements[0].position = 1.0 - density;
  ramp.color_ramp.elements[0].color = [0, 0, 0, 1];
  ramp.color_ramp.elements[1].position = Math.min(0.99, 1.0 - density + 0.05);
  ramp.color_ramp.elements[1].color = [1, 1, 1, 1];
  nt.links.new(noise.outputs.get('Fac'), ramp.inputs.get('Fac'));

  const colMix = nt.nodes.new('ShaderNodeMix');
  colMix.data_type = 'RGBA';
  colMix.inputs.get('A').default_value = warmCol;
  colMix.inputs.get('B').default_value = coolCol;
  nt.links.new(noise.outputs.get('Fac'), colMix.inputs.get('Factor'));

  const mask = nt.nodes.new('ShaderNodeMath');
  mask.operation = 'MULTIPLY';
  nt.links.new(brick.outputs.get('Color'), mask.inputs[0]);
  nt.links.new(ramp.outputs.get('Color'), mask.inputs[1]);

  const str = nt.nodes.new('ShaderNodeMath');
  str.operation = 'MULTIPLY';
  str.inputs[1].default_value = strength;
  nt.links.new(mask.outputs.get('Value'), str.inputs[0]);

  nt.links.new(colMix.outputs.get('Result'), bsdf.inputs.get('Emission Color'));
  nt.links.new(str.outputs.get('Value'), bsdf.inputs.get('Emission Strength'));
  nt.links.new(bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));
  return mat;
}

export function createMaterialsV2() {
  return {
    // Primary Durasteel Armor Plating (4K Photographic Aztec + AO + Carbon Grime!)
    imperialHull: makePhotorealHullMat('V2_ImperialHull', {
      tint: [0.56, 0.60, 0.66, 1.0],
      uvScale: 0.55,
      metallic: 0.34,
      roughMin: 0.28,
      roughMax: 0.54,
      aoDist: 1.6,
      bumpStrength: 0.34,
    }),
    reaperHull: makePhotorealHullMat('V2_ReaperHull', {
      tint: [0.34, 0.39, 0.46, 1.0],
      uvScale: 0.28,
      metallic: 0.42,
      roughMin: 0.24,
      roughMax: 0.48,
      aoDist: 2.8,
      bumpStrength: 0.36,
    }),
    imperialDark: makePhotorealHullMat('V2_ImperialDark', {
      tint: [0.16, 0.18, 0.22, 1.0],
      uvScale: 0.95,
      metallic: 0.56,
      roughMin: 0.24,
      roughMax: 0.46,
      aoDist: 2.0,
      bumpStrength: 0.40,
    }),
    republicHull: makePhotorealHullMat('V2_RepublicHull', {
      tint: [0.68, 0.66, 0.61, 1.0],
      uvScale: 0.45,
      metallic: 0.24,
      roughMin: 0.30,
      roughMax: 0.58,
      aoDist: 2.0,
      bumpStrength: 0.30,
    }),
    xwingHull: makePhotorealHullMat('V2_XWingHull', {
      tint: [0.80, 0.77, 0.71, 1.0],
      uvScale: 1.8,
      grimeScale: 1.8,
      grimeDark: 0.52,
      metallic: 0.16,
      roughMin: 0.34,
      roughMax: 0.66,
      aoDist: 0.35,
      bumpStrength: 0.28,
    }),
    monCalHull: makePhotorealHullMat('V2_MonCalHull', {
      tint: [0.62, 0.58, 0.50, 1.0],
      uvScale: 0.65,
      metallic: 0.20,
      roughMin: 0.28,
      roughMax: 0.48,
      coat: 0.18,
      aoDist: 1.8,
      bumpStrength: 0.24,
    }),
    heatMetal: makeSimplePBR('V2_HeatBluedMetal', [0.14, 0.15, 0.19, 1.0], 0.85, 0.28, 0.2),
    republicRed: makeSimplePBR('V2_RepublicRed', [0.52, 0.045, 0.038, 1.0], 0.12, 0.48),
    bloodstripe181: makeSimplePBR('V2_Bloodstripe181', [0.46, 0.025, 0.025, 1.0], 0.16, 0.38),
    pilotOrange: makeSimplePBR('V2_PilotOrange', [0.76, 0.22, 0.03, 1.0], 0.05, 0.68),
    tieFrame: makeSimplePBR('V2_TIEFrame', [0.40, 0.46, 0.54, 1.0], 0.42, 0.34),
    tieSolar: makeSimplePBR('V2_TIESolar', [0.018, 0.024, 0.038, 1.0], 0.65, 0.12, 0.45),
    canopyGlass: makeCanopyGlassMat(),
    r2Blue: makeSimplePBR('V2_R2Blue', [0.04, 0.16, 0.56, 1.0], 0.68, 0.22, 0.3),
    chromeTrim: makeSimplePBR('V2_Chrome', [0.82, 0.84, 0.88, 1.0], 0.94, 0.14),

    // Windows & Thrusters
    windowsImperial: makeWindowConstellationMat('V2_WinImp', [1.0, 0.90, 0.68, 1.0], [0.72, 0.90, 1.0, 1.0], 5.5, 0.58, 16.0),
    windowsRepublic: makeWindowConstellationMat('V2_WinRep', [1.0, 0.82, 0.50, 1.0], [0.84, 0.94, 1.0, 1.0], 5.0, 0.62, 16.0),
    engineCyan: makeEmitMat('V2_EngineCyan', [0.36, 0.82, 1.0, 1.0], 26.0),
    engineCyanHalo: makeFeatheredPlasmaMat('V2_EngineCyanHalo', [0.22, 0.68, 1.0, 1.0], 10.0, 2.2),
    engineXWing: makeEmitMat('V2_EngineXWing', [1.0, 0.18, 0.28, 1.0], 32.0),
    engineXWingHalo: makeFeatheredPlasmaMat('V2_EngineXWingHalo', [1.0, 0.22, 0.36, 1.0], 14.0, 2.4),
    gravCollar: makeEmitMat('V2_GravCollar', [0.20, 0.62, 1.0, 1.0], 9.0),
    hangarGlow: makeEmitMat('V2_HangarGlow', [1.0, 0.74, 0.38, 1.0], 7.5),
    moltenHull: makeEmitMat('V2_MoltenHull', [1.0, 0.24, 0.025, 1.0], 26.0),

    // Optical Dual-Layer Laser & Ion Materials (razor white core + feathered colored sheath!)
    laserCoreWhite: makeEmitMat('V2_LaserCoreWhite', [1.0, 0.99, 0.95, 1.0], 38.0),
    laserGreenHalo: makeFeatheredPlasmaMat('V2_LaserGreenHalo', [0.06, 1.0, 0.12, 1.0], 24.0, 2.2),
    laserRedHalo: makeFeatheredPlasmaMat('V2_LaserRedHalo', [1.0, 0.06, 0.03, 1.0], 26.0, 2.2),
    ionBlueHalo: makeFeatheredPlasmaMat('V2_IonBlueHalo', [0.10, 0.58, 1.0, 1.0], 28.0, 2.2),
    blastWhite: makeEmitMat('V2_BlastWhite', [1.0, 0.88, 0.58, 1.0], 45.0),
    blastOrange: makeEmitMat('V2_BlastOrange', [1.0, 0.28, 0.03, 1.0], 24.0),

    // Textured UI Screens
    uiBridgeScreen: makeScreenUIMat('V2_UIBridgeScreen', 'ui_bridge_console.png', 3.8, [0.16, 0.78, 1.0, 1.0]),
    uiXWingTargeting: makeScreenUIMat('V2_UIXWingTargeting', 'ui_xwing_targeting.png', 4.2, [1.0, 0.32, 0.06, 1.0]),
  };
}
