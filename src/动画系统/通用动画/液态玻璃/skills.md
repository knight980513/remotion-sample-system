# 液态玻璃 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：通用动画 | 生成：2026-09-01


---

## 来源：skills/animation/liquid-glass.md（6.9KB 完整）

# Liquid Glass Studio — Three.js 悬挂液态玻璃

R3F 悬挂液态玻璃屏幕 + 顶点动画波浪 + 多视频传送带滚动，使用 `@remotion/three` + `@react-three/drei`。

## 文件结构

```
src/
├── LiquidGlassScene.tsx   # 主组件（LiquidGlassStudio 导出, 300帧, 30fps, 1920×1080）
└── Root.tsx               # 注册 Composition
public/
├── city_street_night_1_pexels_540p.mp4
├── city_street_day_1_pexels_540p.mp4
└── market_street_crowd_1_pexels_540p.mp4
```

依赖：`three`, `@react-three/fiber`, `@react-three/drei`, `@remotion/three`

## 完整源码

### `LiquidGlassScene.tsx`

```tsx
import { ThreeCanvas } from '@remotion/three';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, staticFile } from 'remotion';
import * as THREE from 'three';
import { canUseWebGL } from './utils/canUseWebGL';

const VIDEOS = [
  { src: staticFile('city_street_night_1_pexels_540p.mp4') },
  { src: staticFile('city_street_day_1_pexels_540p.mp4') },
  { src: staticFile('market_street_crowd_1_pexels_540p.mp4') },
];

const STAY_DURATION = 90;
const SWIPE_DURATION = 22;
const CYCLE_DURATION = STAY_DURATION + SWIPE_DURATION;

function createVideoTexture(src: string): THREE.VideoTexture {
  const vid = document.createElement('video');
  vid.crossOrigin = 'anonymous';
  vid.src = src;
  vid.loop = true;
  vid.muted = true;
  vid.playsInline = true;
  vid.autoplay = true;
  vid.load();
  vid.play();
  const tex = new THREE.VideoTexture(vid);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

const VideoMesh: React.FC<{
  texture: THREE.VideoTexture;
  translateY: number;
  time: number;
}> = ({ texture, translateY, time }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const width = 10;
  const height = 6;
  const segments = 64;

  useMemo(() => {
    if (!meshRef.current) return;
    const geometry = meshRef.current.geometry as THREE.PlaneGeometry;
    const pos = geometry.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const normalizedY = (y + height / 2) / height;
      const weight = 1.0 - Math.max(0, Math.min(1, normalizedY));
      const wave1 = Math.sin(x * 1.5 + time * 1.2) * 0.4;
      const wave2 = Math.cos(x * 0.8 - time * 0.8 + y) * 0.3;
      const z = (wave1 + wave2) * Math.pow(weight, 1.5);
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  }, [time]);

  return (
    <mesh
      ref={meshRef}
      position={[0, translateY, 0]}
      castShadow
      visible={translateY > -8 && translateY < 8}
    >
      <planeGeometry args={[width, height, segments, segments]} />
      <meshPhysicalMaterial
        map={texture}
        roughness={0.15}
        metalness={0.0}
        clearcoat={0.6}
        clearcoatRoughness={0.15}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

const HangingSystem: React.FC = () => (
  <group>
    <mesh position={[0, 3.6, -0.15]}>
      <cylinderGeometry args={[0.02, 0.02, 0.8, 8]} />
      <meshStandardMaterial color="#444444" roughness={0.6} metalness={0.3} />
    </mesh>
    <mesh position={[-4.5, 3.45, 0]}>
      <boxGeometry args={[0.25, 0.45, 0.12]} />
      <meshStandardMaterial color="#222222" roughness={0.4} metalness={0.5} />
    </mesh>
    <mesh position={[4.5, 3.45, 0]}>
      <boxGeometry args={[0.25, 0.45, 0.12]} />
      <meshStandardMaterial color="#222222" roughness={0.4} metalness={0.5} />
    </mesh>
  </group>
);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;

  const textures = useMemo(() => VIDEOS.map((v) => createVideoTexture(v.src)), []);

  const activeIndex = Math.floor(frame / CYCLE_DURATION);
  const frameInCycle = frame % CYCLE_DURATION;

  let scrollProgress = activeIndex;
  if (frameInCycle > STAY_DURATION) {
    const swipeFrame = frameInCycle - STAY_DURATION;
    const springProgress = spring({
      fps,
      frame: swipeFrame,
      config: { damping: 14, mass: 0.4, stiffness: 85 },
    });
    scrollProgress += springProgress;
  }

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[-5, 10, 5]} intensity={2} />
      <directionalLight position={[5, 8, -3]} intensity={0.6} />
      <directionalLight position={[0, -2, 6]} intensity={0.3} color="#cce5ff" />
      <HangingSystem />
      <group>
        {textures.map((tex, index) => (
          <VideoMesh
            key={index}
            texture={tex}
            translateY={(index - scrollProgress) * 6.2}
            time={time}
          />
        ))}
      </group>
    </>
  );
};

const WebGLFallback: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: '#f5f0e8', color: '#94a3b8', fontFamily: 'system-ui, sans-serif', padding: 48, justifyContent: 'center', alignItems: 'center', textAlign: 'center', lineHeight: 1.6 }}>
    <div style={{ maxWidth: 560 }}>
      <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 12, color: '#334155' }}>需要 WebGL</div>
      <div style={{ fontSize: 14 }}>本合成使用 Three.js，请开启浏览器硬件加速。</div>
    </div>
  </AbsoluteFill>
);

export const LiquidGlassStudio: React.FC = () => {
  const [webglOk, setWebglOk] = useState<boolean | null>(null);
  useEffect(() => { setWebglOk(canUseWebGL()); }, []);

  if (webglOk === false) return <WebGLFallback />;
  if (webglOk === null) return <AbsoluteFill style={{ backgroundColor: '#f5f0e8' }} />;

  return (
    <AbsoluteFill style={{ backgroundColor: '#f5f0e8' }}>
      <ThreeCanvas
        width={1920} height={1080}
        gl={{ alpha: false, antialias: true, powerPreference: 'default', failIfMajorPerformanceCaveat: false }}
        camera={{ fov: 45, near: 0.1, far: 1000, position: [5, -1.5, 7] }}
        onCreated={({ scene, camera }) => {
          scene.background = new THREE.Color('#f5f0e8');
          camera.lookAt(0, 0.5, 0);
        }}
      >
        <Scene />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
```

## 核心机制

| 特性 | 实现 |
|------|------|
| 液态玻璃材质 | `MeshPhysicalMaterial` + `clearcoat: 0.6` + `roughness: 0.15` |
| 顶点波浪 | 64×64 细分 PlaneGeometry，底部权重 1 顶部 0，正弦波组合驱动 Z 轴 |
| 多视频传送带 | 3 个 VideoMesh 垂直堆叠，`(index - scrollProgress) * 6.2` Y 轴定位 |
| 弹簧滚动 | `STAY_DURATION=90帧` + `SWIPE_DURATION=22帧`，`spring({damping:14, mass:0.4, stiffness:85})` |
| 悬挂系统 | 顶部钢缆 (`cylinderGeometry 0.02×0.8`) + 左右合金夹 |
| 内容源 | 修改 `VIDEOS` 数组即可增减视频，视频放在 `public/` 目录 |
| 摄像机构图 | `position:[5, -1.5, 7]`, `fov:45`, 看向 `(0, 0.5, 0)` |
| 背景色 | 乳白色 `#f5f0e8` |

## 渲染方法（CRF=12 高清）

```powershell
npx remotion render LiquidGlassStudio out/liquid-glass-1080p.mp4 --scale=1 --concurrency=1 --timeout=180000 --overwrite --crf=12
```

## 关键约束
- **需要 WebGL** — 此 iGPU 机器使用 `chrome-headless-shell` 可能无法捕获 WebGL
- **`<Video>` 不可用于 ThreeCanvas** — 使用 `document.createElement('video')` + `VideoTexture` 替代
- **确定性动画** — 用 `useCurrentFrame()/fps` 而非 `clock.getElapsedTime()`
- **`@remotion/three` 的 `ThreeCanvas`** — 替代原生 `<Canvas>`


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

