/* 06 Capabilities band: phrase rotator plus the brand crystal film at 0.3x, only while on screen and not paused. */
  var sec = document.querySelector('section.f06');
  if (!sec) return;
  var list = sec.querySelector('.f06-list'), rot = sec.querySelector('.f06-rot'), btn = sec.querySelector('.f06-pause');
  var box = sec.querySelector('.f06-crystal');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = [].slice.call(list.querySelectorAll('.f06-item'));
  if (reduce) return; /* static: first phrase large, the rest as a quiet list, the poster still */

  /* Rotator */
  var els = items.map(function (li) {
    var p = document.createElement('span'); p.className = 'f06-ph';
    li.textContent.trim().split(' ').forEach(function (word, n) {
      var w = document.createElement('span'); w.className = 'w'; w.textContent = word;
      if (n) p.appendChild(document.createTextNode(' '));
      p.appendChild(w);
    });
    p.addEventListener('animationend', function () { p.classList.remove('is-in'); });
    rot.appendChild(p); return p;
  });
  var k = 0;
  els[0].classList.add('is-on');
  sec.classList.add('is-run');
  btn.hidden = false;
  function next() {
    var old = els[k];
    old.classList.remove('is-on', 'is-in'); old.classList.add('is-out');
    setTimeout(function () { old.classList.remove('is-out'); }, 260);
    k = (k + 1) % els.length;
    els[k].classList.add('is-on', 'is-in');
  }

  /* Film: the hero's alpha film, HEVC where the browser plays it with alpha, VP9 WebM elsewhere; the poster stays if neither plays. */
  var probe = document.createElement('video');
  var useMov = probe.canPlayType('video/quicktime') !== '' && probe.canPlayType('video/mp4; codecs="hvc1"') !== '';
  var v = document.createElement('video');
  v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  var src = box.getAttribute(useMov ? 'data-mov' : 'data-webm');
  if (src.charAt(0) === '#') src = window.__NC_VIDEO[src.slice(1)]; /* single-file download stores the film once */
  v.src = src;
  v.addEventListener('loadedmetadata', function () { v.playbackRate = 0.3; });
  v.addEventListener('playing', function () { v.playbackRate = 0.3; box.classList.add('is-film'); }, { once: true });
  v.addEventListener('error', function () { v.remove(); });
  box.appendChild(v);

  var inView = false, paused = false, hold = false, timer = null;
  function sync() {
    var live = inView && !paused && !document.hidden;
    var turn = live && !hold;
    if (turn && !timer) timer = setInterval(next, 3600);
    if (!turn && timer) { clearInterval(timer); timer = null; }
    if (live) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
  }
  btn.addEventListener('click', function () {
    paused = !paused;
    btn.setAttribute('data-paused', String(paused));
    btn.querySelector('.f06-pause-label').textContent = paused ? 'Play' : 'Pause';
    sync();
  });
  sec.addEventListener('focusin', function () { hold = true; sync(); });
  sec.addEventListener('focusout', function (e) { if (!sec.contains(e.relatedTarget)) { hold = false; sync(); } });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; sync(); }, { rootMargin: '100px 0px' }).observe(sec);
