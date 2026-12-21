// Info page hero: the portrait as a slightly displaced 3D surface that tilts with the pointer,
// with hand-drawn scribble lines (found from the photo's edges) that boil over it.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const CROP = { x: 0.1, y: 0.09, w: 0.8, h: 0.66 };   // head and chest of the portrait
const rand = (a, b) => a + Math.random() * (b - a);

const VERT = `
  uniform sampler2D depth; uniform float amount;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float d = texture2D(depth, uv).r;
    vec3 p = position + vec3(0.0, 0.0, d * amount);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const MASK = `
  float mask(vec2 uv) {
    float e = length((uv - vec2(0.5, 0.5)) / vec2(0.5, 0.5));
    return 1.0 - smoothstep(0.3, 1.0, e);
  }`;
const FRAG_PHOTO = `
  uniform sampler2D map; varying vec2 vUv; ${MASK}
  void main() { vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb, mask(vUv)); }`;
const FRAG_INK = `
  uniform sampler2D map; varying vec2 vUv; ${MASK}
  void main() { vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb, c.a * mask(vUv)); }`;

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

export async function mountAbout(stage, src) {
  const img = await loadImage(src);
  const sw = img.naturalWidth * CROP.w, sh = img.naturalHeight * CROP.h;
  const aspect = sw / sh;

  // colour texture
  const W = 760, H = Math.round(W / aspect);
  const photo = document.createElement('canvas');
  photo.width = W; photo.height = H;
  photo.getContext('2d').drawImage(img, img.naturalWidth * CROP.x, img.naturalHeight * CROP.y, sw, sh, 0, 0, W, H);

  // small grey copy for edges and depth
  const gw = 190, gh = Math.round(gw / aspect);
  const small = document.createElement('canvas');
  small.width = gw; small.height = gh;
  const sctx = small.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(photo, 0, 0, gw, gh);
  const px = sctx.getImageData(0, 0, gw, gh).data;
  const grey = new Float32Array(gw * gh);
  for (let i = 0; i < grey.length; i++) grey[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;

  // depth: a soft egg shape, bulged where the picture is light, blurred by scaling down and up
  const dc = document.createElement('canvas');
  dc.width = 128; dc.height = Math.round(128 / aspect);
  const dx = dc.getContext('2d');
  const tiny = document.createElement('canvas'); tiny.width = 18; tiny.height = Math.round(18 / aspect);
  tiny.getContext('2d').drawImage(photo, 0, 0, tiny.width, tiny.height);
  dx.imageSmoothingQuality = 'high';
  dx.drawImage(tiny, 0, 0, dc.width, dc.height);
  dx.globalCompositeOperation = 'multiply';
  const g = dx.createRadialGradient(dc.width / 2, dc.height * 0.42, 4, dc.width / 2, dc.height * 0.5, dc.width * 0.62);
  g.addColorStop(0, '#fff'); g.addColorStop(0.7, '#777'); g.addColorStop(1, '#000');
  dx.fillStyle = g; dx.fillRect(0, 0, dc.width, dc.height);
  const depthTex = new THREE.CanvasTexture(dc);

  // scribbles: short strokes along the edges, two variants that swap to look hand-drawn
  const sobel = (x, y) => {
    const i = (xx, yy) => grey[Math.min(gh - 1, Math.max(0, yy)) * gw + Math.min(gw - 1, Math.max(0, xx))];
    const gx = -i(x - 1, y - 1) - 2 * i(x - 1, y) - i(x - 1, y + 1) + i(x + 1, y - 1) + 2 * i(x + 1, y) + i(x + 1, y + 1);
    const gy = -i(x - 1, y - 1) - 2 * i(x, y - 1) - i(x + 1, y - 1) + i(x - 1, y + 1) + 2 * i(x, y + 1) + i(x + 1, y + 1);
    return [gx, gy];
  };
  let maxMag = 0;
  for (let y = 1; y < gh - 1; y += 2) for (let x = 1; x < gw - 1; x += 2) { const [a, b] = sobel(x, y); maxMag = Math.max(maxMag, Math.hypot(a, b)); }
  const k = W / gw;
  const makeInk = (color) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.strokeStyle = color; ctx.lineCap = 'round';
    for (let n = 0; n < 9000; n++) {
      const x = Math.floor(rand(2, gw - 2)), y = Math.floor(rand(2, gh - 2));
      const e = Math.hypot((x / gw - 0.5) / 0.5, (y / gh - 0.5) / 0.5);
      if (e > 0.95) continue;
      const [a, b] = sobel(x, y);
      const mag = Math.hypot(a, b);
      if (mag < maxMag * rand(0.16, 0.6)) continue;
      const tx = -b / mag, ty = a / mag, len = rand(5, 15) * k * 0.6;
      const cx = x * k, cy = y * k, jx = rand(-2, 2), jy = rand(-2, 2);
      ctx.globalAlpha = rand(0.55, 0.95);
      ctx.lineWidth = rand(0.8, 1.8);
      ctx.beginPath();
      ctx.moveTo(cx - tx * len / 2, cy - ty * len / 2);
      ctx.quadraticCurveTo(cx + jx, cy + jy, cx + tx * len / 2, cy + ty * len / 2);
      ctx.stroke();
    }
    return c;
  };
  const inkColor = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#111';
  let inks = [makeInk(inkColor()), makeInk(inkColor())];
  const inkTex = new THREE.CanvasTexture(inks[0]);

  // scene
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, aspect, 0.1, 20);
  camera.position.set(0, 0, 4.6);
  const pivot = new THREE.Group();
  scene.add(pivot);
  const geo = new THREE.PlaneGeometry(2 * aspect, 2, 150, 150);
  const photoTex = new THREE.CanvasTexture(photo);
  photoTex.colorSpace = THREE.SRGBColorSpace;
  const matPhoto = new THREE.ShaderMaterial({ uniforms: { map: { value: photoTex }, depth: { value: depthTex }, amount: { value: 0.34 } }, vertexShader: VERT, fragmentShader: FRAG_PHOTO, transparent: true });
  const matInk = new THREE.ShaderMaterial({ uniforms: { map: { value: inkTex }, depth: { value: depthTex }, amount: { value: 0.36 } }, vertexShader: VERT, fragmentShader: FRAG_INK, transparent: true, depthWrite: false });
  pivot.add(new THREE.Mesh(geo, matPhoto), new THREE.Mesh(geo, matInk));

  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole portrait in view whatever the box shape
    const need = 2.0 / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const needW = (2 * aspect * 1.0) / (2 * Math.tan((camera.fov * Math.PI) / 360)) / camera.aspect;
    camera.position.z = Math.max(need, needW);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  // look at the pointer; sway on its own when nobody is moving
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tx = 0, ty = 0, lastMove = -9999;
  const onMove = (e) => {
    const r = stage.getBoundingClientRect();
    tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth * 0.45)));
    ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (innerHeight * 0.5)));
    lastMove = performance.now();
  };
  addEventListener('pointermove', onMove);

  const rebuild = () => { inks = [makeInk(inkColor()), makeInk(inkColor())]; inkTex.image = inks[0]; inkTex.needsUpdate = true; };
  const mo = new MutationObserver(rebuild);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  let raf = 0, flip = 0, lastFlip = 0, ry = 0, rx = 0;
  const frame = (now) => {
    if (!stage.isConnected) return;
    raf = requestAnimationFrame(frame);
    const idle = now - lastMove > 2200;
    const t = now / 1000;
    const wantY = reduce ? 0 : (idle ? Math.sin(t * 0.7) * 0.26 : tx * 0.42);
    const wantX = reduce ? 0 : (idle ? Math.cos(t * 0.5) * 0.08 : ty * 0.22);
    ry += (wantY - ry) * 0.06; rx += (wantX - rx) * 0.06;
    pivot.rotation.set(rx, ry, 0);
    if (!reduce && now - lastFlip > 170) { lastFlip = now; flip ^= 1; inkTex.image = inks[flip]; inkTex.needsUpdate = true; }
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return {
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect();
      removeEventListener('pointermove', onMove);
      renderer.dispose(); geo.dispose(); renderer.domElement.remove();
    },
  };
}
