export const meta = { width: 1920, height: 1080, fps: 30, duration: 6, bg: '#F1EDE4' }

export const params = {
  word:   { type: 'text',  label: '主词',   default: 'MOTION' },
  kicker: { type: 'text',  label: '眉标',   default: 'KINETIC TYPOGRAPHY — TAKE 01' },
  accent: { type: 'color', label: '强调色', default: '#FF5A1F' },
}

export function renderFrame(d, f, p) {
  const W = f.w, H = f.h, t = f.t

  d.rect(0, 0, W, H, { fill: '#F1EDE4' })

  // ---- 底部滚动描边字（裁切在 y=660 以下）----
  d.clip(0, 660, W, 420, 0, () => {
    for (let row = 0; row < 3; row++) {
      const dir = row % 2 === 0 ? -1 : 1
      const off = ((t * (78 + row * 16) * dir) % 560 + 560) % 560
      for (let k = -2; k < 6; k++) {
        d.text(null, 'MOTION SHAPE', {
          x: k * 560 + off - 200, y: 762 + row * 112,
          size: 94, weight: 850, align: 'left', spacing: 2,
          fill: 'rgba(0,0,0,0)', stroke: 'rgba(20,19,17,0.30)', lw: 2,
        })
      }
    }
  })

  // ---- 顶部信息 ----
  d.text('kicker', p.kicker, {
    x: 96, y: 84, size: 20, weight: 600, align: 'left', spacing: 3,
    fill: 'rgba(20,19,17,0.55)',
    anim: { type: 'fadeIn', delay: 0.05, dur: 0.5, from: { opacity: 0 } },
  })
  d.text('idx', '01 / 06', {
    x: W - 96, y: 84, size: 20, weight: 600, align: 'right', spacing: 3,
    fill: 'rgba(20,19,17,0.40)',
    anim: { type: 'fadeIn', delay: 0.15, dur: 0.5, from: { opacity: 0 } },
  })

  // ---- 色块：从左侧压进来 ----
  const barP = easeOut(clamp((t - 0.15) / 0.9, 0, 1))
  d.rect(96, 268, 1180 * barP, 10, { fill: p.accent })

  // ---- 主词：逐字拉伸落位 ----
  const size = 248
  const chars = Array.from(p.word)
  const gap = 8
  const widths = chars.map((c) => d.measure(c, { size: size, weight: 850 }))
  let total = gap * (chars.length - 1)
  for (let i = 0; i < widths.length; i++) total += widths[i]

  let px = (W - total) / 2
  for (let i = 0; i < chars.length; i++) {
    const st = spring({ frame: f.frame - i * 5, fps: f.fps, damping: 12, stiffness: 150 })
    const cxc = px + widths[i] / 2
    const cyc = 470 + (1 - st) * 70

    d.group({ x: cxc, y: cyc, scaleY: 1 + (1 - st) * 0.95 }, () => {
      d.text('ch' + i, chars[i], {
        x: 0, y: 0, size: size, weight: 850, align: 'center', spacing: 0,
        fill: '#141311', opacity: clamp(st * 1.5, 0, 1),
      })
    })

    px += widths[i] + gap
  }

  // ---- 强调色小方块 + 说明 ----
  const sqP = clamp((t - 1.15) / 0.4, 0, 1)
  d.rect(W / 2 - 240, 640, 16 * sqP, 16 * sqP, { fill: p.accent })
  d.text('cap', 'A single line, performed on the beat.', {
    x: W / 2 - 210, y: 640 + 9, size: 22, weight: 500, align: 'left', spacing: 1,
    fill: 'rgba(20,19,17,0.62)', opacity: clamp((t - 1.2) / 0.5, 0, 1),
  })

  // ---- 底部细线 ----
  const lw = 1728 * easeInOut(clamp((t - 1.4) / 0.9, 0, 1))
  d.rect(96, 1006, lw, 1.5, { fill: 'rgba(20,19,17,0.28)' })

  d.shader('grain', { amount: 0.04 })
}
