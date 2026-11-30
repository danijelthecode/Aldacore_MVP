/* 06 Capabilities band (candidate): rotates one phrase every 2.6 s while on screen. Pauses on hover, on focus and with the
   visible button; never starts under reduced motion (the full list stays readable). Also arms the color field entrance and pauses
   its drift off screen and with the button. */
var sec = document.querySelector('section.f06');
if (!sec) return;
var list = sec.querySelector('.f06-list');
var items = [].slice.call(sec.querySelectorAll('.f06-item'));
var btn = sec.querySelector('.f06-pause');
if (!list || items.length < 2) return;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

sec.classList.add('f06-on', 'f06-arm', 'f06-idle');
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
}
function sync() {
  sec.classList.toggle('f06-idle', !inView);
  if (inView) sec.classList.add('f06-in');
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
  sec.classList.toggle('f06-still', stopped);
  var label = btn.querySelector('.f06-pause-label');
  if (label) label.textContent = stopped ? 'Play' : 'Pause';
  sync();
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(function (e) { inView = e[e.length - 1].isIntersecting; sync(); }, { rootMargin: '0px 0px -10% 0px' }).observe(sec);
}
sync();
