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
