/* Scroll animations.
   Any element with data-reveal fades/slides in the first time it scrolls into view.
   Children of [data-stagger] reveal one after another.
   Turned off automatically for visitors who ask their system for reduced motion. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    var i = 0;
    group.querySelectorAll(':scope > [data-reveal]').forEach(function (el) {
      el.style.transitionDelay = Math.min(i++ * 70, 420) + 'ms';
    });
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach(function (el) {
    /* Anything already on screen at load shows at once; the rest fades in on scroll */
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in');
    else io.observe(el);
  });
  /* Safety net: never leave content hidden if the browser delays the observer */
  setTimeout(function () { els.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight * 1.2) el.classList.add('in'); }); }, 1500);

  /* Shadow under the navbar once the page scrolls */
  var nav = document.getElementById('site-nav-outer');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
})();

/* Moving photo strip: [data-marquee] copies its tiles so the loop is seamless.
   data-rows="2" adds a second row that starts from the middle photo and moves the other way. */
(function () {
  document.querySelectorAll('[data-marquee]').forEach(function (box) {
    var tiles = Array.prototype.slice.call(box.children);
    tiles.forEach(function (t, i) { var img = t.querySelector('img'); if (img) img.setAttribute('data-gidx', i); });
    function clone(t) {
      var c = t.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('data-clone', '');
      return c;
    }
    function makeTrack(list, keepOriginals) {
      var track = document.createElement('div');
      track.className = 'mem-track';
      list.forEach(function (t) { track.appendChild(keepOriginals ? t : clone(t)); });
      list.forEach(function (t) { track.appendChild(clone(t)); });
      track.style.setProperty('--mem-speed', Math.max(30, list.length * 8) + 's');
      box.appendChild(track);
      return track;
    }
    makeTrack(tiles, true);
    if (box.getAttribute('data-rows') === '2' && tiles.length > 1) {
      var mid = Math.ceil(tiles.length / 2);
      makeTrack(tiles.slice(mid).concat(tiles.slice(0, mid)), false).classList.add('reverse');
    }
    var btn = box.parentElement.querySelector('.mem-pause');
    if (btn) btn.addEventListener('click', function () {
      var p = box.classList.toggle('paused');
      btn.setAttribute('aria-pressed', p);
      btn.querySelector('i').className = p ? 'fas fa-play' : 'fas fa-pause';
      btn.querySelector('span').textContent = p ? 'Play' : 'Pause';
    });
  });
})();

/* Click a photo or paper figure to see the whole image.
   Photos inside [data-gallery] get previous/next arrows that slide between them
   (arrow keys and swiping work too). */
(function () {
  var sel = '.mem-tile img, .hero-photo-card img, .pub-fig, img[data-zoom]';
  var box = document.createElement('dialog');
  box.className = 'lightbox';
  box.innerHTML = '<button type="button" class="lb-close" aria-label="Close">&times;</button>' +
    '<button type="button" class="lb-nav lb-prev" aria-label="Previous photo"><i class="fas fa-chevron-left"></i></button>' +
    '<figure class="lb-fig"><img alt=""><figcaption class="lb-cap"></figcaption><span class="lb-count"></span></figure>' +
    '<button type="button" class="lb-nav lb-next" aria-label="Next photo"><i class="fas fa-chevron-right"></i></button>';
  document.body.appendChild(box);
  var fig = box.querySelector('.lb-fig'), big = box.querySelector('img'),
      cap = box.querySelector('.lb-cap'), count = box.querySelector('.lb-count');
  var group = [], pos = 0;

  function caption(img) {
    var t = img.getAttribute('data-caption') || img.alt || '';
    var tile = img.closest('.mem-tile');
    if (tile && tile.querySelector('.mem-caption')) t = tile.querySelector('.mem-caption').textContent;
    var card = img.closest('.pub-card');
    if (card && card.querySelector('.pub-title')) t = card.querySelector('.pub-title').textContent;
    return t.trim();
  }
  function show(i, dir) {
    pos = (i + group.length) % group.length;
    var img = group[pos];
    big.src = img.getAttribute('data-full') || img.currentSrc || img.src;
    var t = caption(img); cap.textContent = t; cap.hidden = !t;
    count.textContent = group.length > 1 ? (pos + 1) + ' / ' + group.length : '';
    fig.classList.remove('slide-next', 'slide-prev', 'pop');
    void fig.offsetWidth;
    fig.classList.add(dir > 0 ? 'slide-next' : dir < 0 ? 'slide-prev' : 'pop');
  }
  function open(img) {
    var g = img.closest('[data-gallery]');
    group = g ? Array.prototype.slice.call(g.querySelectorAll('.mem-tile:not([data-clone]) img')) : [img];
    var i = img.hasAttribute('data-gidx') ? +img.getAttribute('data-gidx') : group.indexOf(img);
    box.classList.toggle('single', group.length < 2);
    show(i < 0 ? 0 : i, 0);
    if (box.showModal) box.showModal(); else box.setAttribute('open', '');
  }
  document.querySelectorAll(sel).forEach(function (img) {
    img.classList.add('zoomable');
    if (img.closest('[data-clone]')) { img.addEventListener('click', function () { open(img); }); return; }
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Show full image' + (img.alt ? ': ' + img.alt : ''));
    img.addEventListener('click', function () { open(img); });
    img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); } });
  });
  box.querySelector('.lb-prev').addEventListener('click', function () { show(pos - 1, -1); });
  box.querySelector('.lb-next').addEventListener('click', function () { show(pos + 1, 1); });
  box.addEventListener('keydown', function (e) {
    if (group.length < 2) return;
    if (e.key === 'ArrowRight') show(pos + 1, 1);
    if (e.key === 'ArrowLeft') show(pos - 1, -1);
  });
  var x0 = null;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (x0 === null || group.length < 2) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(pos + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  box.addEventListener('click', function (e) { if (e.target === box || e.target.classList.contains('lb-close')) box.close(); });
})();

