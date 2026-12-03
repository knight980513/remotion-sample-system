/* 复刻自：src/动画系统/卡片陈列/日本半导体/（主场景 + 公司卡片 + 流动线条 + 飘动旗帜背景）
   原片：背景是 24 行竖直切片的「金属旗面」，每行按正弦波错位再叠 20px 背景模糊；
        5 张公司小卡 + 1 张主卡摆在 rotateX(25°→20°) 的 3D 平面上，
        弹簧落位后 5 条红色粗线从上排呈弧形汇到主卡。
   复刻：旗面在离屏 canvas 上逐行贝塞尔曲线填充（等价 SVG 的 clipPath 行切），
        再整体 blur 一次贴回主画布 —— 比逐层模糊快得多；
        3D 平面用手写透视（绕 X 轴倾斜 + 1500 焦距），卡片内容按 cos(θ) 竖向压扁。 */
(function () {

  var COMPANIES = [
    { name: 'Fujitsu', cn: '富士通' },
    { name: 'Toshiba', cn: '东芝' },
    { name: 'NEC', cn: '日本电气' },
    { name: 'Hitachi', cn: '日立' },
    { name: 'Mitsubishi', cn: '三菱电机' }
  ];
  var MAIN = { name: 'ELPIDA', cn: '尔必达' };

  var CARD_X = [200, 560, 960, 1360, 1720];
  var TOP_Y = 180, MAIN_Y = 720;
  var CARD_W = 260, CARD_H = 150, MAIN_W = 480, MAIN_H = 250;

  function rng(v, a, b, c, e) { return lerp(c, e, clamp((v - a) / Math.max(1e-6, b - a), 0, 1)); }

  var FLAG = null, FCTX = null;
  function ensureFlag(w, h) {
    if (!FLAG) { FLAG = document.createElement('canvas'); FCTX = FLAG.getContext('2d'); }
    FLAG.width = w; FLAG.height = h;
    return FLAG;
  }

  function drawFlag(w, h, frame) {
    var rows = 24, rowH = h / rows, t = frame * 0.03;
    FCTX.setTransform(1, 0, 0, 1, 0, 0);
    FCTX.clearRect(0, 0, w, h);
    var wave = function (base, phase, isNext) {
      var o = isNext ? 0.3 : 0;
      return {
        l: 200 * Math.sin(t + phase + o) + 100 * Math.sin(t * 0.7 + (phase + o) * 1.3),
        c: 240 * Math.sin(t + phase + 0.5 + o) + 120 * Math.sin(t * 0.6 + (phase + o) * 1.5 + 1),
        r: 180 * Math.sin(t + phase + 1 + o) + 80 * Math.sin(t * 0.8 + (phase + o) * 1.1 + 2)
      };
    };
    for (var i = 0; i < rows; i++) {
      var baseY = i * rowH, phase = i * 0.6;
      var a = wave(baseY, phase, false), b = wave(baseY + rowH, phase, true);
      FCTX.save();
      FCTX.beginPath();
      FCTX.rect(0, baseY, w, rowH + 1);
      FCTX.clip();
      FCTX.beginPath();
      FCTX.moveTo(0, baseY + a.l);
      FCTX.bezierCurveTo(w * 0.25, baseY + a.c, w * 0.75, baseY + a.c, w, baseY + a.r);
      FCTX.lineTo(w, baseY + rowH + b.r);
      FCTX.bezierCurveTo(w * 0.75, baseY + rowH + b.c, w * 0.25, baseY + rowH + b.c, 0, baseY + rowH + b.l);
      FCTX.closePath();
      var v = Math.round(60 + (i / rows) * 20);
      FCTX.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      FCTX.fill();
      FCTX.restore();
    }
    // 银色斜向高光
    var g = FCTX.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#d4d4d4');
    g.addColorStop(0.3, '#b0b0b0');
    g.addColorStop(0.7, '#c8c8c8');
    g.addColorStop(1, '#a0a0a0');
    FCTX.save();
    FCTX.globalAlpha = 0.3;
    FCTX.fillStyle = g;
    FCTX.fillRect(0, 0, w, h);
    FCTX.restore();
  }

  function companyCard(d, name, cn, isMain, entrance, alpha, sq) {
    var w = isMain ? MAIN_W : CARD_W;
    var h = isMain ? MAIN_H : CARD_H;
    var sc = entrance * (isMain ? 1 : 1);
    d.group({ x: 0, y: 0, scaleX: sc, scaleY: sc * sq, opacity: alpha }, function () {
      d.rect(-w / 2, -h / 2, w, h, {
        fill: 'rgba(255,255,255,0.92)',
        radius: 14,
        stroke: 'rgba(255,255,255,0.3)',
        lw: 1,
        shadow: { color: 'rgba(0,0,0,0.25)', blur: 60, y: 25 }
      });
      var cnSize = isMain ? 28 : 17;
      var nameSize = isMain ? 52 : 32;
      var blockH = cnSize * 1.2 + 8 + nameSize * 1.2;
      d.text(cn, {
        x: 0, y: -blockH / 2 + cnSize * 0.6, size: cnSize, weight: 400,
        fill: '#666', align: 'center'
      });
      d.text(name, {
        x: 0, y: -blockH / 2 + cnSize * 1.2 + 8 + nameSize * 0.6, size: nameSize, weight: 900,
        fill: isMain ? '#004a99' : '#333', align: 'center', spacing: nameSize * 0.05,
        font: 'Arial Black,Arial,sans-serif'
      });
    });
  }

  Clip({
    name: '⑦ 日本半导体',
    sub: 'Japan Semi · 金属旗面 + 汇流线',
    from: 'src/动画系统/卡片陈列/日本半导体/主场景.tsx',
    meta: { w: 1920, h: 1080, fps: 30, duration: 5, bg: '#d6d6d6' },

    params: {
      tilt: { type: 'number', label: '平面倾角', default: 25, min: 8, max: 40, step: 1 },
      push: { type: 'number', label: '推镜距离', default: 100, min: 0, max: 260, step: 10 },
      line: { type: 'number', label: '汇流线宽', default: 36, min: 10, max: 70, step: 2 }
    },

    render: function (d, f, p) {
      var W = f.w, H = f.h, frame = f.frame;
      var total = Math.max(1, Math.round(f.duration * f.fps));

      /* ---------- 金属旗面 ---------- */
      var flag = ensureFlag(W, H);
      drawFlag(W, H, frame);
      d.raw(function (ctx) {
        ctx.save();
        ctx.filter = 'blur(20px)';
        ctx.drawImage(flag, -24, -24, W + 48, H + 48);
        ctx.restore();
      });
      d.rect(0, 0, W, H, { fill: 'rgba(255,255,255,0.06)' });

      /* ---------- 透视平面 ---------- */
      var rotDeg = rng(frame, 0, total, p.tilt, Math.max(8, p.tilt - 5));
      var camZ = rng(frame, 0, total, 0, p.push);
      var cosR = Math.cos(rotDeg * Math.PI / 180);
      var sinR = Math.sin(rotDeg * Math.PI / 180);
      var D = 1500, CY = H / 2;

      function proj(x, y) {
        var dy = (y - 50) - CY;
        var yr = dy * cosR;
        var zr = dy * sinR + camZ;
        var k = D / Math.max(1, D - zr);
        return { x: W / 2 + (x - W / 2) * k, y: CY + yr * k, k: k };
      }

      /* 5 张上排卡片 */
      for (var i = 0; i < COMPANIES.length; i++) {
        var c = COMPANIES[i];
        var pc = proj(CARD_X[i], TOP_Y + CARD_H / 2);
        var delay = i * 5;
        var ent = spring({ frame: frame - delay, fps: 30, stiffness: 100, damping: 10 });
        var op = rng(frame, delay, delay + 10, 0, 1);
        if (op <= 0.004) continue;
        d.group({ x: pc.x, y: pc.y, scale: pc.k }, function () {
          companyCard(d, c.name, c.cn, false, ent, op, cosR);
        });
      }

      /* 汇流线（在卡片之上、主卡之下） */
      var prog = rng(frame, 40, 80, 0, 1);
      if (prog > 0.001) {
        var grad = d.grad(0, proj(0, 370).y, 0, proj(0, 690).y, [
          ['rgba(200,30,30,0.20)', 0], ['rgba(200,30,30,0.80)', 1]
        ]);
        for (var j = 0; j < CARD_X.length; j++) {
          var x0 = CARD_X[j], y0 = 370, x1 = 960, y1 = 690;
          var c1x = (x0 + x1) / 2, c1y = (y0 + y1) / 2;
          var pts = [];
          for (var s = 0; s <= 40; s++) {
            var t = s / 40;
            // 两段二次贝塞尔：M x0,y0 Q c1x,y0+80, c1x,c1y Q c1x,y1-80, x1,y1
            var px, py;
            if (t < 0.5) {
              var u = t * 2;
              px = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * c1x + u * u * c1x;
              py = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + 80) + u * u * c1y;
            } else {
              var v = (t - 0.5) * 2;
              px = (1 - v) * (1 - v) * c1x + 2 * (1 - v) * v * c1x + v * v * x1;
              py = (1 - v) * (1 - v) * c1y + 2 * (1 - v) * v * (y1 - 80) + v * v * y1;
            }
            var pp = proj(px, py);
            pts.push([pp.x, pp.y]);
          }
          d.polyline(pts, {
            stroke: grad,
            lw: (j === 2 ? 44 : p.line) * proj(0, 530).k,
            opacity: 0.9, blur: 2.5, cap: 'round', progress: prog
          });
        }
      }

      /* 主卡 */
      var pm = proj(960, MAIN_Y + MAIN_H / 2);
      var entM = spring({ frame: frame - 75, fps: 30, stiffness: 100, damping: 10 });
      var opM = rng(frame, 75, 85, 0, 1);
      if (opM > 0.004) {
        d.group({ x: pm.x, y: pm.y, scale: pm.k }, function () {
          companyCard(d, MAIN.name, MAIN.cn, true, entM, opM, cosR);
        });
      }

      d.shader('vignette', { amount: 0.3 });
    }
  });

})();
