/* Figure B: the real-robot Cover trial CT16, chunk by chunk (data: window.HERO from hero_data.js).
   Top: the timeline (camera stream with the recalled frames marked, the agent's task state, and the KV size per layer
   against keeping every chunk and against no memory).
   Bottom: how the native KV of the chunk is built, slot by slot (goal, anchor, recent, now, progress), in four rows
   (the last one, the KV itself, sits in a dashed box with its three parts: keyframes, current frame, progress):
   what the agent decided for the slot, the frame, the write operations, and the tokens of one layer. Each operation
   has a number, ① to ⑧, shared by the chips in the figure and by the list below it. Where something happens, the
   operations play one by one and light up in both; hovering an item of the list shows its step.
   The agent's answers, the events and the progress texts are those of the log; the writes follow the appendix of the
   paper. ?stream=N opens chunk N, paused (for screenshots and slides). */
(function () {
  'use strict';
  var H = window.HERO, tl = document.getElementById('strm-svg'), kvs = document.getElementById('strm-kv');
  var opsD = document.getElementById('strm-ops-d'), opsW = document.getElementById('strm-ops-w');
  if (!H || !tl || !kvs || !opsD || !opsW) return;
  var NS = 'http://www.w3.org/2000/svg';
  var CH = H.chunks, FR = H.frames, fidx = {};
  FR.steps.forEach(function (s, i) { fidx[s] = i; });
  var X0 = 182, X1 = 975, SMAX = 652;
  var xs = function (s) { return X0 + s / SMAX * (X1 - X0); };
  var FAST = 900, OP_MS = 1100, HOLD_KEY = 2200, HOLD_END = 4000;

  function el(tag, a, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in a) e.setAttribute(k, a[k]);
    parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, en, zh, cls, anchor) {   // one <text> per language; returns a setter that also exposes both
    var t = {};
    ['en', 'zh'].forEach(function (l) {
      var a = { x: x, y: y, lang: l }; if (cls) a['class'] = cls; if (anchor) a['text-anchor'] = anchor;
      t[l] = el('text', a, parent); t[l].textContent = l === 'en' ? en : (zh == null ? en : zh);
    });
    var set = function (en2, zh2) { t.en.textContent = en2; t.zh.textContent = zh2 == null ? en2 : zh2; };
    set.en = t.en; set.zh = t.zh;
    return set;
  }
  function frame(parent, x, y, w, h) {   // a crop of the head-camera sprite
    var g = el('g', {}, parent);
    var s = el('svg', { x: x, y: y, width: w, height: h, preserveAspectRatio: 'none', viewBox: '0 0 240 180' }, g);
    el('image', { href: 'assets/hero/head_frames.webp', width: FR.cols * 240, height: FR.rows * 180 }, s);
    el('rect', { x: x, y: y, width: w, height: h, rx: 3, 'class': 'frm' }, g);
    return {
      g: g, set: function (step) {
        var i = fidx[step]; if (i == null) return;
        s.setAttribute('viewBox', (i % FR.cols) * 240 + ' ' + Math.floor(i / FR.cols) * 180 + ' 240 180');
      }
    };
  }
  var fmt = function (n) { return n.toLocaleString('en-US'); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var LS = function (en, zh) { return '<span lang="en">' + en + '</span><span lang="zh">' + (zh == null ? en : zh) + '</span>'; };
  var minus = function (v) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(2); };

  /* ---------- derived data ---------- */
  var ROLES = ['goal', 'anchor', 'recent'];
  var KV = CH.map(function (c) { var n = 136; ROLES.forEach(function (r) { if (c.pages[r]) n += 120; }); return n; });
  var FULL = CH.map(function (c, i) { return 120 * (i + 1); });
  var OPS = [['Cover L', '盖左'], ['Cover M', '盖中'], ['Cover R', '盖右'], ['Lift red', '掀开红'], ['Lift green', '掀开绿'], ['Lift blue', '掀开蓝']];
  var STEPTXT = [['cover the left block', '盖住左边的方块'], ['cover the middle block', '盖住中间的方块'], ['cover the right block', '盖住右边的方块'],
    ['lift the cup over red', '掀开盖住红色的杯子'], ['lift the cup over green', '掀开盖住绿色的杯子'], ['lift the cup over blue', '掀开盖住蓝色的杯子']];
  var SIDE = ['left', 'middle', 'right'], SIDE_ZH = ['左', '中', '右'], COLOR = ['red', 'green', 'blue'], COLOR_ZH = ['红', '绿', '蓝'];
  var opStart = [], opEnd = [];
  CH.forEach(function (c) { if (c.op != null && opStart[c.op] == null) opStart[c.op] = c.step; });
  var holdStep = CH.filter(function (c) { return c.op == null; })[0].step;
  for (var k = 0; k < 6; k++) opEnd[k] = k < 5 ? opStart[k + 1] : holdStep;
  var t2s = function (t) {
    for (var i = 1; i < CH.length; i++) if (CH[i].t >= t) { var a = CH[i - 1], b = CH[i]; return a.step + (t - a.t) / (b.t - a.t) * (b.step - a.step); }
    return CH[CH.length - 1].step;
  };
  var ground = H.events.filter(function (e) { return e.kind === 'ground'; })[0];
  var GROUND_STEP = ground ? t2s(ground.t) : 287;
  var ORDER = ground ? ground.order : [2, 0, 1];   // the side under red, green, blue
  var EV = CH.map(function (c, i) {
    var lo = i ? CH[i - 1].t : -1e9;
    return H.events.filter(function (e) { return e.t > lo && e.t <= c.t; });
  });
  // keyframe slots in display order: goal, then the two context frames by time; empty slots keep the role they would have
  function slotsOf(i) {
    var c = CH[i], ctx = ['anchor', 'recent'].filter(function (r) { return c.pages[r]; })
      .map(function (r) { return { tau: c.pages[r][0], age: c.pages[r][1], role: r }; }).sort(function (a, b) { return a.tau - b.tau; });
    var missing = ['anchor', 'recent'].filter(function (r) { return !c.pages[r]; });
    var out = [c.pages.goal ? { tau: c.pages.goal[0], age: c.pages.goal[1], role: 'goal' } : { tau: null, role: 'goal' }];
    for (var j = 0; j < 2; j++) out.push(ctx[j] || { tau: null, role: missing.shift() });
    return out;
  }
  var SLOTS = CH.map(function (c, i) { return slotsOf(i); });
  var TAUS = CH.map(function (c) { var s = {}; ROLES.forEach(function (r) { if (c.pages[r]) s[c.pages[r][0]] = 1; }); return s; });
  var isNew = function (i, tau) { return !(i && TAUS[i - 1][tau]); };   // not carried over from the previous chunk
  // the operations of a chunk, in the order of their numbers
  var OPN = { ground: '①', name: '②', encode: '③', rotate: '④', role: '⑤', now: '⑥', prog: '⑦', read: '⑧' };
  var OPLIST = CH.map(function (c, i) {
    var kf = SLOTS[i].filter(function (s) { return s.tau != null; }), anyNew = kf.some(function (s) { return isNew(i, s.tau); });
    var o = [];
    if (EV[i].some(function (e) { return e.kind === 'ground'; })) o.push('ground');
    o.push('name');
    if (anyNew) o.push('encode');
    if (kf.length) o.push('rotate');
    if (anyNew) o.push('role');
    o.push('now', 'prog', 'read');
    return o;
  });
  var progOf = function (c) { return [c.now, c.attempt, c.done || ''].join('|'); };
  var KEY = CH.map(function (c, i) {
    return i === 0 || i === CH.length - 1 || EV[i].length > 0 || OPLIST[i].indexOf('encode') >= 0 && SLOTS[i][0].tau !== (i ? SLOTS[i - 1][0].tau : null) ||
      progOf(c) !== (i ? progOf(CH[i - 1]) : '');
  });
  // region weights w_i on the 10 x 8 head tokens: a 32-pixel square around the referent, as a fraction of each patch,
  // normalized to a maximum of one (Eq. 7); on the robot, the region lies in the head view only
  function regionW(pt) {
    if (!pt) return null;
    var x0 = pt[0] - 16, x1 = pt[0] + 16, y0 = pt[1] - 16, y1 = pt[1] + 16, w = [], m = 0;
    for (var r = 0; r < 8; r++) for (var c = 0; c < 10; c++) {
      var ox = Math.max(0, Math.min(x1, (c + 1) * 32) - Math.max(x0, c * 32));
      var oy = Math.max(0, Math.min(y1, (r + 1) * 30) - Math.max(y0, r * 30));
      var a = ox * oy / (32 * 30); w.push(a); if (a > m) m = a;
    }
    return w.map(function (a) { return m ? a / m : 0; });
  }
  // schematic marks in the wrist view of the arm that works on the cup (left arm for the left cup, right arm otherwise):
  // the method projects the region into the wrist views too; the robot of this trial marked the head view only
  function wristW(c) {
    var w = []; for (var q = 0; q < 40; q++) w.push(0);
    if (c.cover == null) return w;
    var c0 = c.cover === 0 ? 2 : 7, pat = [[1, 0.6], [0.6, 0.35]];
    for (var r = 0; r < 2; r++) for (var k = 0; k < 2; k++) w[(1 + r) * 10 + c0 + k] = pat[r][k];
    return w;
  }
  var REGW = CH.map(function (c) { var hw = regionW(c.point); return hw ? hw.concat(wristW(c)) : null; });   // 80 head + 40 wrist tokens
  function regionName(c) {
    if (c.op == null) return ['none', '无'];
    var LMR = ['L', 'M', 'R'];
    if (c.op < 3) return [LMR[c.op] + ' cup', SIDE_ZH[c.op] + '边杯子'];
    var side = ORDER[c.op - 3];
    return [LMR[side] + ' block', SIDE_ZH[side] + '边方块'];
  }
  // the position embedding of a keyframe's time (in the paper, keys rotated by delta = (tau - t) / 16 latent frames); drawn as tilted squares, more tilted the further back
  var tilt = function (delta) { return -Math.min(40, Math.abs(delta) * 12); };

  /* ---------- timeline ---------- */
  var L = el('g', {}, tl);
  function rowLabel(y, en, zh, sEn, sZh, s2En, s2Zh) {
    text(L, 20, y, en, zh, 't-cap');
    if (sEn) text(L, 20, y + 15, sEn, sZh, 't-s t-sub');
    if (s2En) text(L, 20, y + 29, s2En, s2Zh, 't-s t-sub');
  }
  rowLabel(34, 'CAMERA STREAM', '相机画面流', 'the only visual input,', '唯一的视觉输入，', 'shared by agent and WAM', 'agent 与 WAM 共用');
  rowLabel(100, "AGENT'S TASK STATE", 'agent 的任务状态', 'small, symbolic, kept', '小而符号化，', 'for the whole episode', '整个回合都保留');
  rowLabel(176, 'KV TOKENS / LAYER', '每层 KV token 数');
  var STRIP = [0, 48, 97, 144, 192, 240, 287, 336, 384, 432, 480, 528, 576, 624];
  var strip = STRIP.map(function (step) { var f = frame(tl, xs(step), 24, 58, 44); f.set(step); f.step = step; return f; });
  var mk = ROLES.map(function (r) {
    var g = el('g', { 'class': 'mk mk-' + (r === 'goal' ? 'goal' : 'ctx') }, tl);
    el('path', { d: 'M0 0 l-4.5 -7 h9 z' }, g);
    if (r === 'goal') { var t = el('text', { x: 0, y: -10, 'text-anchor': 'middle', 'class': 't-xs t-goal' }, g); t.textContent = 'goal'; }
    return g;
  });
  var segs = OPS.map(function (o, k) {
    var a = xs(opStart[k]), b = xs(opEnd[k]);
    var g = el('g', { 'class': 'seg' }, tl);
    el('rect', { x: a + 1, y: 92, width: b - a - 2, height: 24, rx: 6 }, g);
    text(g, (a + b) / 2, 108, o[0], o[1], 't-s', 'middle');
    var tick = el('text', { x: b - 4, y: 88, 'text-anchor': 'end', 'class': 'tick' }, g); tick.textContent = '✓';
    return g;
  });
  var gx = xs(GROUND_STEP), chip = el('g', { 'class': 'chip-g' }, tl);
  el('rect', { x: gx - 4, y: 121, width: 214, height: 19, rx: 9.5, 'class': 'gchip' }, chip);
  text(chip, gx + 6, 134, 'reads frame 0: green · blue · red', '读第 0 帧：绿 · 蓝 · 红', 't-xs t-agent-s');
  var YB = 262, YT = 176, VMAX = 4200, yv = function (v) { return YB - v / VMAX * (YB - YT); };
  [1000, 2000, 3000, 4000].forEach(function (v) {
    el('line', { x1: X0, x2: X1, y1: yv(v), y2: yv(v), 'class': 'grid' }, tl);
    var t = el('text', { x: X0 + 4, y: yv(v) - 3, 'class': 't-xs t-sub' }, tl); t.textContent = fmt(v);
  });
  el('line', { x1: X0, x2: X1, y1: YB, y2: YB, 'class': 'axis' }, tl);
  function poly(vals) {
    var d = '';
    CH.forEach(function (c, i) { var x = xs(c.step).toFixed(1), y = yv(vals[i]).toFixed(1); d += i ? ' H' + x + ' V' + y : 'M' + x + ' ' + y; });
    return d + ' H' + X1;
  }
  var defs = el('defs', {}, tl);
  var clipR = el('rect', { x: X0 - 2, y: YT - 20, width: 0, height: YB - YT + 24 }, el('clipPath', { id: 'strm-clip' }, defs));
  var series = el('g', { 'clip-path': 'url(#strm-clip)' }, tl);
  el('path', { d: poly(FULL), 'class': 'ln ln-full' }, series);
  el('path', { d: 'M' + X0 + ' ' + yv(120) + ' H' + X1, 'class': 'ln ln-none' }, series);
  el('path', { d: poly(KV), 'class': 'ln ln-ours' }, series);
  var lgFull = text(tl, 0, 0, 'keep every chunk', '保留每个动作块', 't-xs t-sub');
  var lgOurs = text(tl, 0, 0, 'AMiND', 'AMiND', 't-xs t-ours');
  [0, 100, 200, 300, 400, 500, 600].forEach(function (s) {
    var t = el('text', { x: xs(s), y: YB + 14, 'text-anchor': 'middle', 'class': 't-xs t-sub' }, tl); t.textContent = s;
  });
  text(tl, X1, YB + 28, 'policy step · no memory stays at 120', '策略步 · 无记忆始终为 120', 't-xs t-sub', 'end');
  var head = el('line', { y1: 6, y2: YB, 'class': 'playhead' }, tl);
  var hit = el('rect', { x: X0, y: 6, width: X1 - X0, height: YB - 6, fill: 'transparent', 'class': 'hit' }, tl);

  /* ---------- how the native KV of the chunk is built ---------- */
  var kdefs = el('defs', {}, kvs), km = el('marker', { id: 'strm-mk', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, kdefs);
  el('path', { d: 'M0 0L10 5L0 10z', 'class': 'kmk' }, km);
  [['AGENT', 'agent', 21], ['FRAME', '画面', 74], ['WRITE', '写入', 130], ['NATIVE', '原生', 206], ['KV', 'KV', 219]].forEach(function (r) { text(kvs, 6, r[2], r[0], r[1], 't-cap'); });
  // the native KV of the chunk: one dashed box around its three parts
  el('rect', { x: 1, y: 164, width: 500, height: 130, rx: 8, 'class': 'kvbox' }, kvs);
  text(kvs, 6, 236, '≤ 496', '每层', 't-xs t-sub');
  text(kvs, 6, 248, 'per layer', '≤ 496', 't-xs t-sub');
  [[57, 315, 'keyframes · ≤ 3 × 120 tokens', '关键帧 · ≤ 3 × 120 个 token'], [339, 409, 'current frame · 120', '当前帧 · 120'], [431, 489, 'progress · 16', '进度 · 16']].forEach(function (b) {
    el('path', { d: 'M' + b[0] + ' 277 V280 H' + b[1] + ' V277', 'class': 'kvbr' }, kvs);
    text(kvs, (b[0] + b[1]) / 2, 290, b[2], b[3], 't-xs t-sub', 'middle');
  });
  function kchip(parent, x, y, w, h, cls) {
    var g = el('g', { 'class': 'kchip ' + cls }, parent);
    el('rect', { x: x, y: y, width: w, height: h, rx: h / 2 }, g);
    return { g: g, t: text(g, x + w / 2, y + h / 2 + 3.2, '', '', 't-chip', 'middle') };
  }
  var P = 6.5, COLX = [48, 142, 236, 330], CW = 88, PCX = 424, PW = 72, AX = 506;
  var slots = COLX.map(function (x, gi) {
    var g = el('g', { 'class': 'kslot' }, kvs);
    var m = x + CW / 2;
    var a = kchip(g, x, 8, CW, 18, gi < 3 ? 'ka' : 'ka ka-state');
    el('path', { d: 'M' + m + ' 27 V43', 'class': 'kar', 'marker-end': 'url(#strm-mk)' }, g);
    var fr = frame(g, m - 32, 45, 64, 48);
    var none = text(g, m, 73, '', '', 't-xs t-sub', 'middle');
    var meta = text(g, m, 105, '', '', 't-xs t-sub', 'middle');
    var c = [112, 126, 140].map(function (y) { return kchip(g, x, y, CW, 12, 'kw'); });
    el('path', { d: 'M' + m + ' 153 V167', 'class': 'kar', 'marker-end': 'url(#strm-mk)' }, g);
    el('rect', { x: m - 35, y: 169, width: 70, height: 12 * P + 6, rx: 3, 'class': 'gbox' }, g);
    var cells = [], regs = [];
    for (var r = 0; r < 12; r++) for (var cc = 0; cc < 10; cc++) {
      var wr = r >= 8, cx = m - 32.5 + cc * P + (wr && cc >= 5 ? 2 : 0), cy = 172 + r * P + (wr ? 2 : 0);
      cells.push(el('rect', { x: cx, y: cy, width: P - 1.5, height: P - 1.5, rx: 1, 'class': 'cell' + (wr ? ' wr' : '') }, g));
      if (gi === 3) regs.push(el('rect', { x: cx, y: cy, width: P - 1.5, height: P - 1.5, rx: 1, 'class': 'rg', 'fill-opacity': 0 }, g));
    }
    var b = kchip(g, m - 30, 259, 60, 14, 'kb');
    return { g: g, a: a, fr: fr, none: none, meta: meta, c: c, cells: cells, regs: regs, b: b };
  });
  // progress
  var pgG = el('g', { 'class': 'kslot kprog' }, kvs);
  var PM = PCX + PW / 2;
  var pa = kchip(pgG, PCX, 8, PW, 18, 'ka ka-state');
  el('path', { d: 'M' + PM + ' 27 V43', 'class': 'kar', 'marker-end': 'url(#strm-mk)' }, pgG);
  el('rect', { x: PCX + 1, y: 45, width: PW - 2, height: 48, rx: 4, 'class': 'pbox' }, pgG);
  var pt = [0, 1, 2].map(function (j) { return text(pgG, PCX + 5, 59 + j * 13, '', '', 't-xxs'); });
  var pmeta = text(pgG, PM, 105, '', '', 't-xs t-sub', 'middle');
  var pc = [112, 126, 140].map(function (y) { return kchip(pgG, PCX, y, PW, 12, 'kw'); });
  el('path', { d: 'M' + PM + ' 153 V167', 'class': 'kar', 'marker-end': 'url(#strm-mk)' }, pgG);
  el('rect', { x: PM - 29, y: 169, width: 58, height: 58, rx: 3, 'class': 'gbox' }, pgG);
  var pcells = [];
  for (var pi = 0; pi < 16; pi++) {
    var pcls = 'p-now';   // the sixteen tokens of the progress, drawn alike
    pcells.push(el('rect', { x: PCX + PW / 2 - 26 + (pi % 4) * 13, y: 172 + Math.floor(pi / 4) * 13, width: 11.5, height: 11.5, rx: 2, 'class': 'pcell ' + pcls }, pgG));
  }
  var pb = kchip(pgG, PM - 30, 259, 60, 14, 'kb');
  // every token goes to the action expert
  var bus = el('g', { 'class': 'kbus' }, kvs);
  COLX.map(function (x) { return x + CW / 2; }).concat([PCX + PW / 2]).forEach(function (x) { el('path', { d: 'M' + x + ' 295 V304' }, bus); });
  el('path', { d: 'M' + (COLX[0] + CW / 2) + ' 304 H' + (AX - 3), 'marker-end': 'url(#strm-mk)' }, bus);
  var ae = el('g', { 'class': 'kae' }, kvs);
  var AW = 128, AM = AX + AW / 2;
  el('rect', { x: AX, y: 45, width: AW, height: 266, rx: 10, 'class': 'b-ae' }, ae);
  text(ae, AM, 66, 'action expert', '动作专家', 't-s t-b', 'middle');
  text(ae, AM, 80, '32 action tokens', '32 个动作 token', 't-xs t-sub', 'middle');
  for (var q = 0; q < 32; q++) el('rect', { x: AM - 28 + (q % 8) * 7.2, y: 88 + Math.floor(q / 8) * 7.2, width: 6, height: 6, rx: 1.2, 'class': 'acell' }, ae);
  var aRead = text(ae, AM, 136, '', '', 't-xs', 'middle');
  var aN = text(ae, AM, 166, '', '', 't-num2', 'middle');
  text(ae, AM, 180, 'tokens / layer', '每层 token', 't-xs t-sub', 'middle');
  for (var d = 0; d < 10; d++) el('circle', { cx: AM - 47 + d * 10.5, cy: 206, r: 3.6, 'class': 'dn' + (d < 6 ? ' dn-p' : '') }, ae);
  text(ae, AM, 224, 'denoising steps 1–10', '去噪第 1–10 步', 't-xs t-sub', 'middle');
  var aSteps = text(ae, AM, 237, '', '', 't-xs t-sub', 'middle');
  text(ae, AM, 268, '⑧ queries read the', '⑧ query 读取所有', 't-xs', 'middle');
  text(ae, AM, 280, 'keys and values of all', '组的 key 和 value', 't-xs', 'middle');

  // the state of the build after the operations ops[0..k] of chunk i (k = -1: the previous chunk's final state)
  function slotView(i, j) {   // final state of keyframe slot j in chunk i, for the "before" picture of chunk i + 1
    var s = SLOTS[i][j];
    return s.tau == null ? null : { tau: s.tau, tilt: tilt((s.tau - CH[i].step) / 16), role: s.role };
  }
  function setCells(sl, view) {
    sl.cells.forEach(function (e) {
      e.setAttribute('class', 'cell' + (e.__wr ? ' wr' : '') + (view ? ' ' + view.cls : ' empty'));
      e.style.transform = view && view.tilt ? 'rotate(' + view.tilt.toFixed(1) + 'deg)' : '';
    });
  }
  slots.forEach(function (sl) { sl.cells.forEach(function (e) { e.__wr = e.getAttribute('class').indexOf('wr') >= 0; }); });
  function chipState(ch, label, zh, op, done, hl, extraCls) {
    ch.t(label, zh);
    ch.g.style.display = label ? '' : 'none';
    var base = ch.g.getAttribute('class').split(' ').filter(function (c) { return c === 'kchip' || c === 'kw' || c === 'ka' || c === 'ka-state' || c === 'kb'; });
    if (op) { if (!done) base.push('pending'); if (hl === op) base.push('on'); }
    if (extraCls) base.push(extraCls);
    ch.g.setAttribute('class', base.join(' '));
  }
  function renderBuild(i, k, hl) {
    var c = CH[i], ops = OPLIST[i], done = {}, prev = i ? i - 1 : -1;
    for (var j = 0; j <= k; j++) done[ops[j]] = 1;
    var named = done.name;
    // keyframe slots
    slots.slice(0, 3).forEach(function (sl, gi) {
      var cur = SLOTS[i][gi], before = prev >= 0 ? slotView(prev, gi) : null;
      var tau = named ? cur.tau : before ? before.tau : null;
      var role = named ? cur.role : prev >= 0 ? SLOTS[prev][gi].role : cur.role;
      var roleZh = role;
      chipState(sl.a, '② ' + role + ': ' + (tau == null ? 'null' : tau), '② ' + roleZh + '：' + (tau == null ? 'null' : tau), 'name', named, hl,
        named && prev >= 0 && cur.tau !== SLOTS[prev][gi].tau ? 'changed' : null);
      sl.fr.g.style.display = tau == null ? 'none' : '';
      if (tau != null) sl.fr.set(tau);
      sl.none(tau == null ? 'empty slot' : '', tau == null ? '空槽位' : '');
      var cls = gi === 0 ? 'goal' : 'ctx', view = null;
      if (!named) {
        if (before) view = { cls: cls, tilt: before.tilt };
        sl.meta('', '');
      } else if (cur.tau == null) {
        view = null; sl.meta('', '');
      } else {
        var delta = (cur.tau - c.step) / 16, kept = !isNew(i, cur.tau);
        sl.meta(cur.age + (cur.age === 1 ? ' step back' : ' steps back'), cur.age + ' 步之前');
        if (kept) {
          var old = (cur.tau - CH[prev].step) / 16;
          view = { cls: cls, tilt: done.rotate ? tilt(delta) : tilt(old) };
        } else if (done.encode) {
          view = { cls: done.role ? cls : 'raw', tilt: done.rotate ? tilt(delta) : 0 };
        }
      }
      setCells(sl, view);
      // write chips
      if (named && cur.tau != null) {
        var kept2 = !isNew(i, cur.tau), dl = (cur.tau - c.step) / 16;
        chipState(sl.c[0], kept2 ? 'kept from last chunk' : '③ get embedding', kept2 ? '沿用上一块' : '③ 获取 embedding', kept2 ? null : 'encode', done.encode, hl, kept2 ? 'quiet' : null);
        chipState(sl.c[1], '④ position', '④ 位置编码', 'rotate', done.rotate, hl);
        chipState(sl.c[2], kept2 ? 'has E_' + (gi === 0 ? 'goal' : 'context') : '⑤ + E_' + (gi === 0 ? 'goal' : 'context'),
          kept2 ? '已带 E_' + (gi === 0 ? 'goal' : 'context') : '⑤ + E_' + (gi === 0 ? 'goal' : 'context'), kept2 ? null : 'role', done.role, hl, kept2 ? 'quiet' : null);
        chipState(sl.b, kept2 ? 'kept' : 'recalled', kept2 ? '保留' : '调回', null, true, hl, kept2 ? 'quiet' : 'new');
      } else {
        sl.c.forEach(function (ch) { chipState(ch, '', '', null, true, hl); });
        chipState(sl.b, named ? 'empty · 0 tokens' : '', named ? '空 · 0 个 token' : '', null, true, hl, 'quiet');
      }
    });
    // the current frame
    var ns = slots[3], nowDone = done.now, fi = nowDone ? i : prev;
    var rn = regionName(done.ground || named || prev < 0 ? c : CH[prev]);   // the agent's referent is known once it answers
    var grounded = ops.indexOf('ground') >= 0;
    chipState(ns.a, (grounded ? '① ' : '') + 'region: ' + rn[0], (grounded ? '① ' : '') + '区域：' + rn[1], grounded ? 'ground' : null, grounded ? done.ground : true, hl);
    ns.fr.g.style.display = fi < 0 ? 'none' : '';
    if (fi >= 0) ns.fr.set(CH[fi].step);
    ns.none(fi < 0 ? 'not read yet' : '', fi < 0 ? '尚未读入' : '');
    ns.meta(fi >= 0 ? 'current frame' : '', fi >= 0 ? '当前帧' : '');
    setCells(ns, fi >= 0 ? { cls: 'raw', tilt: 0 } : null);
    var W = fi >= 0 ? REGW[fi] : null, nReg = W ? W.filter(function (w) { return w > 0; }).length : 0;
    ns.regs.forEach(function (rr, j) { rr.setAttribute('fill-opacity', W ? (W[j] * 0.95).toFixed(2) : 0); });
    chipState(ns.c[0], '⑥ get embedding', '⑥ 获取 embedding', 'now', nowDone, hl);
    chipState(ns.c[1], nReg ? '⑥ + region mark' : 'no region', nReg ? '⑥ + 区域标记' : '无区域', nReg ? 'now' : null, nowDone, hl, nReg ? null : 'quiet');
    chipState(ns.c[2], 'no extra tokens', '不增加 token', null, true, hl, 'quiet');
    chipState(ns.b, 'new frame', '新帧', null, true, hl, nowDone ? 'new' : 'quiet');
    // progress
    var pDone = done.prog, pc0 = c;   // the task state is already updated by the rules before the chunk; ⑦ writes its tokens
    var changed = !i || progOf(c) !== progOf(CH[i - 1]);
    var stepK = pc0 ? (pc0.op == null ? ['hold', '保持'] : ['step ' + (pc0.op + 1), '第 ' + (pc0.op + 1) + ' 步']) : ['—', '—'];
    chipState(pa, 'state: ' + stepK[0], '状态：' + stepK[1], null, true, hl);
    var sh = pc0 ? (pc0.op == null ? ['Hold', '保持'] : OPS[pc0.op]) : ['', ''];
    var ld = pc0 && pc0.done ? (pc0.op == null ? OPS[5] : OPS[pc0.op - 1]) : null;
    pt[0](pc0 ? 'NOW  ' + sh[0] : '', pc0 ? 'NOW  ' + sh[1] : '');
    pt[1](pc0 ? 'ATT  ' + (pc0.op == null ? 'waiting' : 'executing') : '', pc0 ? 'ATT  ' + (pc0.op == null ? '等待' : '执行中') : '');
    pt[2](pc0 ? 'FACT ' + (ld ? ld[0] + ' ✓' : '—') : '', pc0 ? 'FACT ' + (ld ? ld[1] + ' ✓' : '—') : '');
    pmeta('text lookup', '文本查表');
    pcells.forEach(function (e) { e.style.opacity = pDone || prev >= 0 ? '' : 0; });
    pgG.setAttribute('class', 'kslot kprog' + (hl === 'prog' && changed ? ' pnew' : ''));
    chipState(pc[0], '⑦ lookup', '⑦ 查表', 'prog', pDone, hl);
    chipState(pc[1], 'text → KV', '文本 → KV', null, true, hl, 'quiet');
    chipState(pc[2], 'steps 1–6 only', '只在第 1–6 步', null, true, hl, 'quiet');
    chipState(pb, changed ? 'changed' : 'same', changed ? '已更新' : '未变', null, true, hl, pDone && changed ? 'new' : 'quiet');
    // the action expert
    var rDone = done.read, n = rDone ? KV[i] : prev >= 0 ? KV[prev] : 0;
    bus.setAttribute('class', 'kbus' + (hl === 'read' ? ' on' : ''));
    ae.setAttribute('class', 'kae' + (hl === 'read' ? ' on' : ''));
    aN(n ? fmt(n) : '—');
    aRead(rDone ? 'read this chunk' : 'still the last chunk', rDone ? '读取本块' : '仍是上一块');
    aSteps(n ? '1–6: ' + fmt(n) + ' · 7–10: ' + fmt(n - 16) : '', n ? '1–6：' + fmt(n) + ' · 7–10：' + fmt(n - 16) : '');
    // the list
    Array.prototype.forEach.call(document.querySelectorAll('#stream .ops li[data-op]'), function (li) {
      var op = li.getAttribute('data-op');
      li.classList.toggle('act', op === hl);
      li.classList.toggle('pending', !!OPN[op] && ops.indexOf(op) >= 0 && !done[op]);
    });
  }

  /* ---------- the list of operations ---------- */
  function buildList(i) {
    var c = CH[i], ops = OPLIST[i], d = [], w = [];
    var tagA = LS('agent', 'agent'), tagR = LS('rule', '规则'), tagW = LS('write', '写入');
    var li = function (arr, kind, op, tag, body) {
      arr.push('<li class="op op-' + kind + (op && ops.indexOf(op) < 0 ? ' skip' : '') + '"' + (op ? ' data-op="' + op + '"' : '') + '><span class="tag">' + tag + '</span><div>' + body + '</div></li>');
    };
    EV[i].forEach(function (e) {
      if (e.kind === 'grasp') {
        li(d, 'rule', null, tagR, LS('<b>gripper event</b> · ' + e.arm + ' gripper closed, moved ' + Math.round(e.moved * 100) + ' cm, opened → ' + OPS[e.op][0] + ' counted in the task state',
          '<b>夹爪事件</b> · ' + (e.arm === 'left' ? '左' : '右') + '夹爪闭合、移动 ' + Math.round(e.moved * 100) + ' cm、张开 → 任务状态中 ' + OPS[e.op][1] + ' 计数'));
      } else if (e.kind === 'handoff') {
        var last = e.op + 1 >= 6, nx = last ? ['hold the pose', '保持姿态'] : STEPTXT[e.op + 1];
        li(d, 'rule', null, tagR, LS('<b>hand-off</b> · count reached and both grippers open again → ' + (last ? '' : 'step ' + (e.op + 2) + ': ') + nx[0] + ' (used by ② and ⑦)',
          '<b>交接</b> · 计数已满且两个夹爪都已张开 → ' + (last ? '' : '第 ' + (e.op + 2) + ' 步：') + nx[1] + '（供 ② 和 ⑦ 使用）'));
      }
    });
    EV[i].forEach(function (e) {
      if (e.kind !== 'ground') return;
      var cols = e.colours, order = e.order.map(function (j) { return SIDE[j]; }), orderZh = e.order.map(function (j) { return SIDE_ZH[j]; });
      li(d, 'agent', 'ground', tagA, LS('<b>① ground the colours</b> · reads head frame 0, as the first lift needs them',
        '<b>① 落实颜色</b> · 第一次掀开需要它们，读第 0 帧头部画面') +
        '<code>{"left": "' + cols.left + '", "middle": "' + cols.middle + '", "right": "' + cols.right + '"}</code>' +
        LS('red, green, blue are under the ' + order.join(', ') + ' cups → the region of each lift', '红、绿、蓝分别在' + orderZh.join('、') + '边的杯子下 → 每次掀开的区域'));
    });
    var pv = function (r) { return c.pages[r] ? c.pages[r][0] : 'null'; };
    li(d, 'agent', 'name', tagA, LS('<b>② name the keyframes</b> · reads its task state: the committed steps with their time steps, the current step and t = ' + c.step,
      '<b>② 指定关键帧</b> · 读任务状态：已确认的步骤及其时刻、当前步骤和 t = ' + c.step) +
      '<code>{"goal": ' + pv('goal') + ', "anchor": ' + pv('anchor') + ', "recent": ' + pv('recent') + '}</code>');
    var kf = SLOTS[i].filter(function (s) { return s.tau != null; });
    var nw = kf.filter(function (s) { return isNew(i, s.tau); }), kp = kf.filter(function (s) { return !isNew(i, s.tau); });
    var why = i === 0 ? ['nothing to recall yet: no frame has passed', '还没有可调回的过去帧']
      : c.op == null ? ['the task is done; the agent names no keyframe, and the slots stay empty', '任务已完成，agent 不再指定关键帧，槽位留空']
      : ['the agent names no keyframe, and the slots stay empty', 'agent 没有指定关键帧，槽位留空'];
    var nm = function (s) { return (s.role === 'goal' ? 'goal' : s.role) + ' ' + s.tau; };
    li(w, 'write', 'encode', tagW, nw.length ? LS('<b>③ get the embedding</b> of ' + nw.map(nm).join(', ') + ' from the keyframe pool' + (kp.length ? '; ' + kp.map(nm).join(', ') + ' kept from the last chunk' : ''),
      '<b>③ 获取 embedding</b>：' + nw.map(nm).join('、') + '，取自关键帧池' + (kp.length ? '；' + kp.map(nm).join('、') + ' 沿用上一块' : '')) :
      LS('<b>③ get the embedding</b> · ' + (kf.length ? 'nothing to recall; ' + kp.map(nm).join(', ') + ' kept from the last chunk' : why[0]),
        '<b>③ 获取 embedding</b> · ' + (kf.length ? '无需调回；' + kp.map(nm).join('、') + ' 沿用上一块' : why[1])));
    li(w, 'write', 'rotate', tagW, kf.length ? LS('<b>④ position embedding</b> of each frame’s time: ' + kf.map(function (s) { return s.tau; }).join(' · '),
      '<b>④ 位置编码</b>：按各帧的时刻，' + kf.map(function (s) { return s.tau; }).join(' · ')) :
      LS('<b>④ position embedding</b> · skipped, the keyframe slots are empty', '<b>④ 位置编码</b> · 跳过，关键帧槽位为空'));
    li(w, 'write', 'role', tagW, nw.length ? LS('<b>⑤ add the role embedding</b> to all 120 tokens: ' + nw.map(function (s) { return s.tau + ' + E_' + (s.role === 'goal' ? 'goal' : 'context'); }).join(' · '),
      '<b>⑤ 加角色嵌入</b> 到全部 120 个 token：' + nw.map(function (s) { return s.tau + ' + E_' + (s.role === 'goal' ? 'goal' : 'context'); }).join(' · ')) :
      (kf.length ? LS('<b>⑤ add the role embedding</b> · kept frames already carry it', '<b>⑤ 加角色嵌入</b> · 沿用的帧已经带着')
      : LS('<b>⑤ add the role embedding</b> · skipped, the keyframe slots are empty', '<b>⑤ 加角色嵌入</b> · 跳过，关键帧槽位为空')));
    var W = REGW[i], nReg = W ? W.filter(function (x) { return x > 0; }).length : 0, rn = regionName(c);
    li(w, 'write', 'now', tagW, LS('<b>⑥ the current frame ' + c.step + '</b>: its embedding; ' + (nReg ? 'region (' + rn[0] + ') marked on the tokens that cover it, no new tokens' : 'no region'),
      '<b>⑥ 当前帧 ' + c.step + '</b>：获取它的 embedding；' + (nReg ? '区域（' + rn[1] + '）标在覆盖它的 token 上，不增加 token' : '无区域')));
    var changed = !i || progOf(c) !== progOf(CH[i - 1]);
    li(w, 'write', 'prog', tagW, LS('<b>⑦ progress</b> · looked up from the task state, no agent call, 16 tokens' + (changed ? ' · <em>changed</em>' : ' · same as the last chunk'),
      '<b>⑦ 进度</b> · 由任务状态查表，不调用 agent，16 个 token' + (changed ? ' · <em>已更新</em>' : ' · 与上一块相同')) +
      '<code>' + esc('<NOW> ' + c.now) + '\n' + esc('<ATTEMPT> ' + c.attempt) + '\n' + esc('<FACT> ' + (c.done || '—')) + '</code>');
    li(w, 'sum', 'read', '⑧', LS('<b>' + fmt(KV[i]) + ' tokens per layer</b> are read by the 32 action tokens (' + fmt(KV[i] - 16) + ' in denoising steps 7–10, without the progress); keeping every chunk would hold ' + fmt(FULL[i]),
      '<b>每层 ' + fmt(KV[i]) + ' 个 token</b> 由 32 个动作 token 读取（去噪第 7–10 步不含进度，为 ' + fmt(KV[i] - 16) + '）；若保留每个动作块则为 ' + fmt(FULL[i])));
    opsD.innerHTML = d.join(''); opsW.innerHTML = w.join('');
    if (tsBox) tsBox.innerHTML = taskState(i);
  }

  /* ---------- the task state the agent reads before the chunk (left column, under its decisions) ---------- */
  var tsBox = document.getElementById('strm-ts');
  function taskState(i) {
    var c = CH[i], hold = c.op == null, counted = {};
    H.events.forEach(function (e) { if (e.t <= c.t && e.kind === 'grasp') counted[e.op] = 1; });
    var rows = OPS.map(function (o, k) {
      var done = hold || k < c.op, cur = !hold && k === c.op;
      var at = done ? ((k < 5 ? opStart[k + 1] : holdStep) - 1) + ' ✓' : cur ? LS('now', '当前') : '—';
      return '<tr class="' + (done ? 'done' : cur ? 'cur' : '') + '"><td>' + (cur ? '▸ ' : '') + LS(o[0], o[1]) + '</td><td>' + (done || counted[k] ? 1 : 0) + ' / 1</td><td>' + at + '</td></tr>';
    }).join('');
    return '<h4 class="strm-h">' + LS('The task state it reads · t = ' + c.step, '它读取的任务状态 · t = ' + c.step) + '</h4>' +
      '<table><thead><tr><th>' + LS('step', '步骤') + '</th><th>' + LS('count', '次数') + '</th><th>' + LS('done at', '完成于') + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  /* ---------- per chunk ---------- */
  var cap = document.getElementById('strm-cap');
  var cur = -1, curK = -1;
  function showTimeline(i) {
    var c = CH[i], x = xs(c.step), op = c.op;
    head.setAttribute('x1', x); head.setAttribute('x2', x);
    clipR.setAttribute('width', Math.max(0, x - X0 + 2));
    strip.forEach(function (f) { f.g.classList.toggle('future', f.step > c.step); });
    ROLES.forEach(function (r, k) {
      var p = c.pages[r];
      mk[k].style.display = p ? '' : 'none';
      if (p) mk[k].setAttribute('transform', 'translate(' + xs(p[0]) + ',21)');
    });
    segs.forEach(function (g, k) { g.classList.toggle('done', op == null || k < op); g.classList.toggle('cur', k === op); });
    chip.classList.toggle('shown', c.step >= GROUND_STEP);
    var left = x > X1 - 120, lx = left ? x - 8 : x + 8, sep = FULL[i] - KV[i] > 500;
    [[lgFull, FULL[i]], [lgOurs, KV[i]]].forEach(function (p) {
      ['en', 'zh'].forEach(function (l) {
        p[0][l].setAttribute('x', lx); p[0][l].setAttribute('y', yv(p[1]) - 6);
        p[0][l].setAttribute('text-anchor', left ? 'end' : 'start'); p[0][l].style.display = sep ? '' : 'none';
      });
    });
    var hd = '<b>t = ' + c.step + '</b> · ' + LS('chunk ' + (i + 1) + ' of ' + CH.length + ' · ', '第 ' + (i + 1) + ' / ' + CH.length + ' 块 · ');
    var en, zh;
    if (i === 0) { en = 'First chunk: there is no past frame to recall yet, so the native KV holds only the current frame and the progress.'; zh = '第一个动作块：还没有可调回的过去帧，原生 KV 里只有当前帧和进度。'; }
    else if (op == null) { en = 'All three cups are open in the order red, green, blue; the robot holds its pose, and the agent recalls no goal frame any more.'; zh = '三个杯子已按红、绿、蓝的顺序掀开，机器人保持姿态，agent 不再调回 goal 帧。'; }
    else if (op < 3) { en = 'Covering the ' + SIDE[op] + ' block. The goal frame stays frame 0, where the three blocks are visible.'; zh = '正在盖住' + SIDE_ZH[op] + '边的方块。goal 帧一直是第 0 帧，那时三个方块都看得见。'; }
    else {
      var g = c.pages.goal;
      en = 'Lifting the cup over ' + COLOR[op - 3] + '. The cups look the same, so the agent recalls frame ' + g[0] + ', ' + g[1] + ' steps back, from the step that covered ' + COLOR[op - 3] + '.';
      zh = '正在掀开盖住' + COLOR_ZH[op - 3] + '色的杯子。三个杯子看起来一样，agent 调回 ' + g[1] + ' 步之前的第 ' + g[0] + ' 帧，即盖住' + COLOR_ZH[op - 3] + '色的那一步。';
    }
    cap.innerHTML = hd + LS(en, zh);
  }
  function show(i, k, hl) {
    if (i !== cur) { showTimeline(i); buildList(i); }
    cur = i; curK = k;
    renderBuild(i, k, hl);
  }
  var lastK = function (i) { return OPLIST[i].length - 1; };

  /* ---------- playback: routine chunks at once, the others operation by operation ---------- */
  var btn = document.getElementById('strm-play'), timer = null, playing = false, userPaused = false, hoverPaused = false;
  var PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>';
  function setBtn() { btn.innerHTML = playing ? PAUSE : PLAY; btn.setAttribute('aria-pressed', String(playing)); }
  function step() {
    var i = cur, k = curK, ops = OPLIST[i];
    if (KEY[i] && k < ops.length - 1) { show(i, k + 1, ops[k + 1]); return OP_MS; }
    var ni = i >= CH.length - 1 ? 0 : i + 1;
    if (KEY[ni]) { show(ni, -1, null); return OP_MS; }
    show(ni, lastK(ni), null); return FAST;
  }
  function tick(ms) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var wait = step();
      var atEnd = curK === lastK(cur) && (KEY[cur] || cur === CH.length - 1);
      if (atEnd) { renderBuild(cur, curK, null); wait = cur === CH.length - 1 ? HOLD_END : HOLD_KEY; }
      tick(wait);
    }, ms);
  }
  function play() { if (playing) return; playing = true; setBtn(); tick(KEY[cur] && curK < lastK(cur) ? OP_MS : FAST); }
  function pause() { playing = false; clearTimeout(timer); setBtn(); }
  btn.addEventListener('click', function () { hoverPaused = false; if (playing) { userPaused = true; pause(); } else { userPaused = false; play(); } });
  hit.addEventListener('click', function (e) {
    var p0 = tl.createSVGPoint(); p0.x = e.clientX; p0.y = e.clientY;
    var p = p0.matrixTransform(tl.getScreenCTM().inverse()), s = (p.x - X0) / (X1 - X0) * SMAX, j = 0;
    CH.forEach(function (c, i) { if (c.step <= s) j = i; });
    show(j, lastK(j), null); if (playing) tick(FAST);
  });
  // hovering (or tapping) an operation shows the build at that operation
  function onOp(e) {
    var li = e.target.closest && e.target.closest('li[data-op]'); if (!li) return;
    var op = li.getAttribute('data-op'), k = OPLIST[cur].indexOf(op); if (k < 0) return;
    if (playing) { hoverPaused = true; pause(); }      // looking at one operation pauses the loop only while the pointer stays
    renderBuild(cur, k, op);
  }
  [opsD, opsW].forEach(function (o) {
    o.addEventListener('mouseover', onOp);
    o.addEventListener('click', onOp);
    o.addEventListener('mouseleave', function () {
      renderBuild(cur, lastK(cur), null);
      if (hoverPaused && !userPaused) { hoverPaused = false; play(); }
    });
  });
  var q = /[?&]stream=(\d+)(?:\.(\d+))?/.exec(location.search);   // ?stream=14 or ?stream=14.3 (chunk 14, after its 4th operation)
  if (q) {
    var qi = Math.min(+q[1], CH.length - 1), qk = q[2] != null ? Math.min(+q[2], lastK(qi)) : lastK(qi);
    show(qi, qk, q[2] != null ? OPLIST[qi][qk] : null); userPaused = true;
  } else show(0, -1, null);
  setBtn();
  if ('IntersectionObserver' in window) {
    // starts from the first chunk when the figure reaches the middle of the window, and stops when it leaves
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { if (!userPaused) { hoverPaused = false; pause(); show(0, -1, null); play(); } }
        else if (playing) pause();
      });
    }, { rootMargin: '-30% 0px -30% 0px', threshold: 0 }).observe(document.getElementById('stream') || tl);
  } else if (!userPaused) play();
})();
