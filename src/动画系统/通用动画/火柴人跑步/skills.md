# 火柴人跑步 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：通用动画 | 生成：2026-09-01


---

## 来源：skills/animation/stickman-runner.md（3.4KB 完整）

# MultiActionCharacter — 纯代码骨骼驱动13种动作的完整系统

基于 SVG 关节嵌套旋转 + 三角函数 + Remotion 缓动的骨骼动画系统。单角色居中，自动切换 13 种不同动作。

## 文件结构

```
src/
├── SkeletonRunner.tsx      # 主组件（MultiActionCharacter 导出, 920帧, 30fps, 1920×1080）
└── Root.tsx                # 注册 Composition
```

## 完整源码

### `SkeletonRunner.tsx`

```tsx
import { useCurrentFrame, interpolate, Easing } from 'remotion';

const SKELETON = {
  headRadius: 16, neckLength: 8, torsoLength: 60,
  upperArmLength: 35, lowerArmLength: 30,
  thighLength: 45, calfLength: 40, footLength: 12,
};

// 13 个动作函数：idle, walk, run, jump, sit, wave, bend, kick, clap, punch, moonwalk, think, exclaim
// 每个返回 { bodyY, bodyRotation, torsoAngle, headAngle,
//            leftUpperArm, rightUpperArm, leftLowerArm, rightLowerArm,
//            leftThigh, rightThigh, leftCalf, rightCalf }

const idlePose = (frame: number) => {
  const breath = Math.sin(frame * 0.12) * 2;
  return {
    bodyY: breath, bodyRotation: 0, torsoAngle: 0, headAngle: 0,
    leftUpperArm: -3, rightUpperArm: 3, leftLowerArm: 0, rightLowerArm: 0,
    leftThigh: 0, rightThigh: 0, leftCalf: 0, rightCalf: 0,
  };
};

// ...（完整源码见 src/SkeletonRunner.tsx）

const actionQueue = [
  { name: 'idle', fn: idlePose, duration: 60 },
  { name: 'walk', fn: walkPose, duration: 80 },
  { name: 'run', fn: runPose, duration: 80 },
  { name: 'jump', fn: jumpPose, duration: 90 },
  { name: 'sit', fn: sitPose, duration: 80 },
  { name: 'wave', fn: wavePose, duration: 70 },
  { name: 'bend', fn: bendPose, duration: 70 },
  { name: 'kick', fn: kickPose, duration: 60 },
  { name: 'clap', fn: clapPose, duration: 70 },
  { name: 'punch', fn: punchPose, duration: 60 },
  { name: 'moonwalk', fn: moonwalkPose, duration: 80 },
  { name: 'think', fn: thinkPose, duration: 60 },
  { name: 'exclaim', fn: exclaimPose, duration: 60 },
];

const getActionProgress = (frame: number) => {
  let elapsed = 0;
  for (let i = 0; i < actionQueue.length; i++) {
    const dur = actionQueue[i].duration;
    if (frame < elapsed + dur)
      return { action: actionQueue[i], localFrame: frame - elapsed, index: i };
    elapsed += dur;
  }
  const total = actionQueue.reduce((s, a) => s + a.duration, 0);
  return getActionProgress(frame % total);
};

export const MultiActionCharacter: React.FC = () => {
  const frame = useCurrentFrame();
  const { action, localFrame } = getActionProgress(frame);
  const pose = action.fn(localFrame);
  // ... SVG rendering
};
```

完整源码见 `src/SkeletonRunner.tsx`。

## 核心机制

| 特性 | 实现 |
|------|------|
| 13 个动作 | idle → walk → run → jump → sit → wave → bend → kick → clap → punch → moonwalk → think → exclaim |
| 动作队列 | `actionQueue` 数组按顺序播放，每动作独立时长 |
| 自动循环 | `getActionProgress` 总时长超出后取模循环 |
| 骨骼驱动 | SVG `<g>` 嵌套 + `rotate(angle, cx, cy)` |
| 12 种关节 | bodyY, bodyRotation, torsoAngle, headAngle, 双臂上下臂, 双腿大小腿 |

## 渲染命令

```powershell
npx remotion render MultiActionCharacter out/multi-action-character.mp4 --scale=1 --concurrency=1 --timeout=120000 --overwrite
```

## 动作列表

| 动作 | 时长(帧) | 描述 |
|------|---------|------|
| idle | 60 | 站立呼吸 |
| walk | 80 | 行走 |
| run | 80 | 跑步 |
| jump | 90 | 跳跃（四段缓动） |
| sit | 80 | 坐下 |
| wave | 70 | 挥手 |
| bend | 70 | 弯腰 |
| kick | 60 | 踢腿 |
| clap | 70 | 鼓掌 |
| punch | 60 | 出拳 |
| moonwalk | 80 | 太空步 |
| think | 60 | 抱臂沉思 |
| exclaim | 60 | 仰天感叹 |

## 扩展方法

1. 编写新函数 `const xxxPose = (frame: number) => ({ ...13个关节值 })`
2. 加入 `actionQueue` 数组：`{ name: 'xxx', fn: xxxPose, duration: 60 }`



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

