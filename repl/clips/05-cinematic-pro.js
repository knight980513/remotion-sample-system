/* 复刻自：src/动画系统/卡片陈列/电影场景Pro/电影场景Pro.tsx
   原片：5 张评论卡摆在 CSS preserve-3d 舞台里，相机一路 dolly + orbit，
        焦点 Z 从 -260 推到 +260，谁离焦平面远谁就虚化（blur = |dz|/55）；
        配金色扫描光、光斑、底部参数条。
   复刻：CSS 3D 换成手写透视投影——把卡片中心点做 rotateY / rotateX，
        再按 1400px 焦距求缩放 k = f/(f-z)，卡片保持正面朝向（billboard），
        所以「位置被投影、牌面不倾斜」这一点和 CSS 完全一致。

   【性能版】原实现每帧对 5 张卡做 ctx.filter blur + saturate，阴影再走
   shadowBlur 80，单帧要模糊 ~3.4M 像素（≈1 亿像素/秒走 CPU 高斯），必卡。
   改法：
     1. 卡片内容离屏预渲染，只画一次（文字不再每帧重复排版）
     2. 阴影用一次性生成的模糊贴图拉伸，运行时零滤镜
     3. 虚化改用 LOD 降采样（1/2、1/4、1/8），放大即得模糊，代价只是一次 drawImage
     4. 去饱和、光晕、指示点全部改用渐变/透明度，不再碰 ctx.filter
   视觉保持一致，单帧模糊像素降到 0。 */
(function () {

  var CARDS = [
    { user: '学术小王', role: 'DATA ANALYST', text: '这组数据太强了，模型已经收敛到新边界', avatar: '#B8C4D4', z: -520, x: -140, y: -260 },
    { user: '科技评论员', role: 'TECH REVIEW', text: '能量密度提升10倍，航空级应用正式打开', avatar: '#FF6B8A', z: 0, x: 0, y: 0, featured: true },
    { user: '实验室观察员', role: 'LAB NOTES', text: '活性离子消耗降低90%，循环寿命超预期', avatar: '#2D7DFF', z: 520, x: 160, y: 270 },
    { user: '产业观察', role: 'INDUSTRY', text: '供应链正在重构，成本曲线被彻底改写', avatar: '#1A1A1A', z: -260, x: 120, y: -110, small: true },
    { user: '前沿速览', role: 'FRONTIER', text: '下一步：固态电解质的量产临界点', avatar: '#C9A84A', z: 320, x: -110, y: 180, small: true }
  ];

  var SERIF = '"Noto Serif SC","Songti SC","SimSun",serif';
  var MONO = '"JetBrains Mono",Consolas,monospace';
  var SANS = '"PingFang SC","Microsoft YaHei",Inter,sans-serif';
  var GOLD = '#C9A84A';

  var SS = 1.6;      // 离屏超采样倍率
  var PAD = 72;      // 离屏画布留给阴影/描边的余量

  function rng(v, a, b, c, e) { return lerp(c, e, clamp((v - a) / Math.max(1e-6, b - a), 0, 1)); }

  /* ------------------------------ 排版度量 ------------------------------ */
  /* 用一个 8×8 的离屏 ctx 专做文字测量，避免把测量混进绘制流程 */
  var MEASURE = null;
  function measureD() {
    if (!MEASURE) {
      var cv = document.createElement('canvas');
      cv.width = cv.height = 8;
      MEASURE = Vibe.makeD(cv.getContext('2d'), 8, 8, {
        w: 8, h: 8, fps: 30, frame: 0, t: 0, duration: 1, progress: 0
      });
    }
    return MEASURE;
  }

  function metrics(c, isFocus) {
    var w = c.small ? 520 : 680;
    var padX = c.small ? 26 : 36, padY = c.small ? 22 : 32;
    var av = isFocus ? 54 : 44;
    var nameSize = c.small ? 16 : 18;
    var textSize = c.small ? 18 : 22;
    var textW = w - padX * 2 - av - 18;
    var lineH = textSize * 1.45;
    var nameRowH = nameSize * 1.2;
    var lines = measureD().wrap(c.text, textW, {
      size: textSize, weight: c.featured ? 600 : 500, font: SERIF
    });
    var contentH = nameRowH + 6 + lines.length * lineH + (isFocus ? 12 + 14 : 0);
    var h = padY * 2 + Math.max(av + 2, contentH);
    return {
      w: w, h: h, padX: padX, padY: padY, av: av, nameSize: nameSize,
      textSize: textSize, textW: textW, lineH: lineH, nameRowH: nameRowH,
      lines: lines, isFocus: isFocus
    };
  }

  /* ------------------------------ 卡片绘制 ------------------------------ */
  /* 坐标原点在卡片中心，纯内容，不含阴影（阴影走贴图） */
  function paintCard(d, c, m) {
    var isFocus = m.isFocus;
    var w = m.w, h = m.h, padX = m.padX, padY = m.padY, av = m.av;
    var x0 = -w / 2, y0 = -h / 2;

    d.rect(x0, y0, w, h, {
      fill: c.featured
        ? d.grad(x0, y0, x0, y0 + h, [['#FFFFFF', 0], ['#FCFCFB', 1]])
        : 'rgba(255,255,255,0.96)',
      radius: 16,
      stroke: isFocus ? 'rgba(201,168,74,0.18)' : 'rgba(0,0,0,0.06)',
      lw: 1
    });

    if (isFocus) {
      d.rect(x0 + 14, y0, w - 28, 1, {
        fill: d.grad(x0 + 14, 0, x0 + w - 14, 0, [
          ['rgba(201,168,74,0)', 0], ['rgba(201,168,74,0.5)', 0.5], ['rgba(201,168,74,0)', 1]
        ])
      });
    }

    var acx = x0 + padX + av / 2, acy = y0 + padY + 2 + av / 2;
    d.circle(acx, acy, av / 2, { fill: c.avatar, stroke: 'rgba(255,255,255,0.9)', lw: 2 });
    if (isFocus) d.circle(acx, acy - av * 0.22, av * 0.3, { fill: 'rgba(255,255,255,0.16)' });

    var tx = x0 + padX + av + 18;
    var nameY = y0 + padY + 2 + m.nameRowH / 2;
    d.text(c.user, { x: tx, y: nameY, size: m.nameSize, weight: 700, spacing: 0.2, fill: '#1A1A1A', font: SANS });
    var nameW = d.measure(c.user, { size: m.nameSize, weight: 700, font: SANS });
    d.text(c.role, { x: tx + nameW + 10, y: nameY + 1, size: 9, weight: 600, spacing: 1.5, fill: '#9A9A9A', font: MONO });

    if (isFocus) {
      var label = 'IN FOCUS';
      var cw = d.measure(label, { size: 9, weight: 700, spacing: 1.2, font: MONO }) + 16;
      var cx1 = x0 + w - padX - cw;
      d.rect(cx1, nameY - 9, cw, 18, { fill: 'rgba(201,168,74,0.12)', radius: 9 });
      d.text(label, { x: cx1 + 8, y: nameY + 0.5, size: 9, weight: 700, spacing: 1.2, fill: GOLD, font: MONO });
    }

    var ty = y0 + padY + 2 + m.nameRowH + 6;
    for (var i = 0; i < m.lines.length; i++) {
      d.text(m.lines[i], {
        x: tx, y: ty + i * m.lineH + m.lineH / 2,
        size: m.textSize, weight: c.featured ? 600 : 500, spacing: 0.2, fill: '#1A1A1A', font: SERIF
      });
    }

    if (isFocus) {
      var fy = ty + m.lines.length * m.lineH + 12 + 7;
      d.rect(tx, fy, 28, 1, { fill: '#E5E5E5' });
      d.text('12.4k 讨论 · 2小时前', { x: tx + 36, y: fy + 0.5, size: 10, fill: '#9A9A9A', spacing: 0.5, font: MONO });
    }
  }

  /* ------------------------------ 离屏层缓存 ------------------------------ */
  /* key = 用户名 + 是否聚焦（聚焦会多一行元信息，高度不同） */
  var LAYERS = {};

  function buildLayer(c, isFocus) {
    var m = metrics(c, isFocus);
    var cw = Math.ceil(m.w + PAD * 2), ch = Math.ceil(m.h + PAD * 2);

    var cv = document.createElement('canvas');
    cv.width = Math.ceil(cw * SS);
    cv.height = Math.ceil(ch * SS);

    var g = cv.getContext('2d');
    g.scale(SS, SS);
    g.translate(cw / 2, ch / 2);     // 原点移到卡片中心

    var fake = { w: cw, h: ch, fps: 30, frame: 0, t: 0, duration: 1, progress: 0 };
    paintCard(Vibe.makeD(g, cw, ch, fake), c, m);

    return {
      cv: cv, cw: cw, ch: ch, w: m.w, h: m.h,
      lod: [cv, null, null, null]
    };
  }

  function getLayer(c, isFocus) {
    var key = c.user + (isFocus ? '|f' : '|n');
    if (!LAYERS[key]) LAYERS[key] = buildLayer(c, isFocus);
    return LAYERS[key];
  }

  /* LOD：1/2、1/4、1/8 缩略图，放大回来就是模糊，零滤镜 */
  function lodOf(L, lv) {
    if (lv <= 0) return L.cv;
    if (L.lod[lv]) return L.lod[lv];
    var s = 1 / Math.pow(2, lv);
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(L.cv.width * s));
    cv.height = Math.max(1, Math.round(L.cv.height * s));
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(L.cv, 0, 0, cv.width, cv.height);
    L.lod[lv] = cv;
    return cv;
  }

  /* 阴影贴图：一次性模糊一个圆角矩形，之后每帧只是拉伸 */
  var SHADOW = null;
  var warmed = false;
  function shadowTex() {
    if (SHADOW) return SHADOW;
    var S = 256, inset = 44;
    var cv = document.createElement('canvas');
    cv.width = cv.height = S;
    var g = cv.getContext('2d');
    g.filter = 'blur(22px)';          // 只在这里用一次
    g.fillStyle = '#000';
    var r = 26, x = inset, y = inset, w = S - inset * 2, h = S - inset * 2;
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
    g.fill();
    SHADOW = cv;
    return cv;
  }

  Clip({
    name: '⑤ 电影感场景 Pro',
    sub: 'Cinematic · 3D 景深 / 焦点转移',
    from: 'src/动画系统/卡片陈列/电影场景Pro/电影场景Pro.tsx',
    meta: { w: 1920, h: 1080, fps: 30, duration: 8, bg: '#070708' },

    params: {
      dolly: { type: 'number', label: '推轨幅度', default: 180, min: 0, max: 420, step: 10 },
      orbit: { type: 'number', label: '环绕角度', default: 17, min: 0, max: 32, step: 1 },
      dof: { type: 'number', label: '虚化强度', default: 55, min: 20, max: 140, step: 5 },
      grain: { type: 'number', label: '颗粒', default: 0.05, min: 0, max: 0.2, step: 0.01 }
    },

    render: function (d, f, p) {
      var W = f.w, H = f.h, frame = f.frame;
      var total = Math.max(1, Math.round(f.duration * f.fps));
      var cx = W / 2, cy = H / 2;

      var pr = bezier(0.33, 0, 0.67, 1)(clamp(frame / total, 0, 1));
      var focusZ = lerp(-260, 260, pr);
      var camX = lerp(p.dolly, -p.dolly, pr);
      var camY = lerp(-14, 14, pr) + Math.sin(frame * 0.02) * 4;
      var rotY = lerp(-p.orbit, p.orbit, pr) * (16 / 17);
      var rotX = lerp(6, -3, pr);
      var aperture = rng(frame, 0, 40, 0.5, 1) * rng(frame, total - 40, total, 1, 0.5);
      var lightX = lerp(-400, 400, pr);

      /* 首次进来把 10 个层（5 卡 × 聚焦/非聚焦）一次建好，
         避免焦点扫过某张卡时才懒构建，在动画中途卡一下 */
      if (!warmed) {
        warmed = true;
        for (var wi = 0; wi < CARDS.length; wi++) { getLayer(CARDS[wi], false); getLayer(CARDS[wi], true); }
      }

      /* 底色 + 中心柔光 */
      d.bg('#000');
      d.group({ x: cx, y: cy, scaleY: 0.72 }, function () {
        d.radial(0, 0, 780, { from: '#1A1A1E', to: 'rgba(0,0,0,0)' });
        d.radial(0, 0, 1250, { from: 'rgba(26,26,30,0.55)', to: 'rgba(0,0,0,0)' });
      });

      /* 细网格（跟随相机轻微位移） */
      d.raw(function (ctx) {
        ctx.save();
        ctx.globalAlpha = 0.06;
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1;
        var ox = (camX * 0.06) % 48, oy = (camY * 0.06) % 48;
        for (var x = ox; x < W + 48; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (var y = oy; y < H + 48; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        ctx.restore();
      });

      /* 扫描光（原来带 blur:1，几乎看不出，去掉省一次滤镜） */
      d.rect(cx + lightX - 1, 0, 2, H, {
        fill: d.grad(0, 0, 0, H, [
          ['rgba(201,168,74,0)', 0], ['rgba(201,168,74,0.35)', 0.5], ['rgba(201,168,74,0)', 1]
        ]),
        opacity: 0.6 * aperture
      });

      /* 顶部标题 */
      var tIn = clamp(frame / 24, 0, 1);
      d.text('CINEMATIC · DEPTH OF FIELD — 5 LAYERS', {
        x: cx, y: 60 + (1 - tIn) * 10, size: 10, weight: 600, spacing: 4,
        fill: 'rgba(255,255,255,0.45)', font: MONO, align: 'center', opacity: tIn
      });
      d.text('焦点跟随 · 真实虚化 · 磨砂光斑', {
        x: cx, y: 84 + (1 - tIn) * 10, size: 13, fill: 'rgba(255,255,255,0.28)', spacing: 1,
        font: SERIF, align: 'center', opacity: tIn
      });

      /* ---- 3D 投影 ---- */
      var ry = rotY * Math.PI / 180, rx = rotX * Math.PI / 180;
      var list = [];
      for (var i = 0; i < CARDS.length; i++) {
        var c = CARDS[i];
        var dz = c.z - focusZ;
        var absZ = Math.abs(dz);
        var isFocus = absZ < 60;
        var breathe = isFocus ? Math.sin(frame * 0.06) * 1.5 : 0;
        var px = c.x + camX, py = c.y + camY + breathe, pz = c.z;
        var x1 = px * Math.cos(ry) + pz * Math.sin(ry);
        var z1 = -px * Math.sin(ry) + pz * Math.cos(ry);
        var y1 = py * Math.cos(rx) - z1 * Math.sin(rx);
        var z2 = py * Math.sin(rx) + z1 * Math.cos(rx);
        var k = 1400 / Math.max(1, 1400 - z2);
        list.push({
          c: c, z2: z2, sx: cx + x1 * k, sy: cy + y1 * k, k: k,
          absZ: absZ, isFocus: isFocus,
          scale: map(absZ, 0, 520, 1, 0.86) * k,
          blur: absZ / p.dof,
          alpha: map(absZ, 0, 520, 1, 0.42)
        });
      }
      list.sort(function (a, b) { return a.z2 - b.z2; });

      var shTex = shadowTex();

      for (var j = 0; j < list.length; j++) {
        var o = list[j];
        var L = getLayer(o.c, o.isFocus);

        /* 选 LOD：模糊越强，用越小的缩略图放大 */
        var lv = o.blur < 0.8 ? 0 : o.blur < 2.2 ? 1 : o.blur < 4.5 ? 2 : 3;
        var src = lodOf(L, lv);

        var dw = L.cw * o.scale;
        var dh = L.ch * o.scale;
        var dx = o.sx - dw / 2;
        var dy = o.sy - dh / 2;

        var alpha = o.alpha;
        var cardW = L.w * o.scale;
        var cardH = L.h * o.scale;
        var shW = cardW * 1.18, shH = cardH * 1.28;
        var shA = (o.isFocus ? 0.5 : 0.32) * alpha;
        var shY = o.sy - shH / 2 + 26 * o.scale;

        d.raw(function (ctx) {
          ctx.save();
          ctx.globalAlpha = shA;
          ctx.drawImage(shTex, o.sx - shW / 2, shY, shW, shH);
          ctx.globalAlpha = alpha;
          ctx.drawImage(src, dx, dy, dw, dh);
          ctx.restore();
        });
      }

      /* 暗角 */
      d.shader('vignette', { amount: 0.72 });

      /* 顶部金色光晕：原来是 ellipse + blur 24，改成径向渐变，边缘一样柔 */
      d.radial(cx, -60, 460, {
        from: 'rgba(201,168,74,' + (0.16 * aperture).toFixed(3) + ')',
        to: 'rgba(201,168,74,0)'
      });

      /* 底部信息条 */
      d.rect(0, H - 52, W, 52, {
        fill: d.grad(0, H - 52, 0, H, [['rgba(0,0,0,0)', 0], ['rgba(0,0,0,0.65)', 1]])
      });
      d.rect(0, H - 52, W, 1, { fill: 'rgba(255,255,255,0.06)' });
      d.text('FOCUS Z', { x: 32, y: H - 26, size: 10, weight: 600, spacing: 2, fill: 'rgba(255,255,255,0.5)', font: MONO });
      var val = Math.round(focusZ) + 'mm';
      var pw = d.measure(val, { size: 11, font: MONO }) + 20;
      d.rect(102, H - 37, pw, 22, { fill: 'rgba(255,255,255,0.08)', radius: 11 });
      d.text(val, { x: 112, y: H - 26, size: 11, fill: '#fff', font: MONO });
      d.rect(102 + pw + 14, H - 32, 1, 14, { fill: 'rgba(255,255,255,0.12)' });
      d.text('f/1.4 · 50mm · APERTURE ' + aperture.toFixed(2), {
        x: 102 + pw + 28, y: H - 26, size: 10, spacing: 1.5, fill: 'rgba(255,255,255,0.35)', font: MONO
      });
      d.text(frame + ' / ' + total + ' — DOLLY + ORBIT', {
        x: W - 32, y: H - 26, size: 10, spacing: 1, fill: 'rgba(255,255,255,0.35)', font: MONO, align: 'right'
      });

      /* 右侧焦点指示点：原来用 circle+blur，改成渐变光晕 */
      var n = CARDS.length, gap = 8, tot = n * 14 + (n - 1) * gap;
      var dy0 = cy - tot / 2;
      for (var q = 0; q < n; q++) {
        var active = Math.abs(CARDS[q].z - focusZ) < 80;
        var yy = dy0 + q * (14 + gap) + (active ? 0 : 4);
        if (active) {
          d.radial(W - 39, yy + 7, 16, {
            from: 'rgba(201,168,74,0.34)', to: 'rgba(201,168,74,0)'
          });
          d.circle(W - 39, yy + 7, 7, { fill: GOLD, stroke: 'rgba(255,255,255,0.9)', lw: 2 });
        } else {
          d.circle(W - 39, yy + 3, 3, { fill: 'rgba(255,255,255,0.18)' });
        }
      }

      d.shader('grain', { amount: p.grain });
    }
  });

})();
