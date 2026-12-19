// Shot 2 (0:03-0:05): eye close-up, shock, window reflection in the cornea, water light.
// Local time t is seconds from the shot's start. renderAt(t) is pure: same t, same frame.
import * as THREE from 'three';
import { createEyeRig } from '../lib/face.js';
import { seg, lerp, easeInOut, easeOutBack, mulberry32 } from '../lib/rng.js';
import { softDotTexture, shaftTexture, causticTexture, grainTexture, surfaceTexture } from '../lib/paint.js';

export function build(W = 1080, H = 1920) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b1528');

  const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
  camera.position.set(0, 0.1, 7.5);
  camera.lookAt(0, 0.1, 0);

  // Cold scene: steel-blue hemisphere fill, cool key from the surface side, warm rim from behind.
  scene.add(new THREE.HemisphereLight('#9dbfe0', '#2a1f3a', 0.55));
  const key = new THREE.DirectionalLight('#dbe9ff', 1.7);
  key.position.set(-4, 5, 6);
  key.target.position.set(0, 0, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 25 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0008;
  scene.add(key, key.target);

  // Warm sun-side rim from the right, so the eye and lid edge get a warm edge light.
  const rim = new THREE.DirectionalLight('#ffb27a', 1.3);
  rim.position.set(5, 0.6, 1.5);
  scene.add(rim);

  const rig = createEyeRig({ seed: 7, eyeRamp: 'blue', skinRamp: 'plum' });
  scene.add(rig.root);

  // Dust motes in the water light, in front of the subject.
  const rnd = mulberry32(11);
  const NM = 180;
  const base = new Float32Array(NM * 3);
  for (let i = 0; i < NM; i++) {
    base[i * 3] = (rnd() - 0.5) * 4.5;
    base[i * 3 + 1] = (rnd() - 0.5) * 6;
    base[i * 3 + 2] = 2.2 + rnd() * 3.8;
  }
  const motesGeo = new THREE.BufferGeometry();
  motesGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NM * 3), 3));
  const motes = new THREE.Points(
    motesGeo,
    new THREE.PointsMaterial({
      size: 0.045, map: softDotTexture(), color: '#d8ecff', transparent: true,
      opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(motes);

  // Light shaft from the surface, top-left.
  const shaft = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 12),
    new THREE.MeshBasicMaterial({
      map: shaftTexture(), transparent: true, opacity: 0.45,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  shaft.position.set(-1.2, 1.3, 2.6);
  shaft.rotation.z = -0.42;
  scene.add(shaft);

  // Water light: caustic filaments drifting over the subject, in front of it and additive.
  const caustic = causticTexture(5);
  caustic.repeat.set(1.6, 2.4);
  const causticMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 3.4),
    new THREE.MeshBasicMaterial({
      map: caustic, transparent: true, opacity: 0.06,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  causticMesh.position.set(0, 0, 3.0);
  scene.add(causticMesh);

  // Surface light: a band of wavy light at the top of frame, where the water surface is.
  const surface = surfaceTexture(9);
  const surfaceMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 0.5),
    new THREE.MeshBasicMaterial({
      map: surface, transparent: true, opacity: 0.2,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  // Depth 1.8 from the origin puts it inside the frame's top edge (visible half-height ~1.6 there).
  surfaceMesh.position.set(0, 1.35, 1.8);
  scene.add(surfaceMesh);

  // Bubbles rising past the subject: seeded start points, each drifting up on a clock-free loop.
  const rb = mulberry32(21);
  const NB = 46;
  const bubbleBase = new Float32Array(NB * 3);
  for (let i = 0; i < NB; i++) {
    bubbleBase[i * 3] = (rb() - 0.5) * 3.2;
    bubbleBase[i * 3 + 1] = rb();              // 0..1 along the rise
    bubbleBase[i * 3 + 2] = 2.4 + rb() * 3.2;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NB * 3), 3));
  const bubbles = new THREE.Points(
    bubbleGeo,
    new THREE.PointsMaterial({
      size: 0.09, map: softDotTexture(), color: '#eaf6ff', transparent: true,
      opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(bubbles);

  // Film grain overlay, redrawn in place each frame (offset only, no per-frame texture upload).
  const grain = grainTexture(3);
  grain.repeat.set(4, 6);
  const grainMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 3.4),
    new THREE.MeshBasicMaterial({ map: grain, transparent: true, opacity: 0.07, depthWrite: false }),
  );
  grainMesh.position.set(0, 0, 4.0);
  scene.add(grainMesh);

  function renderAt(t) {
    const blink = Math.exp(-Math.pow((t - 2.85) / 0.07, 2));
    const open = 1 - blink;
    const shock = easeOutBack(seg(t, 0.1, 0.55));
    const pupilR = lerp(0.19, 0.27, easeInOut(seg(t, 0.1, 0.8)));
    rig.update({
      open,
      shock,
      pupilR,
      look: [0.04 * Math.sin(t * 0.9), 0.02 * Math.sin(t * 1.7)],
      glint: 0.02 * Math.sin(t * 1.3),
    });

    camera.position.z = lerp(7.5, 6.9, seg(t, 0, 2.5));
    camera.lookAt(0, 0.1, 0);

    // Caustics drift slowly; grain jumps per frame (24 fps), deterministic from t.
    caustic.offset.set(t * 0.02, -t * 0.035);
    surface.offset.set(t * 0.06, 0);

    const bp = bubbleGeo.attributes.position;
    for (let i = 0; i < NB; i++) {
      const rise = (bubbleBase[i * 3 + 1] + t * 0.12) % 1;
      bp.setXYZ(
        i,
        bubbleBase[i * 3] + 0.06 * Math.sin(t * 1.4 + i),
        -1.8 + rise * 3.8,
        bubbleBase[i * 3 + 2],
      );
    }
    bp.needsUpdate = true;
    const frame = Math.floor(t * 24);
    grain.offset.set((frame * 0.137) % 1, (frame * 0.291) % 1);

    const pos = motesGeo.attributes.position;
    for (let i = 0; i < NM; i++) {
      pos.setXYZ(
        i,
        base[i * 3] + 0.05 * Math.sin(t * 0.6 + i),
        base[i * 3 + 1] + 0.3 * Math.sin(t * 0.4 + i * 0.7),
        base[i * 3 + 2],
      );
    }
    pos.needsUpdate = true;
  }

  return { scene, camera, renderAt };
}
