// The collection page: photographs clipped to a sagging string that you walk along.
// Wheel, drag, swipe, arrow keys and the sway slider all work; the middle sheet opens when tapped.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pad = (n) => String(n).padStart(2, '0');

export function mountLine(root, { works, thumb, onOpen, startAt = 0 }) {
  const sheets = works.map((work) => {
    const el = document.createElement('button');
    el.className = 'sheet';
    el.type = 'button';
    el.setAttribute('aria-label', work.title);
    const img = new Image();
    img.src = thumb(work);
    img.alt = '';
    img.draggable = false;
    el.appendChild(img);
    return { work, el, img, aspect: 0.75, w: 0, h: 0 };
  });
  const stage = root.querySelector('.line-sheets');
  const path = root.querySelector('.line-string path');
  const cap = root.querySelector('.line-cap');
  const count = root.querySelector('.line-count');
  const slider = root.querySelector('.sway input');
  sheets.forEach((s) => {
    stage.appendChild(s.el);
    s.img.onload = () => { s.aspect = s.img.naturalWidth / s.img.naturalHeight; layout(); };
  });

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let amp = reduce ? 0 : Number(localStorage.getItem('itan.sway') ?? 0.6);
  slider.value = amp;
  slider.oninput = () => { amp = Number(slider.value); try { localStorage.setItem('itan.sway', amp); } catch { /* private mode */ } };

  let W = 0, H = 0, sheetH = 0, topY = 0, sag = 0;
  let offsets = [];
  let pos = clamp(startAt, 0, works.length - 1), target = pos, prev = pos, swing = 0;
  let touching = false, idleSince = 0, vel = 0;

  function layout() {
    W = root.clientWidth; H = root.clientHeight;
    if (!W || !H) return;
    const headEl = root.querySelector('.line-head');
    const head = headEl.offsetTop + headEl.offsetHeight;
    const foot = root.querySelector('.cl-foot').offsetHeight;
    sheetH = clamp(H - head - foot - 120, 160, Math.min(W * 0.8, 520));
    topY = head + 26;
    sag = clamp(H * 0.035, 8, 30);
    let x = 0;
    offsets = sheets.map((s) => {
      s.h = sheetH; s.w = sheetH * s.aspect;
      const c = x + s.w / 2;
      x += s.w + sheetH * 0.16;
      return c;
    });
    sheets.forEach((s) => { s.el.style.width = s.w + 'px'; s.el.style.height = s.h + 'px'; });
    draw(performance.now());
  }

  const centreX = (p) => {
    const i = clamp(Math.floor(p), 0, works.length - 1), j = Math.min(i + 1, works.length - 1);
    return lerp(offsets[i], offsets[j], clamp(p - i, 0, 1));
  };
  const stringY = (x) => topY + sag * (1 - Math.pow(clamp((x - W / 2) / (W * 0.65), -1, 1), 2));

  function draw(now) {
    if (!offsets.length) return;
    const t = now / 1000;
    const here = centreX(pos);
    let d = `M -20 ${stringY(-20)}`;
    for (let x = 0; x <= W + 20; x += 24) d += ` L ${x} ${stringY(x).toFixed(1)}`;
    path.setAttribute('d', d);

    const mid = clamp(Math.round(pos), 0, works.length - 1);
    sheets.forEach((s, i) => {
      const dx = offsets[i] - here;
      const x = W / 2 + dx;
      const near = Math.abs(x - W / 2) > W * 0.9;
      s.el.hidden = near;
      if (near) return;
      const off = i - pos;
      const slope = (stringY(x + 6) - stringY(x - 6)) / 12;
      const idle = Math.sin(t * 1.15 + i * 0.9) * 1.7 + Math.sin(t * 0.6 + i * 2.1) * 1.1;
      const angle = Math.atan(slope) * 57.3 + amp * (idle + swing * (0.55 + Math.abs(off) * 0.12));
      const tilt = clamp(-(x - W / 2) / W * 42, -34, 34);
      const scale = 1 + 0.11 * Math.max(0, 1 - Math.abs(off));
      s.el.style.transform = `translate3d(${(x - s.w / 2).toFixed(1)}px, ${(stringY(x) - 2).toFixed(1)}px, 0) rotate(${angle.toFixed(2)}deg) rotateY(${tilt.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      s.el.style.zIndex = 100 - Math.round(Math.abs(off) * 10);
      s.el.classList.toggle('mid', i === mid);
    });

    const label = works[mid].title;
    if (cap.textContent !== label) cap.textContent = label;
    const n = `${pad(mid + 1)}`;
    if (count.dataset.n !== n) {
      count.dataset.n = n;
      count.innerHTML = `${n}<i></i>${pad(works.length)}`;
    }
  }

  let raf = 0;
  function frame(now) {
    if (!root.isConnected) return;
    raf = requestAnimationFrame(frame);
    if (!touching) {
      if (idleSince && now - idleSince > 90 && target === null) target = clamp(Math.round(pos + vel * 9), 0, works.length - 1);
      if (target !== null) pos += (target - pos) * 0.12;
      vel *= 0.9;
    }
    const dpos = pos - prev;
    prev = pos;
    swing += ((-dpos * 260) - swing) * 0.12;
    swing = clamp(swing, -18, 18);
    draw(now);
  }

  /* ---------- input ---------- */
  const spacing = () => (sheetH * 0.75 + sheetH * 0.16);
  const nudge = (dpos) => {
    pos = clamp(pos + dpos, -0.3, works.length - 0.7);
    vel = dpos; target = null; idleSince = performance.now();
  };
  const go = (index) => { target = clamp(index, 0, works.length - 1); idleSince = 0; };
  const open = () => {
    const s = sheets[clamp(Math.round(pos), 0, works.length - 1)];
    onOpen(s.work, s.img.getBoundingClientRect());
  };

  const onWheel = (e) => {
    e.preventDefault();
    nudge(((e.deltaX || 0) + e.deltaY) * (e.deltaMode === 1 ? 16 : 1) / (spacing() * 3.4));
  };
  let drag = null;
  const onDown = (e) => {
    drag = { x: e.clientX, moved: 0, id: e.pointerId };
    touching = true; target = null; vel = 0;
  };
  const onMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    drag.x = e.clientX; drag.moved += Math.abs(dx);
    if (drag.moved > 6) {
      pos = clamp(pos - dx / spacing(), -0.3, works.length - 0.7);
      vel = -dx / spacing();
    }
  };
  const onUp = (e) => {
    if (!drag) return;
    const click = drag.moved <= 6;
    drag = null; touching = false; idleSince = performance.now();
    if (!click) return;
    const sheet = e.target.closest?.('.sheet');
    if (!sheet) return;
    const index = sheets.findIndex((s) => s.el === sheet);
    if (index === Math.round(pos)) open(); else go(index);
  };
  const onKey = (e) => {
    if (e.target.matches('input, select, textarea') || root.querySelector('.line-story:not([hidden])')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(Math.round(pos) + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(Math.round(pos) - 1);
    else if (e.key === 'Enter' && e.target === document.body) open();
  };

  stage.addEventListener('wheel', onWheel, { passive: false });
  stage.addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('keydown', onKey);
  const ro = new ResizeObserver(layout);
  ro.observe(root);
  layout();
  raf = requestAnimationFrame(frame);

  return {
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      removeEventListener('keydown', onKey);
    },
    get index() { return clamp(Math.round(pos), 0, works.length - 1); },
    go,
  };
}
