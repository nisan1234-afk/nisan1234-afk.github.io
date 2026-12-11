/* Scroll motion layer for the tayarut catalogs.
   Generic: it only looks for the catalog's own classes, so any page built by
   build_catalog.py gets it. Settings are in CFG; nothing else is page-specific. */
(function () {
  'use strict';
  var CFG = {
    stagger: 0.06,        // seconds between items that enter together
    heroParallax: 0.18,   // how far the hero text drifts while scrolling
    heroImgZoom: 0.10,    // extra zoom of the hero image across the hero's height
    regionZoom: 0.22,     // region image starts this much larger and settles to 1
    countUpMs: 1200
  };
  var root = document.documentElement;
  window.__mo = true;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) { root.classList.remove('mo'); return; }
  root.classList.add('mo');

  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }

  /* ---------- hero intro ---------- */
  var h1 = document.querySelector('.hero h1');
  if (h1 && !h1.querySelector('.w')) {
    var words = h1.textContent.trim().split(/\s+/);
    h1.innerHTML = words.map(function (w, i) {
      return '<span class="w" style="--d:' + (0.12 + i * 0.09).toFixed(2) + 's">' + w.replace(/</g, '&lt;') + '</span>';
    }).join(' ');
  }
  var seq = ['.hero .pill', '.hero .sub', '.hero .lead', '.hero .btns'];
  seq.forEach(function (s, i) { var e = document.querySelector(s); if (e) e.style.setProperty('--d', (i === 0 ? 0 : 0.35 + i * 0.1).toFixed(2) + 's'); });
  $$('.hero .stat').forEach(function (e, i) { e.style.setProperty('--d', (0.8 + i * CFG.stagger * 1.5).toFixed(2) + 's'); });
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('mo-in'); }); });

  /* count-up for the stat numbers */
  $$('.hero .stat b').forEach(function (b, i) {
    var n = parseInt(b.textContent, 10);
    if (!(n > 1)) return;
    b.textContent = '0';
    setTimeout(function () {
      var t0 = performance.now();
      (function step(t) {
        var p = Math.min(1, (t - t0) / CFG.countUpMs), e = 1 - Math.pow(1 - p, 3);
        b.textContent = Math.round(n * e);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }, 800 + i * 90);
  });

  /* ---------- reveal on scroll ---------- */
  function mark(sel, kind, groupSel) {
    var groups = groupSel ? $$(groupSel) : [document];
    groups.forEach(function (g) {
      $$(sel, g).forEach(function (e, i) {
        e.classList.add('rv'); if (kind) e.classList.add(kind);
        e.style.setProperty('--d', Math.min(i * CFG.stagger, 0.5).toFixed(2) + 's');
      });
    });
  }
  mark('.legend');
  mark('.lg', 'rv-z', '.legend');
  mark('.rcard');
  mark('.topic', 'rv-s', '.topics');

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('.rv').forEach(function (e) { io.observe(e); });

  // a deep link (#jerusalem-03 from a CET unit) must land on visible content
  function showTarget() {
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    var t = document.getElementById(id); if (!t) return;
    var sec = t.closest('.region') || t;
    $$('.rv', sec).concat([t]).forEach(function (e) { e.classList.add('on'); });
  }
  showTarget(); window.addEventListener('hashchange', showTarget);

  /* ---------- scrubbed effects ---------- */
  // region images: move the background into an inner layer we can scale
  var zoomers = $$('.rimg').map(function (box) {
    var bg = box.style.backgroundImage; if (!bg) return null;
    var inner = document.createElement('i'); inner.className = 'rimg-in';
    inner.style.backgroundImage = bg; box.style.backgroundImage = 'none';
    box.appendChild(inner);
    return { box: box, inner: inner, vis: false };
  }).filter(Boolean);
  var zio = new IntersectionObserver(function (es) {
    es.forEach(function (en) { zoomers.forEach(function (z) { if (z.box === en.target) z.vis = en.isIntersecting; }); });
  });
  zoomers.forEach(function (z) { zio.observe(z.box); });

  var hero = document.querySelector('.hero'), heroText = hero && hero.querySelector('.wrap>div:first-child'),
      himg = document.querySelector('.himg'), bar = document.querySelector('.bar');
  var prog = document.createElement('div'); prog.className = 'mo-progress'; document.body.appendChild(prog);

  // scroll-spy for the region chips in the sticky bar
  var chips = $$('.bar .rchip[href^="#"]'), secs = chips.map(function (c) { return document.getElementById(c.getAttribute('href').slice(1)); });
  var cur = -1;

  var ticking = false, introDone = false;
  setTimeout(function () { introDone = true; if (himg) himg.classList.add('par'); frame(); }, 1900);

  function frame() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight, H = document.documentElement.scrollHeight - vh;
    prog.style.transform = 'scaleX(' + (H > 0 ? Math.min(1, y / H) : 0) + ')';

    if (hero && introDone) {
      var hh = hero.offsetHeight, p = Math.max(0, Math.min(1, y / hh));
      if (heroText) { heroText.style.transform = 'translateY(' + (-p * hh * CFG.heroParallax) + 'px)'; heroText.style.opacity = String(1 - p * 0.9); }
      if (himg) himg.style.transform = 'translateY(' + (p * hh * 0.12) + 'px) scale(' + (1 + p * CFG.heroImgZoom) + ')';
    }
    if (bar) bar.classList.toggle('stuck', bar.getBoundingClientRect().top <= 0 && y > 10);

    zoomers.forEach(function (z) {
      if (!z.vis) return;
      var r = z.box.getBoundingClientRect(), p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
      z.inner.style.transform = 'scale(' + (1 + CFG.regionZoom * (1 - p)) + ') translateY(' + ((p - 0.5) * -24) + 'px)';
    });

    var k = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < vh * 0.35) k = i; });
    if (k !== cur) {
      if (chips[cur]) chips[cur].classList.remove('cur');
      if (chips[k]) {
        chips[k].classList.add('cur');
        var row = chips[k].parentNode;
        if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: chips[k].offsetLeft - row.clientWidth / 2 + chips[k].offsetWidth / 2, behavior: 'smooth' });
      }
      cur = k;
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();
})();
