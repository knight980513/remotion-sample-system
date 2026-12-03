/* ============================================================================
   Vibe Repl Engine —— 本地直读、零构建、零服务器
   把 Remotion 里那套「帧 → 画面」的思路，换成 Canvas2D 的立即模式绘制。
   每个复刻片段 = 一个 Clip({ meta, params, render(d, f, p) })
   ========================================================================== */
(function () {
  'use strict';

  var FONT = '"PingFang SC","Microsoft YaHei","Noto Sans SC",Inter,system-ui,sans-serif';
  var MONO = '"JetBrains Mono",Consolas,"SF Mono",Menlo,monospace';

  /* ------------------------------ 数学 ------------------------------ */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function map(v, a, b, c, d) { return c + (d - c) * ((v - a) / ((b - a) || 1)); }
  function easeIn(t) { return t * t * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function expoOut(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  function backOut(t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function sx(t) { return ((ax * t + bx) * t + cx) * t; }
    function sy(t) { return ((ay * t + by) * t + cy) * t; }
    function dx(t) { return (3 * ax * t + 2 * bx) * t + cx; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 8; i++) {
        var e = sx(t) - x;
        if (Math.abs(e) < 1e-4) break;
        var d = dx(t);
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      return sy(clamp(t, 0, 1));
    };
  }
  var INOUT = bezier(0.65, 0, 0.35, 1);
  var SOFT = bezier(0.33, 1, 0.68, 1);

  function hash(n) {
    n = (n | 0) + 0x6D2B79F5;
    var t = n;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function rand(seed) { return hash(Math.floor((seed || 0) * 1000003) ^ 0x9E3779B9); }
  function noise(seed, t) {
    var i = Math.floor(t), f = t - i;
    var a = hash((seed | 0) * 374761393 + (i | 0) * 668265263 | 0);
    var b = hash((seed | 0) * 374761393 + (i + 1 | 0) * 668265263 | 0);
    var u = f * f * (3 - 2 * f);
    return a + (b - a) * u;
  }
  function spring(o) {
    o = o || {};
    var frame = o.frame || 0, fps = o.fps || 60;
    var damping = o.damping == null ? 14 : o.damping;
    var stiffness = o.stiffness == null ? 100 : o.stiffness;
    var mass = o.mass || 1;
    var from = o.from == null ? 0 : o.from, to = o.to == null ? 1 : o.to;
    var t = frame / fps - (o.delay || 0);
    if (t <= 0) return from;
    var w0 = Math.sqrt(stiffness / mass);
    var z = damping / (2 * Math.sqrt(stiffness * mass));
    var x;
    if (z < 1) {
      var wd = w0 * Math.sqrt(1 - z * z);
      x = 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
    } else if (Math.abs(z - 1) < 1e-6) {
      x = 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    } else {
      var r1 = -w0 * (z - Math.sqrt(z * z - 1)), r2 = -w0 * (z + Math.sqrt(z * z - 1));
      x = 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
    }
    return from + (to - from) * x;
  }

  /* ------------------------------ 颜色 ------------------------------ */
  function parseColor(c) {
    if (typeof c !== 'string') return [255, 255, 255, 1];
    c = c.trim();
    if (c.charAt(0) === '#') {
      var h = c.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      if (h.length === 8) {
        var n8 = parseInt(h, 16);
        return [(n8 >>> 24) & 255, (n8 >>> 16) & 255, (n8 >>> 8) & 255, (n8 & 255) / 255];
      }
      var n = parseInt(h, 16);
      return [(n >>> 16) & 255, (n >>> 8) & 255, n & 255, 1];
    }
    var m = c.match(/rgba?\(([^)]+)\)/);
    if (m) {
      var p = m[1].split(',').map(Number);
      return [p[0] || 0, p[1] || 0, p[2] || 0, p[3] == null ? 1 : p[3]];
    }
    return [255, 255, 255, 1];
  }
  function rgba(c, a) {
    var k = parseColor(c);
    return 'rgba(' + k[0] + ',' + k[1] + ',' + k[2] + ',' + (a == null ? k[3] : a) + ')';
  }
  function mixColor(a, b, t) {
    var c1 = parseColor(a), c2 = parseColor(b);
    return 'rgba(' + Math.round(lerp(c1[0], c2[0], t)) + ',' + Math.round(lerp(c1[1], c2[1], t)) + ',' +
      Math.round(lerp(c1[2], c2[2], t)) + ',' + lerp(c1[3], c2[3], t).toFixed(3) + ')';
  }

  var H = {
    clamp: clamp, lerp: lerp, map: map, spring: spring, rand: rand, noise: noise,
    easeIn: easeIn, easeOut: easeOut, easeInOut: easeInOut, expoOut: expoOut, backOut: backOut,
    bezier: bezier, INOUT: INOUT, SOFT: SOFT, mixColor: mixColor, rgba: rgba, parseColor: parseColor
  };

  /* ------------------------------ 资源 ------------------------------ */
  /* 素材加载：跨目录（../public）在 http 预览面板里会被拦，所以统一走 assets/。
     这里做三件事：
       1) 候选链回退 —— assets/x 失败时再试 ../public/x
       2) 状态记录   —— Vibe.assets 能查到每个素材是 ok / loading / fail
       3) 失败可见   —— D.img 画虚线占位 + 文案，不再静默留白                 */
  var IMG = {};
  var ASSET_STATE = {};   // src -> { state:'ok'|'loading'|'fail', el }

  function assetCandidates(src) {
    var list = [src];
    if (src.indexOf('assets/') === 0) list.push('../public/' + src.slice(7));
    return list;
  }

  function loadImg(src) {
    if (IMG[src]) return IMG[src];
    var cands = assetCandidates(src);
    var rec = { state: 'loading', el: null, src: src, tried: [] };

    var im = new Image();
    im.__idx = 0;
    im.__cands = cands;
    im.onload = function () {
      if (!im.naturalWidth) return;      // 空文件 / 解不出来
      rec.state = 'ok';
      rec.el = im;
      rec.resolved = im.__cands[im.__idx];
    };
    im.onerror = function () {
      rec.tried.push(im.__cands[im.__idx]);
      im.__idx++;
      if (im.__idx < im.__cands.length) {
        im.src = im.__cands[im.__idx];   // 换下一个候选
      } else {
        rec.state = 'fail';
      }
    };
    im.src = cands[0];

    IMG[src] = im;
    ASSET_STATE[src] = rec;
    return im;
  }

  /* 判一个素材元素到底能不能画 */
  function assetReady(el) {
    if (!el) return false;
    if (el.tagName === 'VIDEO') return el.readyState >= 2;
    if (el.tagName === 'IMG') return !!(el.complete && el.naturalWidth);
    return !!(el.complete && el.naturalWidth);
  }

  /* 噪点贴图缓存必须放在 makeD 外面：留在里面的话每次渲染都会新建一个空表，
     等于每帧重新生成 128×128 的噪声位图（131072 字节 + 6 张离屏 canvas）。 */
  var GRAIN = {};

  /* ------------------------------ 绘制器 ------------------------------ */
  function makeD(ctx, W, Hh, f) {
    var D = {};

    D.w = W; D.h = Hh;

    function applyBlend(o) {
      if (o && o.blend) ctx.globalCompositeOperation = o.blend;
    }
    function roundPath(x, y, w, h, r) {
      r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    D.raw = function (fn) { fn(ctx); };

    D.bg = function (c) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, Hh); };

    D.rect = function (x, y, w, h, o) {
      o = o || {};
      ctx.save();
      if (o.opacity != null) ctx.globalAlpha *= o.opacity;
      applyBlend(o);
      if (o.blur) ctx.filter = 'blur(' + o.blur + 'px)';
      if (o.shadow) {
        ctx.shadowColor = o.shadow.color || 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = o.shadow.blur == null ? 30 : o.shadow.blur;
        ctx.shadowOffsetY = o.shadow.y == null ? 12 : o.shadow.y;
      }
      if (o.rotate) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(o.rotate * Math.PI / 180); ctx.translate(-x - w / 2, -y - h / 2); }
      if (o.radius) roundPath(x, y, w, h, o.radius); else { ctx.beginPath(); ctx.rect(x, y, w, h); }
      if (o.fill != null) { ctx.fillStyle = o.fill; ctx.fill(); }
      if (o.stroke != null) {
        ctx.strokeStyle = o.stroke;
        ctx.lineWidth = o.lw == null ? 2 : o.lw;
        ctx.stroke();
      }
      ctx.restore();
    };

    D.circle = function (cx, cy, r, o) {
      o = o || {};
      ctx.save();
      if (o.opacity != null) ctx.globalAlpha *= o.opacity;
      applyBlend(o);
      if (o.blur) ctx.filter = 'blur(' + o.blur + 'px)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (o.fill != null) { ctx.fillStyle = o.fill; ctx.fill(); }
      if (o.stroke != null) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw == null ? 2 : o.lw; ctx.stroke(); }
      ctx.restore();
    };

    D.ellipse = function (cx, cy, rx, ry, o) {
      o = o || {};
      ctx.save();
      if (o.opacity != null) ctx.globalAlpha *= o.opacity;
      applyBlend(o);
      if (o.blur) ctx.filter = 'blur(' + o.blur + 'px)';
      if (o.rotate) { ctx.translate(cx, cy); ctx.rotate(o.rotate * Math.PI / 180); ctx.translate(-cx, -cy); }
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      if (o.fill != null) { ctx.fillStyle = o.fill; ctx.fill(); }
      if (o.stroke != null) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw == null ? 2 : o.lw; ctx.stroke(); }
      ctx.restore();
    };

    D.line = function (x1, y1, x2, y2, o) {
      o = o || {};
      ctx.save();
      if (o.opacity != null) ctx.globalAlpha *= o.opacity;
      applyBlend(o);
      if (o.dash) ctx.setLineDash(o.dash);
      if (o.cap) ctx.lineCap = o.cap;
      ctx.strokeStyle = o.stroke || '#fff';
      ctx.lineWidth = o.lw == null ? 2 : o.lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.restore();
    };

    D.polyline = function (pts, o) {
      o = o || {};
      if (!pts || !pts.length) return;
      ctx.save();
      if (o.opacity != null) ctx.globalAlpha *= o.opacity;
      applyBlend(o);
      if (o.blur) ctx.filter = 'blur(' + o.blur + 'px)';
      ctx.strokeStyle = o.stroke || '#fff';
      ctx.lineWidth = o.lw == null ? 2 : o.lw;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (o.dash) ctx.setLineDash(o.dash);
      var n = pts.length;
      var upto = o.progress == null ? n - 1 : (n - 1) * clamp(o.progress, 0, 1);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < n; i++) {
        if (i <= upto) ctx.lineTo(pts[i][0], pts[i][1]);
        else {
          var k = upto - (i - 1);
          if (k > 0) ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k));
          break;
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    D.path = function (dstr, o) {
      o = o || {};
      ctx.save();
      if (o.opacity != null) ctx.globalAlpha *= o.opacity;
      applyBlend(o);
      if (o.blur) ctx.filter = 'blur(' + o.blur + 'px)';
      var p = new Path2D(dstr);
      if (o.fill != null) { ctx.fillStyle = o.fill; ctx.fill(p); }
      if (o.stroke != null) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw == null ? 2 : o.lw; ctx.stroke(p); }
      ctx.restore();
    };

    D.text = function (str, o) {
      o = o || {};
      str = str == null ? '' : String(str);
      var size = o.size || 32, weight = o.weight || 400;
      var fam = o.font || FONT;
      var sp = o.spacing || 0;
      var alpha = o.opacity == null ? 1 : o.opacity;
      ctx.save();
      ctx.font = weight + ' ' + size + 'px ' + fam;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      applyBlend(o);
      if (o.blur) ctx.filter = 'blur(' + o.blur + 'px)';
      if (o.shadow) {
        ctx.shadowColor = o.shadow.color || 'rgba(0,0,0,0.7)';
        ctx.shadowBlur = o.shadow.blur == null ? 6 : o.shadow.blur;
        ctx.shadowOffsetY = o.shadow.y == null ? 0 : o.shadow.y;
      }

      var chars = Array.from(str);
      var widths = [], total = 0;

      /* 快速路径：没有字间距、没有逐字动画、没有描边时，整串一次画完。
         逐字绘制是为了支持 spacing / stagger，但普通文案不该付这个代价
         （一条 20 字标题原来要 20 次 measureText + 20 次 fillText + 20 次 save）。 */
      var fast = !sp && !o.anim && !o.stroke && !o.perChar;
      if (fast) {
        total = ctx.measureText(str).width;
        var fx = o.x;
        if (o.align === 'center') fx -= total / 2;
        else if (o.align === 'right') fx -= total;
        if (alpha > 0.002) {
          ctx.globalAlpha *= alpha;
          ctx.fillStyle = o.fill || '#fff';
          ctx.fillText(str, fx, o.y);
        }
        ctx.restore();
        return;
      }

      for (var i = 0; i < chars.length; i++) {
        var w = ctx.measureText(chars[i]).width;
        widths.push(w); total += w;
      }
      total += sp * Math.max(0, chars.length - 1);
      var x = o.x;
      if (o.align === 'center') x -= total / 2;
      else if (o.align === 'right') x -= total;
      var y = o.y;

      var show = chars.length;
      if (o.anim && o.anim.type === 'typewriter') {
        var dur = o.anim.dur == null ? 0.9 : o.anim.dur;
        var dly = o.anim.delay || 0;
        var k = clamp((f.t - dly) / dur, 0, 1);
        show = Math.floor(k * chars.length + 0.0001);
      }

      var baseAlpha = ctx.globalAlpha;
      var fillStyle = o.fill || '#fff';
      ctx.fillStyle = fillStyle;

      for (var j = 0; j < chars.length; j++) {
        var a = alpha, dy = 0, sc = 1;
        if (o.anim) {
          var an = o.anim, dl = an.delay || 0;
          var du = an.dur == null ? 0.7 : an.dur;
          var pr = clamp((f.t - dl) / du, 0, 1);
          if (an.type === 'slideUp') { a *= pr; dy = (1 - easeOut(pr)) * ((an.from && an.from.y) || 24); }
          else if (an.type === 'scaleIn') { a *= pr; sc = lerp(0.85, 1, backOut(pr)); }
          else { a *= pr; }
        }
        if (j >= show) break;
        if (a <= 0.002) { x += widths[j] + sp; continue; }

        /* 只在真的要缩放时才 save/restore；纯逐字排版的字省掉这一对开销 */
        if (sc !== 1) {
          ctx.save();
          ctx.translate(x + widths[j] / 2, y + dy);
          ctx.scale(sc, sc);
          ctx.translate(-(x + widths[j] / 2), -(y + dy));
          ctx.globalAlpha = baseAlpha * a;
        } else {
          ctx.globalAlpha = baseAlpha * a;
        }
        ctx.fillText(chars[j], x, y + dy);
        if (o.stroke) {
          ctx.strokeStyle = o.stroke;
          ctx.lineWidth = o.lw == null ? 1.5 : o.lw;
          ctx.strokeText(chars[j], x, y + dy);
        }
        if (sc !== 1) ctx.restore();
        x += widths[j] + sp;
      }
      ctx.globalAlpha = baseAlpha;
      ctx.restore();
    };

    D.measure = function (str, o) {
      o = o || {};
      ctx.save();
      ctx.font = (o.weight || 400) + ' ' + (o.size || 32) + 'px ' + (o.font || FONT);
      str = String(str);
      var total;
      if (o.spacing) {
        var chars = Array.from(str);
        total = 0;
        for (var i = 0; i < chars.length; i++) total += ctx.measureText(chars[i]).width;
        total += o.spacing * Math.max(0, chars.length - 1);
      } else {
        total = ctx.measureText(str).width;
      }
      ctx.restore();
      return total;
    };

    /* 按 maxW 折行；纯英文按词断，中日文按字断。返回行数组 */
    D.wrap = function (str, maxW, o) {
      o = o || {};
      var size = o.size || 32, weight = o.weight || 400, fam = o.font || FONT, sp = o.spacing || 0;
      ctx.save();
      ctx.font = weight + ' ' + size + 'px ' + fam;
      str = str == null ? '' : String(str);
      var cjk = /[\u3000-\u9fff\uff00-\uffef]/.test(str);
      var units = cjk ? Array.from(str) : (str.match(/[^\s]+|\s+/g) || []);
      var lines = [], cur = '', curW = 0;
      for (var i = 0; i < units.length; i++) {
        var u = units[i];
        if (u === '\n') { lines.push(cur); cur = ''; curW = 0; continue; }
        var uw = ctx.measureText(u).width + (u === ' ' ? 0 : sp);
        if (curW + uw > maxW && cur !== '') {
          if (!cjk && /^\s+$/.test(u)) { lines.push(cur); cur = ''; curW = 0; continue; }
          lines.push(cur); cur = u; curW = uw;
        } else { cur += u; curW += uw; }
      }
      if (cur !== '') lines.push(cur);
      ctx.restore();
      return lines;
    };

    D.img = function (src, x, y, w, h, o) {
      o = o || {};
      var el = typeof src === 'string' ? loadImg(src) : src;
      var ready = assetReady(el);

      /* 加载不出来就画个可见的占位，不然整段画面像"没做"一样 */
      if (!ready) {
        var st = (typeof src === 'string' && ASSET_STATE[src]) || null;
        var failed = st ? st.state === 'fail' : (el && el.tagName === 'IMG' && el.complete && !el.naturalWidth);
        if (!failed) return;             // 还在加载，先不画（下一帧就有）
        ctx.save();
        if (o.opacity != null) ctx.globalAlpha *= o.opacity;
        ctx.fillStyle = 'rgba(255,80,80,0.07)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(255,90,90,0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,140,140,0.9)';
        ctx.font = '500 14px ' + MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('素材缺失 · ' + String(src).split('/').pop(), x + w / 2, y + h / 2);
        ctx.restore();
        return;
      }

      var sw = el.videoWidth || el.naturalWidth, sh = el.videoHeight || el.naturalHeight;
      ctx.save();
      if (o.opacity != null) ctx.globalAlpha *= o.opacity;
      applyBlend(o);
      if (o.blur) ctx.filter = 'blur(' + o.blur + 'px)';
      if (o.radius) { roundPath(x, y, w, h, o.radius); ctx.clip(); }
      if (o.fit === 'cover') {
        var s = Math.max(w / sw, h / sh);
        var dw = sw * s, dh = sh * s;
        ctx.drawImage(el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      } else {
        ctx.drawImage(el, x, y, w, h);
      }
      ctx.restore();
    };

    D.group = function (o, fn) {
      o = o || {};
      ctx.save();
      ctx.translate(o.x || 0, o.y || 0);
      if (o.rotate) ctx.rotate(o.rotate * Math.PI / 180);
      var sx = o.scaleX == null ? (o.scale == null ? 1 : o.scale) : o.scaleX;
      var sy = o.scaleY == null ? (o.scale == null ? 1 : o.scale) : o.scaleY;
      if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
      if (o.opacity != null) ctx.globalAlpha *= o.opacity;
      fn();
      ctx.restore();
    };

    D.clip = function (x, y, w, h, r, fn) {
      ctx.save();
      if (r) roundPath(x, y, w, h, r); else { ctx.beginPath(); ctx.rect(x, y, w, h); }
      ctx.clip();
      fn();
      ctx.restore();
    };

    D.blur = function (px, fn) {
      ctx.save();
      ctx.filter = 'blur(' + px + 'px)';
      fn();
      ctx.restore();
    };

    D.grad = function (x0, y0, x1, y1, stops) {
      var g = ctx.createLinearGradient(x0, y0, x1, y1);
      (stops || []).forEach(function (s) {
        if (Array.isArray(s)) g.addColorStop(clamp(s[1], 0, 1), s[0]);
      });
      return g;
    };

    D.radial = function (cx, cy, r, o) {
      o = o || {};
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, o.from || 'rgba(255,255,255,0.25)');
      g.addColorStop(1, o.to || 'rgba(0,0,0,0)');
      ctx.save();
      if (o.blend) ctx.globalCompositeOperation = o.blend;
      if (o.opacity != null) ctx.globalAlpha *= o.opacity;
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
    };

    D.shader = function (name, u) {
      u = u || {};
      if (name === 'grain') {
        var seed = u.seed == null ? (Math.round(f.frame / 2) % 6) : u.seed;
        var c = GRAIN[seed];
        if (!c) {
          c = document.createElement('canvas');
          c.width = 128; c.height = 128;
          var g = c.getContext('2d');
          var img = g.createImageData(128, 128);
          for (var i = 0; i < img.data.length; i += 4) {
            var v = Math.floor(rand(seed + 11 + i) * 255);
            img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
          }
          g.putImageData(img, 0, 0);
          GRAIN[seed] = c;
        }
        var pat = ctx.createPattern(c, 'repeat');
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = u.amount == null ? 0.06 : u.amount;
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, W, Hh);
        ctx.restore();
      } else if (name === 'vignette') {
        var amt = u.amount == null ? 0.55 : u.amount;
        var gd = ctx.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.28, W / 2, Hh / 2, Math.max(W, Hh) * 0.75);
        gd.addColorStop(0, 'rgba(0,0,0,0)');
        gd.addColorStop(1, 'rgba(0,0,0,' + amt + ')');
        ctx.save();
        ctx.fillStyle = gd;
        ctx.fillRect(0, 0, W, Hh);
        ctx.restore();
      } else if (name === 'scanline') {
        ctx.save();
        ctx.globalAlpha = u.amount == null ? 0.08 : u.amount;
        ctx.fillStyle = u.color || '#000';
        for (var y = 0; y < Hh; y += u.gap || 4) ctx.fillRect(0, y, W, u.thick || 1.5);
        ctx.restore();
      }
    };

    return D;
  }

  /* ------------------------------ 播放器 ------------------------------ */
  var CLIPS = [];
  var state = {
    index: 0, frame: 0, playing: true, speed: 1,
    values: {}, clip: null, cfg: null, last: 0, fpsAvg: 0
  };

  var $ = function (s) { return document.querySelector(s); };
  var canvas, ctx;

  function emitValues() { return state.values; }

  function applyMeta() {
    var m = state.clip.meta || {};
    state.cfg = {
      w: Math.round(m.w || 1920), h: Math.round(m.h || 1080),
      fps: m.fps || 60, duration: m.duration || 5, bg: m.bg || '#000'
    };
    canvas.width = state.cfg.w;
    canvas.height = state.cfg.h;
    ctx = canvas.getContext('2d');
    state.values = {};
    var params = state.clip.params || {};
    Object.keys(params).forEach(function (k) {
      var s = params[k];
      state.values[k] = s && typeof s === 'object' ? s.default : s;
    });
    buildParams();
    var tc = $('#tc');
    if (tc) tc.textContent = '0.00 / ' + state.cfg.duration.toFixed(2) + 's';
    var sc = $('#scrub');
    if (sc) { sc.max = String(Math.round(state.cfg.duration * state.cfg.fps) - 1); sc.value = '0'; }
    var inf = $('#clip-info');
    if (inf) inf.textContent = state.cfg.w + '×' + state.cfg.h + ' · ' + state.cfg.fps + 'fps · ' + state.cfg.duration + 's';
    state.frame = 0;
  }

  function buildParams() {
    var box = $('#params');
    if (!box) return;
    var params = state.clip.params || {};
    var keys = Object.keys(params);
    if (!keys.length) { box.innerHTML = '<div class="empty">这个片段没有可调参数</div>'; return; }
    box.innerHTML = '';
    keys.forEach(function (k) {
      var s = params[k];
      var type = s && s.type ? s.type : typeof s === 'number' ? 'number' : typeof s === 'boolean' ? 'boolean' : 'text';
      var row = document.createElement('label');
      row.className = 'prow';
      var name = document.createElement('span');
      name.className = 'pname';
      name.textContent = (s && s.label) || k;
      row.appendChild(name);
      var v = state.values[k];
      if (type === 'number') {
        var wrap = document.createElement('div');
        wrap.className = 'pnum';
        var rng = document.createElement('input');
        rng.type = 'range';
        rng.min = s.min == null ? 0 : s.min;
        rng.max = s.max == null ? 100 : s.max;
        rng.step = s.step == null ? 1 : s.step;
        rng.value = v;
        var out = document.createElement('em');
        out.textContent = v;
        rng.oninput = function () { state.values[k] = Number(rng.value); out.textContent = rng.value; };
        wrap.appendChild(rng); wrap.appendChild(out);
        row.appendChild(wrap);
      } else if (type === 'color') {
        var col = document.createElement('input');
        col.type = 'color';
        col.value = v || '#ffffff';
        col.oninput = function () { state.values[k] = col.value; };
        row.appendChild(col);
      } else if (type === 'boolean') {
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = !!v;
        cb.onchange = function () { state.values[k] = cb.checked; };
        row.appendChild(cb);
      } else {
        var tx = document.createElement('input');
        tx.type = 'text';
        tx.value = v == null ? '' : v;
        tx.oninput = function () { state.values[k] = tx.value; };
        row.appendChild(tx);
      }
      box.appendChild(row);
    });
  }

  function selectClip(i) {
    state.index = i;
    state.clip = CLIPS[i];
    state.playing = true;
    applyMeta();
    document.querySelectorAll('#list .item').forEach(function (el, j) {
      el.classList.toggle('on', j === i);
    });
    var t = $('#clip-title');
    if (t) t.textContent = state.clip.name;
    var src = $('#clip-src');
    if (src) src.textContent = state.clip.from || '';
  }

  function renderFrame(frame) {
    if (!state.clip) return;
    var f = {
      frame: frame, t: frame / state.cfg.fps, fps: state.cfg.fps,
      w: state.cfg.w, h: state.cfg.h, duration: state.cfg.duration,
      progress: clamp(frame / Math.max(1, state.cfg.duration * state.cfg.fps - 1), 0, 1)
    };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.setLineDash([]);
    ctx.fillStyle = state.cfg.bg;
    ctx.fillRect(0, 0, state.cfg.w, state.cfg.h);
    try {
      state.clip.render(makeD(ctx, state.cfg.w, state.cfg.h, f), f, state.values);
    } catch (e) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,60,60,0.12)';
      ctx.fillRect(0, 0, state.cfg.w, 160);
      ctx.fillStyle = '#ff8080';
      ctx.font = '500 34px ' + MONO;
      ctx.fillText('渲染出错：' + (e && e.message), 60, 90);
      ctx.restore();
      throw e;
    }
  }

  function loop(ts) {
    if (!state.last) state.last = ts;
    var dt = Math.min(0.1, (ts - state.last) / 1000);
    state.last = ts;
    state.fpsAvg = state.fpsAvg * 0.9 + (1 / Math.max(dt, 0.001)) * 0.1;

    if (state.playing && state.clip) {
      state.frame += dt * state.cfg.fps * state.speed;
      var total = state.cfg.duration * state.cfg.fps;
      if (state.frame >= total) state.frame = state.frame % total;
    }
    var fr = Math.round(state.frame);
    try { renderFrame(fr); } catch (e) { state.playing = false; }

    var sc = $('#scrub');
    if (sc && document.activeElement !== sc) sc.value = String(fr);
    var tc = $('#tc');
    if (tc) tc.textContent = (fr / state.cfg.fps).toFixed(2) + ' / ' + state.cfg.duration.toFixed(2) + 's';
    var fm = $('#fps');
    if (fm) fm.textContent = Math.round(state.fpsAvg) + ' fps';
    var pb = $('#play');
    if (pb) pb.textContent = state.playing ? '❚❚' : '▶';
    requestAnimationFrame(loop);
  }

  /* ------------------------------ 对外 ------------------------------ */
  window.Clip = function (def) { CLIPS.push(def); };
  window.H = H;
  window.Vibe = {
    clips: CLIPS, makeD: makeD, H: H,
    assets: ASSET_STATE,
    assetStatus: function () {
      var out = { ok: 0, loading: 0, fail: 0, items: [] };
      for (var k in ASSET_STATE) {
        var r = ASSET_STATE[k];
        out[r.state] = (out[r.state] || 0) + 1;
        out.items.push({ src: k, state: r.state, resolved: r.resolved, tried: r.tried });
      }
      return out;
    },
    resolveAsset: function (src) { var r = ASSET_STATE[src]; return r && r.resolved ? r.resolved : src; },
    /* 图片预热：进页面就把会用到的大图读进来，避免切片段第一秒空白 */
    preload: function (list) {
      (list || []).forEach(function (s) { if (s && !/\.(mp4|webm|mov)$/i.test(s)) loadImg(s); });
    }
  };

  // 片段脚本是独立的 <script>，把常用工具放到全局，写起来更接近 Remotion 的手感
  ['clamp', 'lerp', 'map', 'spring', 'rand', 'noise', 'easeIn', 'easeOut', 'easeInOut',
    'expoOut', 'backOut', 'bezier', 'INOUT', 'SOFT', 'mixColor', 'rgba'].forEach(function (k) {
      window[k] = H[k];
    });

  window.VibeBoot = function () {
    canvas = $('#stage');
    ctx = canvas.getContext('2d');
    var list = $('#list');
    CLIPS.forEach(function (c, i) {
      var b = document.createElement('button');
      b.className = 'item';
      b.innerHTML = '<b>' + c.name + '</b><span>' + (c.sub || '') + '</span>';
      b.onclick = function () { selectClip(i); };
      list.appendChild(b);
    });
    $('#play').onclick = function () { state.playing = !state.playing; state.last = 0; };
    $('#scrub').oninput = function (e) { state.playing = false; state.frame = Number(e.target.value); };
    $('#prev').onclick = function () { state.frame = Math.max(0, state.frame - 1); state.playing = false; };
    $('#next').onclick = function () { state.frame = Math.min(state.cfg.duration * state.cfg.fps - 1, state.frame + 1); state.playing = false; };
    document.addEventListener('keydown', function (e) {
      if (e.key === ' ') { e.preventDefault(); state.playing = !state.playing; state.last = 0; }
      if (e.key === 'ArrowLeft') { state.frame = Math.max(0, state.frame - 1); state.playing = false; }
      if (e.key === 'ArrowRight') { state.frame = Math.min(state.cfg.duration * state.cfg.fps - 1, state.frame + 1); state.playing = false; }
    });
    if (CLIPS.length) selectClip(0);
    requestAnimationFrame(loop);
  };
})();
