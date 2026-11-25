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
