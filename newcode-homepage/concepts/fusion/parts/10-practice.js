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
