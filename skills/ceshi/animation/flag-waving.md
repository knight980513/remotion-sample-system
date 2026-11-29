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
