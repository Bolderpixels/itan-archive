import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

let RI, RO, RP;                          // inner wall, outer wall, walking radius (set from the number of pieces)
const HEIGHT = 6.4, EYE = 2.1;
const PIC_H = 2.7, PIC_Y = 2.55;
const WALK_PHI = 0.16;                  // slight turn towards the outer wall

export function createGallery(container, data, hooks) {
  // the ring grows as projects are added, so pieces never crowd; the corridor keeps its width
  RO = Math.max(14.2, (data.series.length + data.works.length) * 4.25 / (Math.PI * 2));
  RI = RO - 7.6;
  RP = RO - 4.8;
  const shrink = 14.2 / RO;              // turns angles tuned for the small ring into the same distance
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 200);
  const anisotropy = renderer.capabilities.getMaxAnisotropy();

  const basic = (opts) => new THREE.MeshBasicMaterial({ toneMapped: false, ...opts });
  const canvasTexture = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anisotropy;
    return t;
  };

  /* ---------- the room ---------- */
  function gradient(stops) {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    stops.forEach(([at, col]) => grad.addColorStop(at, col));
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 256);
    return canvasTexture(c);
  }
  // the soft arched pool of light each picture hangs in
  function glowTexture(dark) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 384;
    const g = c.getContext('2d');
    g.shadowColor = dark ? 'rgba(255,250,240,.16)' : '#ffffff';
    g.shadowBlur = 34;
    g.fillStyle = dark ? 'rgba(255,250,240,.07)' : '#fffefb';
    g.beginPath();
    g.moveTo(48, 350);
    g.lineTo(48, 128);
    g.arc(128, 128, 80, Math.PI, 0);
    g.lineTo(208, 350);
    g.closePath();
    g.fill();
    return canvasTexture(c);
  }
  const glowMat = basic({ transparent: true, depthWrite: false });
  const glowGeo = new THREE.PlaneGeometry(1, 1);

  const room = [];
  function buildRoom(dark) {
    room.splice(0).forEach((m) => { scene.remove(m); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); });
    const wallStops = dark
      ? [[0, '#141413'], [0.3, '#232220'], [0.94, '#1d1c1b'], [1, '#121211']]
      : [[0, '#dcdbd5'], [0.28, '#efeeea'], [0.93, '#eae9e4'], [1, '#dfded9']];
    glowMat.map?.dispose();
    glowMat.map = glowTexture(dark);
    glowMat.needsUpdate = true;
    const add = (mesh) => { scene.add(mesh); room.push(mesh); return mesh; };

    for (const [r, side] of [[RO, THREE.BackSide], [RI, THREE.FrontSide]]) {
      const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, HEIGHT, 192, 1, true), basic({ map: gradient(wallStops), side })));
      m.position.y = HEIGHT / 2;
    }
    const floor = add(new THREE.Mesh(new THREE.RingGeometry(RI, RO, 192), basic({ color: dark ? '#1a1918' : '#dad9d4' })));
    floor.rotation.x = -Math.PI / 2;
    const ceil = add(new THREE.Mesh(new THREE.RingGeometry(RI, RO, 192), basic({ color: dark ? '#0f0f0e' : '#e4e3de' })));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = HEIGHT;
    const sky = add(new THREE.Mesh(new THREE.RingGeometry(RP + 0.3, RP + 0.9, 192), basic({ color: dark ? '#2c2b28' : '#ecebe6' })));
    sky.rotation.x = Math.PI / 2;
    sky.position.y = HEIGHT - 0.01;
    scene.background = new THREE.Color(dark ? '#141413' : '#eeede8');
  }

  /* ---------- soft shadow behind each frame ---------- */
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 256;
  {
    const g = shadowCanvas.getContext('2d');
    g.shadowColor = 'rgba(0,0,0,.16)';
    g.shadowBlur = 20;
    g.shadowOffsetY = 1000 + 8;
    g.fillStyle = '#000';
    g.fillRect(40, 40 - 1000, 176, 176);
  }
  const shadowMat = basic({ map: canvasTexture(shadowCanvas), transparent: true, depthWrite: false });

  /* ---------- labels and wall text ---------- */
  let ink = '#1b1a17';
  let dark = false;
  const DISPLAY = '"kon-tiki-aloha-jf", "Londrina Solid", "Oswald", sans-serif';
  const labels = [];
  function wrap(g, text, x, y, maxW, lh) {
    let line = '';
    for (const word of text.split(' ')) {
      const probe = line ? line + ' ' + word : word;
      if (g.measureText(probe).width > maxW && line) {
        g.fillText(line, x, y);
        line = word; y += lh;
      } else line = probe;
    }
    g.fillText(line, x, y);
    return y + lh;
  }
  function drawLabel(entry) {
    const { canvas, kind, work, series } = entry;
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, canvas.width, canvas.height);
    // plaques and wall text sit on small cards, like a gallery label
    g.fillStyle = kind === 'label' ? (dark ? '#262522' : '#fbfaf7') : (dark ? '#232220' : '#e8e7e2');
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = ink;
    if (kind === 'label') {
      g.font = '400 40px "EB Garamond", serif';
      g.fillText(data.artist, 22, 50);
      g.font = 'italic 400 40px "EB Garamond", serif';
      g.fillText(work.title, 22, 98);
      g.globalAlpha = 0.55;
      g.font = '400 22px "IBM Plex Mono", monospace';
      g.fillText(series.title.toUpperCase(), 22, 144);
      g.globalAlpha = 1;
    } else {
      g.font = `400 112px ${DISPLAY}`;
      let y = wrap(g, series.title.toUpperCase(), 40, 140, canvas.width - 80, 112);
      g.font = 'italic 400 42px "EB Garamond", serif';
      y = wrap(g, series.subtitle, 40, y - 30, canvas.width - 80, 50);
      g.font = '400 36px "EB Garamond", serif';
      y = wrap(g, series.story[0], 40, y + 40, canvas.width - 80, 48);
      g.globalAlpha = 0.55;
      g.font = '400 24px "IBM Plex Mono", monospace';
      g.fillText((data.artist + (series.year ? ' · ' + series.year : '')).toUpperCase(), 40, Math.min(y + 40, canvas.height - 30));
      g.globalAlpha = 1;
    }
    entry.texture.needsUpdate = true;
  }
  function textPlane(kind, cw, ch, w, h, extra) {
    const canvas = document.createElement('canvas');
    canvas.width = cw; canvas.height = ch;
    const texture = canvasTexture(canvas);
    const entry = { kind, canvas, texture, ...extra };
    labels.push(entry);
    drawLabel(entry);
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic({ map: texture }));
  }

  /* ---------- hanging ---------- */
  // Everything hangs on the outer wall, each piece in its own arch of light.
  // Each collection starts with its text card on the outer wall; its pictures alternate between the
  // outer wall and the inner wall, so there is art on both sides of the hall like the reference.
  const outer = [], inner = [];
  let slot = 0;
  data.series.forEach((series) => {
    outer.push({ type: 'text', series, slot: slot++ });
    data.works.filter((w) => w.series === series.id).forEach((work, i) => {
      (i % 3 === 1 ? inner : outer).push({ type: 'work', work, series, slot: slot++ });
    });
  });
  const SLOTS = slot;

  const loader = new THREE.TextureLoader();
  const clickable = [];
  const items = [];

  function hang(list, isOuter, offset) {
    list.forEach((entry, i) => {
      // s = distance walked (angle). Walking goes towards negative theta, so the centre stays on the left.
      const s = ((entry.slot + offset) / SLOTS) * Math.PI * 2;
      const theta = -s;
      const r = isOuter ? RO - 0.07 : RI + 0.07;
      const group = new THREE.Group();
      group.position.set(r * Math.cos(theta), 0, r * Math.sin(theta));
      group.lookAt(isOuter ? 0 : group.position.x * 2, 0, isOuter ? 0 : group.position.z * 2);
      scene.add(group);
      const item = { ...entry, s, isOuter, group, width: PIC_H * 0.75 };
      items.push(item);

      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.position.set(0, PIC_Y + 0.35, 0.006);
      group.add(glow);

      if (entry.type === 'text') {
        glow.scale.set(3.9, 5.2, 1);
        const card = textPlane('text', 700, 960, 1.9, 1.9 * 960 / 700, { series: entry.series });
        card.position.set(0, PIC_Y, 0.02);
        card.userData.item = item;
        group.add(card);
        clickable.push(card);
        item.mesh = card;
        item.width = 1.9;
        return;
      }

      const pic = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic({ color: '#cfcdc6' }));
      pic.position.set(0, PIC_Y, 0.035);
      pic.userData.item = item;
      const mount = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic({ color: '#fbfaf7' }));
      mount.position.set(0, PIC_Y, 0.025);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
      shadow.position.set(0, PIC_Y, 0.012);
      const label = textPlane('label', 640, 180, 1.45, 1.45 * 180 / 640, { work: entry.work, series: entry.series });
      const size = (w, h) => {
        item.width = w;
        glow.scale.set(w + 1.9, h + 2.5, 1);
        pic.scale.set(w, h, 1);
        mount.scale.set(w + 0.02, h + 0.02, 1);
        shadow.scale.set((w + 0.02) * 1.22, (h + 0.02) * 1.22, 1);
        label.position.set(-w / 2 + 0.725, PIC_Y - h / 2 - 0.32, 0.03);
      };
      size(PIC_H * 0.75, PIC_H);
      group.add(shadow, mount, pic, label);
      clickable.push(pic);
      item.mesh = pic;

      loader.load(`images/thumb/${entry.work.id}.jpg`, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = anisotropy;
        pic.material.map = tex;
        pic.material.color.set('#ffffff');
        pic.material.needsUpdate = true;
        size(PIC_H * tex.image.width / tex.image.height, PIC_H);
      });
    });
  }
  hang(outer, true, 0);
  hang(inner, false, 0);

  /* ---------- camera ---------- */
  const TAU = Math.PI * 2;
  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const state = { s: -0.3 * shrink, r: RP, phi: WALK_PHI, y: EYE };
  let walkTarget = -0.3 * shrink;
  let focused = null;
  let pointer = { x: 0, y: 0 };
  let running = false;
  let lastSeries = null;
  let introStart = 0;
  let lastInput = 0, lastTick = 0;
  const DRIFT = 0.0085;   // radians a second: about one picture every thirty-five seconds
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function focusPose(item) {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fit = Math.max((PIC_H + 2.1) / (2 * tan), (item.width + 0.5) / (2 * tan * camera.aspect));
    const dist = Math.min(fit, RO - RI - 0.45);
    return {
      s: item.s,
      r: item.isOuter ? RO - dist : RI + dist,
      phi: item.isOuter ? Math.PI / 2 : -Math.PI / 2,
      y: PIC_Y - 0.62,
    };
  }

  function focus(item) {
    focused = item;
    walkTarget = state.s + wrapAngle(item.s - state.s);
    hooks.onFocus(item);
  }
  function unfocus() {
    if (!focused) return;
    focused = null;
    walkTarget = state.s;
    hooks.onFocus(null);
  }
  function walk(delta) {
    lastInput = performance.now();
    if (focused) unfocus();
    walkTarget += delta;
  }
  function step(dir) {
    // from the hall, the arrows glide one picture along the wall, slowly, without stopping to focus
    if (!focused) { walk(dir * (TAU / SLOTS)); return; }
    const works = items.filter((i) => i.type === 'work').sort((a, b) => a.s - b.s);
    const n = works.length;
    let index;
    if (focused?.type === 'work') index = (works.indexOf(focused) + dir + n) % n;
    else {
      const ahead = works.map((w) => ((wrapAngle(w.s - state.s) * dir) + TAU) % TAU);
      index = ahead.indexOf(Math.min(...ahead.map((a) => (a < 0.02 ? TAU : a))));
    }
    focus(works[index < 0 ? 0 : index]);
  }
  function focusSeries(id) {
    const item = items.find((i) => i.type === 'text' && i.series.id === id);
    if (item) focus(item);
  }

  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    const goal = focused ? focusPose(focused) : { s: walkTarget, r: RP, phi: WALK_PHI, y: EYE };
    const k = focused || state.focusEase ? 0.075 : 0.028;
    state.focusEase = focused ? 1 : (Math.abs(state.r - RP) > 0.05 ? 1 : 0);
    if (!introStart) introStart = performance.now();
    const nowMs = performance.now();
    const dt = Math.min(0.1, (nowMs - (lastTick || nowMs)) / 1000);
    lastTick = nowMs;
    // keep walking the hall on its own, very slowly, until the visitor takes over
    if (!reducedMotion && !focused && !document.hidden && nowMs - lastInput > 3500) walkTarget += dt * DRIFT * shrink;
    const intro = reducedMotion ? 1 : Math.min(1, (nowMs - introStart) / 16000);
    const z = 0.84 + 0.16 * (1 - Math.pow(1 - intro, 2));
    if (Math.abs(camera.zoom - z) > 0.0005) { camera.zoom = z; camera.updateProjectionMatrix(); }
    state.s += (goal.s - state.s) * k;
    state.r += (goal.r - state.r) * k;
    state.phi += (goal.phi - state.phi) * k;
    state.y += (goal.y - state.y) * k;

    const theta = -state.s;
    const out = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta));
    const fwd = new THREE.Vector3(Math.sin(theta), 0, -Math.cos(theta));
    const phi = state.phi + (focused ? 0 : pointer.x * 0.16);
    const dir = fwd.multiplyScalar(Math.cos(phi)).add(out.clone().multiplyScalar(Math.sin(phi)));
    camera.position.copy(out.multiplyScalar(state.r)).setY(state.y);
    camera.lookAt(camera.position.x + dir.x, state.y - (focused ? 0 : pointer.y * 0.04), camera.position.z + dir.z);
    renderer.render(scene, camera);

    let near = null, best = Infinity;
    for (const item of items) {
      const d = Math.abs(wrapAngle(item.s - (state.s + (focused ? 0 : 0.35))));
      if (d < best) { best = d; near = item; }
    }
    const series = (focused || near).series;
    if (series !== lastSeries) { lastSeries = series; hooks.onSeries(series); }
  }

  /* ---------- input ---------- */
  const ray = new THREE.Raycaster();
  const el = renderer.domElement;
  const pick = (e) => {
    const b = el.getBoundingClientRect();
    ray.setFromCamera({ x: ((e.clientX - b.left) / b.width) * 2 - 1, y: -((e.clientY - b.top) / b.height) * 2 + 1 }, camera);
    // include the walls so a painting hidden behind a wall cannot be clicked
    const hit = ray.intersectObjects([...clickable, ...room], false)[0];
    return hit?.object.userData.item || null;
  };

  let drag = null;
  el.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    const b = el.getBoundingClientRect();
    pointer = { x: ((e.clientX - b.left) / b.width) * 2 - 1, y: ((e.clientY - b.top) / b.height) * 2 - 1 };
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved > 8) walk((dy - dx) * 0.0022);
      drag.x = e.clientX; drag.y = e.clientY;
      hooks.onHover(null);
    } else if (e.pointerType === 'mouse') {
      const item = pick(e);
      el.style.cursor = item ? 'pointer' : 'grab';
      hooks.onHover(item, e, item === focused);
    }
  });
  el.addEventListener('pointerup', (e) => {
    const click = drag && drag.moved <= 8;
    drag = null;
    if (!click) return;
    const item = pick(e);
    if (!item) return unfocus();
    if (item === focused) {
      if (item.type === 'work') hooks.onOpen(item.work, screenRect(item));
      else hooks.onSeriesOpen(item.series);
    } else focus(item);
  });
  el.addEventListener('pointercancel', () => { drag = null; });
  el.addEventListener('pointerleave', () => { pointer = { x: 0, y: 0 }; hooks.onHover(null); });
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    walk((e.deltaY + e.deltaX) * (e.deltaMode === 1 ? 16 : 1) * 0.00075);
  }, { passive: false });

  function screenRect(item) {
    const b = el.getBoundingClientRect();
    item.mesh.updateWorldMatrix(true, false);
    const pts = [[-0.5, 0.5], [0.5, -0.5]].map(([x, y]) => {
      const v = new THREE.Vector3(x, y, 0).applyMatrix4(item.mesh.matrixWorld).project(camera);
      return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height };
    });
    return { left: pts[0].x, top: pts[0].y, width: pts[1].x - pts[0].x, height: pts[1].y - pts[0].y };
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 80 : 72;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);

  function setDark(isDark) {
    dark = isDark;
    ink = dark ? '#eceae3' : '#1b1a17';
    buildRoom(dark);
    labels.forEach(drawLabel);
  }

  setDark(document.documentElement.dataset.theme === 'dark');
  resize();
  const redraw = () => labels.forEach(drawLabel);
  document.fonts.ready.then(redraw);
  document.fonts.load(`400 40px ${DISPLAY}`).then(redraw, () => {});

  return {
    start() { if (!running) { running = true; resize(); frame(); } },
    stop() { running = false; hooks.onHover(null); },
    step, unfocus, walk, setDark, focusSeries,
    get focused() { return focused; },
  };
}
