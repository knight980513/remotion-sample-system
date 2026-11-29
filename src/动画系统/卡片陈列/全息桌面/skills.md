# 全息桌面 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：卡片陈列 | 生成：2026-09-01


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

