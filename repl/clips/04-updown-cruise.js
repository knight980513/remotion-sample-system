/* 复刻自：src/动画系统/上下滑动巡航/上下滑动巡航.tsx
   原片：2400×7000 的世界里有一条 S 形故事线，相机沿 Catmull-Rom 路径巡航（zoom 0.72），
        每到一张卡片就推近到 1.35 停住，卡片内容做 spring 入场，再退回巡航；
        背景随进度切换三套主题：纸感 / 杂志 / 科技。
   复刻：整张世界画进 Canvas2D 的同一个变换里（translate + scale）；
        卡片原本是 DOM 盒子，这里逐个手绘；三张存档图按原 SVG 的几何重画；
        视频卡读 public/素材/上下滑动巡航/视频样例.mp4。
   两处有意偏离原实现：
     1) 原片巡航时文字卡的 opacity 是 0（只有图片卡有内容），画面看起来像一排空盒子；
        这里让内容常显，只在推近时做一次上滑 / 计数重播。
     2) 原片 116s，其中 75s 是视频卡停留（等视频播完）。默认照搬，参数可改小。 */
(function () {

  var ZOOM0 = 0.72;
  var COVER = 'assets/cover.jpg';
  var VIDEO = 'assets/vertical.mp4';

  var PTS = [
    [1200, 300], [1200, 800], [1000, 1250], [1000, 1750], [1250, 2200], [1250, 2800],
    [1050, 3300], [1050, 3900], [1250, 4450], [1250, 5100], [1000, 5700], [1000, 6400]
  ];

  var TH = {
    paper:    { bg: '#F4F1EA', ink: '#20252A', muted: '#8C918F', accent: '#D85B45', line: '#20252A', lineBg: '#D7D2C8', cardBg: '#F8F5EE' },
    magazine: { bg: '#FFFBF0', ink: '#1A1E2A', muted: '#7A7F85', accent: '#E94E3C', line: '#1A1E2A', lineBg: '#FFE8D6', cardBg: '#FFFFFF' },
    tech:     { bg: '#0A0F14', ink: '#E6E8EA', muted: '#7A8A9A', accent: '#00D4FF', line: '#00D4FF', lineBg: '#00D4FF', cardBg: '#111820' }
  };
  function themeOf(p) { return p < 0.35 ? TH.paper : p < 0.68 ? TH.magazine : TH.tech; }
  function isTech(t) { return t.bg === '#0A0F14'; }

  /* ---------- 相机路径（Catmull-Rom） ---------- */
  function pointAt(progress) {
    var p = Math.max(0, Math.min(0.99999, progress)) * (PTS.length - 1);
    var i = Math.floor(p), t = p - i;
    var p0 = PTS[Math.max(0, i - 1)], p1 = PTS[i];
    var p2 = PTS[Math.min(PTS.length - 1, i + 1)], p3 = PTS[Math.min(PTS.length - 1, i + 2)];
    var tt = t * t, ttt = tt * t;
    return {
      x: 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * tt + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * ttt),
      y: 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * tt + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * ttt)
    };
  }

  /* ---------- 内容 ---------- */
  var ITEMS = [
    { id: 'photo', kind: 'photo', x: 350, y: 799, w: 600, h: 390, src: COVER, title: 'THE FIRST CLUE', sub: '2026 / 01', th: 'paper' },
    {
      id: 'data', kind: 'stat', x: 1400, y: 1674, w: 620, h: 420, th: 'paper',
      layers: [
        { t: '73%', d: '一项值得关注的数据变化', l: 'KEY DATA' },
        { t: '58%', d: '参访指标同步上升', l: 'SECONDARY' },
        { t: '91%', d: '关键路径完成度', l: 'COMPLETION' }
      ]
    },
    { id: 'quote', kind: 'quote', x: 1280, y: 3353, w: 620, h: 340, title: '"洞察"', text: '我们需要重新理解信息的关联与信息的重量', label: 'QUOTE', th: 'magazine' },
    { id: 'video', kind: 'video', x: 1400, y: 3824, w: 700, h: 440, title: 'FIELD RECORDING', sub: '00:34', th: 'magazine' },
    { id: 'feature', kind: 'dark', x: 300, y: 4552, w: 640, h: 400, title: '4.2x', text: '效率提升来自结构化呈现', label: 'FEATURE', th: 'tech' },
    { id: 'data2', kind: 'timeline', x: 1380, y: 5035, w: 700, h: 420, title: '01 — 07', text: '把一个分散事件放入整体结构', label: 'TIMELINE', th: 'tech' },
    { id: 'photo3', kind: 'stack', x: 340, y: 5584, w: 640, h: 400, title: 'HORIZON', sub: 'ARCHIVE / 03', th: 'tech' }
  ];

  var NODES = [
    { target: 'photo', fp: 0.13, fd: 14, hd: 150, rd: 8 },
    { target: 'data', fp: 0.30, fd: 14, hd: 150, rd: 8 },
    { target: 'quote', fp: 0.58, fd: 14, hd: 140, rd: 8 },
    { target: 'video', fp: 0.66, fd: 18, hd: 2266, rd: 8 },
    { target: 'feature', fp: 0.77, fd: 14, hd: 140, rd: 8 },
    { target: 'data2', fp: 0.84, fd: 18, hd: 160, rd: 8 },
    { target: 'photo3', fp: 0.92, fd: 14, hd: 180, rd: 8 }
  ];

  var TOTAL = 3486;

  function buildTimeline(videoHold) {
    var tl = [], cursor = 0, prev = 0;
    for (var i = 0; i < NODES.length; i++) {
      var n = NODES[i];
      var tf = Math.round(Math.max(8, (22 * (n.fp - prev)) / 0.17));
      tl.push({ type: 'travel', start: Math.round(cursor), end: Math.round(cursor + tf), from: prev, to: n.fp });
      cursor += tf;
      var hd = n.target === 'video' ? videoHold : n.hd;
      tl.push({ type: 'focus', start: Math.round(cursor), fp: n.fp, target: n.target, fd: n.fd, hd: hd, rd: n.rd });
      cursor += n.fd + hd + n.rd;
      prev = n.fp;
    }
    tl.push({ type: 'travel', start: Math.round(cursor), end: Math.round(cursor + 20), from: prev, to: 1 });
    return tl;
  }

  function camera(frame, tl, W, H, zoom) {
    var seg = tl[tl.length - 1];
    for (var i = 0; i < tl.length; i++) {
      var s = tl[i];
      var end = s.type === 'travel' ? s.end : s.start + s.fd + s.hd + s.rd;
      if (frame >= s.start && frame <= end) { seg = s; break; }
    }
    if (seg.type === 'travel') {
      var t = clamp((frame - seg.start) / Math.max(1, seg.end - seg.start), 0, 1);
      var pr = lerp(seg.from, seg.to, t * t * (3 - 2 * t));
      var pt = pointAt(pr);
      return { x: pt.x, y: pt.y, progress: pr, zoom: zoom, mode: 'travel', seg: seg };
    }
    var item = null, k;
    for (k = 0; k < ITEMS.length; k++) if (ITEMS[k].id === seg.target) item = ITEMS[k];
    var pp = pointAt(seg.fp);
    if (!item) return { x: pp.x, y: pp.y, progress: seg.fp, zoom: zoom, mode: 'travel', seg: seg };

    var zx = (W * 0.78) / item.w, zy = (H * 0.78) / item.h;
    var fz = Math.min(1.35, Math.max(0.85, Math.min(zx, zy)));
    var fx = item.x + item.w / 2;
    var fEnd = seg.start + seg.fd, hEnd = fEnd + seg.hd;
    if (frame < fEnd) {
      var t2 = clamp((frame - seg.start) / Math.max(1, seg.fd), 0, 1);
      t2 = t2 * t2 * (3 - 2 * t2);
      return { x: lerp(pp.x, fx, t2), y: pp.y, progress: seg.fp, zoom: lerp(zoom, fz, t2), mode: 'focus-in', seg: seg };
    }
    if (frame < hEnd) return { x: fx, y: pp.y, progress: seg.fp, zoom: fz, mode: 'hold', seg: seg };
    var t3 = clamp((frame - hEnd) / Math.max(1, seg.rd), 0, 1);
    t3 = t3 * t3 * (3 - 2 * t3);
    return { x: lerp(fx, pp.x, t3), y: pp.y, progress: seg.fp, zoom: lerp(fz, zoom, t3), mode: 'focus-out', seg: seg };
  }

  /* ---------- 小工具 ---------- */
  function hexA(hex, a) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function rng(v, a, b, c, e) { return lerp(c, e, clamp((v - a) / Math.max(1e-6, b - a), 0, 1)); }
  function T(d, s, x, y, o) { o = o || {}; o.x = x; o.y = y; d.text(s, o); }
  function shadowCol(th) { return isTech(th) ? 'rgba(0,0,0,0.25)' : 'rgba(32,37,42,0.08)'; }
  function thOf(key) { return TH[key] || TH.paper; }

  /* 故事线（缓存 + 手绘抖动） */
  var PATH_PTS = null;
  function pathPts() {
    if (PATH_PTS) return PATH_PTS;
    PATH_PTS = [];
    for (var s = 0; s <= 240; s++) {
      var q = pointAt(s / 240);
      PATH_PTS.push([
        q.x + (noise(7, s * 0.9) - 0.5) * 3.4,
        q.y + (noise(13, s * 0.9) - 0.5) * 3.4
      ]);
    }
    return PATH_PTS;
  }

  /* 点阵底纹 */
  var DOTCAN = null;
  function dotLayer(d, W, H, alpha) {
    if (!DOTCAN) {
      DOTCAN = document.createElement('canvas');
      DOTCAN.width = 22; DOTCAN.height = 22;
      var g = DOTCAN.getContext('2d');
      g.fillStyle = 'rgba(32,37,42,0.9)';
      g.beginPath(); g.arc(1, 1, 1, 0, Math.PI * 2); g.fill();
    }
    d.raw(function (ctx) {
      var pat = ctx.createPattern(DOTCAN, 'repeat');
      if (!pat) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    });
  }

  /* ---------- 图片卡 ---------- */
  function drawPhoto(d, it, th, m) {
    var x = it.x, y = it.y, w = it.w, h = it.h;
    d.rect(x + 18, y + 22, w, h, { fill: shadowCol(th), radius: 12 });
    d.rect(x, y, w, h, { fill: '#FFF', stroke: th.ink, lw: 1, radius: 12 });
    var sc = m > 0 ? lerp(1.08, 1, m) : 1.04;
    d.clip(x + 1, y + 1, w - 2, h - 2, 11, function () {
      var iw = w * sc, ih = h * sc;
      d.img(it.src, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih, { fit: 'cover' });
    });
    var by = y + 16 + (1 - m) * -10;
    var bw = d.measure(it.title, { size: 11, weight: 800, spacing: 2 }) + 20;
    d.rect(x + 16, by, bw, 24, { fill: th.bg, stroke: th.ink, lw: 1, radius: 2 });
    T(d, it.title, x + 26, by + 12, { size: 11, weight: 800, spacing: 2, fill: th.ink });
    T(d, it.sub, x + w - 16, y + h - 24, {
      size: 11, weight: 700, spacing: 2, align: 'right',
      fill: isTech(th) ? '#E6E8EA' : '#F4F1EA',
      shadow: { color: 'rgba(0,0,0,0.7)', blur: 6 }
    });
  }

  /* ---------- 三张存档图（原 叠放图片） ---------- */
  function poly(d, pts, fill, ox, oy, s) {
    var arr = [];
    for (var i = 0; i < pts.length; i++) arr.push([ox + pts[i][0] * s, oy + pts[i][1] * s]);
    d.raw(function (ctx) {
      ctx.save(); ctx.beginPath();
      ctx.moveTo(arr[0][0], arr[0][1]);
      for (var j = 1; j < arr.length; j++) ctx.lineTo(arr[j][0], arr[j][1]);
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
    });
  }
  function archive(d, i, x, y, w, h) {
    var s = w / 1200;
    d.clip(x, y, w, h, 0, function () {
      if (i === 0) {
        d.rect(x, y, w, h, { fill: d.grad(x, y, x + w, y + h, [['#d9e7ee', 0], ['#e7a477', 1]]) });
        d.circle(x + 950 * s, y + 170 * s, 110 * s, { fill: 'rgba(255,243,196,0.85)' });
        poly(d, [[0, 610], [260, 360], [430, 520], [650, 240], [1200, 690], [1200, 800], [0, 800]], 'rgba(82,107,115,0.9)', x, y, s);
        poly(d, [[0, 680], [330, 470], [520, 610], [780, 390], [1200, 700], [1200, 800], [0, 800]], 'rgba(36,53,63,0.75)', x, y, s);
        T(d, 'FIRST CLUE', x + 70 * s, y + 110 * s, { size: 38 * s, weight: 700, spacing: 8 * s, fill: '#fff' });
      } else if (i === 1) {
        d.rect(x, y, w, h, { fill: '#d8c6b4' });
        d.rect(x + 95 * s, y + 95 * s, 1010 * s, 610 * s, { fill: '#f5eee4', radius: 18 * s });
        poly(d, [[160, 600], [340, 350], [470, 470], [660, 210], [1040, 600]], '#c76d4f', x, y, s);
        poly(d, [[160, 600], [420, 440], [570, 540], [760, 350], [1040, 600]], 'rgba(39,58,69,0.9)', x, y, s);
        d.circle(x + 900 * s, y + 245 * s, 76 * s, { fill: '#e7ba65' });
      } else {
        d.rect(x, y, w, h, { fill: d.grad(x, y, x + w, y + h, [['#07131d', 0], ['#146274', 1]]) });
        poly(d, [[0, 610], [240, 300], [430, 520], [700, 170], [1200, 650], [1200, 800], [0, 800]], '#0b2733', x, y, s);
        poly(d, [[0, 690], [330, 470], [560, 600], [830, 380], [1200, 700], [1200, 800], [0, 800]], 'rgba(0,184,212,0.58)', x, y, s);
        d.circle(x + 930 * s, y + 160 * s, 96 * s, { fill: 'rgba(180,243,255,0.8)' });
      }
    });
  }

  function drawStack(d, it, th, st, frame) {
    var x = it.x, y = it.y, w = it.w, h = it.h, n = 3;
    var badge = function (op) {
      if (op <= 0.01) return;
      var bw = d.measure(it.title, { size: 11, weight: 800, spacing: 2 }) + 20;
      d.rect(x + 16, y + 16, bw, 24, { fill: 'rgba(244,241,234,0.95)', stroke: '#20252A', lw: 1, radius: 2, opacity: op });
      T(d, it.title, x + 26, y + 28, { size: 11, weight: 800, spacing: 2, fill: '#20252A', opacity: op });
      T(d, it.sub, x + w - 16, y + h - 24, {
        size: 11, weight: 700, spacing: 2, align: 'right', fill: '#F4F1EA', opacity: op,
        shadow: { color: 'rgba(0,0,0,0.7)', blur: 6 }
      });
    };
    d.rect(x + 18, y + 22, w, h, { fill: shadowCol(th), radius: 12 });
    d.rect(x, y, w, h, { fill: '#fff', stroke: th.ink, lw: 1, radius: 12 });

    if (st.completed) { archive(d, 2, x + 1, y + 1, w - 2, h - 2); badge(1); return; }
    if (!st.hold) { archive(d, 1, x + 1, y + 1, w - 2, h - 2); badge(1); return; }

    var t = rng(frame, st.holdStart, st.holdEnd, 0, n);
    var idx = Math.min(n - 1, Math.floor(t + 1e-6));
    var frac = t - idx, SW = 0.68;
    d.clip(x + 1, y + 1, w - 2, h - 2, 11, function () {
      if (frac < SW) {
        archive(d, idx, x + 1, y + 1, w - 2, h - 2);
        badge(rng(frac / SW, 0, 0.3, 0, 1));
        return;
      }
      var e = bezier(0.32, 0, 0.2, 1)(rng(frac, SW, 1, 0, 1));
      if (idx < n - 1) archive(d, idx, x + 1 - e * w, y + 1, w - 2, h - 2);
      archive(d, Math.min(n - 1, idx + 1), x + 1 + (1 - e) * w, y + 1, w - 2, h - 2);
    });
  }

  /* ---------- 数据堆叠卡（原 叠放卡片） ---------- */
  function statLayer(d, lay, x, y, countP, barP, textP, labelP, dx, sc, alpha) {
    if (alpha <= 0.004) return;
    var R = '#D85B45', INK = '#20252A';
    d.group({ x: x + (dx || 0), y: y, scale: sc || 1, opacity: alpha }, function () {
      d.text(lay.l, { x: 40, y: 52 + (1 - labelP) * -8, size: 12, weight: 800, spacing: 3, fill: R, opacity: labelP });
      var num = parseInt(lay.t, 10);
      var shown = isNaN(num) ? lay.t : Math.round(num * countP) + '%';
      d.text(shown, { x: 40, y: 112 + (1 - countP) * 14, size: 84, weight: 900, spacing: -5, fill: INK, opacity: clamp(countP * 1.02, 0, 1) });
      d.rect(40, 172, 64 * barP, 4, { fill: R });
      d.text(lay.d, { x: 40, y: 206, size: 20, weight: 400, fill: INK, opacity: textP });
    });
  }

  function drawStat(d, it, th, st, frame) {
    var x = it.x, y = it.y, w = it.w, h = it.h, n = it.layers.length;
    d.rect(x + 18, y + 22, w, h, { fill: shadowCol(th), radius: 12 });
    d.rect(x, y, w, h, { fill: th.cardBg, stroke: th.ink, lw: 1, radius: 12 });

    var lay, countP, barP, textP, labelP, idx = 0, frac = 1, t;

    if (!st.hold && !st.completed) {
      lay = it.layers[0]; countP = 1; barP = 1; textP = 1; labelP = 1;
    } else if (st.completed && !st.hold) {
      lay = it.layers[n - 1]; countP = 1; barP = 1; textP = 1; labelP = 1;
    } else {
      t = rng(frame, st.holdStart, st.holdEnd, 0, n);
      idx = Math.min(n - 1, Math.floor(t + 1e-6));
      frac = t - idx;
      lay = it.layers[idx];
      var SW = 0.72;
      if (frac < SW) {
        var hp = frac / SW;
        var eHold = bezier(0.22, 1, 0.36, 1)(Math.min(1, hp * 1.4));
        countP = eHold;
        barP = rng(hp, 0.18, 0.85, 0, 1);
        textP = rng(hp, 0.32, 0.88, 0, 1);
        labelP = rng(eHold, 0, 0.25, 0, 1);
      } else {
        var pr = rng(frac, SW, 1, 0, 1);
        var out = bezier(0.4, 0, 0.7, 1)(pr);
        var inn = bezier(0.16, 1, 0.3, 1)(pr);
        if (idx < n - 1) {
          statLayer(d, it.layers[idx], x, y, 1, 1, 1, 1, -out * 60, 1 - out * 0.03, 1 - out);
          statLayer(d, it.layers[idx + 1], x, y, 1, inn, 1, 1, (1 - inn) * 60, 0.98 + 0.02 * inn, inn);
        } else {
          statLayer(d, lay, x, y, 1, 1, 1, 1, 0, 1, 1);
        }
        return;
      }
    }

    statLayer(d, lay, x, y, countP, barP, textP, labelP, 0, 1, 1);
    // 右下角四根小柱
    var bars = [0.3, 0.55, 0.85, 0.62];
    for (var b = 0; b < 4; b++) {
      var bh = 28 * (st.hold ? lerp(0.15, bars[b], st.morph) : bars[b]);
      d.rect(x + w - 28 - (4 - b) * 12, y + h - 22 - bh, 7, bh, {
        fill: b === 2 ? '#D85B45' : 'rgba(32,37,42,0.14)', radius: 3.5
      });
    }
  }

  /* ---------- 金句卡 ---------- */
  function drawQuote(d, it, th, m) {
    var x = it.x, y = it.y, w = it.w, h = it.h;
    d.rect(x + 18, y + 22, w, h, { fill: shadowCol(th), radius: 12 });
    d.rect(x, y, w, h, { fill: th.ink, stroke: th.ink, lw: 1, radius: 12 });
    d.text(it.label, { x: x + 36, y: y + 47, size: 11, weight: 800, spacing: 3, fill: th.accent });
    d.text(it.title, { x: x + 36, y: y + 88 + (1 - m) * 12, size: 42, weight: 900, spacing: -1, fill: '#fff' });
    var lines = d.wrap(it.text, w - 72, { size: 20 });
    for (var i = 0; i < lines.length; i++) {
      d.text(lines[i], { x: x + 36, y: y + 152 + i * 30, size: 20, fill: 'rgba(255,255,255,0.86)' });
    }
    d.text('"', { x: x + w - 58, y: y + h - 46, size: 64, weight: 900, fill: 'rgba(255,255,255,0.12)' });
  }

  /* ---------- 暗色数据卡 ---------- */
  function drawDark(d, it, th, m, frame) {
    var x = it.x, y = it.y, w = it.w, h = it.h;
    d.rect(x + 18, y + 22, w, h, { fill: shadowCol(th), radius: 12 });
    d.rect(x, y, w, h, { fill: '#1A1E22', stroke: th.ink, lw: 1, radius: 12 });
    d.clip(x, y, w, h, 12, function () {
      d.radial(x + w + 40, y - 40, 180 * (1 + Math.sin(frame * 0.08) * 0.08), {
        from: hexA(th.accent, 0.18), to: 'rgba(0,0,0,0)'
      });
    });
    d.text(it.label, { x: x + 36, y: y + 47, size: 11, weight: 800, spacing: 3, fill: '#E9C46A' });
    d.text(it.title, { x: x + 36, y: y + 112, size: 72, weight: 900, spacing: -2, fill: '#fff' });
    d.rect(x + 36, y + 158, 56 * m, 3, { fill: '#E9C46A' });
    var lines = d.wrap(it.text, w - 72, { size: 19 });
    for (var i = 0; i < lines.length; i++) {
      d.text(lines[i], { x: x + 36, y: y + 202 + i * 28, size: 19, fill: 'rgba(255,255,255,0.86)' });
    }
    d.rect(x + w - 66, y + 24, 42, 42, { fill: th.accent, radius: 8, rotate: lerp(-14, 0, m) });
    d.text('✦', { x: x + w - 45, y: y + 45, size: 20, weight: 900, fill: '#fff', align: 'center' });
  }

  /* ---------- 时间轴卡 ---------- */
  function drawTimeline(d, it, th, m) {
    var x = it.x, y = it.y, w = it.w, h = it.h;
    d.rect(x + 18, y + 22, w, h, { fill: shadowCol(th), radius: 12 });
    d.rect(x, y, w, h, { fill: th.cardBg, stroke: th.ink, lw: 1, radius: 12 });
    d.text(it.label, { x: x + 40, y: y + 52, size: 12, weight: 800, spacing: 3, fill: th.accent });
    d.text(it.title, { x: x + 40, y: y + 118, size: 64, weight: 900, spacing: -3, fill: th.ink, font: '"JetBrains Mono",Consolas,monospace' });
    var cols = [th.ink, th.accent, '#D7D2C8'], bw = (w - 96) / 3;
    for (var k = 0; k < 3; k++) {
      var p = clamp((m - k * 0.18) / (1 - k * 0.18), 0, 1);
      d.rect(x + 40 + k * (bw + 8), y + 158, bw * p, 6, { fill: cols[k], radius: 3 });
    }
    var lines = d.wrap(it.text, w - 80, { size: 21 });
    for (var i = 0; i < lines.length; i++) {
      d.text(lines[i], { x: x + 40, y: y + 200 + i * 30, size: 21, fill: th.ink });
    }
  }

  /* ---------- 视频卡 ---------- */
  var VID = null, VIDON = false;
  function ensureVideo() {
    if (VID) return VID;
    VID = document.createElement('video');
    VID.src = VIDEO; VID.muted = true; VID.loop = true;
    VID.setAttribute('muted', ''); VID.playsInline = true; VID.preload = 'auto';
    return VID;
  }
  function drawVideoCard(d, it, th, st, frame) {
    var x = it.x, y = it.y, w = it.w, h = it.h;
    d.rect(x + 18, y + 22, w, h, { fill: shadowCol(th), radius: 12 });
    d.rect(x, y, w, h, { fill: isTech(th) ? '#0A0E13' : '#F8F5EE', stroke: th.ink, lw: 1, radius: 12 });
    if (!st.hold && !st.completed) {
      // 巡航时给一个占位画面，避免整卡发白
      d.clip(x + 1, y + 1, w - 2, h - 2, 11, function () {
        d.rect(x + 1, y + 1, w - 2, h - 2, { fill: d.grad(x, y, x + w, y + h, [['#23282e', 0], ['#0d1013', 1]]) });
        d.circle(x + w / 2, y + h / 2, 34, { fill: 'rgba(255,255,255,0.14)' });
        d.raw(function (ctx) {
          ctx.save(); ctx.beginPath();
          ctx.moveTo(x + w / 2 - 9, y + h / 2 - 15);
          ctx.lineTo(x + w / 2 + 17, y + h / 2);
          ctx.lineTo(x + w / 2 - 9, y + h / 2 + 15);
          ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill(); ctx.restore();
        });
      });
      return;
    }
    var v = ensureVideo();
    if (!VIDON) { VIDON = true; try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { }); } catch (e) { } }
    var entry = clamp((frame - st.holdStart) / 18, 0, 1);
    var eased = spring({ frame: Math.max(0, frame - st.holdStart), fps: 30, damping: 18, stiffness: 120 });
    d.clip(x + 1, y + 1, w - 2, h - 2, 11, function () {
      var sc = lerp(1.04, 1, eased);
      d.img(v, x - (w * sc - w) / 2, y - (h * sc - h) / 2, w * sc, h * sc, { fit: 'cover', opacity: clamp(entry * 1.2, 0, 1) });
    });
    d.rect(x + 16, y + 16, d.measure(it.title, { size: 11, weight: 800, spacing: 2 }) + 20, 24, { fill: th.bg, radius: 2, opacity: entry });
    T(d, it.title, x + 26, y + 28 + (1 - entry) * 8, { size: 11, weight: 800, spacing: 2, fill: th.ink, opacity: entry });
    d.rect(x + w - 74, y + h - 40, 58, 24, { fill: isTech(th) ? 'rgba(0,212,255,0.18)' : 'rgba(0,0,0,0.62)', radius: 2, opacity: entry });
    T(d, it.sub, x + w - 28, y + h - 28, {
      size: 11, weight: 600, spacing: 2, align: 'right',
      fill: isTech(th) ? '#00D4FF' : '#fff', opacity: entry
    });
  }

  /* ---------- 序号节点 ---------- */
  function drawNodes(d) {
    for (var i = 0; i < NODES.length; i++) {
      var n = NODES[i];
      var pos = pointAt(n.fp), t = themeOf(n.fp);
      var item = null;
      for (var k = 0; k < ITEMS.length; k++) if (ITEMS[k].id === n.target) item = ITEMS[k];
      var icx = item ? item.x + item.w / 2 : pos.x;
      var right = icx < pos.x;
      d.circle(pos.x, pos.y, 19, { fill: t.bg, stroke: t.ink, lw: 3.5 });
      d.circle(pos.x, pos.y, 6.5, { fill: t.accent });
      d.text('0' + (i + 1), {
        x: pos.x + (right ? 30 : -38), y: pos.y + 7,
        size: 16, weight: 800, spacing: 3, fill: t.muted, align: right ? 'left' : 'right'
      });
    }
  }

  Clip({
    name: '④ 上下滑动巡航',
    sub: 'Cruise · 世界漫游 + 焦点推近',
    from: 'src/动画系统/上下滑动巡航/上下滑动巡航.tsx',
    meta: { w: 1920, h: 1080, fps: 30, duration: TOTAL / 30, bg: '#F4F1EA' },

    params: {
      zoom: { type: 'number', label: '巡航缩放', default: 0.72, min: 0.5, max: 1, step: 0.02 },
      videoHold: { type: 'number', label: '视频停留(帧)', default: 2266, min: 60, max: 2400, step: 20 },
      showPath: { type: 'boolean', label: '显示故事线', default: true }
    },

    render: function (d, f, p) {
      var W = f.w, H = f.h, frame = f.frame;
      var zoom = p.zoom == null ? ZOOM0 : p.zoom;
      var tl = buildTimeline(p.videoHold == null ? 2266 : p.videoHold);
      var cam = camera(frame, tl, W, H, zoom);
      var th = themeOf(cam.progress);

      d.bg(th.bg);
      d.radial(W * 0.38, H * 0.18, 900, { from: hexA(th.accent, 0.085), to: 'rgba(0,0,0,0)' });
      d.radial(W * 0.82, H * 0.78, 1000, { from: hexA(th.ink, 0.03), to: 'rgba(0,0,0,0)' });
      dotLayer(d, W, H, isTech(th) ? 0.04 : 0.065);

      var tx = W / 2 - cam.x * cam.zoom, ty = H / 2 - cam.y * cam.zoom;

      d.group({ x: tx, y: ty, scale: cam.zoom }, function () {
        if (p.showPath !== false) {
          /* 只画可见世界范围，避免 blur 滤镜吃掉整张 2400×7000 的缓冲区 */
          var vw = W / cam.zoom, vh = H / cam.zoom;
          var vx = cam.x - vw / 2, vy = cam.y - vh / 2;
          d.clip(vx - 60, vy - 60, vw + 120, vh + 120, 0, function () {
            var pts = pathPts();
            d.polyline(pts, { stroke: th.lineBg, lw: 22, opacity: isTech(th) ? 0.5 : 0.22, blur: 1.6, cap: 'round' });
            d.polyline(pts, { stroke: th.line, lw: 5.2, dash: [3, 26], cap: 'round', blur: 1.6 });
            d.polyline(pts, { stroke: isTech(th) ? 'rgba(255,255,255,0.55)' : '#FFFFFF', lw: 1.6, dash: [1, 28], opacity: 0.65 });
          });
        }

        for (var i = 0; i < ITEMS.length; i++) {
          var it = ITEMS[i];
          var sub = thOf(it.th);
          var st = { hold: false, completed: false, morph: 1, holdStart: 0, holdEnd: 0 };
          if (cam.seg && cam.seg.type === 'focus' && cam.seg.target === it.id) {
            st.holdStart = cam.seg.start + cam.seg.fd;
            st.holdEnd = st.holdStart + cam.seg.hd;
            st.hold = cam.mode === 'hold';
            st.completed = frame >= st.holdEnd;
            st.morph = st.hold
              ? clamp(spring({ frame: Math.max(0, frame - st.holdStart), fps: 30, damping: 18, stiffness: 120 }), 0, 1.15)
              : (st.completed ? 1 : 0);
          }

          if (it.kind === 'photo') drawPhoto(d, it, sub, st.morph);
          else if (it.kind === 'stat') drawStat(d, it, sub, st, frame);
          else if (it.kind === 'quote') drawQuote(d, it, sub, st.morph);
          else if (it.kind === 'video') drawVideoCard(d, it, sub, st, frame);
          else if (it.kind === 'dark') drawDark(d, it, sub, st.morph, frame);
          else if (it.kind === 'timeline') drawTimeline(d, it, sub, st.morph);
          else if (it.kind === 'stack') drawStack(d, it, sub, st, frame);
        }

        drawNodes(d);
      });
    }
  });

})();
