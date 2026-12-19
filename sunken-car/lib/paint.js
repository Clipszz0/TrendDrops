// Canvas-painted textures: skin with brush strokes, pores, plum pools and drawn wrinkles;
// iris fibres; cornea window reflection; veined sclera; soft sprites. All seeded.
import * as THREE from 'three';
import { mulberry32 } from './rng.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Same almond top arc as lib/face.js, duplicated here so painting stays dependency-free.
const topArc = (x) => 0.62 * Math.pow(Math.max(0, 1 - (x / 1.25) ** 2), 0.6);

// Skin plane of size SKW x SKH world units. Canvas y runs top-down, texture v runs bottom-up.
export function skinTexture(seed, SKW, SKH, S = 1024) {
  const rnd = mulberry32(seed);
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const P = (x, y) => [((x / SKW) + 0.5) * S, (1 - ((y / SKH) + 0.5)) * S];

  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, '#d69b7c');
  grad.addColorStop(0.5, '#c88a6b');
  grad.addColorStop(1, '#a8705c');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);

  // Painted form: warm sun light from upper-left, plum turning away to the lower-right.
  const blob = (x, y, r, rgba) => {
    const [px, py] = P(x, y);
    const rr = (r / SKW) * S;
    const rg = g.createRadialGradient(px, py, 0, px, py, rr);
    rg.addColorStop(0, rgba(1));
    rg.addColorStop(1, rgba(0));
    g.fillStyle = rg;
    g.fillRect(px - rr, py - rr, rr * 2, rr * 2);
  };
  blob(-1.8, 2.4, 4.2, (a) => `rgba(255,214,176,${0.28 * a})`);
  blob(2.4, -1.2, 4.0, (a) => `rgba(78,30,72,${0.42 * a})`);
  blob(1.6, 2.8, 3.0, (a) => `rgba(78,30,72,${0.3 * a})`);

  // Brush strokes: curved, low alpha, warm and plum variants.
  const tones = ['#ebb596', '#b8735a', '#d99a7c', '#9c5e52', '#f2c7a8', '#c4806a'];
  g.lineCap = 'round';
  for (let i = 0; i < 1600; i++) {
    const x = rnd() * S, y = rnd() * S;
    const a = rnd() * Math.PI * 2, L = 20 + rnd() * 110, bend = (rnd() - 0.5) * 0.8;
    g.strokeStyle = tones[(rnd() * tones.length) | 0];
    g.globalAlpha = 0.04 + rnd() * 0.08;
    g.lineWidth = 1.5 + rnd() * 6;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + bend) * L * 0.5, y + Math.sin(a + bend) * L * 0.5,
      x + Math.cos(a) * L, y + Math.sin(a) * L);
    g.stroke();
  }
  g.globalAlpha = 1;

  // Plum shadow pools: edges and under-eye bags.
  const pool = (x, y, r, alpha) => {
    const [px, py] = P(x, y);
    const rr = (r / SKW) * S;
    const rg = g.createRadialGradient(px, py, 0, px, py, rr);
    rg.addColorStop(0, `rgba(88,36,82,${alpha})`);
    rg.addColorStop(1, 'rgba(88,36,82,0)');
    g.fillStyle = rg;
    g.fillRect(px - rr, py - rr, rr * 2, rr * 2);
  };
  pool(-3.2, -3.0, 3.2, 0.55);
  pool(3.0, -2.6, 3.0, 0.5);
  pool(-3.0, 3.2, 2.6, 0.35);
  pool(-0.6, -0.95, 0.55, 0.38);
  pool(0.6, -0.95, 0.55, 0.38);
  // Warm sun-side highlight on the brow ridge, so the form reads as lit from above-right.
  {
    const [hx, hy] = P(0.5, 1.3);
    const hr = (0.7 / SKW) * S;
    const hg = g.createRadialGradient(hx, hy, 0, hx, hy, hr);
    hg.addColorStop(0, 'rgba(255,205,160,0.35)');
    hg.addColorStop(1, 'rgba(255,205,160,0)');
    g.fillStyle = hg;
    g.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
  }
  // Socket shading: brow ridge and temples, where the form turns away from the key.
  pool(-0.9, 1.05, 0.7, 0.3);
  pool(0.9, 1.05, 0.7, 0.3);
  pool(-1.5, 0.1, 0.6, 0.32);
  pool(1.5, 0.1, 0.6, 0.32);

  // Pores.
  for (let i = 0; i < 2600; i++) {
    const [px, py] = P((rnd() - 0.5) * SKW, (rnd() - 0.5) * SKH);
    g.fillStyle = `rgba(90,40,60,${0.03 + rnd() * 0.05})`;
    g.beginPath();
    g.arc(px, py, 0.8 + rnd() * 1.4, 0, Math.PI * 2);
    g.fill();
  }

  const line = (pts, color, width, alpha, blur = 2) => {
    g.save();
    g.filter = `blur(${blur}px)`;
    g.strokeStyle = color;
    g.globalAlpha = alpha;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    pts.forEach(([x, y], i) => {
      const [px, py] = P(x, y);
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    });
    g.stroke();
    g.restore();
  };

  // Upper-lid crease, following the almond.
  const crease = [];
  for (let x = -1.25; x <= 1.25; x += 0.08) crease.push([x, topArc(x) + 0.34 + 0.05 * x * x]);
  line(crease, 'rgba(78,30,62,1)', 7, 0.6, 2);

  // Crow's feet.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const y0 = 0.05 + k * 0.1;
      line([[side * 1.3, y0], [side * 1.6, y0 + 0.05 * (k - 1)]], 'rgba(80,32,64,1)', 3, 0.5, 1);
    }
  }

  // Forehead lines (shock).
  for (let k = 0; k < 2; k++) {
    const pts = [];
    for (let x = -1.1; x <= 1.1; x += 0.1) pts.push([x, 1.45 + k * 0.14 + 0.02 * Math.sin(x * 9 + k)]);
    line(pts, 'rgba(96,40,72,1)', 4, 0.35, 2);
  }

  return toTex(c);
}

// Iris disc. Canvas full square = projected radius 0.55 (planarUV scale 1.1).
export function irisTexture(seed, S = 512) {
  const rnd = mulberry32(seed + 101);
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const cx = S / 2, cy = S / 2, R = S / 2;

  const grad = g.createRadialGradient(cx, cy, 0, cx, cy, R);
  grad.addColorStop(0, '#06050a');
  grad.addColorStop(0.2, '#0d0c16');
  grad.addColorStop(0.32, '#4f7090');
  grad.addColorStop(0.62, '#8aa9bf');
  grad.addColorStop(0.85, '#3a5068');
  grad.addColorStop(0.95, '#1b2436');
  grad.addColorStop(1, '#120e1a');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);

  const fibres = ['#c9dbe8', '#2b3f58', '#b7a06a', '#6f93ae'];
  for (let i = 0; i < 900; i++) {
    const a = rnd() * Math.PI * 2;
    const r0 = R * (0.24 + rnd() * 0.1), r1 = R * (0.5 + rnd() * 0.42);
    g.strokeStyle = fibres[(rnd() * fibres.length) | 0];
    g.globalAlpha = 0.15 + rnd() * 0.3;
    g.lineWidth = 1 + rnd() * 1.5;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a + 0.03) * r1, cy + Math.sin(a + 0.03) * r1);
    g.stroke();
  }
  g.globalAlpha = 1;

  g.strokeStyle = 'rgba(14,10,22,0.95)';
  g.lineWidth = S * 0.05;
  g.beginPath();
  g.arc(cx, cy, R * 0.94, 0, Math.PI * 2);
  g.stroke();

  return toTex(c);
}

// Cornea: window reflection with mullions, sitting upper-left of the pupil.
export function corneaTexture(S = 512) {
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  // Arched window pane: a flat bottom and a rounded top, like a real car or street window.
  // Kept outside the dilated pupil (canvas radius ~0.25) and inside the iris disc.
  const x0 = 0.12 * S, x1 = 0.34 * S, yb = 0.26 * S, yt = 0.06 * S;
  const cx = (x0 + x1) / 2, rad = (x1 - x0) / 2;
  const arched = () => {
    g.beginPath();
    g.moveTo(x0, yb);
    g.lineTo(x0, yt + rad);
    g.arc(cx, yt + rad, rad, Math.PI, 0);
    g.lineTo(x1, yb);
    g.closePath();
  };

  g.save();
  g.filter = 'blur(1.5px)';
  const grad = g.createLinearGradient(x0, yt, x1, yb);
  grad.addColorStop(0, 'rgba(240,250,255,0.95)');
  grad.addColorStop(1, 'rgba(190,220,240,0.7)');
  g.fillStyle = grad;
  arched();
  g.fill();
  g.restore();

  // One off-centre mullion, so it reads as a window pane rather than an icon.
  g.save();
  g.filter = 'blur(0.8px)';
  g.fillStyle = 'rgba(20,34,52,0.6)';
  const bw = 0.012 * S;
  g.fillRect(x0 + 0.5 * (x1 - x0), yt + rad * 0.6, bw, yb - yt - rad * 0.6);
  g.restore();

  // Small secondary glint lower-right of the window.
  g.save();
  g.filter = 'blur(2px)';
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.beginPath();
  g.ellipse(0.31 * S, 0.33 * S, 0.012 * S, 0.006 * S, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  return toTex(c);
}

// Sclera with fine red veins gathered around the front of the eye (sphere u ~ 0.25).
export function scleraTexture(seed, S = 512) {
  const rnd = mulberry32(seed + 303);
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');

  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, '#bfb5c6');
  grad.addColorStop(0.5, '#efe9f1');
  grad.addColorStop(1, '#bfb5c6');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);

  // Lid shadow band: the upper lid covers the top of the front of the eye, so darken above the equator.
  const shadow = g.createLinearGradient(0, 0.22 * S, 0, 0.5 * S);
  shadow.addColorStop(0, 'rgba(70,30,70,0)');
  shadow.addColorStop(0.45, 'rgba(70,30,70,0.6)');
  shadow.addColorStop(1, 'rgba(70,30,70,0)');
  g.fillStyle = shadow;
  g.fillRect(0, 0.22 * S, S, 0.28 * S);

  for (let i = 0; i < 110; i++) {
    let x = (0.25 + (rnd() - 0.5) * 0.22) * S;
    let y = (0.5 + (rnd() - 0.5) * 0.4) * S;
    let a = (rnd() - 0.5) * 1.2;
    g.strokeStyle = `rgba(186,60,86,${0.25 + rnd() * 0.2})`;
    g.lineWidth = 0.8 + rnd() * 1.2;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      a += (rnd() - 0.5) * 0.5;
      x += Math.cos(a) * S * 0.012;
      y += Math.sin(a) * S * 0.012;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return toTex(c);
}

export function softDotTexture(S = 64) {
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, S, S);
  return toTex(c);
}

export function shaftTexture(W = 256, H = 512) {
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, 'rgba(200,230,255,0)');
  grad.addColorStop(0.5, 'rgba(200,230,255,0.9)');
  grad.addColorStop(1, 'rgba(200,230,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  return toTex(c);
}

// Pupil with a soft edge, so the dilated disc doesn't read as a sticker.
export function pupilTexture(S = 256) {
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  rg.addColorStop(0, '#07050c');
  rg.addColorStop(0.82, '#120c18');
  rg.addColorStop(0.96, 'rgba(40,24,48,0.9)');
  rg.addColorStop(1, 'rgba(40,24,48,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, S, S);
  return toTex(c);
}

// Caustic light: bright, curved filaments on black, drawn so the pattern tiles seamlessly.
export function causticTexture(seed, S = 512) {
  const rnd = mulberry32(seed + 707);
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, S, S);
  g.lineCap = 'round';
  g.lineWidth = 2.2;
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, y = rnd() * S;
    const rr = 30 + rnd() * 90;
    const a0 = rnd() * Math.PI * 2, a1 = a0 + 1.2 + rnd() * 1.8;
    g.strokeStyle = `rgba(190,225,255,${0.25 + rnd() * 0.35})`;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      g.beginPath();
      g.arc(x + ox, y + oy, rr, a0, a1);
      g.stroke();
    }
  }
  const tex = toTex(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Film grain tile, seeded. Offset per frame so the grain moves like film.
export function grainTexture(seed, S = 256) {
  const rnd = mulberry32(seed + 909);
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  const img = g.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const v = (rnd() * 255) | 0;
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = toTex(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Surface light: bright wavy lines on transparent, tiled horizontally so it can scroll.
export function surfaceTexture(seed, W = 512, H = 128) {
  const rnd = mulberry32(seed + 1313);
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const y0 = (i + 0.5) * (H / 9) + (rnd() - 0.5) * 6;
    const amp = 3 + rnd() * 5, freq = (2 + Math.floor(rnd() * 3)) * Math.PI * 2 / W;
    const ph = rnd() * Math.PI * 2;
    g.strokeStyle = `rgba(210,235,255,${0.35 + rnd() * 0.4})`;
    g.lineWidth = 1.5 + rnd() * 2.5;
    for (const ox of [-W, 0, W]) {
      g.beginPath();
      for (let x = 0; x <= W; x += 4) {
        const y = y0 + Math.sin(x * freq + ph) * amp;
        if (x === 0) g.moveTo(x + ox, y); else g.lineTo(x + ox, y);
      }
      g.stroke();
    }
  }
  const tex = toTex(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
