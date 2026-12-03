/* 复刻自：src/动画系统/通用动画/苹果变地球/AppleToEarth.tsx
   原片：300 帧 @60fps，flubber 路径形变（苹果 → 地球）+ 配色插值 + 经纬线浮现
   复刻：把 flubber 的形变换成「极坐标同参数形变」——两个形状用同一组角度采样，
        逐点线性插值，视觉上等价，且不需要任何依赖。 */
Clip({
  name: '① 苹果变地球',
  sub: 'AppleToEarth · 形变 / 配色插值',
  from: 'src/动画系统/通用动画/苹果变地球/AppleToEarth.tsx',
  meta: { w: 1920, h: 1080, fps: 60, duration: 5, bg: '#f5f5f7' },

  params: {
    size:    { type: 'number', label: '尺寸',   default: 560, min: 220, max: 820, step: 10 },
    morphAt: { type: 'number', label: '形变起点', default: 15, min: 0, max: 120, step: 1 },
    morphDur:{ type: 'number', label: '形变帧数', default: 30, min: 8, max: 120, step: 1 },
    from_:   { type: 'color',  label: '起始色', default: '#ff3b30' },
    to_:     { type: 'color',  label: '终止色', default: '#007aff' },
  },

  render: function (d, f, p) {
    var W = f.w, H = f.h, cx = W / 2, cy = H / 2;
    var R = p.size / 2;

    d.bg('#f5f5f7');

    // 背景：极淡的径向托底，让主体不飘
    d.radial(cx, cy - R * 0.15, R * 2.2, { from: 'rgba(255,255,255,0.9)', to: 'rgba(255,255,255,0)' });

    var k = clamp((f.frame - p.morphAt) / p.morphDur, 0, 1);
    var e = INOUT(k);

    // 地面投影
    d.ellipse(cx, cy + R * 1.26, R * 0.72 * (1 - 0.12 * e), R * 0.10, {
      fill: 'rgba(0,0,0,0.10)', blur: R * 0.06
    });

    // ---- 主体：同参数形变 ----
    var N = 240;
    var pts = [];
    for (var i = 0; i < N; i++) {
      var a = -Math.PI / 2 + (i / N) * Math.PI * 2;
      var rx = lerp(R * 0.86, R, e);
      var ry = lerp(R * 1.06, R, e);
      // 苹果顶部凹槽：越接近形变完成越浅
      var dip = (1 - e) * 0.17 * Math.exp(-Math.pow((a + Math.PI / 2) / 0.30, 2));
      // 苹果下宽上窄
      var bulb = (1 - e) * 0.05 * (Math.sin(a) + 1) / 2;
      var x = cx + Math.cos(a) * rx * (1 + bulb);
      var y = cy + Math.sin(a) * ry * (1 - dip) + dip * ry * 0.85;
      pts.push([x, y]);
    }

    var fill = mixColor(p.from_, p.to_, e);
    d.path(ptsToPath(pts), { fill: fill, stroke: '#222', lw: 4 });

    // 高光：左上一道柔光
    d.clip(cx - R * 1.1, cy - R * 1.1, R * 2.2, R * 2.2, R * 1.1, function () {
      d.radial(cx - R * 0.42, cy - R * 0.45, R * 0.95, {
        from: 'rgba(255,255,255,' + (0.30 + 0.12 * e) + ')', to: 'rgba(255,255,255,0)'
      });
    });

    // ---- 苹果细节：果柄 + 叶子（10→25 帧淡出）----
    var detail = clamp((25 - f.frame) / 15, 0, 1);
    if (detail > 0.01) {
      d.line(cx, cy - R * 0.98, cx, cy - R * 1.20, {
        stroke: 'rgba(121,85,72,' + detail + ')', lw: 7, cap: 'round'
      });
      d.group({ x: cx, y: cy - R * 1.18, rotate: -18, opacity: detail }, function () {
        d.ellipse(0, -R * 0.05, R * 0.16, R * 0.075, { fill: '#4cd964', stroke: '#2e7d32', lw: 2 });
      });
    }

    // ---- 地球经纬线：35→50 帧浮现 ----
    var lines = clamp((f.frame - 35) / 15, 0, 1);
    if (lines > 0.01) {
      var lr = R * (0.92 + 0.08 * lines);
      d.clip(cx - lr, cy - lr, lr * 2, lr * 2, lr, function () {
        var la = 0.62 * lines;
        d.line(cx - lr, cy, cx + lr, cy, { stroke: 'rgba(255,255,255,' + la + ')', lw: 2.5 });
        d.ellipse(cx, cy, lr, lr * 0.33, { stroke: 'rgba(255,255,255,' + la + ')', lw: 2.5 });
        d.ellipse(cx, cy, lr * 0.33, lr, { stroke: 'rgba(255,255,255,' + la + ')', lw: 2.5 });
        d.ellipse(cx, cy, lr * 0.66, lr, { stroke: 'rgba(255,255,255,' + (la * 0.45) + ')', lw: 1.6 });
      });
    }

    // ---- 形变瞬间的魔法扫光 ----
    var flash = Math.max(0, 1 - Math.abs(f.frame - (p.morphAt + p.morphDur / 2)) / 9);
    if (flash > 0.01) {
      d.radial(cx, cy, R * 1.7, {
        from: 'rgba(255,255,255,' + (0.55 * flash) + ')', to: 'rgba(255,255,255,0)', blend: 'lighter'
      });
    }

    // ---- 角标 ----
    d.text('APPLE → EARTH', {
      x: W - 96, y: H - 72, size: 22, weight: 500, align: 'right', spacing: 4,
      fill: 'rgba(20,20,22,0.28)'
    });

    d.shader('vignette', { amount: 0.16 });
  }
});

/* 点集 → 平滑闭合路径（Catmull-Rom 转三次贝塞尔） */
function ptsToPath(pts) {
  var n = pts.length, s = '';
  s += 'M' + pts[0][0].toFixed(2) + ',' + pts[0][1].toFixed(2);
  for (var i = 0; i < n; i++) {
    var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    s += 'C' + c1x.toFixed(2) + ',' + c1y.toFixed(2) + ' ' + c2x.toFixed(2) + ',' + c2y.toFixed(2) +
      ' ' + p2[0].toFixed(2) + ',' + p2[1].toFixed(2);
  }
  return s + 'Z';
}
