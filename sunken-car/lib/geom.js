// Geometry helpers: tapered curved tubes (limbs, brows, lashes) and planar UVs for painted textures.
import * as THREE from 'three';

// Tube along a point list, radius lerping r0 -> r1 (tapered limbs, brows, lashes).
export function taperedTube(points, r0, r1, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const N = Math.max(8, points.length * 4);
  const pts = curve.getSpacedPoints(N);
  const fr = curve.computeFrenetFrames(N, false);
  const pos = [], nor = [], idx = [];

  for (let i = 0; i <= N; i++) {
    const r = r0 + (r1 - r0) * (i / N);
    const P = pts[i], Nn = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      const dx = Nn.x * c + B.x * s;
      const dy = Nn.y * c + B.y * s;
      const dz = Nn.z * c + B.z * s;
      pos.push(P.x + dx * r, P.y + dy * r, P.z + dz * r);
      nor.push(dx, dy, dz);
    }
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = (i + 1) * (radial + 1) + j;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

// Project x/y onto the UV square: uv = (x / sx + 0.5, y / sy + 0.5).
// Keeps painted textures locked to the surface, so split meshes stay seamless.
export function planarUV(geo, sx, sy = sx) {
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / sx + 0.5;
    uv[i * 2 + 1] = p.getY(i) / sy + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
