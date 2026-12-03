export const meta = { width: 1920, height: 1080, fps: 30, duration: 8, bg: '#07070A' }

export const params = {
  word:    { type: 'text',   label: '文字',     default: 'MOTION' },
  caption: { type: 'text',   label: '副标题',   default: 'PARTICLE TYPOGRAPHY / 2400 PTS' },
  accent:  { type: 'color',  label: '高光色',   default: '#8B7BFF' },
  density: { type: 'number', label: '采样密度', default: 6, min: 4, max: 10, step: 1 },
  scatter: { type: 'number', label: '散开半径', default: 900, min: 300, max: 1600, step: 50 },
  build:   { type: 'number', label: '成字时长', default: 1.8, min: 0.6, max: 3.5, step: 0.1 },
}

export function renderFrame(d, f, p) {
  const W = f.w, H = f.h
  const cx = W / 2, cy = H / 2
  const t = f.t

  d.rect(0, 0, W, H, { fill: '#07070A' })

  // 背景辉光：径向渐变比 blur 便宜两个数量级
  d.radial(cx - 360, cy - 40, 780, { from: 'rgba(92,60,255,0.22)', to: 'rgba(92,60,255,0)', blend: 'lighter' })
  d.radial(cx + 430, cy + 170, 640, { from: 'rgba(0,190,255,0.14)', to: 'rgba(0,190,255,0)', blend: 'lighter' })

  // 文字 → 粒子坐标（一次采样，之后缓存）
  const pts = d.sampleText(p.word, { size: 300, weight: 800, step: p.density, max: 2400 })
  const n = pts.length
  const span = Math.max(0.4, p.build)

  for (let i = 0; i < n; i++) {
    const tx = pts[i][0], ty = pts[i][1]

    // 起点的发散位置：极坐标 + 种子随机，保证每次一致
    const ang = rand(i * 1.7) * Math.PI * 2
    const rad = p.scatter * (0.30 + 0.70 * rand(i + 99))
    const sx = cx + Math.cos(ang) * rad
    const sy = cy + Math.sin(ang) * rad * 0.62

    // 从左到右依次归位
    const order = clamp((tx - (cx - 900)) / 1800, 0, 1)
    const delay = 0.15 + order * 0.55 + rand(i + 7) * 0.18
    const k = clamp((t - delay) / span, 0, 1)
    const e = expoOut(k)

    // 到位后的微呼吸
    const jx = (noise(i, t * 0.9) - 0.5) * 7 * e
    const jy = (noise(i + 5000, t * 0.9) - 0.5) * 7 * e

    const x = lerp(sx, tx, e) + jx
    const y = lerp(sy, ty, e) + jy

    const dot = 1.3 + rand(i + 3) * 1.7
    const hot = i % 41 === 0
    const al = 0.30 + 0.70 * e

    d.circle(x, y, hot ? dot * 1.7 : dot, {
      fill: hot ? p.accent : 'rgba(236,236,244,' + al.toFixed(3) + ')',
      layer: false,
    })
  }

  // 成字之后的收尾排版
  const capP = clamp((t - (p.build + 0.85)) / 0.8, 0, 1)
  if (capP > 0) {
    d.text('cap', p.caption, {
      x: cx, y: cy + 250, size: 24, weight: 500, spacing: 7,
      fill: 'rgba(236,236,244,0.45)', opacity: capP,
    })
  }

  const lw = 520 * easeOut(clamp((t - (p.build + 1.05)) / 0.9, 0, 1))
  if (lw > 0) d.rect(cx - lw / 2, cy + 312, lw, 1.5, { fill: 'rgba(255,255,255,0.22)' })

  d.shader('grain', { amount: 0.05 })
  d.shader('vignette', { amount: 0.58 })
}
