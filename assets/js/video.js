/* The AMiND video: a small preview that plays in place, and a player that pops out of it.
   Any element with data-video="full|trailer" opens the player. The files follow the page theme
   (assets/video/amind_{full,trailer,preview}_{dark,light}.mp4; the warm theme uses the light files). */
(function () {
  var M = document.getElementById('vmodal');
  if (!M) return;
  var box = M.querySelector('.vm-box'), vid = document.getElementById('vm-video'), chap = document.getElementById('vm-ch');
  var tabs = M.querySelectorAll('[data-vtab]');
  // chapters of the full video (video/README.md)
  var CH = [[0, 'Teaser', '预告'], [52.3, 'How AMiND works', 'AMiND 如何工作'], [55.1, 'The loop', '循环'],
    [65.6, 'One layer of the native KV', '原生 KV 的一层'], [75.6, 'Chunk by chunk', '逐个动作块'],
    [87.1, 'Benchmarks', '基准测试'], [96.6, 'Real robot', '真实机器人'], [105.1, 'What each part does', '每一部分的作用']];
  var kind = 'full', from = null, lastFocus = null, closing = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function theme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function file(k, ext) { return 'assets/video/amind_' + k + '_' + theme() + (ext || '.mp4'); }
  function mmss(s) { return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); }

  chap.innerHTML = CH.map(function (c) {
    return '<button type="button" data-t="' + c[0] + '"><span class="t">' + mmss(c[0]) + '</span><span lang="en">' + c[1] + '</span><span lang="zh">' + c[2] + '</span></button>';
  }).join('');
  var chBtns = chap.querySelectorAll('button');

  function load(k, t0) {
    kind = k;
    vid.poster = file('poster', '.jpg');
    vid.src = file(k);
    if (t0) vid.addEventListener('loadedmetadata', function f() { vid.removeEventListener('loadedmetadata', f); vid.currentTime = t0; });
    for (var i = 0; i < tabs.length; i++) tabs[i].setAttribute('aria-selected', tabs[i].getAttribute('data-vtab') === k ? 'true' : 'false');
    chap.hidden = k !== 'full';
    mark();
  }
  function mark() {
    var t = vid.currentTime || 0, k = 0;
    for (var i = 0; i < CH.length; i++) if (t >= CH[i][0] - 0.05) k = i;
    for (var j = 0; j < chBtns.length; j++) chBtns[j].classList.toggle('on', j === k);
  }

  // the player grows out of the element that opened it, and shrinks back into it
  function morph(el, grow, done) {
    var a = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null, b = box.getBoundingClientRect();
    var tf = a && a.width && b.width
      ? 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')'
      : 'scale(.96)';
    if (reduce) { if (done) done(); return; }
    box.style.transition = 'none';
    box.style.transformOrigin = '0 0';
    box.style.transform = grow ? tf : 'none';
    box.style.opacity = grow ? '0.35' : '1';
    void box.offsetWidth;
    box.style.transition = 'transform .38s cubic-bezier(.2,.8,.2,1), opacity .32s ease';
    box.style.transform = grow ? 'none' : tf;
    box.style.opacity = grow ? '1' : '0';
    var tm, fin = function () { box.removeEventListener('transitionend', fin); clearTimeout(tm); if (done) done(); };
    tm = setTimeout(fin, 460);
    box.addEventListener('transitionend', fin);
  }

  function open(k, el) {
    if (!M.hidden && !closing) { load(k); vid.play().catch(function () {}); return; }
    closing = false;
    lastFocus = document.activeElement; from = el;
    load(k);
    M.hidden = false;
    document.documentElement.classList.add('vm-open');
    M.classList.remove('out'); void M.offsetWidth; M.classList.add('in');
    morph(from, true);
    var p = vid.play();
    if (p && p.catch) p.catch(function () {});
    var x = M.querySelector('.vm-x'); if (x) x.focus({ preventScroll: true });
  }
  function close() {
    if (M.hidden || closing) return;
    closing = true;
    vid.pause();
    M.classList.remove('in'); M.classList.add('out');
    var target = from && document.body.contains(from) ? from : null;
    morph(target, false, function () {
      M.hidden = true; closing = false;
      M.classList.remove('out');
      box.style.transition = ''; box.style.transform = ''; box.style.opacity = '';
      document.documentElement.classList.remove('vm-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-video]');
    if (!b) return;
    e.preventDefault();
    open(b.getAttribute('data-video'), b.querySelector('video') || b);
  });
  M.addEventListener('click', function (e) {
    if (e.target.closest('[data-vclose]')) { close(); return; }
    var tb = e.target.closest('[data-vtab]');
    if (tb) { if (tb.getAttribute('data-vtab') !== kind) { load(tb.getAttribute('data-vtab')); vid.play().catch(function () {}); } return; }
    var c = e.target.closest('[data-t]');
    if (c) { vid.currentTime = +c.getAttribute('data-t'); vid.play().catch(function () {}); mark(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !M.hidden) close(); });
  vid.addEventListener('timeupdate', mark);

  // the preview: muted, looping, playing only while it is on screen
  var pv = document.querySelector('.vtile video');
  function setPreview() {
    if (!pv) return;
    var src = file('preview');
    if (pv.getAttribute('src') === src) return;
    var was = !pv.paused;
    pv.poster = file('preview', '.jpg');
    pv.setAttribute('src', src);
    if (was) pv.play().catch(function () {});
  }
  if (pv) {
    setPreview();
    if (!reduce && window.AMIND_onScreen) {
      window.AMIND_onScreen(pv, function () { if (M.hidden) { var p = pv.play(); if (p && p.catch) p.catch(function () {}); } }, function () { pv.pause(); }, 0.25);
    }
  }
  // follow the theme: the preview and, if it is open, the player (at the same time)
  new MutationObserver(function () {
    setPreview();
    if (!M.hidden && vid.getAttribute('src') !== file(kind)) {
      var t = vid.currentTime, playing = !vid.paused;
      load(kind, t);
      if (playing) vid.play().catch(function () {});
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
