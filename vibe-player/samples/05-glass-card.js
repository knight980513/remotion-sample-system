export const meta = { width: 1920, height: 1080, fps: 30, duration: 6, bg: '#08080C' }

export const params = {
  eyebrow: { type: 'text',   label: '小标题', default: 'SERIES A  ·  2026' },
  title:   { type: 'text',   label: '标题',   default: 'VibeMotion Studio' },
  value:   { type: 'number', label: '数字',   default: 128.4, min: 0, max: 999, step: 0.1 },
  unit:    { type: 'text',   label: '单位',   default: '%' },
  accent:  { type: 'color',  label: '主色',   default: '#7C5CFF' },
}

export function renderFrame(d, f, p) {
  const W = f.w, H = f.h, t = f.t

  d.rect(0, 0, W, H, { fill: '#08080C' })

  // ---- 背景 mesh gradient ----
  const blobs = [
    [0.16, 0.26, 'rgba(124,92,255,0.52)'],
    [0.84, 0.20, 'rgba(0,194,255,0.34)'],
    [0.60, 0.90, 'rgba(255,61,127,0.26)'],
  ]
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i]
    const x = W * b[0] + Math.sin(t * 0.55 + i * 2.1) * 170
    const y = H * b[1] + Math.cos(t * 0.47 + i * 1.7) * 130
    d.radial(x, y, 640, { from: b[2], to: 'rgba(0,0,0,0)', blend: 'lighter', layer: false })
  }

  // ---- 卡片入场 ----
  const cw = 1080, ch = 620
  const cx = (W - cw) / 2
  const top = (H - ch) / 2 + 6
  const enter = spring({ frame: f.frame, fps: f.fps, damping: 15, stiffness: 78 })
  const lift = (1 - enter) * 70
  const y0 = top + lift

  // 投影
  d.rect(cx + 6, y0 + 26, cw, ch, {
    fill: 'rgba(0,0,0,0.55)', radius: 36, blur: 46, layer: false, opacity: enter,
  })

  // 玻璃本体
  d.rect(cx, y0, cw, ch, {
    fill: d.grad(cx, y0, cx, y0 + ch, [
      ['rgba(255,255,255,0.14)', 0],
      ['rgba(255,255,255,0.045)', 0.55],
      ['rgba(255,255,255,0.085)', 1],
    ]),
    stroke: 'rgba(255,255,255,0.22)', lw: 1.5, radius: 36, opacity: enter,
  })

  // 顶部高光 + 斜向扫光（裁在卡片里）
  d.clip(cx, y0, cw, ch, 36, () => {
    d.rect(cx, y0, cw, 220, {
      fill: d.grad(cx, y0, cx, y0 + 220, [
        ['rgba(255,255,255,0.15)', 0], ['rgba(255,255,255,0)', 1],
      ]),
      layer: false,
    })

    const sp = clamp((t - 1.15) / 1.3, 0, 1)
    if (sp > 0 && sp < 1) {
      const sx = cx - 340 + sp * (cw + 680)
      d.rect(sx, y0 - 120, 150, ch + 240, {
        fill: d.grad(sx, 0, sx + 150, 0, [
          ['rgba(255,255,255,0)', 0],
          ['rgba(255,255,255,0.26)', 0.5],
          ['rgba(255,255,255,0)', 1],
        ]),
        blend: 'screen', layer: false,
      })
    }
  })

  // ---- 内容 ----
  const pad = 84
  const lx = cx + pad

  d.text('eyebrow', p.eyebrow, {
    x: lx, y: y0 + 104, size: 22, weight: 600, align: 'left', spacing: 4,
    fill: p.accent, opacity: enter,
  })

  d.text('title', p.title, {
    x: lx, y: y0 + 196, size: 62, weight: 650, align: 'left', spacing: 1,
    fill: 'rgba(255,255,255,0.96)',
    anim: { type: 'slideUp', delay: 0.35, dur: 0.75, from: { y: 26, opacity: 0 } },
  })

  // 数字：滚动到目标值
  const countP = easeOut(clamp((t - 0.75) / 1.45, 0, 1))
  const shown = (p.value * countP).toFixed(1)
  const bigSize = 190
  d.text('value', shown, {
    x: lx, y: y0 + 400, size: bigSize, weight: 750, align: 'left',
    fill: 'rgba(255,255,255,1)',
  })
  const bw = d.measure(shown, { size: bigSize, weight: 750 })
  d.text('unit', p.unit, {
    x: lx + bw + 16, y: y0 + 428, size: 52, weight: 500, align: 'left',
    fill: 'rgba(255,255,255,0.42)', opacity: countP,
  })

  d.text('note', '同比  +24.8%   ·   环比  +7.1%', {
    x: lx, y: y0 + 500, size: 24, weight: 500, align: 'left', spacing: 2,
    fill: 'rgba(255,255,255,0.34)', opacity: clamp((t - 1.5) / 0.6, 0, 1),
  })

  // 右侧迷你折线（确定性数据）
  const spark = [0.18, 0.30, 0.24, 0.42, 0.38, 0.55, 0.50, 0.72, 0.66, 0.88, 1.0]
  const gx = cx + cw - pad - 380, gy = y0 + 300, gw = 380, gh = 150
  const lineP = easeInOut(clamp((t - 1.0) / 1.4, 0, 1))
  const line = spark.map((v, i) => [
    gx + (gw * i) / (spark.length - 1),
    gy + gh - gh * v * (0.25 + 0.75 * lineP),
  ])
  d.polyline(line, { stroke: 'rgba(255,255,255,0.16)', lw: 2, progress: lineP })
  d.polyline(line, { stroke: p.accent, lw: 3, progress: lineP })
  const dotI = Math.min(spark.length - 1, Math.floor(lineP * (spark.length - 1)))
  if (lineP > 0.02) {
    d.circle(line[dotI][0], line[dotI][1], 7, { fill: p.accent })
    d.circle(line[dotI][0], line[dotI][1], 16, {
      fill: 'rgba(124,92,255,0.22)', blend: 'lighter', layer: false,
    })
  }

  // 卡片底部细分割线
  d.rect(cx + pad, y0 + ch - 92, cw - pad * 2, 1, { fill: 'rgba(255,255,255,0.10)' })
  d.text('foot', 'LIVE RENDER  ·  1080P  ·  CANVAS 2D', {
    x: cx + pad, y: y0 + ch - 52, size: 18, weight: 500, align: 'left', spacing: 3,
    fill: 'rgba(255,255,255,0.28)', opacity: clamp((t - 1.9) / 0.6, 0, 1),
  })

  d.shader('grain', { amount: 0.055 })
  d.shader('vignette', { amount: 0.45 })
}
