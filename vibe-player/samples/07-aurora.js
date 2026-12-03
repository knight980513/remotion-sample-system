export const meta = { width: 1920, height: 1080, fps: 30, duration: 8, bg: '#05060B' }

export const params = {
  line1:  { type: 'text',   label: '上句',   default: 'STILL' },
  line2:  { type: 'text',   label: '下句',   default: 'MOVING' },
  accent: { type: 'color',  label: '光色',   default: '#6C7BFF' },
  speed:  { type: 'number', label: '流速',   default: 1, min: 0.2, max: 2.5, step: 0.1 },
}

export function renderFrame(d, f, p) {
  const W = f.w, H = f.h
  const t = f.t * p.speed
  const cx = W / 2, cy = H / 2

  d.rect(0, 0, W, H, { fill: '#05060B' })

  // ---- 极光：五团大半径径向渐变，沿利萨如轨迹缓慢漂移 ----
  const aurora = [
    [0.30, 0.42, 'rgba(108,123,255,0.34)', 1.00, 1.00, 1080],
    [0.68, 0.30, 'rgba(0,208,255,0.24)', 0.72, 1.31, 960],
    [0.52, 0.78, 'rgba(196,72,255,0.20)', 1.24, 0.86, 900],
    [0.16, 0.72, 'rgba(255,122,61,0.14)', 0.90, 1.12, 820],
    [0.86, 0.66, 'rgba(0,255,178,0.12)', 1.10, 0.78, 760],
  ]
  for (let i = 0; i < aurora.length; i++) {
    const a = aurora[i]
    const x = W * a[0] + Math.sin(t * 0.24 * a[3] + i * 1.9) * 240
    const y = H * a[1] + Math.cos(t * 0.19 * a[4] + i * 2.3) * 180
    d.radial(x, y, a[5], {
      from: a[2], to: 'rgba(0,0,0,0)', blend: 'lighter', layer: false,
    })
  }

  // ---- 地平线光带 ----
  d.rect(0, H * 0.66, W, H * 0.34, {
    fill: d.grad(0, H * 0.66, 0, H, [
      ['rgba(255,255,255,0)', 0],
      ['rgba(255,255,255,0.035)', 0.45],
      ['rgba(255,255,255,0)', 1],
    ]),
    layer: false,
  })

  // ---- 十字准线 ----
  const gP = clamp((t - 0.2) / 1.2, 0, 1)
  d.rect(0, cy - 300, W * gP, 1, { fill: 'rgba(255,255,255,0.07)' })
  d.rect(0, cy + 300, W * gP, 1, { fill: 'rgba(255,255,255,0.07)' })

  // ---- 文字：遮罩擦除上线 ----
  const r1 = easeInOut(clamp((t - 0.55) / 1.15, 0, 1))
  if (r1 > 0) {
    d.clip(0, 300, W * r1, 180, 0, () => {
      d.text('l1', p.line1, {
        x: cx, y: 404, size: 34, weight: 500, spacing: 22,
        fill: 'rgba(255,255,255,0.55)',
      })
    })
  }

  const r2 = easeInOut(clamp((t - 0.95) / 1.35, 0, 1))
  if (r2 > 0) {
    d.clip(0, 440, W * r2, 260, 0, () => {
      d.text('l2', p.line2, {
        x: cx, y: 590, size: 148, weight: 300, spacing: 16,
        fill: 'rgba(255,255,255,0.94)',
      })
    })
  }

  // ---- 强调细线 ----
  const l3 = easeInOut(clamp((t - 1.65) / 1.0, 0, 1))
  if (l3 > 0) {
    d.rect(cx - 130 * l3, 690, 260 * l3, 2, { fill: p.accent, blend: 'lighter' })
  }

  d.text('tag', 'GENERATIVE  /  CANVAS 2D  /  ' + W + '×' + H, {
    x: cx, y: 752, size: 18, weight: 500, spacing: 5,
    fill: 'rgba(255,255,255,0.30)',
    anim: { type: 'fadeIn', delay: 2.0, dur: 0.8, from: { opacity: 0 } },
  })

  d.shader('grain', { amount: 0.07 })
  d.shader('vignette', { amount: 0.62 })
}
