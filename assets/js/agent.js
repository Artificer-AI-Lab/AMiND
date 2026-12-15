/* Figure C: the agent alone. Each row of the table (a kind of call) names the paths it uses in the loop below
   (data-path: w and r for writing and reading the task state, img, event, prog, region, kf, frames, act); hovering a row,
   or the rows taking turns while the figure is on screen, lights up those paths. */
(function () {
  'use strict';
  var fig = document.getElementById('agent'); if (!fig) return;
  var rows = Array.prototype.slice.call(fig.querySelectorAll('.agf-row'));
  var paths = Array.prototype.slice.call(fig.querySelectorAll('.pth'));
  var cur = -1, timer = null, hover = false, visible = false, DUR = 3200;
  function light(i) {
    cur = i;
    var on = i < 0 ? [] : rows[i].getAttribute('data-path').split(' ');
    rows.forEach(function (r, j) { r.classList.toggle('on', j === i); });
    fig.classList.toggle('lit', i >= 0);
    paths.forEach(function (p) {   // an element of the loop can belong to several paths
      p.classList.toggle('on', p.getAttribute('data-path').split(' ').some(function (k) { return on.indexOf(k) >= 0; }));
    });
  }
  function cycle() {
    clearTimeout(timer);
    if (hover || !visible) return;
    timer = setTimeout(function () { light((cur + 1) % rows.length); cycle(); }, cur < 0 ? 600 : DUR);
  }
  rows.forEach(function (r, i) {
    r.addEventListener('mouseenter', function () { hover = true; clearTimeout(timer); light(i); });
    r.addEventListener('click', function () { light(i); });
  });
  fig.querySelector('.agf-grid').addEventListener('mouseleave', function () { hover = false; cycle(); });
  var q = /[?&]agent=(\d)/.exec(location.search);   // ?agent=6 lights row 6 and stops the cycle (for screenshots)
  if (q) { hover = true; light(Math.min(+q[1], rows.length) - 1); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        visible = e.isIntersecting;
        if (visible) { if (!hover) light(-1); cycle(); } else clearTimeout(timer);   // from the first row each time it comes into view
      });
    }, { rootMargin: '-30% 0px -30% 0px', threshold: 0 }).observe(fig);
  }
})();
