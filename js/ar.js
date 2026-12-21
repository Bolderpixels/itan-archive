// "See it on your wall": builds a real-size model of the print (a .glb made in the browser)
// and hands it to the phone's own AR viewer, placed on a wall.

const MODEL_VIEWER = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';
const QR_LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
const IN = 0.0254;

const loadScript = (src, module) => new Promise((resolve, reject) => {
  const s = document.createElement('script');
  if (module) s.type = 'module';
  s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Could not load ' + src));
  document.head.appendChild(s);
});

/* ---------- a tiny .glb writer: one textured print plus optional frame boxes ---------- */
function box(x0, x1, y0, y1, z0, z1) {
  const f = [ // [normal, 4 corners] counter-clockwise seen from outside
    [[0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    [[0, 0, -1], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    [[1, 0, 0], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
    [[-1, 0, 0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    [[0, 1, 0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
    [[0, -1, 0], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
  ];
  return f;
}

function mesh(faces, uvs) {
  const pos = [], nor = [], uv = [], idx = [];
  faces.forEach(([n, ...c], i) => {
    const base = pos.length / 3;
    c.forEach((p, k) => { pos.push(...p); nor.push(...n); uv.push(...(uvs ? uvs[k] : [0, 0])); });
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  return { pos, nor, uv, idx };
}

async function buildGLB({ src, widthIn, heightIn, frame }) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const scale = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
  const cv = document.createElement('canvas');
  cv.width = Math.round(img.naturalWidth * scale); cv.height = Math.round(img.naturalHeight * scale);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  const jpg = new Uint8Array(await (await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer());

  const w = widthIn * IN, h = heightIn * IN;
  const rim = frame === 'classic' ? 3.1 * IN : 0;
  const depth = frame === 'classic' ? 0.03 : frame === 'canvas' ? 0.035 : 0.003;
  const hw = w / 2, hh = h / 2;

  // print face, UV origin at the top left
  const face = [[0, 0, 1], [-hw, -hh, depth + 0.0005], [hw, -hh, depth + 0.0005], [hw, hh, depth + 0.0005], [-hw, hh, depth + 0.0005]];
  const printMesh = mesh([face], [[0, 1], [1, 1], [1, 0], [0, 0]]);

  // frame: the four bars of a classic frame, or the sides of a canvas block
  const bars = [];
  if (frame === 'classic') {
    const ox = hw + rim, oy = hh + rim;
    bars.push(box(-ox, ox, hh, oy, 0, depth), box(-ox, ox, -oy, -hh, 0, depth), box(-ox, -hw, -hh, hh, 0, depth), box(hw, ox, -hh, hh, 0, depth));
  } else bars.push(box(-hw, hw, -hh, hh, 0, depth));
  const frameMesh = mesh(bars.flat());
  if (frame === 'classic') { // a thin mat behind the print so no wall shows through
    const mat = mesh([[[0, 0, 1], [-hw, -hh, depth - 0.004], [hw, -hh, depth - 0.004], [hw, hh, depth - 0.004], [-hw, hh, depth - 0.004]]]);
    const off = frameMesh.pos.length / 3;
    frameMesh.pos.push(...mat.pos); frameMesh.nor.push(...mat.nor); frameMesh.uv.push(...mat.uv);
    mat.idx.forEach((i) => frameMesh.idx.push(i + off));
  }

  // pack the binary buffer
  const chunks = [];
  let len = 0;
  const view = (typed, target) => {
    const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength);
    const pad = (4 - (bytes.length % 4)) % 4;
    const data = new Uint8Array(bytes.length + pad); data.set(bytes);
    chunks.push(data);
    const v = { buffer: 0, byteOffset: len, byteLength: bytes.length, ...(target ? { target } : {}) };
    len += data.length;
    return v;
  };
  const bufferViews = [], accessors = [];
  const accessor = (typed, type, componentType, count, target, withBounds) => {
    bufferViews.push(view(typed, target));
    const a = { bufferView: bufferViews.length - 1, componentType, count, type };
    if (withBounds) {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < typed.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], typed[i + k]); max[k] = Math.max(max[k], typed[i + k]); }
      a.min = min; a.max = max;
    }
    accessors.push(a);
    return accessors.length - 1;
  };
  const prim = (m, material, uvToo) => {
    const attributes = {
      POSITION: accessor(new Float32Array(m.pos), 'VEC3', 5126, m.pos.length / 3, 34962, true),
      NORMAL: accessor(new Float32Array(m.nor), 'VEC3', 5126, m.nor.length / 3, 34962),
    };
    if (uvToo) attributes.TEXCOORD_0 = accessor(new Float32Array(m.uv), 'VEC2', 5126, m.uv.length / 2, 34962);
    return { attributes, indices: accessor(new Uint16Array(m.idx), 'SCALAR', 5123, m.idx.length, 34963), material };
  };
  const primitives = [prim(printMesh, 0, true), prim(frameMesh, 1, false)];
  bufferViews.push(view(jpg));
  const imageView = bufferViews.length - 1;

  const frameColor = frame === 'canvas' ? [0.9, 0.88, 0.84, 1] : [0.08, 0.07, 0.06, 1];
  const json = {
    asset: { version: '2.0', generator: 'Itan Archive' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives }],
    materials: [
      { pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.85 }, doubleSided: true },
      { pbrMetallicRoughness: { baseColorFactor: frameColor, metallicFactor: 0, roughnessFactor: 0.6 }, doubleSided: true },
    ],
    textures: [{ source: 0, sampler: 0 }],
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }],
    images: [{ bufferView: imageView, mimeType: 'image/jpeg' }],
    accessors, bufferViews, buffers: [{ byteLength: len }],
  };
  let js = new TextEncoder().encode(JSON.stringify(json));
  const jpad = (4 - (js.length % 4)) % 4;
  if (jpad) { const p = new Uint8Array(js.length + jpad).fill(32); p.set(js); js = p; }
  const total = 12 + 8 + js.length + 8 + len;
  const out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, js.length, true); dv.setUint32(16, 0x4e4f534a, true); out.set(js, 20);
  const bo = 20 + js.length;
  dv.setUint32(bo, len, true); dv.setUint32(bo + 4, 0x004e4942, true);
  let at = bo + 8;
  chunks.forEach((c) => { out.set(c, at); at += c.length; });
  return new Blob([out], { type: 'model/gltf-binary' });
}

/* ---------- launch the phone's AR viewer ---------- */
let viewer = null;
let blobUrl = null;

export async function launchAR(opts) {
  if (!customElements.get('model-viewer')) await loadScript(MODEL_VIEWER, true);
  await customElements.whenDefined('model-viewer');
  const blob = await buildGLB(opts);
  if (blobUrl) URL.revokeObjectURL(blobUrl);
  blobUrl = URL.createObjectURL(blob);
  if (!viewer) {
    viewer = document.createElement('model-viewer');
    viewer.setAttribute('ar', '');
    viewer.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
    viewer.setAttribute('ar-placement', 'wall');
    viewer.setAttribute('ar-scale', 'fixed');
    viewer.setAttribute('loading', 'eager');
    viewer.setAttribute('reveal', 'auto');
    viewer.setAttribute('alt', 'The print on your wall');
    viewer.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;';
    document.body.appendChild(viewer);
  }
  const loaded = new Promise((res) => viewer.addEventListener('load', res, { once: true }));
  viewer.src = blobUrl;
  await Promise.race([loaded, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 12000))]);
  if (!viewer.canActivateAR) throw new Error('AR is not available on this device');
  viewer.activateAR();
}

/* ---------- QR code for desktop ---------- */
export async function qrSvg(text) {
  if (!window.qrcode) await loadScript(QR_LIB);
  const qr = window.qrcode(0, 'M');
  qr.addData(text); qr.make();
  return qr.createSvgTag({ cellSize: 6, margin: 0, scalable: true });
}
