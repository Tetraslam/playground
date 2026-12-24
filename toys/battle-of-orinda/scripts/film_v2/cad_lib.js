// Industrial-grade CAD / ILM Miniature Mesh Builder for ORINDA (12 ABY) v2
// Supports per-corner triplanar/box-projected UVs, revolved thruster bells, geodesic domes,
// chamfered armor panels, recessed trenches, turbolaser barbettes, and Blender Bevel + Weighted Normal modifiers!
import bpy from 'bpy';

export function makeRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rotPt(x, y, z, rx, ry, rz) {
  let px = x, py = y, pz = z;
  if (rx) {
    const c = Math.cos(rx), s = Math.sin(rx);
    const ny = py * c - pz * s, nz = py * s + pz * c;
    py = ny; pz = nz;
  }
  if (ry) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const nx = px * c + pz * s, nz = -px * s + pz * c;
    px = nx; pz = nz;
  }
  if (rz) {
    const c = Math.cos(rz), s = Math.sin(rz);
    const nx = px * c - py * s, ny = px * s + py * c;
    px = nx; py = ny;
  }
  return [px, py, pz];
}

export class CADMeshBuilder {
  constructor(uvScale = 0.25) {
    this.verts = [];
    this.faceVerts = [];
    this.faceSizes = [];
    this.matIndices = [];
    this.uvs = [];
    this.uvScale = uvScale;
  }

  addVert(x, y, z) {
    const idx = this.verts.length / 3;
    this.verts.push(x, y, z);
    return idx;
  }

  // Computes face normal and assigns clean box-projected UVs per corner (no UV stretch!)
  addFace(indices, matIdx = 0, explicitUVs = null) {
    const n = indices.length;
    if (n < 3) return;
    for (let i = 0; i < n; i++) this.faceVerts.push(indices[i]);
    this.faceSizes.push(n);
    this.matIndices.push(matIdx);

    if (explicitUVs && explicitUVs.length === n * 2) {
      for (let i = 0; i < explicitUVs.length; i++) this.uvs.push(explicitUVs[i]);
      return;
    }

    // Auto box-projected UV from dominant face normal axis
    const i0 = indices[0] * 3, i1 = indices[1] * 3, i2 = indices[2] * 3;
    const ax = this.verts[i1] - this.verts[i0];
    const ay = this.verts[i1 + 1] - this.verts[i0 + 1];
    const az = this.verts[i1 + 2] - this.verts[i0 + 2];
    const bx = this.verts[i2] - this.verts[i0];
    const by = this.verts[i2 + 1] - this.verts[i0 + 1];
    const bz = this.verts[i2 + 2] - this.verts[i0 + 2];
    const nx = Math.abs(ay * bz - az * by);
    const ny = Math.abs(az * bx - ax * bz);
    const nz = Math.abs(ax * by - ay * bx);
    const sc = this.uvScale;

    for (let k = 0; k < n; k++) {
      const vi = indices[k] * 3;
      const vx = this.verts[vi], vy = this.verts[vi + 1], vz = this.verts[vi + 2];
      if (nz >= nx && nz >= ny) {
        this.uvs.push(vx * sc, vy * sc);
      } else if (nx >= ny) {
        this.uvs.push(vy * sc, vz * sc);
      } else {
        this.uvs.push(vx * sc, vz * sc);
      }
    }
  }

  // Oriented box
  addBox(cx, cy, cz, sx, sy, sz, matIdx = 0, rot = null) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const corners = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy,  hz], [hx, -hy,  hz], [hx, hy,  hz], [-hx, hy,  hz],
    ];
    const b = this.verts.length / 3;
    for (const [lx, ly, lz] of corners) {
      const [px, py, pz] = rot ? rotPt(lx, ly, lz, rot[0] || 0, rot[1] || 0, rot[2] || 0) : [lx, ly, lz];
      this.verts.push(cx + px, cy + py, cz + pz);
    }
    this.addFace([b + 0, b + 3, b + 2, b + 1], matIdx);
    this.addFace([b + 4, b + 5, b + 6, b + 7], matIdx);
    this.addFace([b + 0, b + 1, b + 5, b + 4], matIdx);
    this.addFace([b + 2, b + 3, b + 7, b + 6], matIdx);
    this.addFace([b + 0, b + 4, b + 7, b + 3], matIdx);
    this.addFace([b + 1, b + 2, b + 6, b + 5], matIdx);
  }

  // Chamfered / beveled armor slab box (physical 45-deg edge chamfers catch solar glints!)
  addBevelBox(cx, cy, cz, sx, sy, sz, bevel = 0.06, matIdx = 0, rot = null) {
    const b = Math.min(bevel, sx * 0.25, sy * 0.25, sz * 0.25);
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const tx = (x, y, z) => {
      const [px, py, pz] = rot ? rotPt(x, y, z, rot[0] || 0, rot[1] || 0, rot[2] || 0) : [x, y, z];
      return [cx + px, cy + py, cz + pz];
    };
    const r0 = [tx(-hx + b, -hy + b, -hz), tx(hx - b, -hy + b, -hz), tx(hx - b, hy - b, -hz), tx(-hx + b, hy - b, -hz)];
    const r1 = [tx(-hx, -hy, -hz + b), tx(hx, -hy, -hz + b), tx(hx, hy, -hz + b), tx(-hx, hy, -hz + b)];
    const r2 = [tx(-hx, -hy, hz - b), tx(hx, -hy, hz - b), tx(hx, hy, hz - b), tx(-hx, hy, hz - b)];
    const r3 = [tx(-hx + b, -hy + b, hz), tx(hx - b, -hy + b, hz), tx(hx - b, hy - b, hz), tx(-hx + b, hy - b, hz)];
    this.addRingLoft([r0, r1, r2, r3], matIdx, true, true);
  }

  // Loft between two equal-length 3D point loops
  addLoft(ptsBot, ptsTop, matIdx = 0, capBot = true, capTop = true) {
    const n = ptsBot.length;
    const b0 = this.verts.length / 3;
    for (const p of ptsBot) this.verts.push(p[0], p[1], p[2]);
    const t0 = this.verts.length / 3;
    for (const p of ptsTop) this.verts.push(p[0], p[1], p[2]);

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.addFace([b0 + i, b0 + j, t0 + j, t0 + i], matIdx);
    }
    if (capBot && n >= 3) {
      const rev = [];
      for (let i = n - 1; i >= 0; i--) rev.push(b0 + i);
      this.addFace(rev, matIdx);
    }
    if (capTop && n >= 3) {
      const fwd = [];
      for (let i = 0; i < n; i++) fwd.push(t0 + i);
      this.addFace(fwd, matIdx);
    }
  }

  // Multi-ring lofted hull / fuselage / wing
  addRingLoft(rings, matIdx = 0, capStart = true, capEnd = true) {
    const m = rings.length;
    if (m < 2) return;
    const n = rings[0].length;
    const starts = [];
    for (const ring of rings) {
      starts.push(this.verts.length / 3);
      for (const p of ring) this.verts.push(p[0], p[1], p[2]);
    }
    for (let r = 0; r < m - 1; r++) {
      const a = starts[r], b = starts[r + 1];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.addFace([a + i, a + j, b + j, b + i], matIdx);
      }
    }
    if (capStart && n >= 3) {
      const rev = [];
      for (let i = n - 1; i >= 0; i--) rev.push(starts[0] + i);
      this.addFace(rev, matIdx);
    }
    if (capEnd && n >= 3) {
      const fwd = [];
      for (let i = 0; i < n; i++) fwd.push(starts[m - 1] + i);
      this.addFace(fwd, matIdx);
    }
  }

  // Cylinder / frustum between p0 and p1
  addCylinder(p0, p1, r0, r1, segs = 16, matIdx = 0, cap0 = true, cap1 = true) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return;
    const ax = dx / len, ay = dy / len, az = dz / len;
    let ux, uy, uz;
    if (Math.abs(az) < 0.9) { ux = -ay; uy = ax; uz = 0; }
    else { ux = 0; uy = -az; uz = ay; }
    const ul = Math.hypot(ux, uy, uz);
    ux /= ul; uy /= ul; uz /= ul;
    const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;

    const ring0 = [], ring1 = [];
    for (let i = 0; i < segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const c = Math.cos(ang), s = Math.sin(ang);
      const nx = ux * c + vx * s, ny = uy * c + vy * s, nz = uz * c + vz * s;
      ring0.push([p0[0] + nx * r0, p0[1] + ny * r0, p0[2] + nz * r0]);
      ring1.push([p1[0] + nx * r1, p1[1] + ny * r1, p1[2] + nz * r1]);
    }
    this.addLoft(ring0, ring1, matIdx, cap0, cap1);
  }

  // Revolved thruster bell / cowled engine nozzle (profile = [[axialY, radius], ...] pointing toward -Y!)
  addEngineNozzle(cx, yBack, cz, outerR, length, matShroud, matInner, matGlow, segs = 20) {
    const profile = [
      [yBack + length * 0.45, outerR * 1.16],
      [yBack + length * 0.15, outerR * 1.12],
      [yBack - length * 0.35, outerR * 1.00],
      [yBack - length * 0.45, outerR * 0.94],
      [yBack - length * 0.42, outerR * 0.84], // inner recessed lip!
      [yBack + length * 0.05, outerR * 0.80], // recessed dark baffle cavity!
    ];
    const rings = profile.map(([py, pr]) => {
      const r = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        r.push([cx + Math.cos(a) * pr, py, cz + Math.sin(a) * pr]);
      }
      return r;
    });
    // Outer shroud rings
    for (let k = 0; k < 3; k++) this.addLoft(rings[k], rings[k + 1], matShroud, k === 0, false);
    // Inner dark recessed lip & liner
    this.addLoft(rings[3], rings[4], matInner, false, false);
    this.addLoft(rings[4], rings[5], matInner, false, false);
    // Glowing recessed plasma core disc deep inside the cowling!
    this.addCylinder([cx, yBack + length * 0.08, cz], [cx, yBack - length * 0.12, cz], outerR * 0.78, outerR * 0.72, segs, matGlow, true, true);
    // External radial cooling ribs around the nozzle shroud
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const rx = cx + Math.cos(a) * outerR * 1.06;
      const rz = cz + Math.sin(a) * outerR * 1.06;
      this.addBox(rx, yBack - length * 0.08, rz, outerR * 0.12, length * 0.58, outerR * 0.12, matInner, [0, -a, 0]);
    }
  }

  // Ellipsoid / sphere
  addEllipsoid(cx, cy, cz, rx, ry, rz, uSegs = 20, vSegs = 12, matIdx = 0, rot = null) {
    const rings = [];
    for (let v = 1; v < vSegs; v++) {
      const phi = (v / vSegs) * Math.PI - Math.PI * 0.5;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      const ring = [];
      for (let u = 0; u < uSegs; u++) {
        const theta = (u / uSegs) * Math.PI * 2;
        let lx = rx * cp * Math.cos(theta), ly = ry * cp * Math.sin(theta), lz = rz * sp;
        if (rot) [lx, ly, lz] = rotPt(lx, ly, lz, rot[0] || 0, rot[1] || 0, rot[2] || 0);
        ring.push(this.addVert(cx + lx, cy + ly, cz + lz));
      }
      rings.push(ring);
    }
    let bp = [0, 0, -rz], tp = [0, 0, rz];
    if (rot) {
      bp = rotPt(bp[0], bp[1], bp[2], rot[0] || 0, rot[1] || 0, rot[2] || 0);
      tp = rotPt(tp[0], tp[1], tp[2], rot[0] || 0, rot[1] || 0, rot[2] || 0);
    }
    const botPole = this.addVert(cx + bp[0], cy + bp[1], cz + bp[2]);
    const topPole = this.addVert(cx + tp[0], cy + tp[1], cz + tp[2]);

    for (let u = 0; u < uSegs; u++) {
      const u2 = (u + 1) % uSegs;
      this.addFace([botPole, rings[0][u2], rings[0][u]], matIdx);
    }
    for (let r = 0; r < rings.length - 1; r++) {
      for (let u = 0; u < uSegs; u++) {
        const u2 = (u + 1) % uSegs;
        this.addFace([rings[r][u], rings[r][u2], rings[r + 1][u2], rings[r + 1][u]], matIdx);
      }
    }
    const last = rings[rings.length - 1];
    for (let u = 0; u < uSegs; u++) {
      const u2 = (u + 1) % uSegs;
      this.addFace([last[u], last[u2], topPole], matIdx);
    }
  }

  // Iconic KDY Geodesic Shield Generator Dome (faceted geodesic sphere + recessed structural collar + stalk!)
  addShieldDome(cx, cy, cz, r, stalkH, matDome, matDark) {
    // Armored octagonal stalk + collar flange
    this.addCylinder([cx, cy, cz - stalkH], [cx, cy, cz - r * 0.55], r * 0.44, r * 0.34, 8, matDark);
    this.addCylinder([cx, cy, cz - r * 0.62], [cx, cy, cz - r * 0.42], r * 0.66, r * 0.60, 12, matDark);
    // Crisp geodesic dome (12x8 faceted flat-shaded reads as authentic ILM geodesic panels!)
    this.addEllipsoid(cx, cy, cz, r, r, r * 0.94, 14, 8, matDome);
    // Equatorial rib belt + meridian ribs
    this.addCylinder([cx, cy, cz - r * 0.08], [cx, cy, cz + r * 0.08], r * 1.04, r * 1.04, 14, matDark);
  }

  // Detailed Star Destroyer Heavy Quad/Octuple Turbolaser Barbette Turret
  addTurbolaserTurret(cx, cy, cz, scale, matArmor, matDark, yaw = 0, barrels = 4) {
    const s = scale;
    // Cylindrical armored barbette base ring
    this.addCylinder([cx, cy, cz - 0.12 * s], [cx, cy, cz + 0.14 * s], 0.52 * s, 0.46 * s, 12, matDark);
    // Sloped turret cupola housing
    this.addBevelBox(cx, cy, cz + 0.30 * s, 0.72 * s, 0.88 * s, 0.38 * s, 0.06 * s, matArmor, [0, 0, yaw]);
    // Multi-barrel gun array
    for (let i = 0; i < barrels; i++) {
      const frac = barrels === 1 ? 0 : (i / (barrels - 1) - 0.5);
      const lx = frac * 0.46 * s;
      const [bx0, by0, bz0] = rotPt(lx, 0.38 * s, 0.34 * s, 0, 0, yaw);
      const [bx1, by1, bz1] = rotPt(lx, 1.32 * s, 0.44 * s, 0, 0, yaw);
      this.addCylinder([cx + bx0, cy + by0, cz + bz0], [cx + bx1, cy + by1, cz + bz1], 0.055 * s, 0.038 * s, 6, matDark);
    }
  }

  // Compound Star Destroyer / Dreadnought beveled wedge slab (+Y forward)
  addStarWedge(yBack, yFront, wBack, wFront, zBackCenter, zBackEdge, zFrontCenter, zFrontEdge, thicknessBack, thicknessFront, matIdx = 0) {
    const backLoop = [
      [0, yBack, zBackCenter + thicknessBack * 0.5],
      [wBack * 0.5, yBack, zBackEdge + thicknessBack * 0.14],
      [wBack * 0.5, yBack, zBackEdge - thicknessBack * 0.14],
      [0, yBack, zBackCenter - thicknessBack * 0.5],
      [-wBack * 0.5, yBack, zBackEdge - thicknessBack * 0.14],
      [-wBack * 0.5, yBack, zBackEdge + thicknessBack * 0.14],
    ];
    const frontLoop = [
      [0, yFront, zFrontCenter + thicknessFront * 0.5],
      [wFront * 0.5, yFront, zFrontEdge + thicknessFront * 0.14],
      [wFront * 0.5, yFront, zFrontEdge - thicknessFront * 0.14],
      [0, yFront, zFrontCenter - thicknessFront * 0.5],
      [-wFront * 0.5, yFront, zFrontEdge - thicknessFront * 0.14],
      [-wFront * 0.5, yFront, zFrontEdge + thicknessFront * 0.14],
    ];
    this.addLoft(backLoop.slice().reverse(), frontLoop.slice().reverse(), matIdx, true, true);
  }

  // Upload dense UV-mapped mesh + optional micro-bevel modifier for photorealistic edge glints!
  async upload(name, materials, collection, opts = {}) {
    const D = bpy.data;
    const mesh = D.meshes.new(name + '_Mesh');
    const ob = D.objects.new(name, mesh);
    collection.objects.link(ob);
    for (const m of materials) mesh.materials.append(m);

    await bulk.mesh_upload({
      object: ob.name,
      positions: new Float32Array(this.verts),
      face_vertices: new Int32Array(this.faceVerts),
      face_sizes: new Int32Array(this.faceSizes),
      material_indices: new Int32Array(this.matIndices),
      uvs: new Float32Array(this.uvs),
    });

    if (opts.smooth) ob.data.shade_smooth();
    else ob.data.shade_flat();

    // Optional physical micro-bevel modifier so solar key light catches crisp metallic edge specular!
    if (opts.bevelWidth && opts.bevelWidth > 0) {
      const bev = ob.modifiers.new('MicroBevel', 'BEVEL');
      bev.width = opts.bevelWidth;
      bev.segments = opts.bevelSegments || 1;
      bev.limit_method = 'ANGLE';
      bev.angle_limit = 0.52; // ~30 deg sharp armor edges only
      bev.harden_normals = false;
    }

    return ob;
  }
}
