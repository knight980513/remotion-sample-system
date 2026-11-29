# 手绘动画导出（Remotion Render 高清输出）

将手绘动画 Remotion composition 导出为高清 MP4，覆盖清晰度、分辨率（2K/4K）、内存崩溃、黑边等全套解决方案。

---

## 标准导出命令

### 1. 1080p 高清（基础）
```bash
npx remotion render <compositionId> out/<name>.mp4 --crf=1 --concurrency=2
```

### 2. 2K（2560×1440）
```bash
npx remotion render <compositionId> out/<name>-2k.mp4 --scale=1.3333333333333333 --crf=1 --concurrency=2
```

### 3. 4K（3840×2160）
```bash
npx remotion render <compositionId> out/<name>-4k.mp4 --scale=2 --crf=1 --concurrency=2
```

### 快速单帧预览（不导出视频，先验证画面）
```bash
npx remotion still <compositionId> out/preview.png --frame=300 --scale=1.3333333333333333
```

---

## 关键参数

| 参数 | 值 | 说明 |
|------|-----|------|
| `--crf` | `1` | 接近无损压缩。**默认 CRF 对大面积纯白背景会分配极低码率，手绘细线条被压缩糊掉**（实测默认导出 1080p 码率仅 ~700 kbps） |
| `--concurrency` | `2` | 降低渲染并发。全屏 SVG + drop-shadow 滤镜内存占用大，默认并发会触发 Chrome OOM |
| `--scale` | `1.3333333333333333`(2K) / `2`(4K) | **等比缩放整个画面**（浏览器原生按目标分辨率超采样渲染，细描边更锐利）。必须用 16 位精度，见问题 5 |
| `--width` / `--height` | **不要用** | 只放大画布、不缩放内容，会导致黑边（见问题 4） |

### 分辨率换算表

| 目标 | 公式 | scale |
|------|------|-------|
| 1080p | 1× | 1 |
| 2K (2560×1440) | 4/3 × | 1.3333333333333333 |
| 4K (3840×2160) | 2× | 2 |

---

## 问题 & 解决方案

### 1. 导出视频模糊
**现象**：手绘细线条（1-4px）模糊、发虚。
**根因**：
- 默认 CRF 编码 + 1× 渲染
- 背景大面积纯白 → H.264 认为画面"很平"，分配极少比特
- 大量滑动/抖动/呼吸阴影动画 → 时间维度压缩糊掉运动边缘
- 实测 1080p 默认导出码率仅 ~700 kbps（正常高清需要 8-20 Mbps）
**方案**：`--crf=1` + `--scale` 超采样。

### 2. Chrome 内存不足崩溃
**现象**：渲染到一半报 `Could not take a screenshot because Google Chrome ran out of memory or disk space`。
**根因**：全屏 SVG + 多层 drop-shadow filter（凌空投影/呼吸阴影）渲染耗内存，默认并发太高。
**方案**：`--concurrency=2`；若仍崩溃可降到 `1`。

### 3. 浏览器启动超时
**现象**：`Error: Timed out after 30000ms while setting up the headless browser`。
**性质**：环境间歇性问题，与代码无关。
**方案**：直接重试即可（通常重试即成功）。

### 4. 导出后右侧/底部大片黑边（最高频坑）
**现象**：画面只占左上 1920×1080，右侧和底部露出大块黑色。
**根因**：组件根 div 硬编码 `width: 1920, height: 1080`。用 `--width=2560 --height=1440` 只会放大画布到 2K，组件内容仍是 1920×1080 顶在左上角 → 右侧 640px + 底部 360px 露出背景。
**方案**：**必须用 `--scale`**（等比缩放整个画面，内容填满帧），禁用 `--width/--height`。
**验证**：渲染单帧 still，用 node + sharp 探测四角像素，非黑即填满。

### 5. `--scale` 报非整数高度错误
**现象**：`The "height" prop passed to stitchFramesToVideo() must be an integer, but is 1439.999999964`。
**根因**：`--scale=1.3333333333`（10 位小数）→ `1080 × 1.3333333333 = 1439.999999964`；Remotion 直接把原始乘积传给编码器，不取整。
**方案**：用双精度完整精度 `--scale=1.3333333333333333`（= 4/3 的 double 表示，恰好 `1080×4/3 = 1440`、`1920×4/3 = 2560`，浮点下正好是整数）。

---

## 验证方法

### 分辨率/码率确认
```bash
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,bit_rate -of default=noprint_wrappers=1 out/<file>.mp4
```

### 黑边像素探测（node + sharp）
```js
const sharp = require('sharp');
const fs = require('fs');
(async () => {
  const { data, info } = await sharp(fs.readFileSync('out/preview.png')).raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, ch = data.length / (w * h);
  const probe = (x, y) => { const i = (y * w + x) * ch; return [data[i], data[i+1], data[i+2]]; };
  console.log('四角:', probe(10,10), probe(w-10,10), probe(10,h-10), probe(w-10,h-10));
})();
```
四角若为 `[255,255,255]`（白底）即画面填满无黑边。

---

## 注意事项

- **禁止用 PowerShell `Set-Content` / `-replace` 修改含中文的代码文件**——会按 ANSI 重写导致中文乱码。文件修改一律用 edit/write 工具。
- 导出前确认 composition 已注册（`src/Root.tsx` 中的 `<Composition id=...>`），id 以注册名为准。
- `--crf=1` 文件体积大（2K 手绘动画几十~上百 MB）属正常，体积无要求时优先保清晰度。
- 项目 package.json 中的 `render-edu` / `render-china` 脚本是既有高质量参数范例（`--crf=1 --scale=2`）。
- 渲染输出统一放 `out/` 目录。

---

## 相关文件

- `src/Root.tsx` — composition 注册（id / fps / 尺寸 / schema / defaultProps）
- `package.json` — `scripts.render*` 既有导出脚本
- `love-animation/scene/ChannelFirstVideoV3.tsx` / `ChannelFirstVideoV5.tsx` — 手绘动画场景示例（1920×1080 硬编码根 div）
