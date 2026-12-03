/* 复刻自：src/动画系统/通用动画/复古麦金塔/Macintosh.tsx
   原片：300 帧 @60fps —— 0-40 黑屏 / 40-120 开机盘 / 120+ 桌面（菜单栏、图标、About 窗口、鼠标）
   复刻：整块 512×384 的 1-bit 屏幕用 Canvas2D 重画，外面补上米色机身、软驱口、喇叭格栅。 */
Clip({
  name: '② 复古麦金塔',
  sub: 'Macintosh · 拟物 1-bit UI',
  from: 'src/动画系统/通用动画/复古麦金塔/Macintosh.tsx',
  meta: { w: 1920, h: 1080, fps: 60, duration: 5, bg: '#0e0d10' },

  params: {
    scale:  { type: 'number', label: '机身缩放', default: 1.55, min: 1.0, max: 2.0, step: 0.05 },
    crt:    { type: 'number', label: 'CRT 强度', default: 0.10, min: 0, max: 0.4, step: 0.01 },
    boot:   { type: 'boolean', label: '播放开机', default: true },
  },

  render: function (d, f, p) {
    var W = f.w, H = f.h, cx = W / 2, cy = H / 2;
    var S = p.scale;
    var SW = 512, SH = 384;
    var scrW = SW * S, scrH = SH * S;

    /* ---------------- 背景 ---------------- */
    d.rect(0, 0, W, H, {
      fill: d.grad(0, 0, 0, H, [['#17161b', 0], ['#0b0a0d', 1]])
    });
    d.radial(cx, cy - 40, W * 0.55, { from: 'rgba(120,110,95,0.16)', to: 'rgba(0,0,0,0)', blend: 'lighter' });

    /* ---------------- 机身 ---------------- */
    var bevel = 66 * S / 1.55;          // 屏幕到机身外沿
    var bodyW = scrW + bevel * 2;
    var bodyH = scrH + bevel * 2 + 52 * S;
    var bx = cx - bodyW / 2;
    var by = cy - bodyH / 2 - 10;
    var R = 26 * S / 1.55;

    // 落地投影
    d.rect(bx + 14, by + bodyH - 12, bodyW - 28, 40, {
      fill: 'rgba(0,0,0,0.55)', radius: R, blur: 46
    });

    // 机身
    d.rect(bx, by, bodyW, bodyH, {
      fill: d.grad(bx, by, bx + bodyW * 0.4, by + bodyH, [['#efe9d8', 0], ['#ded6c2', 0.55], ['#c9c0ab', 1]]),
      radius: R
    });
    // 顶部高光 / 底部阴影
    d.rect(bx, by, bodyW, bodyH, {
      fill: d.grad(bx, by, bx, by + bodyH, [['rgba(255,255,255,0.55)', 0], ['rgba(255,255,255,0)', 0.18], ['rgba(0,0,0,0.16)', 1]]),
      radius: R
    });
    d.rect(bx + 1.5, by + 1.5, bodyW - 3, bodyH - 3, { stroke: 'rgba(255,255,255,0.45)', lw: 2, radius: R - 1 });

    /* ---------------- 屏幕凹槽 ---------------- */
    var sx0 = cx - scrW / 2, sy0 = by + bevel * 0.86;
    d.rect(sx0 - 12, sy0 - 12, scrW + 24, scrH + 24, {
      fill: '#20201d', radius: 10 * S / 1.55
    });
    d.rect(sx0 - 12, sy0 - 12, scrW + 24, scrH + 24, {
      fill: d.grad(sx0, sy0, sx0, sy0 + scrH, [['rgba(0,0,0,0.55)', 0], ['rgba(0,0,0,0)', 0.4]]),
      radius: 10 * S / 1.55
    });

    /* ---------------- 屏幕内容 ---------------- */
    var frame = f.frame;
    var BOOT = 120;
    var sf = Math.max(0, frame - BOOT);

    d.clip(sx0, sy0, scrW, scrH, 4 * S / 1.55, function () {
      d.group({ x: sx0, y: sy0, scale: S }, function () {
        if (frame < 40 || !p.boot) {
          paintOff(d);
        } else if (frame < BOOT && p.boot) {
          paintBoot(d, (frame - 40) / (BOOT - 40));
        } else {
          paintDesktop(d, sf);
        }
      });

      // 画面高光：一道斜向反光
      d.rect(sx0, sy0, scrW, scrH, {
        fill: d.grad(sx0, sy0, sx0 + scrW * 0.75, sy0 + scrH, [
          ['rgba(255,255,255,0.10)', 0], ['rgba(255,255,255,0)', 0.42]
        ])
      });
      if (p.crt > 0.001) {
        d.group({ x: sx0, y: sy0, scale: S }, function () {
          for (var ly = 0; ly < SH; ly += 2.5) {
            d.rect(0, ly, SW, 1.1, { fill: 'rgba(0,0,0,' + p.crt + ')' });
          }
        });
      }
    });

    // 屏幕外圈的玻璃反光
    d.clip(sx0 - 12, sy0 - 12, scrW + 24, scrH + 24, 10 * S / 1.55, function () {
      d.rect(sx0 - 12, sy0 - 12, (scrW + 24) * 0.55, scrH + 24, {
        fill: d.grad(sx0, sy0, sx0 + scrW * 0.6, sy0 + scrH, [
          ['rgba(255,255,255,0.09)', 0], ['rgba(255,255,255,0)', 1]
        ])
      });
    });

    /* ---------------- 机身上的细节 ---------------- */
    var k = S / 1.55;
    var footY = by + bodyH - 34 * k - 8;

    // 左：喇叭格栅
    for (var i = 0; i < 5; i++) {
      d.rect(bx + 20 * k, footY - i * 7 * k, 52 * k, 2.4 * k, {
        fill: 'rgba(0,0,0,' + (0.10 - i * 0.012) + ')', radius: 2
      });
    }

    // 中：软驱口
    d.rect(cx - 46 * k, by + bodyH - 40 * k, 92 * k, 8 * k, {
      fill: 'rgba(0,0,0,0.62)', radius: 2
    });
    d.rect(cx - 46 * k, by + bodyH - 41 * k, 92 * k, 2 * k, { fill: 'rgba(255,255,255,0.35)' });

    // 右下：彩虹苹果
    drawRainbowApple(d, bx + bodyW - 44 * k, by + bodyH - 30 * k, 13 * k);

    // 左下：Macintosh 字样
    d.text('Macintosh', {
      x: bx + 22 * k, y: by + bodyH - 28 * k, size: 11 * k, weight: 600,
      align: 'left', spacing: 0.5, fill: 'rgba(60,55,45,0.55)', font: '"Times New Roman",serif'
    });

    // 整机暗角
    d.shader('vignette', { amount: 0.42 });
    d.shader('grain', { amount: 0.035 });
  }
});

/* ------------------------------ 屏幕三段 ------------------------------ */

function paintOff(d) {
  d.rect(0, 0, 512, 384, { fill: '#020302' });
  d.radial(256, 192, 200, { from: 'rgba(90,110,95,0.10)', to: 'rgba(0,0,0,0)' });
}

function paintBoot(d, k) {
  // 蓝底 + 淡淡的图标网格
  d.rect(0, 0, 512, 384, { fill: '#7c91c3' });
  for (var gy = 14; gy < 384; gy += 48) {
    for (var gx = 14; gx < 512; gx += 48) {
      d.rect(gx, gy, 16, 16, { stroke: 'rgba(0,0,0,0.055)', lw: 1 });
    }
  }

  var dw = 360, dh = 260, dx = (512 - dw) / 2, dy = (384 - dh) / 2;

  // 对话框
  d.rect(dx + 3, dy + 3, dw, dh, { fill: 'rgba(0,0,0,0.22)', radius: 2 });
  d.rect(dx, dy, dw, dh, { fill: '#c5ccdc', stroke: '#5a5a5a', lw: 1 });

  var iw = dw - 48, ih = 160, ix = dx + 24, iy = dy + 24;
  d.rect(ix, iy, iw, ih, { fill: '#ffffff', stroke: '#666', lw: 1 });

  // 苹果标
  drawRainbowApple(d, 256, iy + 46, 30);

  // Mac OS 字样
  d.text('Mac OS', {
    x: 256, y: iy + 118, size: 38, align: 'center', weight: 400,
    fill: '#000', font: '"Times New Roman",Times,serif'
  });

  // Starting Up...
  d.text('Starting Up...', {
    x: 256, y: dy + 208, size: 11, weight: 600, align: 'center',
    fill: '#333', spacing: 0.6
  });

  // 进度条
  var bw = dw * 0.78, bx = (512 - bw) / 2, by = dy + 220;
  d.rect(bx, by, bw, 10, { fill: '#e4e4e4', stroke: '#777', lw: 1 });
  d.rect(bx + 1, by + 1, (bw - 2) * clamp(k, 0, 1), 8, { fill: '#5a5a5a' });
}

function paintDesktop(d, sf) {
  var IN = H.INOUT;

  // 桌面底
  d.rect(0, 0, 512, 384, { fill: '#5b719f' });
  d.radial(256, 200, 380, { from: 'rgba(255,255,255,0.10)', to: 'rgba(0,0,0,0.12)' });

  // 菜单栏
  d.rect(0, 0, 512, 20, { fill: '#dddddd' });
  d.rect(0, 19, 512, 1, { fill: '#111' });
  drawRainbowApple(d, 12, 10, 6);
  var menu = ['File', 'Edit', 'View', 'Special', 'Help'];
  var mx = 28;
  for (var i = 0; i < menu.length; i++) {
    d.text(menu[i], { x: mx, y: 10.5, size: 11.5, weight: 500, fill: '#000' });
    mx += d.measure(menu[i], { size: 11.5, weight: 500 }) + 16;
  }
  d.text('4:20 PM', { x: 470, y: 10.5, size: 11, weight: 400, align: 'right', fill: '#000' });
  // 电池图标
  d.rect(480, 5, 14, 10, { fill: '#ccc', stroke: '#666', lw: 1, radius: 1 });
  d.rect(482, 7, 8, 6, { fill: '#666', radius: 1 });

  // 右上：Macintosh HD
  var hdOn = sf > 110;
  drawFolderIcon(d, 480, 46, hdOn, 'Macintosh HD');

  // 右下：Trash
  drawTrash(d, 480, 340);

  // 右中：System Folder
  drawSystemFolder(d, 480, 150);

  // 窗口
  var dragX = H.lerp(0, -100, clamp((sf - 30) / 40, 0, 1));
  var dragY = H.lerp(0, 10, clamp((sf - 30) / 40, 0, 1));
  drawAboutWindow(d, 80 + dragX, 50 + dragY);

  // 鼠标
  var cx = H.lerp(256, 160, clamp(sf / 20, 0, 1));
  var cy = H.lerp(192, 59, clamp(sf / 20, 0, 1));
  if (sf > 80) { cx = H.lerp(160, 60, clamp((sf - 80) / 30, 0, 1)); cy = H.lerp(59, 69, clamp((sf - 80) / 30, 0, 1)); }
  if (sf > 110) { cx = H.lerp(60, 480, clamp((sf - 110) / 40, 0, 1)); cy = H.lerp(69, 53, clamp((sf - 110) / 40, 0, 1)); }

  drawCursor(d, cx, cy, (sf > 20 && sf < 75) || (sf > 110 && sf < 119));

  // 开机瞬间的白闪
  if (sf < 6) d.rect(0, 0, 512, 384, { fill: 'rgba(255,255,255,' + (0.5 * (1 - sf / 6)) + ')' });
}

/* ------------------------------ 小部件 ------------------------------ */

function drawRainbowApple(d, cx, cy, r) {
  var stripes = ['#55C335', '#F0B71E', '#E78225', '#DF323A', '#90308C', '#2593CD'];
  d.group({ x: cx, y: cy }, function () {
    // 苹果主体（用两个圆 + 缺口近似）
    var body = 'M0,' + (-r * 0.18) +
      ' C' + (-r * 0.62) + ',' + (-r * 0.72) + ' ' + (-r * 1.02) + ',' + (-r * 0.12) + ' ' + (-r * 0.92) + ',' + (r * 0.42) +
      ' C' + (-r * 0.84) + ',' + (r * 0.92) + ' ' + (-r * 0.30) + ',' + (r * 1.12) + ' 0,' + (r * 0.86) +
      ' C' + (r * 0.30) + ',' + (r * 1.12) + ' ' + (r * 0.84) + ',' + (r * 0.92) + ' ' + (r * 0.92) + ',' + (r * 0.42) +
      ' C' + (r * 1.02) + ',' + (-r * 0.12) + ' ' + (r * 0.62) + ',' + (-r * 0.72) + ' 0,' + (-r * 0.18) + ' Z';
    d.clip(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2, 0, function () {
      d.path(body, { fill: '#111' });
      for (var i = 0; i < 6; i++) {
        var w = (r * 0.62) / 6;
        d.rect(-r * 0.62 + i * w, -r * 1.2, w + 0.6, r * 2.4, { fill: stripes[i], opacity: 0.92 });
      }
    });
    // 叶子
    d.ellipse(r * 0.30, -r * 1.02, r * 0.20, r * 0.11, { fill: '#4a76c6', rotate: -25 });
  });
}

function drawCursor(d, x, y, clicked) {
  if (clicked) {
    d.circle(x, y, 9, { stroke: 'rgba(0,0,0,0.35)', lw: 1.5 });
    d.circle(x, y, 4, { stroke: 'rgba(0,0,0,0.25)', lw: 1 });
  }
  var path = 'M0,0 L0,16 L4.2,12.2 L7,18.2 L9.8,16.8 L7,11 L12,10.6 Z';
  d.group({ x: x, y: y }, function () {
    d.path(path, { fill: '#000', stroke: '#fff', lw: 1.2 });
  });
}

function drawAboutWindow(d, x, y) {
  var w = 320, h = 210;
  // 阴影
  d.rect(x + 2, y + 2, w, h, { fill: 'rgba(0,0,0,0.35)' });
  d.rect(x, y, w, h, { fill: '#e8e8e8', stroke: '#000', lw: 1 });

  // 标题栏
  d.rect(x, y, w, 20, { fill: '#ccc' });
  d.rect(x, y + 19, w, 1, { fill: '#000' });
  // 六条横纹
  for (var i = 0; i < 6; i++) {
    d.rect(x + 26, y + 3 + i * 3, w - 52, 1, { fill: 'rgba(255,255,255,0.9)' });
    d.rect(x + 26, y + 4 + i * 3, w - 52, 1, { fill: 'rgba(136,136,136,0.55)' });
  }
  d.rect(x + (w - 128) / 2, y + 2, 128, 16, { fill: '#ccc' });
  d.text('About This Computer', { x: x + w / 2, y: y + 10.5, size: 11, weight: 700, align: 'center', fill: '#000' });
  // 关闭 / 缩放盒
  d.rect(x + 6, y + 5, 11, 11, { fill: '#e0e0e0', stroke: '#555', lw: 1 });
  d.rect(x + w - 17, y + 5, 11, 11, { fill: '#e0e0e0', stroke: '#555', lw: 1 });

  // 内容白板
  var bx = x + 8, by = y + 28, bw = w - 16, bh = h - 36;
  d.rect(bx, by, bw, bh, { fill: '#fff', stroke: '#555', lw: 1 });

  drawRainbowApple(d, bx + 34, by + 34, 18);

  d.text('Macintosh', { x: bx + 62, y: by + 26, size: 15, weight: 700, fill: '#000' });
  d.text('System 6.0.8', { x: bx + 62, y: by + 42, size: 10, weight: 400, fill: '#333' });

  d.rect(bx + 12, by + 62, bw - 24, 1.5, { fill: '#000' });

  var lines = [
    ['Built-in Memory', '4,096K'],
    ['Total Memory', '5,120K'],
    ['Largest Unused Block', '2,738K'],
  ];
  for (var j = 0; j < lines.length; j++) {
    d.text(lines[j][0], { x: bx + 14, y: by + 80 + j * 16, size: 10, fill: '#222' });
    d.text(lines[j][1], { x: bx + bw - 14, y: by + 80 + j * 16, size: 10, align: 'right', fill: '#222' });
  }

  // 进度条（磁盘占用）
  d.rect(bx + 14, by + 136, bw - 28, 9, { fill: '#fff', stroke: '#333', lw: 1 });
  d.rect(bx + 15, by + 137, (bw - 30) * 0.62, 7, { fill: '#5a5a5a' });
  d.text('3.2 MB used of 5 MB', { x: bx + 14, y: by + 156, size: 9, fill: '#444' });
}

function drawFolderIcon(d, x, y, selected, label) {
  d.group({ x: x, y: y }, function () {
    // 文件夹
    d.rect(-16, -14, 32, 22, { fill: '#9eb8d9', stroke: '#000', lw: 1, radius: 1.5 });
    d.rect(-16, -20, 13, 7, { fill: '#9eb8d9', stroke: '#000', lw: 1, radius: 1.5 });
    drawRainbowApple(d, 0, -3, 6);

    var t = label;
    if (selected) {
      var tw = d.measure(t, { size: 9.5 }) + 6;
      d.rect(-tw / 2, 11, tw, 12, { fill: '#000' });
    }
    d.text(t, {
      x: 0, y: 17, size: 9.5, align: 'center',
      fill: selected ? '#fff' : '#000', spacing: 0.2
    });
  });
}

function drawSystemFolder(d, x, y) {
  d.group({ x: x, y: y }, function () {
    d.rect(-13, -10, 26, 19, { fill: '#e2dccb', stroke: '#000', lw: 1, radius: 1.5 });
    d.rect(-13, -16, 11, 7, { fill: '#e2dccb', stroke: '#000', lw: 1, radius: 1.5 });
    drawRainbowApple(d, -1, -1, 5);
    d.text('System Folder', { x: 0, y: 15, size: 9, align: 'center', fill: '#000' });
  });
}

function drawTrash(d, x, y) {
  d.group({ x: x, y: y }, function () {
    d.rect(-9, -2, 18, 21, { fill: '#ccc', stroke: '#000', lw: 1, radius: 1.5 });
    d.rect(-11, -6, 22, 4, { fill: '#e0e0e0', stroke: '#000', lw: 1, radius: 1 });
    d.rect(-3, -9, 6, 3, { fill: '#ccc', stroke: '#000', lw: 1 });
    for (var i = 0; i < 3; i++) d.line(-4 + i * 4, 2, -4 + i * 4, 15, { stroke: '#888', lw: 1 });
    d.text('Trash', { x: 0, y: 27, size: 9, align: 'center', fill: '#000' });
  });
}
