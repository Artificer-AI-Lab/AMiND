/* AMiND project page: interactions */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var L = function (en, zh) { return '<span lang="en">' + en + '</span><span lang="zh">' + (zh == null ? en : zh) + '</span>'; };
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function svgText(parent, x, y, en, zh, attrs) {
    var a = Object.assign({ x: x, y: y }, attrs || {});
    var t1 = svgEl('text', Object.assign({ lang: 'en' }, a), parent); t1.textContent = en;
    var t2 = svgEl('text', Object.assign({ lang: 'zh' }, a), parent); t2.textContent = zh == null ? en : zh;
    return [t1, t2];
  }
  var mqN = window.matchMedia ? window.matchMedia('(max-width:760px)') : null;
  function narrow() { return !!(mqN && mqN.matches); }
  function onNarrow(fn) { if (mqN) { if (mqN.addEventListener) mqN.addEventListener('change', fn); else if (mqN.addListener) mqN.addListener(fn); } }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- run a clip while it is on screen ----------
     onShow(fromStart) once at least `on` of the element's height is on screen, onHide() once less than `off` is. In
     between nothing changes, so a clip at the edge of the screen does not start and stop as the page moves. The share is
     of the height (or of the screen, for an element taller than it), not of the area: the hero clip is cut at its side by
     a clip-path, so its area ratio never gets past 0.64. It is read from intersectionRect, not isIntersecting, which
     browsers set differently when thresholds are given. fromStart is true the first time and whenever the element has
     left the screen completely since it was last shown. */
  function onScreen(el, onShow, onHide, on, off) {
    if (!el || !('IntersectionObserver' in window)) return;
    if (off == null) off = 0.1;
    var shown = false, gone = true, th = [];
    for (var i = 0; i <= 20; i++) th.push(i / 20);
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var h = e.boundingClientRect.height, ih = e.intersectionRect.height, rh = e.rootBounds ? e.rootBounds.height : window.innerHeight;
        var f = h ? Math.max(ih / h, ih / rh) : 0;
        if (ih <= 0) gone = true;
        if (!shown && f >= on) { shown = true; onShow(gone); gone = false; }
        else if (shown && f < off) { shown = false; onHide(); }
      });
    }, { threshold: th }).observe(el);
  }
  window.AMIND_onScreen = onScreen;

  /* ---------- language ---------- */
  function setLang(l, save) {
    root.setAttribute('data-lang', l);
    root.lang = l === 'zh' ? 'zh-CN' : 'en';
    if (save) store('amind-lang', l);      // only a click on the switch is remembered; the default is English
    if (window.FIT) window.FIT();
    $$('[data-setlang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setlang === l)); });
  }
  $$('[data-setlang]').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.setlang, true); }); });
  setLang(root.getAttribute('data-lang') || 'en');

  /* ---------- light / dark ---------- */
  (function () {   // the head script picks the first theme; this button switches it and remembers the choice
    var b = $('#themebtn'); if (!b) return;
    function sync() { b.setAttribute('aria-pressed', String(root.getAttribute('data-theme') === 'dark')); }
    b.addEventListener('click', function () {
      var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', t); store('amind-theme', t); sync(); if (window.NAVSYNC) window.NAVSYNC();
    });
    // the page opens in the light theme whatever the system setting is; only this button changes it
    sync();
  })();

  /* ---------- nav ---------- */
  (function () {   // over a dark hero band the nav is dark too, and turns light below it; a light hero keeps it light
    var nav = $('.nav'), hero = $('.hero');
    if (!nav || !hero) return;
    function darkHero() { var h = root.getAttribute('data-hero'); return h === 'dark' || (h !== 'light' && root.getAttribute('data-theme') !== 'light'); }
    var f = function () { nav.classList.toggle('on-dark', darkHero() && hero.getBoundingClientRect().bottom > 150); };
    window.addEventListener('scroll', f, { passive: true }); window.addEventListener('resize', f); f();
    window.NAVSYNC = f;   // the theme switch calls it
  })();
  $('#navtoggle').addEventListener('click', function () { $('#navlinks').classList.toggle('open'); });
  $$('#navlinks a').forEach(function (a) { a.addEventListener('click', function () { $('#navlinks').classList.remove('open'); }); });
  if ('IntersectionObserver' in window) {
    var links = {};
    $$('#navlinks a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var key = e.target.getAttribute('data-nav') || e.target.id;      // a section without its own link belongs to a group
        if (e.isIntersecting && links[key]) {
          $$('#navlinks a').forEach(function (a) { a.classList.remove('on'); });
          links[key].classList.add('on');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('section.sec').forEach(function (s) { io.observe(s); });
  }

  /* ---------- observation aliasing figure ---------- */
  (function () {
    var g = $('#alias-rows'); if (!g) return;
    var COL = { R: '#D6453D', G: '#3E9B57', B: '#3F6FC6' };
    function block(x, y, c) {
      svgEl('rect', { x: x - 15, y: y - 15, width: 30, height: 30, rx: 4, fill: COL[c] }, g);
      var t = svgEl('text', { x: x, y: y + 4.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#fff' }, g); t.textContent = c;
    }
    function cup(x, y) {
      svgEl('path', { d: 'M' + (x - 24) + ' ' + (y + 18) + ' L' + (x - 15) + ' ' + (y - 22) + ' L' + (x + 15) + ' ' + (y - 22) + ' L' + (x + 24) + ' ' + (y + 18) + ' Z', fill: '#A9A39A' }, g);
    }
    function panel(x, y) {
      svgEl('rect', { x: x, y: y - 50, width: 160, height: 96, rx: 9, fill: 'var(--surface)', stroke: 'var(--line-strong)' }, g);
      svgEl('line', { x1: x + 14, x2: x + 146, y1: y + 26, y2: y + 26, stroke: 'var(--muted)', 'stroke-width': 1.4 }, g);
    }
    var rows = [
      { y: 95, en: 'Episode A', zh: '回合 A', order: ['R', 'G', 'B'], lift: 0, nEn: ['Episode A needs to', 'lift the left cup', '(red under it)'], nZh: ['回合 A 应当', '掀开左边的杯子', '（下面是红色）'] },
      { y: 238, en: 'Episode B', zh: '回合 B', order: ['G', 'R', 'B'], lift: 1, nEn: ['Episode B needs to', 'lift the middle cup', '(red under it)'], nZh: ['回合 B 应当', '掀开中间的杯子', '（下面是红色）'] }
    ];
    rows.forEach(function (r) {
      svgText(g, 2, r.y + 4, r.en, r.zh, { 'font-size': 12, 'font-weight': 600, fill: 'var(--ink)' });
      var xs = [0, 1, 2];
      panel(70, r.y); xs.forEach(function (i) { block(102 + i * 48, r.y + 6, r.order[i]); });
      panel(265, r.y); cup(297, r.y + 4); xs.slice(1).forEach(function (i) { block(297 + i * 48, r.y + 6, r.order[i]); });
      panel(460, r.y); xs.forEach(function (i) { cup(492 + i * 48, r.y + 4); });
      svgEl('circle', { cx: 492 + r.lift * 48, cy: r.y + 1, r: 30, fill: 'none', stroke: 'var(--reg)', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, g);
      svgEl('rect', { x: 848, y: r.y - 38, width: 142, height: 76, rx: 9, fill: 'var(--surface)', stroke: 'var(--line-strong)' }, g);
      for (var j = 0; j < 3; j++) svgText(g, 919, r.y - 14 + j * 18, r.nEn[j], r.nZh[j], { 'text-anchor': 'middle', 'font-size': 12, fill: j === 1 ? 'var(--ink)' : 'var(--muted)', 'font-weight': j === 1 ? 600 : 400 });
      [[232, 263], [427, 458]].forEach(function (p) { svgEl('path', { d: 'M' + p[0] + ' ' + r.y + ' L' + (p[1] - 2) + ' ' + r.y, stroke: 'var(--line-strong)', 'stroke-width': 1.4, 'marker-end': 'url(#arr)' }, g); });
    });
    // phone version: the same story in portrait, built in its own drawing
    var m = $('#alias-m');
    if (m) {
      g = m;
      var mk = svgEl('marker', { id: 'arr-m', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, svgEl('defs', {}, m));
      svgEl('path', { d: 'M0 0L10 5L0 10z', fill: 'var(--muted)' }, mk);
      var hd = { 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: 'var(--muted)', 'letter-spacing': 1 };
      var arrow = function (d) { svgEl('path', { d: d, fill: 'none', stroke: 'var(--muted)', 'stroke-width': 1.4, 'marker-end': 'url(#arr-m)' }, m); };
      svgText(m, 110, 14, 'BLOCKS VISIBLE', '方块可见', hd);
      svgText(m, 290, 14, 'CURRENT FRAME', '当前画面', hd);
      rows.forEach(function (r, i) {
        var y = i ? 250 : 100;
        svgText(m, 30, y - 58, r.en, r.zh, { 'font-size': 12.5, 'font-weight': 600, fill: 'var(--ink)' });
        panel(30, y); [0, 1, 2].forEach(function (q) { block(62 + q * 48, y + 6, r.order[q]); });
        panel(210, y); [0, 1, 2].forEach(function (q) { cup(242 + q * 48, y + 4); });
        svgEl('circle', { cx: 242 + r.lift * 48, cy: y + 1, r: 30, fill: 'none', stroke: 'var(--reg)', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, m);
        arrow('M192 ' + y + ' L208 ' + y);
        // what the episode needs
        var bx = i ? 208 : 30;
        svgEl('rect', { x: bx, y: 432, width: 162, height: 72, rx: 9, fill: 'var(--surface)', stroke: 'var(--line-strong)' }, m);
        for (var j = 0; j < 3; j++) svgText(m, bx + 81, 454 + j * 18, r.nEn[j], r.nZh[j], { 'text-anchor': 'middle', 'font-size': 12, fill: j === 1 ? 'var(--ink)' : 'var(--muted)', 'font-weight': j === 1 ? 600 : 400 });
        arrow('M' + (bx + 81) + ' 410 L' + (bx + 81) + ' 430');
      });
      svgText(m, 290, 170, 'identical current frames', '两个回合的当前画面完全相同', { 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, fill: 'var(--ink-2)' });
      svgEl('rect', { x: 30, y: 324, width: 340, height: 84, rx: 10, fill: 'var(--surface-2)', stroke: 'var(--line-strong)' }, m);
      var pi = svgEl('text', { x: 200, y: 348, 'text-anchor': 'middle', 'font-family': 'var(--mono)', 'font-size': 13, fill: 'var(--ink)' }, m); pi.textContent = 'π(A | KV(oₜ), l)';
      svgText(m, 200, 369, 'one input, so one action distribution for both', '输入相同，所以两个回合的动作分布也相同', { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--muted)' });
      svgText(m, 200, 391, 'right in at most one', '至多对一个回合是对的', { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: 'var(--bad)' });
      arrow('M290 298 L290 322');
      arrow('M372 100 C 390 100 390 112 390 130 L 390 340 C 390 352 384 356 372 356');
      [['If the colors are ordered at random, a policy that reads', '若颜色顺序随机，只读当前画面的策略'],
       ['only the current frame lifts the cup over red first', '先掀开红色那只杯子的概率至多为 1/3。'],
       ['with probability at most 1/3.', '']].forEach(function (t, q) {
        svgText(m, 200, 526 + q * 15, t[0], t[1], { 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' });
      });
    }
  })();

  /* ---------- KV explorer ---------- */
  (function () {
    var svg = $('#kvsvg'); if (!svg) return;
    var mode = 'ours', k = 3;
    var INFO = {
      goal: ['<b class="c-goal">Goal frame · 120 tokens.</b> The WAM\'s own KV of the past frame that shows the state the current step depends on, with the position embedding of its time and the role embedding E<sub>goal</sub>.',
             '<b class="c-goal">目标帧 · 120 个 token。</b>WAM 自己对某一过去帧算出的 KV，这一帧展示当前步骤所依赖的状态；带上其时刻的位置编码和角色嵌入 E<sub>goal</sub>。'],
      ctx: ['<b class="c-ctx">Context frame · 120 tokens.</b> The frame of the last pick-up or put-down, or the frame one chunk ago. It shows how far the step has gone and carries the role embedding E<sub>context</sub>.',
            '<b class="c-ctx">上下文帧 · 120 个 token。</b>最近一次拿起或放下物体的那一帧，或一个动作块之前的那一帧，用来说明这一步进行到了哪里；带角色嵌入 E<sub>context</sub>。'],
      ot: ['<b>Current frame · 120 tokens</b> (80 head, 20 + 20 wrist). In AMiND a region embedding is added to the tokens that cover the referent; a region adds no tokens.',
           '<b>当前帧 · 120 个 token</b>（头部 80，腕部 20 + 20）。AMiND 在覆盖指代对象的 token 上加上区域嵌入；区域本身不增加 token。'],
      otf: ['<b>Current frame · 120 tokens.</b> Fast-WAM\'s native KV holds only the current observation, so the same frame always gives the same action distribution.',
            '<b>当前帧 · 120 个 token。</b>Fast-WAM 的原生 KV 只有当前观测，所以同样的画面总是给出同样的动作分布。'],
      prog: ['<b class="c-prog">Progress · 16 tokens</b> (&lt;NOW&gt; 8, &lt;ATTEMPT&gt; 4, &lt;FACT&gt; 2, plus 2 padding). Written directly as keys and values by a fixed transform, so it has no queries. The action expert reads it only in denoising steps 1–6.',
             '<b class="c-prog">进度 · 16 个 token</b>（&lt;NOW&gt; 8、&lt;ATTEMPT&gt; 4、&lt;FACT&gt; 2，另有 2 个填充）。由固定变换直接写成键和值，因此没有 query。动作专家只在第 1–6 个去噪步读取它。'],
      act: ['<b>Action tokens · 32.</b> One per action in the chunk. Their queries attend to every group of the native KV; this is the only place where the memory is read.',
            '<b>动作 token · 32 个。</b>动作块中每个动作对应一个。它们的 query 关注原生 KV 的所有部分，记忆只在这里被读取。'],
      diag: ['<b>Each frame attends only to itself.</b> A keyframe\'s keys and values therefore do not depend on the other frames, and are computed once when the frame is first encoded.',
             '<b>每一帧只关注自身。</b>因此关键帧的键值与其他帧无关，在该帧第一次编码时算一次即可。'],
      ap: ['<b>Action → progress.</b> Attended in denoising steps 1–6, which determine the coarse structure of the chunk; masked in steps 7–10.',
           '<b>动作 → 进度。</b>在第 1–6 个去噪步被关注，这几步决定动作块的大致结构；第 7–10 步屏蔽。'],
      none: ['<b>Not attended.</b>', '<b>不关注。</b>']
    };
    function info(key) { var x = INFO[key]; $('#kvinfo').innerHTML = L(x[0], x[1]); }
    function hover(el, key) {
      el.style.cursor = 'pointer';
      el.addEventListener('mouseenter', function () { info(key); });
      el.addEventListener('click', function () { info(key); });
    }
    function draw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var defs = svgEl('defs', {}, svg);
      var pat = svgEl('pattern', { id: 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
      svgEl('rect', { width: 6, height: 6, fill: 'var(--prog-soft)' }, pat);
      svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: 'var(--prog)', 'stroke-width': 2.2 }, pat);
      var ours = mode === 'ours', N = narrow(), X = N ? 4 : 20, VW = N ? 440 : 1000;
      var G = ours ? [
        { key: 'goal', en: 'goal', zh: '目标帧', n: 120, sub: 'pos(τ) · + E(goal)', w: 140, fill: 'var(--kf-soft)', stroke: 'var(--goal)', txt: 'var(--goal)' },
        { key: 'ctx', en: 'context', zh: '上下文', n: 120, sub: 'pos(τ) · + E(context)', w: 140, fill: 'var(--kf-soft)', stroke: 'var(--ctx)', txt: 'var(--goal)' },
        { key: 'ctx', en: 'context', zh: '上下文', n: 120, sub: 'pos(τ) · + E(context)', w: 140, fill: 'var(--kf-soft)', stroke: 'var(--ctx)', txt: 'var(--goal)' },
        { key: 'ot', en: 'current oₜ', zh: '当前帧 oₜ', n: 120, sub: 'pos(t) · + region', w: 150, fill: 'var(--surface-2)', stroke: 'var(--line-strong)', txt: 'var(--ink)', reg: true },
        { key: 'prog', en: 'progress Pₜ', zh: '进度 Pₜ', n: 16, sub: 'steps 1–6', subzh: '第 1–6 步', w: 120, fill: 'var(--prog-soft)', stroke: 'var(--prog)', txt: 'var(--prog)' },
        { key: 'act', en: 'action a', zh: '动作 a', n: 32, sub: 'queries', subzh: 'query', w: 96, fill: 'var(--surface-3)', stroke: 'var(--act)', txt: 'var(--ink)' }
      ] : [
        { key: 'otf', en: 'current oₜ', zh: '当前帧 oₜ', n: 120, sub: 'time 0', subzh: '时间 0', w: 300, fill: 'var(--surface-2)', stroke: 'var(--line-strong)', txt: 'var(--ink)' },
        { key: 'act', en: 'action a', zh: '动作 a', n: 32, sub: 'queries', subzh: 'query', w: 96, fill: 'var(--surface-3)', stroke: 'var(--act)', txt: 'var(--ink)' }
      ];
      svgText(svg, X, 18, ours ? 'AMiND · token groups of one layer' : 'Fast-WAM · token groups of one layer', ours ? 'AMiND · 一层中的 token 组' : 'Fast-WAM · 一层中的 token 组', { 'font-size': 12.5, 'font-weight': 600, fill: 'var(--muted)', 'letter-spacing': '.5' });
      var x = X, gy = 28;
      G.forEach(function (g) {
        if (x + g.w > VW - 2) { x = X; gy += 66; }
        var grp = svgEl('g', {}, svg);
        svgEl('rect', { x: x, y: gy, width: g.w, height: 58, rx: 9, fill: g.fill, stroke: g.stroke, 'stroke-width': 1.6 }, grp);
        svgText(grp, x + g.w / 2, gy + 24, g.en + ' · ' + g.n, g.zh + ' · ' + g.n, { 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: g.txt });
        svgText(grp, x + g.w / 2, gy + 44, g.sub, g.subzh || g.sub, { 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)', 'font-family': 'var(--mono)' });
        if (g.reg) { for (var q = 0; q < 4; q++) svgEl('rect', { x: x + g.w - 26 + (q % 2) * 9, y: gy + 6 + Math.floor(q / 2) * 9, width: 7.5, height: 7.5, rx: 1.5, fill: 'var(--reg)', opacity: q === 3 ? 1 : 0.55 }, grp); }
        hover(grp, g.key);
        x += g.w + (N ? 6 : 8);
      });
      var off = gy - 28;
      // attention mask
      var rows = ours ? ['goal', 'ctx', 'ctx', 'ot', 'act'] : ['otf', 'act'];
      var cols = ours ? ['goal', 'ctx', 'ctx', 'ot', 'prog', 'act'] : ['otf', 'act'];
      var lab = { goal: ['goal', '目标'], ctx: ['ctx', '上下文'], ot: ['oₜ', 'oₜ'], otf: ['oₜ', 'oₜ'], prog: ['Pₜ', 'Pₜ'], act: ['a', 'a'] };
      var cs = 40, mx = N ? 66 : 108, my = 150 + off;
      svgText(svg, X, 126 + off, 'Attention mask (rows: queries · columns: keys)', '注意力掩码（行：query · 列：key）', { 'font-size': 12.5, 'font-weight': 600, fill: 'var(--muted)' });
      cols.forEach(function (c, j) { svgText(svg, mx + j * cs + cs / 2, my - 8, lab[c][0], lab[c][1], { 'text-anchor': 'middle', 'font-size': 11.5, fill: 'var(--ink-2)' }); });
      rows.forEach(function (r, i) {
        svgText(svg, mx - 10, my + i * cs + cs / 2 + 4, lab[r][0], lab[r][1], { 'text-anchor': 'end', 'font-size': 11.5, fill: 'var(--ink-2)' });
        cols.forEach(function (c, j) {
          var on = false, kind = 'none', fill = 'var(--surface)';
          if (r === 'act') { on = true; kind = c === 'prog' ? 'ap' : 'act'; }
          else if (i === j) { on = true; kind = 'diag'; }
          if (on) {
            fill = c === 'goal' ? 'var(--goal)' : c === 'ctx' ? 'var(--ctx)' : c === 'prog' ? (k <= 6 ? 'url(#hatch)' : 'var(--surface)') : c === 'act' ? 'var(--act)' : '#8E8A84';
          }
          var cell = svgEl('rect', { x: mx + j * cs + 1.5, y: my + i * cs + 1.5, width: cs - 3, height: cs - 3, rx: 5, fill: fill, stroke: 'var(--line)', 'stroke-width': 1 }, svg);
          if (r === 'ot' && c === 'ot' || r === 'act' && c === 'ot' && ours) svgEl('circle', { cx: mx + j * cs + cs / 2, cy: my + i * cs + cs / 2, r: 5.5, fill: 'var(--reg)', 'pointer-events': 'none' }, svg);
          if (c === 'prog' && r === 'act' && k > 6) svgText(svg, mx + j * cs + cs / 2, my + i * cs + cs / 2 + 4, '×', '×', { 'text-anchor': 'middle', 'font-size': 15, fill: 'var(--muted)', 'pointer-events': 'none' });
          hover(cell, on ? kind : 'none');
        });
      });
      if (ours) svgText(svg, X, my + rows.length * cs + 22, N ? 'Pₜ has no row: its keys and values are written directly.' : 'Pₜ has no row: its keys and values are written directly, with no queries.', 'Pₜ 没有对应的行：它的键值是直接写入的，没有 query。', { 'font-size': 11.5, fill: 'var(--muted)' });
      // denoising strip
      var st = N ? my + rows.length * cs + (ours ? 22 : 0) + 38 : 126, sx = N ? X : 470, sy = st + 24, pitch = N ? 32 : 34, cw = N ? 28 : 30;
      svgText(svg, sx, st, 'Read at denoising step (current: ' + k + ' of 10)', '在哪些去噪步被读取（当前：第 ' + k + ' 步，共 10 步）', { 'font-size': 12.5, 'font-weight': 600, fill: 'var(--muted)' });
      var strips = ours ? [['keyframes', '关键帧', 'var(--goal)', 10], ['oₜ + region', 'oₜ + 区域', '#8E8A84', 10], ['Pₜ', 'Pₜ', 'url(#hatch)', 6]] : [['oₜ', 'oₜ', '#8E8A84', 10]];
      strips.forEach(function (s, i) {
        svgText(svg, sx + 96, sy + i * 46 + 26, s[0], s[1], { 'text-anchor': 'end', 'font-size': 11.5, fill: 'var(--ink-2)' });
        for (var q = 1; q <= 10; q++) {
          svgEl('rect', { x: sx + 104 + (q - 1) * pitch, y: sy + i * 46 + 8, width: cw, height: 28, rx: 4, fill: q <= s[3] ? s[2] : 'var(--surface)', stroke: 'var(--line-strong)', 'stroke-width': 1, opacity: q <= s[3] ? 1 : 0.8 }, svg);
        }
      });
      var px = sx + 104 + (k - 1) * pitch + cw / 2;
      svgEl('line', { x1: px, x2: px, y1: sy - 2, y2: sy + strips.length * 46 + 4, stroke: 'var(--gold)', 'stroke-width': 2.4 }, svg);
      for (var q = 1; q <= 10; q++) { var tt = svgEl('text', { x: sx + 104 + (q - 1) * pitch + cw / 2, y: sy + strips.length * 46 + 20, 'text-anchor': 'middle', 'font-size': 10.5, fill: q === k ? 'var(--gold-2)' : 'var(--muted)', 'font-weight': q === k ? 700 : 400 }, svg); tt.textContent = q; }
      // token count
      var n = ours ? 480 + (k <= 6 ? 16 : 0) : 120;
      var cy = sy + strips.length * 46 + 52;
      if (N) {
        svgText(svg, sx, cy, 'Native KV read by the action queries at this step:', '此去噪步动作 query 读取的原生 KV：', { 'font-size': 13, 'font-weight': 600, fill: 'var(--ink)' });
        cy += 19;
        svgText(svg, sx, cy, n + ' tokens per layer', '每层 ' + n + ' 个 token', { 'font-size': 13, 'font-weight': 600, fill: 'var(--ink)' });
      } else svgText(svg, sx, cy, 'Native KV read by the action queries at this step: ' + n + ' tokens per layer', '此去噪步动作 query 读取的原生 KV：每层 ' + n + ' 个 token', { 'font-size': 13, 'font-weight': 600, fill: 'var(--ink)' });
      svgText(svg, sx, cy + 20, ours ? 'At most 120 + 3 × 120 + 16 = 496, whatever the episode length.' : 'Only the current frame; nothing from the past.', ours ? '上限 120 + 3 × 120 + 16 = 496，与回合长度无关。' : '只有当前帧，没有任何过去的信息。', { 'font-size': 12, fill: 'var(--muted)' });
      svg.setAttribute('viewBox', N ? '0 0 440 ' + (cy + 34) : '0 0 1000 ' + (ours ? 386 : 300));
    }
    $$('[data-kvmode]').forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.dataset.kvmode;
        $$('[data-kvmode]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        draw(); info(mode === 'ours' ? 'prog' : 'otf');
      });
    });
    $('#kvk').addEventListener('input', function (e) { k = +e.target.value; $('#kvkv').textContent = k + ' / 10'; draw(); info(mode === 'ours' ? 'ap' : 'otf'); });
    draw(); info('prog');
    onNarrow(draw);
  })();

  /* ---------- episode player ---------- */
  (function () {
    var E = window.EPISODE; if (!E || !$('#ep')) return;
    var STEP_EN = ['Cover the left block with the left cover.', 'Cover the middle block with the middle cover.', 'Cover the right block with the right cover.', 'Open the {side} cover to uncover the blocks in the order of red, green, and blue.'];
    var SHORT = [['Cover L', '盖左'], ['Cover M', '盖中'], ['Cover R', '盖右'], ['Lift red', '掀开红'], ['Lift green', '掀开绿'], ['Lift blue', '掀开蓝']];
    var REF = [['left block', '左方块'], ['middle block', '中方块'], ['right block', '右方块'], ['cup over red (R)', '红色上的杯子（右）'], ['cup over green (L)', '绿色上的杯子（左）'], ['cup over blue (M)', '蓝色上的杯子（中）']];
    var STEPCOL = ['var(--surface-3)', 'var(--surface-3)', 'var(--surface-3)', 'rgba(214,69,61,.20)', 'rgba(62,155,87,.20)', 'rgba(63,111,198,.20)'];
    var GOALIMG = { 392: 'assets/ep/goal_392.webp', 54: 'assets/ep/goal_54.webp', 198: 'assets/ep/goal_198.webp' };
    var T_END = 996, t = 0, playing = false, speed = 1, last = 0;
    var front = $('#ep-front'), mosaic = $('#ep-mosaic');
    front.style.backgroundImage = 'url(assets/ep/front.webp)';
    front.style.backgroundSize = '1600% 1600%';
    mosaic.style.backgroundImage = 'url(assets/ep/mosaic.webp)';
    mosaic.style.backgroundSize = '800% 600%';
    function spritePos(i, cols, rows) { return ((i % cols) / (cols - 1) * 100) + '% ' + (Math.floor(i / cols) / (rows - 1) * 100) + '%'; }
    function headStyle(step) {
      var best = 0, d = 1e9;
      E.head.forEach(function (h, i) { var dd = Math.abs(h - step); if (dd < d) { d = dd; best = i; } });
      return 'background-image:url(assets/ep/head.webp);background-size:800% 600%;background-position:' + spritePos(best, 8, 6);
    }
    function chunkAt(tt) { var c = 0; E.chunks.forEach(function (ch, i) { if (ch.t <= tt) c = i; }); return c; }
    function commitsBy(tt) { return E.events.filter(function (e) { return e.t <= tt; }).length; }
    function progress(ch) {
      var n = commitsBy(ch.t), k = ch.k, now, fact, attempt = 'executing', waiting = false;
      now = STEP_EN[Math.min(k, 3)];
      if (k <= 2) {
        fact = n === 0 ? null : 'DONE: ' + STEP_EN[n - 1];
        if (n > k) { attempt = 'waiting for the next step'; waiting = true; }
      } else {
        var opens = n - 3;
        fact = opens <= 0 ? 'DONE: ' + STEP_EN[2] : 'DONE: ' + opens + ' of 3 opens';
      }
      return { now: 'NOW: ' + now, attempt: attempt, fact: fact, waiting: waiting };
    }
    function kfBox(kind, step, role) {
      var cls = 'kf' + (kind === 'goal' ? '' : ' ctx') + (step == null ? ' empty' : '');
      var title = kind === 'goal' ? L('goal', '目标帧') : role === 'anchor' ? L('context · anchor', '上下文 · 锚点') : L('context · recent', '上下文 · 最近');
      var img;
      if (step == null) img = '<div class="none">' + L('empty slot', '空槽位') + '</div>';
      else if (GOALIMG[step] && kind === 'goal') img = '<div class="img goalimg" style="background-image:url(' + GOALIMG[step] + ')"></div>';
      else img = '<div class="img" style="' + headStyle(step) + '"></div>';
      return '<div class="' + cls + '">' + img + '<div class="lab"><span>' + title + '</span><span class="r">' + (step == null ? '–' : 'τ=' + step) + '</span></div></div>';
    }
    function eventText(tt) {
      if (tt >= 990) return L('<b>Success</b> at step 998: the third cup is open, recorded by the simulator.', '<b>成功</b>：第 998 步第三个杯子掀开，由仿真器记录。');
      var ev = null; E.events.forEach(function (e) { if (e.t <= tt && tt - e.t < 64) ev = e; });
      if (!ev) {
        if (tt < 118) return L('Grounded colors from the first frame: <b>left green · middle blue · right red</b>, so the cups are to be opened right, then left, then middle.', '从第一帧落地的颜色：<b>左绿 · 中蓝 · 右红</b>，因此杯子的掀开顺序是右、左、中。');
        return L('No event: the robot executes the chunk, and the agent composes the working memory of the next one.', '无事件：机器人执行当前动作块，agent 同时组装下一个动作块的工作记忆。');
      }
      var stepName = SHORT[ev.step];
      var src = ev.src === 'detector'
        ? L('<span class="badge det">detector event</span> ' + stepName[0] + ' took effect', '<span class="badge det">检测器事件</span> ' + stepName[1] + ' 已生效')
        : L('<span class="badge chk">agent self-check</span> grasp and release with no detector event', '<span class="badge chk">agent 自检</span> 抓起并放下物体，但检测器没报');
      return '<b class="mono">t=' + ev.t + '</b> · ' + src + '<br>' + L('Check of the current frame: ', '检查当前画面：') + '<span class="q">“' + ev.q + '” → ' + ev.a + '</span> · <span class="badge commit">COMMIT</span>';
    }
    // lanes
    var lanes = $('#ep-lanes');
    var VW = 1200, X0 = 112, X1 = 1188, xs = function (v) { return X0 + (X1 - X0) * v / 1000; };
    var LY = [8, 38, 68, 98, 128], LH = 22;
    var head = svgEl('line', { y1: 2, y2: 154, stroke: 'var(--gold)', 'stroke-width': 2.4 }, null);
    function buildLanes() {
      var N = narrow();
      VW = N ? 420 : 1200; X0 = N ? 58 : 112; X1 = VW - 12;
      while (lanes.firstChild) lanes.removeChild(lanes.firstChild);
      lanes.setAttribute('viewBox', '0 0 ' + VW + ' 158');
      var names = [['Step', '步骤'], ['Events', '事件'], [N ? 'Goal' : 'Goal frame', '目标帧'], ['Region', '区域'], ['Progress', '进度']];
      names.forEach(function (n, i) { svgText(lanes, N ? 2 : 6, LY[i] + 15, n[0], n[1], { 'font-size': N ? 10 : 12, 'font-weight': 600, fill: 'var(--muted)' }); });
      E.chunks.forEach(function (c) { svgEl('line', { x1: xs(c.t), x2: xs(c.t), y1: 4, y2: 152, stroke: 'var(--line)', 'stroke-width': 1 }, lanes); });
      var bounds = E.steps.map(function (s) { return s.t0; }).concat([998]);
      E.steps.forEach(function (s, i) {
        var a = xs(bounds[i]), b = xs(bounds[i + 1]);
        svgEl('rect', { x: a + 1, y: LY[0], width: b - a - 2, height: LH, rx: 6, fill: STEPCOL[i], stroke: 'var(--line-strong)' }, lanes);
        svgText(lanes, (a + b) / 2, LY[0] + 15, SHORT[i][0], SHORT[i][1], { 'text-anchor': 'middle', 'font-size': N ? 9 : 11.5, fill: 'var(--ink)', 'font-weight': 600 });
        // region lane
        svgEl('rect', { x: a + 1, y: LY[3], width: b - a - 2, height: LH, rx: 6, fill: 'var(--reg-soft)', stroke: 'var(--reg)', 'stroke-opacity': .6 }, lanes);
        if (!N) svgText(lanes, (a + b) / 2, LY[3] + 15, REF[i][0], REF[i][1], { 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--reg)' });
      });
      // goal lane from chunk data
      var segs = [];
      E.chunks.forEach(function (c, i) {
        var g = c.goal, end = i + 1 < E.chunks.length ? E.chunks[i + 1].t : 998;
        if (segs.length && segs[segs.length - 1].g === g) segs[segs.length - 1].b = end; else segs.push({ g: g, a: c.t, b: end });
      });
      segs.forEach(function (s) {
        var a = xs(s.a), b = xs(s.b);
        if (s.g == null) { svgEl('rect', { x: a + 1, y: LY[2], width: b - a - 2, height: LH, rx: 6, fill: 'none', stroke: 'var(--line-strong)', 'stroke-dasharray': '4 3' }, lanes); return; }
        svgEl('rect', { x: a + 1, y: LY[2], width: b - a - 2, height: LH, rx: 6, fill: 'var(--kf-soft)', stroke: 'var(--goal)' }, lanes);
        svgText(lanes, (a + b) / 2, LY[2] + 15, N ? 't=' + s.g : 'frame at step ' + s.g, N ? 't=' + s.g : '第 ' + s.g + ' 步的画面', { 'text-anchor': 'middle', 'font-size': N ? 9.5 : 11, fill: 'var(--goal)', 'font-weight': 600 });
      });
      // progress lane: FACT changes
      var psegs = [];
      E.chunks.forEach(function (c, i) {
        var p = progress(c), key = (p.fact || '—') + (p.waiting ? '|w' : ''), end = i + 1 < E.chunks.length ? E.chunks[i + 1].t : 998;
        if (psegs.length && psegs[psegs.length - 1].key === key) psegs[psegs.length - 1].b = end; else psegs.push({ key: key, p: p, a: c.t, b: end });
      });
      psegs.forEach(function (s) {
        var a = xs(s.a), b = xs(s.b);
        svgEl('rect', { x: a + 1, y: LY[4], width: b - a - 2, height: LH, rx: 6, fill: s.p.waiting ? 'var(--gold-soft)' : 'var(--prog-soft)', stroke: s.p.waiting ? 'var(--gold)' : 'var(--prog)', 'stroke-opacity': .7 }, lanes);
        if (!N && b - a > 60) {
          var SH = { 'Cover the left block with the left cover.': ['Cover L', '盖左'], 'Cover the middle block with the middle cover.': ['Cover M', '盖中'], 'Cover the right block with the right cover.': ['Cover R', '盖右'] };
          var f = '—', fz = '—';
          if (s.p.fact) {
            var body = s.p.fact.replace('DONE: ', ''), m = body.match(/^(\d) of 3 opens$/);
            if (SH[body]) { f = 'DONE: ' + SH[body][0]; fz = '已完成：' + SH[body][1]; }
            else if (m) { f = 'DONE: ' + m[1] + ' of 3 opens'; fz = '已掀开 ' + m[1] + '/3'; }
          }
          if (s.p.waiting) { f += ' · waiting'; fz += ' · 等待'; }
          svgText(lanes, (a + b) / 2, LY[4] + 15, f, fz, { 'text-anchor': 'middle', 'font-size': 10.5, fill: 'var(--prog)', 'font-family': 'var(--mono)' });
        }
      });
      // events
      E.events.forEach(function (e) {
        var x = xs(e.t), y = LY[1] + 11, R = N ? 6 : 8;
        if (e.src === 'detector') svgEl('path', { d: 'M' + x + ' ' + (y - R) + ' L' + (x + R) + ' ' + y + ' L' + x + ' ' + (y + R) + ' L' + (x - R) + ' ' + y + ' Z', fill: 'var(--surface)', stroke: 'var(--agent)', 'stroke-width': 2 }, lanes);
        else svgEl('circle', { cx: x, cy: y, r: R - 0.5, fill: 'var(--gold)', stroke: 'var(--surface)', 'stroke-width': 1.5 }, lanes);
        var tx = svgEl('text', { x: x + R + 4, y: y + 4, 'font-size': 10.5, fill: 'var(--ok)', 'font-weight': 700 }, lanes); tx.textContent = N ? '✓' : '✓ COMMIT';
      });
      var sx = xs(998);
      svgEl('path', { d: 'M' + (sx - 7) + ' ' + (LY[1] + 11) + ' l5 5 l9 -10', fill: 'none', stroke: 'var(--ok)', 'stroke-width': 2.5 }, lanes);
      lanes.appendChild(head);
    }
    buildLanes();
    function render() {
      var ci = chunkAt(t), ch = E.chunks[ci];
      $('#ep-t').textContent = 't = ' + t;
      $('#ep-tnow').textContent = 't = ' + t + ' / 998';
      $('#ep-slider').value = t;
      front.style.backgroundPosition = spritePos(Math.min(Math.round(t / 4), E.front_frames - 1), 16, 16);
      mosaic.style.backgroundPosition = spritePos(ci, 8, 6);
      $('#ep-chunk').textContent = 'chunk @ ' + ch.t;
      $('#ep-cells').innerHTML = ch.tags.map(function (c) {
        return '<div class="cell" style="left:' + (c[1] * 10) + '%;top:' + (c[0] * 100 / 12) + '%;width:10%;height:' + (100 / 12) + '%;opacity:' + (0.25 + 0.6 * c[2]).toFixed(2) + '"></div>';
      }).join('');
      $('#ep-kf').innerHTML = kfBox('goal', ch.goal) + kfBox('ctx', ch.anchor, 'anchor') + kfBox('ctx', ch.recent, 'recent');
      var p = progress(ch);
      $('#ep-prog').innerHTML =
        '<div class="field"><span class="fk">&lt;NOW&gt;</span> ' + p.now + '</div>' +
        '<div class="field' + (p.waiting ? ' waiting' : '') + '"><span class="fk">&lt;ATTEMPT&gt;</span> ' + p.attempt + '</div>' +
        '<div class="field"><span class="fk">&lt;FACT&gt;</span> ' + (p.fact || L('(no step completed yet)', '（尚无完成的步骤）')) + '</div>';
      $('#ep-log').innerHTML = eventText(t);
      var doneEv = E.events.filter(function (e) { return e.t <= t; });
      var ts = doneEv.map(function (e) { return '<span class="tsd">' + L(SHORT[e.step][0], SHORT[e.step][1]) + ' ✓ ' + e.t + '</span>'; }).join('');
      if (t >= 990) ts += '<span class="tsd">' + L(SHORT[5][0], SHORT[5][1]) + ' ✓ 998</span>';
      else if (doneEv.length > ch.k) ts += '<span class="tsn">▸ ' + L('hand-off to ' + SHORT[ch.k + 1][0], '交接到' + SHORT[ch.k + 1][1]) + '</span>';
      else ts += '<span class="tsn">▸ ' + L(SHORT[ch.k][0], SHORT[ch.k][1]) + '</span>';
      $('#ep-ts').innerHTML = '<b>' + L('Agent · task state', 'Agent · 任务状态') + '</b>' + ts +
        '<span class="tsr">' + L('referents: left green · middle blue · right red', '指代对象：左绿 · 中蓝 · 右红') + '</span>';
      head.setAttribute('x1', xs(t)); head.setAttribute('x2', xs(t));
    }
    function setT(v) { t = Math.max(0, Math.min(T_END, Math.round(v / 4) * 4)); render(); }
    $('#ep-slider').addEventListener('input', function (e) { stopP(); setT(+e.target.value); });
    function fromEvent(ev) {
      var r = lanes.getBoundingClientRect(), cx = (ev.touches ? ev.touches[0].clientX : ev.clientX);
      var vx = (cx - r.left) / r.width * VW;
      setT((vx - X0) / (X1 - X0) * 1000);
    }
    var drag = false;
    lanes.addEventListener('pointerdown', function (ev) { drag = true; stopP(); fromEvent(ev); lanes.setPointerCapture && lanes.setPointerCapture(ev.pointerId); });
    lanes.addEventListener('pointermove', function (ev) { if (drag) fromEvent(ev); });
    window.addEventListener('pointerup', function () { drag = false; });
    var playBtn = $('#ep-play'), userStopped = false;
    var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>', ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>';
    function stopP() { playing = false; playBtn.innerHTML = ICON_PLAY; }
    function startP() { if (playing) return; if (t >= T_END) setT(0); playing = true; last = 0; playBtn.innerHTML = ICON_PAUSE; requestAnimationFrame(tick); }
    function tick(ts) {
      if (!playing) return;
      var dt = last ? Math.min((ts - last) / 1000, 0.1) : 0; last = ts;
      var nt = t + dt * 40 * speed;
      if (nt >= T_END) nt = 0;                                   // loop
      t = nt; var keep = t; setT(t); t = keep;
      requestAnimationFrame(tick);
    }
    playBtn.addEventListener('click', function () { if (playing) { userStopped = true; stopP(); } else { userStopped = false; startP(); } });
    ['#ep-slider', '#ep-lanes'].forEach(function (q) { $(q).addEventListener('pointerdown', function () { userStopped = true; }); });
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) onScreen($('#ep'), function (fromStart) {   // a manual pause stays; from t = 0 when it comes back after leaving the screen
      if (userStopped) return;
      if (fromStart) { stopP(); setT(0); }
      startP();
    }, function () { if (playing) stopP(); }, 0.4);
    $$('[data-speed]').forEach(function (b) {
      b.addEventListener('click', function () { speed = +b.dataset.speed; $$('[data-speed]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });
    });
    onNarrow(function () { buildLanes(); render(); });
    // preload sprites before first render to avoid an empty flash
    var qe = /[?&]ep=(\d+)/.exec(location.search);   // ?ep=400 opens the episode at that time step, paused (for screenshots)
    if (qe) { userStopped = true; setT(+qe[1]); } else setT(0);
  })();

  /* ---------- tables ---------- */
  function table(el, D, opts) {
    var h = '<thead>';
    if (opts.m1) {
      h += '<tr><th rowspan="2">' + L('Method', '方法') + '</th><th rowspan="2" class="avg">' + L('Avg.', '平均') + '</th><th class="grp" colspan="' + opts.m1 + '">M(1)</th><th class="grp" colspan="' + (D.cols.length - opts.m1) + '">M(n)</th></tr><tr>';
    } else {
      h += '<tr><th>' + L('Method', '方法') + '</th><th class="avg">' + L('Avg.', '平均') + '</th>';
    }
    D.cols.forEach(function (c, j) { h += '<th data-col="' + j + '"><span class="full">' + c + '</span><span class="abbr">' + ((D.abbr || [])[j] || c) + '</span></th>'; });
    h += '</tr></thead><tbody>';
    var allAvg = [];
    D.groups.forEach(function (g) { g.rows.forEach(function (r) { allAvg.push(r[1]); }); });
    var bestAvg = Math.max.apply(null, allAvg.concat([D.ours[1]]));
    D.groups.forEach(function (g) {
      if (g.en) h += '<tr class="group"><td colspan="' + (D.cols.length + 2) + '">' + L(g.en, g.zh) + '</td></tr>';
      g.rows.forEach(function (r) {
        h += '<tr><td>' + r[0] + '</td><td class="avg' + (r[1] === bestAvg ? ' best' : '') + '">' + r[1].toFixed(1) + '</td>';
        r[2].forEach(function (v, j) { h += '<td data-col="' + j + '">' + v + '</td>'; });
        h += '</tr>';
      });
    });
    var o = D.ours;
    h += '<tr class="ours"><td>' + L('AMiND (Ours)', 'AMiND（我们）') + '</td><td class="avg' + (o[1] === bestAvg ? ' best' : '') + '">' + o[1].toFixed(1) + '</td>';
    o[2].forEach(function (v, j) { h += '<td data-col="' + j + '">' + v + '</td>'; });
    h += '</tr></tbody>';
    el.innerHTML = h;
    el.addEventListener('mouseover', function (e) {
      var c = e.target.closest('[data-col]');
      $$('.colhi', el).forEach(function (x) { x.classList.remove('colhi'); });
      if (c) $$('[data-col="' + c.dataset.col + '"]', el).forEach(function (x) { x.classList.add('colhi'); });
    });
    el.addEventListener('mouseleave', function () { $$('.colhi', el).forEach(function (x) { x.classList.remove('colhi'); }); });
  }
  if ($('#tab-rm')) table($('#tab-rm'), window.RMBENCH, { m1: window.RMBENCH.m1 });
  if ($('#tab-mem') && window.ROBOTWIN_MEM) table($('#tab-mem'), window.ROBOTWIN_MEM, {});

  /* ---------- real-robot examples: eight clips that play by themselves ---------- */
  (function () {
    var G = $('#rgrid'); if (!G || !window.TRIALS) return;
    var ZH_COL = { red: '红', green: '绿', blue: '蓝' }, RATE = 3;
    G.innerHTML = window.TRIALS.map(function (t) {
      var en, zh;
      if (t.task === 'press') { var c = t.layout.replace('cards ', ''); en = 'Press · cards ' + c; zh = 'Press · 卡片 ' + c; }
      else { en = 'Cover · ' + t.layout.split(' ').join(', '); zh = 'Cover · ' + t.layout.split(' ').map(function (x) { return ZH_COL[x] || x; }).join('、'); }
      return '<figure class="rv"><video muted loop playsinline preload="none" poster="' + t.poster + '" data-src="' + t.video + '"></video><figcaption>' + L(en, zh) + '</figcaption></figure>';
    }).join('');
    var vids = $$('video', G), reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function start(v, fromStart) {
      if (!v.getAttribute('src')) v.src = v.dataset.src; else if (fromStart) { try { v.currentTime = 0; } catch (x) {} }
      v.playbackRate = RATE; var p = v.play(); if (p && p.catch) p.catch(function () {});
    }
    vids.forEach(function (v) {
      ['loadedmetadata', 'play'].forEach(function (n) { v.addEventListener(n, function () { v.playbackRate = RATE; }); });
      v.addEventListener('click', function () { if (v.paused) { v.dataset.off = ''; start(v); } else { v.dataset.off = '1'; v.pause(); } });
    });
    if (!reduce) vids.forEach(function (v) {   // a clip the reader stopped stays stopped; from its start when it comes back after leaving the screen
      onScreen(v, function (fromStart) { if (!v.dataset.off) start(v, fromStart); }, function () { v.pause(); }, 0.25);
    });
  })();

  /* ---------- BibTeX copy ---------- */
  (function () {
    var b = $('#copybib'); if (!b) return;
    b.addEventListener('click', function () {
      var txt = $('#bibtext').textContent;
      var done = function () { b.innerHTML = L('Copied', '已复制'); setTimeout(function () { b.innerHTML = L('Copy', '复制'); }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () {});
      else { var r = document.createRange(); r.selectNodeContents($('#bibtext')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    });
  })();
  /* ---------- the two closed-loop views are scaled so that each fits one screen ---------- */
  (function () {
    var NATW = (parseFloat(getComputedStyle(root).getPropertyValue('--w')) || 1000) - 48;   // the common content width (--w minus the side padding)
    var BOXES = ['#ep', '#cl-real .democard'];
    function fit() {
      BOXES.forEach(function (q) {
        var el = $(q); if (!el) return;
        if (narrow()) { el.style.zoom = ''; el.style.width = ''; return; }
        if (!el.offsetParent) return;                                   // inside the hidden tab
        el.style.zoom = 1; el.style.width = NATW + 'px';                 // laid out at the common content width
        var h = el.offsetHeight, cw = el.parentElement.clientWidth;
        var z = Math.max(0.6, Math.min(1, cw / NATW, (window.innerHeight - 110) / h));   // smaller only in a narrow or short window
        el.style.zoom = z.toFixed(3);
      });
    }
    window.FIT = fit;
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    onNarrow(fit);
  })();
})();
