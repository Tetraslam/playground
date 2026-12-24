import bpy from 'bpy';
import { Vector } from 'mathutils';

export const SUN_TO_DIR = [0.84, 0.24, 0.48];
const sun = SUN_TO_DIR.map((x) => x / Math.hypot(...SUN_TO_DIR));
const root = '/home/tetraslam/Programming/playground/toys/battle-of-orinda';
const planetCenter = [240, 2250, -2880];
const moonCenter = [1120, 4200, 380];

// Graph expressions return output sockets. Constants are assigned directly.
function graph(name, world = false) {
  const owner = (world ? bpy.data.worlds : bpy.data.materials).new(name);
  owner.use_nodes = true;
  const tree = owner.node_tree;
  tree.nodes.clear();
  function node(type, inputs = {}, properties = {}) {
    const n = tree.nodes.new('ShaderNode' + type);
    for (const [key, value] of Object.entries(properties)) n[key] = value;
    for (const [key, value] of Object.entries(inputs)) {
      const socket = /^\d+$/.test(key) ? n.inputs[Number(key)] : n.inputs.get(key);
      if (typeof value === 'number' || Array.isArray(value)) socket.default_value = value;
      else tree.links.new(value, socket);
    }
    return n.outputs;
  }
  const math = (operation, ...args) => node('Math', args, { operation })[0];
  const vec = (operation, ...args) => node('VectorMath', args, { operation })[0];
  const mul = (...args) => args.reduce((a, b) => math('MULTIPLY', a, b));
  const dot = (a, b) => node('VectorMath', [a, b], { operation: 'DOT_PRODUCT' }).get('Value');
  const scale = (v, s) => node('VectorMath', { 0: v, Scale: s }, { operation: 'SCALE' })[0];
  const fade = (Value, a, b) =>
    node(
      'MapRange',
      { Value, 'From Min': a, 'From Max': b },
      { clamp: true, interpolation_type: 'SMOOTHSTEP' },
    )[0];
  function ramp(Fac, stops) {
    const out = node('ValToRGB', { Fac });
    const cr = out[0].node.color_ramp;
    stops.forEach(([position, c], i) => {
      const e =
        i === 0 ? cr.elements[0] : i === stops.length - 1 ? cr.elements[i] : cr.elements.new(position);
      e.position = position;
      e.color = typeof c === 'number' ? [c, c, c, 1] : [...c, 1];
    });
    return out[0];
  }
  function texture(path, env = false, inputs = {}) {
    const image = bpy.data.images.load(path, { check_existing: true });
    if (!env) image.colorspace_settings.name = 'Non-Color';
    return node(env ? 'TexEnvironment' : 'TexImage', inputs, { image })[0];
  }
  function finish(Surface) {
    node(world ? 'OutputWorld' : 'OutputMaterial', { Surface });
    return owner;
  }
  const geom = world ? null : node('NewGeometry');
  const daylight = world ? null : dot(geom.get('Normal'), sun);
  const noise = (Vector, Scale, Detail, Roughness = 0.55, noise_type = 'FBM') =>
    node('TexNoise', { Vector, Scale, Detail, Roughness }, { noise_type });
  const bump = (Height, Strength, Distance) => node('Bump', { Height, Strength, Distance })[0];
  return { node, math, vec, mul, dot, scale, fade, ramp, texture, finish, geom, daylight, noise, bump };
}

function surface() {
  const { node, math, vec, mul, scale, fade, ramp, finish, daylight, noise, bump } =
    graph('Orinda | tidal shelves');
  const p = node('TexCoord').get('Generated');
  const warp = vec('ADD', p, scale(noise(p, 6, 7)[1], 0.125));
  const height = noise(warp, 9, 13, 0.61)[0];
  const land = fade(height, 0.509, 0.515);
  const ridge = noise(warp, 48, 9, 0.54, 'RIDGED_MULTIFRACTAL')[0];
  const alps = mul(ridge, fade(height, 0.515, 0.625));
  const biome = ramp(math('ADD', height, mul(alps, 0.139)), [
    [0, [0.002, 0.009, 0.038]],
    [0.462, [0.006, 0.025, 0.119]],
    [0.495, [0.013, 0.054, 0.153]],
    [0.508, [0.029, 0.122, 0.226]],
    [0.513, [0.017, 0.048, 0.062]],
    [0.56, [0.034, 0.069, 0.088]],
    [0.624, [0.124, 0.115, 0.092]],
    [0.691, [0.095, 0.107, 0.119]],
    [0.738, [0.65, 0.72, 0.8]],
  ]);
  const coast = mul(land, fade(height, 0.543, 0.519));
  const districts = fade(noise(p, 39, 5)[0], 0.51, 0.632);
  const windows = node('TexVoronoi', { Vector: p, Scale: 880 }).get('Distance');
  const cities = mul(coast, districts, fade(daylight, 0, -0.085), fade(windows, 0.275, 0), 4);
  const lit = fade(daylight, -0.055, 0.09);
  return finish(
    node('BsdfPrincipled', {
      'Base Color': scale(biome, lit),
      Roughness: math('ADD', 0.14, mul(0.68, land)),
      'Specular IOR Level': mul(0.022, lit),
      Normal: bump(alps, 0.5, 2.3),
      'Emission Color': [1, 0.56, 0.21, 1],
      'Emission Strength': cities,
    })[0],
  );
}

function storms(dir) {
  const { node, texture, vec, math, mul, scale, fade, ramp, finish, daylight, bump, noise } =
    graph('Orinda | storm deck');
  const coords = node('TexCoord');
  const p = coords.get('Generated');
  const shear = vec('SUBTRACT', noise(p, 13, 6)[1], [0.5, 0.5, 0.5]);
  const uv = vec('ADD', coords.get('UV'), scale(shear, 0.047));
  const mask = texture(dir + '/orinda_clouds_4k.jpg', false, { Vector: uv });
  const filaments = vec('MULTIPLY', p, [1, 1, 4]);
  const wisps = fade(noise(filaments, 325, 5, 0.63)[0], 0.16, 0.83);
  const banks = noise(p, 42, 6)[0];
  // Dry intrusion on the western flank of the equatorial vortex.
  const offset = vec('SUBTRACT', uv, [0.32, 0.418, 0]);
  const distance = node('VectorMath', [vec('MULTIPLY', offset, [2, 1, 0])], { operation: 'LENGTH' })[1];
  const moisture = math('ADD', 0.17, mul(0.83, fade(distance, 0.009, 0.088)));
  const density = fade(mul(mask, moisture, math('ADD', 0.13, mul(wisps, banks, 1.7))), 0.006, 0.364);
  const color = ramp(daylight, [
    [0, [0.44, 0.56, 0.86]],
    [0.068, [0.68, 0.795, 1]],
    [0.22, [0.94, 0.965, 1]],
  ]);
  return finish(
    node('BsdfPrincipled', {
      'Base Color': scale(color, fade(daylight, -0.085, 0.065)),
      Roughness: 0.91,
      'Specular IOR Level': 0,
      Alpha: density,
      Normal: bump(mul(mask, wisps, fade(daylight, 0.01, 0.34)), 0.32, 2.6),
      'Emission Color': [1, 0.58, 0.34, 1],
      'Emission Strength': mul(0.009, fade(daylight, 0, 0.05), fade(daylight, 0.22, 0.05)),
    })[0],
  );
}

function atmosphere(radius, outer) {
  const { node, geom, daylight, dot, ramp, fade, mul, math, finish } = graph(
    'Orinda | ' + (outer ? 'exosphere' : 'airlight'),
  );
  // Impact parameter b = R sqrt(1 - mu²). Sample the slant column by
  // altitude above sea level, so both shells peak on the same horizon.
  const mu = dot(geom.get('Normal'), geom.get('Incoming'));
  const profile = outer
    ? [
        [115, 0],
        [85, 0.003],
        [55, 0.009],
        [32, 0.043],
        [10, 0.14],
        [-40, 0.044],
        [-400, 0.002],
        [-2580, 0],
      ]
    : [
        [62, 0],
        [40, 0.004],
        [24, 0.05],
        [13, 0.48],
        [4, 3.62],
        [-8, 1.22],
        [-45, 0.36],
        [-145, 0.14],
        [-490, 0.049],
        [-2580, 0.009],
      ];
  const column = ramp(
    mu,
    profile.map(([h, k]) => [Math.sqrt(1 - ((2580 + h) / radius) ** 2), k]),
  );
  const solar = math('ADD', daylight, 0.2);
  const tint = outer
    ? [0.111, 0.414, 1, 1]
    : ramp(solar, [
        [0, [0.14, 0.06, 0.45]],
        [0.134, [0.31, 0.14, 0.56]],
        [0.19, [1, 0.38, 0.15]],
        [0.26, [0.16, 0.35, 0.94]],
        [0.43, [0.046, 0.316, 1]],
        [1, [0.165, 0.518, 1]],
      ]);
  const strength = mul(
    column,
    fade(daylight, -0.18, 0.36),
    math('SUBTRACT', 1, geom.get('Backfacing')),
    node('LightPath').get('Is Camera Ray'),
  );
  const color = outer
    ? tint
    : node(
        'Mix',
        {
          Factor: fade(mu, 0.24, 0.42),
          A: tint,
          B: [0.11, 0.36, 0.94, 1],
        },
        { data_type: 'RGBA' },
      ).get('Result');
  const glow = node('Emission', { Color: color, Strength: strength })[0];
  return finish(node('AddShader', [node('BsdfTransparent')[0], glow])[0]);
}

function satellite(dir) {
  const { node, texture, scale, geom, dot, mul, fade, ramp, bump, finish, daylight } =
    graph('Orinda | lunar basalt');
  const regolith = texture(dir + '/moon_regolith_albedo.jpg');
  const albedo = ramp(regolith, [
    [0.2, 0.024],
    [0.45, 0.083],
    [0.68, 0.245],
    [1, 0.59],
  ]);
  const earthshine = dot(geom.get('Normal'), [-0.226, -0.5, -0.836]);
  return finish(
    node('BsdfPrincipled', {
      'Base Color': scale(albedo, fade(daylight, -0.038, 0.05)),
      Roughness: 0.97,
      'Specular IOR Level': 0,
      Normal: bump(regolith, 0.85, 1.45),
      'Emission Color': [0.16, 0.43, 1, 1],
      'Emission Strength': mul(0.097, albedo, fade(earthshine, -0.18, 1), fade(daylight, 0.1, 0)),
    })[0],
  );
}

function space(path) {
  const { node, vec, mul, scale, ramp, fade, texture, finish } = graph('OrindaSpaceWorldV2', true);
  const direction = node('TexCoord').get('Generated');
  let sky = vec('MULTIPLY', vec('MINIMUM', texture(path, true), [0.012, 0.012, 0.016]), [0.28, 0.31, 0.36]);
  for (const [Scale, width, power] of [
    [310, 0.052, 0.105],
    [119, 0.036, 1.3],
    [43, 0.026, 4],
  ]) {
    const star = node('TexVoronoi', { Vector: direction, Scale });
    const hue = ramp(star.get('Color'), [
      [0.22, [0.42, 0.64, 1]],
      [0.51, 1],
      [0.77, [1, 0.71, 0.4]],
    ]);
    sky = vec('ADD', sky, scale(hue, mul(power, fade(star.get('Distance'), width, 0))));
  }
  const ambient = node('Background', { Color: [0.01, 0.017, 0.033, 1], Strength: 0.04 })[0];
  return finish(
    node('MixShader', [
      node('LightPath').get('Is Camera Ray'),
      ambient,
      node('Background', { Color: sky })[0],
    ])[0],
  );
}

export function buildEnvironmentV2(collection, opts = {}) {
  const dir = opts.textureDir ?? root + '/renders/film_v2/textures';
  const scene = bpy.context.scene;
  scene.world = space(opts.starfield ?? root + '/textures/space_starfield.jpg');
  function sphere(name, radius, material, rotation = [0, 0, 0], location = planetCenter) {
    bpy.ops.mesh.primitive_uv_sphere_add({ segments: 160, ring_count: 80, radius, location });
    const obj = bpy.context.active_object;
    obj.name = 'Orinda_' + name;
    obj.rotation_euler = rotation;
    obj.data.shade_smooth();
    obj.data.materials.append(material);
    if (!collection.objects.get(obj.name)) collection.objects.link(obj);
    for (const c of Array.from(obj.users_collection)) if (c.name !== collection.name) c.objects.unlink(obj);
    return obj;
  }
  const planet = sphere('Planet', 2580, surface(), [0.42, 0.25, 1.12]);
  const clouds = sphere('Clouds', 2594, storms(dir), [-0.425, -0.55, 0.11]);
  const atmo = sphere('Atmo_Inner', 2642, atmosphere(2642, false));
  const outer = sphere('Atmo_Outer', 2695, atmosphere(2695, true));
  for (const shell of [atmo, outer]) shell.visible_shadow = false;
  const moon = sphere('Moon', 165, satellite(dir), [0, 0, 0], moonCenter);
  function light(name, direction, color, energy, angle) {
    const data = bpy.data.lights.new(name, angle ? 'SUN' : 'AREA');
    data.energy = energy;
    data.color = color;
    if (angle) data.angle = angle;
    const obj = bpy.data.objects.new(name, data);
    obj.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler();
    collection.objects.link(obj);
    return obj;
  }
  const sunObj = light(
    'Orinda_Star_Sun',
    sun.map((x) => -x),
    [1, 0.96, 0.9],
    4.6,
    Math.PI / 400,
  );
  const bounceObj = light('Orinda_Planet_Bounce', [-160, -80, 255], [0.18, 0.52, 1], 68000);
  bounceObj.location = [160, 120, -240];
  bounceObj.data.shape = 'DISK';
  bounceObj.data.size = 320;
  const rimObj = light('Space_Rim_Sun', [0.65, -0.55, -0.45], [0.55, 0.72, 1], 0.39, 0.035);
  return { planet, clouds, atmo, outer, moon, sunObj, bounceObj, rimObj };
}
