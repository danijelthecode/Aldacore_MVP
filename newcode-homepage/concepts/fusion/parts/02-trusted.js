/* 02 trusted: scroll-scrubbed word fill. Starts when the sentence's top is at 80% of the screen and completes when its bottom reaches the middle. */
var p = document.querySelector('#trusted [data-f02-fill]');
if (!p || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
var text = p.textContent.trim();
var sr = document.createElement('span');
sr.className = 'visually-hidden';
sr.textContent = text;
var layer = document.createElement('span');
layer.setAttribute('aria-hidden', 'true');
var words = text.split(/\s+/).map(function (w, i) {
  var s = document.createElement('span');
  s.className = 'f02-word';
  s.textContent = w;
  if (i) layer.appendChild(document.createTextNode(' '));
  layer.appendChild(s);
  return s;
});
p.textContent = '';
p.appendChild(sr);
p.appendChild(layer);
var from = [216, 211, 203], to = [36, 28, 59]; /* #D8D3CB to #241C3B */
var last = -1, ticking = false;
function update() {
  ticking = false;
  var r = p.getBoundingClientRect(), vh = window.innerHeight;
  var prog = (vh * 0.8 - r.top) / ((vh * 0.3 + r.height) * 0.95); /* small margin so the last word lands on full ink */
  prog = Math.max(0, Math.min(1, prog));
  if (prog === last) return;
  last = prog;
  var n = words.length;
  words.forEach(function (w, i) {
    var k = Math.max(0, Math.min(1, prog * n - i)); /* one word fills at a time, so the edge word sits part way */
    w.style.color = 'rgb(' + from.map(function (c, j) { return Math.round(c + (to[j] - c) * k); }).join(',') + ')';
  });
}
function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
update();
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
