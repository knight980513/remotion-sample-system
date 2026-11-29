# Potrace → 手绘动画集成

将 `convert-color.py` 生成的 SVG 集成到 SexEdSceneV2 手绘动画系统中。

## 路径坐标翻转

### 问题

`convert-color.py` 输出的 SVG 路径坐标在 **potrace ×10 内部空间**：
- y=0 在图像底部（potrace 数学坐标）
- 坐标值是像素的 10 倍（如 `M4760 9119` 表示像素 476, 911.9）

手绘动画系统（SexEdSceneV2）直接使用路径的 `d` 字符串，不经过 potrace 的 `translate(0,1024) scale(0.1,-0.1)` 变换。
因此需要**预翻转 y 坐标**并缩放到像素空间。

### 方法：`flipPotraceY()` 函数

```typescript
function flipPotraceY(d: string, imgH: number): string {
  // 按命令字母拆分
  const parts = d.split(/(?=[MCZLAmczla])/);
  return parts.map(part => {
    if (!part) return '';
    const cmd = part[0];
    if (cmd === 'z' || cmd === 'Z') return cmd;
    const isUpper = cmd === cmd.toUpperCase();
    const nums = part.slice(1).trim().split(/[\s,]+/).filter(s => s !== '').map(Number);
    const newNums: number[] = [];

    if (cmd === 'A' || cmd === 'a') {
      // 弧线命令 A rx ry rot laf sf x y (7参数)：只翻转终点 x,y
      for (let i = 0; i + 6 < nums.length; i += 7) {
        newNums.push(nums[i] / 10, nums[i + 1] / 10);  // rx, ry
        newNums.push(nums[i + 2]);                       // rot (角度，不变)
        newNums.push(nums[i + 3], nums[i + 4]);         // laf, sf (标志位，不变)
        const x = nums[i + 5];
        const y = nums[i + 6];
        newNums.push(Math.round(x / 10 * 10) / 10);
        newNums.push(isUpper
          ? Math.round((imgH - y / 10) * 10) / 10
          : Math.round((-y / 10) * 10) / 10);
      }
    } else {
      // 常规命令 (M C L)：每两个数一组 (x, y)
      for (let i = 0; i + 1 < nums.length; i += 2) {
        const x = nums[i];
        const y = nums[i + 1];
        newNums.push(Math.round(x / 10 * 10) / 10);     // x: /10 (potrace→像素)
        if (isUpper) {
          newNums.push(Math.round((imgH - y / 10) * 10) / 10);  // 绝对y: 翻转
        } else {
          newNums.push(Math.round((-y / 10) * 10) / 10);        // 相对y: 取反
        }
      }
    }
    return cmd + newNums.map(n => String(n)).join(' ');
  }).join('');
}
```

### 转换规则

| 命令 | 类型 | x 变换 | y 变换 |
|------|------|--------|--------|
| M/C/L (大写，绝对) | 绝对坐标 | x/10 | imgH - y/10 |
| m/c/l (小写，相对) | 相对偏移 | dx/10 | -dy/10 |
| A (大写弧线) | 绝对终点 | x/10 | imgH - y/10 |
| Z/z | 闭合路径 | 不变 | 不变 |

### 使用

```typescript
const RAW_PATHS = [/* 从 SVG 提取的 d 字符串 */];
const H = 1024;  // 处理时的图像高度（像素）
export const FLIPPED_PATHS = RAW_PATHS.map(p => flipPotraceY(p, H));
```

## 实心填充眼睛处理

### 问题

原始 SVG 中的眼睛是 `<circle>` 元素，带 `fill` 和 `stroke="none"`。
手绘动画系统使用 `stroke-dasharray` 描边动画，不支持直接 `<circle>`，需转换为路径。

### 转换步骤

**Step 1：圆形→弧线路径**

将 `<circle cx="444.1" cy="381.3" r="19.4">` 转换为 potrace ×10 空间中的弧线：

```
// 像素 → potrace ×10:
potrace_cx = cx * 10          // 4441
potrace_cy = (1024 - cy) * 10  // 6427
potrace_r  = r * 10            // 194

// 弧线路径（从圆顶画到圆底，再回到圆顶）：
M {potrace_cx} {potrace_cy + r} A {r} {r} 0 1 1 {potrace_cx} {potrace_cy - r} A {r} {r} 0 1 1 {potrace_cx} {potrace_cy + r} Z
// 示例：
M 4441 6621 A 194 194 0 1 1 4441 6233 A 194 194 0 1 1 4441 6621 Z
```

**Step 2：闭合路径（必须加 Z）**

`SketchPathFill` 的 `fill` 只对闭合路径生效（`/Z\s*$/i.test(path)`）。
弧线路径末尾必须加 `Z`，否则填充不显示。

**Step 3：分别导出 fillColors 和 strokes**

```typescript
export const FILL_COLORS: (string | null)[] = [
  null, null, null,       // 线条路径 → 无填充
  '#000', '#000',         // 眼睛 → 黑色实心填充
];

export const STROKES: (string | null)[] = [
  null, null, null,       // 线条 → 使用入口默认 stroke
  'none', 'none',         // 眼睛 → 无描边（只有填充）
];
```

**Step 4：CAROUSEL entry 设置**

```typescript
{
  content: {
    type: 'svg',
    subpaths: PATHS,          // 翻转后的路径
    stroke: '#000',           // 默认描边色
    strokes: STROKES,         // 逐路径描边覆盖
    strokeWidth: 3,
    fillColors: FILL_COLORS,  // 逐路径填充色
  },
  duration: 85,
}
```

### 原理

1. 眼睛路径的 `fillReadyFrame = startFrame`（`buildCarousel` 中根据 `perFillColor` 自动设置）
2. `SketchPathFill` 在 `startFrame` 时 `fillOpacity = 1`（fill 动画从 `startFrame - 18` 到 `startFrame` 完成）
3. `stroke = 'none'` → 不画轮廓，只显示填充色
4. 效果：实心黑色圆从第 1 帧就已完整显示，不经过描边动画

### 完整文件模板

```typescript
// love-animation/scene/green-hair-v2.ts
function flipPotraceY(d: string, imgH: number): string { /* 见上方 */ }

const RAW_PATHS = [
  // 从 SVG 提取的 d 字符串（potrace ×10 空间）
];

const H = 1024;
export const PATHS = RAW_PATHS.map(p => flipPotraceY(p, H));

export const FILL_COLORS: (string | null)[] = [
  null, null, null, null, null,   // 线条无填充
  '#000', '#000',                 // 眼睛实心黑
];

export const STROKES: (string | null)[] = [
  null, null, null, null, null,   // 线条用默认描边
  'none', 'none',                 // 眼睛无描边
];
```

```typescript
// SexEdSceneV2.tsx 中：
import { PATHS, FILL_COLORS, STROKES } from './green-hair-v2';

const CAROUSEL = [
  // ... 已有条目 ...
  {
    content: {
      type: 'svg',
      subpaths: PATHS,
      stroke: '#000',
      strokes: STROKES,
      strokeWidth: 3,
      fillColors: FILL_COLORS,
    },
    duration: 85,
  },
];
```
