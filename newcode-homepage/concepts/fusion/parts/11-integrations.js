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
