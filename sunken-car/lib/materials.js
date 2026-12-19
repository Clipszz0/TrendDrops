// Shared toon materials: 3-step coloured ramps, plum (warm) or blue (cold) shadows,
// and inverted-hull outlines with smooth normals.
import * as THREE from 'three';

const RAMPS = {
  // plum shadows on warm skin
  plum: [[0.46, 0.27, 0.48], [0.84, 0.66, 0.72], [1.0, 0.97, 0.95]],
  // steel-blue shadows in cold scenes
  blue: [[0.32, 0.44, 0.66], [0.70, 0.80, 0.92], [0.96, 0.99, 1.0]],
};

const rampCache = {};

function rampTex(name) {
  if (!rampCache[name]) {
    const steps = RAMPS[name];
    const data = new Uint8Array(steps.length * 4);
    steps.forEach((c, i) => {
      data[i * 4] = Math.round(c[0] * 255);
      data[i * 4 + 1] = Math.round(c[1] * 255);
      data[i * 4 + 2] = Math.round(c[2] * 255);
      data[i * 4 + 3] = 255;
    });
    const tex = new THREE.DataTexture(data, steps.length, 1);
    tex.minFilter = tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    rampCache[name] = tex;
  }
  return rampCache[name];
}

export function toonMat(color = '#ffffff', ramp = 'plum', extra = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: rampTex(ramp), ...extra });
}

// Inverted hull: back faces pushed out along smooth normals. Uniform silhouette weight.
export function outlineMat(color = '#1b1224', thickness = 0.03) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uThick: { value: thickness },
    },
    vertexShader: `
      uniform float uThick;
      void main() {
        vec3 p = position + normal * uThick;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      void main() { gl_FragColor = vec4(uColor, 1.0); }`,
  });
}
