/* 复刻自：src/动画系统/通用动画/液态玻璃/LiquidGlassScene.tsx
   原片：Three.js 三块玻璃面板挂在天上，每 112 帧 spring 上滑换位，面板底部做正弦起伏
   复刻：Canvas2D 没有真 3D，就用「横向切片 + 逐行偏移 + 横向缩放」模拟 Z 轴波浪，
        再压一层玻璃高光 / 蓝调反光 / 投影。素材直接读 public/ 下的 city_street 视频。 */
(function () {

  var SRC = [
    'assets/city-night.mp4',
    'assets/city-day.mp4',
    'assets/city-crowd.mp4'
  ];
  var VIDS = [];
  var STARTED = false;

  function ensureVideos() {
    if (VIDS.length) return VIDS;
    for (var i = 0; i < SRC.length; i++) {
      var v = document.createElement('video');
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.setAttribute('muted', '');
      v.src = SRC[i];
      VIDS.push(v);
    }
    return VIDS;
  }

  var STAY = 90, SWIPE = 22, CYCLE = STAY + SWIPE;

  Clip({
    name: '③ 液态玻璃',
    sub: 'LiquidGlass · 视频 + 正弦形变',
    from: 'src/动画系统/通用动画/液态玻璃/LiquidGlassScene.tsx',
    meta: { w: 1920, h: 1080, fps: 60, duration: 5.6, bg: '#f5f0e8' },

    params: {
      wave:   { type: 'number', label: '起伏幅度', default: 16, min: 0, max: 46, step: 1 },
      strips: { type: 'number', label: '切片数',   default: 40, min: 12, max: 80, step: 2 },
      glass:  { type: 'number', label: '玻璃反光', default: 0.5, min: 0, max: 1, step: 0.05 },
    },

    render: function (d, f, p) {
      var W = f.w, H = f.h, cx = W / 2, cy = H / 2;
      var vids = ensureVideos();

      if (!STARTED) {
        STARTED = true;
        vids.forEach(function (v) { var r = v.play(); if (r && r.catch) r.catch(function () {}); });
      }

      /* ---------------- 背景 ---------------- */
      d.rect(0, 0, W, H, {
        fill: d.grad(0, 0, W * 0.3, H, [['#f8f4ec', 0], ['#f1ebdf', 0.55], ['#e6dfd0', 1]])
      });
      d.radial(cx, cy - H * 0.2, W * 0.5, { from: 'rgba(255,255,255,0.85)', to: 'rgba(255,255,255,0)' });

      /* ---------------- 面板排布 ---------------- */
      var idx = Math.floor(f.frame / CYCLE);
      var inCycle = f.frame % CYCLE;
      var scroll = idx;
      if (inCycle > STAY) {
        scroll += spring({ frame: inCycle - STAY, fps: f.fps, damping: 14, mass: 0.4, stiffness: 85 });
      }

      var pw = 1180, ph = 660, rad = 30;
      var px = cx - pw / 2;

      // 吊线（先画，压在面板下面）
      for (var i = 0; i < vids.length; i++) {
        var pos = i - scroll;
        if (Math.abs(pos) > 1.9) continue;
        var py = cy + pos * (ph * 1.22) - ph / 2;
        drawHanger(d, px, py, pw, ph, pos);
      }

      /* ---------------- 面板 ---------------- */
      for (var j = vids.length - 1; j >= 0; j--) {
        var ps = j - scroll;
        if (Math.abs(ps) > 1.9) continue;
        var y = cy + ps * (ph * 1.22) - ph / 2;
        var depth = clamp(1 - Math.abs(ps) * 0.35, 0.55, 1);
        drawGlassPanel(d, vids[j], px, y, pw, ph, rad, p, f, ps, depth);
      }

      /* ---------------- 前景 ---------------- */
      d.text('LIQUID  GLASS', {
        x: 96, y: H - 92, size: 24, weight: 600, spacing: 8, align: 'left',
        fill: 'rgba(60,52,40,0.30)'
      });
      d.text('THREE.JS → CANVAS 2D', {
        x: W - 96, y: H - 92, size: 20, weight: 500, spacing: 4, align: 'right',
        fill: 'rgba(60,52,40,0.24)'
      });

      d.shader('vignette', { amount: 0.22 });
      d.shader('grain', { amount: 0.045 });

      /* 一个视频都没出画面就说清楚，否则只会看到渐变兜底、以为复刻没做。
         不用 onerror —— 有些环境只把 readyState 停在 0，不抛 error 事件。 */
      var anyReady = false;
      for (var vi = 0; vi < vids.length; vi++) {
        if (vids[vi].readyState >= 2 && vids[vi].videoWidth) { anyReady = true; break; }
      }
      if (!anyReady && f.t > 1.2) {
        var msg = '视频素材未加载：' + SRC.map(function (s) { return s.split('/').pop(); }).join(' / ');
        var tw = d.measure(msg, { size: 17, weight: 600 });
        d.rect(cx - tw / 2 - 16, H - 148, tw + 32, 38, {
          fill: 'rgba(20,18,16,0.72)', radius: 8
        });
        d.text(msg, {
          x: cx, y: H - 129, size: 17, weight: 600, align: 'center',
          fill: 'rgba(255,180,180,0.95)'
        });
      }
    }
  });

  /* ------------------------------ 吊装结构 ------------------------------ */
  function drawHanger(d, px, py, pw, ph, pos) {
    var topY = py - 150;
    var a = 0.5 * clamp(1 - Math.abs(pos) * 0.5, 0, 1);
    if (a <= 0.01) return;

    // 顶部横梁
    d.rect(px - 40, topY - 26, pw + 80, 7, {
      fill: 'rgba(58,54,46,' + (0.55 * a) + ')', radius: 4
    });
    d.rect(px - 40, topY - 26, pw + 80, 2, { fill: 'rgba(255,255,255,' + (0.35 * a) + ')' });

    // 两根吊索 + 夹具
    [-1, 1].forEach(function (s) {
      var hx = px + (s < 0 ? 90 : pw - 90);
      d.line(hx, topY - 22, hx, py - 6, { stroke: 'rgba(70,66,58,' + (0.35 * a) + ')', lw: 2.2 });
      // 夹具
      d.rect(hx - 16, py - 16, 32, 22, {
        fill: 'rgba(52,50,46,' + (0.72 * a) + ')', radius: 4
      });
      d.rect(hx - 16, py - 16, 32, 5, { fill: 'rgba(255,255,255,' + (0.22 * a) + ')' });
    });
  }

  /* ------------------------------ 玻璃面板 ------------------------------ */
  function drawGlassPanel(d, vid, x, y, w, h, rad, p, f, pos, depth) {
    var ready = vid && vid.readyState >= 2;
    var t = f.t;

    // 投影
    d.rect(x + 18, y + 26, w - 36, h, {
      fill: 'rgba(58,48,36,' + (0.26 * depth) + ')', radius: rad, blur: 52
    });

    d.clip(x, y, w, h, rad, function () {
      // 底色（视频没加载出来时的兜底）
      d.rect(x, y, w, h, {
        fill: d.grad(x, y, x, y + h, [['#8a97b6', 0], ['#4d5a72', 0.6], ['#2b3244', 1]])
      });

      if (ready) {
        var strips = Math.round(p.strips);
        var sh = h / strips;
        var vw = vid.videoWidth || 540, vh = vid.videoHeight || 960;
        // cover 裁切
        var sc = Math.max(w / vw, h / vh);
        var dw = vw * sc, dh = vh * sc;
        var ox = x + (w - dw) / 2, oy = y + (h - dh) / 2;

        d.raw(function (ctx) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, w, h);
          ctx.clip();
          for (var s = 0; s < strips; s++) {
            var sy = y + s * sh;
            // 越靠下起伏越大（原片是底部拖尾摆动）
            var wgt = Math.pow((s + 1) / strips, 1.6);
            var dx = Math.sin(s * 0.42 + t * 1.6 + pos * 2.2) * p.wave * wgt;
            var zoom = 1 + 0.045 * wgt;

            var srcY = oy + s * sh;
            var srcH = dh / strips;

            var dW = dw * zoom;
            var dH = (dh / strips) * zoom;
            var dX = ox + dx - (dW - dw) / 2;
            var dY = sy - (dH - sh) / 2;

            ctx.drawImage(vid, 0, (vh / strips) * s, vw, vh / strips + 1,
              dX, dY, dW, dH);
          }
          ctx.restore();
        });
      }

      /* 玻璃质感叠加 */
      var g = p.glass;

      // 顶部通光
      d.rect(x, y, w, h * 0.55, {
        fill: d.grad(x, y, x, y + h * 0.55, [
          ['rgba(255,255,255,' + (0.34 * g + 0.08) + ')', 0],
          ['rgba(255,255,255,0)', 1]
        ])
      });

      // 冷调玻璃染色
      d.rect(x, y, w, h, {
        fill: d.grad(x, y, x + w * 0.2, y + h, [
          ['rgba(214,230,255,' + (0.16 * g) + ')', 0],
          ['rgba(255,240,220,' + (0.06 * g) + ')', 1]
        ])
      });

      // 斜向高光条
      d.rect(x - w * 0.2, y, w * 0.34 + h * 0.5, h, {
        fill: d.grad(x, y, x + w * 0.6, y + h, [
          ['rgba(255,255,255,0)', 0],
          ['rgba(255,255,255,' + (0.16 * g) + ')', 0.5],
          ['rgba(255,255,255,0)', 1]
        ]),
        rotate: -18
      });

      // 底部反射
      d.rect(x, y + h * 0.78, w, h * 0.22, {
        fill: d.grad(x, y + h * 0.78, x, y + h, [
          ['rgba(255,255,255,0)', 0],
          ['rgba(255,255,255,' + (0.10 * g) + ')', 1]
        ])
      });

      // 边缘
      d.rect(x + 1, y + 1, w - 2, h - 2, {
        stroke: 'rgba(255,255,255,' + (0.55 + 0.2 * g) + ')', lw: 2.2, radius: rad - 1
      });
      d.rect(x + 3, y + 3, w - 6, h - 6, {
        stroke: 'rgba(255,255,255,0.18)', lw: 1, radius: rad - 3
      });
    });
  }
})();
