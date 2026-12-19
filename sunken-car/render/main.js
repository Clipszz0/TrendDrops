// Browser entry: builds one scene by name and exposes renderAt(t) for the headless driver.
import * as THREE from 'three';

const W = 1080, H = 1920;
const name = new URLSearchParams(location.search).get('scene') || 'shot02_eye';
const { build } = await import(`../scenes/${name}.js`);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);

const { scene, camera, renderAt } = build(W, H);

window.renderAt = (t) => {
  renderAt(t);
  renderer.render(scene, camera);
  return true;
};
window.ready = true;
