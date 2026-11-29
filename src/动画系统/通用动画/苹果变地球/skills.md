# 苹果变地球 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：通用动画 | 生成：2026-09-01


---

## 来源：skills/animation/apple-to-earth.md（3.3KB 完整）

# Apple To Earth — flubber 路径变形形态演化

两个闭合 SVG 路径之间的平滑形态变形，附带颜色过渡和特征元素淡入淡出。

## 文件结构

```
src/
├── AppleToEarth.tsx   # 主组件（AppleToEarth 导出, 60帧, 30fps, 1920×1080）
└── Root.tsx           # 注册 Composition
```

依赖：`flubber`

## 完整源码

### `AppleToEarth.tsx`

```tsx
import { useCurrentFrame, interpolate, interpolateColors } from 'remotion';
import { useMemo } from 'react';
import { interpolate as flubberInterpolate } from 'flubber';

const applePath = 'M100,45 C75,45 50,70 50,105 C50,150 75,175 100,175 C125,175 150,150 150,105 C150,70 125,45 100,45 Z';
const earthPath  = 'M100,40 A60,60 0 1,1 100,160 A60,60 0 1,1 100,40 Z';

export const AppleToEarth = () => {
  const frame = useCurrentFrame();

  const morphProgress = interpolate(frame, [15, 45], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pathInterpolator = useMemo(
    () => flubberInterpolate(applePath, earthPath, { maxSegmentLength: 2 }),
    [],
  );

  const currentPath = pathInterpolator(morphProgress);

  const fillColor = interpolateColors(morphProgress, [0, 1], ['#ff3b30', '#007aff']);

  const appleDetailOpacity = interpolate(frame, [10, 25], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const earthLineOpacity = interpolate(frame, [35, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f5f5f7' }}>
      <svg viewBox="0 0 200 200" width={300} height={300}>
        <path d={currentPath} fill={fillColor} stroke="#222" strokeWidth={2} strokeLinejoin="round" />

        <g opacity={appleDetailOpacity}>
          <path d="M100,45 L100,28" stroke="#795548" strokeWidth={3} strokeLinecap="round" />
          <path d="M100,32 Q118,22 128,35 Q115,45 100,32 Z" fill="#4cd964" stroke="#2e7d32" strokeWidth={1.5} />
        </g>

        <g opacity={earthLineOpacity}>
          <line x1="40" y1="100" x2="160" y2="100" stroke="white" strokeWidth={1.5} opacity={0.7} />
          <ellipse cx="100" cy="100" rx="60" ry="20" fill="none" stroke="white" strokeWidth={1.5} opacity={0.7} />
          <ellipse cx="100" cy="100" rx="20" ry="60" fill="none" stroke="white" strokeWidth={1.5} opacity={0.7} />
        </g>
      </svg>
    </div>
  );
};
```

## 核心机制

| 特性 | 实现 |
|------|------|
| 路径变形 | `flubber.interpolate(applePath, earthPath, { maxSegmentLength: 2 })` |
| 变形时间轴 | `interpolate(frame, [15, 45], [0, 1])`，第 15 帧开始，第 45 帧完成 |
| 颜色过渡 | `interpolate(morphProgress, [0,1], ['#ff3b30','#007aff'], 'rgb')` 红→蓝渐变 |
| 苹果细节 | 柄+叶子，第 10-25 帧淡出 |
| 地球细节 | 经纬线，第 35-50 帧淡入 |
| 精度控制 | `maxSegmentLength: 2`，路径拆分更细，变形更丝滑 |

## 渲染命令

```powershell
npx remotion render AppleToEarth out/apple-to-earth.mp4 --scale=1 --concurrency=1 --timeout=120000 --overwrite
```

## 可调参数

| 参数 | 说明 |
|------|------|
| `morphProgress` 的帧范围 `[15, 45]` | 控制变形起止时刻 |
| `maxSegmentLength` | 变形精度（默认 10，越小越细腻） |
| `applePath` / `earthPath` | 替换为其他闭合 SVG 路径即可复用 |
| `fillColor` 的目标色值 | 形状变形时同步颜色 |

## 扩展玩法

**循环变形：**
```tsx
const morphProgress = Math.abs(Math.sin(frame * 0.03));
```

**概念转场**（替换路径即可）：
- 灯泡→大脑
- 种子→大树
- 硬币→GDP图表
- 信封→消息图标

## 约束
- 需安装 flubber：`npm install flubber`
- 两个路径都必须是**单闭合路径**才能获得最佳效果
- 不要将细节特征（柄、叶子、经纬线）塞进变形路径中，应分层做透明度过渡


---

## 来源：skills/animation/svg-stroke-width-design.md（完整）

# SVG 描边粗细设计规范（Stroke Width Design for SVG Animation）

SexEdSceneV2 中所有 SVG 绘制内容的描边粗细设计经验，确保不同 fitScale 下粗细一致，避免反复调试。

---

## 核心概念

### fitScale

SVG 原始坐标范围不同，通过 `fitScale` 缩放到统一的槽位（640×690）：

```
fitScale = Math.min(SLOT_W / itemW, SLOT_H / itemH) * 0.85
```

| 数据源 | 坐标范围 | fitScale | 说明 |
|--------|---------|----------|------|
| REFERENCE_PATHS | ~2000×1123 | ~0.27 | 缩小到 27% |
| LINEART_16 | ~1500×1800 | ~0.27 | 缩小到 27% |
| SVG_LINEART_13 | ~110×173 | ~3.39 | 放大到 339% |
| FILL_PATH_NORM | ~200×200 | ~1.5 | 适当缩放 |

**视觉粗细 = strokeWidth(SVG坐标) × fitScale**

相同 `strokeWidth: 1`：
- REFERENCE_PATHS 屏幕：`1 × 0.27 = 0.27px`（极细）
- SVG_LINEART_13 屏幕：`1 × 3.39 = 3.39px`（正常）

### sw 自动补偿

```ts
sw = Math.max(1, Math.round(STROKE_PX / fitScale))
// STROKE_PX = 10 (目标屏幕像素)
```

`sw` 是在 SVG 坐标空间中，能使描边在屏幕上达到 ≈10px 的 strokeWidth 值。

| fitScale | sw | 屏幕像素 |
|----------|----|---------|
| 0.27 | 37 | 10px |
| 1.5 | 7 | 10.5px |
| 3.39 | 3 | 10.2px |

---

## 决策流程

```
                              ┌──────────────────┐
                              │  新 CAROUSEL 条目  │
                              └────────┬─────────┘
                                       │
                                       ▼
                     ┌──────────────────────────────────┐
                     │ 内容类型是 seq-clustered-svg 吗？  │
                     └────────────────┬─────────────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    ▼                                    ▼
           ┌──────────────────┐            ┌─────────────────────────┐
           │ 是 seq-clustered  │            │ 其他类型(svg/wave-svg 等) │
           └────────┬─────────┘            └────────────┬────────────┘
                    │                                    │
                    ▼                                    ▼
     ┌──────────────────────────────┐    ┌─────────────────────────────┐
     │ 走通用规则(见下方)             │    │ 用现有 handler 的默认逻辑    │
     │ strokeWidth: sC.strokeWidth  │    │ (通常有 renderStrokeWidth   │
     │               ?? sw          │    │  自动补偿)                   │
     └──────────────┬───────────────┘    └─────────────────────────────┘
                    │
                    ▼
     ┌──────────────────────────────────────────┐
     │ fitScale 是偏小(≤0.5) 还是偏大(≥1.5)？    │
     └──────────────────┬───────────────────────┘
            ┌───────────┴───────────┐
            ▼                        ▼
   ┌──────────────┐        ┌──────────────────┐
   │ fitScale 小   │        │  fitScale 大      │
   │ (放大坐标系)   │        │  (缩小坐标系)      │
   └──────┬───────┘        └────────┬─────────┘
          │                         │
          ▼                         ▼
  ┌──────────────────┐    ┌──────────────────┐
  │ 设 strokeWidth: 1│    │ 不设 strokeWidth  │
  │ 屏幕 ≈ fitScale px│   │ 走 sw 自动补偿    │
  │ (REFERENCE_PATHS │    │ 屏幕 ≈ 10px      │
  │  屏幕 0.27px)     │    │                 │
  │                  │    │ (SVG_LINEART_13  │
  │ 如需更粗 → 反算   │    │  默认 3px 合适)   │
  └──────────────────┘    └──────────────────┘
```

### 通用规则

| fitScale 范围 | 特征 | strokeWidth 设置 | 原因 |
|-------------|------|-----------------|------|
| `≤ 0.5` | 坐标系大(2000×2000)，缩小显示 | 显式设 `1` 或 `3` | `sw` 可达 37~100，屏幕 10px 太粗 |
| `0.5 ~ 1.5` | 中等缩放 | 不设，走 `sw` | 自动补偿到 ~10px |
| `≥ 1.5` | 坐标系小(100×200)，放大显示 | 显式设 `1` | `sw` 约 3~7，配合放大保持精细 |

### 显式 vs 默认对照

| 设置方式 | 效果 | 适用场景 |
|---------|------|---------|
| 不设 `strokeWidth` | 走 `sw`，屏幕 ≈10px | fitScale 中等，希望统一粗细 |
| 设 `strokeWidth: N` | 屏幕 = N × fitScale | 需要特定粗细时反算 |

**反算公式**：`strokeWidth = 期望屏幕像素 / fitScale`

---

## 现状一览

| 条目 | 数据源 | fitScale | strokeWidth | 屏幕像素 | 理由 |
|------|--------|----------|------------|---------|------|
| 0 (svg) | REFERENCE_PATHS | 0.27 | 3 | 0.81 | 精细线稿，细线合适 |
| 3 (svg) | SVG_LINEART_13 | 3.39 | 1 | 3.39 | 小图放大，细线精细 |
| 4 (seq) | REFERENCE_PATHS | 0.27 | 1 | 0.27 | 聚类分组，多路径同时可见需细线 |
| 9 (svg) | PAGE0_PATHS | ~0.5 | 3 | ~1.5 | 中等线稿 |
| 10 (seq) | LINEART_16 | 0.27 | 不设→sw≈37 | 10 | 聚类分组，配合颜色可接受 |
| 11 (seq) | SVG_LINEART_13 | 3.39 | 1 | 3.39 | 小图放大，细线精细 |

---

## 常见错误

### 1. 颜色浅=strokeWidth 细

**现象**：LINEART_16 颜色看起来"浅"。

**误判**：删除 `lineart16ColorMap` 改用纯黑。  
**实际**：strokeWidth 太细（3→1），屏幕 0.27px 导致颜色不可见。恢复颜色 + 合适 strokeWidth 即可。

### 2. 统一绝对值

**现象**：所有 seq-clustered 条目统一 `strokeWidth: 1`。

**误判**：认为绝对值一致则视觉一致。  
**实际**：fitScale 0.27 vs 3.39，屏幕差 12.5 倍。

### 3. 用 sw 解决所有问题

**现象**：所有条目去掉显式 strokeWidth，全走 `sw`。

**误判**：10px 屏幕对所有内容都合适。  
**实际**：10px 在 640px 槽位中较粗；精细线稿（REFERENCE_PATHS、LINEART_16）需更细（1~3px）。

### 4. 修改 strokeWidth 前不查 fitScale

**现象**：直接改数字，反复调试。

**正确做法**：先查目标条目的 fitScale → 用反算公式 → 一次性设对。

---

## 复现保证

要确保粗细可复现：

1. **所有 seq-clustered-svg handler 的 strokeWidth 逻辑固定**：
   ```ts
   strokeWidth: sC.strokeWidth ?? sw
   ```
   不依赖全局变量或魔法数字（除 `STROKE_PX = 10`）。

2. **CAROUSEL 条目明确记录显式值**：
   - 设了 `strokeWidth` → 有注释说明原因
   - 不设 → 走 `sw`，已知屏幕 ≈10px

3. **fitScale 可重现**：
   - 由 `computeBBox(subs)` + 槽位尺寸 + 0.85 系数决定
   - 相同数据源 → 相同 fitScale → 相同屏幕粗细

4. **修改流程**：
   ```
   确定目标条目 → 查 fitScale（看同类条目参考值）
   → 是否需要非标准粗细？→ 反算 strokeWidth → 写入条目
   ```

