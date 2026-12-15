/* Real-robot demo, driven by the third-person clip.
   - the stage (first scene): the clip with a compact panel on the wall and one timeline row;
   - the detail view (closed-loop section): the full agent state, working memory and native-KV strip.
   Data: assets/js/hero_data.js (log of trial CT16, aligned to the clip by phase; see _src/build_hero.py). */
(function () {
  'use strict';
  var H = window.HERO;
  if (!H) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var L = function (en, zh) { return '<span lang="en">' + en + '</span><span lang="zh">' + (zh == null ? en : zh) + '</span>'; };
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text2(parent, x, y, en, zh, attrs) {
    var a = { x: x, y: y }, k;
    for (k in attrs || {}) a[k] = attrs[k];
    a.lang = 'en'; el('text', a, parent).textContent = en;
    a.lang = 'zh'; el('text', a, parent).textContent = zh == null ? en : zh;
  }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function setHTML(node, html) { if (node.__h !== html) { node.innerHTML = html; node.__h = html; return true; } return false; }
  function pulse(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }

  /* ---------- time maps: compressed clip <-> original clip <-> log of the trial ---------- */
  var D = H.duration, SEG = H.segs, A = H.anchors;
  function segAt(u) { var i; for (i = SEG.length - 1; i > 0; i--) if (u >= SEG[i][3]) break; return SEG[i]; }
  function compToClip(u) { var s = segAt(clamp(u, 0, D)); return Math.min(s[0] + (u - s[3]) * s[2], s[1]); }
  function clipToComp(x) { var i; for (i = SEG.length - 1; i > 0; i--) if (x >= SEG[i][0]) break; var s = SEG[i]; return s[3] + (clamp(x, s[0], s[1]) - s[0]) / s[2]; }
  function lin(x, a, b) {
    if (x <= A[0][a]) return A[0][b];
    for (var i = 1; i < A.length; i++) if (x <= A[i][a]) return A[i - 1][b] + (x - A[i - 1][a]) / (A[i][a] - A[i - 1][a]) * (A[i][b] - A[i - 1][b]);
    return A[A.length - 1][b];
  }
  function compToLog(u) { return lin(compToClip(u), 0, 1); }
  function logToComp(t) { return clipToComp(lin(t, 1, 0)); }

  /* ---------- the trial ---------- */
  var CH = H.chunks, EV = H.events;
  var GRASP = EV.filter(function (e) { return e.kind === 'grasp'; });
  var GROUND = EV.filter(function (e) { return e.kind === 'ground'; })[0];
  var POS = [['left', '左'], ['middle', '中'], ['right', '右']], LET = ['L', 'M', 'R'];
  var COL = { red: ['red', '红', '#D6453D'], green: ['green', '绿', '#3E9B57'], blue: ['blue', '蓝', '#3F6FC6'] };
  var LIFT_COL = ['red', 'green', 'blue'];                       // the task: uncover red, then green, then blue
  var CUP = GROUND.order;                                       // cup of each lift: 0 left, 1 middle, 2 right
  var sw = function (c) { return '<i class="sw" style="background:' + COL[c][2] + '"></i>'; };
  var STEPS = [
    { en: 'Cover the left block', zh: '盖住左边的方块', s: ['Cover left', '盖左'] },
    { en: 'Cover the middle block', zh: '盖住中间的方块', s: ['Cover middle', '盖中'] },
    { en: 'Cover the right block', zh: '盖住右边的方块', s: ['Cover right', '盖右'] },
    { en: 'Open the {side} cover', zh: '掀开 {side} 盖子', lift: 0, s: ['Lift red', '掀开红'] },
    { en: 'Open the {side} cover', zh: '掀开 {side} 盖子', lift: 1, s: ['Lift green', '掀开绿'] },
    { en: 'Open the {side} cover', zh: '掀开 {side} 盖子', lift: 2, s: ['Lift blue', '掀开蓝'] }
  ];
  var STEPCOL = ['var(--step)', 'var(--step)', 'var(--step)', 'rgba(214,69,61,.22)', 'rgba(62,155,87,.22)', 'rgba(63,111,198,.22)'];
  // a chunk is current from the start of its planning (c.p), when the agent writes its memory; it arrives at c.t
  function chunkAt(t) { var c = 0; for (var i = 0; i < CH.length; i++) if (CH[i].p <= t) c = i; return c; }
  var opStart = [];
  (function () {
    for (var k = 0; k <= 6; k++) {
      var c = CH.filter(function (c) { return k < 6 ? c.op === k : c.op == null; })[0];
      opStart.push(k === 0 ? 0 : logToComp(c.p));
    }
    opStart.push(D);
  })();
  function stateAt(u) {
    var t = compToLog(u), ci = chunkAt(t), c = CH[ci];
    return {
      t: t, ci: ci, c: c, op: c.op, lift: c.op != null && c.op >= 3 ? c.op - 3 : null,
      done: GRASP.filter(function (g) { return g.t <= t; }).length, grounded: t >= GROUND.t,
      closing: GRASP.filter(function (g) { return g.t0 <= t && t < g.t; })[0]
    };
  }
  function stepTitle(s) {
    if (s.op == null) return [L('Done', '完成'), L('cups lifted in the order red, green, blue', '已按红、绿、蓝的顺序掀开')];
    if (s.lift == null) {
      var hid = H.scene.colors[LET[s.op]];
      return [L('Step ' + (s.op + 1) + ' of 6 · ' + STEPS[s.op].en, '第 ' + (s.op + 1) + ' / 6 步 · ' + STEPS[s.op].zh),
        L('this cup hides the ' + hid + ' block', '这只杯子将盖住' + COL[hid][1] + '色方块')];
    }
    var cl = LIFT_COL[s.lift];
    return [L('Step ' + (s.op + 1) + ' of 6 · Lift the cup over ' + cl, '第 ' + (s.op + 1) + ' / 6 步 · 掀开盖住' + COL[cl][1] + '色的杯子'),
      s.grounded ? L(cl + ' is under the ' + POS[CUP[s.lift]][0] + ' cup', COL[cl][1] + '色在' + POS[CUP[s.lift]][1] + '边的杯子下') : ''];
  }

  /* ---------- head-camera frames ---------- */
  var FR = H.frames, frameIdx = {};
  FR.steps.forEach(function (s, i) { frameIdx[s] = i; });
  function thumbStyle(step) {
    var i = frameIdx[step];
    return 'background-image:url(assets/hero/head_frames.webp);background-size:' + (FR.cols * 100) + '% ' + (FR.rows * 100) + '%;background-position:' +
      ((i % FR.cols) / (FR.cols - 1) * 100) + '% ' + (FR.rows > 1 ? Math.floor(i / FR.cols) / (FR.rows - 1) * 100 : 0) + '%';
  }
  function regionBox(c) {
    return c.point ? '<div class="box" style="left:' + ((c.point[0] - 16) / 320 * 100) + '%;top:' + ((c.point[1] - 16) / 240 * 100) + '%;width:10%;height:13.33%"></div>' : '';
  }

  /* ---------- a clip that drives a render function ---------- */
  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>', ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function player(v, playBtn, restartBtn, render, auto) {
    var userPaused = false, raf = 0;
    function loop() { render(v.currentTime); if (!v.paused && !v.ended) raf = requestAnimationFrame(loop); }
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    v.addEventListener('play', function () { if (playBtn) playBtn.innerHTML = ICON_PAUSE; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); });
    v.addEventListener('pause', function () { if (playBtn) playBtn.innerHTML = ICON_PLAY; render(v.currentTime); });
    ['seeked', 'timeupdate', 'loadedmetadata'].forEach(function (n) { v.addEventListener(n, function () { render(v.currentTime); }); });
    function toggle() { if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); } }
    if (playBtn) playBtn.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
    if (restartBtn) restartBtn.addEventListener('click', function () { v.currentTime = 0; userPaused = false; play(); });
    if (auto && window.AMIND_onScreen && !reduce) {   // run while on screen; a manual pause stays
      window.AMIND_onScreen(v, function (fromStart) {   // from the start when the clip comes back after leaving the screen
        if (userPaused) return;
        if (fromStart) { try { v.currentTime = 0; } catch (x) {} }
        play();
      }, function () { if (!v.paused) v.pause(); }, 0.35);
    }
    return function seek(u) { v.currentTime = clamp(u, 0, D - 0.05); render(v.currentTime); };
  }

  /* ================= the stage: clip + panel on the wall + one row ================= */
  (function stage() {
    var v = $('#hv-video'); if (!v) return;
    var exporting = document.documentElement.hasAttribute('data-stage');
    var panel = $('#hv-panel');
    $('#hv-pills').innerHTML = STEPS.map(function (s, k) { return '<span class="hp" data-k="' + k + '"></span>'; }).join('');
    // one token group of the native KV: a row of keys over a row of values (eight squares stand for the group)
    function group(id, cls) {
      var sq = ''; for (var i = 0; i < 16; i++) sq += '<i></i>';
      return '<div class="kg ' + cls + '" id="kg-' + id + '"><div class="sq">' + sq + '</div><span class="n"></span></div>';
    }
    $('#kv-p').innerHTML = group('p', 'p');
    $('#kv-t').innerHTML = group('goal', 'goal') + group('anchor', 'ctx') + group('recent', 'ctx');
    $('#kv-r').innerHTML = group('cur', 'cur');
    var dn = ''; for (var i = 0; i < 10; i++) dn += '<i' + (i < 6 ? ' class="p"' : '') + '></i>';
    $('#hv-dn').innerHTML = dn;
    var tg = ''; for (i = 0; i < 80; i++) tg += '<i></i>';
    $('#hv-tg').innerHTML = tg;
    var dots = $('#hv-dn').children, cells = $('#hv-tg').children;
    // weights of the region on the 10 x 8 head tokens: the share of each 32-pixel patch inside the 32-pixel square
    // around the logged region point (head image 320 x 240, shown to the WAM at 320 x 256), largest weight = 1
    function regionWeights(pt) {
      var w = [], m = 0, x = pt[0], y = pt[1] * 256 / 240, r, c;
      for (r = 0; r < 8; r++) for (c = 0; c < 10; c++) {
        var ox = Math.max(0, Math.min(x + 16, c * 32 + 32) - Math.max(x - 16, c * 32));
        var oy = Math.max(0, Math.min(y + 16, r * 32 + 32) - Math.max(y - 16, r * 32));
        w.push(ox * oy); m = Math.max(m, ox * oy);
      }
      return w.map(function (a) { return m ? a / m : 0; });
    }
    var lane = $('#hv-lane'), pct = function (u) { return (u / D * 100).toFixed(3) + '%'; };
    lane.innerHTML = STEPS.map(function (s, k) {
      return '<span class="seg" style="left:' + pct(opStart[k]) + ';width:' + pct(opStart[k + 1] - opStart[k]) + ';background:' + ['var(--step)', 'var(--step)', 'var(--step)', 'var(--step-r)', 'var(--step-g)', 'var(--step-b)'][k] + '">' + L(s.s[0], s.s[1]) + '</span>';
    }).join('') + GRASP.map(function (g) { return '<i class="ev" style="left:' + pct(logToComp(g.t)) + '">✓</i>'; }).join('') +
      '<i class="gr" style="left:' + pct(logToComp(GROUND.t)) + '"></i><i class="head" id="hv-head"></i>';
    var head = $('#hv-head'), last = { key: '', chunk: -1, fkey: '', hl: -1 };
    function thumb(id, page, capEn, capZh) {
      var f = $('#kf-' + id), im = f.querySelector('.im');
      if (page == null) { f.classList.add('none'); im.removeAttribute('style'); im.innerHTML = ''; setHTML(f.querySelector('figcaption'), L(capEn, capZh) + ' –'); return; }
      f.classList.remove('none'); im.setAttribute('style', thumbStyle(page)); im.innerHTML = '';
      setHTML(f.querySelector('figcaption'), L(capEn, capZh) + ' τ=' + page);
    }
    function setGroup(id, on, n, changed) {
      var g = $('#kg-' + id);
      g.classList.toggle('off', !on); g.classList.toggle('chg', !!(on && changed));
      setHTML(g.querySelector('.n'), on ? String(n) : '–');
    }
    function render(u) {
      head.style.left = pct(clamp(u, 0, D));
      var s = stateAt(u), c = s.c, t = s.t;

      // every frame: the action expert denoises the chunk (10 steps, progress read in the first 6), then the robot acts
      var tn = s.ci + 1 < CH.length ? CH[s.ci + 1].p : H.log_duration;
      var plan = t < c.t, k = plan ? clamp(1 + Math.floor((t - c.p) / c.lat * 10), 1, 10) : 10;
      var frac = plan ? 0 : clamp((t - c.t) / Math.max(tn - c.t, 1e-3), 0, 1);
      var fkey = s.ci + (plan ? 'p' + k : 'a' + Math.round(frac * 50));
      if (fkey !== last.fkey) {
        last.fkey = fkey;
        for (var i = 0; i < 10; i++) dots[i].classList.toggle('on', i < k);
        $('#hv-act').style.width = (frac * 100).toFixed(1) + '%';
        panel.classList.toggle('plan', plan);
        $('#kg-p').classList.toggle('dim', plan && k > 6);
        setHTML($('#hv-dnl'), plan ? L('denoise ' + k + '/10', '去噪 ' + k + '/10') : L('denoise 10/10', '去噪 10/10'));
      }
      var u0 = logToComp(c.p), th = (t >= c.p && t < c.p + (c.plan_s || 0.6)) || (u >= u0 && u - u0 < 0.4);
      if (th !== last.th) { last.th = th; $('#hv-loop').classList.toggle('thinking', th); panel.classList.toggle('agthink', th); }
      var hl = clamp(1 - (u - logToComp(c.p)) / 0.9, 0, 1);       // what this chunk rewrote lights up, then fades
      if (Math.abs(hl - last.hl) > 0.02 || (hl === 0 && last.hl !== 0)) { last.hl = hl; panel.style.setProperty('--hl', hl.toFixed(2)); }

      var key = [s.ci, s.done, s.grounded ? 1 : 0].join('|');
      if (key === last.key) return;
      last.key = key;
      Array.prototype.forEach.call(document.querySelectorAll('#hv-pills .hp'), function (p, k) {
        var isDone = k < s.done, isCur = !isDone && s.op === k;
        p.className = 'hp' + (isDone ? ' done' : isCur ? ' cur' : '');
        var txt;
        if (STEPS[k].lift == null) txt = L('Cover ' + LET[k], '盖' + POS[k][1]);
        else { var cup = CUP[STEPS[k].lift]; txt = sw(LIFT_COL[STEPS[k].lift]) + (s.grounded ? L('→ ' + LET[cup], '→ ' + POS[cup][1]) : '→ ?'); }
        setHTML(p, (isDone ? '<b>✓</b>' : '') + txt);
      });
      var ti = stepTitle(s);
      setHTML($('#hv-now'), '<b>' + ti[0] + '</b><small>' + ti[1] + '</small>');
      var cl3 = GROUND.colours;
      setHTML($('#hv-ref'), s.grounded
        ? L('colours, read in frame 0: L ' + sw(cl3.left) + ' M ' + sw(cl3.middle) + ' R ' + sw(cl3.right),
            '颜色（读自第 0 帧）：左 ' + sw(cl3.left) + ' 中 ' + sw(cl3.middle) + ' 右 ' + sw(cl3.right))
        : L('colours: not read yet, {side} = ?', '颜色：尚未读取，{side} = ?'));

      if (s.ci !== last.chunk) {
        var pg = c.pages, p = s.ci > 0 ? CH[s.ci - 1] : null;
        var diff = function (k) { return !p || !p.pages[k] || !pg[k] || p.pages[k][0] !== pg[k][0]; };
        var n = 120 + 16 + 120 * ['goal', 'anchor', 'recent'].filter(function (k) { return pg[k]; }).length;
        setHTML($('#hv-count'), n + L(' tokens / layer', ' token / 层'));
        setHTML($('#hv-prog'), '<span class="fk">&lt;NOW&gt;</span> ' + c.now.replace(/^NOW: /, ''));
        // the agent's calls in this chunk: ① reads the colours (once, when the first lift needs them) and writes them
        // into its task state; ② names the keyframes, which go into the native KV. A gripper event is counted by a rule.
        var nxt = s.ci + 1 < CH.length ? CH[s.ci + 1].p : Infinity, kv = function (k) { return pg[k] ? pg[k][0] : 'null'; }, ans = '';
        var gnow = GROUND.t >= c.p && GROUND.t < nxt;
        setHTML($('#hv-q'), gnow
          ? L('<small>reads the table + frame 0</small>① What colour is the block at each place?', '<small>读任务状态 + 第 0 帧</small>① 每个位置的方块是什么颜色？')
          : L('<small>reads the table</small>② Which past frames does this step need?', '<small>读任务状态</small>② 这一步需要哪些过去帧？'));
        $('#hv-loop').classList.toggle('writes', gnow);
        if (gnow) ans += '<div><b>①</b> {"left": "' + GROUND.colours.left + '", "middle": "' + GROUND.colours.middle + '", "right": "' + GROUND.colours.right + '"}<span class="to">' + L('→ task state', '→ 任务状态') + '</span></div>';
        ans += '<div><b>②</b> {"goal": ' + kv('goal') + ', "anchor": ' + kv('anchor') + ', "recent": ' + kv('recent') + '}<span class="to">' + L('→ native KV ↓', '→ 原生 KV ↓') + '</span></div>';
        GRASP.forEach(function (g) { if (g.t >= c.p && g.t < nxt) ans += '<div class="rule"><b>✓</b>' + L('gripper event (rule): ' + STEPS[g.op].s[0] + ' counted', '夹爪事件（规则）：' + STEPS[g.op].s[1] + ' 计数') + '<span class="to">' + L('→ task state', '→ 任务状态') + '</span></div>'; });
        if (setHTML($('#hv-ans'), ans)) pulse($('#hv-ans'), 'new');
        thumb('goal', pg.goal ? pg.goal[0] : null, 'goal', '目标帧');
        thumb('anchor', pg.anchor ? pg.anchor[0] : null, 'ctx', '上下文');
        thumb('recent', pg.recent ? pg.recent[0] : null, 'ctx', '上下文');
        var cu = $('#kf-cur'), ci = cu.querySelector('.im');
        ci.setAttribute('style', thumbStyle(c.step)); ci.innerHTML = regionBox(c);
        setHTML(cu.querySelector('figcaption'), c.point ? L('now + region', '当前帧 + 区域') : L('now', '当前帧'));
        var w = c.point ? regionWeights(c.point) : null;
        for (var j = 0; j < 80; j++) cells[j].style.background = w && w[j] > 0.02 ? 'rgba(228,108,10,' + (0.25 + 0.75 * w[j]).toFixed(2) + ')' : '';
        setGroup('p', true, 16, !p || p.now !== c.now);
        setGroup('goal', !!pg.goal, 120, diff('goal'));
        setGroup('anchor', !!pg.anchor, 120, diff('anchor'));
        setGroup('recent', !!pg.recent, 120, diff('recent'));
        setGroup('cur', true, 120, !p || !p.point || !c.point || p.point[0] !== c.point[0] || p.point[1] !== c.point[1]);
        $('#kg-cur').classList.toggle('reg', !!c.point);
        last.chunk = s.ci;
      }
    }
    var seek = player(v, $('#hv-play'), null, render, !exporting);
    var qh = /[?&]heroat=([\d.]+)/.exec(location.search);   // ?heroat=40 shows the stage at 40 s of the clip, paused (for screenshots)
    if (qh) { v.play = function () { return Promise.resolve(); }; v.pause(); v.currentTime = +qh[1]; setTimeout(function () { v.pause(); render(+qh[1]); }, 50); }
    function fromEvent(ev) { var r = lane.getBoundingClientRect(); return (ev.clientX - r.left) / r.width * D; }
    var drag = false;
    lane.addEventListener('pointerdown', function (ev) { drag = true; seek(fromEvent(ev)); });
    lane.addEventListener('pointermove', function (ev) { if (drag && ev.buttons) seek(fromEvent(ev)); });
    window.addEventListener('pointerup', function () { drag = false; });
    render(0);
    // used by the export script: seek, then resolve once the frame is on screen
    window.STAGE = { duration: D, seek: function (u) {
      return new Promise(function (res) {
        var done = false, fin = function () { if (done) return; done = true; render(v.currentTime); requestAnimationFrame(function () { requestAnimationFrame(res); }); };
        if (Math.abs(v.currentTime - u) < 1e-4) { fin(); return; }
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(fin); else v.addEventListener('seeked', fin, { once: true });
        setTimeout(fin, 1500);
        v.pause(); v.currentTime = clamp(u, 0, D - 0.02);
      });
    } };
  })();

  /* ================= the detail view (closed-loop section) ================= */
  (function detail() {
    var v = $('#demo-video'); if (!v) return;
    $('#demo-steps').innerHTML = STEPS.map(function (s, k) {
      return '<li data-op="' + k + '"><span class="n">' + (k + 1) + '</span><span class="t">' + L(s.en, s.zh) + '<span class="slotwrap"></span></span><span class="st"></span></li>';
    }).join('');
    $('#demo-feed').innerHTML =
      '<div class="ln" id="df-ground"><span class="k">' + L('① Grounding', '① 落实') + '</span><span class="b"></span></div>' +
      '<div class="ln" id="df-kf"><span class="k">' + L('② Keyframes', '② 关键帧') + '</span><span class="b"></span></div>' +
      '<div class="ln" id="df-ev"><span class="k">' + L('Event', '事件') + '</span><span class="b"></span></div>';
    function col(id, cls, capEn, capZh) {
      return '<div class="dcol ' + cls + '" id="dc-' + id + '"><div class="dcap"><span>' + L(capEn, capZh) + '</span><span class="r"></span></div>' +
        '<div class="dthumb"></div><div class="dwhy"></div><div class="dkv"></div></div>';
    }
    $('#demo-strip').innerHTML =
      col('goal', 'goal', '② Goal frame', '② 目标帧') + col('anchor', 'ctx', '② Context', '② 上下文帧') + col('recent', 'ctx', '② Context', '② 上下文帧') +
      col('cur', 'cur', '⑥ Now + region', '⑥ 当前帧 + 区域') +
      '<div class="dcol prog" id="dc-prog"><div class="dcap"><span>' + L('⑦ Progress', '⑦ 进度') + '</span><span class="r">text</span></div><div class="dprogbox"></div><div class="dkv"></div></div>' +
      '<div class="dcol"><div class="dae"><div class="t">' + L('Action expert', '动作专家') + '</div><div class="toks"><i>a</i><i>a</i><i>a</i></div><div class="n" id="dae-n"></div><div class="s">' +
      L('⑧ tokens per layer, read by the 32 action tokens', '⑧ 每层 token 数，由 32 个动作 token 读取') + '</div></div></div>';

    var mqN = window.matchMedia ? window.matchMedia('(max-width:760px)') : null;
    var lanes = $('#demo-lanes'), VW = 1200, X0 = 104, X1 = 1192;
    var xs = function (u) { return X0 + (X1 - X0) * u / D; };
    var LY = [6, 36, 66], LH = 22;
    var head = el('line', { y1: 2, y2: 92, stroke: 'var(--gold)', 'stroke-width': 2.4 }, null);
    function buildLanes() {
    var N = !!(mqN && mqN.matches);
    VW = N ? 420 : 1200; X0 = N ? 52 : 104; X1 = VW - 8;
    while (lanes.firstChild) lanes.removeChild(lanes.firstChild);
    lanes.setAttribute('viewBox', '0 0 ' + VW + ' 94');
    [['Step', '步骤'], [N ? 'Gripper' : 'Gripper events', N ? '夹爪' : '夹爪事件'], [N ? 'Goal' : 'Goal frame', '目标帧']].forEach(function (n, i) {
      text2(lanes, N ? 2 : 4, LY[i] + 15, n[0], n[1], { 'font-size': N ? 10 : 11.5, 'font-weight': 600, fill: 'var(--muted)' });
    });
    STEPS.forEach(function (s, k) {
      var a = xs(opStart[k]), b = xs(opStart[k + 1]);
      el('rect', { x: a + 1, y: LY[0], width: b - a - 2, height: LH, rx: 6, fill: STEPCOL[k], stroke: 'var(--line-strong)' }, lanes);
      text2(lanes, (a + b) / 2, LY[0] + 15, N ? s.s[0].replace('left', 'L').replace('middle', 'M').replace('right', 'R') : s.s[0], s.s[1], { 'text-anchor': 'middle', 'font-size': N ? 9 : 11.5, 'font-weight': 600, fill: 'var(--ink)', 'pointer-events': 'none' });
    });
    el('rect', { x: xs(opStart[6]) + 1, y: LY[0], width: xs(D) - xs(opStart[6]) - 2, height: LH, rx: 6, fill: 'none', stroke: 'var(--line-strong)', 'stroke-dasharray': '4 3' }, lanes);
    CH.forEach(function (c) { var x = xs(logToComp(c.p)); el('line', { x1: x, x2: x, y1: LY[1] + LH - 5, y2: LY[1] + LH, stroke: 'var(--agent)', 'stroke-width': 1.4, opacity: .7 }, lanes); });
    GRASP.forEach(function (g) {
      var a = xs(logToComp(g.t0)), b = xs(logToComp(g.t)), y = LY[1] + 9;
      el('line', { x1: a, x2: b, y1: y, y2: y, stroke: 'var(--ink-2)', 'stroke-width': N ? 4 : 6, 'stroke-linecap': 'round' }, lanes);
      el('path', { d: N ? 'M' + (b + 4) + ' ' + y + ' l3 3 l5 -7' : 'M' + (b + 7) + ' ' + y + ' l4 4 l7 -9', fill: 'none', stroke: 'var(--ok)', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, lanes);
      if (!N) text2(lanes, a - 6, y + 3.5, g.arm === 'left' ? 'L' : 'R', g.arm === 'left' ? '左' : '右', { 'text-anchor': 'end', 'font-size': 9.5, 'font-weight': 600, fill: 'var(--muted)' });
    });
    var gx = xs(logToComp(GROUND.t)), gy = LY[1] + 9;
    el('path', { d: 'M' + gx + ' ' + (gy - 7) + ' l7 7 l-7 7 l-7 -7 Z', fill: 'var(--agent)', stroke: 'var(--surface)', 'stroke-width': 1.5 }, lanes);
    if (!N) text2(lanes, gx + 11, gy + 3.5, 'agent reads colours', 'agent 读颜色', { 'font-size': 10, 'font-weight': 600, fill: 'var(--agent)' });
    var segs = [];
    CH.forEach(function (c, i) {
      var g = c.pages.goal ? c.pages.goal[0] : null, a = logToComp(c.p), b = i + 1 < CH.length ? logToComp(CH[i + 1].p) : D;
      if (segs.length && segs[segs.length - 1].g === g) segs[segs.length - 1].b = b; else segs.push({ g: g, a: i === 0 ? 0 : a, b: b, op: c.op });
    });
    segs.forEach(function (s) {
      var a = xs(s.a), b = xs(s.b);
      if (s.g == null) { el('rect', { x: a + 1, y: LY[2], width: Math.max(b - a - 2, 1), height: LH, rx: 6, fill: 'none', stroke: 'var(--line-strong)', 'stroke-dasharray': '4 3' }, lanes); return; }
      el('rect', { x: a + 1, y: LY[2], width: b - a - 2, height: LH, rx: 6, fill: 'var(--kf-soft)', stroke: 'var(--goal)' }, lanes);
      var en = s.g === 0 ? 'first frame' : 'τ=' + s.g + ' · ' + POS[CUP[s.op - 3]][0] + ' cup';
      var zh = s.g === 0 ? '第一帧' : 'τ=' + s.g + ' · ' + POS[CUP[s.op - 3]][1] + '杯';
      if ((N || b - a < 96) && s.g !== 0) { en = 'τ=' + s.g; zh = en; }
      text2(lanes, (a + b) / 2, LY[2] + 15, en, zh, { 'text-anchor': 'middle', 'font-size': N ? 9.5 : 10.5, 'font-weight': 600, fill: 'var(--goal)' });
    });
    lanes.appendChild(head);
    }
    buildLanes();
    if (mqN && mqN.addEventListener) mqN.addEventListener('change', buildLanes);

    var last = { chunk: -1, key: '' }, prev = null;
    function frameCol(id, page, whyEn, whyZh, kvEn, kvZh, changed) {
      var c = $('#dc-' + id), th = c.querySelector('.dthumb'), kv = c.querySelector('.dkv');
      if (!page) {
        th.className = 'dthumb none'; th.removeAttribute('style'); setHTML(th, L('empty slot', '空槽位'));
        setHTML(c.querySelector('.dcap .r'), '–'); setHTML(c.querySelector('.dwhy'), ''); kv.className = 'dkv off'; setHTML(kv, L('0 tokens', '0 个 token'));
        return;
      }
      th.className = 'dthumb'; th.setAttribute('style', thumbStyle(page[0])); if (th.__h) { th.innerHTML = ''; th.__h = ''; }
      setHTML(c.querySelector('.dcap .r'), 'τ=' + page[0]);
      setHTML(c.querySelector('.dwhy'), L(whyEn, whyZh));
      kv.className = 'dkv'; setHTML(kv, L(kvEn, kvZh));
      if (changed) { pulse(th, 'flash'); pulse(kv, 'flash'); }
    }
    function render(u) {
      var s = stateAt(u), c = s.c, ci = s.ci, done = s.done, grounded = s.grounded, closing = s.closing, op = s.op, lift = s.lift;
      head.setAttribute('x1', xs(u)); head.setAttribute('x2', xs(u));
      var key = [ci, done, grounded ? 1 : 0, closing ? 1 : 0].join('|');
      if (key === last.key) return;
      last.key = key;
      var ti = stepTitle(s);
      setHTML($('#demo-step'), ti[0] + '<small>' + ti[1] + '</small>');
      setHTML($('#demo-clock'), 'CT16 · chunk ' + (ci + 1) + '/' + CH.length + ' · t = ' + c.t.toFixed(1) + ' s');
      Array.prototype.forEach.call(document.querySelectorAll('#demo-steps li'), function (li, k) {
        var isDone = k < done, isCur = !isDone && op === k;
        li.className = isDone ? 'done' : isCur ? 'cur' : '';
        var g = GRASP[k], st = '';
        if (isDone) st = L('✓ event · moved ' + g.moved.toFixed(2) + ' m', '✓ 事件 · 移动 ' + g.moved.toFixed(2) + ' m');
        else if (isCur) st = closing ? L('gripper closed…', '夹爪已闭合…') : L('executing', '执行中');
        setHTML(li.querySelector('.st'), st);
        if (STEPS[k].lift != null) {
          var cl = LIFT_COL[STEPS[k].lift], cup = CUP[STEPS[k].lift];
          setHTML(li.querySelector('.slotwrap'), grounded
            ? '<span class="slot">' + sw(cl) + L('{side} = ' + POS[cup][0], '{side} = ' + POS[cup][1]) + '</span>'
            : '<span class="slot open">{side} = ?</span>');
        }
      });
      var gl = $('#df-ground'), cols = GROUND.colours;
      var gHtml = grounded
        ? L('Agent reads the first head frame: left ' + sw(cols.left) + cols.left + ' · middle ' + sw(cols.middle) + cols.middle + ' · right ' + sw(cols.right) + cols.right + '. Lifting order: ' + CUP.map(function (i) { return POS[i][0]; }).join(', ') + ' (' + GROUND.s.toFixed(2) + ' s).',
            'Agent 读第一帧头部画面：左 ' + sw(cols.left) + COL[cols.left][1] + ' · 中 ' + sw(cols.middle) + COL[cols.middle][1] + ' · 右 ' + sw(cols.right) + COL[cols.right][1] + '。掀开顺序：' + CUP.map(function (i) { return POS[i][1]; }).join('、') + '（' + GROUND.s.toFixed(2) + ' s）。')
        : L('{side} is not grounded yet. The agent reads the colours when the first lift needs them.', '{side} 还没有落地：到第一次掀开需要时，agent 才去读颜色。');
      if (setHTML(gl.querySelector('.b'), gHtml) && grounded && prev && !prev.grounded) pulse(gl, 'new');
      var pg = c.pages, kfHtml;
      if (!pg.goal && !pg.anchor && !pg.recent) kfHtml = ci === 0 ? L('First chunk: there is no past frame to recall yet, so the keyframe slots stay empty.', '第一个动作块：还没有可调回的过去帧，关键帧槽位留空。') : L('The task is finished: the agent names no keyframe, and the slots stay empty.', '任务已完成：agent 不再指定关键帧，槽位留空。');
      else kfHtml = L('Agent names the keyframes of this chunk: ' + ['goal', 'anchor', 'recent'].filter(function (k) { return pg[k]; }).map(function (k) { return k + ' τ=' + pg[k][0]; }).join(' · ') + (c.plan_s ? ' (' + c.plan_s.toFixed(2) + ' s)' : '') + '.',
        'Agent 为这个动作块指定关键帧：' + [['goal', '目标'], ['anchor', '锚点'], ['recent', '最近']].filter(function (k) { return pg[k[0]]; }).map(function (k) { return k[1] + ' τ=' + pg[k[0]][0]; }).join(' · ') + (c.plan_s ? '（' + c.plan_s.toFixed(2) + ' s）' : '') + '。');
      setHTML($('#df-kf .b'), kfHtml);
      var lg = done ? GRASP[done - 1] : null, evHtml;
      if (closing) evHtml = L('The ' + closing.arm + ' gripper has closed on a cup. It counts as an event once it has moved at least 8 cm and opened again.', (closing.arm === 'left' ? '左' : '右') + '夹爪已合上杯子。移动至少 8 cm 并再次张开后，才算一个事件。');
      else if (lg) evHtml = L('The ' + lg.arm + ' gripper closed, moved ' + lg.moved.toFixed(2) + ' m and opened: step ' + (lg.op + 1) + ' is counted in the task state.', (lg.arm === 'left' ? '左' : '右') + '夹爪闭合、移动 ' + lg.moved.toFixed(2) + ' m 后张开：第 ' + (lg.op + 1) + ' 步计入任务状态。');
      else evHtml = L('No event yet.', '还没有事件。');
      if (setHTML($('#df-ev .b'), evHtml) && prev && done > prev.done) pulse($('#df-ev'), 'new');

      if (ci !== last.chunk) {
        var p = last.chunk >= 0 ? CH[last.chunk] : null, same = function (k) { return p && p.pages[k] && pg[k] && p.pages[k][0] === pg[k][0]; };
        var cupOf = lift != null ? CUP[lift] : null;
        frameCol('goal', pg.goal,
          pg.goal && pg.goal[0] === 0 ? 'The first frame of the trial.' : 'While covering: the gripper closes on the ' + (cupOf != null ? POS[cupOf][0] : '') + ' cup, in front of the ' + (lift != null ? LIFT_COL[lift] : '') + ' block.',
          pg.goal && pg.goal[0] === 0 ? '这次试验的第一帧。' : '盖杯时：夹爪合上' + (cupOf != null ? POS[cupOf][1] : '') + '边的杯子，杯子正对着' + (lift != null ? COL[LIFT_COL[lift]][1] : '') + '色方块。',
          '<b>120 tokens</b><br>③ ④ ⑤ + E<sub>goal</sub>', '<b>120 个 token</b><br>③ ④ ⑤ + E<sub>goal</sub>', !same('goal'));
        frameCol('anchor', pg.anchor, 'The last pick-up or put-down.', '最近一次拿起或放下。',
          '<b>120 tokens</b><br>③ ④ ⑤ + E<sub>context</sub>', '<b>120 个 token</b><br>③ ④ ⑤ + E<sub>context</sub>', !same('anchor'));
        frameCol('recent', pg.recent, 'One chunk ago.', '一个动作块之前。',
          '<b>120 tokens</b><br>③ ④ ⑤ + E<sub>context</sub>', '<b>120 个 token</b><br>③ ④ ⑤ + E<sub>context</sub>', !same('recent'));
        var cur = $('#dc-cur'), th = cur.querySelector('.dthumb');
        th.setAttribute('style', thumbStyle(c.step)); th.innerHTML = regionBox(c);
        setHTML(cur.querySelector('.dcap .r'), 't=' + c.step);
        setHTML(cur.querySelector('.dwhy'), !c.point ? L('No region.', '没有区域。') : lift == null
          ? L('Head view. The region marks the cup to move.', '头部视角。区域标出要移动的杯子。')
          : L('Head view. The region lies on the ' + LIFT_COL[lift] + ' block under its cup, located by colour in the first frame.', '头部视角。区域落在杯子下面的' + COL[LIFT_COL[lift]][1] + '色方块上，位置由第一帧按颜色定出。'));
        var ckv = cur.querySelector('.dkv');
        setHTML(ckv, c.point ? L('<b>120 tokens</b><br>⑥ region marked in the square', '<b>120 个 token</b><br>⑥ 方框内标出区域')
          : L('<b>120 tokens</b><br>⑥ no region', '<b>120 个 token</b><br>⑥ 没有区域'));
        if (!p || !p.point || !c.point || p.point[0] !== c.point[0] || p.point[1] !== c.point[1]) pulse(ckv, 'flash');
        var pb = $('#dc-prog .dprogbox');
        var changed = setHTML(pb, '<div class="field"><span class="fk">&lt;NOW&gt;</span> ' + c.now + '</div><div class="field"><span class="fk">&lt;ATTEMPT&gt;</span> ' + c.attempt +
          '</div><div class="field"><span class="fk">&lt;FACT&gt;</span> ' + (c.done || L('(no step completed yet)', '（尚无完成的步骤）')) + '</div>');
        var pkv = $('#dc-prog .dkv');
        setHTML(pkv, L('<b>16 tokens</b> · ⑦ looked up · read in denoising steps 1–6', '<b>16 个 token</b> · ⑦ 查表得到 · 去噪前 6 步读取'));
        if (changed) { pulse(pb, 'flash'); pulse(pkv, 'flash'); }
        var n = 120 + 16 + 120 * ['goal', 'anchor', 'recent'].filter(function (k) { return pg[k]; }).length;
        $('#dae-n').textContent = n;
        setHTML($('#demo-count'), n + ' tokens / layer');
        last.chunk = ci;
      }
      prev = { done: done, grounded: grounded };
    }
    var seek = player(v, $('#demo-play'), $('#demo-restart'), render, true);
    function fromEvent(ev) { var r = lanes.getBoundingClientRect(); return ((ev.clientX - r.left) / r.width * VW - X0) / (X1 - X0) * D; }
    var drag = false;
    lanes.addEventListener('pointerdown', function (ev) { drag = true; seek(fromEvent(ev)); });
    lanes.addEventListener('pointermove', function (ev) { if (drag && ev.buttons) seek(fromEvent(ev)); });
    window.addEventListener('pointerup', function () { drag = false; });
    window.HERO_SEEK = seek;   // used by the page tests
    render(0);
  })();

  /* ---------- tabs of the closed-loop section ---------- */
  (function tabs() {
    var bar = $('#cl-tabs'); if (!bar) return;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cl]'); if (!b) return;
      Array.prototype.forEach.call(bar.querySelectorAll('[data-cl]'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); });
      ['real', 'sim'].forEach(function (k) { var p = $('#cl-' + k); if (p) p.hidden = k !== b.dataset.cl; });
      var dv = $('#demo-video'); if (dv && b.dataset.cl !== 'real') dv.pause();
      if (window.FIT) window.FIT();
    });
    var q = /[?&]cl=(real|sim)/.exec(location.search);   // ?cl=real opens that tab (for screenshots)
    if (q) { var qb = bar.querySelector('[data-cl="' + q[1] + '"]'); if (qb) qb.click(); }
    Array.prototype.forEach.call(document.querySelectorAll('[data-open-cl]'), function (a) {
      a.addEventListener('click', function () { var b = bar.querySelector('[data-cl="' + a.getAttribute('data-open-cl') + '"]'); if (b) b.click(); });
    });
  })();
})();
