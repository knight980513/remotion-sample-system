# 羽毛飘风 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：通用动画 | 生成：2026-09-01


---

## 来源：skills/animation/flag-waving.md（5.4KB 完整）

# 3D 旗帜飘扬动画

基于 `@remotion/three` + 真实国旗照片纹理的 3D 布料旗帜动画。

## 文件结构

```
src/FlagBackground/
├── FlagRealBg.tsx        # ThreeCanvas 入口
├── FlagRealScene.tsx     # Three.js 场景（核心）
└── {code}_flag.png       # 当前国旗图片
```

---

## 完整源码

### `FlagRealBg.tsx` — ThreeCanvas 入口

```tsx
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill } from 'remotion';
import { FlagRealScene } from './FlagRealScene';

export const FlagRealBg: React.FC = () => {
	return (
		<AbsoluteFill style={{ backgroundColor: '#000' }}>
			<ThreeCanvas
				width={1920}
				height={1080}
				gl={{
					alpha: false,
					antialias: true,
					powerPreference: 'high-performance',
					failIfMajorPerformanceCaveat: false,
				}}
				camera={{
					fov: 35,
					near: 0.1,
					far: 1000,
					position: [0, 0, 10],
				}}
			>
				<FlagRealScene />
			</ThreeCanvas>
		</AbsoluteFill>
	);
};
```

### `FlagRealScene.tsx` — Three.js 场景

```tsx
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import flagImage from './{code}_flag.png';

function hash21(px: number, py: number): number {
	const n = Math.sin(px * 127.1 + py * 311.7) * 43758.5453123;
	return n - Math.floor(n);
}

function smoothNoise2D(x: number, y: number): number {
	const ix = Math.floor(x);
	const iy = Math.floor(y);
	const fx = x - ix;
	const fy = y - iy;
	const ux = fx * fx * (3 - 2 * fx);
	const uy = fy * fy * (3 - 2 * fy);
	const a = hash21(ix, iy);
	const b = hash21(ix + 1, iy);
	const c = hash21(ix, iy + 1);
	const d = hash21(ix + 1, iy + 1);
	return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves: number): number {
	let value = 0;
	let amp = 0.5;
	let freq = 1;
	for (let i = 0; i < octaves; i++) {
		value += amp * smoothNoise2D(x * freq, y * freq);
		amp *= 0.5;
		freq *= 2;
	}
	return value;
}

export const FlagRealScene: React.FC = () => {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const meshRef = useRef<THREE.Mesh>(null);

	const texture = useMemo(() => {
		const t = new THREE.TextureLoader().load(flagImage);
		t.anisotropy = 16;
		t.minFilter = THREE.LinearMipmapLinearFilter;
		t.magFilter = THREE.LinearFilter;
		t.generateMipmaps = true;
		return t;
	}, []);

	const time = frame / fps;

	useMemo(() => {
		if (!meshRef.current) return;
		const geometry = meshRef.current.geometry as THREE.PlaneGeometry;
		const pos = geometry.attributes.position;

		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i);
			const y = pos.getY(i);

			const wave1 = Math.sin(x * 0.37 + time * 2.1) * 0.9;
			const wave2 = Math.sin(x * 1.13 + time * 1.7) * 0.5;
			const wave3 = Math.cos(y * 0.89 + time * 1.3) * 0.24;

			const turb = (fbm(x * 0.25 + time * 0.12, y * 0.25, 3) - 0.5) * 0.7;

			const gust = Math.max(0, Math.sin(time * 0.7)) *
			             Math.max(0, Math.sin(time * 0.23)) * 0.5;

			const strength = Math.pow(Math.max((x + 6) / 12, 0), 1.8);

			const z = (wave1 + wave2 + wave3 + turb + gust) * strength;

			pos.setZ(i, z);
		}
		pos.needsUpdate = true;
		geometry.computeVertexNormals();
	}, [time]);

	return (
		<>
			<hemisphereLight args={['#87ceeb', '#3d2b1f', 0.6]} />
			<directionalLight position={[8, 6, 12]} intensity={1.4} />
			<directionalLight position={[-6, 4, 8]} intensity={0.5} />

			<mesh ref={meshRef}>
				<planeGeometry args={[12, 7.5, 120, 80]} />
				<meshStandardMaterial
					map={texture}
					side={THREE.DoubleSide}
					roughness={0.88}
					metalness={0.02}
					envMapIntensity={0.15}
				/>
			</mesh>
		</>
	);
};
```

### `Root.tsx` 注册片段

```tsx
import {FlagRealBg} from './FlagBackground/FlagRealBg';
// ...
<Composition id="FlagAnimation" component={FlagRealBg} durationInFrames={300} fps={30} width={1920} height={1080} />
```

---

## 换国旗流程

### 第 1 步：下载目标国旗图片

从 `flagcdn.com` 下载（免费公共领域，无需授权）：

```powershell
Invoke-WebRequest -Uri "https://flagcdn.com/w2560/{code}.png" -OutFile "src/FlagBackground/{code}_flag.png"
```

常用国家代码：cn（中国）、us（美国）、gb（英国）、jp（日本）、kr（韩国）、fr（法国）、de（德国）、my（马来西亚）、sg（新加坡）、th（泰国）

### 第 2 步：更新 `FlagRealScene.tsx` 中的 import

```diff
- import flagImage from './kr_flag.png';
+ import flagImage from './cn_flag.png';
```

### 第 3 步：更新 `Root.tsx` 合成 ID（可选）

```diff
- <Composition id="UKFlagReal" ... />
+ <Composition id="CNFlag" ... />
```

---

## 参数调整

### 旗帜大小

`planeGeometry` 的 `width` / `height` 需匹配国旗宽高比。默认 `12, 7.5` 对应 2:3 比例（如韩国、日本）。

| 国旗比例 | 示例国家 | planeGeometry args |
|----------|---------|-------------------|
| 2:3（宽:高=1.5） | 韩、日、法 | `12, 8` |
| 1:2（宽:高=2） | 英国、香港 | `12, 6` |
| 3:5（宽:高=1.67） | 德国 | `12, 7.2` |

### 波浪幅度

调整 `FlagRealScene.tsx` 中波浪分量乘数（值越大越剧烈）：

```tsx
const wave1 = Math.sin(x * 0.37 + time * 2.1) * 0.9;   // 主波
const wave2 = Math.sin(x * 1.13 + time * 1.7) * 0.5;   // 次级波
const wave3 = Math.cos(y * 0.89 + time * 1.3) * 0.24;  // 横向波纹
const turb = (fbm(...) - 0.5) * 0.7;                     // 湍流
const gust = ... * 0.5;                                  // 阵风
```

### 旗杆侧

```tsx
const strength = Math.pow(Math.max((x + 6) / 12, 0), 1.8);
// 旗杆在左侧（x=-6 处振幅 0，x=6 处最大）
// 旗杆在右侧改为：Math.max((6 - x) / 12, 0)
// 指数越大，旗杆端越紧
```

### 面料质感

```tsx
<meshStandardMaterial
  roughness={0.88}        // 0-1，越大约粗糙
  metalness={0.02}        // 保持接近 0
  envMapIntensity={0.15}  // 环境反射
/>
```

---

## 依赖

- `@remotion/three` — ThreeCanvas 组件
- `three`（^0.184.0）
- 需在 `src/declarations.d.ts` 添加图片类型声明：

```ts
declare module '*.png' { const src: string; export default src; }
```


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

