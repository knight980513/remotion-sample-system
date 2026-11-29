# SVG 线稿 + PNG 色彩叠层（先画后上色）

先手绘 SVG 线稿子路径，完成后同一坐标空间的彩色 PNG 以透明度渐显覆盖。

---

## 路由表

在 `AGENTS.md` 添加：

```markdown
| "线稿上色" / "先画后上色" / "svg overlay" / "lineart overlay" / "线稿显现png" | `skills/animation/svg-lineart-png-overlay.md` |
```

---

## 前置条件

- 已用 potrace 从彩色 PNG 生成线稿 SVG（统 一 viewBox `0 0 1200 1600`，所有 path `stroke="#000" fill="none"`）
- 原始彩色 PNG 宽高比必须与 SVG viewBox 一致（如 1728×2304 = 3:4，1200×1600 = 3:4）
- 项目已有 `ChannelFirstVideoV2.tsx` 中的 `buildCarousel` + SVG 槽渲染管线

---

## 核心概念

```
SVG 坐标空间（viewBox 0 0 1200 1600）
┌──────────────────────────┐
│                          │
│   手绘路径（186条）         │    ← 子路径逐条手绘描出
│                          │
│   彩色 PNG（叠层）          │    ← 路径绘制完成后 opacity 0→1
│   <image x=0 y=0          │
│          width=1200       │
│          height=1600 />   │
│                          │
└──────────────────────────┘
         │
         │  translate(ox, oy) scale(renderScale)
         ▼
屏幕槽位（SLOT_W × SLOT_H）
```

**核心原则**：PNG 和路径必须在**同一个 SVG 坐标空间**内渲染，使用**完全相同的 `translate + scale` 变换**，才能做到像素级的严丝合缝。

---

## 第一步：PNG ↔ SVG 对齐（最重要）

这是整个工作流的根基。如果 PNG 和 SVG 的坐标空间不对齐，一切努力都白费。

### 1.1 确认宽高比一致

```powershell
# 检查 PNG 尺寸
python -c "from PIL import Image; img=Image.open(r'原始图片.png'); print(f'{img.size[0]}x{img.size[1]}')"

# 检查 SVG viewBox
$svg = Get-Content "lineart (N).svg" -Raw
$vb = [regex]::Match($svg, 'viewBox="([^"]*)"')
$vb.Groups[1].Value
```

**要求**：PNG 宽高比必须等于 SVG viewBox 宽高比。

| 文件 | 宽高比 | 示例尺寸 |
|------|--------|---------|
| SVG viewBox | 1200÷1600 = **0.75** | 1200×1600 |
| PNG | 1728÷2304 = **0.75** | 1728×2304 |

如果比例不一致，PNG 在 SVG viewBox 内会被拉伸或裁剪，无法对齐。

### 1.2 对齐机制详解

```
屏幕坐标（SLOT_W × SLOT_H）
│
├─ translate(ox, oy) ── 将 SVG 原点移到槽内居中位置
│
├─ scale(renderScale) ── 将 SVG 坐标缩放至槽内适合大小
│
└─ SVG 坐标空间（viewBox）
   │
   ├─ 路径：M x y C ...     ← 在 viewBox 坐标内定义
   │
   └─ <image x="0" y="0"    ← 在 viewBox 坐标内渲染
             width="1200"
             height="1600" />
```

`ox`、`oy`、`renderScale` 的计算：

```tsx
const fitScale = Math.min(SLOT_W / itemW, SLOT_H / itemH) * 0.85;
const centerX = (bbox.minX + bbox.maxX) / 2;
const centerY = (bbox.minY + bbox.maxY) / 2;
const rOffX = SLOT_W / 2 - centerX * fitScale;
const rOffY = SLOT_H / 2 - centerY * fitScale;
```

路径和 `<image>` 使用同样的 `ox = rOffX, oy = rOffY, itemScale = fitScale`，确保二者在屏幕上的每个像素位置完全重合。

### 1.3 overlayW / overlayH 必须等于 viewBox 尺寸

```tsx
overlayW: 1200,   // SVG viewBox 宽度
overlayH: 1600,   // SVG viewBox 高度
```

**绝不能**用路径包围盒（`bbox`）代替 viewBox，因为：

- 路径包围盒 = 路径实际覆盖区域，可能只有 `1000×1400`
- viewBox = 整个 SVG 画布，是 `1200×1600`
- PNG 图片覆盖整个 viewBox 区域，如果 `<image>` 的 width/height 用包围盒尺寸，图片会被裁剪

**代码中的 fallback 逻辑**：

```tsx
const overlayW = ent.overlayW ?? (bbox.maxX - bbox.minX);
```

`overlayW` 优先使用条目中显式指定的值（1200），仅在未指定时才退而使用包围盒。但包围盒不可靠，**必须始终显式指定**。

### 1.4 渲染位置必须相同

`<image>` 和路径必须在**同一个 `<g transform>` 组**内渲染。

```tsx
// ✅ 正确：<image> 与路径在同一个 transform 组
<g transform={`translate(${ox}, ${oy}) scale(${itemScale})`}>
  <SketchPathFill path="..." />    {/* 路径 */}
  <image href="..." x="0" y="0"    {/* 图片覆盖同一空间 */}
         width="1200" height="1600" />
</g>
```

```tsx
// ❌ 错误：图片作为独立 HTML <img> 渲染，与 SVG 变换不一致
<div style={{ position: 'absolute', left: ax + PAD, top: ..., width: ..., height: ... }}>
  <img src={...} style={{ objectFit: 'contain' }} />  {/* 无法与路径对齐 */}
</div>
```

---

## 第二步：提取 SVG 路径

从 `.svg` 文件提取所有 path 的 `d` 属性：

```powershell
$svg = Get-Content "lineart (N).svg" -Raw
$matches = [regex]::Matches($svg, '<path\s+d="([^"]*)"')
Write-Host "Total paths: $($matches.Count)"
Write-Host "ViewBox: $([regex]::Match($svg, 'viewBox="([^"]*)"').Groups[1].Value)"
```

生成 `love-animation/paths/名称.ts`：

```ts
const viewBox = '0 0 1200 1600';

const subpaths = {
  viewBox,
  stroke: '#000',
  strokeWidth: 2,
  paths: [
    'M 706.9 838.9 C ...',
    'M 554.0 732.3 C ...',
    // ... 所有路径 d 值，逗号分隔
  ],
};

export default subpaths;
```

> 注意：最后一条路径后面不要逗号。 数组通过引用相等（`===`）识别。

---

## 第三步：部署 PNG

```powershell
Copy-Item "原始图片.png" -Destination "public\color-名称.png"
```

---

## 第四步：代码修改（ChannelFirstVideoV2.tsx）

### 4.1 导入路径模块

```tsx
import 名称_PATHS from '../paths/名称';
```

### 4.2 注册特殊路径集

在 `buildCarousel` 中找到：

```tsx
if (subs === REFERENCE_PATHS || subs === SVG_LINEART_13 || subs === PAGE0_PATHS || subs === LINEART_16_PATHS || subs === 镜头感_PATHS.paths) {
```

将 `|| subs === 名称_PATHS.paths` 追加到条件末尾。

**为什么必须加？**  
不加则走 `splitDur()`，每路径最少 6 帧（`MIN_FR = 6`）。186 条路径 → 1116 帧（37 秒）。352 条路径 → 2112 帧（70 秒）。  
特殊路径集按长度百分位分配 1/2/3 帧，大幅缩短总绘制时间。

### 4.3 添加 CAROUSEL 条目

```tsx
{
  content: {
    type: 'svg',
    subpaths: 名称_PATHS.paths,
    stroke: 名称_PATHS.stroke,
    strokeWidth: 名称_PATHS.strokeWidth,
  },
  overlayImage: 'color-名称.png',
  overlayW: 1200,          // SVG viewBox 宽度
  overlayH: 1600,          // SVG viewBox 高度
  overlayFadeFrames: 90,   // 淡入帧数（30fps 下 90帧=3秒）
  duration: 60,            // 占位值，会被 buildCarousel 覆盖
  note: '⑭ 名称·先画线稿再显现色彩',
}
```

---

## 核心代码详解

### 接口字段

**`CarouselEntry`**（行 219-222）：

```tsx
overlayImage?: string;       // public 下的 PNG 文件名
overlayFadeFrames?: number;  // 淡入帧数，默认 30
overlayW?: number;           // SVG viewBox 宽度
overlayH?: number;           // SVG viewBox 高度
```

**`ItemInst`**（行 285-289）：

```tsx
overlaySrc?: string;         // PNG 文件名
overlayFadeFrames?: number;  // 淡入帧数
overlayStartFrame?: number;  // 淡入起始帧（= 最后一条路径完成帧）
overlayW?: number;           // viewBox 宽度
overlayH?: number;           // viewBox 高度
```

### buildCarousel 中传播 overlay（行 669-682）

在 SVG 处理的 `else` 分支末尾（紧接 camera 处理）：

```tsx
if (ent.overlayImage) {
  const fadeFrames = ent.overlayFadeFrames ?? 30;
  const overlayW = ent.overlayW ?? (bbox.maxX - bbox.minX);
  const overlayH = ent.overlayH ?? (bbox.maxY - bbox.minY);
  for (let j = items.length - subs.length; j < items.length; j++) {
    items[j].overlaySrc = ent.overlayImage;
    items[j].overlayFadeFrames = fadeFrames;
    items[j].overlayStartFrame = subCur;  // 最后一条路径的完成帧
    items[j].overlayW = overlayW;
    items[j].overlayH = overlayH;
  }
  ent.duration = (ent.duration ?? 0) + fadeFrames;
  drawEnd = subCur + fadeFrames;
}
```

**关键点**：
- `subCur` 在 forEach 子路径循环后，指向最后一条路径的完成帧
- 遍历所有本条目生成的 SVG items（范围：从 `items.length - subs.length` 到末尾），每个携带相同 overlay 信息
- 延长 `ent.duration` 和 `drawEnd`，确保帧光标正确推进（行 818）

### SVG 槽内渲染 overlay（行 1400-1416）

在 `slotGroups.map` 内，`itemEls` 之前计算：

```tsx
const overlayIt = groupItems.find(it => it.overlaySrc);
const overlayEl = overlayIt && frame >= (overlayIt.overlayStartFrame ?? 0)
  ? (() => {
      const oi = overlayIt!;
      const ovOpacity = Math.min(1, (frame - (oi.overlayStartFrame ?? 0))
                            / (oi.overlayFadeFrames ?? 30));
      const oScale = oi.renderScale ?? SCALE;
      const oOx = oi.renderOffsetX ?? (SLOT_W - SVG_SZ * oScale) / 2;
      const oOy = oi.renderOffsetY ?? (SLOT_H - SVG_SZ * oScale) / 2;
      return (
        <g key="overlay"
           transform={`translate(${oOx}, ${oOy}) scale(${oScale})`}
           style={{ opacity: ovOpacity }}>
          <image href={staticFile(oi.overlaySrc!)}
                 x="0" y="0"
                 width={oi.overlayW ?? 1200}
                 height={oi.overlayH ?? 1600} />
        </g>
      );
    })()
  : null;
```

插入到 SVG 中：

```tsx
<svg width={SLOT_W} height={SLOT_H}>
  {itemEls}
  {overlayEl}
</svg>
```

**对齐的 4 个要素**（缺一不可）：

| 要素 | 值 | 说明 |
|------|-----|------|
| `transform` | `translate(ox, oy) scale(itemScale)` | 必须与路径完全相同 |
| `<image x>` | `0` | viewBox 原点 |
| `<image y>` | `0` | viewBox 原点 |
| `<image width>` | `oi.overlayW` | 必须等于 viewBox 宽度（1200） |
| `<image height>` | `oi.overlayH` | 必须等于 viewBox 高度（1600） |

---

## 关键技术参数

| 参数 | 推荐值 | 说明 |
|------|--------|------|
| SVG viewBox | `0 0 1200 1600` | 所有 potrace 线稿统一规格 |
| PNG 宽高比 | 3:4（与 viewBox 一致） | 1728×2304 等 |
| `overlayW / overlayH` | **1200 × 1600** | 必须等于 viewBox，不能等于路径包围盒 |
| `overlayFadeFrames` | **90** | 30fps 下 3 秒，低于 30 帧会"闪出" |
| 路径帧分配 | 1/2/3 帧（按长度百分位） | 短路径（<20%）1 帧，中路径 2 帧，长路径（>80%）3 帧 |
| `strokeWidth` | 2（SVG 坐标） | 渲染时自动换算为屏幕像素 |
| `renderScale` | 动态 `min(SLOT_W/w, SLOT_H/h) * 0.85` | 路径包围盒适配槽位 |
| 笔可见性 | 不设 drawDuration 时全程跟随 | hidePenFrame 未定义则逐路径显示 |

---

## 踩坑记录

### 🚨 最重要：图片与路径不对齐

**症状**：PNG 比 SVG 小一圈，或位置偏移，或边缘裁剪。

**根因 1**：`overlayW/H` 用了路径包围盒而非 viewBox。

```
包围盒：  1000 × 1400  ← 路径实际覆盖区域
viewBox： 1200 × 1600  ← SVG 完整画布
PNG：     1728 × 2304  ← 覆盖整个画布
```

路径如果没画到 viewBox 边缘（常见于居中构图），包围盒就小于 viewBox。  
PNG 的像素信息覆盖整个 viewBox 区域，用包围盒尺寸渲染会导致图片被裁剪掉边缘部分。

**解决**：始终显式指定 `overlayW: 1200, overlayH: 1600`。

**根因 2**：PNG 用 HTML `<img>` 渲染而非 SVG `<image>`。

`object-fit: contain` 和 SVG 的 `translate + scale` 变换使用的坐标计算不同，无法严格对齐。

**解决**：`<image>` 放在与路径相同的 `<g transform>` 组内。

**根因 3**：PNG 宽高比与 viewBox 不一致。

如果 PNG 是 1920×1080（16:9）而 viewBox 是 1200×1600（3:4），则无法同时对齐两边。

**解决**：确认宽高比一致，必要时裁剪或补边。

### 📐 图片与路径大小不一致 

**症状**：路径看起来比图片大或小一圈。

**根因**：`renderScale` 是基于路径包围盒计算的，PNG 的宽高比虽然与 viewBox 一致，但包围盒大小 ≠ viewBox 大小。路径的 `translate(ox, oy) scale(fitScale)` 变换将包围盒映射到屏幕槽位，而 PNG 的变换与之完全一致，但如果包围盒比 viewBox 小，路径在屏幕上的缩放比例会小于 PNG 应有的缩放比例。

**解决**：确认 `overlayW/H = viewBox`，且 `<image>` 的 width/height = viewBox 尺寸。  
这是理论上的"微差"问题，实际 0.85 保留 15% 边距，视觉上不明显。如果仍有偏差，调整 `overlayW/H` 为更精确的 SVG 内容边界尺寸。

### ⏱ 300+ 条路径绘制 70 秒

**症状**：路径绘制时间过长。

**根因**：`splitDur()` 每路径 MIN_FR=6，352 条 = 2112 帧。

**解决**：加入特殊路径集判断，改 1/2/3 帧分配 → 约 700 帧（23 秒）。

### 💨 淡入太快像"闪出"

**症状**：PNG 突然出现而非逐渐显现。

**解决**：`overlayFadeFrames: 90`（3 秒）。

### ✏️ 笔不出现或过早消失

**机制**：`hidePenFrame` 控制笔消失。不设 `drawDuration` 则 `hidePenFrame = undefined`，笔跟随每条路径全程。

**建议**：不设 `drawDuration`，让笔在每条路径绘制时都出现。

---

## 完整 checklist

- [ ] **SVG 与 PNG 对齐**
  - [ ] SVG viewBox 尺寸记下（如 1200×1600）
  - [ ] PNG 宽高比与 viewBox 一致（3:4）
  - [ ] `overlayW: viewBox_width`, `overlayH: viewBox_height` **显式指定**
  - [ ] `<image>` 放在与路径相同 `<g transform>` 组内
- [ ] **路径文件**
  - [ ] `paths/名称.ts` 创建
  - [ ] export `{ viewBox, stroke, strokeWidth, paths[] }`
- [ ] **PNG 部署**
  - [ ] `public/color-名称.png`
- [ ] **代码修改**
  - [ ] import 添加
  - [ ] 特殊路径集 `===` 注册
  - [ ] CAROUSEL 条目：`overlayImage`, `overlayW/H`, `overlayFadeFrames`
- [ ] **验证**
  - [ ] `npx tsc --noEmit` 通过

---

## 参考行号（ChannelFirstVideoV2.tsx）

| 位置 | 内容 |
|------|------|
| 14 行附近 | import 路径模块 |
| 219-222 | `CarouselEntry` 接口 overlay 字段 |
| 249-251 | CAROUSEL 条目 ⑭ 完整示例 |
| 285-289 | `ItemInst` 接口 overlay 字段 |
| 527 | 特殊路径集 `===` 判断 |
| 669-682 | buildCarousel 中 overlay 传播 |
| 1400-1416 | SVG 槽内 overlay `<image>` 渲染 |
| 1513 | ImageContent.fadeFrames 支持 |
