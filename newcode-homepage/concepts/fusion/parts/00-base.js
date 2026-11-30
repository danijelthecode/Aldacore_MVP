/* Fusion base: nav and hero behavior from js/main.js (header state, ribbon height, menus, mobile menu, hero flow, shape film, rise on scroll). Null-safe. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  /* ---------- Header: transparent over the hero at the top, glass once scrolled, dark glass over dark sections ---------- */
  var hero = $('.hero');
  var header = $('.site-header');
  var bar = $('.navbar');
  var darkSel = '.on-dark, .f04-card, .f09-story--dark, .f06';
  function updateHeader() {
    if (!header || !bar) return;
    header.classList.toggle('is-scrolled', window.scrollY > 100);
    /* Sample the bar's center point, so a half-width dark card beside cream does not darken the whole bar. */
    var r = bar.getBoundingClientRect(), y = (r.top + r.bottom) / 2, x = (r.left + r.right) / 2;
    header.classList.toggle('is-dark', $$(darkSel).some(function (el) { var b = el.getBoundingClientRect(); return b.top <= y && b.bottom >= y && b.left <= x && b.right >= x; }));
  }
  updateHeader();
  /* The review ribbon sits above the hero. Subtract it so the first screen holds what the live hero holds. */
  var ribbon = $('.proto-ribbon');
  function setRibbonHeight() { root.style.setProperty('--ribbon-h', (ribbon ? ribbon.offsetHeight : 0) + 'px'); }
  setRibbonHeight();
  window.addEventListener('resize', setRibbonHeight);
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; updateHeader(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- Dropdown menus (full-width panels under the bar) ---------- */
  var menuButtons = $$('[data-menu-button]');
  function closeMenus(except) {
    menuButtons.forEach(function (btn) {
      if (btn === except) return;
      btn.setAttribute('aria-expanded', 'false');
      var menu = doc.getElementById(btn.getAttribute('aria-controls'));
      if (menu) menu.classList.remove('is-open');
    });
    syncOpen();
  }
  function syncOpen() { if (header) header.classList.toggle('is-open', menuButtons.some(function (b) { return b.getAttribute('aria-expanded') === 'true'; })); }
  menuButtons.forEach(function (btn) {
    var item = btn.parentElement;
    var menu = doc.getElementById(btn.getAttribute('aria-controls'));
    if (!menu) return;
    var timer, openedAt = 0;
    function open() {
      clearTimeout(timer);
      if (btn.getAttribute('aria-expanded') === 'true') return;
      closeMenus(btn); btn.setAttribute('aria-expanded', 'true'); menu.classList.add('is-open'); openedAt = Date.now(); syncOpen();
    }
    function close() { btn.setAttribute('aria-expanded', 'false'); menu.classList.remove('is-open'); syncOpen(); }
    btn.addEventListener('click', function () {
      /* A click that follows the hover that just opened the menu keeps it open. */
      if (btn.getAttribute('aria-expanded') === 'true' && Date.now() - openedAt > 400) close(); else open();
    });
    item.addEventListener('mouseenter', open);
    item.addEventListener('mouseleave', function () { timer = setTimeout(close, 180); });
    item.addEventListener('focusout', function (e) { if (!item.contains(e.relatedTarget)) close(); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = menuButtons.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
    closeMenus();
    if (open) open.focus();
    setMobileMenu(false);
  });
  doc.addEventListener('click', function (e) { if (!e.target.closest('.nav-links')) closeMenus(); });

  /* ---------- Mobile menu ---------- */
  var mobileToggle = $('[data-mobile-toggle]');
  var mobileMenu = $('[data-mobile-menu]');
  function setMobileMenu(open) {
    if (!mobileToggle || !mobileMenu) return;
    mobileToggle.setAttribute('aria-expanded', String(open));
    if (open && bar) mobileMenu.style.paddingTop = Math.round(bar.getBoundingClientRect().bottom + 14) + 'px';
    mobileMenu.classList.toggle('is-open', open);
    doc.body.classList.toggle('menu-open', open);
    var label = $('[data-mobile-toggle-label]', mobileToggle);
    if (label) label.textContent = open ? 'Close' : 'Menu';
  }
  if (mobileToggle && mobileMenu) {
    mobileToggle.addEventListener('click', function () { setMobileMenu(mobileToggle.getAttribute('aria-expanded') !== 'true'); });
    mobileMenu.addEventListener('click', function (e) { if (e.target.closest('a')) setMobileMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1023) setMobileMenu(false); });
  }

  /* ---------- The band's pause control: offered as soon as anything in the band moves (the flow or the film) ---------- */
  function offerPause(band) {
    var toggle = band ? $('[data-shape-toggle]', band) : null;
    if (!toggle || !toggle.hidden) return;
    toggle.hidden = false;
    toggle.addEventListener('click', function () {
      var pause = toggle.getAttribute('data-paused') !== 'true';
      toggle.setAttribute('data-paused', String(pause));
      var label = $('[data-shape-toggle-label]', toggle);
      if (label) label.textContent = pause ? 'Play the background animation' : 'Pause the background animation';
      $$('[data-shape] video', band).forEach(function (film) {
        if (pause) { film.pause(); } else { var again = film.play(); if (again && again.catch) again.catch(function () {}); }
      });
      var flowEl = $('[data-flow]', band);
      if (flowEl) flowEl.toggleAttribute('data-paused', pause);
    });
  }

  /* ---------- Hero background: the live site's flowing gradient (WebGL2) over the still image ---------- */
  /* Same shader and settings as newcode.ai's HeroGradient. Without WebGL2, or with reduced motion, the still image stays. */
  function startFlow(host) {
    var canvas = doc.createElement('canvas');
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;
    host.appendChild(canvas);
    var RAMP = [[.199,.02,.293],[.199,.02,.293],[.199,.02,.293],[.188,.02,.306],[.235,.012,.38],[.235,.016,.38],[.259,.031,.404],[.298,.035,.447],
      [.325,.098,.529],[.408,.173,.557],[.451,.255,.651],[.565,.424,.784],[.647,.624,.886],[.749,.804,.969],[.76,.895,.98],[.76,.895,.98]];
    var vert = '#version 300 es\nprecision mediump float;\nin vec2 aPosition;\nout vec2 vUv;\nvoid main(){vUv=aPosition*0.5+0.5;gl_Position=vec4(aPosition,0.0,1.0);}';
    var frag = [
      '#version 300 es', 'precision highp float;', 'in vec2 vUv;', 'out vec4 fragColor;', 'uniform float uTime;', 'uniform vec2 uResolution;',
      'const float PI = 3.14159265;',
      RAMP.map(function (c, i) { return 'const vec3 C' + i + ' = vec3(' + c[0].toFixed(4) + ', ' + c[1].toFixed(4) + ', ' + c[2].toFixed(4) + ');'; }).join('\n'),
      'vec3 getColor(int index) {', RAMP.map(function (c, i) { return '  if (index == ' + i + ') return C' + i + ';'; }).join('\n'), '  return vec3(0.0);', '}',
      'mat2 rot2(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }',
      'float rand(vec2 co) { return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453); }',
      'vec3 linear_from_srgb(vec3 rgb) { return pow(rgb, vec3(2.2)); }',
      'vec3 srgb_from_linear(vec3 lin) { return pow(lin, vec3(1.0 / 2.2)); }',
      'vec3 oklab_mix(vec3 lin1, vec3 lin2, float a) {',
      '  const mat3 kCONEtoLMS = mat3(0.4121656120, 0.2118591070, 0.0883097947, 0.5362752080, 0.6807189584, 0.2818474174, 0.0514575653, 0.1074065790, 0.6302613616);',
      '  const mat3 kLMStoCONE = mat3(4.0767245293, -1.2681437731, -0.0041119885, -3.3072168827, 2.6093323231, -0.7034763098, 0.2307590544, -0.3411344290, 1.7068625689);',
      '  vec3 lms1 = pow(kCONEtoLMS * lin1, vec3(1.0 / 3.0));',
      '  vec3 lms2 = pow(kCONEtoLMS * lin2, vec3(1.0 / 3.0));',
      '  vec3 lms = mix(lms1, lms2, a);',
      '  lms *= 1.0 + 0.025 * a * (1.0 - a);',
      '  return kLMStoCONE * (lms * lms * lms);',
      '}',
      'vec3 getGradientColor(float position) {',
      '  position = clamp(position, 0.0, 1.0);',
      '  for (int i = 0; i < 15; i++) {',
      '    float colorPosition = float(i) / 15.0;',
      '    float nextColorPosition = float(i + 1) / 15.0;',
      '    if (position <= nextColorPosition) {',
      '      float mixFactor = (position - colorPosition) / (nextColorPosition - colorPosition);',
      '      return srgb_from_linear(oklab_mix(linear_from_srgb(getColor(i)), linear_from_srgb(getColor(i + 1)), mixFactor));',
      '    }',
      '  }',
      '  return getColor(15);',
      '}',
      'vec3 gradientAt(vec2 uv) {',
      '  uv -= vec2(0.62, 0.52);',
      '  uv /= (0.7200 * 2.0);',
      '  uv = rot2(0.643500) * uv;',
      '  float position = uv.x + 0.5;',
      '  position += 0.040 * sin(uTime * 0.100);',
      '  vec3 color = getGradientColor(position);',
      '  color += rand(gl_FragCoord.xy) * 0.005;',
      '  return color;',
      '}',
      'vec2 liquify(vec2 st) {',
      '  float aspectRatio = uResolution.x / uResolution.y;',
      '  vec2 pos = vec2(0.5);',
      '  st -= pos;',
      '  st.x *= aspectRatio;',
      '  st = rot2(0.0945 * 2.0 * PI) * st;',
      '  float amplitude = 0.075 * mix(0.2, 0.2 / (0.08 + 0.05), 0.25);',
      '  float t = uTime * 0.4500;',
      '  for (float i = 1.0; i <= 5.0; i++) {',
      '    st = rot2(i / 5.0 * PI * 2.0) * st;',
      '    st.x += amplitude * cos(i * (5.0 * (0.08 + 0.1)) * st.y + t);',
      '    st.y += amplitude * sin(i * (5.0 * (0.08 + 0.1)) * st.x + t);',
      '  }',
      '  st = rot2(0.0945 * -2.0 * PI) * st;',
      '  st.x /= aspectRatio;',
      '  st += pos;',
      '  return st;',
      '}',
      'void main() {',
      '  vec2 uv = vUv;',
      '  vec2 lq = liquify(uv);',
      '  vec2 dir = normalize(lq - uv + 1e-6);',
      '  float dist = length(lq - uv);',
      '  vec2 offR = lq + 0.0600 * dir * dist;',
      '  vec2 offB = lq - 0.0600 * dir * dist;',
      '  fragColor = vec4(gradientAt(offR).r, gradientAt(lq).g, gradientAt(offB).b, 1.0);',
      '}'
    ].join('\n');
    function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'aPosition');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uTime = gl.getUniformLocation(prog, 'uTime');
    var uRes = gl.getUniformLocation(prog, 'uResolution');
    /* On a software renderer (no GPU) the full-size shader takes the whole page to about one frame a second: draw it at a quarter size there. */
    var info = gl.getExtension('WEBGL_debug_renderer_info');
    var soft = !!info && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
    var ratio = soft ? 0.25 : Math.min(window.devicePixelRatio || 1, 2);
    function fit() {
      var w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    }
    function draw(t) { gl.uniform1f(uTime, t); gl.uniform2f(uRes, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    fit(); draw(0);
    host.classList.add('is-on');
    offerPause(host.closest('section'));
    var start = performance.now(), last = 0, onScreen = true;
    if (hasIO) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; }).observe(host);
    (function loop(now) {
      window.requestAnimationFrame(loop);
      if (!onScreen || host.hasAttribute('data-paused') || now - last < 33) return;
      last = now; fit(); draw((now - start) / 1000);
    })(start);
  }
  var flow = $('[data-flow]');
  if (flow && !reduceMotion) startFlow(flow);

  /* ---------- Faceted shape (hero and closing band): upgrade the still to the looping film when it comes near ---------- */
  function startShape(shape) {
    /* Same test as the live site: browsers that play HEVC with alpha get the .mov, the rest get the WebM. */
    var probe = doc.createElement('video');
    var useMov = probe.canPlayType('video/quicktime') !== '' && probe.canPlayType('video/mp4; codecs="hvc1"') !== '';
    var src = shape.getAttribute(useMov ? 'data-mov' : 'data-webm') || shape.getAttribute('data-webm');
    if (!src) return; /* no film for this browser on this host: the still stays */
    var video = doc.createElement('video');
    video.muted = true; video.loop = true; video.autoplay = true;
    video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
    video.preload = 'auto';
    video.src = src;
    video.style.opacity = '0';
    video.addEventListener('playing', function () {
      /* The still is the film's first frame: show the film in one step, then drop the still two frames later. No fade, no gap. */
      video.style.opacity = '1';
      var still = $('img', shape);
      if (still) window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { still.style.opacity = '0'; }); });
      /* Once the film runs, offer the control that pauses it. If the band was paused before the film arrived, it stays still. */
      var band = shape.closest('section');
      var toggle = band ? $('[data-shape-toggle]', band) : null;
      if (toggle && toggle.getAttribute('data-paused') === 'true') video.pause();
      offerPause(band);
    }, { once: true });
    video.addEventListener('error', function () { video.style.display = 'none'; });
    shape.appendChild(video);
    /* Like the live site, stop decoding while the film is off screen. A film the visitor paused stays paused. */
    new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting) { video.pause(); return; }
      var band = shape.closest('section');
      var toggle = band ? $('[data-shape-toggle]', band) : null;
      if (toggle && toggle.getAttribute('data-paused') === 'true') return;
      var again = video.play();
      if (again && again.catch) again.catch(function () {});
    }, { rootMargin: '200px 0px' }).observe(shape);
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay refused: the still stays */ });
  }
  /* Hero shape: quick pointer movement over the hero spins the film faster, resting the pointer on the shape slows it,
     and it always eases back to normal speed. The shape also leans a little toward the pointer. */
  (function () {
    var heroShape = $('.hero [data-shape]');
    if (!heroShape || !hero || reduceMotion || !window.matchMedia('(hover: hover)').matches) return;
    var last = null, rate = 1, target = 1, lean = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, running = false;
    /* data-lean (px) and data-max-rate tune how far the shape follows the pointer and how fast the film may spin. */
    var leanMax = parseFloat(heroShape.getAttribute('data-lean')) || 40;
    var maxRate = parseFloat(heroShape.getAttribute('data-max-rate')) || 4;
    function step() {
      target += (1 - target) * 0.04;
      rate += (target - rate) * 0.12;
      lean.x += (aim.x - lean.x) * 0.06; lean.y += (aim.y - lean.y) * 0.06;
      var film = $('video', heroShape);
      if (film && !film.paused) film.playbackRate = Math.max(0.25, Math.min(maxRate, rate));
      heroShape.style.translate = lean.x.toFixed(1) + 'px ' + lean.y.toFixed(1) + 'px';
      running = Math.abs(rate - 1) > 0.01 || Math.abs(aim.x - lean.x) > 0.3 || Math.abs(aim.y - lean.y) > 0.3;
      if (running) window.requestAnimationFrame(step);
    }
    function kick() { if (!running) { running = true; window.requestAnimationFrame(step); } }
    hero.addEventListener('pointermove', function (e) {
      var now = performance.now();
      var speed = last ? Math.hypot(e.clientX - last.x, e.clientY - last.y) / Math.max(1, now - last.t) : 0;
      target = Math.min(4, Math.max(target, 1 + speed * 1.6));
      last = { x: e.clientX, y: e.clientY, t: now };
      var box = hero.getBoundingClientRect();
      aim.x = ((e.clientX - box.left) / box.width - 0.5) * leanMax; aim.y = ((e.clientY - box.top) / box.height - 0.5) * leanMax * 0.75;
      var b = heroShape.getBoundingClientRect();
      var onShape = e.clientX > b.left + b.width * 0.15 && e.clientX < b.right - b.width * 0.15 && e.clientY > b.top + b.height * 0.15 && e.clientY < b.bottom - b.height * 0.15;
      if (onShape && speed < 0.15) target = Math.min(target, 0.4);
      kick();
    });
    hero.addEventListener('pointerleave', function () { last = null; aim.x = 0; aim.y = 0; kick(); });
  })();

  var shapes = $$('[data-shape]');
  if (shapes.length && !reduceMotion && hasIO) {
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        sio.unobserve(entry.target);
        startShape(entry.target);
      });
    }, { rootMargin: '600px 0px' });
    shapes.forEach(function (el) { sio.observe(el); });
  }

  /* ---------- Rise on scroll ---------- */
  var revealEls = $$('[data-reveal]');
  if (revealEls.length && hasIO && !reduceMotion) {
    root.classList.add('reveal-on');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  }


  updateHeader();
})();
