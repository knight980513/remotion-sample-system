# GDP知识 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：数据图表 | 生成：2026-09-01


---

## 来源：skills/animation/carousel-lineart-timeline.md（8.7KB 完整）

# 轮播线稿时间轴（Carousel Lineart Timeline）— 恋爱动画专用

Remotion 中实现扁平化轮播式时间轴，多组 SVG 线稿从右向左流过 3 槽视口。

---

## 设计基准（恋爱动画专用）

以下规则仅适用于 SexEdScene 恋爱动画，不写入全局。

### 1. 色彩方案：黑白配
- 所有 SVG 描边统一为 `stroke: '#000'`
- 填充色仅用于部分带 fillColor 的卡片元素（灯泡、身体等），用淡彩色

### 2. strokeWidth 规则（按路径数量分级）

| 条件 | strokeWidth | 视觉厚度 |
|------|------------|----------|
| 路径数 ≥ 90 条 | `strokeWidth: 2` | 随 fitScale 缩放 |
| 文字 SVG | `strokeWidth: 20` | ≈6 视觉像素 |
| 其余（路径数 < 90） | 不设显式值，用 `renderStrokeWidth` 自动补偿 | ≈10 视觉像素 |

**注意**：`renderStrokeWidth = Math.round(10 / fitScale)` 自动保证 ≈10px 视觉粗细。90 条以上的粗线稿用 `strokeWidth: 2` 使其视觉更细；文字用 `strokeWidth: 20` 补偿缩放后约 6px。

### 3. 最短路径延迟显示（路径数 ≥ 200 时适用）
- 当 SVG 路径数 ≥ 200 条时，按路径长度排序，最短的 30% 延迟到主路径绘制完成约 70% 时才完整显示
- 这些路径不参与 stroke-dashoffset 逐笔动画，而是在大部分路径画完后一次性完整出现
- `showAt = entry_start + floor(ent.duration * 0.7)`
- 加速整体进度，同时保留视觉完整性
- 阈值从 90 提高到 200，避免 LINEART_16（174 条）触发跳过导致批量弹入变黑

### 4. 大小均匀一致
- 所有元素在槽位中占用的视觉空间保持一致
- 缩放基准：以 `SLOT_W × SLOT_H` 为容器，按最大长宽比适配
- `fitScale = min(SLOT_W / itemW, SLOT_H / itemH)`（不使用 `* 0.85` 缩小系数）

### 5. 串行执行（元素逐一完成）
- **每个元素必须完全结束后下一个才能开始**
- 包括：路径绘制完成 → 抖动（如有）结束 → 涂鸦填充（如有）完成 → 所有修饰效果结束
- 不允许两个元素同时活跃在屏幕上（除非是同一个元素的子部分）
- 这意味着：
  - 不使用并行槽位（每个时间点只有一个元素可见）
  - 不产生进位项（carry-over）
  - 无页面滑动重叠
  - 一个元素的 `duration` 包含其所有子效果的总时长

---

## 问题 & 解决方案

### 1. 扁平化 CAROUSEL 系统

**问题**：旧的 `ROUNDS`/`FLAT_ITEMS` 设计复杂，元素被分组到"轮次"中，难以独立控制位置和时序。

**方案**：改用平坦的 `CarouselEntry[]` 数组 + `buildCarousel(entries)` 函数。

```
interface CarouselEntry {
  content: SlotContent;
  duration: number;
}
```

`buildCarousel` 将每个 entry 展开为 `ItemInst[]`：
- SVG 的每个 subpath 独立为一个 ItemInst
- 每个 ItemInst 有独立 `startFrame`, `duration`, `page`, `slot`
- 用 `pageSlotForIndex(i)` 固定分配槽位（索引 0→slot 0, 1→slot 1, ≥2 按奇偶分配）

### 2. splitDur 与 inputRange 错误

**问题**：`inputRange must be strictly monotonically increasing but got [N,N]`

**原因**：`splitDur(total, parts)` 当 `total < parts` 时，部分 subpath 分到 0 帧，导致 `interpolate(frame, [start, start+0], ...)` 报错。

```
function splitDur(total, parts) {
  const base = Math.floor(total / parts);
  const extra = total - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < extra ? 1 : 0));
}
```

**方案**：确保 `duration >= subpaths.length`，每条路径至少 1 帧。

### 3. 视觉粗细一致性

**问题**：相同 `strokeWidth` 值在不同 SVG 上视觉粗细不同。

**原因**：`buildCarousel` 中会计算 `fitScale`（基于 SVG bbox 缩放适配槽位）。视觉粗细 = `strokeWidth × fitScale`。不同 SVG 的 bbox 不同 → `fitScale` 不同 → 视觉粗细不同。

**方案**：
- `renderStrokeWidth = Math.max(1, Math.round(STROKE_PX / fitScale))` 自动补偿缩放，保证视觉≈10px
- 渲染时：`strokeWidth={it.content.strokeWidth ?? it.renderStrokeWidth ?? 4}`
- **有显式 `strokeWidth` → 用显式值（跳过补偿）**
- **无显式 `strokeWidth` → 用 `renderStrokeWidth`（自动补偿）**
- 要控制视觉粗细，要么省略 `strokeWidth`，要么根据 `fitScale` 反算

### 4. 线稿抖动（Lineart Shake）

**问题**：线稿（FILL_PATH / FILL_PATH_NORM）绘制完成后需要持续抖动，模拟手绘不稳定感。

**方案**：
- `LINEART_SET = new Set([...FILL_PATH, ...FILL_PATH_NORM])`
- `isLineart(it)` 检查 `LINEART_SET.has(it.content.subpaths[0])`
- `lineartShake` 使用 `items.some()` 检查是否有活跃线稿项，返回正弦抖动偏移
- `SHAKE_AFTER = 90` — 绘制结束后继续抖动 90 帧
- `drawingItem` 对 lineart 项延长可见性：`endF = it.startFrame + it.duration + (isLine ? SHAKE_AFTER : 0)`

### 5. SVG 坐标归一化

**问题**：原始 SVG 使用 `viewBox="0 0 2000 2000"`，坐标范围 0-2000，不适合直接用于 200×200 的 SVG 画布。

**方案**：用 Python 脚本提取所有 `<path d="...">`，将所有数字除以 10，归一化到 0-200 范围，生成 TypeScript 常量文件。

### 6. FILL_PATH vs FILL_PATH_NORM

**问题**：两份线稿路径数据来源：
- `FILL_PATH`：原始坐标（0-2000），74 条路径，需要大 `strokeWidth`（20）
- `FILL_PATH_NORM`：归一化坐标（0-200），73 条路径，使用默认 `strokeWidth`

**注意**：两者坐标范围不同，不能混用同样的 `strokeWidth`。

### 7. 填充涂鸦（Scribble Fill）

**问题**：需要给 SVG 路径填充颜色，但不能用普通 fill（要手绘感）。

**方案**：
- `genScribbleZigzag(bbox, passes)` 生成 Z 字形涂鸦路径
- `SCRIBBLE_EXTRA = 18` 帧给涂鸦动画
- 路径绘制完成后立即播放涂鸦填充
- `fillReadyFrame = cur + ent.duration + SCRIBBLE_EXTRA` 控制填充出现时机

### 8. 进位项（Carry-Over）

**问题**：偶数索引（≥2）的新元素需要触发页面滑动，旧元素需要留在下一页继续可见。

**方案**：
- `SLIDE_DIST = SLOT_W * 2`（1280px），`SLIDE_DUR = 10` 帧
- 偶数索引触发进位：当前 entry 的 subpaths 被复制为 "carry-over" 项
- 进位项放在 `slideEnd = cur + ent.duration + SLIDE_DUR`，`duration: 1`
- 标记 `isCarryOver: true`，`drawingItem` 跳过进位项

### 9. 图片相关功能移除

**问题**：尝试添加演员照片到轮播，经过 rembg/grabCut 等多次尝试均因内存或质量失败。

**方案**：删除所有图片相关类型（`ImageContent`, `SideBySideContent`）、CAROUSEL 条目、渲染代码和临时脚本。

### 10. 逐路径颜色（Per-Path Stroke Colors）

**问题**：SVG 每根路径有独立的 stroke 色（深灰、绿色等），但渲染时统一用 `#000`。

**方案**：
- 提取时同时解析 `stroke` 属性，生成 `LINEART_16_STROKES` 平行数组
- `SvgContent` 增加 `strokes?: string[]` 字段
- 构建时：`stroke: svgC.strokes?.[spi] ?? svgC.stroke`
- 聚类模式下：`lineart16ColorMap` 通过 `pathInfo.d` 查色

### 11. 聚类绘制（Clustered-Svg for LINEART_16）

**问题**：LINEART_16（174 条路径）逐笔绘制耗时 ~348 帧，且最短路径跳过后批量弹入变黑。

**方案**：
- 用 `buildAnimPlan(..., 'clustered', ...)` 空间聚类，将 174 条路径分为 ~24 组
- 组内路径同时绘制，组间依次推进
- 总绘制 ~120 帧，完成后停留 10 帧滑动
- 无跳过机制，无弹入闪烁，保留原始 SVG 颜色

---

## 关键常量

| 常量 | 值 | 说明 |
|------|-----|------|
| `SLOT_W` | 640 | 槽位宽度 |
| `SLOT_H` | 690 | 槽位高度 |
| `STROKE_PX` | 10 | 目标视觉描边粗细(px) |
| `SCRIBBLE_EXTRA` | 18 | 涂鸦填充额外帧数 |
| `SLIDE_DUR` | 10 | 页面滑动持续时间 |
| `INITIAL_DELAY` | 20 | 初始延迟帧数 |
| `ENTRY_GAP` | 15 | 子动画间间隔帧数 |
| `CLUSTER_HOLD` | 10 | 聚类绘制完成后停留帧数 |
| `SHAKE_AFTER` | 90 | 线稿抖动延持续帧数 |

### 绘制帧数自动计算

所有 `type: 'svg'` / `type: 'wave-svg'` 入口的 `duration` 不再使用固定值，改为 `ent.duration = totalDraw`（路径逐笔绘制总帧数），基于路径长度分档：

| 路径长度分位 | 每路径帧数 |
|-------------|-----------|
| 最短 20% | 1 帧 |
| 20%–80% | 2 帧 |
| 最长 20% | 3 帧 |

`totalDraw = sum(durs)` 为所有子路径帧数之和，作为该入口的实际时长。

### 聚类算法（clustered-svg）

路径数多的 SVG 可使用 `buildAnimPlan(..., 'clustered', ...)` 进行空间聚类分组绘制：

1. 按长度排序，取前 25% 为「主干路径」，用 `ensureGridCoverage` 保证覆盖 3×3 空间网格
2. 主干按 `startX` 从左到右排列
3. 每条主干分配最近邻的「次要路径」（`perMajor ≈ 14` 条）
4. 每组依次绘制，组内路径同时出现

LINEART_16 配置：`targetGroups: 25`, `groupDuration: 5`, `CLUSTER_HOLD: 10`

### 12. 顺序聚类（seq-clustered-svg）strokeWidth 与颜色回归

**问题**：替换旧 `clustered-svg` 为 `seq-clustered-svg` 后，10 号条目（LINEART_16_PATHS）颜色丢失且 strokeWidth 反复出错。

#### 颜色丢失

**现象**：10 号条目所有路径变为纯黑。

**原因**：旧 `clustered-svg` handler 通过 `lineart16ColorMap[pathInfo.d] ?? cC.stroke ?? '#000'` 逐路径查找原始颜色。新 `seq-clustered-svg` handler 只用了 `sC.stroke ?? '#000'`，跳过了颜色映射。

**方案**：恢复查找：
```ts
stroke: lineart16ColorMap[pathInfo.d] ?? sC.stroke ?? '#000'
```

#### strokeWidth 反复失误

**现象**：10 号条目在修改 strokeWidth 时经历了一系列过细→过粗的反复。

**根因**：`seq-clustered-svg` handler 中，strokeWidth 取决于三个因素：
- CAROUSEL 条目的 `strokeWidth`（显式覆盖）
- handler 的默认值（`sC.strokeWidth ?? 默认值`）
- `renderStrokeWidth = Math.round(STROKE_PX / fitScale)`（来自 `rd` 展开）

**变更记录**（原 `clustered-svg` 默认值 3）：

| 步骤 | 行为 | 默认值 | 条目值 | 生效值 | 效果 |
|------|------|--------|--------|--------|------|
| 原 | 旧 handler `strokeWidth: 3` 硬编码 | 3 | (无) | 3 | 屏幕 0.81px，配合颜色可接受 |
| 1 | 移除了 `lineart16ColorMap` | 3 | (无) | 3 | 变纯黑，用户认为颜色太浅 |
| 2 | 用户说"改成 1 像素" | 1 | — | 1 | 屏幕 0.27px，更浅 |
| 3 | 改为 `sC.strokeWidth ?? sw`（sw≈37） | sw | `strokeWidth: 1` | 1 | 条目覆盖了默认值，仍是 1 |
| 4 | 移除条目覆盖 | sw | (无) | sw≈37 | 屏幕 ≈10px，太粗 |
| 5 | **最终**：恢复 `sC.strokeWidth ?? 3` | 3 | (无) | 3 | 回到原始状态 |

**教训**：
1. 不同数据源的 fitScale 差异很大（LINEART_16=0.27, SVG_LINEART_13=3.39），同一 strokeWidth 值在不同条目上屏幕粗细不同
2. `renderStrokeWidth` 自动补偿 fitScale，保证 ≈10 屏幕像素
3. handler 的 `strokeWidth` 是 SVG 坐标空间值，与 fitScale 相乘才是屏幕像素
4. CAROUSEL 条目的 `strokeWidth` 会覆盖 handler 默认值，必须明确意识这一点
5. 不要因为"颜色太浅"就删除颜色映射——先确认是颜色还是粗细问题

**最终方案**：

**核心原则：利用 `sw` 自动补偿 fitScale，但精细线稿可显式覆盖。**

- `seq-clustered-svg` handler 逻辑：`strokeWidth: sC.strokeWidth ?? sw`
  - `sw = Math.round(STROKE_PX / fitScale)` — 目标 ≈10 屏幕像素，自动适配所有 fitScale
  - **大多数条目不设 `strokeWidth`** → 走 `sw`，粗细一致
  - **精细/小坐标线稿设 `strokeWidth: 1`** → 屏幕 3–4px，避免 10px 太粗
  - 仅在需要非标准粗细时才设显式值，但要意识到它受 fitScale 缩放
- `lineart16ColorMap` 保留原始路径颜色
- `renderStrokeWidth: sw` 来自 `rd` 展开，作为屏幕像素的最终补偿

**决定粗细流程**：
1. 条目有 `strokeWidth`？→ 用该值（SVG 坐标空间，`× fitScale = 屏幕像素`）
2. 条目无 `strokeWidth`？→ 用 `sw`（自动保证 ≈10px 屏幕）
3. 视觉粗细不满足？→ 反算 `desired_screen / fitScale`，写入条目 `strokeWidth`

**典型值参考**：

| 数据源 | fitScale | sw | 设 `strokeWidth: 1` 屏幕 | 设 `strokeWidth: 3` 屏幕 |
|--------|----------|----|------------------------|------------------------|
| REFERENCE_PATHS | ~0.27 | ~37 | 0.27px (太细) | 0.81px (偏细) |
| LINEART_16 | ~0.27 | ~37 | 0.27px (太细) | 0.81px (偏细) |
| SVG_LINEART_13 | ~3.39 | ~3 | 3.39px (精细线稿合适) | 10.2px (太粗) |

→ 大坐标线稿不设显式值走 `sw`（10px 合适）；精细线稿设 `strokeWidth: 1`（3.4px 合适）

---

## 相关文件

- `love-animation/scene/SexEdScene.tsx` — 主场景
- `love-animation/scene/buildCarousel` — 轮播构建函数
- `love-animation/scene/fill_path.ts` — 原始坐标线稿路径
- `love-animation/scene/fill_path_norm.ts` — 归一化线稿路径
- `love-animation/scene/lineart13.ts` — 新增线稿路径（610条）
- `love-animation/scene/lineart16.ts` — LINEART_16 路径（174条）+ 逐路径颜色
- `src/handdrawn/algorithm/svg-draw-algorithm.ts` — 聚类算法 `buildAnimPlan`
- `src/Root.tsx` — 引入 `SEXED_TOTAL_FRAMES`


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

