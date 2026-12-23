// Planetary environment (Orinda + Clouds + Rayleigh Atmosphere + Orinda's Moon + Starfield + Lighting)
import bpy from 'bpy';
import { Vector, Euler } from 'mathutils';

function setSock(node, name, val) {
  const s = node.inputs.get(name);
  if (s) s.default_value = val;
}

// Primary sun direction vector (direction pointing FROM planet/scene TOWARD the star)
// Strong side-rim from upper-right-back: puts a dramatic day/night TERMINATOR across Orinda's left half,
// blazing cyan Rayleigh limb on the right/top curve, AND sculpted hard rim+key lighting across both fleets!
export const SUN_TO_DIR = [0.84, 0.24, 0.48];

function normalize3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function makeOrindaSurfaceMaterial(sunDir) {
  const D = bpy.data;
  const mat = D.materials.new('OrindaSurface');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  nt.links.new(bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const mapping = nt.nodes.new('ShaderNodeMapping');
  mapping.inputs.get('Scale').default_value = [2.4, 2.4, 2.4];
  mapping.inputs.get('Location').default_value = [1.7, -0.9, 0.4];
  nt.links.new(tc.outputs.get('Object'), mapping.inputs.get('Vector'));

  // Domain-warped 3D tectonic continent noise (100% original alien landmasses — zero Earth!)
  const warpNoise = nt.nodes.new('ShaderNodeTexNoise');
  warpNoise.inputs.get('Scale').default_value = 1.65;
  warpNoise.inputs.get('Detail').default_value = 7.0;
  warpNoise.inputs.get('Roughness').default_value = 0.58;
  nt.links.new(mapping.outputs.get('Vector'), warpNoise.inputs.get('Vector'));

  const warpMix = nt.nodes.new('ShaderNodeMix');
  warpMix.data_type = 'VECTOR';
  warpMix.inputs.get('Factor').default_value = 0.38;
  nt.links.new(mapping.outputs.get('Vector'), warpMix.inputs.get('A'));
  nt.links.new(warpNoise.outputs.get('Color'), warpMix.inputs.get('B'));

  const contNoise = nt.nodes.new('ShaderNodeTexNoise');
  contNoise.inputs.get('Scale').default_value = 2.15;
  contNoise.inputs.get('Detail').default_value = 14.0;
  contNoise.inputs.get('Roughness').default_value = 0.62;
  contNoise.inputs.get('Distortion').default_value = 0.35;
  nt.links.new(warpMix.outputs.get('Result'), contNoise.inputs.get('Vector'));

  // High-frequency mountain ridge detail
  const ridgeNoise = nt.nodes.new('ShaderNodeTexNoise');
  ridgeNoise.noise_type = 'RIDGED_MULTIFRACTAL';
  ridgeNoise.inputs.get('Scale').default_value = 8.5;
  ridgeNoise.inputs.get('Detail').default_value = 10.0;
  ridgeNoise.inputs.get('Roughness').default_value = 0.55;
  nt.links.new(warpMix.outputs.get('Result'), ridgeNoise.inputs.get('Vector'));

  // Biome elevation ColorRamp: deep ocean -> teal coastal shelf -> dark forest -> ochre highlands -> basalt/snow peaks
  const biomeRamp = nt.nodes.new('ShaderNodeValToRGB');
  const cr = biomeRamp.color_ramp;
  cr.interpolation = 'LINEAR';
  cr.elements[0].position = 0.0;
  cr.elements[0].color = [0.006, 0.022, 0.068, 1.0]; // deep abyssal sapphire ocean
  cr.elements[1].position = 0.46;
  cr.elements[1].color = [0.012, 0.055, 0.135, 1.0]; // Prussian ocean
  const e2 = cr.elements.new(0.505);
  e2.color = [0.024, 0.14, 0.21, 1.0]; // coastal teal shallows
  const e3 = cr.elements.new(0.525);
  e3.color = [0.042, 0.095, 0.068, 1.0]; // dark coastal pine-slate
  const e4 = cr.elements.new(0.60);
  e4.color = [0.11, 0.14, 0.075, 1.0]; // temperate olive highlands
  const e5 = cr.elements.new(0.70);
  e5.color = [0.24, 0.17, 0.10, 1.0]; // weathered ochre mountain ranges
  const e6 = cr.elements.new(0.79);
  e6.color = [0.18, 0.16, 0.15, 1.0]; // dark basalt alpine peaks
  const e7 = cr.elements.new(0.87);
  e7.color = [0.68, 0.72, 0.78, 1.0]; // snow-capped tectonic ridges
  nt.links.new(contNoise.outputs.get('Fac'), biomeRamp.inputs.get('Fac'));
  nt.links.new(biomeRamp.outputs.get('Color'), bsdf.inputs.get('Base Color'));

  // Land vs Ocean roughness mask (oceans glossy ~0.16 for subtle sun glint; continents matte ~0.82)
  const roughRamp = nt.nodes.new('ShaderNodeValToRGB');
  roughRamp.color_ramp.elements[0].position = 0.50;
  roughRamp.color_ramp.elements[0].color = [0.16, 0.16, 0.16, 1.0];
  roughRamp.color_ramp.elements[1].position = 0.53;
  roughRamp.color_ramp.elements[1].color = [0.84, 0.84, 0.84, 1.0];
  nt.links.new(contNoise.outputs.get('Fac'), roughRamp.inputs.get('Fac'));
  nt.links.new(roughRamp.outputs.get('Color'), bsdf.inputs.get('Roughness'));

  setSock(bsdf, 'Specular IOR Level', 0.48);

  // Land elevation bump (oceans flat, continents jagged)
  const landMask = nt.nodes.new('ShaderNodeValToRGB');
  landMask.color_ramp.elements[0].position = 0.51;
  landMask.color_ramp.elements[0].color = [0, 0, 0, 1];
  landMask.color_ramp.elements[1].position = 0.55;
  landMask.color_ramp.elements[1].color = [1, 1, 1, 1];
  nt.links.new(contNoise.outputs.get('Fac'), landMask.inputs.get('Fac'));

  const bumpMul = nt.nodes.new('ShaderNodeMath');
  bumpMul.operation = 'MULTIPLY';
  nt.links.new(landMask.outputs.get('Color'), bumpMul.inputs[0]);
  nt.links.new(ridgeNoise.outputs.get('Fac'), bumpMul.inputs[1]);

  const bump = nt.nodes.new('ShaderNodeBump');
  bump.inputs.get('Strength').default_value = 0.42;
  bump.inputs.get('Distance').default_value = 2.0;
  nt.links.new(bumpMul.outputs.get('Value'), bump.inputs.get('Height'));
  nt.links.new(bump.outputs.get('Normal'), bsdf.inputs.get('Normal'));

  // --- Subtle Warm Amber City Lights on Orinda's Nightside Continents! ---
  const geom = nt.nodes.new('ShaderNodeNewGeometry');
  const dotSun = nt.nodes.new('ShaderNodeVectorMath');
  dotSun.operation = 'DOT_PRODUCT';
  dotSun.inputs[1].default_value = sunDir;
  nt.links.new(geom.outputs.get('Normal'), dotSun.inputs[0]);

  // Nightside mask: 1 where normal points away from sun (dot < -0.05)
  const nightRamp = nt.nodes.new('ShaderNodeValToRGB');
  nightRamp.color_ramp.elements[0].position = 0.0;
  nightRamp.color_ramp.elements[0].color = [1, 1, 1, 1];
  nightRamp.color_ramp.elements[1].position = 0.08;
  nightRamp.color_ramp.elements[1].color = [0, 0, 0, 1];
  const mapNeg = nt.nodes.new('ShaderNodeMath');
  mapNeg.operation = 'ADD';
  mapNeg.inputs[1].default_value = 0.14;
  nt.links.new(dotSun.outputs.get('Value'), mapNeg.inputs[0]);
  nt.links.new(mapNeg.outputs.get('Value'), nightRamp.inputs.get('Fac'));

  // Coastal city-cluster Voronoi pinpoints
  const cityVor = nt.nodes.new('ShaderNodeTexVoronoi');
  cityVor.inputs.get('Scale').default_value = 55.0;
  nt.links.new(mapping.outputs.get('Vector'), cityVor.inputs.get('Vector'));

  const cityDots = nt.nodes.new('ShaderNodeValToRGB');
  cityDots.color_ramp.elements[0].position = 0.0;
  cityDots.color_ramp.elements[0].color = [1, 1, 1, 1];
  cityDots.color_ramp.elements[1].position = 0.14;
  cityDots.color_ramp.elements[1].color = [0, 0, 0, 1];
  nt.links.new(cityVor.outputs.get('Distance'), cityDots.inputs.get('Fac'));

  // Cluster mask so cities appear in regional urban hubs, not uniformly everywhere
  const hubNoise = nt.nodes.new('ShaderNodeTexNoise');
  hubNoise.inputs.get('Scale').default_value = 7.5;
  hubNoise.inputs.get('Detail').default_value = 5.0;
  nt.links.new(mapping.outputs.get('Vector'), hubNoise.inputs.get('Vector'));
  const hubMask = nt.nodes.new('ShaderNodeValToRGB');
  hubMask.color_ramp.elements[0].position = 0.62;
  hubMask.color_ramp.elements[0].color = [0, 0, 0, 1];
  hubMask.color_ramp.elements[1].position = 0.74;
  hubMask.color_ramp.elements[1].color = [1, 1, 1, 1];
  nt.links.new(hubNoise.outputs.get('Fac'), hubMask.inputs.get('Fac'));

  const cMul1 = nt.nodes.new('ShaderNodeMath');
  cMul1.operation = 'MULTIPLY';
  nt.links.new(landMask.outputs.get('Color'), cMul1.inputs[0]);
  nt.links.new(nightRamp.outputs.get('Color'), cMul1.inputs[1]);

  const cMul2 = nt.nodes.new('ShaderNodeMath');
  cMul2.operation = 'MULTIPLY';
  nt.links.new(cMul1.outputs.get('Value'), cMul2.inputs[0]);
  nt.links.new(hubMask.outputs.get('Color'), cMul2.inputs[1]);

  const cMul3 = nt.nodes.new('ShaderNodeMath');
  cMul3.operation = 'MULTIPLY';
  nt.links.new(cMul2.outputs.get('Value'), cMul3.inputs[0]);
  nt.links.new(cityDots.outputs.get('Color'), cMul3.inputs[1]);

  const cityStr = nt.nodes.new('ShaderNodeMath');
  cityStr.operation = 'MULTIPLY';
  cityStr.inputs[1].default_value = 5.5;
  nt.links.new(cMul3.outputs.get('Value'), cityStr.inputs[0]);

  setSock(bsdf, 'Emission Color', [1.0, 0.70, 0.32, 1.0]);
  nt.links.new(cityStr.outputs.get('Value'), bsdf.inputs.get('Emission Strength'));

  return mat;
}

function makeOrindaCloudMaterial(cloudTexPath) {
  const D = bpy.data;
  const mat = D.materials.new('OrindaClouds');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const mixSh = nt.nodes.new('ShaderNodeMixShader');
  const transp = nt.nodes.new('ShaderNodeBsdfTransparent');
  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  setSock(bsdf, 'Base Color', [0.76, 0.83, 0.92, 1.0]);
  setSock(bsdf, 'Roughness', 0.90);
  setSock(bsdf, 'Specular IOR Level', 0.10);

  const img = D.images.load(cloudTexPath, { check_existing: true });
  img.colorspace_settings.name = 'Non-Color';
  const tex = nt.nodes.new('ShaderNodeTexImage');
  tex.image = img;

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const mapping = nt.nodes.new('ShaderNodeMapping');
  mapping.inputs.get('Scale').default_value = [1.0, 1.0, 1.0];
  nt.links.new(tc.outputs.get('UV'), mapping.inputs.get('Vector'));
  nt.links.new(mapping.outputs.get('Vector'), tex.inputs.get('Vector'));

  // Refined cloud density contrast (40% swirling cyclonic storm bands so Orinda's deep sapphire oceans & continents shine clearly!)
  const ramp = nt.nodes.new('ShaderNodeValToRGB');
  ramp.color_ramp.elements[0].position = 0.42;
  ramp.color_ramp.elements[0].color = [0.0, 0.0, 0.0, 1.0];
  ramp.color_ramp.elements[1].position = 0.88;
  ramp.color_ramp.elements[1].color = [0.82, 0.82, 0.82, 1.0];
  nt.links.new(tex.outputs.get('Color'), ramp.inputs.get('Fac'));

  // Subtle bump on thick storm fronts
  const bump = nt.nodes.new('ShaderNodeBump');
  bump.inputs.get('Strength').default_value = 0.15;
  bump.inputs.get('Distance').default_value = 1.0;
  nt.links.new(tex.outputs.get('Color'), bump.inputs.get('Height'));
  nt.links.new(bump.outputs.get('Normal'), bsdf.inputs.get('Normal'));

  nt.links.new(ramp.outputs.get('Color'), mixSh.inputs.get('Fac'));
  nt.links.new(transp.outputs.get('BSDF'), mixSh.inputs[1]);
  nt.links.new(bsdf.outputs.get('BSDF'), mixSh.inputs[2]);
  nt.links.new(mixSh.outputs.get('Shader'), out.inputs.get('Surface'));
  return mat;
}

function makeOrindaAtmosphereMaterial(sunDir) {
  const D = bpy.data;
  const mat = D.materials.new('OrindaAtmosphere');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const addSh = nt.nodes.new('ShaderNodeAddShader');
  const transp = nt.nodes.new('ShaderNodeBsdfTransparent');
  const em = nt.nodes.new('ShaderNodeEmission');

  // Sun-angle Rayleigh modulation: glowing electric azure-cyan on sunlit limb, twilight indigo at terminator, 0 on deep nightside
  const geom = nt.nodes.new('ShaderNodeNewGeometry');
  const dotSun = nt.nodes.new('ShaderNodeVectorMath');
  dotSun.operation = 'DOT_PRODUCT';
  dotSun.inputs[1].default_value = sunDir;
  nt.links.new(geom.outputs.get('Normal'), dotSun.inputs[0]);

  // Remap dot from [-0.20, 0.65] -> [0, 1]
  const mapRange = nt.nodes.new('ShaderNodeMapRange');
  mapRange.clamp = true;
  mapRange.inputs.get('From Min').default_value = -0.18;
  mapRange.inputs.get('From Max').default_value = 0.55;
  mapRange.inputs.get('To Min').default_value = 0.0;
  mapRange.inputs.get('To Max').default_value = 1.0;
  nt.links.new(dotSun.outputs.get('Value'), mapRange.inputs.get('Value'));

  // Color shifts from deep twilight royal-blue near terminator to luminous ice-cyan on sunlit limb!
  const atmoColor = nt.nodes.new('ShaderNodeValToRGB');
  atmoColor.color_ramp.elements[0].position = 0.0;
  atmoColor.color_ramp.elements[0].color = [0.05, 0.14, 0.45, 1.0];
  const mid = atmoColor.color_ramp.elements.new(0.35);
  mid.color = [0.10, 0.46, 0.96, 1.0];
  atmoColor.color_ramp.elements[2].position = 1.0;
  atmoColor.color_ramp.elements[2].color = [0.36, 0.78, 1.0, 1.0];
  nt.links.new(mapRange.outputs.get('Result'), atmoColor.inputs.get('Fac'));

  // Grazing Fresnel limb profile: peaks intensely right at the planetary horizon curve!
  const lw = nt.nodes.new('ShaderNodeLayerWeight');
  lw.inputs.get('Blend').default_value = 0.28;
  const fresPow = nt.nodes.new('ShaderNodeMath');
  fresPow.operation = 'POWER';
  fresPow.inputs[1].default_value = 3.6;
  nt.links.new(lw.outputs.get('Facing'), fresPow.inputs[0]);

  // Soft outer rim taper so outer sphere edge never looks like a hard razor line!
  const edgeFade = nt.nodes.new('ShaderNodeValToRGB');
  edgeFade.color_ramp.elements[0].position = 0.0;
  edgeFade.color_ramp.elements[0].color = [0.0, 0.0, 0.0, 1.0];
  const peak = edgeFade.color_ramp.elements.new(0.76);
  peak.color = [1.0, 1.0, 1.0, 1.0];
  edgeFade.color_ramp.elements[2].position = 0.985;
  edgeFade.color_ramp.elements[2].color = [0.05, 0.05, 0.05, 1.0];
  nt.links.new(lw.outputs.get('Facing'), edgeFade.inputs.get('Fac'));

  const m1 = nt.nodes.new('ShaderNodeMath');
  m1.operation = 'MULTIPLY';
  nt.links.new(fresPow.outputs.get('Value'), m1.inputs[0]);
  nt.links.new(edgeFade.outputs.get('Color'), m1.inputs[1]);

  const m2 = nt.nodes.new('ShaderNodeMath');
  m2.operation = 'MULTIPLY';
  nt.links.new(m1.outputs.get('Value'), m2.inputs[0]);
  nt.links.new(mapRange.outputs.get('Result'), m2.inputs[1]);

  const strengthMul = nt.nodes.new('ShaderNodeMath');
  strengthMul.operation = 'MULTIPLY';
  strengthMul.inputs[1].default_value = 4.4;
  nt.links.new(m2.outputs.get('Value'), strengthMul.inputs[0]);

  nt.links.new(atmoColor.outputs.get('Color'), em.inputs.get('Color'));
  nt.links.new(strengthMul.outputs.get('Value'), em.inputs.get('Strength'));

  nt.links.new(transp.outputs.get('BSDF'), addSh.inputs[0]);
  nt.links.new(em.outputs.get('Emission'), addSh.inputs[1]);
  nt.links.new(addSh.outputs.get('Shader'), out.inputs.get('Surface'));
  return mat;
}

function makeMoonMaterial() {
  const D = bpy.data;
  const mat = D.materials.new('OrindaMoonMat');
  mat.use_nodes = true;
  const nt = mat.node_tree;
  nt.nodes.clear();

  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled');
  nt.links.new(bsdf.outputs.get('BSDF'), out.inputs.get('Surface'));

  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const noise = nt.nodes.new('ShaderNodeTexNoise');
  noise.inputs.get('Scale').default_value = 3.2;
  noise.inputs.get('Detail').default_value = 14.0;
  noise.inputs.get('Roughness').default_value = 0.65;
  nt.links.new(tc.outputs.get('Object'), noise.inputs.get('Vector'));

  // Large lunar impact basins + medium craters (visible from orbit!)
  const cratersBig = nt.nodes.new('ShaderNodeTexVoronoi');
  cratersBig.inputs.get('Scale').default_value = 4.2;
  nt.links.new(tc.outputs.get('Object'), cratersBig.inputs.get('Vector'));

  const cratersMed = nt.nodes.new('ShaderNodeTexVoronoi');
  cratersMed.inputs.get('Scale').default_value = 11.0;
  nt.links.new(tc.outputs.get('Object'), cratersMed.inputs.get('Vector'));

  // Crater bowl profile for both albedo contrast & bump relief
  const cRamp = nt.nodes.new('ShaderNodeValToRGB');
  cRamp.color_ramp.elements[0].position = 0.14;
  cRamp.color_ramp.elements[0].color = [0.22, 0.22, 0.24, 1.0];
  const cRim = cRamp.color_ramp.elements.new(0.32);
  cRim.color = [0.85, 0.84, 0.82, 1.0];
  cRamp.color_ramp.elements[2].position = 0.48;
  cRamp.color_ramp.elements[2].color = [0.55, 0.55, 0.56, 1.0];
  nt.links.new(cratersBig.outputs.get('Distance'), cRamp.inputs.get('Fac'));

  // High-contrast lunar mare basins vs bright dusty highlands
  const mareRamp = nt.nodes.new('ShaderNodeValToRGB');
  mareRamp.color_ramp.elements[0].position = 0.36;
  mareRamp.color_ramp.elements[0].color = [0.06, 0.07, 0.09, 1.0];
  mareRamp.color_ramp.elements[1].position = 0.64;
  mareRamp.color_ramp.elements[1].color = [0.58, 0.56, 0.52, 1.0];
  nt.links.new(noise.outputs.get('Fac'), mareRamp.inputs.get('Fac'));

  const albedoMix = nt.nodes.new('ShaderNodeMix');
  albedoMix.data_type = 'RGBA';
  albedoMix.blend_type = 'MULTIPLY';
  albedoMix.inputs.get('Factor').default_value = 0.55;
  nt.links.new(mareRamp.outputs.get('Color'), albedoMix.inputs.get('A'));
  nt.links.new(cRamp.outputs.get('Color'), albedoMix.inputs.get('B'));
  nt.links.new(albedoMix.outputs.get('Result'), bsdf.inputs.get('Base Color'));

  setSock(bsdf, 'Roughness', 0.94);
  setSock(bsdf, 'Specular IOR Level', 0.08);

  const cMix = nt.nodes.new('ShaderNodeMath');
  cMix.operation = 'MULTIPLY';
  nt.links.new(cRamp.outputs.get('Color'), cMix.inputs[0]);
  nt.links.new(cratersMed.outputs.get('Distance'), cMix.inputs[1]);

  const bump = nt.nodes.new('ShaderNodeBump');
  bump.inputs.get('Strength').default_value = 0.95;
  bump.inputs.get('Distance').default_value = 8.0;
  nt.links.new(cMix.outputs.get('Value'), bump.inputs.get('Height'));
  nt.links.new(bump.outputs.get('Normal'), bsdf.inputs.get('Normal'));
  return mat;
}

export function buildEnvironment(collection, textureDir) {
  const D = bpy.data;
  const C = bpy.context;
  const sunDir = normalize3(SUN_TO_DIR);

  // --- 1. Deep-Space World Skybox: Sakuga Subtle Cosmic Dust + Razor-Sharp Infinite-Res 3D Procedural Starfield! ---
  const world = C.scene.world || D.worlds.new('OrindaSpaceWorld');
  C.scene.world = world;
  world.use_nodes = true;
  const wnt = world.node_tree;
  wnt.nodes.clear();

  const wOut = wnt.nodes.new('ShaderNodeOutputWorld');
  const bg = wnt.nodes.new('ShaderNodeBackground');
  const envTex = wnt.nodes.new('ShaderNodeTexEnvironment');
  const starImg = D.images.load(textureDir + '/space_starfield.jpg', { check_existing: true });
  envTex.image = starImg;

  const wtc = wnt.nodes.new('ShaderNodeTexCoord');
  const wmap = wnt.nodes.new('ShaderNodeMapping');
  wmap.inputs.get('Rotation').default_value = [0.18, -0.10, -0.45];
  wnt.links.new(wtc.outputs.get('Generated'), wmap.inputs.get('Vector'));
  wnt.links.new(wmap.outputs.get('Vector'), envTex.inputs.get('Vector'));

  // Clamp bright blurry JPEG stars out of the skybox so ONLY its subtle deep galactic dust lane remains!
  const dustClamp = wnt.nodes.new('ShaderNodeRGBCurve');
  const dustMul = wnt.nodes.new('ShaderNodeMix');
  dustMul.data_type = 'RGBA';
  dustMul.blend_type = 'MULTIPLY';
  dustMul.inputs.get('Factor').default_value = 1.0;
  dustMul.inputs.get('B').default_value = [0.22, 0.24, 0.30, 1.0];
  wnt.links.new(envTex.outputs.get('Color'), dustMul.inputs.get('A'));

  // Layer 1: Razor-sharp tiny pinpoint stars (dense field, infinite resolution!)
  const starVor1 = wnt.nodes.new('ShaderNodeTexVoronoi');
  starVor1.inputs.get('Scale').default_value = 320.0;
  wnt.links.new(wtc.outputs.get('Generated'), starVor1.inputs.get('Vector'));
  const starMask1 = wnt.nodes.new('ShaderNodeValToRGB');
  starMask1.color_ramp.elements[0].position = 0.0;
  starMask1.color_ramp.elements[0].color = [1.0, 1.0, 1.0, 1.0];
  starMask1.color_ramp.elements[1].position = 0.042;
  starMask1.color_ramp.elements[1].color = [0.0, 0.0, 0.0, 1.0];
  wnt.links.new(starVor1.outputs.get('Distance'), starMask1.inputs.get('Fac'));

  // Star spectral color variation (ice-blue, pure white, pale gold)
  const starHue = wnt.nodes.new('ShaderNodeValToRGB');
  starHue.color_ramp.elements[0].position = 0.15;
  starHue.color_ramp.elements[0].color = [0.68, 0.84, 1.0, 1.0];
  const shMid = starHue.color_ramp.elements.new(0.55);
  shMid.color = [1.0, 1.0, 1.0, 1.0];
  starHue.color_ramp.elements[2].position = 0.88;
  starHue.color_ramp.elements[2].color = [1.0, 0.86, 0.65, 1.0];
  wnt.links.new(starVor1.outputs.get('Color'), starHue.inputs.get('Fac'));

  const stars1Col = wnt.nodes.new('ShaderNodeMix');
  stars1Col.data_type = 'RGBA';
  stars1Col.blend_type = 'MULTIPLY';
  stars1Col.inputs.get('Factor').default_value = 1.0;
  wnt.links.new(starMask1.outputs.get('Color'), stars1Col.inputs.get('A'));
  wnt.links.new(starHue.outputs.get('Color'), stars1Col.inputs.get('B'));

  // Layer 2: Sparser brighter hero stars
  const starVor2 = wnt.nodes.new('ShaderNodeTexVoronoi');
  starVor2.inputs.get('Scale').default_value = 135.0;
  wnt.links.new(wtc.outputs.get('Generated'), starVor2.inputs.get('Vector'));
  const starMask2 = wnt.nodes.new('ShaderNodeValToRGB');
  starMask2.color_ramp.elements[0].position = 0.0;
  starMask2.color_ramp.elements[0].color = [2.4, 2.4, 2.5, 1.0];
  starMask2.color_ramp.elements[1].position = 0.032;
  starMask2.color_ramp.elements[1].color = [0.0, 0.0, 0.0, 1.0];
  wnt.links.new(starVor2.outputs.get('Distance'), starMask2.inputs.get('Fac'));

  const addStars = wnt.nodes.new('ShaderNodeMix');
  addStars.data_type = 'RGBA';
  addStars.blend_type = 'ADD';
  addStars.inputs.get('Factor').default_value = 1.0;
  wnt.links.new(stars1Col.outputs.get('Result'), addStars.inputs.get('A'));
  wnt.links.new(starMask2.outputs.get('Color'), addStars.inputs.get('B'));

  const skyFinal = wnt.nodes.new('ShaderNodeMix');
  skyFinal.data_type = 'RGBA';
  skyFinal.blend_type = 'ADD';
  skyFinal.inputs.get('Factor').default_value = 1.0;
  wnt.links.new(dustMul.outputs.get('Result'), skyFinal.inputs.get('A'));
  wnt.links.new(addStars.outputs.get('Result'), skyFinal.inputs.get('B'));

  // Keep camera-visible stars crisp while keeping diffuse ambient fill very low (0.04) so space shadows stay razor-dramatic!
  const lp = wnt.nodes.new('ShaderNodeLightPath');
  const bgAmbient = wnt.nodes.new('ShaderNodeBackground');
  bgAmbient.inputs.get('Color').default_value = [0.008, 0.014, 0.028, 1.0];
  bgAmbient.inputs.get('Strength').default_value = 0.05;

  bg.inputs.get('Strength').default_value = 1.25;
  wnt.links.new(skyFinal.outputs.get('Result'), bg.inputs.get('Color'));

  const mixBg = wnt.nodes.new('ShaderNodeMixShader');
  wnt.links.new(lp.outputs.get('Is Camera Ray'), mixBg.inputs.get('Fac'));
  wnt.links.new(bgAmbient.outputs.get('Background'), mixBg.inputs[1]);
  wnt.links.new(bg.outputs.get('Background'), mixBg.inputs[2]);
  wnt.links.new(mixBg.outputs.get('Shader'), wOut.inputs.get('Surface'));

  // --- 2. Orinda Planet + Cloud Shell + Atmospheric Scattering Limb ---
  // Positioned lower & shifted slightly right so Orinda's dramatic sunlit crescent limb owns the lower third
  // while leaving deep star-studded space behind Reaper, Dominion, Interdictor #1, and Endurance!
  const planetCenter = [240, 2250, -2880];
  const planetR = 2580;

  bpy.ops.mesh.primitive_uv_sphere_add({ segments: 128, ring_count: 64, radius: planetR, location: planetCenter });
  const planet = C.active_object;
  planet.name = 'Orinda_Planet';
  planet.rotation_euler = [0.42, 0.25, 1.12];
  planet.data.shade_smooth();
  planet.data.materials.append(makeOrindaSurfaceMaterial(sunDir));
  collection.objects.link(planet);
  if (C.scene.collection.objects.get(planet.name)) C.scene.collection.objects.unlink(planet);

  // Cloud shell elevated slightly above surface so storm fronts cast real shadows!
  bpy.ops.mesh.primitive_uv_sphere_add({ segments: 128, ring_count: 64, radius: planetR + 14, location: planetCenter });
  const clouds = C.active_object;
  clouds.name = 'Orinda_Clouds';
  clouds.rotation_euler = [0.22, -0.14, 1.15];
  clouds.data.shade_smooth();
  clouds.data.materials.append(makeOrindaCloudMaterial(textureDir + '/orinda_clouds.jpg'));
  collection.objects.link(clouds);
  if (C.scene.collection.objects.get(clouds.name)) C.scene.collection.objects.unlink(clouds);

  // Outer Rayleigh/Fresnel Atmospheric Scattering Halo!
  bpy.ops.mesh.primitive_uv_sphere_add({ segments: 128, ring_count: 64, radius: planetR + 74, location: planetCenter });
  const atmo = C.active_object;
  atmo.name = 'Orinda_Atmosphere';
  atmo.data.shade_smooth();
  atmo.data.materials.append(makeOrindaAtmosphereMaterial(sunDir));
  atmo.visible_shadow = false;
  collection.objects.link(atmo);
  if (C.scene.collection.objects.get(atmo.name)) C.scene.collection.objects.unlink(atmo);

  // --- 3. Orinda's Moon (crisp cratered crescent hanging cleanly inside upper-right sky!) ---
  const moonCenter = [1120, 4200, 380];
  bpy.ops.mesh.primitive_uv_sphere_add({ segments: 64, ring_count: 32, radius: 155, location: moonCenter });
  const moon = C.active_object;
  moon.name = 'Orinda_Moon';
  moon.data.shade_smooth();
  moon.data.materials.append(makeMoonMaterial());
  collection.objects.link(moon);
  if (C.scene.collection.objects.get(moon.name)) C.scene.collection.objects.unlink(moon);

  // --- 4. Cinematic ILM Lighting Rig ---
  // Key Sun (Orinda's Star) — crisp hard space shadows
  const sunData = D.lights.new('Orinda_Star_Sun', 'SUN');
  sunData.energy = 4.6;
  sunData.color = [1.0, 0.96, 0.90];
  sunData.angle = 0.008; // ~0.46 deg razor-crisp space shadows
  const sunObj = D.objects.new('Orinda_Star_Sun', sunData);
  const negSun = Vector([-sunDir[0], -sunDir[1], -sunDir[2]]);
  sunObj.rotation_euler = negSun.to_track_quat('-Z', 'Y').to_euler();
  collection.objects.link(sunObj);

  // Cool Blue Planetary Albedo Bounce Light from Orinda below-right!
  const bounceData = D.lights.new('Orinda_Planet_Bounce', 'AREA');
  bounceData.energy = 68000.0;
  bounceData.color = [0.18, 0.52, 1.0];
  bounceData.shape = 'DISK';
  bounceData.size = 320.0;
  const bounceObj = D.objects.new('Orinda_Planet_Bounce', bounceData);
  bounceObj.location = [160, 120, -240];
  bounceObj.rotation_euler = Vector([0, 40, 15]).sub(bounceObj.location).to_track_quat('-Z', 'Y').to_euler();
  collection.objects.link(bounceObj);

  // Subtle Cold Steel-Blue Back-Left Rim Light to separate Reaper's dark armor & foreground X-wings from void
  const rimData = D.lights.new('Space_Rim_Sun', 'SUN');
  rimData.energy = 0.55;
  rimData.color = [0.55, 0.72, 1.0];
  rimData.angle = 0.035;
  const rimObj = D.objects.new('Space_Rim_Sun', rimData);
  rimObj.rotation_euler = Vector([0.65, -0.55, -0.45]).to_track_quat('-Z', 'Y').to_euler();
  collection.objects.link(rimObj);

  return { planet, clouds, atmo, moon, sunObj, bounceObj, rimObj };
}
