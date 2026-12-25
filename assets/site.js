/* Office of Vishnu M.S. Nair (V·M·S·N v2.0): motion and interaction.
   Boot dialog, scroll reveals, per-section ground colour, draggable windows, clock,
   Game of Life, dithered plates with pixel-drawn massings, footer wireframe, base64 line.
   Animations pause off-screen and respect prefers-reduced-motion. */
(() => {
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia('(pointer: fine)').matches;
  const INK = '#1E1E1E';
  const GROUNDS = { pink: '#F2879D', teal: '#09AEA1', white: '#FEFEFE' };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  /* while the page is moving, the canvas drawings hold still so every frame goes to the scroll */
  let lastScroll = -1e9;
  window.addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
  const scrolling = () => performance.now() - lastScroll < 180;
  /* moves the page by dy without a visible jump; the smooth scroller replaces it so a glide in progress carries on */
  const scrollHooks = [];   // run in the same frame the smooth scroller moves the page, so held blocks never lag
  let glideTo = (dest) => window.scrollTo({ top: typeof dest === 'function' ? dest() : dest, behavior: 'auto' });   // replaced by the smooth scroller's own glide
  /* touchpad vs mouse wheel: a wheel sends whole notches (wheelDelta in steps of 120) on one axis; a touchpad sends
     small uneven steps, often on both axes, and its momentum keeps coming. Once a touchpad is seen it is assumed
     for the rest of that gesture. */
  let padUntil = 0;
  const isPad = (e) => {
    const wd = e.wheelDeltaY || 0, wx = e.wheelDeltaX || 0;
    const pad = e.deltaMode === 0 && (e.deltaX !== 0 || wx !== 0 || (wd ? Math.abs(wd) % 120 !== 0 : Math.abs(e.deltaY) < 50));
    if (pad) padUntil = e.timeStamp + 400;
    return pad || e.timeStamp < padUntil;
  };
  let shiftScroll = (dy) => window.scrollTo({ top: window.scrollY + dy, behavior: 'instant' });

  /* boot: the page is revealed once the bar reaches 84% */
  function boot(done) {
    const el = $('#boot');
    if (!el || RM) { if (el) el.remove(); done(); return; }
    document.body.classList.add('booting');
    const fill = $('.fill', el), pct = $('.pct', el);
    const t0 = performance.now(), dur = 1150;
    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      el.classList.add('done');
      document.body.classList.remove('booting');
      done();
      setTimeout(() => el.remove(), 600);
    };
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      const q = Math.round(Math.pow(p, .8) * 100);
      fill.style.width = q + '%'; pct.textContent = q + '%';
      if (q >= 84) reveal();
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  function reveals() {
    const io = new IntersectionObserver((es) => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    $$('.rv').forEach(el => RM ? el.classList.add('in') : io.observe(el));
  }

  /* background colour and active nav chip follow the section in the middle of the viewport */
  function grounds() {
    const chips = $$('[data-nav]');
    const secs = $$('[data-bg][data-sec]');
    let cur = null, queued = false;
    const pick = () => {
      queued = false;
      const mid = window.innerHeight / 2;
      let hit = secs[0];
      for (const s of secs) { if (s.getBoundingClientRect().top <= mid) hit = s; }
      if (hit === cur) return;
      cur = hit;
      document.body.dataset.bg = hit.dataset.bg || 'teal';
      chips.forEach(c => c.classList.toggle('on', c.dataset.nav === hit.dataset.sec));
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(pick); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    pick();
  }

  /* windows drag by their title bar (desktop); double-click the bar to reset */
  function draggables() {
    let z = 20;
    // exhibit panels are left out: their title bar pans the carousel like the rest of the panel
    $$('.win').filter(w => !w.closest('#boot') && !w.classList.contains('end-dialog') && !w.classList.contains('exhibit')).forEach(win => {
      const bar = $('.win-t', win); if (!bar) return;
      win.classList.add('dragx');
      let dx = 0, dy = 0;
      bar.addEventListener('pointerdown', (ev) => {
        if (!FINE || window.innerWidth <= 860 || ev.button !== 0 || ev.target.closest('a,button')) return;
        ev.preventDefault();
        const sx = ev.clientX - dx, sy = ev.clientY - dy;
        if (getComputedStyle(win).position === 'static') win.style.position = 'relative';
        win.style.zIndex = ++z;
        win.classList.add('grabbing', 'lifted');
        bar.setPointerCapture(ev.pointerId);
        const move = (e) => {
          dx = e.clientX - sx; dy = e.clientY - sy;
          const r = win.getBoundingClientRect();
          if (r.top < 0 && e.movementY < 0) dy -= r.top;          // keep the bar on screen
          win.style.translate = `${dx}px ${dy}px`;
        };
        const up = () => {
          win.classList.remove('grabbing');
          bar.removeEventListener('pointermove', move);
          bar.removeEventListener('pointerup', up);
          bar.removeEventListener('pointercancel', up);
        };
        bar.addEventListener('pointermove', move);
        bar.addEventListener('pointerup', up);
        bar.addEventListener('pointercancel', up);
      });
      bar.addEventListener('dblclick', () => { dx = dy = 0; win.style.translate = ''; win.classList.remove('lifted'); });
    });
  }

  /* crop marks, plus ∵ ⩆ marks at the bottom corners of each section and all four corners of the FAQ */
  function ornaments() {
    $$('.crop, .cropbox').forEach(el => {
      if (!$(':scope > .cm', el)) el.insertAdjacentHTML('afterbegin', '<i class="cm tl"></i><i class="cm tr"></i><i class="cm bl"></i><i class="cm br"></i>');
    });
    const because = '<svg viewBox="0 0 10 10" width="7" height="7"><circle cx="1.6" cy="2.2" r="1.25"/><circle cx="8.4" cy="2.2" r="1.25"/><circle cx="5" cy="8.1" r="1.25"/></svg>';
    const cupcap = '<svg viewBox="0 0 10 10" width="7" height="7"><path d="M1.2 .6C1.2 6.1 8.8 6.1 8.8 .6M1.2 9.4C1.2 3.9 8.8 3.9 8.8 9.4" fill="none" stroke="currentColor" stroke-width="1.35"/></svg>';
    const pair = (cls) => `<i class="orn l${cls}" aria-hidden="true">${because}${cupcap}</i><i class="orn r${cls}" aria-hidden="true">${cupcap}${because}</i>`;
    $$('section.sec:not(.hero), footer .faq-sec').forEach(el => el.insertAdjacentHTML('afterbegin', pair('')));
    $$('footer .faq-sec').forEach(el => el.insertAdjacentHTML('beforeend', pair(' b')));
  }

  /* promo title bars: letters ripple in small stepped hops, and the text blinks now and then (CSS) */
  function promos() {
    $$('.win-t.promo > span').forEach(sp => {
      sp.setAttribute('aria-label', sp.textContent);
      sp.innerHTML = [...sp.textContent].map((ch, i) => `<i aria-hidden="true" style="--i:${i}">${ch}</i>`).join('');
      sp.style.animation = 'none'; void sp.offsetWidth; sp.style.animation = '';   // restart so blink and wave share one clock
    });
  }

  function clock() {
    const d = $('#clockDate'), t = $('#clockTime'); if (!d || !t) return;
    // viewer's local time; the label shows their time-zone city (e.g. "America/Chicago" -> "Chicago")
    const fd = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    const ft = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    const z = $('#clockZone'), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const OLD = { Calcutta: 'Kolkata', Saigon: 'Ho Chi Minh', Kiev: 'Kyiv', Rangoon: 'Yangon', Katmandu: 'Kathmandu' };
    if (z && tz.includes('/')) { const c = tz.split('/').pop(); z.textContent = (OLD[c] || c).replace(/_/g, ' '); }
    const tick = () => { const n = new Date(); d.textContent = fd.format(n); t.textContent = ft.format(n); };
    tick(); setInterval(tick, 1000);
  }

  /* Game of Life on a 10×10 torus; hovering seeds cells, clicking toggles one */
  function life() {
    const c = $('#life'); if (!c) return;
    const N = 10, S = 6, ctx = c.getContext('2d');
    let g = Array.from({ length: N }, () => Array(N).fill(0)), hov = null;
    const glider = () => [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]].forEach(([x, y]) => g[y + 1][x + 1] = 1);
    const draw = () => {
      ctx.fillStyle = '#FEFEFE'; ctx.fillRect(0, 0, 60, 60);
      ctx.strokeStyle = 'rgba(30,30,30,.35)'; ctx.lineWidth = 1;
      for (let i = 0; i <= N; i++) { ctx.beginPath(); ctx.moveTo(i * S + .5, 0); ctx.lineTo(i * S + .5, 60); ctx.moveTo(0, i * S + .5); ctx.lineTo(60, i * S + .5); ctx.stroke(); }
      ctx.fillStyle = INK;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y][x]) ctx.fillRect(x * S + 1, y * S + 1, S - 1, S - 1);
      if (hov) { ctx.strokeStyle = '#F2707F'; ctx.strokeRect(hov[0] * S + .5, hov[1] * S + .5, S, S); }
    };
    const step = () => {
      const n = g.map(r => r.slice());
      let alive = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        let k = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) k += g[(y + dy + N) % N][(x + dx + N) % N];
        n[y][x] = g[y][x] ? (k === 2 || k === 3 ? 1 : 0) : (k === 3 ? 1 : 0);
        alive += n[y][x];
      }
      g = n;
      if (!alive) glider();
      draw();
    };
    const cell = (e) => { const r = c.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * N), Math.floor((e.clientY - r.top) / r.height * N)]; };
    c.addEventListener('pointermove', (e) => {
      const [x, y] = cell(e); if (x < 0 || y < 0 || x >= N || y >= N) return;
      if (!hov || hov[0] !== x || hov[1] !== y) {
        g[y][x] = 1;                                          // plus one neighbour, so the trail can evolve
        const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][(Math.random() * 4) | 0];
        g[(y + d[1] + N) % N][(x + d[0] + N) % N] = 1;
      }
      hov = [x, y]; draw();
    });
    c.addEventListener('pointerleave', () => { hov = null; draw(); });
    c.addEventListener('click', (e) => { const [x, y] = cell(e); g[y][x] = g[y][x] ? 0 : 1; draw(); });
    c.style.cursor = 'crosshair';
    glider(); draw();
    if (!RM) setInterval(step, 546);
  }

  const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* dithered plates: drifting gaussian blobs rendered through an 8×8 Bayer matrix.
     The pointer adds a blob that grows with speed and drags nearby blobs, which spring back. */
  const BAYER8 = (() => {
    const b4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], m = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) m.push(4 * b4[(y & 3) * 4 + (x & 3)] + [0, 2, 3, 1][((y >> 2) & 1) * 2 + ((x >> 2) & 1)]);
    return m;
  })();
  function ditherPlates() {
    const plates = $$('canvas.dither').map(cv => {
      const R = rng(+cv.dataset.seed || 1);
      const ex = !!cv.closest('.exhibit'), rs = ex ? .55 : 1;   // exhibit plates get smaller, more numerous blobs
      const blobs = Array.from({ length: ex ? 7 : 5 }, () => ({ x: R(), y: R() * 1.1 - .05, r: (.18 + R() * .26) * rs, a: .75 + R() * .6, p: R() * 6.28, s: .25 + R() * .45, ox: 0, oy: 0, vx: 0, vy: 0 }));
      const o = { cv, ctx: cv.getContext('2d'), ground: GROUNDS[cv.dataset.ground] || GROUNDS.pink, light: +cv.dataset.light || 1, blobs, on: false, w: 0, h: 0, last: 0,
                  hv: { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0, sp: 0, lt: 0 } };
      const host = cv.parentElement;
      host.style.background = o.ground;
      host.addEventListener('pointermove', (e) => {
        const r = cv.getBoundingClientRect(), hv = o.hv, x = e.clientX - r.left, y = e.clientY - r.top;
        if (!hv.a && !hv.ta) { hv.x = hv.tx = x; hv.y = hv.ty = y; hv.lt = e.timeStamp; }
        const dt = Math.max(8, e.timeStamp - hv.lt), mdx = x - hv.tx, mdy = y - hv.ty;
        hv.sp = Math.min(3, hv.sp * .6 + Math.hypot(mdx, mdy) / dt * .8);
        const m = Math.min(o.w, o.h) * 1.25;
        o.blobs.forEach(b => {
          const bx = b.x * o.w + b.ox, by = b.y * o.h + b.oy, R2 = (b.r * m * 1.3) ** 2;
          const f = Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / R2);
          b.vx += mdx * f * .35; b.vy += mdy * f * .35;
        });
        hv.tx = x; hv.ty = y; hv.lt = e.timeStamp; hv.ta = .9;
      });
      host.addEventListener('pointerleave', () => { o.hv.ta = 0; });
      return o;
    });
    const size = (o) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1), r = o.cv.getBoundingClientRect();
      o.w = Math.max(1, Math.round(r.width)); o.h = Math.max(1, Math.round(r.height));
      o.cv.width = o.w * dpr; o.cv.height = o.h * dpr; o.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (o, t) => {
      const { ctx, w, h } = o, C = 2, D = 1.2, m = Math.min(w, h) * 1.25;
      ctx.fillStyle = o.ground; ctx.fillRect(0, 0, w, h);
      o.blobs.forEach(b => { b.ox += b.vx; b.oy += b.vy; b.vx *= .86; b.vy *= .86; b.ox *= .965; b.oy *= .965; });
      const B = o.blobs.map(b => ({ x: (b.x + .05 * Math.sin(t * b.s + b.p)) * w + b.ox, y: (b.y + .07 * Math.cos(t * b.s * .8 + b.p)) * h + b.oy, r2: (b.r * m) ** 2, a: b.a * (.85 + .15 * Math.sin(t * .7 + b.p)) }));
      const hv = o.hv;
      hv.x += (hv.tx - hv.x) * .12; hv.y += (hv.ty - hv.y) * .12; hv.a += (hv.ta - hv.a) * .1; hv.sp *= .9;
      if (hv.a > .02) B.push({ x: hv.x, y: hv.y, r2: (.1 * m * (1 + hv.sp * 1.1)) ** 2, a: hv.a });
      ctx.fillStyle = INK;
      const cols = Math.ceil(w / C), rows = Math.ceil(h / C);
      for (let j = 0; j < rows; j++) {
        const y = j * C + 1;
        for (let i = 0; i < cols; i++) {
          const x = i * C + 1;
          let d = 0;
          for (let k = 0; k < B.length; k++) { const b = B[k], dx = x - b.x, dy = y - b.y; d += b.a * Math.exp(-(dx * dx + dy * dy) / b.r2); }
          const q = Math.floor((1 - Math.exp(-d * 1.15)) * 50 * o.light);           // up to 50 of 64 levels, about 70% coverage at the darkest
          if (q > 1 && BAYER8[(j & 7) * 8 + (i & 7)] < q) ctx.fillRect(i * C, j * C, D, D);
          else if (((i | j) & 1) === 0) { ctx.globalAlpha = .38 * o.light; ctx.fillRect(i * C, j * C, D, D); ctx.globalAlpha = 1; }
        }
      }
    };
    plates.forEach(o => { size(o); draw(o, 0); });
    const ro = new ResizeObserver(es => es.forEach(e => { const o = plates.find(p => p.cv === e.target); if (o) { size(o); draw(o, performance.now() / 1000); } }));
    plates.forEach(o => ro.observe(o.cv));
    if (RM) return;
    const io = new IntersectionObserver(es => es.forEach(e => { const o = plates.find(p => p.cv === e.target); if (o) o.on = e.isIntersecting; }), { rootMargin: '80px' });
    plates.forEach(o => io.observe(o.cv));
    (function loop(now) {
      plates.forEach(o => {
        const busy = o.hv.a > .02 || o.hv.ta || o.blobs.some(b => Math.abs(b.ox) + Math.abs(b.oy) > .5);
        if (o.on && !scrolling() && now - o.last > (busy ? 40 : 85)) { o.last = now; draw(o, now / 1000); }
      });
      requestAnimationFrame(loop);
    })(performance.now());
  }

  /* pixel line: a cell lights when the line passes near its centre, with a soft edge for grey cells */
  function pxLine(g, x0, y0, x1, y1, cell, A, dashed = false, HW = .4, SOFT = .22) {
    const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    if (steep) { [x0, y0] = [y0, x0]; [x1, y1] = [y1, x1]; }
    if (x0 > x1) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; }
    const dx = x1 - x0, grad = dx === 0 ? 0 : (y1 - y0) / dx, cosA = 1 / Math.sqrt(1 + grad * grad);
    for (let x = Math.floor(x0), xe = Math.floor(x1), n = 0; x <= xe && n < 6000; x++, n++) {
      if (dashed && (x & 3) > 1) continue;
      const yc = y0 + grad * (x + .5 - x0), k = Math.floor(yc - .5);
      for (let r = k; r <= k + 1; r++) {
        const c = Math.min(1, Math.max(0, (HW - Math.abs(yc - (r + .5)) * cosA) / SOFT + .5));
        if (c <= .04) continue;
        g.globalAlpha = c * A;
        if (steep) g.fillRect(r * cell, x * cell, cell, cell); else g.fillRect(x * cell, r * cell, cell, cell);
      }
    }
    g.globalAlpha = 1;
  }

  /* massings. Entries are boxes [x, y, z, w, d, h] or extruded outlines { p: [[x, y], …], z, h }. */
  const toPoly = (m) => Array.isArray(m) ? (([x, y, z, w, d, h]) => ({ p: [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], z, h }))(m) : m;
  const MASSING = {
    // JFK Terminal 6: footprint traced from the life-safety plan, heights by zone from the aerial
    terminal: [
      { p: [[2.31,-2.85],[-2.22,-0.74],[-1.79,0.19],[-1.85,0.29],[-1.26,1.55],[3.36,-0.61]], z: 0, h: 1.25 },   // central headhouse
      { p: [[9.38,-9.3],[9.16,-9.38],[8.99,-9.31],[9.03,-7.96],[9.47,-7.0],[9.12,-6.83],[9.87,-7.18],[9.4,-8.19]], z: 0, h: 0.5 },   // NE pier
      { p: [[10.91,-5.07],[10.37,-5.12],[10.46,-6.9],[9.96,-6.99],[9.87,-7.18],[9.12,-6.83],[9.06,-5.45],[8.43,-5.37],[8.41,-4.58],[8.94,-3.45],[11.0,-4.41],[10.89,-4.51]], z: 0, h: 0.85 },   // east end toward T5
      { p: [[-2.62,2.3],[-2.51,2.33],[-2.21,2.95],[-3.08,1.1],[-5.39,2.18],[-5.9,1.09],[-6.37,1.3],[-5.86,2.39],[-8.36,3.56],[-8.88,2.44],[-9.34,2.65],[-9.13,3.09],[-9.17,3.17],[-11.14,4.08],[-14.32,-0.16],[-14.67,0.1],[-11.25,4.79],[-6.89,4.29]], z: 0, h: 0.42 },   // west wing
      { p: [[12.34,0.97],[12.43,0.74],[13.07,0.74],[13.11,0.04],[12.52,-0.02],[12.4,-0.29],[11.77,-0.26],[11.68,-0.66],[11.7,-2.4],[13.02,-2.7],[12.95,-3.47],[12.82,-3.64],[12.62,-4.48],[11.06,-4.35],[11.0,-4.41],[3.27,-0.81],[3.36,-0.61],[-1.26,1.55],[-1.35,1.35],[-2.67,1.96],[-2.21,2.95],[2.41,0.79]], z: 0, h: 1.0 },   // landside strip / processor
      { p: [[-1.35,1.35],[-1.85,0.29],[-2.13,0.43],[-2.57,-0.5],[-2.96,-0.31],[-2.46,0.77],[-2.49,0.83],[-3.08,1.1],[-2.67,1.96]], z: 0, h: 0.7 },   // airside concourse + gate stubs
      { p: [[8.94,-3.45],[8.41,-4.58],[8.41,-4.23],[6.86,-3.51],[6.27,-4.11],[4.82,-3.43],[4.69,-3.46],[4.55,-3.76],[4.25,-3.68],[4.16,-3.53],[4.62,-2.54],[2.91,-1.74],[2.38,-2.88],[2.31,-2.85],[3.27,-0.81]], z: 0, h: 0.7 },   // airside concourse + gate stubs
      { p: [[0.88,-3.49],[0.59,-3.45],[0.43,-3.33],[0.95,-2.22],[-2.22,-0.74],[1.38,-2.42]], z: 0, h: 0.7 },   // airside concourse + gate stubs
    ],

    // 100 Flatbush: stacked triangular tiers, plates from the stacking diagram, heights from the elevation
    highrise: [
      { p: [[-15.11,-3.78],[-14.82,7.46],[1.26,0.32]], z: 0, h: 4.2 },   // podium, retail + amenity, 42'
      { p: [[-15.11,-3.78],[-14.55,6.46],[0,0]], z: 4.2, h: 12.4 },   // R0, 12 stories, 124'
      { p: [[-15.11,-3.78],[-13.96,5.54],[-0.95,-0.24]], z: 16.6, h: 11.2 },   // R1, 11 stories, 112'
      { p: [[-15.11,-3.78],[-13.38,5.19],[-2.2,-0.55]], z: 27.8, h: 10.2 },   // R2, 10 stories, 102'
      { p: [[-15.11,-3.78],[-12.86,4.78],[-3.3,-0.83]], z: 38.0, h: 10.1 },   // R3, 6 stories + amenity, 101'
      { p: [[-13.97,-2.05],[-12.1,0.78],[-9.54,-0.94]], z: 48.1, h: 2.37 },   // bulkhead 23'-8"
    ],

    // EGGER Lexington: building footprints from the site plan, heights from the aerial
    factory: [
      { p: [[37.25,12.6],[37.25,-0.6],[31.65,-0.6],[31.65,0.6],[24.05,0.6],[24.05,12.6]], z: 0, h: 3.4 },   // offices & facilities
      { p: [[37.25,19.4],[37.25,13.8],[24.05,13.8],[24.05,19.4]], z: 0, h: 3.0 },   // offices & locker rooms
      { p: [[22.95,11.8],[22.95,-0.6],[19.35,-0.6],[19.35,11.8]], z: 0, h: 1.8 },   // storage
      { p: [[22.55,-7.8],[22.55,-10.2],[19.35,-10.2],[19.35,-7.8]], z: 0, h: 1.4 },   // truck wash & fueling
      { p: [[17.15,11.8],[17.15,4.2],[15.15,4.2],[15.15,3.4],[-8.05,3.4],[-8.05,11.8]], z: 0, h: 11.0 },   // high-bay crane storage
      { p: [[-14.45,-3.4],[-14.45,-5.4],[-23.25,-5.4],[-23.25,-3.4],[-31.25,-3.4],[-31.25,-4.6],[-37.25,-4.6],[-37.25,6.6],[-34.85,6.6],[-34.85,13.0],[-10.85,13.0],[-10.85,11.8],[-8.05,11.8],[-8.05,3.4],[15.15,3.4],[15.15,-5.4],[-12.05,-5.4],[-12.05,-3.4]], z: 0, h: 6.2 },   // particleboard production
      { p: [[-9.25,17.8],[-9.25,16.6],[-32.85,16.6],[-32.85,23.4],[-34.05,23.4],[-34.05,50.6],[-11.65,50.6],[-11.65,48.6],[-0.45,48.6],[-0.45,49.8],[3.95,49.8],[3.95,48.6],[16.35,48.6],[16.35,24.6],[15.95,24.6],[15.95,17.8]], z: 0, h: 5.0 },   // lamination & impregnation, finished-product warehouse
      { p: [[14.05,-20.6],[14.05,-24.2],[6.45,-24.2],[6.45,-20.6]], z: 0, h: 3.6 },   // sawdust prep
      { p: [[6.25,-9.4],[6.25,-16.2],[2.25,-16.2],[2.25,-9.4]], z: 0, h: 2.8 },   // dry chip prep
      { p: [[-2.45,-23.0],[-2.45,-37.4],[-12.45,-37.4],[-12.45,-23.0]], z: 0, h: 4.8 },   // wet chip
      { p: [[-2.95,-45.0],[-2.95,-50.6],[-8.95,-50.6],[-8.95,-41.8],[-4.15,-41.8],[-4.15,-45.0]], z: 0, h: 3.2 },   // chipper bldg
      { p: [[-7.75,-11.8],[-7.75,-13.4],[-12.15,-13.4],[-12.15,-11.8]], z: 0, h: 4.4 },   // dryer area
      { p: [[-17.25,-38.2],[-27.25,-38.2],[-27.25,-36.2],[-28.05,-36.2],[-28.05,-28.2],[-28.85,-28.2],[-28.85,-23.0],[-17.25,-23.0]], z: 0, h: 4.0 },   // recycle bldg
      { p: [[-23.35,-13.0],[-18.95,-13.0],[-18.95,-20.2],[-23.35,-20.2],[-23.35,-16.2],[-23.75,-16.2],[-23.75,-14.2],[-23.35,-14.2]], z: 0, h: 3.6 },   // boiler + control rm
      { p: [[-26.85,-15.8],[-26.85,-19.0],[-29.25,-19.0],[-29.25,-20.2],[-32.85,-20.2],[-32.85,-15.8]], z: 0, h: 2.2 },   // fuel infeed
    ],

  };
  const C30 = Math.cos(Math.PI / 6), S30 = .5;

  /* procedural massings: each returns the points to frame and a per-frame box list */
  const DYN = {
    // Carolina campus: 4–6 blocks wander a field slightly larger than the frame
    campus: () => {
      const R = Math.random, FW = 40, FD = 32, blk = () => {
        const big = R() < .4, w = big ? 9 + R() * 10 : 3 + R() * 6, d = big ? 7 + R() * 9 : 3 + R() * 5;
        return { x: R() * (FW - w), y: R() * (FD - d), w, d, h: 1.5 + R() * (big ? 6 : 10) };
      };
      const bs = Array.from({ length: 4 + (R() * 3 | 0) }, () => ({ cur: blk(), tgt: blk(), next: 0 }));
      const field = [[0, 0, 0], [FW, 0, 0], [FW, FD, 0], [0, FD, 0], [0, 0, 6], [FW, 0, 6], [FW, FD, 6], [0, FD, 6]];
      return { field, pad: -.13, frame: (now) => bs.map(b => {
        if (now > b.next) { b.tgt = blk(); b.next = now + 20000 + Math.random() * 16000; }
        for (const k in b.cur) b.cur[k] += (b.tgt[k] - b.cur[k]) * .0015;
        const c = b.cur;
        return [c.x, c.y, 0, c.w, c.d, c.h];
      }) };
    },
    // Fig. 1: floating blocks that bob and slowly change shape, framed so the outer ones run off the plate
    site: () => {
      const R = Math.random, n = 9 + (R() * 3 | 0), L = 46;
      const dims = () => { const s = R() < .3 ? 2.2 : 1; return { w: (1 + R() * 3.5) * s, d: (1 + R() * 3.5) * s, h: (.8 + R() * 3.5) * s }; };
      const bs = Array.from({ length: n }, (_, i) => {
        const t = (i + R()) * (L / n) - 4, dd = (R() - .5) * 12;
        return { x: t + dd, y: -t + dd, z: -1 + R() * 12, cur: dims(), tgt: dims(), next: 0, ph: R() * 6.28, sp: .25 + R() * .35 };
      });
      const field = [[4, -4, 1], [L - 12, -(L - 12), 1], [4, -4, 9], [L - 12, -(L - 12), 9], [8, 2, 4], [L - 8, -(L - 20), 4]];
      return { field, pad: 0, frame: (now) => bs.map(b => {
        if (now > b.next) { b.tgt = dims(); b.next = now + 6000 + Math.random() * 8000; }
        for (const k in b.cur) b.cur[k] += (b.tgt[k] - b.cur[k]) * .008;
        const c = b.cur;
        return [b.x, b.y, b.z + Math.sin(now / 1000 * b.sp + b.ph) * .6, c.w, c.d, c.h];
      }) };
    },
    // Fig. 1 beside the value proposition: the same floating blocks on a shorter run for the narrower plate
    siteN: () => {
      const R = Math.random, n = 6 + (R() * 2 | 0), L = 30;
      const dims = () => { const s = R() < .3 ? 2.2 : 1; return { w: (1 + R() * 3.5) * s, d: (1 + R() * 3.5) * s, h: (.8 + R() * 3.5) * s }; };
      const bs = Array.from({ length: n }, (_, i) => {
        const t = (i + R()) * (L / n) - 4, dd = (R() - .5) * 12;
        return { x: t + dd, y: -t + dd, z: -1 + R() * 12, cur: dims(), tgt: dims(), next: 0, ph: R() * 6.28, sp: .25 + R() * .35 };
      });
      const field = [[2, -2, 1], [L - 8, -(L - 8), 1], [2, -2, 9], [L - 8, -(L - 8), 9], [6, 4, 4], [L - 6, -(L - 14), 4]];
      return { field, pad: 0, frame: (now) => bs.map(b => {
        if (now > b.next) { b.tgt = dims(); b.next = now + 6000 + Math.random() * 8000; }
        for (const k in b.cur) b.cur[k] += (b.tgt[k] - b.cur[k]) * .008;
        const c = b.cur;
        return [b.x, b.y, b.z + Math.sin(now / 1000 * b.sp + b.ph) * .6, c.w, c.d, c.h];
      }) };
    }
  };

  /* the three traced exhibit models turn ±3° on a 16 s cycle */
  const WOBBLE = new Set(['terminal', 'highrise', 'factory']);
  const makeWobble = (entries) => {
    const polys = entries.map(toPoly);
    // turn about the middle of the footprint's bounding box (not the vertex average, which leans toward detailed outlines)
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    polys.forEach(pl => pl.p.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, AMP = 3 * Math.PI / 180, PER = 16;
    const rot = (a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return polys.map(pl => ({ p: pl.p.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]), z: pl.z, h: pl.h }));
    };
    const field = [];
    [-AMP, 0, AMP].forEach(a => rot(a).forEach(pl => pl.p.forEach(([x, y]) => field.push([x, y, pl.z], [x, y, pl.z + pl.h]))));
    return { field, frame: (now) => rot(AMP * Math.sin(now / 1000 * 2 * Math.PI / PER)) };
  };


  /* Prisma Health MOB built on the A-104 floor plan: each wall traced as a single plane raised to the cut height, over the
     plate's dither like the other models; seen in the same axon and ±3° turn, zoomed in and panned by hover */
  const PLAN_ROWS = '##########BB#########B####0000000#####TTTTTTTTTTTTT#####000000###################S#PPP###00000000000000|#SSSSSS#BBBBBBB#BBBB#B#SS######..#TTTTTTTTSTTTTTFTTTTT##..######FFFF#FFFF##FFF#FFF#PPPP##00000000000000|#SSSSSS#BBB.FFB#BBBB#B#SS######FFTTTTTTTTTTTTTTTTTTTTTT#B#######FFFF#FFFF#FFFF#FFS#PPPPFS00000000000000|#SSSSSS#BBBB#BB#BBBB#B##S#SSSS#..TTTTTTTTTTTTTTT#TTTTTT...#FFF##FFFF#FFFF#FFFF#F#S#PPPPP#00000000000000|#SSSSSS#########BBBB#B#SS#SSSS#..T####TC#TT.TTTTTTTTTTT...#FFF##F#.F#FF.F#FFFF#FFFPPPPPP#00000000000000|#SSSSSS#SSSSSSS#BBBB#B#SS#SSSS#..TTTTT#C#######TTTTTTTT#..#FFF#FFFFF#FFFF#FFF.#FFFPPPPP#####SSS##S#S#FF|SSSS####SSSS.SSS#BB###SSS#SS##...TTTTT#C####SC#SS#TF.FS#..#F####FF###FF###FF###FFFPPPPPP#..H........#00|...#.............................#TTTT#CC#CCCC#########...........S....S.....B#......................00|F......S............F............######CCSCCCCCCCCCCCCC..............#..............................S00|S...######################SS###..#TTST#CS..CCC.CC.CS.CC#..FFFFF##FFF###FF###FF####FFS...#............00|SA.IIF##H##IIII#IIII#IIII#SSSS#..TTTTT#C.FFCCC.CC.CS.CC#..#F#F##FFFF#.FFF#.FFF#SS#FFS..##############00|SS.IIIII#I#IIIF#IIII#IIII#SSSS#..T#####CS#SCCCSCC#CS.CC#..#FFF##.FFF#FFFF#FFFF#FFFFFF...#00000000000000|S..II#I####IIII#IIII#IIII#SSSS#..TTTTT#CS..CCC.CC.CS.CC#..######FFFF#FFFF#FFFF####FFF...#00000000000000|SS.IIIIIII#II.I#II.I#IIII#....#..TTTTT#CS.FCCC.CC.CS.CC#..FFFFS#F#FF#FFFF#FF#F#FFFFSF...F00000000000000|S.#III#I#I#IIII#III.#III.#....#..#TTTT#CCCCCCCCCCCCCCCC#..FFFFS#FFFF#FFFF#FFFF#F##FFF...F00000000000000|S...BS#####II###II###II########..######C################..#F#FS######################...S00000000000000|S.........................................................#FFFF#FFFF#FFFF#FFFF#FS#FFS..HF00000000000000|S....................#.......................#.....M......#FFF##FFFF#FFFF#FFFF#FFFFFF..HF00000000000000|S...##FII###III##III###II###II....#######...PPPPPP.M......######FFFF#FFFF#FFFF####FFF...#00000000000000|S..#II#III#IIII#IIII#.III#IIII#..#SSSSSS#B##PPPPPP#B#B##..#FFFF#F#FF#FFFF#FFFF#FFFFFF...#00000000000000|S.#III#SII#.III#IIII#IIII#IIII#..SSSSHSS#BB#PPPPPP#####...#F#FF#FFFF#FFFF#FFF.#SFFFFF...F00000000000000|#..I###F#I#IIII#IIII#IIII#IIII#..SSSSSSS#BB#PPPPPP#S.SS...#F####FF###FF###FF######FFS...F00000000000000|#..I.SSIII#IIIF#I#II#IIII######..#SSSSSS#BB########S#SS#..........S....S.....S.#........F00000000000000|#..ISI#FII#IIIS#IIII#IIII#SIIF#..########BBBBBBBBB#SSSS#............S...................F00000000000000|#..I######################SIIF#..#SSS.SS##BBBB#BBB#SSSS#..FFFFF##FFF###FF###FFF#FFFFF...F00000000000000|B..FII#####IIII#IIII#IIII#.III#..SSSSSSS##BBBBBBBB#SSSS#..#FSF##FFFF#FFFF#FFFFF#FFFFS...F00000000000000|S..IIIII#I#IIIF#IIII#IIII#SIIII..SSSSSSS###########.SSS#..#.FFF#.FFF#.FFF#FFFFF#FFF#F...F00000000000000|S..II#I####IIII#IIII#IIII#####I..S#######.FSS.SS.######...######FFFF#FFFF#F.FFF#F#F#F...S00000000000000|S..IIIIIII#I#.I#I#.I#IIII#IIII#..#SSS#SS#SSSSSSSS#SSS#SP..SSSS##F#FF#FFFF#FF#FF#FFF#F...F00000000000000|S..IIIIIF##IIII#IIII#III.#IIII#..#S#S#SSSSSSSSSSSSSSS#S...SS#SS#FFFF#FFFF#FFFFF#FFF#F...F00000000000000|S...HS#####II###II###II###IIII#..#S#S#SS#SSSSSSSS#SSS#....#S#SS#######################..F00000000000000|S................................#SSS#SS#SSSSSSSS#SSS#BP..#SSSS#MMM.#MMMF#MMMM#SS#SFS...F00000000000000|S..................S..............SSS##SSSS########.SPP...#SSSS#MMM.#MMMM#MMMM#SMMMSM..BF00000000000000|S...F#II####III##III###II###II...............#............######MMM.#MMMM#MMMM####MMM...F00000000000000|S...S#II#IIIIII#IIII#.III#IIII#...###SSSSSS############...#MMMM#M#MM#MMMM#MMMM####MMM...#00000000000000|S..IF#II##.IIII#.III#IIII#IIII#..PPPP#SSSSSS#SASSASSSSA#..#M#MM#MMMM#MMMM#MMMM#SMMMAM...#00000000000000|S..SF#I##IIIIIS#I#II#IIII#IIII#..PPPP#SSSSSS#AAAAAAAAAA...#M####MMMM#MMMM#MMMM####SSS...#00000000000000|S..II#II##IIIIS#I#II#IIII#####S..PP#P#SS#SS#AAAA#AAAAA#......##..###S.###B..######......#00000000000000|S..SF#II#FIIIIS#IIIF#IIII#SSSSSF.PPPP#SSSS##AAAASAAAAA##..............S...............F.#00000000000000|B..I######################SS#SSF.PPPP#SSSS##A#####AAAA##..###MMM###MM##MM.#MM#....MMMMM###0000000000000|#..#FH###OOH#OO###OOOO#FH######..P#########AA#HAAS######..#MMMM#MMMM#SMMM#SMM#M..#MM#MMM##0000000000000|#..OO###OOOO#OOOO#OOOO#OOO#SS##..P#########AAAAAAA#####...#MMMM#MMMM#AMMM#SMM#M..#F##MMMSS0000000000000|#...###OOOOO#OOOO#OOOO#OOO#OOO#..PPPPPPPPPAAAAA#AA#PPPP...#MMMM#MM#M#BM#M###M#M...#######S0000000000000|S..OO###O#OO#O#OO#OOOO#H#O#O#H#..PPPPPPPPPAAA#AAAA#PPPPP..#MMMM#SMMM#.MMM##MM#MFHSSMM#SMS.0000000000000|S...OS#OOOOO#OOOH#OOOF#OOO#OOO#..PPPPPPPP#AAA##.###PPPPP..#MMMM#SMMM#.MMM#SMM#M..MMMMMMSM.0000000000000|S..#####O####OO###OO####OO#OO##..PPPPPPPP#FAAA#####PPPPP..####################M..MMMMM###.0000000000000|S...##...........#.....##...##F..PPSPPPPP#AAAAAFSA#P......######M##.#MM#H#MM###..MM#MM###S0000000000000|S.................#..............PPSPPPPP#SAA#A#HA#PSSFB..BB#B.#MMM.#MMMM#MMMM#..MMMMMM#MS0000000000000|S...O#O#####OOO##OOO###OO###OO...PPSBPPPP#.AA######PPPP...######MMM.#MMMM#MMMM#..SFMF#FSS.0000000000000|S..OO#OO#OOOOOO#OOOO#OOOO#OOOO#..PPPPPPPP#SAAA#AAA#PPPPP..#MMMM#MHMS#MMMM#MMMM#..#########0000000000000|S...S#OO##.OOOO#FOOO#HOOO#OOOO#..PPP#PPPP##AAAAAAA#PPPPP..#MMMM#MMMM#MMMM#MMMM#.##MMMMMMM.0000000000000|SS..S#OO##OOOOF#OOOO#OOOO#OOOO#..PPP#PPA##AAA#A#SA#PPPPP..#MMMM#MMMM#MMMM#MMMM#..MMMMHMMS.0000000000000|SS...#OO#OO#OOS#O#OO#O#OO######..PPPPP####A########PAP#....M.##MM###MM####.M##....MMMMMMS.0000000000000|S..HS#OO##OOOOS#OOOO#OOOO#.SFO#..PPPPP###PP########PPPP..............S...........#MMMMMMMS0000000000000|S...######################OOOOO..PPPPPPPPPPP#PPPPPPPPPPP..###...###..###.M.###...########.0000000000000|S..#F##SOOOS#OO###OOOO#FS#####O..PPPPPPPAPPPPAPPPPPPPPPP..#MMMM#MMMM#SMMMM#SSSM..SSH#SF###0000000000000|S...OS##OOOH#OOOO#OOOO#OOO#OOO#..PPPPPPPA....A...PPPPPPP..#MMMM#MMMM#MMMMM#MMMM..MMSMM###00000000000000|S...O###OOOO#OHOO#OHOO#OOO#OOS#..PPSPPPPPPPPPPPAPPPPPPPP..#MMMM#MMMM#MMMMM#MM#M..MMMM####00000000000000|B..####OOO.O#OOOO#OOOO#H#O#O#O#..PPPPPPPPPPP#PPPPPPPPSPP..#MMMM#SMMM#M.MMM#M.MM..MMMM###000000000000000|#..#OO#OOOOO#OOOH#OOOF#OOO#O#O#..#FPP#PPPPPPPPPPPPPPPPF...#MMMM#SMMM#MMMMM####M..MMSMMSM000000000000000|#..#OO#OOOOO#OOOO#OOOO#OOO#OOO#..#PPPPPPPPPPPPPPPPPPPP#...#MMMM#HMMM#MMMMM#####..SSS#S#F000000000000000|#...OOO#OO###..###..#####O..##.....PPPPPPPPPPPPPPPPPPP....#################......##.####000000000000000|#......#................SS..................#....................................#...#..000000000000000|#HH###############O.###OO#####...PAPPPAPP............................FH..............#..000000000000000|#HHHHHHFHHSHHF####OO#OOOOOOOOO#..PPPPPPP##......PP#PPSFPP#PPB####MMMMMMM##MMMMMMMM#MM####00000000000000|HHHHHHHSHHSHHHHHH#OOOOOOOOOFSO#..PP..SPP##.....#PP#P####PP#PPPP#MMMMMMMMMFMMMMMMMMM#MMMM.00000000000000|SHHHHHHSHHSHHHHHH#O#O#OOO#OOOO#..PPPPPPPP......#PP#PPP#PPP#PPP.#MMMMMMMMBFMMMMMMMMM#MMMM.00000000000000|HHHHHHHHHHHHHHHHH#O#O#OOOOOOOO#..PPPPPPPP......#P###PP#P#P#PSFP#MMMMSMMMSFMMMM#MMMM#MMMM.00000000000000|HHHHHHHHHHHHHHHHH#OOO#OOOOOOHO#..PPPPPPPP......#PP#PPP#PPP#PPPP#MMMMMMMMFFMMMM#MMMM#MMMM#00000000000000|HHHHH...F#HHHHHHH##############..PPSSSPPP#SF.M##PP#PPP#PP##PPPP#MMMMMMMMM#MMMSSMMMM#MMM##00000000000000|HHHHH...H#HHHHHHHHHH#FFFSHHHH##..PPPFPPP##...H.###################000000###.#..#.#######000000000000000|HHHHHHHHHHHHHHHHHHHH#HHHHHHHHHH..#PPPPPP##.....#.000000000#00000000000000000000000000000000000000000000|FHHHHHHHHHHHHHHHHHHH#HHHH#HHHHH..#PPPPPP##.....#.000000000000000000000000000000000000000000000000000000|HHHHHHHHHH#.#....#..#FSF.#H..HH..PPPPPPP##......H000000000000000000000000000000000000000000000000000000|#HHHH###HH#H#FFFF#HH#HHHHFFHHHH..PP...PP##......0000000000000000000000000000000000000000000000000000000|HHH#HH#HHH#HHHHHHHHH#HHHHHHHHHH..PPPPPPP##......0000000000000000000000000000000000000000000000000000000|HHH#HHHHHH#HHHHHHHHHHHHHH#HHHHH..PPPPPPP##.....#0000000000000000000000000000000000000000000000000000000|H#H#SH###HHHHHH#HHHH#HHH#H#HHH#..PPPPPPA##.....#0000000000000000000000000000000000000000000000000000000|HHH#HH##HHHHHHH#HHHH##HH#H#HHH#.SSP#FF#F##.....#0000000000#00000000000000000000000000000000000000000000|HHH#HH##HH#HHHHHHHHH##00000000#SSSS000000##FFF#....#....###00000000000000000000000000000000000000000000|########HH#HHH##HHH##000000000#S.SS00000000000000000000000#00000000000000000000000000000000000000000000|0000000.F0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000|0000000F00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000';
  const PLAN_SHADE = { '.': 3, '#': 3, P: 6, I: 14, M: 18, F: 23, T: 30, S: 26, C: 34, A: 38, O: 42, H: 48, B: 52 };
  const PLAN_WALLS = '0.25 0.25 10.64 0.25,12.08 0.25 20.69 0.25,22.11 0.25 26.03 0.25,33.22 0.25 38.47 0.25,50.22 0.25 55.42 0.25,62.61 0.25 88.39 0.25,62.61 1.0 64.19 1.0,73.28 1.0 75.19 1.0,24.31 1.25 26.03 1.25,33.22 1.25 34.42 1.25,54.28 1.25 55.42 1.25,25.56 2.0 33.72 2.0,54.94 2.0 63.14 2.0,29.61 3.0 30.92 3.0,33.44 4.5 38.58 4.5,7.78 4.75 15.78 4.75,40.75 5.5 46.17 5.5,87.31 5.75 103.0 5.75,3.33 6.25 8.14 6.25,15.5 6.25 17.03 6.25,18.69 6.25 22.81 6.25,24.69 6.25 26.11 6.25,27.5 6.25 30.5 6.25,48.97 6.5 50.81 6.5,87.47 6.5 88.94 6.5,60.11 7.0 63.25 7.0,65.72 7.0 69.31 7.0,70.81 7.0 73.61 7.0,76.03 7.0 78.78 7.0,40.81 7.25 42.31 7.25,45.44 7.25 55.22 7.25,33.44 8.25 38.33 8.25,3.33 9.5 26.0 9.5,27.92 9.5 30.92 9.5,62.89 9.5 65.75 9.5,67.14 9.5 70.92 9.5,72.31 9.5 76.11 9.5,77.53 9.5 83.19 9.5,87.47 9.75 88.94 9.75,87.47 10.75 101.67 10.75,33.44 12.0 38.33 12.0,58.14 12.5 63.17 12.5,6.67 12.75 10.17 12.75,78.47 12.75 82.0 12.75,6.64 15.75 11.14 15.75,12.53 15.75 16.36 15.75,17.72 15.75 21.53 15.75,22.92 15.75 30.81 15.75,32.72 15.75 38.64 15.75,40.06 15.75 55.22 15.75,62.61 15.75 85.0 15.75,58.14 18.25 63.19 18.25,3.67 18.5 7.39 18.5,9.81 18.5 12.72 18.5,14.14 18.5 17.89 18.5,19.31 18.5 23.11 18.5,24.53 18.5 28.5 18.5,78.47 18.75 82.0 18.75,33.44 19.0 41.25 19.0,50.44 20.25 55.22 20.25,3.67 21.5 6.39 21.5,60.17 22.0 64.14 22.0,65.56 22.0 69.33 22.0,70.72 22.0 74.83 22.0,76.22 22.0 83.19 22.0,25.25 22.25 30.5 22.25,42.81 22.5 50.69 22.5,33.44 23.5 41.03 23.5,72.31 24.5 73.61 24.5,78.56 24.5 79.89 24.5,3.67 24.75 6.78 24.75,8.78 24.75 25.17 24.75,63.42 24.75 65.72 24.75,67.14 24.75 70.92 24.75,73.78 24.75 76.67 24.75,6.67 25.0 10.17 25.0,-0.67 25.25 0.75 25.25,40.72 26.75 50.69 26.75,33.44 27.5 41.0 27.5,49.67 27.5 55.22 27.5,58.14 27.5 63.17 27.5,6.64 27.75 10.17 27.75,25.47 27.75 30.5 27.75,6.64 30.75 11.14 30.75,12.56 30.75 16.36 30.75,17.72 30.75 21.53 30.75,22.94 30.75 25.78 30.75,62.89 30.75 86.22 30.75,35.39 32.25 39.08 32.25,42.61 32.25 51.81 32.25,58.14 33.25 63.17 33.25,5.11 33.5 6.56 33.5,8.75 33.5 12.17 33.5,14.08 33.5 17.86 33.5,19.25 33.5 23.03 33.5,24.44 33.5 28.5 33.5,77.39 34.0 81.97 34.0,33.44 34.75 37.53 34.75,42.81 34.75 55.19 34.75,60.11 37.0 63.42 37.0,64.83 37.0 68.61 37.0,70.0 37.0 73.81 37.0,75.22 37.0 83.19 37.0,25.44 37.25 30.5 37.25,42.67 37.5 44.31 37.5,87.92 39.25 89.44 39.25,-0.67 39.75 0.75 39.75,3.67 39.75 25.72 39.75,44.67 39.75 50.72 39.75,58.14 39.75 61.78 39.75,63.19 39.75 67.0 39.75,68.42 39.75 71.64 39.75,73.06 39.75 75.64 39.75,77.11 39.75 78.81 39.75,81.72 39.75 82.94 39.75,86.53 40.0 88.42 40.0,87.83 40.25 89.44 40.25,-0.67 40.5 0.75 40.5,25.44 41.0 30.92 41.0,33.47 41.0 43.08 41.0,50.28 41.0 55.22 41.0,81.72 42.75 89.0 42.75,3.67 43.0 8.11 43.0,45.31 45.0 50.69 45.0,3.67 46.0 8.08 46.0,9.5 46.0 13.33 46.0,14.72 46.0 18.5 46.0,19.89 46.0 25.19 46.0,27.69 46.0 30.5 46.0,58.14 46.0 78.81 46.0,85.69 46.0 89.0 46.0,58.14 48.5 63.19 48.5,7.0 48.75 12.17 48.75,14.08 48.75 17.86 48.75,19.25 48.75 23.08 48.75,24.47 48.75 28.47 48.75,45.31 49.0 50.28 49.0,81.72 49.25 89.33 49.25,40.72 50.25 42.97 50.25,60.17 52.25 63.47 52.25,64.86 52.25 68.64 52.25,70.06 52.25 74.5 52.25,75.89 52.25 78.81 52.25,25.44 52.5 30.5 52.5,37.72 53.0 50.94 53.0,3.67 55.0 25.72 55.0,58.11 55.0 61.78 55.0,63.19 55.0 67.0 55.0,68.42 55.0 72.69 55.0,74.58 55.0 78.81 55.0,81.72 55.0 89.44 55.0,25.44 55.75 30.5 55.75,84.69 58.0 88.42 58.0,3.67 58.5 7.28 58.5,74.83 60.0 78.81 60.0,33.56 60.75 34.83 60.75,53.83 60.75 55.11 60.75,9.39 61.0 13.22 61.0,14.61 61.0 18.39 61.0,58.14 61.0 75.11 61.0,81.72 61.0 88.22 61.0,19.78 61.25 25.17 61.25,27.72 61.25 30.5 61.25,-0.67 63.5 0.89 63.5,2.69 63.75 17.94 63.75,19.33 63.75 23.19 63.75,24.58 63.75 30.5 63.75,88.0 64.25 89.61 64.25,13.44 64.5 17.69 64.5,49.86 64.75 51.14 64.75,56.97 64.75 58.78 64.75,60.17 64.75 65.25 64.75,72.14 64.75 74.72 64.75,81.72 64.75 83.72 64.75,84.64 64.75 88.22 64.75,-0.67 65.0 0.78 65.0,52.81 65.75 55.33 65.75,15.53 69.5 21.64 69.5,40.58 69.5 41.78 69.5,73.31 69.5 74.56 69.5,87.25 69.5 88.42 69.5,20.42 70.0 30.5 70.0,47.08 70.25 88.42 70.25,5.08 74.75 8.58 74.75,-0.67 75.0 1.53 75.0,35.17 78.5 41.28 78.5,10.25 79.0 12.25 79.0,20.61 79.25 30.92 79.25,40.58 79.5 47.64 79.5,51.08 79.5 52.64 79.5,56.06 79.5 58.67 79.5,30.0 80.0 35.17 80.0,-0.67 80.75 7.14 80.75,9.03 81.0 21.14 81.0,-0.5 24.17 -0.5 31.75,-0.5 33.61 -0.5 38.19,-0.5 39.56 -0.5 40.86,-0.5 63.31 -0.5 80.11,0.5 0.06 0.5 6.61,0.5 9.89 0.5 25.36,0.5 39.64 0.5 51.81,0.5 55.28 0.5 65.0,3.25 74.72 3.25 80.11,3.75 57.72 3.75 61.75,4.0 18.33 4.0 20.22,4.0 39.64 4.0 41.58,4.0 44.17 4.0 46.14,4.0 54.75 4.0 56.72,5.25 33.44 5.25 39.92,5.25 47.78 5.25 55.03,6.25 18.33 6.25 21.58,6.75 9.89 6.75 11.06,6.75 14.22 6.75 15.92,7.0 25.03 7.0 27.22,7.0 28.75 7.0 31.0,7.0 40.14 7.0 46.14,7.0 55.28 7.0 61.28,7.0 78.72 7.0 80.11,7.25 80.64 7.25 82.44,8.0 0.89 8.0 6.67,9.0 32.36 9.0 39.97,9.0 48.53 9.0 55.11,10.0 9.39 10.0 16.36,10.0 17.28 10.0 31.0,10.25 72.94 10.25 77.36,12.25 40.14 12.25 46.14,12.25 55.28 12.25 61.25,12.75 72.94 12.75 75.5,15.25 9.89 15.25 15.89,15.25 18.33 15.25 31.0,15.25 33.44 15.25 39.92,15.25 48.53 15.25 55.03,15.25 79.81 15.25 81.0,15.75 0.89 15.75 6.47,17.25 40.14 17.25 41.31,17.5 41.47 17.5 46.14,17.5 55.28 17.5 61.25,17.5 65.19 17.5 68.47,18.0 72.94 18.0 75.5,20.0 0.89 20.0 6.47,20.25 69.78 20.25 76.22,20.25 77.94 20.25 80.11,20.5 9.39 20.5 15.92,20.5 18.33 20.5 31.0,20.5 33.42 20.5 40.58,20.5 48.53 20.5 55.22,21.0 73.0 21.0 74.22,21.0 78.72 21.0 80.11,21.5 66.11 21.5 69.97,22.5 0.89 22.5 6.47,22.5 40.14 22.5 46.14,22.5 55.28 22.5 61.25,25.5 9.89 25.5 15.89,25.5 25.03 25.5 31.0,25.5 33.44 25.5 39.97,25.5 48.53 25.5 55.11,25.75 0.89 25.75 6.47,25.75 18.33 25.75 24.86,26.5 41.47 26.5 46.14,26.5 55.64 26.5 61.25,29.25 69.67 29.25 74.22,30.25 2.69 30.25 6.47,30.25 9.89 30.25 15.89,30.25 18.33 30.25 24.86,30.25 27.44 30.25 31.0,30.25 33.44 30.25 37.44,30.25 41.47 30.25 47.31,30.25 48.22 30.25 53.89,30.25 55.28 30.25 61.25,30.25 65.19 30.25 68.47,30.25 78.72 30.25 81.06,30.75 69.78 30.75 70.94,33.5 0.89 33.5 2.53,33.5 6.83 33.5 9.72,33.5 13.72 33.5 15.89,33.5 18.83 33.5 20.47,33.5 21.83 33.5 24.86,33.5 27.14 33.5 32.5,33.75 59.22 33.75 60.92,35.0 78.72 35.0 80.03,37.25 27.03 37.25 32.36,37.25 34.61 37.25 39.97,38.25 4.25 38.25 15.92,40.75 18.81 40.75 32.36,40.75 50.17 40.75 53.28,41.0 4.28 41.0 6.67,41.0 69.78 41.0 77.78,41.75 43.56 41.75 50.47,43.0 18.83 43.0 22.69,43.0 37.33 43.0 39.97,43.75 5.31 43.75 6.67,44.25 34.61 44.25 37.61,45.5 40.14 45.5 41.31,45.5 42.56 45.5 45.47,45.5 46.86 45.5 49.44,45.5 51.97 45.5 53.28,46.0 4.28 46.0 7.33,47.25 69.47 47.25 72.36,47.25 77.19 47.25 78.56,47.5 65.19 47.5 68.47,49.75 26.64 49.75 32.36,50.25 65.19 50.25 68.47,50.5 18.83 50.5 27.67,50.5 40.14 50.5 53.28,53.0 64.67 53.0 65.92,53.5 27.39 53.5 32.5,54.0 68.64 54.0 70.44,54.25 65.64 54.25 68.47,55.0 4.5 55.0 6.67,55.0 9.89 55.0 15.89,55.0 18.83 55.0 20.58,55.0 21.92 55.0 27.67,55.0 34.61 55.0 36.39,55.0 37.78 55.0 39.97,55.0 59.31 55.0 60.92,55.25 0.06 55.25 2.53,58.25 2.69 58.25 6.67,58.25 9.89 58.25 12.92,58.25 14.33 58.25 22.06,58.25 25.03 58.25 28.06,58.25 29.44 58.25 38.39,58.25 40.14 58.25 46.39,58.25 47.78 58.25 51.81,58.25 53.58 58.25 61.25,58.25 65.19 58.25 68.47,58.25 69.78 58.25 72.0,58.25 78.72 58.25 81.06,62.75 0.06 62.75 2.53,63.0 2.69 63.0 6.67,63.0 9.89 63.0 22.06,63.0 25.03 63.0 37.19,63.0 45.86 63.0 51.81,63.5 39.64 63.5 46.14,63.5 54.75 63.5 61.25,63.75 65.19 63.75 68.47,68.25 0.89 68.25 6.67,68.25 9.89 68.25 22.06,68.25 25.03 68.25 37.19,68.25 45.86 68.25 51.81,68.75 40.14 68.75 46.14,68.75 55.28 68.75 61.25,73.5 0.89 73.5 6.67,73.5 9.89 73.5 22.06,73.5 25.03 73.5 37.22,73.5 45.86 73.5 51.81,74.0 39.64 74.0 46.14,75.0 55.28 75.0 61.25,77.5 39.64 77.5 46.58,78.5 0.89 78.5 6.67,78.5 9.89 78.5 22.06,78.75 30.69 78.75 37.19,78.75 45.86 78.75 51.81,78.75 59.81 78.75 61.25,79.75 23.44 79.75 31.0,81.75 9.89 81.75 11.33,81.75 13.86 81.75 17.67,81.75 48.11 81.75 51.11,81.75 52.53 81.75 55.11,81.75 59.97 81.75 63.0,82.0 4.58 82.0 5.75,82.0 20.17 82.0 22.08,82.0 30.72 82.0 32.75,82.0 35.25 82.0 37.19,82.0 40.14 82.0 43.78,82.25 0.89 82.25 4.17,83.5 26.0 83.5 31.0,83.5 65.19 83.5 69.61,84.75 40.14 84.75 42.78,85.0 55.28 85.0 56.72,85.0 59.31 85.0 61.25,85.75 42.5 85.75 44.64,85.75 47.33 85.75 50.5,87.5 9.89 87.5 11.08,88.0 64.44 88.0 70.44,88.25 0.5 88.25 6.08,88.25 10.39 88.25 40.44,88.25 54.75 88.25 61.47,89.25 42.56 89.25 46.08,89.25 47.69 89.25 51.81,33.7 60.7 33.9 59.1,33.9 59.1 34.6 58.0,34.6 58.0 35.6 57.1,35.6 57.1 36.9 56.7,54.8 60.7 54.6 59.1,54.6 59.1 53.9 58.0,53.9 58.0 52.96 57.1,52.96 57.1 52.2 56.7,47.5 64.7 47.5 70,103 5.9 105.1 5.9,105.1 5.9 109.7 7.1,109.7 7.1 112.7 7.8,112.7 7.8 114.6 8.4,103 10.5 104.6 10.5,108.3 11.6 111.6 12.3,111.6 12.3 113.3 12.7,115.2 4.9 114 14,6.85 74.8 6.85 80.7';
  function planAxons() {
    const rows = PLAN_ROWS.split('|'), GH = rows.length, GW = rows[0].length, HW = 3;
    const walls = PLAN_WALLS.split(',').map(t => t.split(' ').map(Number));
    const cx = GW / 2, cy = GH / 2, AMP = 3 * Math.PI / 180, PER = 16;
    const P = (x, y, z) => [(x - y) * C30, (x + y) * S30 - z];
    $$('canvas.axon[data-massing="clinicplan"]').forEach(cv => {
      const g = cv.getContext('2d');
      const ground = GROUNDS[cv.closest('.plate')?.querySelector('canvas.dither')?.dataset.ground] || GROUNDS.white;
      // zoomed in on the middle of the plan; hovering pans toward the pointer, easing back to centre on leave
      const Z = 2.6;
      let W = 0, dpr = 1, k = 1, ox = 0, oy = 0, cell = 1, mx = 0, my = 0, ex = 0, ey = 0;
      const pan = { x: 0, y: 0, sx: 0, sy: 0, tx: 0, ty: 0 };
      const fit = () => {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        [-AMP, 0, AMP].forEach(a => { const c = Math.cos(a), s = Math.sin(a);
          [[0, 0], [GW, 0], [GW, GH], [0, GH]].forEach(([x, y]) => [0, HW].forEach(z => {
            const [px, py] = P(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c, z);
            x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
          })); });
        const cw = cv.width / cell, ch = cv.height / cell;
        k = Math.min(cw / ((x1 - x0) * 1.1), ch / ((y1 - y0) * 1.1)) * Z;
        mx = (x0 + x1) / 2; my = (y0 + y1) / 2;
        ex = Math.max(0, ((x1 - x0) * k - cw) / 2); ey = Math.max(0, ((y1 - y0) * k - ch) / 2);
      };
      const size = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); W = r.width; cv.width = Math.round(W * dpr); cv.height = Math.round(r.height * dpr); cell = Math.max(1, Math.round(1.1 * dpr)); fit(); };
      const place = () => { const cw = cv.width / cell, ch = cv.height / cell; ox = cw / 2 - mx * k - pan.x * ex; oy = ch / 2 - my * k - pan.y * ey; };
      const plate = cv.closest('.plate') || cv;
      plate.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = plate.getBoundingClientRect(); pan.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2)); pan.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2)); });
      plate.addEventListener('pointerleave', () => { pan.tx = 0; pan.ty = 0; });
      const draw = (now) => {
        if (!W) return;
        place();
        const a = RM ? 0 : AMP * Math.sin(now / 1000 * 2 * Math.PI / PER), c = Math.cos(a), s = Math.sin(a), ci = Math.cos(-a), si = Math.sin(-a);
        const rot = (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
        const cw = Math.ceil(cv.width / cell), ch = Math.ceil(cv.height / cell);
        g.clearRect(0, 0, cv.width, cv.height);
        g.fillStyle = INK;
        const L = (p0, p1, A) => pxLine(g, p0[0] * k + ox, p0[1] * k + oy, p1[0] * k + ox, p1[1] * k + oy, cell, A);
        // each wall is a single vertical plane: base line, top edge and the two end edges
        walls.forEach(([x0, y0, x1, y1]) => {
          const [a0, b0] = rot(x0, y0), [a1, b1] = rot(x1, y1);
          const t0 = P(a0, b0, HW), t1 = P(a1, b1, HW), f0 = P(a0, b0, 0), f1 = P(a1, b1, 0);
          L(f0, f1, .3); L(t0, t1, .85); L(f0, t0, .55); L(f1, t1, .55);
        });
      };
      size(); draw(performance.now());
      new ResizeObserver(() => { size(); draw(performance.now()); }).observe(cv);
      if (RM) return;
      let on = false, last = 0;
      new IntersectionObserver(es => es.forEach(e => on = e.isIntersecting)).observe(cv);
      (function loop(now) {
        // two-stage easing: a smoothed target chases the pointer, the view chases the smoothed target,
        // so sudden pointer jumps start and stop gently
        pan.sx += (pan.tx - pan.sx) * .035; pan.sy += (pan.ty - pan.sy) * .035;
        const dx = pan.sx - pan.x, dy = pan.sy - pan.y, moving = Math.abs(dx) + Math.abs(dy) + Math.abs(pan.tx - pan.sx) + Math.abs(pan.ty - pan.sy) > .002;
        if (moving) { pan.x += dx * .045; pan.y += dy * .045; }
        if (on && !scrolling() && now - last > (moving ? 33 : 260)) { last = now; draw(now); }
        requestAnimationFrame(loop);
      })(performance.now());
    });
  }

  /* hero sheet: a cropped view of a massing model in the manner of Midtown Manhattan, in the same 30° axon as the other models.
     Long blocks of buildings that share walls, wide avenues and narrow streets, towers at the avenue ends and low rows
     between, all rising to a denser cluster; one diagonal (Broadway), one park, and one stacked triangular tower after
     100 Flatbush: it fills the triangle the avenue, the street and Broadway leave between them, so its shape comes from the plan. Lots are drawn back to front as solid masses, so nearer buildings hide the ones
     behind. Heights drift slowly; a click plans a new district. */
  function cityPlan(R) {
    const AVE = 4.4, ST = 2.3, DEEP = 7.6, rnd = (a, b) => a + R() * (b - a);
    const ngon = (n, r, a0 = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos(a0 + i / n * 6.2832), r * Math.sin(a0 + i / n * 6.2832)]);
    const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const areaOf = p => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0) / 2;
    const clip = (p, a, b, c) => { const o = [], f = q => a * q[0] + b * q[1] - c; p.forEach((q, i) => { const r = p[(i + 1) % p.length], s = f(q), t = f(r); if (s >= 0) o.push(q); if ((s >= 0) !== (t >= 0)) { const k = s / (s - t); o.push([q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]); } }); return o; };
    const mid = p => { let A = 0, x = 0, y = 0; p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % p.length], k = a * d - c * b; A += k; x += (a + c) * k; y += (b + d) * k; }); return [x / A / 3, y / A / 3]; };
    // blocks run long between avenues and are narrow between streets
    const X = [], Y = []; for (let x = -62 - R() * 20; x < 64;) { const l = rnd(21, 29); X.push([x, l]); x += l + AVE; } for (let y = -62 - R() * 8; y < 64; y += DEEP + ST) Y.push(y);
    /* Broadway: one diagonal through the middle of the sheet; every block it crosses is cut in two. It meets the avenue at the
       corner of a block near the centre, which leaves a true triangle between avenue, street and Broadway */
    let home = null; const tx = rnd(-14, 14), east = R() < .5;      // the triangle sits at the block's west end, or at its east end with Broadway leaning the other way
    X.forEach(([x, l], i) => Y.forEach((y, j) => { const u = east ? x + l - 3 : x + 3, e = Math.abs((u - y - DEEP / 2) * C30 - tx) + 2.5 * Math.abs((u + y + DEEP / 2) / 2 - 5); if (!home || e < home.e) home = { e, i, j, x: east ? x + l : x, y }; }));
    const lean = rnd(.5, .66), ang = east ? lean : -lean, bn = [Math.cos(ang), Math.sin(ang)], bw = 1.5, bc = bn[0] * home.x + bn[1] * home.y + (east ? -bw : bw);   // normal, half width, offset
    const cut = p => [clip(p, bn[0], bn[1], bc + bw), clip(p, -bn[0], -bn[1], -(bc - bw))].filter(q => q.length > 2 && areaOf(q) > 1.2);
    // the densest cluster, a little above the middle of the sheet
    const hx = rnd(-16, 16), hy = rnd(-3, 3), dense = (x, y) => Math.exp(-((((x - y) * C30 - hx) / 24) ** 2 + (((x + y) / 2 - hy) / 11) ** 2) / 2);
    const wide = DEEP * Math.tan(lean), y1 = home.y + DEEP;
    const lot = east ? [[home.x, home.y], [home.x, y1], [home.x - wide, y1]] : [[home.x, home.y], [home.x + wide, y1], [home.x, y1]], hc = mid(lot);
    const lots = [], curbs = [], seen = (x, y) => Math.abs((x - y) * C30) < 60 && x + y > -44 && x + y < 66;
    const solid = (poly, k = 1, c = mid(poly)) => poly.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
    const put = (poly, h, tiers) => {
      const c = mid(poly), xs = poly.map(q => q[0]), ys = poly.map(q => q[1]); let z = 0; const sum = tiers.reduce((a, t) => a + t.f, 0);
      lots.push({ poly, cx: c[0], cy: c[1], w: Math.max(...xs) - Math.min(...xs), d: Math.max(...ys) - Math.min(...ys), h, tiers: tiers.map(t => { const f = t.f / sum, q = { ...t, p: t.p.map(([x, y]) => [x - c[0], y - c[1]]), hole: t.hole && t.hole.map(([x, y]) => [x - c[0], y - c[1]]), f, z }; z += f; return q; }) });
    };
    const cake = (poly, corner) => { const n = 3 + (R() * 2 | 0), c = corner || mid(poly), t = [{ p: poly, f: rnd(.9, 1.7) }]; let k = 1; for (let i = 1; i < n; i++) { k *= rnd(.66, .84); t.push({ p: solid(poly, k, c), f: i === n - 1 ? rnd(.8, 1.8) : rnd(.35, .9) }); } return t; };
    const build = (poly, kind, avenue) => {
      const [cx, cy] = mid(poly); if (!seen(cx, cy)) return;
      const D = dense(cx, cy), low = Math.max(0, Math.min(1, ((cx + cy) / 2 - 5) / 9)), damp = 1 - low * .55, a = areaOf(poly), sq = poly.length === 4;
      // whatever stands in front of the triangular tower stays below its foot
      const gap = (cx + cy - hc[0] - hc[1]) / 2, veil = gap > 0 && Math.abs(cx - cy - hc[0] + hc[1]) < 11 ? Math.max(.9, gap * .55 - 1.2) : garden && Math.abs(cx - cy - garden.c[0] + garden.c[1]) < garden.W * .8 + 6 && cx + cy > garden.c[0] + garden.c[1] ? Math.max(.9, ((cx + cy - garden.c[0] - garden.c[1]) / 2 - garden.W * .5 - 1.3) * .8 + 1) : 99;
      if (kind === 'tower') {
        const h = Math.min(veil, (rnd(2.6, 5) + D * rnd(2.5, 8.5)) * damp);
        const xs = poly.map(q => q[0]), ys = poly.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const r = R();
        if (r < .62 && h > 3) return put(poly, h, cake(poly));
        if (r < .72 && sq && Math.abs(a - (x1 - x0) * (y1 - y0)) < .01) return put(poly, h, [{ p: rect(x0 + .3, y0 + .3, x1 - .3, y0 + (y1 - y0) * .5), f: 1 }]);     // slab at the back of an open plaza
        if (r < .92) return put(poly, h, [{ p: poly, f: rnd(.25, .45) }, { p: solid(poly, rnd(.55, .72)), f: 1 }]);
        return put(poly, h * .8, [{ p: poly, f: 1 }]);
      }
      const h = (R() < .1 ? rnd(2.8, 4.2) : rnd(.9, 2.1)) * (.75 + D * .7) * (1 - low * .3);
      put(poly, Math.min(veil, h), [{ p: poly, f: 1 }]);
    };
    // one block near the edge of the middle is a park
    /* about two cities in five have a garden: a low, smooth drum with a sunken roof. It comes in three sizes: two blocks joined across
       their street, the end of one block, or just the front corner of one */
    let garden = null; const sd = tx > 0 ? -1 : 1;
    if (R() < .62) {
      const gx = sd * rnd(18, 26), z = R(), n = z < .3 ? 2 : 1, W = z < .3 ? rnd(12.8, 15.4) : z < .72 ? rnd(6, 8) : rnd(3.6, 4.6), H2 = DEEP * n + ST * (n - 1);
      X.forEach(([x, l], i) => { for (let j = 0; j + n <= Y.length; j++) for (const at of [x, x + l - W]) {
        const p = rect(at, Y[j], at + W, Y[j] + H2), c = mid(p), dx = (c[0] - c[1]) * C30, e = Math.min(Math.abs(dx - gx), Math.abs(dx + gx) + 6) + 1.4 * Math.abs((c[0] + c[1]) / 2 - 1), q = cut(p);
        if (i === home.i && home.j >= j && home.j < j + n || q.length !== 1 || areaOf(q[0]) < areaOf(p) - .01) continue;
        if (!garden || e < garden.e) garden = { e, i, j, n, W, at, a: at > x ? x : at + W, b: at > x ? at : x + l, p, c, dx };
      } });
      if (garden && garden.W < 5) {                               // the smallest shares its depth with an ordinary building behind it
        const g = garden, y0 = Y[g.j], ym = y0 + DEEP - g.W; g.back = rect(g.at, y0, g.at + g.W, ym); g.p = rect(g.at, ym, g.at + g.W, y0 + DEEP); g.c = mid(g.p);
      }
      if (garden && garden.e > 13) garden = null;                 // no clear pair of blocks in view this time (about half the tries)
    }
    let park = null; const px = (garden ? -Math.sign(garden.dx) : R() < .5 ? -1 : 1) * rnd(20, 30);
    X.forEach(([x, l], i) => Y.forEach((y, j) => { const cx = x + l / 2, cy = y + DEEP / 2, e = (i === home.i && j === home.j || garden && i === garden.i && j >= garden.j && j < garden.j + garden.n ? 99 : 0) + Math.abs((cx - cy) * C30 - px) + 2 * Math.abs((cx + cy) / 2 - 3); if (!park || e < park.e) park = { e, i, j }; }));
    X.forEach(([x, l], i) => Y.forEach((y, j) => {
      const inG = garden && i === garden.i && j >= garden.j && j < garden.j + garden.n;
      const blk = rect(inG ? garden.a : x, y, inG ? garden.b : x + l, y + DEEP); if (inG && garden.n < 2) blk.splice(0, 4, ...rect(x, y, x + l, y + DEEP)); cut(blk).forEach(b => curbs.push(b));
      if (i === park.i && j === park.j) { const m = .9; cut(rect(x + m, y + m, x + l - m, y + DEEP - m)).forEach(b => curbs.push(b)); return; }
      const parcels = []; let a = x, b = x + l, e0 = rnd(4.6, 6.6), e1 = rnd(4.6, 6.6);
      const here = i === home.i && j === home.j, rest = (x0, s) => { const q = clip(rect(x0, y, x0 + 13, y + DEEP), bn[0] * s, bn[1] * s, (bc + bw * s) * s); if (q.length > 2) parcels.push([q, 'tower']); };
      if (inG && garden.back) parcels.push([garden.back, 'row']);
      if (inG) { a = garden.a; b = garden.b; e0 = 0; if (b - a < 9) e1 = b - a; } else if (here && !east) { e0 = 13; rest(x, 1); } else parcels.push([rect(a, y, a + e0, y + DEEP), 'tower']);
      if (here && east) { e1 = 13; rest(b - 13, -1); } else parcels.push([rect(b - e1, y, b, y + DEEP), 'tower']); a += e0; b -= e1;
      // mid-block: sometimes one deep lot, otherwise two rows of narrow ones back to back
      while (b - a > .1) {
        let run = b - a;
        if (run > 9 && R() < .3) { const w = rnd(5, 7), k = R(); const q = rect(a, y, a + w, y + DEEP); parcels.push([q, k < .3 ? 'tower' : k < .55 ? 'court' : k < .75 ? 'ell' : 'yard']); a += w; continue; }
        const w = run > 11 ? rnd(6, 9) : run, split = DEEP * rnd(.44, .56);
        [[y, y + split], [y + split, y + DEEP]].forEach(([y0, y1]) => { let u = a; while (a + w - u > .05) { let s = rnd(1.9, 3.8); if (a + w - u - s < 1.7) s = a + w - u; parcels.push([rect(u, y0, u + s, y1), 'row']); u += s; } });
        a += w;
      }
      parcels.forEach(([p, kind]) => {
        const pcs = cut(p), whole = pcs.length === 1 && Math.abs(areaOf(pcs[0]) - areaOf(p)) < .01, [cx, cy] = mid(p);
        if (whole && !['row', 'tower'].includes(kind)) {
          if (!seen(cx, cy)) return;
          const [[x0, y0], , [x1, y1]] = p, w = x1 - x0, d = y1 - y0, h = rnd(1.6, 3.6);
          if (kind === 'court') return put(p, h, [{ p: [[x0, y0], [x1, y0], [x1, y1], [x1 - w * .28, y1], [x1 - w * .28, y0 + d * .3], [x0 + w * .28, y0 + d * .3], [x0 + w * .28, y1], [x0, y1]], f: 1 }]);
          if (kind === 'ell') return put(p, h, [{ p: [[x0, y0], [x1, y0], [x1, y0 + d * .42], [x0 + w * .42, y0 + d * .42], [x0 + w * .42, y1], [x0, y1]], f: 1 }]);
          if (kind === 'yard') return put(p, h, [{ p, f: 1, hole: solid(p, .48) }]);

        }
        pcs.forEach(q => {
          build(q, kind === 'row' ? 'row' : 'tower');
        });
      });
    }));
    if (garden) {
      const ring = q => ngon(64, q).map(([u, v]) => [garden.c[0] + u, garden.c[1] + v]);
      const rad = Math.min(garden.W, garden.p[2][1] - garden.p[0][1]) * .47;
      if (garden.n > 1) curbs.push(garden.p);
      put(garden.p, rnd(1.5, 2) + rad * .27, [{ p: ring(rad), f: 1, smooth: 1, hole: ring(rad * rnd(.58, .74)), floor: .62 }]);
    }
    /* the triangular tower: five tiers with 100 Flatbush's proportions, each set back toward one corner of the lot (picked at
       random), so every face stays parallel to the avenue, the street or Broadway */
    const pin = lot[R() * 3 | 0];
    put(lot, 12.5, [[1, 4.2], [.92, 12.4], [.84, 11.2], [.77, 10.2], [.7, 10.1]].map(([k, f]) => ({ p: solid(lot, k, pin), f })));
    lots[lots.length - 1].type = 'triangle';
    // a tall tower only goes where the building below fills a whole rectangular lot, so its plinth is always its own: never the
    // garden, an L, a U, a courtyard, a slab on a plaza or a lot cut by Broadway
    const own = l => { const b = l.tiers[0]; return b.p.length === 4 && !b.hole && !b.smooth && Math.abs(areaOf(b.p) - l.w * l.d) < .01; };
    // one or two tall towers in the cluster
    lots.filter(l => !l.type && own(l) && Math.abs(l.cx - l.cy - hc[0] + hc[1]) > 10 && l.poly.length === 4 && l.w > 4 && l.d > 5 && Math.abs((l.cx - l.cy) * C30 - hx) < 30 && (l.cx + l.cy) / 2 > -4 && (l.cx + l.cy) / 2 < 8.5).map(l => [R(), l]).sort((a, b) => a[0] - b[0]).slice(0, 1 + (R() < .5)).forEach(([, l]) => {
      /* tower on a base: the tower's plan varies from near square to a slab either way round, centred or pushed to an edge
         of its base; the bulkier it is the shorter it stands */
      const tw = l.w * rnd(.5, .82), td = l.d * rnd(.36, .68), ex = (l.w - tw) / 2 - .25, ey = (l.d - td) / 2 - .25;
      const ox = R() < .4 ? 0 : (R() < .5 ? -1 : 1) * Math.max(0, ex), oy = R() < .4 ? 0 : (R() < .5 ? -1 : 1) * Math.max(0, ey);
      l.h = Math.max(10.5, 18 - tw * td * .36) + rnd(-1, 1.2); const f = rnd(1.1, 2.6) / l.h;
      l.tiers = [{ p: l.tiers[0].p, f, z: 0 }, { p: rect(ox - tw / 2, oy - td / 2, ox + tw / 2, oy + td / 2), f: 1 - f, z: f }];
    });
    /* half the time the whole plan is mirrored: avenues run the other way across the sheet, and the triangle with them */
    if (R() < .5) {
      const m = p => p.map(([x, y]) => [y, x]).reverse();
      lots.forEach(l => { l.poly = m(l.poly); [l.cx, l.cy, l.w, l.d] = [l.cy, l.cx, l.d, l.w]; l.tiers.forEach(t => { t.p = m(t.p); if (t.hole) t.hole = m(t.hole); }); });
      curbs.forEach((c, i) => { curbs[i] = m(c); });
    }
    /* painter's order for disjoint convex lots, seen from the lower right: where two overlap across the view, the farther goes first */
    const n = lots.length, U = lots.map(l => { const u = l.poly.map(([x, y]) => x - y); return [Math.min(...u), Math.max(...u)]; });
    const depth = (p, u) => { let a = 1e9, b = -1e9; p.forEach(([x, y], i) => { const [v, w] = p[(i + 1) % p.length], s = x - y, t = v - w; if ((s - u) * (t - u) <= 0 && s !== t) { const k = (u - s) / (t - s), q = x + y + (v + w - x - y) * k; a = Math.min(a, q); b = Math.max(b, q); } }); return (a + b) / 2; };
    const after = lots.map(() => []), deg = new Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = Math.max(U[i][0], U[j][0]), b = Math.min(U[i][1], U[j][1]); if (b - a < 1e-4) continue; const m = (a + b) / 2; if (depth(lots[i].poly, m) < depth(lots[j].poly, m)) { after[i].push(j); deg[j]++; } else { after[j].push(i); deg[i]++; } }
    const out = [], q = []; deg.forEach((d, i) => { if (!d) q.push(i); }); while (q.length) { const i = q.pop(); out.push(lots[i]); after[i].forEach(j => { if (!--deg[j]) q.push(j); }); }
    out.forEach(l => { l.h0 = l.th = l.h; l.next = l.type ? Infinity : 0; });
    out.curbs = curbs; return out;
  }
  /* tones for the shaded sides: the plates' own 2 px dot screen at a few densities */
  function cityTones(g, dpr) {
    return [6, 12, 19, 26].map(q => {
      const c = document.createElement('canvas'), n = 16 * dpr; c.width = c.height = Math.round(n);
      const x = c.getContext('2d'); x.scale(c.width / 16, c.height / 16); x.fillStyle = INK;
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (BAYER8[j * 8 + i] < q) x.fillRect(i * 2, j * 2, 1.2, 1.2);
      return g.createPattern(c, 'repeat');
    });
  }
  function drawCity(g, lots, W, H, cell, k, ground, tones) {
    // W, H in cells; k cells per unit; the middle of the plan sits a little below the middle of the sheet
    const ox = W / 2, oy = H * .56, P = (x, y, z) => [ox + (x - y) * C30 * k, oy + ((x + y) * S30 - z) * k];
    const line = (a, b, A) => Math.max(a[0], b[0]) < 0 || Math.min(a[0], b[0]) > W || Math.max(a[1], b[1]) < 0 || Math.min(a[1], b[1]) > H ? 0 : pxLine(g, a[0], a[1], b[0], b[1], cell, A);
    const solid = (pts, shade) => {
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * cell, y * cell) : g.moveTo(x * cell, y * cell)); g.closePath();
      g.fillStyle = ground; g.fill();
      if (shade) { g.fillStyle = shade; g.fill(); }
      g.fillStyle = INK;
    };
    g.clearRect(0, 0, W * cell, H * cell); g.fillStyle = INK;
    lots.curbs.forEach(q => { const c = q.map(([x, y]) => P(x, y, 0)); c.forEach((a, i) => line(a, c[(i + 1) % c.length], .7)); });
    lots.forEach(l => {
      const [mx, my] = P(l.cx, l.cy, 0), rr = (l.w + l.d) * k * .5;
      if (mx + rr < 0 || mx - rr > W || my + rr < 0 || my - l.h * k - rr > H) return;
      l.tiers.forEach(t => {
        const z = t.z * l.h;
        const h = l.h * t.f, n = t.p.length, q = t.p.map(([x, y]) => [l.cx + x, l.cy + y]);
        const lo = q.map(([x, y]) => P(x, y, z)), hi = q.map(([x, y]) => P(x, y, z + h));
        // sides facing the viewer, far to near
        const F = [];
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, nx = q[j][1] - q[i][1], ny = q[i][0] - q[j][0]; F.push({ i, j, on: nx + ny > 1e-6, d: q[i][0] + q[i][1] + q[j][0] + q[j][1], nx, ny }); }
        F.filter(f => f.on).sort((u, v) => u.d - v.d).forEach(f => {
          const lit = f.nx / Math.hypot(f.nx, f.ny);              // sides turned to the right take a light tone, so volumes read
          solid([lo[f.i], lo[f.j], hi[f.j], hi[f.i]], tones[Math.round(3 * Math.max(0, lit))] );
          line(lo[f.i], lo[f.j], .85);
          if (!t.smooth || !F[(f.i + n - 1) % n].on) line(lo[f.i], hi[f.i], .85);
          if (!t.smooth || !F[f.j].on) line(lo[f.j], hi[f.j], .85);
        });
        solid(hi);
        hi.forEach((p, i) => line(p, hi[(i + 1) % n], .85));
        const loop = (pts, A) => pts.forEach((p, i) => line(p, pts[(i + 1) % pts.length], A));
        const at = (poly, zz) => poly.map(([x, y]) => P(l.cx + x, l.cy + y, zz));
        if (t.hole) {                                             // a well down to t.floor (a share of the height; the ground by default): its far wall and floor show inside the rim
          const rim = at(t.hole, z + h), foot = at(t.hole, (t.floor || 0) * l.h);
          solid(rim); g.save(); g.beginPath(); rim.forEach(([x, y], i) => i ? g.lineTo(x * cell, y * cell) : g.moveTo(x * cell, y * cell)); g.closePath(); g.clip();
          t.hole.forEach(([x, y], i) => { const j = (i + 1) % rim.length, [u, v] = t.hole[j]; if (x + y + u + v < 0) solid([rim[i], rim[j], foot[j], foot[i]], tones[x + u < y + v ? 3 : 2]); });
          loop(foot, .85); g.restore(); loop(rim, .85);
        }
      });
    });
  }
  function city() {
    const cv = $('canvas.axon[data-massing="city"]'); if (!cv) return;
    const g = cv.getContext('2d'), plate = cv.closest('.plate') || cv, ground = GROUNDS[$('canvas.dither', plate)?.dataset.ground] || GROUNDS.pink;
    let lots = cityPlan(Math.random), dpr = 1, tones = null, cost = 0;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); tones = cityTones(g, dpr); };
    const draw = () => {
      if (!cv.width || !cv.height) return;
      const cell = Math.max(1, Math.round(1.1 * dpr)), W = cv.width / cell, H = cv.height / cell, t0 = performance.now();
      drawCity(g, lots, W, H, cell, Math.max(W / 108, H / 30), ground, tones);   // the plan always overfills the sheet
      cost = performance.now() - t0;
    };
    size(); draw();
    new ResizeObserver(() => { size(); draw(); }).observe(cv);
    plate.addEventListener('click', () => { lots = cityPlan(Math.random); draw(); });
    if (RM) return;
    let on = false, last = 0;
    new IntersectionObserver(es => es.forEach(e => on = e.isIntersecting)).observe(cv);
    (function loop(now) {
      // stepped like the exhibits, and slower still on a machine that finds the drawing heavy
      if (on && !scrolling() && now - last > Math.max(260, cost * 10)) {
        last = now;
        lots.forEach(l => { if (now > l.next) { if (l.next) l.th = l.h0 * (.85 + Math.random() * .3); l.next = now + 9000 + Math.random() * 16000; } l.h += (l.th - l.h) * .05; });
        draw();
      }
      requestAnimationFrame(loop);
    })(performance.now());
  }

  function axons() {
    /* axonometric view; el is the camera's elevation (the default 35.26° gives the classic 30° axon) */
    const EL0 = Math.atan(1 / Math.SQRT2), SK = C30 * Math.SQRT2;
    const proj = (el) => { const sy = C30 * Math.sin(el), sz = SK * Math.cos(el); return (x, y, z) => [(x - y) * C30, (x + y) * sy - z * sz]; };
    const P0 = proj(EL0);
    const edges = (list, P) => {
      const lines = [];
      list.forEach(pl => {
        const n = pl.p.length, lo = pl.p.map(([x, y]) => P(x, y, pl.z)), hi = pl.p.map(([x, y]) => P(x, y, pl.z + pl.h));
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          lines.push([lo[i], lo[j], !pl.h]);
          if (pl.h) { lines.push([hi[i], hi[j], false]); lines.push([lo[i], hi[i], false]); }
        }
      });
      return lines;
    };
    /* exhibits A, B, D, E answer the pointer the way the footer model does: moving left/right turns the model and it
       keeps that turn, resuming its slow wobble around it; moving up/down tilts it, and the tilt eases back once the
       pointer leaves the plate. Exhibit C (the plan) keeps its own pan. */
    const TURN = new Set(['terminal', 'highrise', 'factory', 'campus']);
    const AMP = 3 * Math.PI / 180, PER = 16;
    $$('canvas.axon').forEach(cv => {
      if (cv.dataset.massing === 'clinicplan' || cv.dataset.massing === 'city') return;
      const kind = cv.dataset.massing, pad = cv.dataset.pad ? +cv.dataset.pad : .14;
      const make = () => DYN[kind] ? DYN[kind]() : makeWobble(MASSING[kind] || []);
      const turns = TURN.has(kind) && !RM;
      const view = { yaw: 0, el: EL0, vYaw: 0, vEl: 0, over: false, lx: 0, ly: 0 };
      let model = make(), vb, cx = 0, cy = 0, cz = 0;
      // pivot: middle of the footprint's bounding box, half way up
      const centre = () => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; model.field.forEach(([x, y, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; cz = (z0 + z1) / 2; };
      // extra turn on top of the model's own motion; the campus has none of its own, so it gets the same ±3° wobble here
      const extra = (now) => view.yaw + (kind === 'campus' && !RM ? AMP * Math.sin(now / 1000 * 2 * Math.PI / PER) : 0);
      const turn = (a) => { const c = Math.cos(a), s = Math.sin(a); return ([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };
      const bounds = (a, el) => {
        const P = proj(el), r = turn(a), fp = [];
        const amps = kind === 'campus' ? [-AMP, 0, AMP] : [0];
        amps.forEach(d => { const rr = turn(a + d); model.field.forEach(([x, y, z]) => { const [u, v] = rr([x, y]); fp.push(P(u, v, z)); }); });
        const xs = fp.map(q => q[0]), ys = fp.map(q => q[1]);
        const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], k = model.pad ?? pad;
        const pw = (b[2] - b[0]) * k, ph = (b[3] - b[1]) * k;
        return [b[0] - pw, b[1] - ph, b[2] - b[0] + pw * 2, b[3] - b[1] + ph * 2];
      };
      // framed once, at the default view: turning and tilting happen in place at a fixed zoom
      const frameModel = () => {
        centre(); vb = bounds(0, EL0);
        if (!turns) return;
        // centre the frame on the pivot, so the model turns about the middle of its plate
        const [px, py] = P0(cx, cy, cz), hw = Math.max(px - vb[0], vb[0] + vb[2] - px), hh = Math.max(py - vb[1], vb[1] + vb[3] - py);
        vb = [px - hw, py - hh, hw * 2, hh * 2];
      };
      frameModel();
      const g = cv.getContext('2d');
      let W = 0, dpr = 1, H = 0, shown = null;
      const size = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
      const draw = (boxes, now = performance.now()) => {
        if (!W) return;
        shown = boxes || shown || model.frame(now);
        const r = turn(extra(now)), P = turns ? proj(view.el) : P0;
        const polys = shown.map(toPoly).map(pl => (turns || kind === 'campus') ? { p: pl.p.map(r), z: pl.z, h: pl.h } : pl);
        // keep the model's centre on the same spot whatever the tilt
        const c0 = P0(cx, cy, cz), c1 = P(cx, cy, cz), tx = c0[0] - c1[0], ty = c0[1] - c1[1];
        const cell = Math.max(1, Math.round(1.1 * dpr));
        const k = Math.min(W / vb[2], H / vb[3]) * dpr / cell;
        const ox = (cv.width / cell - vb[2] * k) / 2 - vb[0] * k, oy = (cv.height / cell - vb[3] * k) / 2 - vb[1] * k;
        g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = INK;
        edges(polys, P).forEach(([a, b, dashed]) => pxLine(g, (a[0] + tx) * k + ox, (a[1] + ty) * k + oy, (b[0] + tx) * k + ox, (b[1] + ty) * k + oy, cell, dashed ? .35 : .72, dashed));
      };
      size(); draw();
      new ResizeObserver(() => { size(); draw(); }).observe(cv);
      const plate = cv.closest('.plate');
      if (DYN[kind] && plate) {
        /* a click on the drawing makes a new set. Inside an exhibit the whole panel captures the pointer for dragging,
           so the click lands on the panel: check it fell on the drawing and that the pointer didn't travel (a drag) */
        let down = null;
        plate.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
        (cv.closest('.exhibit') || plate).addEventListener('click', e => {
          const r = plate.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
          if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
          model = make(); frameModel(); draw(model.frame(performance.now()));
        });
      }
      if (RM) return;
      if (turns && plate) {
        plate.addEventListener('pointermove', (e) => {
          if (e.pointerType !== 'mouse') return;
          if (!view.over) { view.over = true; view.lx = e.clientX; view.ly = e.clientY; }
          const mdx = e.clientX - view.lx, mdy = e.clientY - view.ly;
          view.vYaw -= mdx * .00042; view.vEl += mdy * .00045;     // same feel as the footer model
          view.lx = e.clientX; view.ly = e.clientY;
        }, { passive: true });
        plate.addEventListener('pointerleave', () => { view.over = false; });
      }
      // state updates at ~25 fps; redraws every 260 ms for a stepped look,
      // and at full rate while the view is turning or tilting
      const STEP = 260;
      let on = false, last = 0, lastDraw = 0;
      new IntersectionObserver(es => es.forEach(e => on = e.isIntersecting)).observe(cv);
      (function loop(now) {
        let moving = false;
        if (turns && on) {
          view.yaw += view.vYaw; view.el += view.vEl; view.vYaw *= .9; view.vEl *= .9;
          view.el = Math.max(0, Math.min(Math.PI / 2 - .03, view.el));   // from eye level (horizontal) to almost straight down
          if (!view.over) view.el = EL0 + (view.el - EL0) * .992;   // the tilt settles back once the pointer has left
          moving = Math.abs(view.vYaw) + Math.abs(view.vEl) > 1e-4 || Math.abs(view.el - EL0) > .002;
        }
        if (on && now - last > (moving ? 16 : 40)) {
          last = now;
          const boxes = model.frame(now);
          if (now - lastDraw >= (moving ? 16 : STEP) && !scrolling()) { lastDraw = now; draw(boxes, now); }
        }
        requestAnimationFrame(loop);
      })(performance.now());
    });
  }

  /* footer wireframe: 3–4 random volumes, new set per visit and on click. Pointer motion over the
     blocks nudges the rotation and raises pixelation, which eases back down afterwards. */
  function wire() {
    const cv = $('#wire'); if (!cv) return;
    const ctx = cv.getContext('2d');
    let vols = [], w = 0, h = 0, dpr = 1, on = false, over = false;
    let yawOff = 0, pitOff = 0, vYaw = 0, vPit = 0, E = 0, lv = 0, lt = 0, lx = 0, ly = 0, bb = [0, 0, 0, 0];
    const spin = Math.random() * 6.28;
    const generate = () => {
      const R = Math.random, n = 3 + (R() < .5 ? 1 : 0), out = [];
      for (let i = 0; i < n; i++) {
        const bw = 3 + R() * 7, bd = 3 + R() * 6, bh = i === 0 ? 8 + R() * 8 : 2 + R() * 8;
        out.push({ b: [(R() - .5) * 8 - bw / 2, (R() - .5) * 7 - bd / 2, R() < .25 ? R() * 5 : 0, bw, bd, bh] });
      }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z1 = 0;
      out.forEach(({ b: [x, y, z, bw, bd, bh] }) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x + bw); y0 = Math.min(y0, y); y1 = Math.max(y1, y + bd); z1 = Math.max(z1, z + bh); });
      const k = 18 / Math.max(x1 - x0, y1 - y0, z1 * 1.1), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      out.forEach(o => { const [x, y, z, bw, bd, bh] = o.b; o.b = [(x - cx) * k, (y - cy) * k, z * k, bw * k, bd * k, bh * k]; o.wt = .45 + Math.random() * 1.1; });
      out.zTop = z1 * k;
      vols = out;
    };
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; };
    const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    const draw = (t) => {
      yawOff += vYaw; pitOff += vPit; vYaw *= .9; vPit *= .9;
      pitOff = Math.max(-.5, Math.min(.6, pitOff)); if (!over) pitOff *= .995;
      const floor = over ? .5 : 0;
      E = floor + (E - floor) * .982;
      const yaw = spin + t * .16 + yawOff, pitch = .38 + pitOff, F = Math.min(w, h) * 1.02, Dz = 34, cz = (vols.zTop || 12) / 2;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const P = (x, y, z) => {
        z -= cz;
        const x1 = x * cyw - y * syw, y1 = x * syw + y * cyw;
        const y2 = y1 * cp - z * sp, z2 = y1 * sp + z * cp, k = F / (Dz + y2);
        return [w / 2 + x1 * k, h / 2 - z2 * k];
      };
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#FEFEFE';
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      vols.forEach(v => {
        const p = Math.max(1, Math.round(Math.min(5, 1.2 + E * v.wt) * dpr));   // cell size in device px
        const [x, y, z, bw, bd, bh] = v.b;
        const c = [[x, y, z], [x + bw, y, z], [x + bw, y + bd, z], [x, y + bd, z], [x, y, z + bh], [x + bw, y, z + bh], [x + bw, y + bd, z + bh], [x, y + bd, z + bh]].map(q => P(...q));
        c.forEach(([qx, qy]) => { bx0 = Math.min(bx0, qx); bx1 = Math.max(bx1, qx); by0 = Math.min(by0, qy); by1 = Math.max(by1, qy); });
        const f = dpr / p;
        EDGES.forEach(([a, e]) => pxLine(ctx, c[a][0] * f, c[a][1] * f, c[e][0] * f, c[e][1] * f, p, .95, false, .34, .16));
      });
      bb = [bx0, by0, bx1, by1];
    };
    generate(); size(); draw(0);
    new ResizeObserver(() => { size(); draw(performance.now() / 1000); }).observe(cv);
    const frame = $('#endframe');
    if (frame) frame.addEventListener('click', (e) => {
      if (e.target.closest('a,#b64')) return;
      generate(); E = Math.max(E, 4);
      const dlg = $('#endDialog');
      if (dlg && !RM) {
        /* the dialog appears 70% of the way from its usual spot toward the click, kept inside the frame */
        dlg.style.left = ''; dlg.style.top = '';
        const f = frame.getBoundingClientRect(), d = dlg.getBoundingClientRect();
        const cx = d.left + d.width / 2 - f.left, cy = d.top + d.height / 2 - f.top;
        const tx = cx + (e.clientX - f.left - cx) * .7, ty = cy + (e.clientY - f.top - cy) * .7;
        const x = Math.max(d.width / 2 + 6, Math.min(f.width - d.width / 2 - 6, tx)), y = Math.max(d.height / 2 + 6, Math.min(f.height - d.height / 2 - 6, ty));
        dlg.style.left = x + 'px'; dlg.style.top = (y - d.height / 2) + 'px';
        clearTimeout(dlg._t); dlg.classList.add('show'); dlg._t = setTimeout(() => dlg.classList.remove('show'), 900);
      }
    });
    if (RM) return;
    new IntersectionObserver(es => es.forEach(e => on = e.isIntersecting)).observe(cv);
    const host = frame || cv;
    const overBlocks = (e) => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      return x > bb[0] - 10 && x < bb[2] + 10 && y > bb[1] - 10 && y < bb[3] + 10;
    };
    host.addEventListener('pointerleave', () => { over = false; });
    host.addEventListener('pointermove', (e) => {
      if (!overBlocks(e)) { over = false; return; }
      if (!over) { over = true; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; lv = 0; }
      const mdx = e.clientX - lx, mdy = e.clientY - ly;
      vYaw += mdx * .00042; vPit += mdy * .0003;
      const v = Math.hypot(mdx, mdy) / Math.max(8, e.timeStamp - lt);
      E = Math.min(3, E + v * .3 + Math.abs(v - lv) * 1.3);
      lx = e.clientX; ly = e.clientY; lt = e.timeStamp; lv = v;
    }, { passive: true });
    (function loop(now) { if (on && !scrolling()) draw(now / 1000); requestAnimationFrame(loop); })(performance.now());
  }

  /* footer: loading dialog flash, and the base64 line that decodes on hover or click */
  function endScreen() {
    const dlg = $('#endDialog'), frame = $('#endframe');
    if (dlg && frame && !RM) {
      let last = 0;
      new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting && performance.now() - last > 8000) {
          last = performance.now(); dlg.style.left = ''; dlg.style.top = ''; dlg.classList.add('show');
          setTimeout(() => dlg.classList.remove('show'), 1500);
        }
      }), { threshold: .45 }).observe(frame);
    }
    const el = $('#b64'); if (!el) return;
    const plain = el.dataset.plain, enc = btoa(String.fromCharCode(...new TextEncoder().encode(plain)));   // UTF-8, so the ā survives decoding
    el.textContent = enc;
    const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let raf = 0;
    const morph = (target) => {
      cancelAnimationFrame(raf);
      const len = Math.max(el.textContent.length, target.length), t0 = performance.now(), dur = 650;
      (function f(now) {
        const p = Math.min(1, (now - t0) / dur);
        let s = '';
        for (let i = 0; i < len; i++) s += (i / len < p) ? (target[i] || '') : CH[(Math.random() * CH.length) | 0];
        el.textContent = s;
        if (p < 1) raf = requestAnimationFrame(f); else el.textContent = target;
      })(t0);
    };
    el.addEventListener('mouseenter', () => morph(plain));
    el.addEventListener('mouseleave', () => morph(enc));
    el.addEventListener('click', () => morph(el.textContent === plain ? enc : plain));
  }

  /* tab title scrolls slowly, one character at a time */
  function titleTicker() {
    if (RM) return;
    const t = document.title + '   ·   ';
    let i = 0;
    setInterval(() => { i = (i + 1) % t.length; document.title = t.slice(i) + t.slice(0, i); }, 450);
  }

  /* quotes: one shows at a time; its body glitches now and then, and a click morphs it into another */
  function quotes() {
    const box = $('.quotes'); if (!box) return;
    const nests = $$(':scope > .nest', box); if (nests.length < 2) return;
    const Q = nests.map(n => ({ l: $('.label', n).textContent, b: $('h3', n).textContent, open: !n.hasAttribute('data-noopen') }));
    nests.slice(1).forEach(n => n.remove());
    const card = nests[0], lab = $('.label', card), h = $('h3', card), shuf = $('.shuf', card);
    card.classList.add('qcard'); card.tabIndex = 0; card.setAttribute('role', 'button');
    h.setAttribute('aria-hidden', 'true'); lab.setAttribute('aria-hidden', 'true');
    const live = document.createElement('span'); live.className = 'vh'; live.setAttribute('aria-live', 'polite'); card.appendChild(live);
    // the opening quote is random, but never one marked data-noopen
    const openers = Q.map((q, i) => q.open ? i : -1).filter(i => i >= 0);
    let cur = openers.length ? openers[Math.random() * openers.length | 0] : 0, busy = false, hover = false;
    const recent = [cur];   // the last three quotes shown; the next pick avoids all of them
    lab.textContent = Q[cur].l;   // a random quote greets each visit
    const GL = '▓▒░█▌▐▀▄#/\\_=+*<>';
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const set = (s) => { h.textContent = s; h.dataset.g = s; };
    const setMixed = (chars) => {
      h.innerHTML = chars.map(c => c.g ? '<span class="gx">' + esc(c.ch) + '</span>' : esc(c.ch)).join('');
      h.dataset.g = chars.map(c => c.ch).join('');
    };
    const fit = () => {
      h.style.minHeight = '';
      let m = 0;
      Q.forEach(q => { h.textContent = q.b; m = Math.max(m, h.offsetHeight); });
      h.style.minHeight = m + 'px'; set(Q[cur].b);
    };
    const slices = (k) => {
      const r = () => (Math.random() * 100).toFixed(1) + '%';
      const a1 = Math.random() * 80, a2 = Math.random() * 80;
      h.style.setProperty('--a1', a1 + '%'); h.style.setProperty('--b1', Math.max(0, 100 - a1 - 6 - Math.random() * 22) + '%');
      h.style.setProperty('--a2', a2 + '%'); h.style.setProperty('--b2', Math.max(0, 100 - a2 - 4 - Math.random() * 16) + '%');
      h.style.setProperty('--d1', ((Math.random() * 2 - 1) * 5 * k).toFixed(1) + 'px');
      h.style.setProperty('--d2', ((Math.random() * 2 - 1) * 4 * k).toFixed(1) + 'px');
      return r;
    };
    /* idle cue: letters briefly break into pixel blocks, in irregular bursts plus a faint steady tick.
       Each flash lands exactly where that letter will sit in the next quote: a hidden twin of the
       heading (ov) holds the next quote's layout, and the current letter under it steps aside */
    let nxt = 1 % Q.length, flick = new Map(), under = [], cand = [];
    const ov = document.createElement('h3');
    ov.className = 'qov'; ov.setAttribute('aria-hidden', 'true');
    h.after(ov);
    if (getComputedStyle(h.parentNode).position === 'static') h.parentNode.style.position = 'relative';
    /* map each letter of the next quote to the current letter it would sit on */
    const layout = () => {
      if (busy) return;
      ov.style.left = h.offsetLeft + 'px'; ov.style.top = h.offsetTop + 'px'; ov.style.width = h.offsetWidth + 'px';
      const ct = Q[cur].b, nt = Q[nxt].b;
      ov.innerHTML = nt.split('').map(c => '<span>' + esc(c) + '</span>').join('');
      const nr = [...ov.children].map(s => s.getBoundingClientRect());
      ov.textContent = '';
      set(ct);
      const tn = h.firstChild, rg = document.createRange();
      const cr = ct.split('').map((_, i) => { rg.setStart(tn, i); rg.setEnd(tn, i + 1); return rg.getBoundingClientRect(); });
      under = nr.map(r => {
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        return cr.findIndex(q => cx >= q.left && cx < q.right && cy >= q.top && cy < q.bottom);
      });
      /* the shuffle mark sits right after the quote's last letter; no letter may flash on top of it */
      const e = cr[cr.length - 1], cb = card.getBoundingClientRect(), sx = e.right + 7, sr = sx + 14;
      if (shuf) { shuf.style.left = (sx - cb.left - card.clientLeft) + 'px'; shuf.style.top = (e.top + e.height / 2 - cb.top - 5) + 'px'; shuf.classList.add('on'); }
      const onMark = r => shuf && r.right > sx - 2 && r.left < sr && r.bottom > e.top + 4 && r.top < e.bottom - 4;
      cand = [];
      for (let j = 0; j < nt.length; j++) if (nt[j] !== ' ' && !onMark(nr[j]) && !(under[j] >= 0 && ct[under[j]] === nt[j])) cand.push(j);
      flick.clear();
    };
    const pickNext = () => {
      let pool = Q.map((_, i) => i).filter(i => !recent.includes(i));
      if (!pool.length) pool = Q.map((_, i) => i).filter(i => i !== cur);
      nxt = pool[Math.random() * pool.length | 0]; layout();
    };
    const PX = '░▒▓█';
    /* all sources share one redraw per frame, however many letters changed in it */
    let queued = false;
    const paint = () => {
      if (queued) return; queued = true;
      requestAnimationFrame(() => {
        queued = false; if (busy) return;
        const ct = Q[cur].b, nt = Q[nxt].b;
        if (!flick.size) { set(ct); ov.textContent = ''; return; }
        const hide = new Set(); flick.forEach((_, j) => { if (under[j] >= 0) hide.add(under[j]); });
        /* current letters under a flash go invisible but keep their width, so nothing reflows */
        h.innerHTML = ct.split('').map((ch, i) => hide.has(i) ? '<span class="gz">' + esc(ch) + '</span>' : esc(ch)).join('');
        h.dataset.g = ct;
        ov.innerHTML = nt.split('').map((ch, j) => {
          const f = flick.get(j);
          if (!f) return esc(ch);
          return f.g ? '<span class="gk">' + esc(ch) + '<i class="gx">' + esc(f.ch) + '</i></span>' : '<b class="gv">' + esc(f.ch) + '</b>';
        }).join('');
      });
    };
    /* three independent sources: two "bursters" that sit quiet for a random spell (7–20 s) then fire
       2–5 quick flickers around one spot (bursts may overlap), plus a slow steady tick. Every letter
       that flashes is the next quote's, in its place */
    const rpx = () => ({ ch: PX[Math.random() * 4 | 0], g: 1 });
    const awake = () => !busy && !document.hidden;
    const pick = (near) => {
      const free = cand.filter(j => !flick.has(j));
      if (!free.length) return -1;
      if (near == null) return free[Math.random() * free.length | 0];
      const close = free.filter(j => Math.abs(j - near) <= 3);
      return close.length ? close[Math.random() * close.length | 0] : -1;
    };
    const flicker = (j, seq, lo, hi) => {
      if (j < 0 || busy) return;
      const q = cur, n = nxt; let k = 0;
      (function step() {
        if (busy || q !== cur || n !== nxt) { flick.delete(j); return; }
        if (k >= seq.length) { flick.delete(j); paint(); return; }
        const f = seq[k++]; flick.set(j, f); paint();
        setTimeout(step, f.d || lo + Math.random() * (hi - lo));
      })();
    };
    const timers = [0, 0, 0];
    const burster = (s) => {
      let t = 0;
      let c = awake() ? pick() : -1;
      if (c >= 0) {
        const n = 2 + (Math.random() * 4 | 0);
        for (let k = 0; k < n; k++) {
          t += k ? 35 + Math.random() * 85 : 0;
          setTimeout(() => {
            if (!awake()) return;
            if (Math.random() < .3) c = Math.max(0, Math.min(Q[nxt].b.length - 1, c + (Math.random() < .5 ? -1 : 1)));
            const j = pick(c); if (j < 0) return;
            /* block, the next quote's letter held just long enough to catch, block */
            flicker(j, [rpx(), { ch: Q[nxt].b[j], d: 110 + Math.random() * 70 }, rpx()], 35, 75);
          }, t);
        }
      }
      const w = 7000 + Math.pow(Math.random(), 1.6) * 13000;
      timers[s] = setTimeout(() => burster(s), t + w);
    };
    const steady = () => {
      /* steady tick lingers long enough to read: block, the next quote's letter in its place, block */
      if (awake()) {
        const j = pick();
        if (j >= 0) flicker(j, [rpx(), { ch: Q[nxt].b[j], d: 220 + Math.random() * 160 }, rpx()], 70, 110);
      }
      timers[2] = setTimeout(steady, 3200 + Math.random() * 2000);
    };
    const next = () => {
      if (busy) return;
      const n = nxt; flick.clear(); ov.textContent = ''; if (shuf) shuf.classList.remove('on');
      const from = Q[cur].b, to = Q[n].b;
      cur = n; recent.push(n); if (recent.length > 3) recent.shift(); live.textContent = Q[n].l + ': ' + to;
      if (RM) { lab.textContent = Q[n].l; set(to); pickNext(); return; }
      /* a quick left-to-right sweep: each letter swaps to the new quote's in turn, and only about one
         in three passes through a single pixel block on the way, so it reads as a clean, snappy change */
      busy = true;
      const len = Math.max(from.length, to.length), t0 = performance.now(), dur = 420, step = 55;
      const sweep = (n) => Array.from({ length: n }, (_, i) => (i / Math.max(1, n - 1)) * (dur - step - 60) + Math.random() * 60);
      const blkOf = (n) => Array.from({ length: n }, () => Math.random() < .35 ? PX[Math.random() * 4 | 0] : null);
      const at0 = sweep(len), blk = blkOf(len);
      const lf = Q[(Q.findIndex(q => q.b === from))].l, lt = Q[n].l, ll = Math.max(lf.length, lt.length);
      const lat = sweep(ll), lbk = blkOf(ll);
      (function f(now) {
        const e = now - t0;
        let ls = '';
        for (let i = 0; i < ll; i++) {
          const ph = Math.floor((e - lat[i]) / step);
          if (ph < 0) ls += lf[i] || ''; else if (ph < 1 && lbk[i] && (lf[i] || lt[i] || ' ') !== ' ') ls += lbk[i]; else ls += lt[i] || '';
        }
        lab.textContent = ls;
        const out = [];
        for (let i = 0; i < len; i++) {
          const ph = Math.floor((e - at0[i]) / step);
          if (ph < 0) { if (from[i] !== undefined) out.push({ ch: from[i] }); }
          else if (ph < 1 && blk[i] && (from[i] || ' ') + (to[i] || ' ') !== '  ') out.push({ ch: blk[i], g: 1 });
          else if (to[i] !== undefined) out.push({ ch: to[i] });
        }
        setMixed(out);
        if (e < dur) requestAnimationFrame(f);
        else { set(to); lab.textContent = lt; busy = false; pickNext(); }
      })(t0);
    };
    live.textContent = Q[cur].l + ': ' + Q[cur].b;
    if (document.fonts) document.fonts.ready.then(() => { if (!busy) { fit(); layout(); } });
    fit(); pickNext(); new ResizeObserver(() => { if (!busy) { fit(); layout(); } }).observe(box);
    card.addEventListener('click', next);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } });
    if (RM) return;
    /* same calm rhythm with or without the pointer on the card: the pointer cursor already signals it is clickable */
    card.addEventListener('pointerleave', () => { hover = false; });
    timers[0] = setTimeout(() => burster(0), 500 + Math.random() * 2500);
    timers[1] = setTimeout(() => burster(1), 900 + Math.random() * 3500);
    timers[2] = setTimeout(steady, 300 + Math.random() * 800);
  }

  /* exhibits: one free-moving track, no snapping. The wheel moves it along on a soft spring; a drag on a
     drawing pans it and, on release, it coasts on at the speed of the throw and eases to a stop.
     Past either end it stretches a little and springs back; at an end the wheel scrolls the page on. */
  function rolodex() {
    const strip = $('#exhibits'); if (!strip) return;
    const cards = $$('.exhibit', strip), btns = $$('.ex-pager [data-i]');
    let x = strip.scrollLeft, vx = 0, T = x, mode = 'rest', raf = 0, last = 0, drag = null;
    let acc = 0, quiet = 0, passing = false, nudged = false;
    const W = 6.5, TAU = 340;                                    // spring stiffness (1/s), coast time constant (ms)
    const maxX = () => strip.scrollWidth - strip.clientWidth;
    const clamp = (q) => Math.max(0, Math.min(maxX(), q));
    const stops = () => cards.map(c => clamp(c.offsetLeft - cards[0].offsetLeft));
    const near = () => { const s = stops(); let k = 0; s.forEach((q, i) => { if (Math.abs(q - x) < Math.abs(s[k] - x)) k = i; }); return k; };
    /* pager: one black box slides to the letter of the exhibit nearest the centre and settles. It works as a mask:
       inside it is a white copy of the letters, held in place, so whatever part of a letter the box covers is white */
    const pager = $('.ex-pager'), ind = document.createElement('i'), inn = document.createElement('span');
    ind.className = 'ex-ind'; ind.setAttribute('aria-hidden', 'true'); inn.className = 'ex-ind-in'; ind.appendChild(inn);
    if (pager) pager.appendChild(ind);
    const copy = () => { inn.innerHTML = btns.map(b => '<b style="left:' + b.offsetLeft + 'px;width:' + b.offsetWidth + 'px">' + b.textContent + '</b>').join(''); };
    let curK = -1, lock = -1;   // lock: the letter just clicked; the box goes there at once instead of following the scroll
    const mark = () => {
      if (lock >= 0 && near() === lock) lock = -1;            // arrived: follow the scroll again
      const k = lock >= 0 ? lock : near(); if (k === curK || !btns[k]) return; const first = curK < 0; curK = k;
      if (first) { ind.style.transition = inn.style.transition = 'none'; copy(); }
      btns.forEach((b, i) => b.classList.toggle('on', i === k));
      ind.style.width = btns[k].offsetWidth + 'px'; ind.style.transform = 'translateX(' + btns[k].offsetLeft + 'px)';
      inn.style.transform = 'translateX(' + (-btns[k].offsetLeft) + 'px)';
      if (first) { void ind.offsetWidth; ind.style.transition = inn.style.transition = ''; }
    };
    new ResizeObserver(() => { curK = -1; mark(); }).observe(pager || strip);
    const paint = () => { const c = clamp(x); strip.scrollLeft = c; strip.style.setProperty('--bx', (c - x).toFixed(1) + 'px'); mark(); };
    const tick = (now) => {
      const dt = Math.min(40, now - (last || now)); last = now;
      if (mode === 'spring') {
        const w = W / 1000, a = w * w * (T - x) - 2 * w * vx;      // critically damped: eases in and settles without a kick
        vx += a * dt; x += vx * dt;
        if (Math.abs(T - x) < .3 && Math.abs(vx) < .005) { x = T; vx = 0; mode = 'rest'; }
      } else if (mode === 'coast') {
        x += vx * dt; vx *= Math.exp(-dt / TAU);
        if (x < 0 || x > maxX()) { T = clamp(x); mode = 'spring'; }  // ran past an end: stretch, then spring back
        else if (Math.abs(vx) < .01) { vx = 0; mode = 'rest'; T = x; }
      }
      paint();
      raf = mode === 'rest' || mode === 'drag' ? 0 : requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
    const springTo = (to) => { T = clamp(to); if (RM) { x = T; vx = 0; mode = 'rest'; paint(); return; } mode = 'spring'; run(); };
    const nudge = (dir) => { if (RM) return; T = clamp(x); vx += dir * .55; mode = 'spring'; run(); };
    strip.addEventListener('scroll', () => { if (mode === 'rest' && !drag) { x = T = strip.scrollLeft; mark(); } }, { passive: true });
    const go = (i) => { lock = i; mark(); springTo(stops()[i]); };
    btns.forEach(b => b.addEventListener('click', () => go(+b.dataset.i)));
    // any hand on the track (drag or wheel) hands the box back to the scroll position
    strip.addEventListener('pointerdown', () => { lock = -1; }, true);
    strip.addEventListener('wheel', () => { if (lock >= 0) { lock = -1; mark(); } }, { passive: true, capture: true });
    strip.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.min(cards.length - 1, (lock >= 0 ? lock : near()) + 1)); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.max(0, (lock >= 0 ? lock : near()) - 1)); }
    });
    // the whole exhibit panel drags the track, not just its drawing; links inside keep working as links
    // …except over links and text, which keep their usual click and text selection
    const EX_TEXT = 'a, button, .ex-txt h3, .ex-txt p, .ex-txt .where, .ex-txt dt, .ex-txt dd, figcaption';
    $$('.exhibit', strip).forEach(pl => {
      pl.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest(EX_TEXT)) return;
        e.preventDefault(); cancelAnimationFrame(raf); raf = 0; mode = 'drag'; vx = 0;
        drag = { sx: e.clientX, x0: x, lx: e.clientX, lt: e.timeStamp, v: 0, id: e.pointerId };
        pl.setPointerCapture(e.pointerId); strip.classList.add('dragging');
      });
      pl.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const m = maxX(); let q = drag.x0 - (e.clientX - drag.sx);
        if (q < 0) q = -Math.pow(-q, .72); else if (q > m) q = m + Math.pow(q - m, .72);   // resistance past either end
        x = q; paint();
        const dt = Math.max(1, e.timeStamp - drag.lt), v = -(e.clientX - drag.lx) / dt;
        drag.v = dt > 80 ? v : drag.v * .5 + v * .5; drag.lx = e.clientX; drag.lt = e.timeStamp;
      });
      const up = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const still = e.timeStamp - drag.lt > 90;                   // held still before letting go: no throw
        vx = still ? 0 : Math.max(-4, Math.min(4, drag.v)); drag = null; strip.classList.remove('dragging');
        if (RM) { x = T = clamp(x); vx = 0; mode = 'rest'; paint(); return; }
        if (x < 0 || x > maxX()) { T = clamp(x); mode = 'spring'; } else mode = 'coast';
        run();
      };
      pl.addEventListener('pointerup', up); pl.addEventListener('pointercancel', up);
    });
    if (FINE) {
      strip.classList.add('js-roll');
      strip.addEventListener('wheel', (e) => {
        if (e.ctrlKey || drag) return;
        const u = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? strip.clientWidth : 1;
        const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * u * 1.4;
        clearTimeout(quiet); quiet = setTimeout(() => { passing = false; nudged = false; acc = 0; }, 220);   // a gesture ends after a short pause
        const base = mode === 'spring' ? T : x, m = maxX();
        const atEnd = (d < 0 && base <= .5) || (d > 0 && base >= m - .5);
        if (isPad(e)) {                                               // touchpad: the track follows the fingers directly
          if (atEnd || passing) { passing = true; return; }           // at an end the rest of the gesture (and its momentum) scrolls the page
          e.preventDefault(); cancelAnimationFrame(raf); raf = 0; vx = 0; mode = 'rest';
          x = T = clamp(base + d / 1.4); paint(); return;
        }
        if (passing || (atEnd && acc === 0)) {                      // at an end: a small elastic nudge, and the page scrolls on
          passing = true; if (!nudged) { nudged = true; nudge(Math.sign(d)); }
          return;
        }
        e.preventDefault(); acc += d;
        springTo(base + d);
      }, { passive: false });
    }
    new ResizeObserver(() => { cancelAnimationFrame(raf); raf = 0; x = T = clamp(x); vx = 0; mode = 'rest'; paint(); }).observe(strip);
    mark();
  }

  /* history (desktop): the headline and the Part B label hold at the top while the roles scroll beneath,
     and let go once the last links have risen to the bottom third of the screen */
  function historyPin() { $$('.pinsec').forEach(pinSection); }
  /* Held sections. data-pin="mid": the block holds once its sub-label (Skills, Merit Signals) reaches the middle of
     the screen; otherwise it holds at the top. It lets go when the end of the list is at the bottom third.
     Every change of pace is eased: the block slows into its hold and eases back into motion, and scrolling down the
     list pauses under it, then picks up gently. Positions are a smooth function of the scroll, set in the same frame. */
  function pinSection(sec) {
    const stage = $('.hstage', sec), wrap = $('.hpinwrap', sec), pin = $('.hpin', sec), body = $('.hbody', sec), last = $('.hbody .block', sec), lab = $('.hlab .label', sec);
    if (!stage || !wrap || !pin || !body || !last || !lab) return;
    const mid = sec.dataset.pin === 'mid';
    const mq = window.matchMedia('(min-width: 861px) and (min-height: 560px)');
    const A = 170, B = 260;                     // ease into / out of the hold; ease of the list picking up
    const AIN = mid ? A : 340;                  // the History headline starts slowing into its hold earlier
    /* the list eases in on exactly the headline's curve, so nothing slides beneath it until the headline has fully
       settled; then 90 px of full stillness, then the list picks up */
    const D = AIN + B + 90;
    const dw = document.createElement('div');
    dw.className = 'dwell'; dw.setAttribute('aria-hidden', 'true'); body.appendChild(dw);
    let on = false, top = 0, ph = 0, E = 0, dwellOn = true, lastY = window.scrollY, queued = false;
    /* clamp(s, lo, hi) with both corners rounded off over 2a and 2b; the speed follows an S-curve (smoothstep),
       so motion fades out softly into the hold and fades back in, with no kink at either end */
    const sc = (s, lo, hi, a, b) => {
      const k = Math.min(1, (hi - lo) / (a + b)); a *= k; b *= k;
      if (s <= lo - a) return lo;
      if (s < lo + a) { const u = (s - lo + a) / (2 * a); return lo + 2 * a * (u ** 3 - u ** 4 / 2); }
      if (s <= hi - b) return s;
      if (s < hi + b) { const u = (s - hi + b) / (2 * b); return hi - b + 2 * b * (u - u ** 3 + u ** 4 / 2); }
      return hi;
    };
    const off = () => {
      on = false; sec.classList.remove('pinned', 'stuck'); wrap.style.height = ''; body.style.paddingTop = '';
      pin.style.transform = ''; last.style.transform = ''; dw.style.height = '0px'; pin.style.background = '';
    };
    const lay = () => {
      queued = false;
      if (!mq.matches) { off(); return; }
      sec.classList.add('pinned');
      ph = pin.offsetHeight; const vh = window.innerHeight;
      top = mid ? Math.round(vh / 2 - (lab.getBoundingClientRect().top - pin.getBoundingClientRect().top)) : 0;
      if (!mid && vh - ph < 260) { off(); return; }          // too little window left under the header: scroll normally
      on = true;
      body.style.paddingTop = ph + 'px'; wrap.style.height = ph + 'px';
      dw.style.height = (dwellOn ? D : 0) + 'px';
      const cb = body.offsetTop + body.offsetHeight - dw.offsetHeight;   // end of the list from the stage top, pause excluded
      const L = Math.max(vh * 2 / 3, top + ph + 140);       // let go at the bottom third, never with the list's end under the block
      E = Math.max(AIN + A, top + cb + (dwellOn ? D : 0) - L);
      update();
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(lay); } };
    let cr = 0, same = 0, prev = '';
    const follow = () => {   // while it covers rows, the block takes the page's colour frame by frame, mid-fade included
      cr = 0;
      if (!sec.classList.contains('stuck')) { pin.style.background = ''; prev = ''; return; }
      const c = getComputedStyle(document.body).backgroundColor;
      if (c !== prev) { pin.style.background = c; prev = c; same = 0; } else same++;
      if (same < 20) cr = requestAnimationFrame(follow);
    };
    function update() {
      if (!on) return;
      const st = stage.getBoundingClientRect().top, s = top - st;
      /* scrolling down the list pauses under the block; scrolling up it does not: past the pause the pause is taken
         out and the page moved to match (nothing on screen shifts), and it is put back once above the section */
      const y = window.scrollY, up = y < lastY - .5; lastY = y;
      if (up && dwellOn && s >= D + B) { dwellOn = false; lay(); shiftScroll(-D); lastY = window.scrollY; return update(); }
      if (!dwellOn && s < -AIN) { dwellOn = true; lay(); return; }
      const op = sc(s, 0, E, AIN, A), ol = dwellOn ? sc(s, 0, D, AIN, B) : 0;
      pin.style.transform = 'translate3d(0,' + op.toFixed(2) + 'px,0)';
      last.style.transform = 'translate3d(0,' + ol.toFixed(2) + 'px,0)';
      const covering = op - ol > .5 && st + op + ph > 0;   // rows are passing beneath, and the block is still on screen
      if (covering !== sec.classList.contains('stuck')) { sec.classList.toggle('stuck', covering); same = 0; if (!cr) follow(); }
      else if (covering) { same = 0; if (!cr) follow(); }
      pin.style.setProperty('--cover', covering ? op.toFixed(1) + 'px' : '0px');
    }
    window.addEventListener('scroll', update, { passive: true });
    scrollHooks.push(update);
    lay();
    new ResizeObserver(ask).observe(last);
    window.addEventListener('resize', ask);
    if (document.fonts) document.fonts.ready.then(ask);
  }



  /* page scroll: wheel steps become one continuous glide that eases in and settles (trackpads and keys are left alone) */
  /* Page scroll engine. The wheel moves the page on a critically damped spring (one continuous glide per burst of
     notches); menu and in-page links travel on a timed ease-in-out whose speed suits the distance. Both run in the
     same frame as the held sections, and both absorb the held sections' layout shifts, so a glide never stalls. */
  function smoothScroll() {
    if (RM) return;
    let y = 0, T = 0, v = 0, raf = 0, last = 0, mine = -1, tw = null;
    const maxY = () => document.documentElement.scrollHeight - window.innerHeight;
    const clampY = (q) => Math.max(0, Math.min(maxY(), q));
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
    const fromPage = () => { if (!raf) { y = T = window.scrollY; v = 0; } };
    /* glide to a position, or to a function giving it (re-read every frame, so the destination stays right
       even when a held section above it changes length on the way) */
    glideTo = (dest) => {
      fromPage();
      const at = typeof dest === 'function' ? dest : () => dest;
      const d = Math.abs(clampY(at()) - y);
      tw = { from: y, at, t0: performance.now(), dur: Math.max(750, Math.min(1700, 600 + d * .2)) };
      run();
    };
    shiftScroll = (dy) => {
      if (raf) {
        y += dy; T += dy;
        if (tw) { const u = Math.min(1, (performance.now() - tw.t0) / tw.dur), e = ease(u); tw.from = e < .98 ? tw.from + dy / (1 - e) : tw.from + dy; }
      }
      mine = Math.round(window.scrollY + dy);
      window.scrollTo({ top: window.scrollY + dy, behavior: 'instant' });
    };
    const ease = (u) => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const w = 15 / 1000;   // wheel spring: settles in about half a second
    const stop = () => { cancelAnimationFrame(raf); raf = 0; v = 0; tw = null; };
    const tick = (now) => {
      const dt = Math.min(40, now - (last || now)); last = now;
      let done;
      if (tw) {
        const u = Math.min(1, (now - tw.t0) / tw.dur), to = clampY(tw.at()), ny = tw.from + (to - tw.from) * ease(u);
        v = dt ? (ny - y) / dt : 0; y = ny; T = to;
        done = u >= 1; if (done) { y = T = to; v = 0; tw = null; }
      } else {
        // exact critically damped step: the same curve at any frame rate, no jitter from uneven frames
        const e = y - T, k = Math.exp(-w * dt), c = v + w * e;
        y = T + (e + c * dt) * k; v = (v - w * c * dt) * k;
        if (Math.abs(T - y) < .35 && Math.abs(v) < .02) { y = T; v = 0; }
        done = y === T;
      }
      mine = Math.round(y); window.scrollTo({ top: y, behavior: 'instant' });
      scrollHooks.forEach(f => f());
      raf = done ? 0 : requestAnimationFrame(tick);
    };
    const scrollsItself = (el) => {
      for (; el && el !== document.body; el = el.parentElement) {
        const o = getComputedStyle(el).overflowY;
        if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1) return true;
      }
      return false;
    };
    if (FINE) window.addEventListener('wheel', (e) => {
      if (e.defaultPrevented || e.ctrlKey || document.body.classList.contains('booting')) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || scrollsItself(e.target)) return;
      if (isPad(e)) { if (raf) stop(); return; }                 // touchpad: native scrolling and momentum, untouched
      const u = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1;
      e.preventDefault();
      fromPage();
      if (tw) { T = y; tw = null; }                              // a wheel turn takes over from a link glide
      T = clampY(T + e.deltaY * u);
      run();
    }, { passive: false });
    window.addEventListener('scroll', () => { if (raf && Math.abs(window.scrollY - mine) > 2) stop(); }, { passive: true });   // a key or the scrollbar takes over
  }

  /* in-page links (menu, buttons) travel with the engine above. Contact lands with "Let's Build Something."
     on the upper-third line; every other section lands where the browser would put it (48 px under the menu). */
  function anchorLinks() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = a.getAttribute('href').slice(1); if (!id) return;
      const el = document.getElementById(id); if (!el) return;
      e.preventDefault();
      const dest = id === 'top' ? () => 0
        : () => window.scrollY + el.getBoundingClientRect().top - 48;
      glideTo(dest);
      history.pushState(null, '', '#' + id);
    });
  }


  /* contact card: drawn at business-card size (3.5 x 2 in); its type takes the largest size, up to the design size,
     at which every line stays on one line and nothing collides */
  function fitCard() {
    const card = $('.win-card .card'); if (!card) return;
    const rows = $$('.card-top, .card-bot', card), mid = $('.card-mid', card), lines = [...$$('.card-mid > *', card)];
    const fits = () => {
      if (rows.some(r => r.scrollWidth > r.clientWidth + .5)) return false;
      if (lines.some(l => l.scrollWidth > l.clientWidth + .5)) return false;
      const cs = getComputedStyle(card), inner = card.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const used = rows.reduce((a, r) => a + r.offsetHeight, 0) + mid.offsetHeight;
      return used + 12 <= inner;
    };
    const run = () => {
      let s = 1;
      card.style.setProperty('--cs', s);
      while (!fits() && s > .55) { s -= .01; card.style.setProperty('--cs', s.toFixed(2)); }
    };
    run();
    window.addEventListener('resize', run);
    if (document.fonts) document.fonts.ready.then(run);
  }

  function init() {
    titleTicker(); ornaments(); promos(); clock(); life(); axons(); city(); planAxons(); ditherPlates(); wire(); draggables(); endScreen(); quotes(); rolodex(); historyPin(); smoothScroll(); fitCard(); anchorLinks();
    boot(() => { reveals(); grounds(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
