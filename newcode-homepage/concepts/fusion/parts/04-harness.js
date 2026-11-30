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
