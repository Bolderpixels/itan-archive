// Info page: the portrait fades back as the story scrolls over it, and the project covers
// turn slowly on a 3D ring.
export function mountInfo(root) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const story = root.querySelector('.a-story');
  const pin = root.querySelector('.a-pin');
  const ring = root.querySelector('.ring');
  const scene = root.querySelector('.ring-scene');
  const panels = [...ring.children];
  const caption = root.querySelector('.ring-name');
  const open = root.querySelector('.ring-open');
  const step = 360 / panels.length;

  const onScroll = () => {
    const p = Math.min(1, Math.max(0, -story.getBoundingClientRect().top + pin.offsetTop) / (innerHeight * 0.45));
    story.style.setProperty('--fade', p.toFixed(3));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  let radius = 0;
  const resize = () => {
    const w = panels[0].offsetWidth;
    radius = Math.max(w * 1.05, (w * 0.75) / Math.tan(Math.PI / panels.length));
  };
  const ro = new ResizeObserver(resize);
  ro.observe(scene);
  resize();

  let angle = 0, target = null, hover = false, drag = null, moved = 0, last = 0, front = -1, raf = 0, rest = 0;
  const frame = (now) => {
    if (!root.isConnected) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    if (target !== null) {
      angle += (target - angle) * 0.09;
      if (Math.abs(target - angle) < 0.1) { angle = target; target = null; rest = now + 2500; }
    } else if (!reduce && !hover && !drag && now > rest) angle -= dt * 7;   // degrees a second
    ring.style.transform = `translateZ(${-radius}px) rotateY(${angle}deg)`;
    panels.forEach((el, i) => {
      // each cover also swings a little by itself, so its edge shows
      const swing = reduce ? -14 : Math.sin(now / 1400 + i * 1.7) * 24;
      el.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px) rotateY(${swing}deg)`;
    });
    const i = ((Math.round(-angle / step) % panels.length) + panels.length) % panels.length;
    if (i !== front) {
      front = i;
      caption.textContent = panels[i].dataset.title;
      open.setAttribute('href', panels[i].getAttribute('href'));
    }
  };
  raf = requestAnimationFrame(frame);

  const turn = (dir) => { target = (Math.round((target ?? angle) / step) - dir) * step; };
  root.querySelector('.ring-prev').addEventListener('click', () => turn(-1));
  root.querySelector('.ring-next').addEventListener('click', () => turn(1));
  scene.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  scene.addEventListener('pointerleave', () => { hover = false; });
  scene.addEventListener('pointerdown', (e) => { drag = { x: e.clientX }; moved = 0; target = null; });
  const move = (e) => {
    if (!drag) return;
    const d = e.clientX - drag.x;
    drag.x = e.clientX;
    moved += Math.abs(d);
    angle += d * 0.3;
  };
  const up = () => { if (drag) { drag = null; if (moved > 8) turn(0); } };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  // a swipe must not open the project under the finger
  scene.addEventListener('click', (e) => { if (moved > 8) e.preventDefault(); });

  return {
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect();
      removeEventListener('scroll', onScroll);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    },
  };
}
