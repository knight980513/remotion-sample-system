# PNG → SVG 工作流指南

将线稿 PNG 转为 SVG 路径（描边动画用），共 8 种方案，按需选择。

---

## 方案对比总表

| # | 方案 | 适用场景 | 效果特点 | 工具位置 |
|---|------|---------|---------|---------|
| 1 | 破碎路径绘画 | 纯手绘动画（众多路径） | 破碎感、手绘感强，路径多 | `lineart-to-svg/破碎路径绘画svg.html` |
| 2 | Python potrace 管线 | 光滑、无黑点 | 单线骨架，非常干净，适合字体 PNG | `my_images/convert.py` |
| 3 | 原始 SVG（简单） | 简单但不平滑 | 基础 Bezier 拟合，适合字体 SVG | `lineart-to-svg/原始svg.html` |
| 4 | 原始 SVG（彩色） | 有色彩的图 | 保留原图颜色 | `lineart-to-svg/原始svg - 副本.html` |
| 5 | 光滑 SVG 路径绘画 | 备用方案 1 | 降噪 + 像素追踪 + 光滑拟合 | `lineart-to-svg/光滑svg路径绘画.html` |
| 6 | （备用方案 2） | 备用 | — | — |
| 7 | Inkscape 手动 | 需要精细控制 | 手动操作，精度最高 | Inkscape 软件 |
| 8 | AI 生成 | 复杂简笔画运动视频 | 直接出视频，无需转 SVG | AI 视频工具 |

---

## 方案 1：破碎路径绘画（手绘动画首选）

适合要做成 **stroke-dasharray 描边动画** 的众多路径。

**工具：** `C:\Users\MINISFORUM\Desktop\ceshi\lineart-to-svg\破碎路径绘画svg.html`

**用法：**
1. 在浏览器中打开该 HTML
2. 上传 PNG 线稿（白底黑线）
3. 调整参数（二值化阈值、简化容差等）
4. 点击导出 → 得到 SVG 文件
5. 将 SVG 放入 `my_images/`，运行 `extract-videoscribe-paths.js` 即可接入动画管线

---

## 方案 2：Python potrace 管线（光滑无黑点）

适合 **字体 PNG**、需要极干净线条的场景。通过 skeletonize 细化到 1px 中心线后再用 potrace 追踪，不会产生轮廓黑点。

**脚本：** `C:\Users\MINISFORUM\Desktop\ceshi\my_images\convert.py`

**依赖：** Python + numpy + Pillow + scikit-image + potrace（命令行工具）

**用法：**
1. 修改 `convert.py` 中的 `files` 列表，填入你的 PNG 文件名
2. 运行 `python my_images/convert.py`
3. 输出 SVG 到 `my_images/page-X.svg`

**核心原理：**
```
PNG → 二值化 → skeletonize（1px 骨架）→ BMP → potrace → SVG
```

`potrace` 参数：
- `--turdsize 20` — 忽略小杂点（越大越忽略）
- `--alphamax 1.2` — 曲线平滑度
- `--opttolerance 0.2` — 优化力度

**后处理**（脚本自动完成）：
- 将 `fill="#000000" stroke="none"` 替换为 `fill='none' stroke='#000' stroke-width='3.5' ...`
- 添加白色背景 rect

### 方案 2b：彩色 potrace 管线（保留颜色）

**脚本：** `C:\Users\MINISFORUM\Desktop\ceshi\my_images\convert-color.py`

适合 **彩色线稿**，需要保留原始颜色。流程：色彩量化 → 按色分离 → 形态学清洗 → 逐色 skeletonize + potrace → 合成彩色 SVG。

**用法：**
1. 修改 `convert-color.py` 中的 `files` 列表（支持绝对路径）
2. 运行 `python my_images/convert-color.py`
3. 输出 SVG 到 `my_images/page-5-color.svg`

**核心原理：**
```
PNG → RGB → 色彩量化(32色) → 按色分离mask → 移除小对象 + 开闭运算 → 逐色skeletonize → BMP → potrace → 着色 → 合并SVG
```

**与黑白版的区别：**
| | 黑白版 (convert.py) | 彩色版 (convert-color.py) |
|---|---|---|
| 输入 | 灰度 → 二值化 | RGB → 色彩量化 |
| skeletonize | 全图一次 | 逐色分别做 |
| 形态学处理 | 无 | remove_small_objects + 开闭运算去噪 |
| 输出 | 单色路径 | 每个颜色一个 `<g>` 分组 |
| 坐标缩放 | 原生 potrace | 缩小处理 + 回缩到原始尺寸 |

**关键设计决策（防止碎路径）：**
- 量化后的抗锯齿边缘会产生孤立色块 → `remove_small_objects` 过滤 + 开闭运算清洗
- 相近色合并 (`MERGE_THRESHOLD`) 防止同色线稿被拆分到多个 palette 索引
- 掉小色块（如 <500px）直接丢弃，避免产生 1~2 条碎路径
- 大图自动缩小到 `MAX_PX=1024` 处理，防内存溢出

**可调参数：**
- `NUM_COLORS = 32` — 量化目标色数（越多越精细，但可能产生更多碎色块）
- `WHITE_THRESHOLD = 245` — 三个通道均高于此值的颜色视为背景
- `MERGE_THRESHOLD = 50` — 色差小于此的 palette 色合并（避免同色被拆分）
- `MIN_AREA = 500` — 少于 N 像素的色块跳过（越大越干净，越小保留越多细节）
- `MAX_PX = 1024` — 缩小到该边长处理（防内存溢出）

---

## 方案 3：原始 SVG 转换（简单，适合字体 SVG）

适合**不需要平滑**的简单线稿，基础 Bezier 曲线拟合。

**工具：** `C:\Users\MINISFORUM\Desktop\ceshi\lineart-to-svg\原始svg.html`

**用法：** 浏览器打开 → 上传 PNG → 导出 SVG

---

## 方案 4：原始 SVG 转换（保留颜色）

适合**有颜色的线稿**，会提取原图的颜色信息。

**工具：** `C:\Users\MINISFORUM\Desktop\ceshi\lineart-to-svg\原始svg - 副本.html`

**特点：** 多了一个「保留颜色」复选框，勾选后每个路径会采样原图的颜色。

---

## 方案 5：光滑 SVG 路径绘画（备用）

适合需要**降噪 + 强制合并 + 光滑拟合**的场景。

**工具：** `C:\Users\MINISFORUM\Desktop\ceshi\lineart-to-svg\光滑svg路径绘画.html`

**特点：** 可调节线宽，路径会被合并成更少的线条，更光滑。

---

## 方案 6：（备用）

预留方案，后续补充。

---

## 方案 7：Inkscape 手动操作

适合对 SVG 路径质量有**精细控制**需求的场景。

**填充图 → 中心线白描：**
1. 打开图片（导入）
2. 选中图片 → 路径 > 描绘位图（Shift+B）
3. 模式选「中心线（自动检测）」
4. 预览并确认 → 确定
5. 结果路径设置：**填充无（fill="none"）、描边有（stroke="#000"）**

**已有路径图 → 调整描边属性：**
1. 导入或打开包含路径的 SVG
2. 选中所有路径
3. 填充设为无，描边设为黑色
4. 设置描边宽度（建议 3.5~5px）

---

## 方案 8：AI 生成

适合**复杂的简笔画运动视频**，直接用 AI 视频工具生成动画，不需要经过 PNG → SVG → 描边动画的管线。

**场景：** 如果手绘线条非常复杂（如全身人物动作），用传统描边动画制作成本高，AI 直接出视频更高效。

---

## 通用后续流程

无论用哪种方案得到 SVG，如果要接入描边动画系统：

1. 将 SVG 放入 `C:\Users\MINISFORUM\Desktop\ceshi\my_images\`
2. 修改 `scripts/extract-videoscribe-paths.js`，在 `filenames` 数组中添加文件名
3. 运行 `node scripts/extract-videoscribe-paths.js`
4. 重新生成 `src/handdrawn/data/videoscribe-paths.ts`
5. 创建 Scene 组件（参考 `DogTongueScene.tsx`）
6. 注册到 `src/Root.tsx`
