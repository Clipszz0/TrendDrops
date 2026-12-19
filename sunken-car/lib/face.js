// Shared eye-and-lid rig factory. A curved skin mesh with an alpha-tested almond opening,
// a sphere eyeball with painted iris and cornea, an upper-lid band that moves over the eye
// and casts shadow onto it, lashes, lid edges and a brow. Everything sits on one dome so
// the form reads as 3D.
import * as THREE from 'three';
import { toonMat, outlineMat } from './materials.js';
import { taperedTube, planarUV } from './geom.js';
import { skinTexture, irisTexture, corneaTexture, scleraTexture, pupilTexture } from './paint.js';

export const SKIN_W = 7;
export const SKIN_H = 9;
const HW = 1.25;          // half-width of the eye opening
const TOP_H = 0.62;       // upper lid margin height at centre
const BOT_H = -0.55;      // lower lid margin height at centre
const FOLD_H = 0.45;      // upper lid fold height at centre, tapers to the corners
const LID_LIFT = 0.35;    // lid sits this far in front of the skin dome

export function arcAt(x, k) {
  return k * Math.pow(Math.max(0, 1 - (x / HW) ** 2), 0.6);
}

// Lid margin height at x. open=1 is fully open (upper margin), open=0 closed (lower margin).
function lidEdge(x, open) {
  return arcAt(x, BOT_H) * (1 - open) + arcAt(x, TOP_H) * open;
}

function foldHeight(x) {
  return FOLD_H * Math.pow(Math.max(0, 1 - (x / HW) ** 2), 0.5);
}

// Face dome: the skin is highest around the eye and falls away to the edges.
export function domeZ(x, y) {
  return 0.6 + 0.3 * Math.exp(-(x * x + y * y) / (2 * 2.2 * 2.2));
}

const lidZ = (x, y) => domeZ(x, y) + LID_LIFT;

function alphaCanvas(S) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  return c;
}

export function createEyeRig({ seed = 7, eyeRamp = 'blue', skinRamp = 'plum' } = {}) {
  const root = new THREE.Group();

  // Dark socket behind everything, so the opening never shows empty background.
  const socket = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), toonMat('#2a1a2e', 'plum'));
  socket.position.z = -0.7;
  root.add(socket);

  // Skin: a curved grid. The almond opening is an alpha hole, so the eyeball shows through it.
  const skinTex = skinTexture(seed, SKIN_W, SKIN_H);
  const holeCanvas = alphaCanvas(1024);
  {
    const g = holeCanvas.getContext('2d');
    const P = (x, y) => [((x / SKIN_W) + 0.5) * 1024, (1 - ((y / SKIN_H) + 0.5)) * 1024];
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = '#000';
    g.beginPath();
    const N = 120;
    for (let i = 0; i <= N; i++) {
      const x = -HW + (2 * HW * i) / N;
      const [px, py] = P(x, arcAt(x, TOP_H));
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    for (let i = N; i >= 0; i--) {
      const x = -HW + (2 * HW * i) / N;
      const [px, py] = P(x, arcAt(x, BOT_H));
      g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  }
  const holeTex = new THREE.CanvasTexture(holeCanvas);
  const skinGeo = new THREE.PlaneGeometry(SKIN_W, SKIN_H, 140, 180);
  {
    const p = skinGeo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, domeZ(p.getX(i), p.getY(i)));
    p.needsUpdate = true;
    skinGeo.computeVertexNormals();
  }
  const skin = new THREE.Mesh(
    skinGeo,
    toonMat('#ffffff', skinRamp, { map: skinTex, alphaMap: holeTex, alphaTest: 0.5 }),
  );
  skin.receiveShadow = true;
  root.add(skin);

  // Eyeball, iris cap, pupil and cornea. These rotate together for the look.
  const eye = new THREE.Group();
  root.add(eye);

  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    toonMat('#ffffff', eyeRamp, { map: scleraTexture(seed) }),
  );
  sclera.receiveShadow = true;
  eye.add(sclera);
  eye.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), outlineMat('#1b1224', 0.035)));

  // Iris: a disc cap at the sphere's front pole (rotateX moves the pole from +y to +z).
  const irisGeo = planarUV(
    new THREE.SphereGeometry(1.012, 72, 24, 0, Math.PI * 2, 0, 0.55).rotateX(Math.PI / 2),
    1.1,
  );
  const iris = new THREE.Mesh(irisGeo, toonMat('#ffffff', eyeRamp, { map: irisTexture(seed) }));
  iris.receiveShadow = true;
  eye.add(iris);

  const pupil = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({ map: pupilTexture(), transparent: true, depthWrite: false }),
  );
  pupil.renderOrder = 1;
  pupil.position.z = 1.03;
  eye.add(pupil);

  const cornea = new THREE.Mesh(
    planarUV(new THREE.SphereGeometry(1.02, 72, 24, 0, Math.PI * 2, 0, 0.6).rotateX(Math.PI / 2), 1.1),
    new THREE.MeshBasicMaterial({ map: corneaTexture(), transparent: true, depthWrite: false }),
  );
  cornea.renderOrder = 2;
  eye.add(cornea);

  // Upper lid: a curved band in front of the skin. Its alpha is redrawn each update, so the
  // band moves down over the eye for a blink. It casts shadow onto the eyeball and the skin.
  const LID_SIZE = 4;
  const lidAlphaCanvas = alphaCanvas(512);
  const lidAlphaTex = new THREE.CanvasTexture(lidAlphaCanvas);
  const lidGeo = new THREE.PlaneGeometry(LID_SIZE, LID_SIZE, 120, 120);
  {
    const p = lidGeo.attributes.position;
    const uv = lidGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, lidZ(x, y));
      uv.setXY(i, x / SKIN_W + 0.5, y / SKIN_H + 0.5);
    }
    p.needsUpdate = true;
    uv.needsUpdate = true;
    lidGeo.computeVertexNormals();
  }
  const lid = new THREE.Mesh(
    lidGeo,
    toonMat('#ffffff', skinRamp, { map: skinTex, alphaMap: lidAlphaTex, alphaTest: 0.5 }),
  );
  lid.castShadow = true;
  lid.receiveShadow = true;
  root.add(lid);

  const edgeMat = toonMat('#2a1626', skinRamp, { side: THREE.DoubleSide });
  const marginTube = new THREE.Mesh(new THREE.BufferGeometry(), edgeMat);
  root.add(marginTube);
  const foldTube = new THREE.Mesh(new THREE.BufferGeometry(), toonMat('#4a2a3c', skinRamp, { side: THREE.DoubleSide }));
  root.add(foldTube);

  const lowerEdge = new THREE.Mesh(
    taperedTube(
      Array.from({ length: 65 }, (_, i) => {
        const x = -HW + (2 * HW * i) / 64;
        const y = arcAt(x, BOT_H);
        return new THREE.Vector3(x, y, domeZ(x, y) + 0.04);
      }),
      0.024, 0.02, 8,
    ),
    edgeMat,
  );
  root.add(lowerEdge);

  const lashes = new THREE.Group();
  root.add(lashes);
  const lashMat = toonMat('#2a1626', skinRamp, { side: THREE.DoubleSide });

  const brow = new THREE.Mesh(new THREE.BufferGeometry(), toonMat('#5a3a46', skinRamp, { side: THREE.DoubleSide }));
  root.add(brow);

  const setGeo = (mesh, geo) => {
    mesh.geometry.dispose();
    mesh.geometry = geo;
  };

  // Redraw the lid alpha: opaque band between the lid margin and the fold above it.
  function paintLidAlpha(open) {
    const g = lidAlphaCanvas.getContext('2d');
    const S = 512;
    const P = (x, y) => [((x + LID_SIZE / 2) / LID_SIZE) * S, (1 - (y + LID_SIZE / 2) / LID_SIZE) * S];
    g.fillStyle = '#000';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#fff';
    g.beginPath();
    const N = 160;
    for (let i = 0; i <= N; i++) {
      const x = -LID_SIZE / 2 + (LID_SIZE * i) / N;
      const y = lidEdge(x, open) + foldHeight(x);
      const [px, py] = P(x, y);
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    for (let i = N; i >= 0; i--) {
      const x = -LID_SIZE / 2 + (LID_SIZE * i) / N;
      const [px, py] = P(x, lidEdge(x, open));
      g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    lidAlphaTex.needsUpdate = true;
  }

  // params: open 0..1, shock 0..1 (brow raise, lash spread), pupilR, look [yaw, pitch], glint offset.
  function update({ open = 1, shock = 0, pupilR = 0.2, look = [0, 0], glint = 0 } = {}) {
    paintLidAlpha(open);

    const margin = [], fold = [];
    for (let i = 0; i <= 64; i++) {
      const x = -HW + (2 * HW * i) / 64;
      const y = lidEdge(x, open);
      margin.push(new THREE.Vector3(x, y, lidZ(x, y) + 0.02));
      const yf = y + foldHeight(x);
      fold.push(new THREE.Vector3(x, yf, lidZ(x, yf) + 0.02));
    }
    setGeo(marginTube, taperedTube(margin, 0.035, 0.03, 8));
    setGeo(foldTube, taperedTube(fold, 0.02, 0.016, 6));

    for (const m of lashes.children) m.geometry.dispose();
    lashes.clear();
    lashes.visible = open > 0.3;
    // Lashes: uneven lengths, curving outward and down at the tips, not a regular fan.
    const LASH_X = [-0.92, -0.74, -0.56, -0.38, -0.2, -0.02, 0.16, 0.34, 0.52, 0.7, 0.88];
    const LASH_L = [0.7, 0.9, 1.0, 0.85, 0.75, 0.95, 1.05, 0.9, 0.8, 0.7, 0.6];
    LASH_X.forEach((x, i) => {
      const y = lidEdge(x, open);
      const side = x < 0 ? -1 : 1;
      const L = LASH_L[i] * (0.9 + 0.2 * shock);
      const z = lidZ(x, y) + 0.03;
      const p0 = new THREE.Vector3(x, y - 0.01, z);
      const p1 = new THREE.Vector3(x + 0.05 * side, y + 0.09 * L, z + 0.02);
      const p2 = new THREE.Vector3(x + 0.2 * side * L, y + 0.14 * L, z + 0.03);
      lashes.add(new THREE.Mesh(taperedTube([p0, p1, p2], 0.03, 0.003, 6), lashMat));
    });

    // Brow: thick at the inner end, tapering to a tail that dips outward; raised on shock.
    const BY = 0.98 + 0.12 * shock;
    const bp = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = -0.95 + 1.9 * t;
      const arch = 0.16 * (1 - ((x + 0.1) / 1.05) ** 2);
      const dip = 0.12 * Math.max(0, x - 0.2) ** 2 / (0.75 * 0.75);
      const y = BY + arch - dip;
      bp.push(new THREE.Vector3(x, y, domeZ(x, y) + 0.5));
    }
    setGeo(brow, taperedTube(bp, 0.085, 0.012, 10));

    pupil.scale.setScalar(pupilR);
    eye.rotation.set(look[1], look[0], 0);
    cornea.position.x = glint;
  }

  return { root, update };
}
