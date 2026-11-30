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

/* ===== 01-top ===== */
;(function(){

})();
/* ===== 02-trusted ===== */
;(function(){

})();
/* ===== 04-harness ===== */
;(function(){
// 04 harness: port of Ivan's "Constellation" (newcode-new-webpage.vercel.app/constellation) to raw WebGL.
// Build, shaders, keyframes, stage timing and label anchors are copied from his scene module; three.js maths is inlined.
var sec = document.querySelector('[data-f04]');
if (!sec) return;
var track = sec.querySelector('.f04-track');
var card = sec.querySelector('.f04-card');
var canvas = sec.querySelector('.f04-canvas');
var beats = sec.querySelectorAll('.f04-beat');
var labels = sec.querySelectorAll('.f04-label');
var snaps = sec.querySelectorAll('.f04-snap');
var bar = sec.querySelector('.f04-progress i');
/* Pinned story from 1024px: at tablet portrait the right-hand system labels clip and the copy column crowds the star.
   Reduced motion never pins: it gets the stacked stills instead of 800vh of scroll for five frames. */
var mqDesk = window.matchMedia('(min-width: 1024px)');
var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
var PI = Math.PI;

/* ---------- Ivan's timing (module 44934) ---------- */
function clamp(v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return v < a ? a : v > b ? b : v; }
function sstep(a, b, x) { var n = clamp((x - a) / (b - a)); return n * n * (3 - 2 * n); }
function stageAt(t) { var u = -0.2 + 4.4 * t; return clamp(u - 0.8 * Math.sin(2 * PI * u) / (2 * PI), 0, 4); }
function around(k) {
  if (k <= 0) return [0, 0.01, 0.45 / 4.4, 0.65 / 4.4];
  if (k >= 4) return [(k - 0.25) / 4.4, (k - 0.05) / 4.4, 0.99, 1];
  return [(k - 0.25) / 4.4, (k - 0.05) / 4.4, (k + 0.45) / 4.4, (k + 0.65) / 4.4];
}
function prng(seed) {
  var s = seed;
  function rand() { return ((s = 16807 * s % 2147483647) - 1) / 2147483646; }
  return { rand: rand, gauss: function () { return Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-6))) * Math.cos(2 * PI * rand()); } };
}

/* ---------- tiny mat4 (column-major, as three.js) ---------- */
function euler(x, y, z) { // three.js makeRotationFromEuler, order XYZ
  var a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
  var ae = a * e, af = a * f, be = b * e, bf = b * f;
  return [c * e, af + be * d, bf - ae * d, 0, -c * f, ae - bf * d, be + af * d, 0, d, -b * c, a * c, 0, 0, 0, 0, 1];
}
function mul(A, B) {
  var o = new Array(16);
  for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) o[j * 4 + i] = A[i] * B[j * 4] + A[4 + i] * B[j * 4 + 1] + A[8 + i] * B[j * 4 + 2] + A[12 + i] * B[j * 4 + 3];
  return o;
}
function apply(M, v) { // returns [x, y, z, w]
  var x = v[0], y = v[1], z = v[2];
  return [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14], M[3] * x + M[7] * y + M[11] * z + M[15]];
}
function trs(px, py, rx, ry, rz, s) {
  var R = euler(rx, ry, rz);
  for (var i = 0; i < 11; i++) if (i % 4 !== 3) R[i] *= s;
  R[12] = px; R[13] = py; R[14] = 0; // camera: (0, 0, 6.5) looking at the origin, folded in below
  return R;
}
function proj(aspect) { // PerspectiveCamera fov 35, near 0.1, far 1000
  var f = 1 / Math.tan(35 * PI / 360), n = 0.1, fa = 1000;
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, -(fa + n) / (fa - n), -1, 0, 0, -2 * fa * n / (fa - n), 0];
}
var VIEW = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -6.5, 1];

/* ---------- Ivan's build (scene module function u, seed 11) ---------- */
var RINGR = [0.85, 1.25, 1.65];
var RINGM = [euler(1.25, 0, 0.2), euler(-0.55, 0.9, 0), euler(0.3, -1, 0.15)];
var CL = [[-2.7, 1.15, -0.6], [-0.9, 1.55, 0.6], [1.3, 1.25, -1], [2.9, 0.35, 0.2], [2.2, -1.15, 0.8], [0.2, -0.95, -1.4], [-1.7, -0.35, 1]];
function ang(k) { return k / 7 * PI * 2 + PI / 2; }
function icoTris() { // IcosahedronGeometry(1.35, 0).rotateZ(0.35).rotateX(0.2), non-indexed (b, c, a) per face as three's subdivide emits
  var t = (1 + Math.sqrt(5)) / 2;
  var V = [-1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0, 0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1];
  var I = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  var M = mul(euler(0.2, 0, 0), euler(0, 0, 0.35));
  function vtx(i) { var x = V[i * 3], y = V[i * 3 + 1], z = V[i * 3 + 2], l = 1.35 / Math.hypot(x, y, z); return apply(M, [x * l, y * l, z * l]).slice(0, 3); }
  var out = [];
  for (var f = 0; f < 20; f++) out.push([vtx(I[f * 3 + 1]), vtx(I[f * 3 + 2]), vtx(I[f * 3])]);
  return out;
}
function build(N) {
  var R = prng(11), t = R.rand, o = R.gauss;
  var u = [0, 1, 2, 3, 4].map(function () { return new Float32Array(3 * N); });
  var f = new Float32Array(4 * N), c = new Float32Array(4 * N), d = icoTris();
  function p(k, a, x, y, z) { u[k][3 * a] = x; u[k][3 * a + 1] = y; u[k][3 * a + 2] = z; }
  for (var a = 0; a < N; a++) {
    for (var q = 0; q < 4; q++) f[4 * a + q] = t();
    var dust = 0.26 > t(), src = dust ? 7 : a % 7;
    if (dust) {
      var kk = 0.2 > t() ? 2 : 1, rx = 2.8 * o() * kk, ry = 1.5 * o() * kk, rz = 1.8 * o() * kk - 0.5;
      p(0, a, rx, ry, rz); p(1, a, 1.3 * rx, 1.3 * ry, 1.2 * rz - 0.6);
      p(2, a, 1.4 * rx, 1.4 * ry, 1.3 * rz - 0.8); p(3, a, 1.4 * rx, 1.4 * ry, 1.3 * rz - 0.8);
      p(4, a, 1.5 * rx, 1.4 * ry, 1.3 * rz - 1); c[4 * a] = 7;
      continue;
    }
    var cl = CL[src], h = 0.6 + 0.8 * t();
    p(0, a, cl[0] + 0.32 * o() * h, cl[1] + 0.18 * o(), cl[2] + 0.28 * o());
    var v = ang(src), g = 1.75 * Math.cos(v), x = 1.75 * Math.sin(v), w = t(), e;
    if (w < 0.5) { p(1, a, g + 0.07 * o(), x + 0.07 * o(), 0.07 * o()); c[4 * a + 2] = 2; }
    else if (w < 0.9) { e = 0.1 + 0.85 * t(); p(1, a, g * e + 0.01 * o(), x * e + 0.01 * o(), 0.01 * o()); c[4 * a + 2] = 1; c[4 * a + 3] = e; }
    else { p(1, a, 0.07 * o(), 0.07 * o(), 0.07 * o()); c[4 * a + 2] = 3; }
    if (0.42 > t()) {
      e = 0.55 * Math.pow(t(), 1.6);
      var mx = o(), my = o(), mz = o(), ml = Math.hypot(mx, my, mz) || 1;
      p(2, a, mx / ml * e, 0.8 * my / ml * e, mz / ml * e);
    } else {
      e = t();
      var r2 = v + 2.4 * e, i2 = 0.25 + (1 - e) * 1.85, l2 = 0.02 + (1 - e) * 0.05;
      p(2, a, Math.cos(r2) * i2 + o() * l2, Math.sin(r2) * i2 + o() * l2, o() * l2);
      if (c[4 * a + 2] !== 1) c[4 * a + 3] = e;
    }
    if (0.2 > t()) { p(3, a, 0.16 * o(), 0.16 * o(), 0.16 * o()); c[4 * a + 1] = 3; }
    else {
      var ring = a % 3, r3 = t() * PI * 2, n3 = RINGR[ring] + 0.012 * o();
      var m3 = apply(RINGM[ring], [Math.cos(r3) * n3, 0, Math.sin(r3) * n3]);
      p(3, a, m3[0], m3[1], m3[2]); c[4 * a + 1] = ring;
    }
    var M = t(), edge = 0, tri, r, s;
    if (M < 0.35) {
      tri = d[Math.floor(t() * d.length)]; r = Math.floor(3 * t());
      var A = tri[r], B = tri[(r + 1) % 3], n = t();
      p(4, a, A[0] + (B[0] - A[0]) * n + 0.008 * o(), A[1] + (B[1] - A[1]) * n + 0.008 * o(), A[2] + (B[2] - A[2]) * n + 0.008 * o());
      edge = 1;
    } else if (M < 0.85) {
      tri = d[Math.floor(t() * d.length)]; r = t(); s = t();
      if (r + s > 1) { r = 1 - r; s = 1 - s; }
      p(4, a, tri[0][0] + (tri[1][0] - tri[0][0]) * r + (tri[2][0] - tri[0][0]) * s + 0.01 * o(),
              tri[0][1] + (tri[1][1] - tri[0][1]) * r + (tri[2][1] - tri[0][1]) * s + 0.01 * o(),
              tri[0][2] + (tri[1][2] - tri[0][2]) * r + (tri[2][2] - tri[0][2]) * s + 0.01 * o());
    } else p(4, a, 0.18 * o(), 0.18 * o(), 0.18 * o());
    c[4 * a] = src + 0.25 * edge;
  }
  return { p0: u[0], p1: u[1], p2: u[2], p3: u[3], p4: u[4], rnd: f, meta: c };
}
function stars() {
  var R = prng(91), n = 2400, pos = new Float32Array(3 * n), rnd = new Float32Array(4 * n);
  for (var i = 0; i < n; i++) {
    pos[3 * i] = (R.rand() - 0.5) * 60; pos[3 * i + 1] = (R.rand() - 0.5) * 36; pos[3 * i + 2] = -10 - 30 * R.rand();
    for (var k = 0; k < 4; k++) rnd[4 * i + k] = R.rand();
  }
  return { position: pos, rnd: rnd };
}

/* ---------- shaders (Ivan's, colours moved onto the brand palette) ---------- */
var HEAD = 'precision highp float; uniform mat4 uMV; uniform mat4 uP;\n';
var STAR_VS = HEAD + [
  'attribute vec3 position; attribute vec4 rnd; uniform float uTime; uniform float uPx; varying float vAlpha;',
  'void main() {',
  '  float tw = 0.55 + 0.45 * sin(uTime * (0.6 + rnd.x * 1.8) + rnd.y * 60.0);',
  '  float bright = step(0.965, rnd.z);',
  '  vAlpha = (0.18 + 0.45 * rnd.w) * tw + bright * 0.5;',
  '  gl_Position = uP * uMV * vec4(position, 1.0);',
  '  gl_PointSize = uPx * (1.1 + rnd.w * 1.4 + bright * 2.2);',
  '}'].join('\n');
var STAR_FS = 'precision mediump float; varying float vAlpha;\n' + [
  'void main() {',
  '  vec2 c = gl_PointCoord - 0.5; float d = length(c);',
  '  float a = 1.0 - smoothstep(0.0, 0.5, d);',
  '  float cr = max(1.0 - smoothstep(0.0, 0.06, abs(c.x)), 1.0 - smoothstep(0.0, 0.06, abs(c.y))) * (1.0 - smoothstep(0.1, 0.5, d)) * 0.6;',
  '  a = max(a * a, cr) * vAlpha;',
  '  if (a < 0.01) discard;',
  '  gl_FragColor = vec4(vec3(a), a);',
  '}'].join('\n');
var PART_VS = HEAD + [
  'attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute vec3 p4; attribute vec4 rnd; attribute vec4 meta;',
  'uniform float uStage; uniform float uTime; uniform float uSize;',
  'varying vec3 vColor; varying float vAlpha;',
  'const float PI = 3.14159265;',
  // Ivan: LAVENDER (.93,.89,1), LILAC (.84,.59,1), DEEP (.42,.16,.62) -> #F1E9FA, #D596FE, #57068C
  'const vec3 LAVENDER = vec3(0.945, 0.914, 0.980); const vec3 LILAC = vec3(0.835, 0.588, 0.996); const vec3 DEEP = vec3(0.341, 0.024, 0.549);',
  'vec3 pick(float k) { if (k < 0.5) return p0; if (k < 1.5) return p1; if (k < 2.5) return p2; if (k < 3.5) return p3; return p4; }',
  'float near(float k) { return clamp(1.0 - abs(uStage - k), 0.0, 1.0); }',
  'void main() {',
  '  float i = min(floor(uStage), 3.0); float f = uStage - i;',
  '  float g = smoothstep(0.0, 1.0, clamp((f - 0.1 - rnd.x * 0.35) / 0.45, 0.0, 1.0));',
  '  vec3 pos = mix(pick(i), pick(i + 1.0), g);',
  '  pos += (rnd.yzw - 0.5) * sin(g * PI) * 0.8;',
  '  float alpha = 0.3 + 0.4 * rnd.w;',
  '  vec3 col = mix(LAVENDER, LILAC, rnd.z * 0.35);',
  '  float size = 1.0;',
  '  float src = floor(meta.x + 0.01); float edge = step(0.2, fract(meta.x)); float dust = step(6.5, src);',
  '  float s1 = near(1.0); float s2 = near(2.0); float s3 = near(3.0); float s4 = near(4.0);',
  '  alpha *= mix(1.0, 0.32, dust * clamp(uStage, 0.0, 1.0));',
  '  col = mix(col, DEEP, dust * clamp(uStage, 0.0, 1.0) * 0.6);',
  '  float beam = step(0.5, meta.z) * step(meta.z, 1.5); float node = step(1.5, meta.z) * step(meta.z, 2.5); float hub = step(2.5, meta.z);',
  '  alpha *= 1.0 + s1 * (node * 0.8 + hub * 1.2);',
  '  size *= 1.0 + s1 * node * 0.35;',
  '  col = mix(col, LILAC, s1 * (node + hub));',
  '  float pulse = smoothstep(0.86, 1.0, fract(meta.w * 1.6 + uTime * 0.45 + src * 0.13));',
  '  alpha += s1 * beam * pulse * 0.9 + s2 * (1.0 - dust) * pulse * 0.35;',
  '  float core = step(2.5, meta.y);',
  '  alpha *= 1.0 + s3 * core * 1.2;',
  '  float ring = meta.y;',
  '  float lit = smoothstep(0.0, 0.6, sin(uTime * 0.7 - ring * 2.1) * 0.5 + 0.5);',
  '  alpha *= 1.0 + s3 * (1.0 - core) * (1.0 - dust) * lit * 0.6;',
  '  col = mix(col, LILAC, s3 * (1.0 - dust) * max(core, lit));',
  '  col = mix(col, LILAC, s2 * (1.0 - dust) * pulse);',
  '  alpha *= 1.0 + s4 * edge;',
  '  size *= 1.0 + s4 * edge * 0.3;',
  '  col = mix(col, LILAC, s4 * (1.0 - dust) * 0.25);',
  '  pos += 0.03 * vec3(sin(uTime * 0.55 + rnd.y * 40.0), cos(uTime * 0.47 + rnd.z * 40.0), sin(uTime * 0.39 + rnd.w * 40.0));',
  '  vColor = col; vAlpha = alpha;',
  '  vec4 mv = uMV * vec4(pos, 1.0);',
  '  gl_Position = uP * mv;',
  '  gl_PointSize = uSize * size * (0.55 + rnd.y * 0.9) / -mv.z;',
  '}'].join('\n');
var PART_FS = 'precision mediump float; varying vec3 vColor; varying float vAlpha;\n' + [
  'void main() {',
  '  float d = length(gl_PointCoord - 0.5);',
  '  float a = (1.0 - smoothstep(0.12, 0.5, d)) * vAlpha;',
  '  if (a < 0.01) discard;',
  '  gl_FragColor = vec4(vColor * a, a);',
  '}'].join('\n');

/* ---------- GL setup ---------- */
var gl = null;
function program(c, vs, fs, data) {
  function sh(type, src) { var s = c.createShader(type); c.shaderSource(s, src); c.compileShader(s); return s; }
  var pr = c.createProgram();
  c.attachShader(pr, sh(c.VERTEX_SHADER, vs)); c.attachShader(pr, sh(c.FRAGMENT_SHADER, fs)); c.linkProgram(pr);
  if (!c.getProgramParameter(pr, c.LINK_STATUS)) return null;
  var attrs = Object.keys(data).map(function (name) {
    var b = c.createBuffer(); c.bindBuffer(c.ARRAY_BUFFER, b); c.bufferData(c.ARRAY_BUFFER, data[name], c.STATIC_DRAW);
    return { loc: c.getAttribLocation(pr, name), buf: b, size: (name === 'rnd' || name === 'meta') ? 4 : 3 };
  });
  return { pr: pr, attrs: attrs, n: data.rnd.length / 4, U: function (n) { return c.getUniformLocation(pr, n); } };
}
function draw(c, P, uniforms) {
  c.useProgram(P.pr);
  for (var i = 0; i < 8; i++) c.disableVertexAttribArray(i);
  P.attrs.forEach(function (a) { if (a.loc < 0) return; c.bindBuffer(c.ARRAY_BUFFER, a.buf); c.enableVertexAttribArray(a.loc); c.vertexAttribPointer(a.loc, a.size, c.FLOAT, false, 0, 0); });
  Object.keys(uniforms).forEach(function (k) { var v = uniforms[k], l = P.U(k); if (v.length) c.uniformMatrix4fv(l, false, v); else c.uniform1f(l, v); });
  c.drawArrays(c.POINTS, 0, P.n);
}
// shortcut: particle count is fixed by whichever mode starts GL first; a phone rotated to desktop keeps 18000 until reload
function initGL(count) {
  if (gl) return gl;
  var c = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false });
  if (!c) return null;
  var S = program(c, STAR_VS, STAR_FS, stars()), P = program(c, PART_VS, PART_FS, build(count));
  if (!S || !P) return null;
  c.enable(c.BLEND); c.blendFunc(c.SRC_ALPHA, c.ONE); // three AdditiveBlending, premultipliedAlpha off on the material
  c.disable(c.DEPTH_TEST);
  gl = { c: c, S: S, P: P, w: 0, h: 0 };
  return gl;
}

/* ---------- scene state per frame (Ivan's onFrame + label projection) ---------- */
var K = [[0, 0, 0, 0, 0], [0.32, 0, 0, 0.95, 0.05], [0.95, 0.15, -0.25, 0.95, 0], [0.22, 0, 0, 1, 0], [0.12, 0, 0, 1.05, 0.08]];
var LBL = [];
for (var li = 0; li < 7; li++) LBL.push([2.07 * Math.cos(ang(li)), 1.99 * Math.sin(ang(li)), 0]);
RINGR.forEach(function (r, i) { LBL.push(apply(RINGM[i], [r, 0, 0])); });
var spin = 0;

function render(o) { // o: { t, stage, time, dt, w, h (css px), dpr, still, labels }
  var c = gl.c, W = Math.round(o.w * o.dpr), H = Math.round(o.h * o.dpr);
  if (W !== gl.w || H !== gl.h) { canvas.width = gl.w = W; canvas.height = gl.h = H; }
  c.viewport(0, 0, W, H);
  var stage = o.stage, aspect = o.w / o.h, time = o.time;
  var a = Math.min(Math.floor(stage), 3), q = stage - a, k = q * q * (3 - 2 * q);
  var row = K[a].map(function (v, i) { return v + (K[a + 1][i] - v) * k; });
  if (!o.still) {
    var speed = 0.12 * sstep(2.4, 3, stage);
    spin += o.dt * speed;
    if (speed < 0.02) spin += (Math.round(spin / (2 * PI)) * 2 * PI - spin) * Math.min(1, 1.5 * o.dt);
  }
  var fit = o.center ? 1 : Math.min(1, aspect / 1.7); // stills are centred, so the form can fill the frame
  // deviation: the star shrinks 15% around stage 1 so its top node and the Outlook label stay inside the card
  var sc = fit * (1 - 0.15 * clamp(1 - Math.abs(stage - 1)));
  var M = trs(o.center ? 0 : row[3] * fit, row[4], row[0] + 0.03 * Math.sin(0.2 * time),
    row[1] + 0.06 * Math.sin(0.13 * time) + (o.t - 0.5) * 0.4 + (o.still ? 0 : spin), row[2], sc);
  var P = proj(aspect), MV = mul(VIEW, M);
  var starM = mul(euler(0, 0, 0.08 * o.t), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  starM[13] = 6 * o.t;
  c.clearColor(0, 0, 0, 0); c.clear(c.COLOR_BUFFER_BIT);
  draw(c, gl.S, { uMV: mul(VIEW, starM), uP: P, uTime: time, uPx: o.dpr });
  draw(c, gl.P, { uMV: MV, uP: P, uStage: stage, uTime: time, uSize: 11 * o.dpr * clamp(o.h / 760, 0.75, 1.25) });
  if (!o.labels) return;
  var PM = mul(P, MV);
  function px(v) { var p = apply(PM, v); return [(p[0] / p[3] * 0.5 + 0.5) * o.w, (-p[1] / p[3] * 0.5 + 0.5) * o.h]; }
  var cx = px([0, 0, 0])[0];
  var o1 = sstep(0.65, 0.95, stage) * (1 - sstep(1.05, 1.35, stage)), o3 = sstep(2.65, 2.95, stage) * (1 - sstep(3.05, 3.35, stage));
  for (var i = 0; i < labels.length; i++) {
    var op = i < 7 ? o1 : o3, el = labels[i];
    el.style.opacity = op.toFixed(3);
    if (op < 0.001) continue;
    var s = px(LBL[i]);
    // deviation: a left-side label that would run into the beat copy drops below its point instead (Ivan's SharePoint overlap)
    var left = s[0] < cx - 4, tb = o.textBox, below = !!(left && tb && s[0] - 48 - labelW[i] < tb[0] && s[1] > tb[1] - 24 && s[1] < tb[2] + 24);
    el.classList.toggle('is-left', left && !below);
    el.classList.toggle('is-below', below);
    el.style.transform = 'translate3d(' + s[0].toFixed(1) + 'px,' + s[1].toFixed(1) + 'px,0)';
  }
}

/* ---------- pinned scroll story (>= 1024px) ---------- */
var pinned = false, visible = false, raf = 0, last = 0, clock = 0, t = 0;
/* Measured on resize and mode change, never inside the frame loop (no forced reflow per frame). */
var cardW = 0, cardH = 0, textBox = null, labelW = [], lastScroll = 0, lastDraw = 0;
function measure() {
  if (!pinned) return;
  cardW = card.clientWidth; cardH = card.clientHeight;
  var b = beats[1]; // beat 01 copy in card px, untransformed: [right, top, bottom] (centred on top:50%)
  textBox = [b.offsetLeft + b.offsetWidth, b.offsetTop - b.offsetHeight / 2, b.offsetTop + b.offsetHeight / 2];
  for (var i = 0; i < labels.length; i++) labelW[i] = labels[i].firstChild.offsetWidth;
}
function lerp4(t, r, v) { // framer useTransform: linear through 4 stops, clamped
  if (t <= r[0]) return v[0];
  for (var i = 1; i < 4; i++) if (t <= r[i]) return v[i - 1] + (v[i] - v[i - 1]) * (r[i] === r[i - 1] ? 1 : (t - r[i - 1]) / (r[i] - r[i - 1]));
  return v[3];
}
function layout() {
  var h = window.innerHeight, top = track.getBoundingClientRect().top;
  t = clamp(-top / (track.offsetHeight - h));
  // card zoom while the section scrolls in (Ivan: scale .46 -> 1, radius 28 -> 6.4 visible)
  var m = clamp((h - top) / h), scale = 0.46 + 0.54 * m;
  card.style.transform = 'scale(' + scale.toFixed(4) + ')';
  card.style.borderRadius = (Math.max(0, 28 - (scale - 0.46) * 40) / scale).toFixed(2) + 'px';
  for (var k = 0; k < 5; k++) {
    var r = around(k), first = k === 0, end = k === 4;
    var op = lerp4(t, r, [first ? 1 : 0, 1, 1, end ? 1 : 0]);
    var y = (first ? 0 : 36) + ((end ? 0 : -36) - (first ? 0 : 36)) * clamp((t - r[0]) / (r[3] - r[0]));
    beats[k].style.opacity = op.toFixed(3);
    beats[k].style.transform = (k > 0 && k < 4 ? 'translateY(calc(-50% + ' : 'translateY(calc(0% + ') + y.toFixed(1) + 'px))';
  }
  bar.style.transform = 'scaleX(' + t.toFixed(4) + ')';
}
function frame(now) {
  raf = 0;
  if (!pinned || !visible) return;
  // after 2s without scrolling only the twinkle moves: drop to about 30fps
  if (now - lastScroll > 2000 && now - lastDraw < 32) { raf = requestAnimationFrame(frame); return; }
  lastDraw = now;
  layout();
  var dt = Math.min((now - (last || now)) / 1000, 0.1); last = now;
  clock += dt;
  if (gl) {
    render({ t: t, stage: stageAt(t), time: clock, dt: dt, w: cardW, h: cardH, dpr: Math.min(window.devicePixelRatio || 1, 1.5), still: false, labels: true, textBox: textBox });
  }
  raf = requestAnimationFrame(frame);
}
function kick() { if (!raf && pinned && visible) { last = 0; raf = requestAnimationFrame(frame); } }

/* ---------- static stills (phones, no WebGL loop): one frozen frame per form ---------- */
function makeStills() {
  if (!initGL(18000)) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  for (var k = 0; k < snaps.length; k++) {
    var el = snaps[k], w = el.clientWidth, h = Math.round(w * 4 / 5);
    if (!w) continue; // hidden (beat 0 on phones)
    render({ t: 0.5, stage: k, time: 2, dt: 0, w: w, h: h, dpr: dpr, still: true, center: true, labels: false });
    el.width = gl.w; el.height = gl.h;
    el.getContext('2d').drawImage(canvas, 0, 0); // same task as the draw, so the buffer is still intact
  }
}

function setMode() {
  pinned = mqDesk.matches && !mqReduce.matches;
  sec.classList.toggle('f04--pin', pinned);
  if (pinned) {
    sec.classList.remove('f04--snap');
    sec.classList.toggle('f04--gl', !!initGL(46000));
    measure(); layout(); kick();
  } else {
    ['transform', 'borderRadius'].forEach(function (p) { card.style[p] = ''; });
    for (var i = 0; i < beats.length; i++) { beats[i].style.opacity = ''; beats[i].style.transform = ''; }
    sec.classList.remove('f04--gl');
    sec.classList.add('f04--snap');
    makeStills();
    if (!gl) sec.classList.remove('f04--snap');
  }
}

if ('IntersectionObserver' in window) {
  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(card);
} else visible = true;
window.addEventListener('scroll', function () { lastScroll = performance.now(); if (pinned && !raf) layout(); }, { passive: true });
window.addEventListener('resize', measure);
[mqDesk, mqReduce].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', setMode); else if (m.addListener) m.addListener(setMode); });
setMode();

})();
/* ===== 05-how ===== */
;(function(){
/* 05 How Newcode Delivers: pins the four steps on desktop and swaps them at fixed scroll thresholds (no scrubbed, half-clipped words).
   Below 1024px wide, under 600px tall, or with reduced motion, the steps stay stacked. */
var sec = document.querySelector('section.f05');
if (!sec) return;
var track = sec.querySelector('.f05-track');
var steps = [].slice.call(sec.querySelectorAll('.f05-step'));
var nav = sec.querySelector('.f05-nav');
var dots = [].slice.call(sec.querySelectorAll('[data-f05-go]'));
if (!track || !steps.length) return;

var mqWide = window.matchMedia('(min-width: 1024px) and (min-height: 600px)');
var mqCalm = window.matchMedia('(prefers-reduced-motion: reduce)');
var active = -1, pinned = false, ticking = false;

function setStep(i) {
  if (i === active) return;
  active = i;
  steps.forEach(function (s, k) {
    s.classList.toggle('is-active', k === i);
    s.classList.toggle('is-past', k < i);
  });
  dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
}
function span() { return Math.max(1, track.offsetHeight - window.innerHeight); }
function update() {
  ticking = false;
  if (!pinned) return;
  var p = -track.getBoundingClientRect().top / span();
  setStep(Math.min(steps.length - 1, Math.max(0, Math.floor(p * steps.length))));
}
function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
function mode() {
  pinned = mqWide.matches && !mqCalm.matches;
  sec.classList.toggle('f05-pinned', pinned);
  if (nav) nav.hidden = !pinned;
  if (pinned) { active = -1; update(); }
  else steps.forEach(function (s) { s.classList.remove('is-active', 'is-past'); });
  drawWires();
}

function go(d, behavior) {
  if (!pinned) return;
  var i = +d.getAttribute('data-f05-go');
  var top = window.scrollY + track.getBoundingClientRect().top + span() * (i + 0.5) / steps.length;
  window.scrollTo({ top: Math.round(top), behavior: behavior });
}
dots.forEach(function (d) {
  d.addEventListener('click', function () { go(d, 'smooth'); });
  // keyboard focus jumps the pinned story to the step it names, so the panel matches the focused number
  d.addEventListener('focus', function () { if (d.matches(':focus-visible')) go(d, 'auto'); });
});

/* Wires of the Control flow: from each port to the field or block it feeds (same method as Danijel's main.js). */
function drawWires() {
  [].slice.call(sec.querySelectorAll('[data-f05-wires]')).forEach(function (svg) {
    var flow = svg.parentElement;
    var r = flow.getBoundingClientRect();
    if (!r.width || !flow.offsetWidth) return;
    var k = flow.offsetWidth / r.width;
    svg.setAttribute('viewBox', '0 0 ' + flow.offsetWidth + ' ' + flow.offsetHeight);
    [].slice.call(svg.querySelectorAll('path')).forEach(function (path) {
      var from = document.getElementById(path.getAttribute('data-from'));
      var to = document.getElementById(path.getAttribute('data-to'));
      if (!from || !to || !from.closest('.node')) return;
      var node = to.classList.contains('node') ? to : to.closest('.node');
      var anchor = to.classList.contains('node') ? to.querySelector('header') || to : to;
      if (!node) return;
      var fr = from.getBoundingClientRect(), nr = from.closest('.node').getBoundingClientRect();
      var tr = node.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
      var x1 = (nr.right - r.left) * k, y1 = (fr.top + fr.height / 2 - r.top) * k;
      var x2 = (tr.left - r.left) * k, y2 = (ar.top + ar.height / 2 - r.top) * k;
      var dx = Math.max(14, (x2 - x1) * 0.5);
      path.setAttribute('d', 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' C' + (x1 + dx).toFixed(1) + ' ' + y1.toFixed(1) + ' ' + (x2 - dx).toFixed(1) + ' ' + y2.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1));
    });
  });
}

function listen(mq) { if (mq.addEventListener) mq.addEventListener('change', mode); else if (mq.addListener) mq.addListener(mode); }
listen(mqWide); listen(mqCalm);
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', function () { onScroll(); drawWires(); });
window.addEventListener('load', drawWires);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawWires);
mode();

})();
/* ===== 06-capabilities ===== */
;(function(){
/* 06 Capabilities band (candidate): "Silk field". One phrase every 3.4 s over a WebGL2 thread field, only while on screen,
   the tab is visible and the visitor has not paused. Rotation also holds while focus is inside the band. Reduced motion: no
   rotation (the full list stays as static text) and one still frame of the field. Without WebGL the pre-rendered still shows. */
var sec = document.querySelector('section.f06');
if (!sec) return;
var head = sec.querySelector('.f06-head');
var list = sec.querySelector('.f06-list');
var rot = sec.querySelector('.f06-rot');
var btn = sec.querySelector('.f06-pause');
var canvas = sec.querySelector('.f06-canvas');
if (!head || !list || !rot || !btn || !canvas) return;
var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var items = [].slice.call(list.querySelectorAll('.f06-item'));

/* ---------- Rotator (motion allowed only) ---------- */
var els = [], k = 0;
if (!reduce && items.length > 1) {
  els = items.map(function (li) {
    var p = document.createElement('span'); p.className = 'f06-ph';
    li.textContent.trim().split(' ').forEach(function (word, n) {
      var w = document.createElement('span'); w.className = 'w'; w.textContent = word;
      if (n) p.appendChild(document.createTextNode(' '));
      p.appendChild(w);
    });
    p.addEventListener('animationend', function () { p.classList.remove('is-in'); });
    rot.appendChild(p); return p;
  });
  els[0].classList.add('is-on');
  sec.classList.add('is-run');
  btn.hidden = false;
}
function next() {
  var old = els[k];
  old.classList.remove('is-on', 'is-in'); old.classList.add('is-out');
  setTimeout(function () { old.classList.remove('is-out'); }, 260);
  k = (k + 1) % els.length;
  els[k].classList.add('is-on', 'is-in');
  measure();
}

/* ---------- State ---------- */
var inView = false, paused = false, hold = false, timer = null;
function sync() {
  var live = inView && !paused && !document.hidden;
  var turn = live && !hold && els.length > 1;
  if (turn && !timer) timer = setInterval(next, 3400);
  if (!turn && timer) { clearInterval(timer); timer = null; }
  if (gl) { if (live && !reduce) start(); else stop(); }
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

/* ---------- Silk field: one fragment shader. Hairline threads drawn as contour lines around a diagonal fold; where the
   bundle pinches the threads crowd into a few clipped white fibers with a lilac fringe. ---------- */
var VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
var FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uT; uniform float uIn; uniform float uDpr; uniform vec2 uBase; uniform vec4 uText; uniform vec4 uPill;
out vec4 o;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float hash(vec2 p){ p = fract(p*vec2(443.897, 441.423)); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }
// Hairlines with parameter L (one fiber per integer), each shifted by off inside its cell. lw width and b edge softness in
// device px. Falls back to area coverage once fibers get denser than pixels, so no moire.
float cov(float L, float off, float lw, float b){
  float fw = max(fwidth(L), 1e-4);
  float d = abs(fract(L + 0.5) - 0.5 - off) / fw;
  float c = clamp((0.5*lw + 0.5*b - d)/b, 0., 1.);
  return mix(c, min(lw*fw, 1.), smoothstep(0.22, 0.6, fw));
}
float sq(float v){ return v*v; }
float box(vec2 q, vec4 b){ vec2 d = max(max(b.xy - q, q - b.zw), 0.); return length(d); }
// Same, with the horizontal falloff twice as long, so the clear zone beside the text has no visible edge.
float boxw(vec2 q, vec4 b){ vec2 d = max(max(b.xy - q, q - b.zw), 0.); return length(d*vec2(0.5, 1.)); }
void main(){
  vec2 fc = gl_FragCoord.xy;
  float H = uRes.y, A = uRes.x/uRes.y, D = uDpr;
  vec2 p = fc/H;
  float x = fc.x/uRes.x;                     // 0..1 across the band
  float port = smoothstep(1.2, 0.7, A);      // 1 on portrait screens
  float t = uT;
  vec3 deep = lin(vec3(87., 6., 140.)/255.), lil = lin(vec3(213., 150., 254.)/255.), lav = lin(vec3(241., 233., 250.)/255.);

  // The hotspot drifts about 5% of the width either way over a couple of minutes: the one event in the motion.
  float xh = mix(0.80, 0.66, port) + 0.05*sin(t*0.045 + 1.1);
  // Intro: the bundle lights from the pinch outward over 1.6 s, with an ease out.
  float e = 1. - pow(1. - clamp(uIn/1.6, 0., 1.), 3.);
  float rv = smoothstep(-0.05 + 1.3*e, -0.27 + 1.3*e, abs(x - xh));
  // Portrait: the fold hangs a fixed distance under the real text, not in band terms.
  float pb = (uBase.x - 150.*D)/H;
  float dz = (1. - smoothstep(0.0, 0.55, x))*(1. - 0.6*port);   // far left: out of focus
  float lw = mix(0.6, 0.85, smoothstep(0.0, 0.8, x))*D*(1. + 0.7*dz);
  float bl = (1. + 2.2*dz)*D;

  vec3 col = vec3(0.);
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float c = i == 0
      ? mix(-0.16 + 0.72*x + 0.20*pow(smoothstep(0.74, 1.08, x), 1.5), pb - 0.29 + 0.20*x + 0.05*smoothstep(0.55, 1.0, x), port)
        + 0.02*sin(x*4.1 + t*0.095) + 0.007*sin(x*9.7 - t*0.065 + 2.0)
      : mix(0.34 - 0.06*x, pb - 0.20, port) + mix(0.10, 0.05, port)*sin(x*2.6 - t*0.055 + 3.6) + 0.008*sin(x*7.3 + t*0.085);
    float h = p.y - c;
    float br = 0.7 + 0.3*sin(x*(3.4 - fi*1.1) - t*(0.08 + fi*0.025) + 0.8 + fi*2.2);
    float w = i == 0 ? 0.022 + 0.068*(1. - exp(-sq((x - xh)/0.17)))*br : 0.03 + 0.05*br;
    float hh = h + 0.006*sin(p.x*7.0 + p.y*11.0 + t*0.11 + fi*3.)*exp(-h*h*30.);
    float N = mix(66., 54., port)*(1. - fi*0.18);
    float L = N*(hh + 0.10*tanh(hh/w));
    float id = floor(L + 0.5);
    float r1 = hash(vec2(id, fi*7. + 1.)), r2 = hash(vec2(id, fi*7. + 2.)), r3 = hash(vec2(id, fi*7. + 3.));
    float off = (r2 - 0.5)*0.34 + 0.07*sin(x*6. + r3*6.28 + t*0.04);   // uneven spacing and phase, fiber by fiber
    // Sheet A: the lit tail runs on out through the upper right.
    float along = i == 0 ? exp(-sq((x - xh)/mix(mix(0.36, 0.42, port), 0.62, step(xh, x)))) : 0.42*exp(-sq((x - mix(0.66, 0.55, port))/0.28));
    float sg = mix(0.12, 0.08, port);
    float env = exp(-h*h/(sg*sg));
    float near = exp(-h*h/(0.028*0.028));
    float side = mix(0.42, 1.0, smoothstep(-0.03, 0.02, h));   // the underside of the fold sits in shadow
    // Ambient threads away from the fold: 40% of them dropped, the rest at uneven strength.
    float amb = (0.024 - fi*0.012)*smoothstep(0.7, 0.05, p.y)*step(0.4, r3)*(0.35 + 1.3*r2);
    float kk = (amb + along*(env*0.9 + near*2.0))*side*rv;
    kk *= (0.35 + 0.65*r1)*(0.35 + 0.65*r1)*1.7*mix(1., 0.6, dz);
    float cg = cov(L, off, lw, bl);
    vec3 hue = mix(deep*1.7, lil, smoothstep(0.1, 0.85, along*env));
    col += hue*kk*cg + lav*pow(kk*cg, 2.2)*0.6;
    col += (deep*0.30*exp(-h*h/0.012) + lil*0.04*exp(-h*h/0.0015))*along*side*rv;
    if (i == 0) {
      // Clipped core: only the nine fibers at the pinch go to white, each with a 2.6 px lilac fringe.
      // White only where it clips; the faint edge of the core stays lilac, never grey.
      float core = exp(-sq((x - xh)/0.05))*exp(-sq(id/3.2))*step(abs(id), 4.5)*rv*smoothstep(0.03, 0.0, abs(h));
      col += vec3(4.)*smoothstep(0.4, 0.9, core)*cg*cg + lil*core*(1.5*cg + 1.4*max(cov(L, off, lw + 5.2*D, 1.) - cg, 0.));
      // Three stray fibers peel off the bundle and fade out.
      for (int j = 0; j < 3; j++) {
        float fj = float(j);
        float xs = xh - 0.34 + 0.15*fj;
        float dev = (j == 1 ? -1. : 1.)*(0.045 + 0.025*fj)*pow(smoothstep(xs, xs + 0.32, x), 1.8);
        float hs = (h - dev - (fj - 1.)*0.004)*H;
        float cs = clamp(0.5*lw + 0.5 - abs(hs)/max(fwidth(hs), 1e-3), 0., 1.);
        col += lil*(0.4 - 0.08*fj)*cs*smoothstep(xs, xs + 0.05, x)*smoothstep(xs + 0.38, xs + 0.12, x)*rv;
      }
    }
  }
  // Clear ground: pure ink at both cream seams, at least 120 px under the phrase on screen now, and around the Pause button.
  float m = smoothstep(64.*D, 210.*D, fc.y)*smoothstep(H - 80.*D, H - 150.*D, fc.y);
  m *= smoothstep(0., 140.*D, boxw(fc, vec4(uText.x - 24.*D, uBase.x - 120.*D, uBase.y + 24.*D, uText.w)));
  m *= smoothstep(0., 64.*D, box(fc, uPill + vec4(-16., -16., 16., 16.)*D));
  col = 1. - exp(-col*1.25*e*m);              // tone map: the core clips to white without banding

  vec3 ground = lin(vec3(18., 14., 30.)/255.);
  float vig = smoothstep(1.25, 0.2, length((p - vec2(A*0.62, 0.38))*vec2(0.55/A*1.6, 1.0)));
  col += ground*mix(0.55, 1.12, vig);  // the ground

  // Text guard: under the heading and phrase the field never exceeds a very dark luminance (white stays above 12:1).
  float g = 1. - smoothstep(0., 70.*D, box(fc, uText));
  // Bright threads near the text sink into the ground color first (never a grey smear), then a hard cap for safety.
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  vec3 gv = ground*mix(0.55, 1.12, vig);
  col = mix(col, gv, g*smoothstep(0.012, 0.05, l));
  l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col *= mix(1., min(1., 0.018/max(l, 1e-4)), g);

  vec3 s = pow(col, vec3(1./2.2));
  s += (hash(fc + fract(t*7.1)*91.) - 0.5)*(2.5/255.);
  o = vec4(s, 1.);
}`;
var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance',
  failIfMajorPerformanceCaveat: !/[?&]swgl/.test(location.search) /* ?swgl allows software GL for headless checks */ });
var U = {}, raf = 0, t = 38, last = 0, introT = reduce ? 9 : 0, dpr = 1, scale = 1, samples = [], base = null, baseT = [0, 0];
if (gl) {
  var sh = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; };
  var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS), prog = gl.createProgram();
  if (vs && fs) { gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); }
  if (!vs || !fs || !gl.getProgramParameter(prog, gl.LINK_STATUS)) gl = null;
}
function px(r, c) { return [(r.left - c.left) * dpr, (c.bottom - r.bottom) * dpr, (r.right - c.left) * dpr, (c.bottom - r.top) * dpr]; }
function measure() {
  if (!gl) return;
  var c = canvas.getBoundingClientRect(), hr = head.getBoundingClientRect();
  // Guard box hugs the ink: right edge is the widest word of any phrase (or the heading, or the static list).
  var ink = head.querySelectorAll(els.length ? '.f06-title, .f06-ph .w' : '.f06-title, .f06-item');
  var right = Math.max.apply(null, [].map.call(ink, function (el) { return el.getBoundingClientRect().right; }).concat(hr.left));
  gl.uniform4f(U.uText, (hr.left - c.left) * dpr, (c.bottom - hr.bottom) * dpr, (right - c.left) * dpr, (c.bottom - hr.top) * dpr);
  gl.uniform4fv(U.uPill, btn.hidden ? [-1e4, -1e4, -1e4, -1e4] : px(btn.getBoundingClientRect(), c));
  // The real bottom of the text on screen now; the fold and the clear zone follow it.
  // Static: the clear zone runs under the whole text block but only as wide as the large first phrase.
  var first = document.createRange(); first.selectNodeContents(items[0]);
  var words = els.length ? [].map.call(els[k].querySelectorAll('.w'), function (el) { return el.getBoundingClientRect(); }) : [].slice.call(first.getClientRects());
  baseT = [(c.bottom - (els.length ? Math.max.apply(null, words.map(function (b) { return b.bottom; })) : hr.bottom)) * dpr,
    (Math.max.apply(null, words.map(function (b) { return b.right; })) - c.left) * dpr];
  if (!base || !raf) base = baseT.slice();
}
function draw() {
  gl.uniform1f(U.uT, t); gl.uniform1f(U.uIn, introT); gl.uniform2fv(U.uBase, base);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 1.75) * scale;
  var r = canvas.getBoundingClientRect();
  canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform1f(U.uDpr, dpr);
  base = null; measure(); draw();
}
function frame(now) {
  var dt = last ? Math.min((now - last) / 1000, 0.05) : 0; last = now;
  introT += dt; t += dt;                     // time freezes while stopped, so playback resumes without a jump
  for (var n = 0; n < 2; n++) base[n] += (baseT[n] - base[n]) * Math.min(dt * 3, 1);
  // Adaptive quality: if 40 frames average over 20 ms, render at a lower internal scale (CSS size unchanged), down to 0.6.
  if (dt) { samples.push(dt * 1000); if (samples.length === 40) { var avg = samples.reduce(function (a, b) { return a + b; }) / 40; samples = [];
    if (avg > 20 && scale > 0.6 && !/[?&]fullres/.test(location.search)) { scale = Math.round((scale - 0.2) * 10) / 10; resize(); } } }
  draw(); raf = requestAnimationFrame(frame);
}
function start() { if (!raf) { last = 0; samples = []; raf = requestAnimationFrame(frame); } }
function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
if (gl) {
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  ['uRes', 'uT', 'uIn', 'uDpr', 'uBase', 'uText', 'uPill'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  sec.classList.add('is-gl');
  new ResizeObserver(resize).observe(sec);
  if (document.fonts) document.fonts.ready.then(function () { base = null; measure(); if (!raf) draw(); });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stop(); gl = null; sec.classList.remove('is-gl'); });
}
if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { inView = e[e.length - 1].isIntersecting; sync(); }, { rootMargin: '20px' }).observe(sec);
else { inView = true; sync(); }

})();
/* ===== 07-products ===== */
;(function(){
/* 07 Products: APG tabs (arrows, Home, End) for Nova and Aurora, adapted from Danijel's [data-tabs] in js/main.js.
   Autoplay runs while the card is on screen, holds on hover or focus, stops for good after the first manual choice,
   and never runs under reduced motion. */
var section = document.getElementById('products');
if (!section || !section.classList.contains('f07')) return;
var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
Array.prototype.forEach.call(section.querySelectorAll('[data-f07-tabs]'), function (group) {
  var tabs = Array.prototype.slice.call(group.querySelectorAll('[role="tab"]'));
  if (!tabs.length) return;
  var timer = null, inView = false, held = false, stopped = false;
  var ms = parseInt(group.getAttribute('data-autoplay'), 10) || 6000;
  group.style.setProperty('--autoplay', ms + 'ms');
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      panel.toggleAttribute('data-off', !on);
      panel.setAttribute('aria-hidden', String(!on));
    });
    if (focus) tab.focus();
  }
  function current() { for (var k = 0; k < tabs.length; k++) if (tabs[k].getAttribute('aria-selected') === 'true') return k; return 0; }
  function arm() {
    clearTimeout(timer);
    var on = !reduce && inView && !held && !stopped;
    group.classList.toggle('is-autoplaying', on);
    if (!on) return;
    timer = setTimeout(function () {
      select(tabs[(current() + 1) % tabs.length], false);
      group.classList.remove('is-autoplaying');
      void group.offsetWidth; /* restart the progress line on the new tab */
      arm();
    }, ms);
  }
  function stop() { stopped = true; arm(); }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { stop(); select(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); stop(); select(next, true); }
    });
  });
  select(tabs[current()], false);
  if (reduce || !('IntersectionObserver' in window)) return;
  group.addEventListener('pointerenter', function () { held = true; arm(); });
  group.addEventListener('pointerleave', function () { held = false; arm(); });
  group.addEventListener('focusin', function () { held = true; arm(); });
  group.addEventListener('focusout', function (e) { if (!group.contains(e.relatedTarget)) { held = false; arm(); } });
  new IntersectionObserver(function (e) { inView = e[0].isIntersecting; arm(); }, { threshold: 0.35 }).observe(group);
});

})();
/* ===== 08-film ===== */
;(function(){
var section = document.querySelector('[data-f08]');
if (!section) return;
var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var bg = section.querySelector('.f08-bg');
var pauseBtn = section.querySelector('[data-f08-pause]');
var dialog = section.querySelector('[data-f08-dialog]');
var film = dialog && dialog.querySelector('.f08-film');
var userPaused = false, onScreen = false, modalOpen = false;

function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
function sync() {
  if (!bg || !bg.src) return;
  if (onScreen && !userPaused && !modalOpen) play(bg); else bg.pause();
}

/* Background loop: loaded only near the viewport, never under reduced motion (poster only). */
if (bg && !reduce && 'IntersectionObserver' in window) {
  new IntersectionObserver(function (e) {
    onScreen = e[e.length - 1].isIntersecting;
    if (onScreen && !bg.src) { bg.src = bg.getAttribute('data-src'); if (pauseBtn) pauseBtn.hidden = false; }
    sync();
  }, { rootMargin: '200px 0px' }).observe(section);
}
if (pauseBtn) pauseBtn.addEventListener('click', function () {
  userPaused = !userPaused;
  pauseBtn.setAttribute('aria-pressed', String(userPaused));
  var label = pauseBtn.querySelector('[data-f08-pause-label]');
  if (label) label.textContent = userPaused ? 'Play the background film' : 'Pause the background film';
  sync();
});

/* Word-by-word fill as the statement scrolls up. */
var fill = section.querySelector('[data-f08-fill]');
if (fill && !reduce) {
  var words = fill.textContent.trim().split(/\s+/);
  fill.setAttribute('aria-label', fill.textContent.trim());
  fill.innerHTML = words.map(function (w) { return '<span class="f08-w" aria-hidden="true">' + w + '</span>'; }).join(' ');
  var spans = fill.querySelectorAll('.f08-w');
  var ticking = false;
  function paint() {
    ticking = false;
    var r = fill.getBoundingClientRect(), vh = window.innerHeight;
    /* 0 when the statement's top enters the lower edge, 1 when it reaches 60% of the viewport. */
    var t = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.4)));
    var lit = t * spans.length;
    for (var i = 0; i < spans.length; i++) spans[i].style.opacity = i < lit ? 1 : 0.35;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
  window.addEventListener('resize', paint);
  paint();
}

/* Film dialog: any [data-f08-open] on the page (this band and the story card in #customers) opens it. */
if (dialog && film && typeof dialog.showModal === 'function') {
  var opener = null;
  var close = dialog.querySelector('[data-f08-close]');
  Array.prototype.forEach.call(document.querySelectorAll('[data-f08-open]'), function (btn) {
    btn.addEventListener('click', function () {
      opener = btn;
      modalOpen = true; sync();
      if (!film.src) film.src = film.getAttribute('data-src');
      dialog.showModal();
      if (close) close.focus();
      play(film);
    });
  });
  if (close) close.addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', function () {
    film.pause();
    modalOpen = false; sync();
    if (opener) opener.focus();
  });
}

})();
/* ===== 09-customers ===== */
;(function(){

})();
/* ===== 10-practice ===== */
;(function(){
/* 10 Practice areas: Danijel's audience tabs from js/main.js, scoped to #solutions, plus the nav links that open a tab (data-tab-target). */
var section = document.getElementById('solutions');
var group = section && section.querySelector('[data-tabs]');
if (!group) return;
var tabs = Array.prototype.slice.call(group.querySelectorAll('[role="tab"]'));
function select(tab, focus) {
  tabs.forEach(function (t) {
    var on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    var panel = document.getElementById(t.getAttribute('aria-controls'));
    if (!panel) return;
    panel.toggleAttribute('data-off', !on);
    panel.setAttribute('aria-hidden', String(!on));
  });
  if (focus) tab.focus();
}
tabs.forEach(function (tab, i) {
  tab.addEventListener('click', function () { select(tab, false); });
  tab.addEventListener('keydown', function (e) {
    var next = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
    if (e.key === 'Home') next = tabs[0];
    if (e.key === 'End') next = tabs[tabs.length - 1];
    if (next) { e.preventDefault(); select(next, true); }
  });
});
select(tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0], false);
Array.prototype.forEach.call(document.querySelectorAll('[data-tab-target]'), function (link) {
  var tab = document.getElementById(link.getAttribute('data-tab-target'));
  if (tabs.indexOf(tab) < 0) return;
  link.addEventListener('click', function () {
    select(tab, false);
    window.setTimeout(function () { tab.focus({ preventScroll: true }); }, 0);
  });
});

})();
/* ===== 11-integrations ===== */
;(function(){
var section = document.getElementById('integrations');
if (!section || !('IntersectionObserver' in window)) return;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
var rows = Array.prototype.slice.call(section.querySelectorAll('.f11-row'));
if (!rows.length) return;
section.classList.add('f11-anim');
/* A row lights once its top passes 85% of the viewport and stays lit, so the list never re-hides while reading. */
var io = new IntersectionObserver(function (entries) {
  entries.forEach(function (e) {
    /* Lighting a row also lights every row above it: a fast scroll can skip a row past the line with no callback. */
    if (e.isIntersecting || e.boundingClientRect.top < 0) rows.slice(0, rows.indexOf(e.target) + 1).forEach(function (r) { r.classList.add('is-on'); io.unobserve(r); });
  });
}, { rootMargin: '0px 0px -15% 0px' });
rows.forEach(function (r) { io.observe(r); });

})();
/* ===== 12-security ===== */
;(function(){

})();
/* ===== 13-cta ===== */
;(function(){

})();
/* ===== 14-footer ===== */
;(function(){
var mark = document.querySelector('.f14 .f14-mark');
if (!mark || !('IntersectionObserver' in window)) return;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
mark.closest('.f14').classList.add('f14-anim');
var io = new IntersectionObserver(function (entries) {
  if (entries[entries.length - 1].isIntersecting) { mark.classList.add('is-in'); io.disconnect(); }
}, { threshold: 0.15 });
io.observe(mark);

})();