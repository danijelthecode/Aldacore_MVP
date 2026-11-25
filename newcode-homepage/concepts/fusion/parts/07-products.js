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
