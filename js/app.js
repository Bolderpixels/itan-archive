const data = window.ITAN;
const PORTFOLIO = !!data.portfolio;
document.documentElement.classList.toggle("portfolio", PORTFOLIO);
if (PORTFOLIO) document.getElementById("navShop").textContent = "Work";
const P = data.pricing;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const seriesOf = (id) => data.series.find((s) => s.id === id);
const workOf = (id) => data.works.find((w) => w.id === id);
const worksIn = (id) => data.works.filter((w) => w.series === id);
const thumb = (w) => `images/thumb/${w.id}.jpg`;
const full = (w) => `images/web/${w.id}.jpg`;

/* ---------- storage ---------- */
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('itan.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('itan.' + key, JSON.stringify(value)); } catch { /* private mode */ } },
};
let currency = store.get('currency', 'GBP');
if (!data.currencies[currency]) currency = 'GBP';
let bag = store.get('bag', []).filter((i) => workOf(i.work));
let saved = store.get('saved', []).filter(workOf);
let view = store.get('view', 'gallery');
let sview = store.get('sview', 'line');   // collection page: 'line' (the clothesline) or 'grid'
let lineView = null;
let aboutView = null;
let infoView = null;
const lineAt = {};                         // which sheet was in the middle when a piece was opened

const money = (gbp) => {
  const c = data.currencies[currency];
  return c.symbol + (gbp * c.rate).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
const DEFAULTS = { paper: 'matte', size: 'a3', signature: 'unsigned', frame: 'none' };
const GROUPS = { paper: P.papers, size: P.sizes, signature: P.signatures, frame: P.frames };
const optionOf = (group, id) => GROUPS[group].find((o) => o.id === id) || GROUPS[group][0];
const unitPrice = (opts) => P.base + Object.keys(GROUPS).reduce((sum, g) => sum + optionOf(g, opts[g]).add, 0);

/* ---------- bag ---------- */
function addToBag(workId, opts, qty) {
  const key = [workId, opts.paper, opts.size, opts.signature, opts.frame].join('|');
  const line = bag.find((i) => i.key === key);
  if (line) line.qty = Math.min(P.edition, line.qty + qty);
  else bag.push({ key, work: workId, opts: { ...opts }, qty });
  saveBag();
}
function saveBag() { store.set('bag', bag); renderBag(); }
const subtotal = () => bag.reduce((s, i) => s + unitPrice(i.opts) * i.qty, 0);
const describe = (opts) => Object.keys(GROUPS).map((g) => optionOf(g, opts[g]).name).join(' · ');

function renderBag() {
  const count = bag.reduce((n, i) => n + i.qty, 0);
  $('#bagCount').textContent = count;
  $('#bagSub').textContent = count === 0 ? 'Nothing yet' : count === 1 ? 'One print' : `${count} prints`;
  $('#bagLines').innerHTML = bag.length ? bag.map((i, n) => {
    const w = workOf(i.work);
    return `<div class="line">
      <a href="#/work/${w.id}"><img src="${thumb(w)}" alt=""></a>
      <div>
        <div class="line-top"><span class="serif">${esc(w.title)}</span><span class="serif">${money(unitPrice(i.opts) * i.qty)}</span></div>
        <p class="mono">${esc(describe(i.opts))}</p>
        <div class="line-foot">
          <span class="qty small"><button data-bag="dec" data-n="${n}" aria-label="One fewer">−</button><b>${i.qty}</b><button data-bag="inc" data-n="${n}" aria-label="One more">+</button></span>
          <button class="mono link" data-bag="remove" data-n="${n}">Remove</button>
        </div>
      </div>
    </div>`;
  }).join('') : `<div class="empty"><h3>Your bag is empty</h3><p class="mono">The prints are still on the wall. Take your time.</p></div>`;
  $('#bagFoot').hidden = !bag.length;
  $('#subtotal').textContent = money(subtotal());
  $('#checkoutBox').hidden = true;
}

function orderText() {
  return ['Hello Ìtàn Archive, I would like to order:',
    ...bag.map((i) => `${i.qty} × ${workOf(i.work).title} (${describe(i.opts)}) ${money(unitPrice(i.opts) * i.qty)}`),
    `Subtotal: ${money(subtotal())}`].join('\n');
}

/* ---------- panels ---------- */
function openPanel(id) {
  closePanels();
  const panel = $('#' + id);
  panel.classList.add('open');
  panel.inert = false;
  $('#scrim').classList.add('open');
  $('button, input', panel)?.focus({ preventScroll: true });
}
function closePanels() {
  $$('.drawer, .modal').forEach((p) => { p.classList.remove('open'); p.inert = true; });
  $('#scrim').classList.remove('open');
}

function renderSaved() {
  $('#savedCount').hidden = !saved.length;
  $('#savedLines').innerHTML = saved.length ? saved.map((id) => {
    const w = workOf(id);
    return `<div class="line"><a href="#/work/${w.id}"><img src="${thumb(w)}" alt=""></a><div>
      <div class="line-top"><a class="serif" href="#/work/${w.id}">${esc(w.title)}</a></div>
      <p class="mono">${esc(seriesOf(w.series).title)}</p>
      <div class="line-foot"><span></span><button class="mono link" data-unsave="${w.id}">Remove</button></div></div></div>`;
  }).join('') : `<div class="empty"><h3>Nothing saved yet</h3><p class="mono">Use the bookmark on a print to keep it here.</p></div>`;
}
function toggleSave(id) {
  saved = saved.includes(id) ? saved.filter((s) => s !== id) : [...saved, id];
  store.set('saved', saved);
  renderSaved();
  $$(`[data-save="${id}"]`).forEach((b) => b.setAttribute('aria-pressed', saved.includes(id)));
}

/* ---------- search ---------- */
function renderSearch(q) {
  const needle = q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const hits = data.works.filter((w) => {
    const s = seriesOf(w.series);
    return [w.title, s.title, s.subtitle, ...s.story].join(' ').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '').includes(needle);
  }).slice(0, 8);
  $('#results').innerHTML = hits.length
    ? hits.map((w) => `<a href="#/work/${w.id}"><img src="${thumb(w)}" alt=""><span class="serif">${esc(w.title)}<small class="mono">${esc(seriesOf(w.series).title)}</small></span></a>`).join('')
    : '<p class="mono">Nothing by that name in the archive.</p>';
}

/* ---------- pages ---------- */
const card = (w) => `<a class="card" href="#/work/${w.id}">
  <span class="card-img"><img src="${thumb(w)}" alt="${esc(w.title)}" loading="lazy"></span>
  <span class="serif">${esc(data.artist)}</span><span class="serif it">${esc(w.title)}</span>
  ${PORTFOLIO ? "" : `<span class="mono">From ${money(P.base)}</span>`}</a>`;

const seriesBlock = (s) => `<section class="series" id="series-${s.id}">
  <header><h2>${esc(s.title)}</h2><p class="serif it">${esc(s.subtitle)}${s.year ? ' · ' + s.year : ''}</p>
  <div class="story serif">${s.story.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
  ${s.credit ? `<p class="mono">${esc(s.credit)}</p>` : ''}</header>
  <div class="grid">${worksIn(s.id).map(card).join('')}</div></section>`;

const pages = {
  shop: () => `<div class="wrap"><h1>${PORTFOLIO ? "Work" : "Shop the prints"}</h1>${data.series.map(seriesBlock).join('')}</div>`,
  series: (id) => {
    const s = seriesOf(id);
    return s ? `${sviewToggle()}<div class="wrap">${seriesBlock(s)}<p class="center"><a class="mono link" href="#/">← All collections</a></p></div>` : pages.shop();
  },
  index: () => `<div class="wrap"><h1>Index</h1><table class="index">
    <thead><tr class="mono"><th></th><th>Work</th><th>Series</th><th>Artist</th>${PORTFOLIO ? "" : "<th>From</th>"}</tr></thead>
    <tbody>${data.works.map((w) => `<tr data-href="#/work/${w.id}"><td><img src="${thumb(w)}" alt="" loading="lazy"></td>
      <td><a class="serif" href="#/work/${w.id}">${esc(w.title)}</a></td><td class="serif it">${esc(seriesOf(w.series).title)}</td>
      <td class="serif">${esc(data.artist)}</td>${PORTFOLIO ? "" : `<td class="mono">${money(P.base)}</td>`}</tr>`).join('')}</tbody></table></div>`,
  exhibitions: () => `<div class="wrap"><h1>Exhibitions</h1><p class="lead serif">${['', 'One room', 'Two rooms', 'Three rooms', 'Four rooms', 'Five rooms', 'Six rooms'][data.series.length] || `${data.series.length} rooms`}, always open. Walk into any of them.</p>
    <div class="rooms">${data.series.map((s) => `<article><a href="#/series/${s.id}"><img src="${thumb(worksIn(s.id)[0])}" alt=""></a>
      <h2>${esc(s.title)}</h2><p class="serif it">${esc(s.short)}</p>
      <p><button class="mono link" data-walk="${s.id}">Walk to it in the gallery →</button></p></article>`).join('')}</div></div>`,
  info: () => `<div class="about2">
    <section class="a-story">
      <div class="a-veil-wrap" aria-hidden="true"><div class="a-veil"><span>“Ìtàn”</span></div></div>
      <div class="a-pin"><h1 class="a-name"><span class="a-nick">“Ìtàn”</span> <span class="a-first">Tobi</span> <span class="a-last">Bello</span></h1>
        <div class="a-stage" id="aboutStage"><img src="${data.about.photo}" alt="${esc(data.artist)}"></div></div>
      <div class="a-body">
        <p class="lead serif">${esc(data.artist)}, visual artist and photographer in Manchester, UK.</p>
        ${data.about.story.map((p) => `<p class="serif">${esc(p)}</p>`).join('')}
        <div class="a-social"><span class="mono">Follow the work</span>
          <a href="${data.instagram}" target="_blank" rel="noopener" aria-label="Instagram, @itan.archive"><svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" class="dot"/></svg></a>
          <a href="#/" aria-label="Walk the gallery"><svg viewBox="0 0 24 24"><path d="M4 20V10a8 8 0 0 1 16 0v10M9 20v-8a3 3 0 0 1 6 0v8"/></svg></a></div>
      </div>
    </section>
    <section class="a-projects"><h2>Selected projects</h2>
      <div class="ring-scene"><div class="ring">${data.series.map((s) => { const src = thumb(worksIn(s.id)[0]); return `<a class="panel" href="#/series/${s.id}" data-title="${esc(s.title)}" aria-label="${esc(s.title)}" draggable="false"><img src="${src}" alt="" draggable="false"><img class="back" src="${src}" alt="" draggable="false"><i></i></a>`; }).join('')}</div></div>
      <div class="ring-nav"><button class="ring-prev" aria-label="Previous project">←</button><span class="ring-name serif" aria-live="polite"></span><button class="ring-next" aria-label="Next project">→</button></div>
      <a class="mono link ring-open" href="#/series/${data.series[0].id}">View project</a>
    </section></div>`,
  ar: (id) => {
    const [, , , size = 'a3', frame = 'none'] = location.hash.split('/');
    const w = workOf(id);
    if (!w) return pages.shop();
    return `<div class="wrap narrow ar-land">
      <img src="${thumb(w)}" alt="${esc(w.title)}">
      <h1>See it on your wall</h1>
      <p class="serif">${esc(w.title)}, at its real size. Point your camera at a wall and tap to place it.</p>
      <button class="btn-ar" data-arlaunch="${w.id}" data-size="${esc(size)}" data-frame="${esc(frame)}">Place it on my wall</button>
      <p class="serif ar-note" id="arNote"></p>
      <p><a class="mono link" href="#/work/${w.id}">← Back to the print</a></p></div>`;
  },
  help: () => `<div class="wrap narrow"><h1>Help</h1>
    ${acc('How do I order?', 'Add prints to your bag, choose “Go to checkout”, then send us the order as a message on Instagram. We confirm the total and payment with you there.')}
    ${acc('Paper &amp; sizes', 'Prints come on matte, deluxe fine art or cotton rag paper, from A3 up to A0.')}
    ${acc('Delivery', 'Delivery cost and timing are confirmed with your order, before you pay.')}
    ${acc('Returns', 'Ask us about returns before you order, and tell us straight away if a print arrives damaged.')}
    <p class="serif">Something else? <a href="${data.instagram}" target="_blank" rel="noopener">Message @itan.archive</a>.</p></div>`,
};

const sviewToggle = () => `<div class="toggle"><button data-sview="line" aria-pressed="${sview === 'line'}">Gallery</button><button data-sview="grid" aria-pressed="${sview === 'grid'}">List</button></div>`;

function renderLine(s) {
  const works = worksIn(s.id);
  const first = s.story[0];
  const blurb = first.length > 150 ? first.slice(0, 150).trimEnd() + ' …' : first;
  $('#page').classList.add('line-mode');
  $('#page').innerHTML = `<div class="clothesline">
    ${sviewToggle()}
    <div class="line-head"><a class="mono" href="#/">← All collections</a><h1>${esc(s.title)}</h1>
      <p class="serif">${esc(blurb)} <button class="mono link" data-more="open">Read more +</button></p></div>
    <svg class="line-string" aria-hidden="true"><path/></svg>
    <div class="line-sheets"></div>
    <div class="cl-foot">
      <div class="line-left"><h2 class="line-cap"></h2><label class="sway mono"><span>Sway</span><input type="range" min="0" max="1" step="0.01" aria-label="Sway"></label></div>
      <div class="line-count mono"></div>
      <p class="mono line-hint">Tap the middle sheet to open</p>
    </div>
    <div class="line-story serif" hidden><div>
      <h2>${esc(s.title)}</h2><p class="it">${esc(s.subtitle)}${s.year ? ' · ' + s.year : ''}</p>
      ${s.story.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${s.credit ? `<p class="mono">${esc(s.credit)}</p>` : ''}
      <button class="mono link" data-more="close">Close −</button></div></div>
  </div>`;
  const el = $(".clothesline");
  import('./line.js').then(({ mountLine }) => {
    if (!el.isConnected) return;
    lineView = mountLine(el, {
      works, thumb, startAt: lineAt[s.id] || 0,
      onOpen: (work, rect) => { lineAt[s.id] = works.indexOf(work); hooks.onOpen(work, rect); },
    });
  });
}

const acc = (title, body) => `<details class="acc"><summary class="serif">${title}</summary><p class="serif">${body}</p></details>`;

/* ---------- print page ---------- */
let choice = { ...DEFAULTS };
let qty = 1;

function workPage(w) {
  const s = seriesOf(w.series);
  choice = { ...DEFAULTS };
  qty = 1;
  const group = (key, label) => `<fieldset><legend class="mono">${label}: <span data-chosen="${key}"></span></legend>
    <div class="opts ${key === 'frame' ? 'frames' : ''}">${GROUPS[key].map((o) => `<button type="button" data-group="${key}" data-opt="${o.id}">
      ${key === 'frame' ? `<span class="mini frame-${o.id}"><img src="${thumb(w)}" alt=""></span>` : ''}<span>${esc(o.name)}</span></button>`).join('')}</div></fieldset>`;
  const others = worksIn(w.series).filter((o) => o.id !== w.id);

  return `<article class="product">
    <div class="stage">
      <div class="art"><div class="framed frame-none" id="framed"><img id="mainImg" src="${full(w)}" alt="${esc(w.title)} by ${esc(data.artist)}"></div></div>
      <div class="stage-foot"><span class="mono">${worksIn(w.series).indexOf(w) + 1}/${worksIn(w.series).length}</span>
        <button class="serif room-btn" data-room="${w.id}"><span class="cube"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg></span>View in room</button>
        <button class="save" data-save="${w.id}" aria-pressed="${saved.includes(w.id)}" aria-label="Save this print"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button></div>
    </div>
    <div class="details">
      <a class="mono link" href="#/series/${s.id}">← ${esc(s.title)}</a>
      <h1>${esc(s.title)}</h1>
      <h3>${esc(w.title)}</h3>
      <p class="serif">${esc(s.story[0])} <a href="#/series/${s.id}">Read more</a></p>
      <p class="price serif" id="price"></p>
      <p class="serif edition">● Limited edition of ${P.edition}</p>
      ${group('paper', 'Paper')}${group('size', 'Size')}${group('signature', 'Signature')}${group('frame', 'Frame')}
      <div class="buy"><span class="qty"><button data-qty="-1" aria-label="One fewer">−</button><b id="qty">1</b><button data-qty="1" aria-label="One more">+</button></span>
        <button class="solid" data-add="${w.id}">Add to bag</button></div>
      ${acc('Paper &amp; sizes', 'Matte, deluxe fine art and 310gsm cotton rag papers. Sizes run from A3 (11.7 × 16.5") to A0 (33.1 × 46.8").')}
      ${acc('Delivery info', 'Delivery cost and timing are confirmed with your order, before you pay.')}
      ${acc('Returns policy', 'Ask us about returns before you order, and tell us straight away if a print arrives damaged.')}
      ${s.credit ? `<p class="mono">${esc(s.credit)}</p>` : ''}
      <h2>${PORTFOLIO ? "More from this series" : "Get the collection"}</h2>
      <div class="grid two">${others.map(card).join('')}</div>
    </div>
  </article>`;
}

function syncChoice() {
  if (!$('#price')) return;
  Object.keys(GROUPS).forEach((g) => {
    $(`[data-chosen="${g}"]`).textContent = optionOf(g, choice[g]).name;
    $$(`[data-group="${g}"]`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.opt === choice[g]));
  });
  $('#framed').className = 'framed frame-' + choice.frame;
  $('#price').textContent = money(unitPrice(choice) * qty);
  $('#qty').textContent = qty;
  if ($('#room').classList.contains('open')) renderRoom();
}

/* ---------- view in room ---------- */
let roomId = data.rooms[0].id;
let roomWork = null;

// extra width each frame adds around the print, in inches per side
const FRAME_INCHES = { none: 0, classic: 3.1, canvas: 1.2 };

function renderRoom() {
  if (!roomWork) return;
  const room = data.rooms.find((r) => r.id === roomId);
  const img = $('#roomImg');
  const aspect = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0.75;
  const size = optionOf('size', choice.size);
  const w = Math.min(size.w, size.h * aspect);
  const extra = FRAME_INCHES[choice.frame];
  const outerH = (w / aspect + extra * 2) * room.ppi;
  const top = Math.max(8, Math.min(room.y - outerH / 2, room.limit - outerH));

  $('#roomPhoto').src = `images/rooms/${room.id}.jpg`;
  $('#roomPhoto').alt = room.name;
  $('#scene').style.aspectRatio = `1000 / ${room.height}`;
  $('#scene').style.setProperty('--ar', 1000 / room.height);
  const frame = $('#roomFrame');
  frame.className = 'framed hung frame-' + choice.frame;
  frame.style.setProperty('--in', room.ppi / 10 + 'cqw');
  frame.style.left = room.x / 10 + '%';
  frame.style.filter = room.light || '';
  frame.style.top = (top / room.height) * 100 + '%';
  img.style.width = (w * room.ppi) / 10 + 'cqw';
  img.style.aspectRatio = aspect;

  $('#roomThumbs').innerHTML = data.rooms.map((r) => `<button data-scene="${r.id}" aria-pressed="${r.id === roomId}">
    <img src="images/rooms/${r.id}.jpg" alt=""><span class="mono">${esc(r.name)}</span></button>`).join('');
  $('#roomChoices').innerHTML = ['size', 'frame'].map((g) => `<div class="opts">${GROUPS[g].map((o) => `<button type="button"
    data-group="${g}" data-opt="${o.id}" aria-pressed="${o.id === choice[g]}">${esc(g === 'size' ? o.id.toUpperCase() : o.name)}</button>`).join('')}</div>`).join('');
}

async function startAR(w, sizeId, frameId) {
  const { launchAR } = await import('./ar.js');
  const probe = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = full(w); });
  const ratio = probe ? probe.naturalWidth / probe.naturalHeight : 0.75;
  const size = optionOf('size', sizeId);
  const widthIn = Math.min(size.w, size.h * ratio);
  await launchAR({ src: full(w), widthIn, heightIn: widthIn / ratio, frame: frameId });
}

async function openRoom(w) {
  if (matchMedia('(pointer: coarse)').matches) {   // phones and tablets: straight into AR
    try { await startAR(w, choice.size, choice.frame); return; } catch (e) { /* no AR here: fall through to the room photos */ }
    return showPhotoRoom(w);
  }
  roomWork = w;
  openPanel('ar');
  $('#arQr').innerHTML = '';
  try {
    const { qrSvg } = await import('./ar.js');
    // the code opens a page made for AR, with this print, size and frame, like the reference
    $('#arQr').innerHTML = await qrSvg(`${location.origin}${location.pathname}#/ar/${w.id}/${choice.size}/${choice.frame}`);
  } catch (e) { $('#arQr').textContent = location.href; }
}

function showPhotoRoom(w) {
  roomWork = w;
  const img = $('#roomImg');
  img.onload = renderRoom;
  img.src = full(w);
  renderRoom();
  openPanel('room');
}

/* ---------- router ---------- */
let gallery = null;
let galleryFailed = false;
let pendingSeries = null;

function route() {
  const [, name = '', id] = location.hash.split('/');
  const home = !name;
  closePanels();
  $('#home').hidden = !home;
  $('#page').hidden = home;
  $$('nav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#/' + name));
  if (home) {
    $('#page').innerHTML = '';
    infoView?.destroy();
    infoView = null;
    showView(view);
    if (pendingSeries && gallery) { gallery.focusSeries(pendingSeries); pendingSeries = null; }
  } else {
    gallery?.stop();
    lineView?.destroy();
    lineView = null;
    aboutView?.destroy();
    aboutView = null;
    infoView?.destroy();
    infoView = null;
    $('#page').classList.remove('line-mode');
    const work = name === 'work' && workOf(id);
    if (name === 'series' && seriesOf(id) && sview === 'line') renderLine(seriesOf(id));
    else $('#page').innerHTML = work ? workPage(work) : (pages[name] || pages.shop)(id);
    syncChoice();
    if (name === 'info') {
      import('./covers.js').then(({ mountInfo }) => {
        const root = $('#page .about2');
        if (root && !infoView) infoView = mountInfo(root);
      });
      import('./about.js').then(({ mountAbout }) => mountAbout($('#aboutStage'), data.about.photo))
        .then((v) => { if (location.hash.startsWith('#/info')) { aboutView = v; $('#aboutStage').classList.add('live'); } else v.destroy(); })
        .catch(() => {});
    }
    window.scrollTo(0, 0);
  }
  const work = name === 'work' && workOf(id);
  document.title = (work ? work.title + ' · ' : '') + 'Ìtàn Archive';
}

function showView(next) {
  view = galleryFailed ? 'list' : next;
  store.set('view', view);
  $$('#toggle button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
  $('#walk').hidden = view !== 'gallery';
  $('#list').hidden = view !== 'list';
  document.body.classList.toggle('in-gallery', view === 'gallery');
  if (view === 'list') {
    $('#list').innerHTML = `<div class="wrap">${data.series.map(seriesBlock).join('')}</div>`;
    gallery?.stop();
  } else gallery?.start();
}

/* ---------- gallery hooks ---------- */
let currentSeries = data.series[0];
const hooks = {
  onSeries(s) {
    currentSeries = s;
    $('#nowTitle').textContent = s.title;
    $('#enter').href = '#/series/' + s.id;
  },
  onFocus(item) {
    $('#hint').innerHTML = !item
      ? 'Scroll or drag to walk round<br>Click a photograph to look closer'
      : item.type === 'work'
        ? 'Click the photograph to open it<br>Esc or click away to step back'
        : 'Click the wall text to see the series<br>Esc or click away to step back';
    $('#tip').hidden = true;
  },
  onHover(item, e, isFocused) {
    const tip = $('#tip');
    tip.hidden = !item;
    if (!item) return;
    tip.textContent = !isFocused ? 'Walk over to it' : item.type === 'work' ? 'View the print' : 'See the series';
    tip.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 160)}px, ${e.clientY + 14}px)`;
  },
  onOpen(work, rect) {
    // fly the photograph from the wall into its place on the print page
    const ghost = new Image();
    ghost.src = thumb(work);
    ghost.className = 'ghost';
    Object.assign(ghost.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px' });
    document.body.appendChild(ghost);
    addEventListener('hashchange', () => requestAnimationFrame(() => {
      const target = $('#mainImg');
      if (!target) return ghost.remove();
      $('.product').classList.add('arriving');
      const land = () => {
        const b = target.getBoundingClientRect();
        const done = () => { ghost.remove(); $('.product')?.classList.remove('arriving'); };
        ghost.animate(
          [{ left: ghost.style.left, top: ghost.style.top, width: ghost.style.width, height: ghost.style.height },
            { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' }],
          { duration: 650, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' },
        ).onfinish = done;
        setTimeout(done, 1200);
      };
      target.decode().then(land, land);
    }), { once: true });
    location.hash = '#/work/' + work.id;
  },
  onSeriesOpen(s) { location.hash = '#/series/' + s.id; },
};

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('button, tr[data-href], a');
  if (!t) return;
  const d = t.dataset;
  if (d.href && !e.target.closest('a')) location.hash = d.href;
  else if (d.view) showView(d.view);
  else if (d.sview) { sview = d.sview; store.set('sview', sview); route(); }
  else if (d.more) { const box = $('.line-story'); if (box) box.hidden = d.more === 'close'; }
  else if (d.step) gallery?.step(Number(d.step));
  else if (d.open) { renderBag(); openPanel(d.open); if (d.open === 'search') { $('#q').value = ''; renderSearch(''); $('#q').focus(); } }
  else if ('close' in d) closePanels();
  else if (d.group) { choice[d.group] = d.opt; syncChoice(); }
  else if (d.qty) { qty = Math.max(1, Math.min(P.edition, qty + Number(d.qty))); syncChoice(); }
  else if (d.add) { addToBag(d.add, choice, qty); openPanel('bag'); }
  else if (d.save) toggleSave(d.save);
  else if (d.unsave) toggleSave(d.unsave);
  else if (d.room) openRoom(workOf(d.room));
  else if (d.arlaunch) {
    const note = $('#arNote'); note.textContent = 'Opening the camera…';
    startAR(workOf(d.arlaunch), d.size, d.frame).then(() => { note.textContent = ''; })
      .catch(() => { note.textContent = 'This phone cannot place it on a wall. You need an iPhone, or an Android phone with ARCore.'; });
  }
  else if ('photoroom' in d) showPhotoRoom(roomWork);
  else if (d.scene) { roomId = d.scene; renderRoom(); }
  else if (d.walk) {
    view = 'gallery';
    pendingSeries = d.walk;
    location.hash = '#/';
  } else if (d.bag) {
    const line = bag[Number(d.n)];
    if (d.bag === 'inc') line.qty = Math.min(P.edition, line.qty + 1);
    if (d.bag === 'dec') line.qty -= 1;
    if (d.bag === 'remove' || line.qty < 1) bag.splice(Number(d.n), 1);
    saveBag();
  } else if (t.id === 'checkout') {
    $('#order').value = orderText();
    $('#checkoutBox').hidden = false;
    $('#copied').textContent = '';
  } else if (t.id === 'copy') {
    const box = $('#order');
    box.select();
    const ok = () => { $('#copied').textContent = 'Copied. Paste it into a message to @itan.archive.'; };
    navigator.clipboard?.writeText(box.value).then(ok, () => { document.execCommand('copy'); ok(); });
  } else if (t.id === 'theme') {
    const dark = document.documentElement.dataset.theme !== 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    store.set('dark', dark);
    gallery?.setDark(dark);
  } else if (t.matches('a[href^="#/"]')) closePanels();
});

$('#scrim').addEventListener('click', closePanels);
$('#q').addEventListener('input', (e) => renderSearch(e.target.value));
$('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#results a')?.click(); });
$('#currency').value = currency;
$('#currency').addEventListener('change', (e) => {
  currency = e.target.value;
  store.set('currency', currency);
  renderBag();
  if (!$('#page').hidden && $('#price')) syncChoice();
  if (!$('#page').hidden && !$('#price')) route();
  if (!$('#list').hidden) showView('list');
});

addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('[data-open="search"]').click(); return; }
  if (e.key === 'Escape') {
    if ($('#scrim').classList.contains('open')) closePanels(); else gallery?.unfocus();
    return;
  }
  if ($('#home').hidden || view !== 'gallery' || e.target.matches('input, select, textarea')) return;
  if (e.key === 'ArrowRight') gallery?.step(1);
  if (e.key === 'ArrowLeft') gallery?.step(-1);
  if (e.key === 'ArrowUp') gallery?.walk(0.12);
  if (e.key === 'ArrowDown') gallery?.walk(-0.12);
  if (e.key === 'Enter' && gallery?.focused?.type === 'work' && e.target === document.body) location.hash = '#/work/' + gallery.focused.work.id;
});

/* ---------- start ---------- */
document.documentElement.dataset.theme = store.get('dark', false) ? 'dark' : 'light';
renderBag();
renderSaved();
closePanels();
addEventListener('hashchange', route);

import('./gallery.js')
  .then(({ createGallery }) => { gallery = createGallery($('#canvas'), data, hooks); window.gallery = gallery; })
  .catch((err) => {
    console.warn('3D gallery unavailable, showing the list instead.', err);
    galleryFailed = true;
    $('#toggle').hidden = true;
  })
  .finally(() => { $('#loading').hidden = true; route(); });
