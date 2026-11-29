# 不规则边缘渐变遮罩（Irregular Edge Mask）

在画面顶部/底部制造类似纸张毛边、烟雾弥散的自然过渡边缘，替代 CSS `linear-gradient` 的笔直切边。

---

## 方案 A：多角度渐变叠加

用 3–4 条角度轻微偏移（±2°~±4°）的 `linear-gradient` 叠加，每条渐变的 stop 位置略有不同，形成参差错落的自然边缘。

### 原理

每条渐变单独看都是整齐的，但叠加后在不同 `x%` 位置，不同渐变的 opacity 差异产生了锯齿感：

```
Layer 1: 178°  stop at 35% / 60% / 90%
Layer 2: 182°  stop at 33% / 58% / 88%
Layer 3: 176°  stop at 37% / 62% / 92%
Layer 4:   0°  兜底
```

### 核心代码

```tsx
{/* 底部遮罩（边缘向上渐隐） */}
<div style={{
  position: 'absolute', bottom: 0, left: 0, right: 0, height: 200,
  zIndex: 1, pointerEvents: 'none',
  background: `
    linear-gradient(178deg, transparent 0%, transparent 35%,
      rgba(0,0,0,0.5) 60%, rgba(0,0,0,0.92) 90%, rgba(0,0,0,0.98) 100%),
    linear-gradient(182deg, transparent 0%, transparent 33%,
      rgba(0,0,0,0.45) 58%, rgba(0,0,0,0.88) 88%, rgba(0,0,0,0.95) 100%),
    linear-gradient(176deg, transparent 0%, transparent 37%,
      rgba(0,0,0,0.4) 62%, rgba(0,0,0,0.85) 92%, rgba(0,0,0,0.92) 100%),
    linear-gradient(0deg, rgba(0,0,0,0.92) 0%, transparent 100%)
  `,
}} />

{/* 顶部遮罩（边缘向下渐隐） */}
<div style={{
  position: 'absolute', top: 0, left: 0, right: 0, height: 200,
  zIndex: 1, pointerEvents: 'none',
  background: `
    linear-gradient(358deg, transparent 0%, transparent 35%,
      rgba(0,0,0,0.5) 60%, rgba(0,0,0,0.92) 90%, rgba(0,0,0,0.98) 100%),
    linear-gradient(2deg, transparent 0%, transparent 33%,
      rgba(0,0,0,0.45) 58%, rgba(0,0,0,0.88) 88%, rgba(0,0,0,0.95) 100%),
    linear-gradient(356deg, transparent 0%, transparent 37%,
      rgba(0,0,0,0.4) 62%, rgba(0,0,0,0.85) 92%, rgba(0,0,0,0.92) 100%),
    linear-gradient(180deg, rgba(0,0,0,0.92) 0%, transparent 100%)
  `,
}} />
```

### 参数调整

| 参数 | 作用 | 推荐范围 |
|------|------|---------|
| 角度偏差 | 控制锯齿幅度 | ±2° ~ ±5° |
| 各层 stop 差值 | 控制错落宽度 | 2% ~ 5% |
| `height` | 遮罩高度 | 150px ~ 300px |

### 优缺点

**优点**：纯 CSS，零开销，渲染最快
**缺点**：不规则度有限，边缘仍偏"软"

---

## 方案 C：clip-path 多边形裁剪

用 `polygon()` 在上/下边缘预设 20+ 个控制点，每个点的 Y 坐标在基线 ±3~5% 范围内波动，直接裁剪出锯齿边缘。

### 原理

`clip-path` 定义可见区域。遮罩本身仍是标准 `linear-gradient`，但通过 `clip-path` 切掉顶部/底部一小条不规则形状，让过渡边缘呈现锯齿：

```
可见区域（不规则上缘）
  ┌─╮  ╭─╮╭─╮  ╭───╮╭──╮
  │ │  │ ││ │  │   ││  │
  │ │  │ ││ │  │   ││  │
  ╰─╯  ╰─╯╰─╯  ╰───╯╰──╯
  渐变区域（平滑过渡到底部）
```

### 核心代码

```tsx
{/* 底部遮罩 */}
<div style={{
  position: 'absolute', bottom: 0, left: 0, right: 0, height: 200,
  zIndex: 1, pointerEvents: 'none',
  background: 'linear-gradient(0deg, rgba(0,0,0,0.92) 15%, transparent 100%)',
  clipPath: 'polygon(' +
    '0% 3%, 5% 7%, 10% 2%, 15% 6%, 20% 4%, ' +
    '25% 8%, 30% 1%, 35% 5%, 40% 7%, 45% 3%, ' +
    '50% 6%, 55% 2%, 60% 5%, 65% 8%, 70% 3%, ' +
    '75% 6%, 80% 2%, 85% 7%, 90% 4%, 95% 6%, 100% 3%, ' +
    '100% 100%, 0% 100%' +
  ')',
}} />

{/* 顶部遮罩（下边缘不规则） */}
<div style={{
  position: 'absolute', top: 0, left: 0, right: 0, height: 200,
  zIndex: 1, pointerEvents: 'none',
  background: 'linear-gradient(180deg, rgba(0,0,0,0.92) 15%, transparent 100%)',
  clipPath: 'polygon(' +
    '0% 100%, 5% 94%, 10% 98%, 15% 93%, 20% 96%, ' +
    '25% 92%, 30% 99%, 35% 95%, 40% 93%, 45% 97%, ' +
    '50% 94%, 55% 98%, 60% 95%, 65% 92%, 70% 97%, ' +
    '75% 94%, 80% 98%, 85% 93%, 90% 96%, 95% 92%, 100% 97%, ' +
    '100% 0%, 0% 0%' +
  ')',
}} />
```

### 生成脚本（JS）

如需生成随机但确定性的 `clip-path` 多边形串：

```ts
function generateRoughClipPath(
  width: number,            // 分段数（推荐 10~20）
  baseY: number,            // 基线位置（百分比，如 5）
  variance: number,         // 波动幅度（百分比，如 3）
  reverse: boolean,         // 是否反向（底部遮罩用 false，顶部用 true）
): string {
  let points = '';
  const step = 100 / width;
  for (let i = 0; i <= width; i++) {
    const x = Math.round(i * step * 10) / 10;
    // 基于 i 的确定性伪随机波动（避免每次渲染不同）
    const seed = (i * 7 + i * i * 3) % (variance * 2 + 1);
    const offset = seed - variance;
    const y = Math.max(0, Math.min(100, baseY + offset));
    points += `${x}% ${reverse ? 100 - y : y}%, `;
  }
  points += '100% 100%, 0% 100%';
  return `polygon(${points})`;
}
```

### 参数调整

| 参数 | 作用 | 推荐范围 |
|------|------|---------|
| 分段数（width） | 控制锯齿的密集程度 | 15 ~ 25 段 |
| 基线（baseY） | 锯齿偏离边缘的幅度 | 3% ~ 8% |
| 波动（variance） | 锯齿的深浅 | 2% ~ 5% |

### 优缺点

**优点**：彻底的可预测、无渲染抖动、零性能损耗
**缺点**：手工编写点串繁琐，建议用生成脚本

---

## 方案对比

| 特性 | 方案 A（多角度渐变） | 方案 C（clip-path） |
|------|-------------------|-------------------|
| 渲染性能 | ★★★★★ | ★★★★★ |
| 边缘不规则度 | ★★★☆☆ | ★★★★☆ |
| 实现复杂度 | ★☆☆☆☆ | ★★★☆☆ |
| 可控性 | 较低 | 最高（精确控制每个齿） |
| 推荐场景 | 快速实现、性能敏感 | 需要精确视觉控制 |
