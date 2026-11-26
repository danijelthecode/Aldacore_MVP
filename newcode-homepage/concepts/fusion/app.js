/* Fusion base: nav and hero behavior from js/main.js (header state, ribbon height, menus, mobile menu, hero flow, shape film, rise on scroll). Null-safe. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  /* ---------- Header: the demo button joins the pill once the hero has passed ---------- */
  var header = $('.site-header');
  var hero = $('.hero');
  var heroAction = hero ? $('.btn', hero) : null;
  function updateHeader() {
    /* The pill's button takes over once the hero's own button has left the screen, so one is always in reach and never two. */
    var mark = heroAction || hero;
    if (header && mark) header.classList.toggle('is-past-hero', mark.getBoundingClientRect().bottom < 0);
    /* data-autohide: past the hero the pill slides away while scrolling down and returns on the way up. */
    if (header && header.hasAttribute('data-autohide')) {
      var y = window.scrollY;
      header.classList.toggle('is-hidden', header.classList.contains('is-past-hero') && y > lastY + 2 && !header.contains(doc.activeElement));
      if (y < lastY - 2) header.classList.remove('is-hidden');
      lastY = y;
    }
  }
  var lastY = window.scrollY;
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

  /* ---------- Dropdown menus in the navigation pill ---------- */
  var menuButtons = $$('[data-menu-button]');
  function closeMenus(except) {
    menuButtons.forEach(function (btn) {
      if (btn === except) return;
      btn.setAttribute('aria-expanded', 'false');
      var menu = doc.getElementById(btn.getAttribute('aria-controls'));
      if (menu) menu.classList.remove('is-open');
    });
  }
  menuButtons.forEach(function (btn) {
    var item = btn.parentElement;
    var menu = doc.getElementById(btn.getAttribute('aria-controls'));
    if (!menu) return;
    var timer, openedAt = 0;
    function open() {
      clearTimeout(timer);
      if (btn.getAttribute('aria-expanded') === 'true') return;
      closeMenus(btn); btn.setAttribute('aria-expanded', 'true'); menu.classList.add('is-open'); openedAt = Date.now();
    }
    function close() { btn.setAttribute('aria-expanded', 'false'); menu.classList.remove('is-open'); }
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
    var bar = $('.navbar');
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
/* ===== 04-harness ===== */
;(function(){
// 04 harness: scroll-pinned particle story. Raw WebGL points (no library); static stacked layout when not pinned.
var sec = document.querySelector('[data-f04]');
if (!sec) return;
var track = sec.querySelector('.f04-track');
var canvas = sec.querySelector('.f04-canvas');
var beats = sec.querySelectorAll('.f04-beat');
var fills = sec.querySelectorAll('.f04-fill');
var steps = sec.querySelectorAll('[data-f04-go]');
var mq = window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
// phones: no pinning, but a lighter field drifts behind the stacked beats, its shape following section progress
var mqAmb = window.matchMedia('(max-width: 767.98px) and (prefers-reduced-motion: no-preference)');

// scroll progress t (0..1 while pinned) -> beat windows; shapes morph at these points
var START = [0, 0.16, 0.42, 0.67], EXIT = 0.9;
var t = 0, enter = 0, active = -1, pinned = false, amb = false, gl = null, visible = false, raf = 0, t0 = performance.now();

function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function shapeValue(t) { return clamp((t - 0.12) / 0.1) + clamp((t - 0.38) / 0.1) + clamp((t - 0.63) / 0.1); }

function measure() {
  var r = track.getBoundingClientRect(), vh = window.innerHeight;
  t = clamp(-r.top / Math.max(1, r.height - vh));
  enter = clamp(1 - r.top / vh);
}

function apply() {
  var vw = window.innerWidth;
  // card rises as an inset rounded panel, goes full bleed, then settles back into a panel at the end
  // full bleed from the moment it enters, so the purple hero hands straight into the dark field
  var k = clamp((t - EXIT) / (1 - EXIT));
  sec.style.setProperty('--f04-ix', (Math.max(12, vw * 0.012) * k).toFixed(1) + 'px');
  sec.style.setProperty('--f04-iy', (k * 16).toFixed(1) + 'px');
  sec.style.setProperty('--f04-r', (k * 28).toFixed(1) + 'px');
  var a = t < START[1] ? 0 : t < START[2] ? 1 : t < START[3] ? 2 : 3;
  if (a !== active) {
    active = a;
    sec.classList.toggle('f04--docked', a > 0);
    for (var i = 0; i < beats.length; i++) beats[i].classList.toggle('is-active', i + 1 === a);
    for (var j = 0; j < steps.length; j++) {
      if (j + 1 === a) steps[j].setAttribute('aria-current', 'step'); else steps[j].removeAttribute('aria-current');
    }
  }
  for (var f = 0; f < fills.length; f++) {
    var s = START[f + 1], e = f + 2 < START.length ? START[f + 2] : EXIT;
    fills[f].style.setProperty('--f04-p', clamp((t - s) / (e - s)).toFixed(3));
  }
}

function onScroll() {
  if (pinned) { measure(); apply(); }
  else if (amb) { var r = sec.getBoundingClientRect(); t = clamp(-r.top / Math.max(1, r.height - window.innerHeight)); }
}
function go(b, behavior) {
  if (!pinned) return;
  var i = +b.getAttribute('data-f04-go');
  var top = track.getBoundingClientRect().top + window.scrollY;
  var travel = track.offsetHeight - window.innerHeight;
  window.scrollTo({ top: top + travel * (START[i] + 0.04), behavior: behavior });
}

steps.forEach(function (b) {
  b.addEventListener('click', function () { go(b, 'smooth'); });
  // keyboard focus shows the beat it names
  b.addEventListener('focus', function () { if (b.matches(':focus-visible')) go(b, 'auto'); });
});
// shortcut: particle count is fixed when GL first starts; a phone rotated to desktop width keeps the lighter field until reload
function gl0N() { return amb ? 4000 : 22000; }

/* ---------- WebGL particle field ---------- */
// Ivan's vocabulary: fine lavender dust that gathers into ribbons (sources flowing in), a wall (control), a document (one ecosystem).
var N = 22000;
var VS = [
  'attribute vec3 aScatter; attribute vec3 aSrc; attribute vec3 aGrid; attribute vec3 aSphere; attribute vec4 aRnd;',
  'uniform float uShape, uTime, uRot, uAspect, uScale, uOffset, uDpr, uGain;',
  'varying float vA; varying float vTint;',
  'float w(float k, float s) { return smoothstep(0.0, 1.0, clamp((uShape - k) * 1.6 - s * 0.6, 0.0, 1.0)); }',
  'void main() {',
  '  float s = aRnd.w;',
  // beat 1: three ribbons; each point slides along its ribbon so the sources read as flowing in
  '  float u = fract(aRnd.x + uTime * 0.018);',
  '  float y = (u - 0.5) * 4.2; float k = aSrc.x;',
  '  vec3 p1 = vec3((k - 1.0) * 0.62 + 0.38 * sin(y * 2.1 + k * 0.9) + aSrc.y, y, 0.45 * cos(y * 1.6 + k) + aSrc.z);',
  '  p1 = mix(aScatter * 0.85, p1, step(0.0, aSrc.x));',
  '  vec3 p = aScatter + 0.05 * sin(uTime * 0.35 + s * 40.0 + aScatter.yzx);',
  '  float g = w(0.0, s);',
  '  p = mix(p, p1, g);',
  '  p = mix(p, aGrid, w(1.0, s));',
  '  p = mix(p, aSphere, w(2.0, s));',
  '  p += 0.012 * sin(uTime * 0.8 + s * 60.0 + p.zxy * 2.0);',
  '  float ry = uRot + 0.06 * sin(uTime * 0.15); float c = cos(ry), sn = sin(ry);',
  '  p = vec3(c * p.x + sn * p.z, p.y, -sn * p.x + c * p.z);',
  '  float cx = cos(0.18), sx = sin(0.18);',
  '  p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);',
  '  p *= uScale; p.x += uOffset * g;',
  '  float z = 6.5 - p.z;',
  '  gl_Position = vec4(p.x * 3.17 / uAspect, p.y * 3.17, 0.0, z);',
  '  gl_PointSize = (0.7 + s * 1.0) * uDpr * uGain * 6.5 / z;',
  '  vA = (0.16 + 0.36 * s) * uGain * clamp(1.4 - (z - 4.5) * 0.25, 0.3, 1.0);',
  '  vTint = fract(s * 7.31);',
  '}'
].join('\n');
var FS = [
  'precision mediump float; varying float vA; varying float vTint;',
  'void main() {',
  '  float d = length(gl_PointCoord - 0.5);',
  '  float a = smoothstep(0.5, 0.1, d) * vA;',
  '  vec3 col = mix(vec3(1.0), vec3(0.835, 0.588, 0.996), 0.6 + 0.2 * vTint);', // white toward #D596FE, never pure white
  '  gl_FragColor = vec4(col * a, a);',
  '}'
].join('\n');

function rnd() { return Math.random(); }
function gauss() { return (rnd() + rnd() + rnd() - 1.5) / 1.5; }

function buildData(n) {
  var scatter = new Float32Array(n * 3), src = new Float32Array(n * 3), wall = new Float32Array(n * 3),
      doc = new Float32Array(n * 3), r4 = new Float32Array(n * 4);
  // document page: rows of text lines (lengths fixed per row), a heading block, an outline
  var rows = [], ry;
  for (ry = 0.62; ry > -0.92; ry -= 0.105) rows.push({ y: ry, len: (rows.length % 5 === 4) ? 0.45 + rnd() * 0.2 : 0.82 + rnd() * 0.18 });
  var ca = Math.cos(-0.3), sa = Math.sin(-0.3), cb = Math.cos(0.22), sb = Math.sin(0.22);
  for (var i = 0; i < n; i++) {
    var o = i * 3, x, y, z, q = rnd();
    // dust: a wide haze, densest through the middle band
    scatter[o] = (rnd() - 0.5) * 8.4; scatter[o + 1] = gauss() * 1.9; scatter[o + 2] = (rnd() - 0.5) * 3;
    r4[i * 4] = rnd(); r4[i * 4 + 1] = rnd(); r4[i * 4 + 2] = rnd(); r4[i * 4 + 3] = rnd();
    // ribbons: 80% of points (ribbon index in x, cross offset in y, depth jitter in z); the rest stay as dust (x = -1)
    if (q < 0.8) { src[o] = i % 3; src[o + 1] = gauss() * 0.2; src[o + 2] = gauss() * 0.08; }
    else { src[o] = -1; }
    // wall: a thin vertical slab; a quarter of the points stay behind as faint dust
    if (q < 0.75) { wall[o] = gauss() * 0.09; wall[o + 1] = (rnd() - 0.5) * 4.1; wall[o + 2] = (rnd() - 0.5) * 1.1; }
    else { wall[o] = scatter[o] * 0.9; wall[o + 1] = scatter[o + 1] * 0.9; wall[o + 2] = scatter[o + 2]; }
    // document: tilted page with outline, heading, text rows and a light fill
    if (q < 0.75) {
      var r = rnd();
      if (r < 0.22) {
        var e = rnd() * 7, side = Math.floor(e / 1.75);
        var f = (e % 1.75) / 1.75;
        if (side === 0) { x = -0.78 + f * 1.56; y = 1.04; } else if (side === 1) { x = 0.78; y = 1.04 - f * 2.08; }
        else if (side === 2) { x = 0.78 - f * 1.56; y = -1.04; } else { x = -0.78; y = -1.04 + f * 2.08; }
        x += gauss() * 0.01; y += gauss() * 0.01;
      } else if (r < 0.32) { x = -0.6 + rnd() * 0.62; y = 0.82 + gauss() * 0.04; }
      else if (r < 0.88) { var row = rows[Math.floor(rnd() * rows.length)]; x = -0.6 + rnd() * 1.2 * row.len; y = row.y + gauss() * 0.012; }
      else { x = (rnd() - 0.5) * 1.56; y = (rnd() - 0.5) * 2.08; }
      z = gauss() * 0.015;
      // tilt the page back and turn it slightly
      var y2 = y * ca - z * sa, z2 = y * sa + z * ca;
      doc[o] = x * cb - y2 * sb; doc[o + 1] = x * sb + y2 * cb; doc[o + 2] = z2;
      doc[o] *= 1.15; doc[o + 1] *= 1.15;
    } else { doc[o] = scatter[o] * 0.9; doc[o + 1] = scatter[o + 1] * 0.9; doc[o + 2] = scatter[o + 2]; }
  }
  return { aScatter: scatter, aSrc: src, aGrid: wall, aSphere: doc, aRnd: r4 };
}

function initGL() {
  if (gl) return gl;
  var c = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!c) return null;
  function sh(type, src) { var s = c.createShader(type); c.shaderSource(s, src); c.compileShader(s); return s; }
  var prog = c.createProgram();
  c.attachShader(prog, sh(c.VERTEX_SHADER, VS)); c.attachShader(prog, sh(c.FRAGMENT_SHADER, FS));
  c.linkProgram(prog);
  if (!c.getProgramParameter(prog, c.LINK_STATUS)) return null;
  c.useProgram(prog);
  var data = buildData(gl0N());
  Object.keys(data).forEach(function (name) {
    var loc = c.getAttribLocation(prog, name);
    if (loc < 0) return;
    var b = c.createBuffer();
    c.bindBuffer(c.ARRAY_BUFFER, b); c.bufferData(c.ARRAY_BUFFER, data[name], c.STATIC_DRAW);
    c.enableVertexAttribArray(loc); c.vertexAttribPointer(loc, name === 'aRnd' ? 4 : 3, c.FLOAT, false, 0, 0);
  });
  var U = {};
  ['uShape', 'uTime', 'uRot', 'uAspect', 'uScale', 'uOffset', 'uDpr', 'uGain'].forEach(function (n) { U[n] = c.getUniformLocation(prog, n); });
  c.enable(c.BLEND); c.blendFunc(c.ONE, c.ONE_MINUS_SRC_ALPHA);
  gl = { c: c, U: U, shape: 0, w: 0, h: 0, n: gl0N() };
  return gl;
}

function resize() {
  if (!gl) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (w !== gl.w || h !== gl.h) { canvas.width = gl.w = w; canvas.height = gl.h = h; gl.c.viewport(0, 0, w, h); }
  gl.dpr = dpr;
}

function frame(now) {
  raf = 0;
  if (!gl || !(pinned || amb) || !visible) return;
  resize();
  var c = gl.c, U = gl.U, aspect = gl.w / Math.max(1, gl.h);
  gl.shape += (shapeValue(t) - gl.shape) * 0.08; // eased follow so fast scrolls still read as a morph
  c.clearColor(0, 0, 0, 0); c.clear(c.COLOR_BUFFER_BIT);
  c.uniform1f(U.uShape, gl.shape);
  c.uniform1f(U.uTime, (now - t0) / 1000);
  c.uniform1f(U.uRot, -0.35 + t * 0.8);
  c.uniform1f(U.uAspect, aspect);
  c.uniform1f(U.uScale, aspect < 1 ? Math.min(1, aspect * 1.5) : Math.min(1, aspect / 1.45));
  c.uniform1f(U.uOffset, amb ? 0 : aspect > 1.2 ? 1.5 * Math.min(1, aspect / 1.6) : 0.6);
  c.uniform1f(U.uDpr, gl.dpr);
  c.uniform1f(U.uGain, gl.n < N ? 1.5 : 1);
  c.drawArrays(c.POINTS, 0, gl.n);
  raf = requestAnimationFrame(frame);
}
function kick() { if (!raf && gl && (pinned || amb) && visible) raf = requestAnimationFrame(frame); }

if ('IntersectionObserver' in window) {
  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }, { rootMargin: '100px 0px' }).observe(sec);
} else { visible = true; }

function setMode() {
  pinned = mq.matches;
  amb = !pinned && mqAmb.matches;
  sec.classList.toggle('f04--pin', pinned);
  sec.classList.toggle('f04--amb', amb);
  if (pinned) {
    if (initGL()) sec.classList.add('f04--gl');
    measure(); active = -1; apply(); kick();
  } else {
    sec.classList.remove('f04--docked');
    sec.classList.toggle('f04--gl', amb && !!initGL());
    if (amb) { onScroll(); kick(); }
    ['--f04-ix', '--f04-iy', '--f04-r'].forEach(function (p) { sec.style.removeProperty(p); });
    for (var i = 0; i < beats.length; i++) beats[i].classList.remove('is-active');
  }
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
[mq, mqAmb].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', setMode); else if (m.addListener) m.addListener(setMode); });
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
  var prev = active;
  active = i;
  steps.forEach(function (s, k) {
    s.classList.toggle('is-active', k === i);
    s.classList.toggle('is-past', k < i);
    s.classList.toggle('is-prev', k === prev);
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
  else steps.forEach(function (s) { s.classList.remove('is-active', 'is-past', 'is-prev'); });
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

/* The orbit only turns while the section is on screen. */
if ('IntersectionObserver' in window) {
  new IntersectionObserver(function (e) { sec.classList.toggle('f05-inview', e[e.length - 1].isIntersecting); }).observe(sec);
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
/* 06 Capabilities band (candidate): rotates one phrase every 2.6 s while on screen. Pauses on hover, on focus and with the
   visible button; never starts under reduced motion (the full list stays readable). */
var sec = document.querySelector('section.f06');
if (!sec) return;
var list = sec.querySelector('.f06-list');
var items = [].slice.call(sec.querySelectorAll('.f06-item'));
var live = sec.querySelector('.f06-live');
var btn = sec.querySelector('.f06-pause');
if (!list || items.length < 2) return;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

sec.classList.add('f06-on');
list.setAttribute('aria-hidden', 'true');
if (btn) btn.hidden = false;
var i = 0, timer = null, inView = !('IntersectionObserver' in window), hold = false, stopped = false;
items.forEach(function (el, k) { el.classList.toggle('is-on', k === 0); });

function show(n) {
  var old = items[i];
  old.classList.remove('is-on');
  old.classList.add('is-out');
  setTimeout(function () { old.classList.remove('is-out'); }, 1150);
  i = n;
  items[i].classList.add('is-on');
  if (live) live.textContent = items[i].textContent;
}
function sync() {
  var run = inView && !hold && !stopped;
  if (run && !timer) timer = setInterval(function () { show((i + 1) % items.length); }, 2600);
  if (!run && timer) { clearInterval(timer); timer = null; }
}
sec.addEventListener('mouseenter', function () { hold = true; sync(); });
sec.addEventListener('mouseleave', function () { hold = sec.contains(document.activeElement); sync(); });
sec.addEventListener('focusin', function () { hold = true; sync(); });
sec.addEventListener('focusout', function (e) { if (!sec.contains(e.relatedTarget)) { hold = sec.matches(':hover'); sync(); } });
if (btn) btn.addEventListener('click', function () {
  stopped = !stopped;
  btn.setAttribute('data-paused', String(stopped));
  var label = btn.querySelector('.f06-pause-label');
  if (label) label.textContent = stopped ? 'Play' : 'Pause';
  sync();
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(function (e) { inView = e[e.length - 1].isIntersecting; sync(); }, { rootMargin: '-20% 0px' }).observe(sec);
}
sync();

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