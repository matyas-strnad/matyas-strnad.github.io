const year = new Date().getFullYear();
if (year > 2026) document.getElementById('year').textContent = `2026 - ${year}`;

// Accessibility: keep the page inert while the intro build plays, and fall back to normal
// scrolling when the content is taller than the screen (zoomed in, or a very short window).
(() => {
  const root = document.documentElement, page = document.querySelector('.page');
  const sync = () => { page.inert = root.classList.contains('hero-building'); };
  sync();
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  const layout = () => {
    root.classList.remove('scroll-mode');
    const tall = page.offsetHeight > innerHeight + 2;
    root.classList.toggle('scroll-mode', tall);
    if (tall) document.body.classList.remove('open');
  };
  layout();
  addEventListener('resize', layout);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(layout);
})();

// Fit the name to the footer width using the real font, then size the footer to match.
(() => {
  const svg = document.querySelector('.wordmark'), t = svg.querySelector('#nm'), u = svg.querySelector('use'), foot = document.querySelector('footer');
  const fit = () => {
    t.setAttribute('font-size', 100);
    const size = 100 * 1000 / u.getBBox().width;
    t.setAttribute('font-size', size);
    t.setAttribute('y', size * .86);
    svg.setAttribute('viewBox', '0 0 1000 ' + Math.ceil(size * 1.0));
    document.documentElement.style.setProperty('--foot', foot.offsetHeight + 'px');
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
  addEventListener('resize', fit);
})();

// Two scrolls open the footer; the page then slides up on its own to reveal it.
// Scrolling up (or a swipe down) closes it again.
(() => {
  const body = document.body;
  let open = false, busy = false, gestures = 0, last = 0, resetT, touchY = 0, touchDone = false;
  const LOCK = 650;

  const set = state => {
    open = state; gestures = 0; busy = true;
    body.classList.toggle('open', state);
    setTimeout(() => (busy = false), LOCK);
  };
  const arm = () => { clearTimeout(resetT); resetT = setTimeout(() => (gestures = 0), 3000); };
  // dir: 1 = down/forward, -1 = up/back. fresh = this event starts a new gesture.
  const input = (dir, fresh) => {
    if (busy || document.documentElement.classList.contains('hero-building')) return;
    if (dir < 0 && open) return set(false);
    if (dir > 0 && !open && fresh && ++gestures >= 2) return set(true);
    if (dir > 0 && !open) arm();
  };

  addEventListener('wheel', e => {
    if (document.documentElement.classList.contains('scroll-mode')) return;
    e.preventDefault();
    if (!e.deltaY || e.ctrlKey) return;
    const now = performance.now(), fresh = now - last > 200;
    last = now;
    input(e.deltaY > 0 ? 1 : -1, fresh);
  }, { passive: false });

  addEventListener('keydown', e => {
    if (document.documentElement.classList.contains('scroll-mode') || e.altKey || e.ctrlKey || e.metaKey) return;
    const down = ['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key);
    const up = ['ArrowUp', 'PageUp', 'Home', 'Escape'].includes(e.key);
    if (!down && !up) return;
    e.preventDefault();
    const now = performance.now(), fresh = now - last > 200;
    last = now;
    input(down ? 1 : -1, fresh);
  });

  addEventListener('touchstart', e => { touchY = e.touches[0].clientY; touchDone = false; }, { passive: true });
  addEventListener('touchmove', e => {
    if (document.documentElement.classList.contains('scroll-mode')) return;
    e.preventDefault();
    const dy = touchY - e.touches[0].clientY;
    if (touchDone || Math.abs(dy) < 24) return;
    touchDone = true;
    input(dy > 0 ? 1 : -1, true);
  }, { passive: false });
})();

// Liquid swoosh: gliding the cursor over the name paints a tapering white streak inside the letters.
(() => {
  const svg = document.querySelector('.wordmark'), g = svg.querySelector('#liquid');
  const NS = 'http://www.w3.org/2000/svg';
  const segs = []; let raf = 0, lx = null, ly = null, inside = false, hx = 0, hy = 0, hr = 0, px = 0, py = 0;
  const head = document.createElementNS(NS, 'circle'); head.setAttribute('fill', '#fff'); head.setAttribute('stroke', 'none'); g.appendChild(head);
  const toSvg = (cx, cy) => { const p = svg.createSVGPoint(); p.x = cx; p.y = cy; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  const add = (x1, y1, x2, y2, w) => {
    const el = document.createElementNS(NS, 'line');
    el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2); el.setAttribute('y2', y2);
    g.appendChild(el); el.setAttribute('stroke-width', w.toFixed(2)); segs.push({ el, w, max: w });
  };
  const tick = () => {
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i];
      if (s.w < s.max) s.w = Math.min(s.max, s.w + s.max * .5);
      else s.max *= .93, s.w = s.max;
      if (s.w < .6) { s.el.remove(); segs.splice(i, 1); continue; }
      s.el.setAttribute('stroke-width', s.w.toFixed(2));
    }
    const target = inside ? svg.viewBox.baseVal.height * .33 : 0;
    hr += (target - hr) * .25;
    hx += (px - hx) * .45; hy += (py - hy) * .45;
    if (hr < .4 && !inside) hr = 0;
    head.setAttribute('cx', hx); head.setAttribute('cy', hy); head.setAttribute('r', hr.toFixed(2));
    raf = (segs.length || hr > 0 || inside) ? requestAnimationFrame(tick) : 0;
  };
  const move = e => {
    if (!svg.getScreenCTM()) return;
    const p = toSvg(e.clientX, e.clientY);
    if (p.x < -40 || p.x > 1040 || p.y < -60 || p.y > 200) { lx = null; inside = false; return; }
    if (!inside) { hx = p.x; hy = p.y; }
    inside = true; px = p.x; py = p.y;
    if (!raf) raf = requestAnimationFrame(tick);
    if (lx === null) { lx = p.x; ly = p.y; return; }
    const d = Math.hypot(p.x - lx, p.y - ly);
    if (d < 4) return;
    const size = svg.viewBox.baseVal.height;
    // faster glide = longer, slimmer streak
    add(lx, ly, p.x, p.y, size * Math.max(.3, .66 - d / 220));
    lx = p.x; ly = p.y;
    if (!raf) raf = requestAnimationFrame(tick);
  };
  addEventListener('pointermove', move);
  svg.addEventListener('pointerleave', () => { lx = null; inside = false; });
})();
