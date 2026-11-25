var mark = document.querySelector('.f14 .f14-mark');
if (!mark || !('IntersectionObserver' in window)) return;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
mark.closest('.f14').classList.add('f14-anim');
var io = new IntersectionObserver(function (entries) {
  if (entries[entries.length - 1].isIntersecting) { mark.classList.add('is-in'); io.disconnect(); }
}, { threshold: 0.15 });
io.observe(mark);
