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
