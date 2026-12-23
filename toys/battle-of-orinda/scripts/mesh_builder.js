// Procedural multi-material mesh accumulator for Baku / Blender 5.3
// Uploads dense ship geometry in one fast bulk.mesh_upload call per asset.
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

function rotatePoint(x, y, z, rx, ry, rz) {
  let px = x, py = y, pz = z;
  if (rx) {
    const c = Math.cos(rx), s = Math.sin(rx);
    const ny = py * c - pz * s;
    const nz = py * s + pz * c;
    py = ny; pz = nz;
  }
  if (ry) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const nx = px * c + pz * s;
    const nz = -px * s + pz * c;
    px = nx; pz = nz;
  }
  if (rz) {
    const c = Math.cos(rz), s = Math.sin(rz);
    const nx = px * c - py * s;
    const ny = px * s + py * c;
    px = nx; py = ny;
  }
  return [px, py, pz];
}

export class MeshBuilder {
  constructor() {
    this.verts = [];
    this.faceVerts = [];
    this.faceSizes = [];
    this.matIndices = [];
  }

  addVert(x, y, z) {
    const idx = this.verts.length / 3;
    this.verts.push(x, y, z);
    return idx;
  }

  addFace(indices, matIdx = 0) {
    for (let i = 0; i < indices.length; i++) {
      this.faceVerts.push(indices[i]);
    }
    this.faceSizes.push(indices.length);
    this.matIndices.push(matIdx);
  }

  // Axis-aligned or Euler-rotated box centered at (cx, cy, cz) with full dimensions (sx, sy, sz)
  addBox(cx, cy, cz, sx, sy, sz, matIdx = 0, rot = null) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const corners = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy,  hz], [hx, -hy,  hz], [hx, hy,  hz], [-hx, hy,  hz],
    ];
    const base = this.verts.length / 3;
    for (const [lx, ly, lz] of corners) {
      let [px, py, pz] = rot ? rotatePoint(lx, ly, lz, rot[0] || 0, rot[1] || 0, rot[2] || 0) : [lx, ly, lz];
      this.verts.push(cx + px, cy + py, cz + pz);
    }
    // Outward-facing quads
    this.addFace([base + 0, base + 3, base + 2, base + 1], matIdx); // -Z
    this.addFace([base + 4, base + 5, base + 6, base + 7], matIdx); // +Z
    this.addFace([base + 0, base + 1, base + 5, base + 4], matIdx); // -Y
    this.addFace([base + 2, base + 3, base + 7, base + 6], matIdx); // +Y
    this.addFace([base + 0, base + 4, base + 7, base + 3], matIdx); // -X
    this.addFace([base + 1, base + 2, base + 6, base + 5], matIdx); // +X
  }

  // Extruded lofted polygon between bottom loop ptsBot (array of [x,y,z]) and top loop ptsTop (same length, CCW from +Z)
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

  // Multi-ring lofted tube/fuselage: rings is array of loops (each loop same length n, CCW looking along progression)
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

  // Cylinder/cone between p0 and p1 with radii r0, r1
  addCylinder(p0, p1, r0, r1, segs = 12, matIdx = 0, cap0 = true, cap1 = true) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return;
    const ax = dx / len, ay = dy / len, az = dz / len;
    // Build orthonormal basis (u, v, a)
    let ux, uy, uz;
    if (Math.abs(az) < 0.9) {
      ux = -ay; uy = ax; uz = 0;
    } else {
      ux = 0; uy = -az; uz = ay;
    }
    const ul = Math.hypot(ux, uy, uz);
    ux /= ul; uy /= ul; uz /= ul;
    const vx = ay * uz - az * uy;
    const vy = az * ux - ax * uz;
    const vz = ax * uy - ay * ux;

    const ring0 = [], ring1 = [];
    for (let i = 0; i < segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const c = Math.cos(ang), s = Math.sin(ang);
      const nx = ux * c + vx * s;
      const ny = uy * c + vy * s;
      const nz = uz * c + vz * s;
      ring0.push([p0[0] + nx * r0, p0[1] + ny * r0, p0[2] + nz * r0]);
      ring1.push([p1[0] + nx * r1, p1[1] + ny * r1, p1[2] + nz * r1]);
    }
    this.addLoft(ring0, ring1, matIdx, cap0, cap1);
  }

  // Ellipsoid / sphere centered at (cx,cy,cz) with semi-axes (rx,ry,rz)
  addEllipsoid(cx, cy, cz, rx, ry, rz, uSegs = 16, vSegs = 10, matIdx = 0, rot = null) {
    const rings = [];
    for (let v = 1; v < vSegs; v++) {
      const phi = (v / vSegs) * Math.PI - Math.PI * 0.5; // -pi/2 to +pi/2
      const cp = Math.cos(phi), sp = Math.sin(phi);
      const ring = [];
      for (let u = 0; u < uSegs; u++) {
        const theta = (u / uSegs) * Math.PI * 2;
        let lx = rx * cp * Math.cos(theta);
        let ly = ry * cp * Math.sin(theta);
        let lz = rz * sp;
        if (rot) [lx, ly, lz] = rotatePoint(lx, ly, lz, rot[0] || 0, rot[1] || 0, rot[2] || 0);
        ring.push(this.addVert(cx + lx, cy + ly, cz + lz));
      }
      rings.push(ring);
    }
    let bp = [0, 0, -rz], tp = [0, 0, rz];
    if (rot) {
      bp = rotatePoint(bp[0], bp[1], bp[2], rot[0] || 0, rot[1] || 0, rot[2] || 0);
      tp = rotatePoint(tp[0], tp[1], tp[2], rot[0] || 0, rot[1] || 0, rot[2] || 0);
    }
    const botPole = this.addVert(cx + bp[0], cy + bp[1], cz + bp[2]);
    const topPole = this.addVert(cx + tp[0], cy + tp[1], cz + tp[2]);

    // Bottom cap triangles
    for (let u = 0; u < uSegs; u++) {
      const u2 = (u + 1) % uSegs;
      this.addFace([botPole, rings[0][u2], rings[0][u]], matIdx);
    }
    // Middle quads
    for (let r = 0; r < rings.length - 1; r++) {
      for (let u = 0; u < uSegs; u++) {
        const u2 = (u + 1) % uSegs;
        this.addFace([rings[r][u], rings[r][u2], rings[r + 1][u2], rings[r + 1][u]], matIdx);
      }
    }
    // Top cap triangles
    const last = rings[rings.length - 1];
    for (let u = 0; u < uSegs; u++) {
      const u2 = (u + 1) % uSegs;
      this.addFace([last[u], last[u2], topPole], matIdx);
    }
  }

  // Symmetric Star Destroyer / Dreadnought wedge slab along +Y (aft at yBack, bow at yFront)
  // Cross-section at aft: width wBack, height hBack (sloping gently from centerline spine zSpine to wing edges zEdge)
  addStarWedge(yBack, yFront, wBack, wFront, zBackCenter, zBackEdge, zFrontCenter, zFrontEdge, thicknessBack, thicknessFront, matIdx = 0) {
    // 6-point hexagonal cross-section (top-center, top-right, bot-right, bot-center, bot-left, top-left)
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
    // Reverse order so outward normals point cleanly outside
    this.addLoft(backLoop.slice().reverse(), frontLoop.slice().reverse(), matIdx, true, true);
  }

  // Upload accumulated mesh into a Blender object with assigned materials
  async upload(name, materials, collection, smooth = false) {
    const D = bpy.data;
    const mesh = D.meshes.new(name + '_Mesh');
    const ob = D.objects.new(name, mesh);
    collection.objects.link(ob);
    for (const m of materials) {
      mesh.materials.append(m);
    }
    await bulk.mesh_upload({
      object: ob.name,
      positions: new Float32Array(this.verts),
      face_vertices: new Int32Array(this.faceVerts),
      face_sizes: new Int32Array(this.faceSizes),
      material_indices: new Int32Array(this.matIndices),
    });
    if (smooth) {
      ob.data.shade_smooth();
    } else {
      ob.data.shade_flat();
    }
    return ob;
  }
}
