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
