/* 复刻自：src/动画系统/卡片陈列/纪录片双屏/纪录片双屏场景.tsx
   原片：左边 55% 是一条向右渐隐的底图（原本是 #8a9ba8 占位块，等着换成footage），
        右边是一张 46%×82% 的奶油纸卡，multiply 混合、1.5px 模糊、径向遮罩，
        轻微 rotateY 侧立；卡内 5 根柱子生长、标题被黄色荧光笔从左划到右。
   复刻：底图换成本项目里的 korea-factory.jpg（这段文案本来就是韩国财阀），
        渐隐用「底图 + 底色线性渐变盖一层」实现，等价于原片的 mask-image；
        纸卡先画到离屏 canvas，再套径向遮罩 + 模糊 + 仿射变换贴回主画布。
   一处偏离：原片纸卡是 mix-blend-mode: multiply + opacity 0.7，
        在深色底上会把整张卡吃掉，这里改成 0.92 的普通叠合，观感更接近成片。 */
(function () {

  var PHOTO = 'assets/korea-factory.jpg';
  var SERIF_CN = '"Songti SC","STSong","SimSun",serif';
  var HEAD = '"Songti SC","STZhongsong","SimSun",serif';

  var off = null, offCtx = null;

  function ensureOff(w, h) {
    if (!off) { off = document.createElement('canvas'); offCtx = off.getContext('2d'); }
    if (off.width !== w || off.height !== h) { off.width = w; off.height = h; }
    return off;
  }

  function rng(v, a, b, c, e) { return lerp(c, e, clamp((v - a) / Math.max(1e-6, b - a), 0, 1)); }

  Clip({
    name: '⑥ 纪录片双场景',
    sub: 'Documentary · 纸卡侧立 + 荧光笔',
    from: 'src/动画系统/卡片陈列/纪录片双屏/纪录片双屏场景.tsx',
    meta: { w: 1920, h: 1080, fps: 30, duration: 7, bg: '#0e1110' },

    params: {
      footage: { type: 'boolean', label: '用实拍底图', default: true },
      panel: { type: 'number', label: '左侧宽度%', default: 55, min: 30, max: 70, step: 1 },
      mark: { type: 'color', label: '荧光笔色', default: '#ffeb3b' }
    },

    render: function (d, f, p) {
      var W = f.w, H = f.h, frame = f.frame;

      /* ---------- 底 ---------- */
      d.bg('#0e1110');
      d.radial(W * 0.22, H * 0.5, W * 0.55, { from: 'rgba(140,160,175,0.10)', to: 'rgba(0,0,0,0)' });

      /* ---------- 左：纪录片底图 ---------- */
      var pw = W * (p.panel / 100);
      var intro = easeOut(clamp(frame / 45, 0, 1));
      var dx = rng(frame, 0, 120, 0, -40);

      d.group({ x: dx, opacity: intro }, function () {
        if (p.footage !== false) {
          d.clip(-80, -20, pw + 80, H + 40, 0, function () {
            d.img(PHOTO, -80, -20, pw + 80, H + 40, { fit: 'cover', fitBlur: 0 });
          });
          // 压暗 + 去饱和
          d.rect(-80, -20, pw + 80, H + 40, { fill: 'rgba(12,14,13,0.42)' });
          d.rect(-80, -20, pw + 80, H + 40, { fill: 'rgba(150,175,190,0.10)' });
        } else {
          d.rect(-80, -20, pw + 80, H + 40, { fill: '#8a9ba8' });
        }
        // 向右渐隐：底色线性盖层（等价于原片的 mask-image）
        d.rect(-80, -20, pw + 80, H + 40, {
          fill: d.grad(0, 0, pw, 0, [
            ['rgba(14,17,16,0)', 0.30],
            ['rgba(14,17,16,0.72)', 0.66],
            ['rgba(14,17,16,1)', 0.85]
          ])
        });
      });

      /* ---------- 右：纸卡 ---------- */
      var cw = Math.round(W * 0.46), ch = Math.round(H * 0.82);
      var cx0 = W * 0.96 - cw / 2, cy0 = H * 0.09 + ch / 2;

      var opacity = rng(frame, 15, 120, 0, 0.92);
      var slide = rng(frame, 0, 120, 100, 0);
      var ry = rng(frame, 0, 120, -22, -18);
      var tz = rng(frame, 0, 120, 60, 40);

      var canvasOff = ensureOff(cw, ch);
      var dc = Vibe.makeD(offCtx, cw, ch, f);

      offCtx.setTransform(1, 0, 0, 1, 0, 0);
      offCtx.clearRect(0, 0, cw, ch);
      offCtx.fillStyle = '#F5F2E9';
      offCtx.fillRect(0, 0, cw, ch);

      var padX = 55, padY = 50;
      var innerW = cw - padX * 2;

      /* 柱状图 */
      var barsH = 180, baseY = padY + barsH - 12;
      var heights = [60, 100, 80, 140, 110];
      var gap = 12, bw = (innerW - gap * 4) / 5;
      for (var i = 0; i < 5; i++) {
        var grow = rng(frame, 40 + i * 5, 70 + i * 5, 0, heights[i]);
        dc.rect(padX + i * (bw + gap), baseY - grow, bw, grow, { fill: '#333' });
      }
      dc.rect(padX, padY + barsH - 1, innerW, 1, { fill: '#dddddd' });

      /* 标题 + 荧光笔 */
      var headText = '由于财阀的激进扩张以及金融监管的宽松，三十大财阀的负债权益比率高达 500%。';
      var hSize = 36;
      var hLines = dc.wrap(headText, innerW, { size: hSize, weight: 700, font: HEAD });
      var lineH = hSize * 1.4;
      var textTop = padY + barsH + 30;
      var textH = hLines.length * lineH;

      var markW = rng(frame, 80, 110, 0, 100) / 100;
      dc.rect(padX, textTop + textH - 5 - 28, innerW * markW, 28, { fill: p.mark, blend: 'multiply', opacity: 0.85 });

      for (var j = 0; j < hLines.length; j++) {
        dc.text(hLines[j], {
          x: padX, y: textTop + j * lineH + lineH / 2,
          size: hSize, weight: 700, fill: '#000', font: HEAD
        });
      }

      /* 英文 + 出处 */
      var en = "As a result of the chaebols' aggressive expansion and lax financial supervision, the debt/equity ratio was 500 percent.";
      var enLines = dc.wrap(en, innerW, { size: 20, font: SERIF_CN });
      var enTop = textTop + textH + 30;
      for (var k = 0; k < enLines.length; k++) {
        dc.text(enLines[k], {
          x: padX, y: enTop + k * 32 + 16, size: 20, fill: 'rgba(68,68,68,0.85)', font: SERIF_CN
        });
      }
      var src = '* Source: Financial Supervisory Service Report 1997';
      dc.text(src, { x: padX, y: enTop + enLines.length * 32 + 22, size: 15, fill: 'rgba(68,68,68,0.8)', font: SERIF_CN });

      /* 纸张质感：一点点暖色渐变 + 边缘暗角 */
      dc.rect(0, 0, cw, ch, {
        fill: dc.grad(0, 0, cw * 0.4, ch, [['rgba(255,255,255,0.35)', 0], ['rgba(226,220,205,0.18)', 1]])
      });

      /* 径向遮罩（等价 mask-image: radial-gradient(circle, black 70%, transparent 100%)） */
      offCtx.save();
      offCtx.globalCompositeOperation = 'destination-in';
      var rg = offCtx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.18, cw / 2, ch / 2, Math.max(cw, ch) * 0.72);
      rg.addColorStop(0, 'rgba(0,0,0,1)');
      rg.addColorStop(0.78, 'rgba(0,0,0,1)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      offCtx.fillStyle = rg;
      offCtx.fillRect(0, 0, cw, ch);
      offCtx.restore();

      /* 贴回主画布：仿 rotateY 的横向压缩 + 轻微错切 */
      var rad = Math.abs(ry) * Math.PI / 180;
      var sx = Math.cos(rad) * (1 + tz / 1200);
      d.raw(function (ctx) {
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.filter = 'blur(1.5px)';
        ctx.translate(cx0 + slide, cy0);
        ctx.transform(sx, 0, -0.028, 1, 0, 0);
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 60;
        ctx.shadowOffsetY = 26;
        ctx.drawImage(canvasOff, -cw / 2, -ch / 2, cw, ch);
        ctx.restore();
      });

      /* ---------- 胶片 ---------- */
      d.shader('vignette', { amount: 0.34 });
      d.shader('grain', { amount: 0.05 });
    }
  });

})();
