# FilmStripTransition - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 3 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：背景转场 | 生成：2026-09-01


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

## 来源：skills/animation/knowledge-membrane.md（12.4KB 完整）

# Knowledge Membrane — 有机悬浮薄膜动画

3D 透视悬浮薄膜 + SVG 动态贝塞尔边缘波浪 + 传送带垂直视频滚动，纯 CSS / SVG / Remotion 实现，无需 WebGL。

## 文件结构

```
src/
├── KnowledgeMembrane.tsx   # 主组件
└── Root.tsx                # 注册 Composition（320帧, 30fps, 1920×1080）
public/
├── city_street_night_1_pexels_540p.mp4
├── city_street_day_1_pexels_540p.mp4
└── market_street_crowd_1_pexels_540p.mp4
```

## 完整源码

### `KnowledgeMembrane.tsx`

```tsx
import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  spring,
  Video,
  staticFile,
} from 'remotion';

const MembraneContent: React.FC<{
  src: string;
  title: string;
  subtitle: string;
  desc: string;
  translateY: number;
  index: number;
  total: number;
}> = ({ src, title, subtitle, desc, translateY, index, total }) => {

  if (translateY <= -100 || translateY >= 100) {
    return null;
  }

  return (
    <AbsoluteFill style={{ transform: `translateY(${translateY}%)`, overflow: 'hidden' }}>
      <div style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        clipPath: 'url(#membrane-outer-clip)',
        overflow: 'hidden'
      }}>
        <Video
          src={src}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.85,
          }}
          muted
          loop
        />
      </div>

      <AbsoluteFill
        style={{
          padding: '55px 60px',
          color: '#ffffff',
          fontFamily: '"SF Pro Display", -apple-system, sans-serif',
          pointerEvents: 'none',
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(to top, rgba(10,16,26,0.75) 0%, transparent 50%, rgba(10,16,26,0.3) 100%)',
          clipPath: 'url(#membrane-outer-clip)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: 0.9 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 6, height: 6, backgroundColor: '#ffae00', borderRadius: '50%', boxShadow: '0 0 8px #ffae00' }} />
            <span style={{ fontSize: 11, letterSpacing: 2, fontWeight: 500, textTransform: 'uppercase' }}>FLEXIBLE BIO-CELL SYSTEM v2.5</span>
          </div>
          <span style={{ fontSize: 11, fontFamily: 'monospace', letterSpacing: 1 }}>INDEX // 0{index + 1}</span>
        </div>

        <div style={{ maxWidth: 520, textAlign: 'left', marginBottom: 15 }}>
          <span style={{ fontSize: 10, letterSpacing: 5, color: '#ffae00', textTransform: 'uppercase', display: 'block', marginBottom: 6, fontWeight: 600 }}>
            {subtitle}
          </span>
          <h1 style={{ fontSize: 34, fontWeight: 400, margin: '0 0 12px 0', letterSpacing: 2, textShadow: '0 2px 14px rgba(0,0,0,0.8)' }}>
            {title}
          </h1>
          <p style={{ fontSize: 13, opacity: 0.85, lineHeight: 1.8, margin: 0, fontWeight: 300, textShadow: '0 1px 6px rgba(0,0,0,0.5)' }}>
            {desc}
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', opacity: 0.9 }}>
          <div style={{ fontFamily: 'monospace', fontSize: 11, letterSpacing: 1, lineHeight: 1.5 }}>
            <div>SURFACE TEMP // 24.3 °C</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, fontFamily: 'monospace' }}>0{index + 1} / 0{total}</span>
            <div style={{ width: 60, height: 1, backgroundColor: 'rgba(255,255,255,0.3)', position: 'relative' }}>
              <div style={{
                position: 'absolute', left: 0, top: 0, bottom: 0,
                width: `${((index + 1) / total) * 100}%`,
                backgroundColor: '#ffae00',
                boxShadow: '0 0 8px #ffae00'
              }} />
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const KnowledgeMembrane: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const membraneWidth = 1200;
  const membraneHeight = (membraneWidth * 9) / 16;

  const STAY_DURATION = 90;
  const SWIPE_DURATION = 22;
  const CYCLE_DURATION = STAY_DURATION + SWIPE_DURATION;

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

  const waveSpeed = frame / (1.5 * fps);

  const topSag = 12 + Math.sin(waveSpeed) * 3;
  const bottomWave = Math.cos(waveSpeed * 1.2) * 5;
  const leftWave = 0.01 + Math.sin(waveSpeed * 0.9) * 0.005;
  const rightWave = 0.99 + Math.cos(waveSpeed * 1.1) * 0.005;

  const dynamicOuterClipPath = `
    M ${leftWave},0.04
    C 0.3,${topSag / 100} 0.7,${topSag / 100} ${rightWave},0.04
    C 0.96,0.3 0.95,0.7 0.99,0.94
    C 0.7,${1 + bottomWave / 100} 0.3,${1 + bottomWave / 100} 0.01,0.94
    C 0.04,0.7 0.04,0.3 ${leftWave},0.04
    Z
  `;

  const breatheRotateX = Math.sin(frame / (2 * fps)) * 1.0;
  const breatheRotateY = Math.cos(frame / (2.5 * fps)) * 1.0;

  const BASE_ROTATE_X = 14;
  const BASE_ROTATE_Y = -18;
  const BASE_ROTATE_Z = -2.5;

  const driftingY = Math.sin(frame / (3 * fps)) * 5;
  const driftingX = Math.cos(frame / (3.5 * fps)) * 3;

  const contents = [
    {
      src: staticFile('city_street_night_1_pexels_540p.mp4'),
      title: '都市夜巡 · 霓虹之下',
      subtitle: 'URBAN CHRONICLE',
      desc: '深夜的街道依然人流不息。城市的脉搏在霓虹灯影中跳动，每一个擦肩而过的身影，都是这座不夜城最真实的注脚。',
    },
    {
      src: staticFile('city_street_day_1_pexels_540p.mp4'),
      title: '街头即景 · 人潮涌动',
      subtitle: 'STREET LIFE',
      desc: '白昼的街头，行人如织。快节奏之都市生活中，每个人都在奔赴各自的方向，编织着这座城市的日常图景。',
    },
    {
      src: staticFile('market_street_crowd_1_pexels_540p.mp4'),
      title: '市井烟火 · 众生百态',
      subtitle: 'MARKETPLACE',
      desc: '热闹的集市里，烟火气扑面而来。这里没有排好的剧本，每一个瞬间都是未经修饰、最鲜活的真实人间故事。',
    }
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: '#cdd5df', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>

      <div style={{
        position: 'absolute', top: 0, width: '100%', height: '50%',
        background: 'linear-gradient(180deg, #ffffff 60%, rgba(255,255,255,0) 100%)',
        zIndex: 0,
        opacity: 0.6
      }} />

      <div style={{
        position: 'absolute',
        bottom: '4%',
        width: membraneWidth * 0.85,
        height: 65,
        background: 'radial-gradient(ellipse at center, rgba(15, 22, 38, 0.38) 0%, rgba(0,0,0,0) 70%)',
        filter: 'blur(28px)',
        transform: `translateX(${driftingX}px) scale(${1 + Math.sin(waveSpeed)*0.02})`,
        zIndex: 1,
      }} />

      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <clipPath id="membrane-outer-clip" clipPathUnits="objectBoundingBox">
            <path d={dynamicOuterClipPath} />
          </clipPath>
        </defs>
      </svg>

      <div style={{
        width: membraneWidth,
        height: membraneHeight + 60,
        transform: `
          perspective(1100px)
          translateX(${driftingX}px)
          translateY(${driftingY}px)
          rotateX(${BASE_ROTATE_X + breatheRotateX}deg)
          rotateY(${BASE_ROTATE_Y + breatheRotateY}deg)
          rotateZ(${BASE_ROTATE_Z}deg)
        `,
        transformStyle: 'preserve-3d',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 2,
      }}>

        <div style={{
          width: '130%', height: 4,
          position: 'absolute', top: 12,
          background: 'linear-gradient(90deg, transparent, #111317 15%, #3a4450 50%, #111317 85%, transparent)',
          boxShadow: '0 4px 8px rgba(0, 0, 0, 0.25)',
          zIndex: 10,
        }} />

        <div style={{ width: 16, height: 42, backgroundColor: '#111317', border: '1.5px solid #3a4450', position: 'absolute', top: 6, left: '17%', zIndex: 11, borderRadius: 2, boxShadow: '0 4px 8px rgba(0,0,0,0.4)' }} />
        <div style={{ width: 16, height: 42, backgroundColor: '#111317', border: '1.5px solid #3a4450', position: 'absolute', top: 6, right: '17%', zIndex: 11, borderRadius: 2, boxShadow: '0 4px 8px rgba(0,0,0,0.4)' }} />

        <div style={{
          width: membraneWidth,
          height: membraneHeight,
          marginTop: 35,
          clipPath: 'url(#membrane-outer-clip)',
          background: 'linear-gradient(135deg, rgba(245, 237, 219, 0.98) 0%, rgba(237, 226, 201, 0.96) 50%, rgba(224, 211, 182, 0.98) 100%)',
          backdropFilter: 'blur(30px)',
          overflow: 'hidden',
          boxShadow: 'inset 0 0 50px rgba(255,255,255,1), 0 32px 75px rgba(12, 22, 43, 0.3)',
          position: 'relative',
        }}>

          <AbsoluteFill style={{
            background: 'rgba(245, 235, 215, 0.15)',
            mixBlendMode: 'color-burn',
            zIndex: 1,
            pointerEvents: 'none'
          }} />

          <AbsoluteFill style={{ transformStyle: 'preserve-3d', zIndex: 2 }}>
            {contents.map((item, index) => {
              const computedTranslateY = (index - scrollProgress) * 100;
              return (
                <MembraneContent
                  key={index}
                  src={item.src}
                  title={item.title}
                  subtitle={item.subtitle}
                  desc={item.desc}
                  translateY={computedTranslateY}
                  index={index}
                  total={contents.length}
                />
              );
            })}
          </AbsoluteFill>

          <AbsoluteFill style={{
            background: `linear-gradient(${65 + Math.sin(waveSpeed)*6}deg, rgba(255,255,255,0.6) 0%, transparent 45%, rgba(255,255,255,0.2) 100%)`,
            mixBlendMode: 'overlay',
            pointerEvents: 'none',
            zIndex: 10
          }} />

          <AbsoluteFill style={{
            boxShadow: 'inset 0 0 0 4px rgba(255,255,255,0.98), inset 0 0 12px rgba(224, 211, 182, 0.5)',
            clipPath: 'url(#membrane-outer-clip)',
            pointerEvents: 'none',
            zIndex: 11
          }} />
        </div>

        <div style={{
          position: 'absolute', top: 34, left: -1, right: -1, bottom: -1,
          zIndex: -1,
          clipPath: 'url(#membrane-outer-clip)',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(180, 200, 225, 0.4) 100%)',
          pointerEvents: 'none',
        }} />

      </div>
    </AbsoluteFill>
  );
};
```

## 核心机制

### 传送带滚动（替代 `<Series>`）
```
STAY_DURATION = 90帧（停留）
SWIPE_DURATION = 22帧（弹簧滑动）
CYCLE_DURATION = 112帧/循环
scrollProgress = activeIndex + spring(swipeFrame)
每个卡片 translateY = (index - scrollProgress) * 100%
```

### SVG 动态边缘波浪
SVG `<clipPath>` 使用 `clipPathUnits="objectBoundingBox"`，通过 `Math.sin`/`Math.cos` 驱动贝塞尔控制点：
- 顶部 sag：`12 + sin(waveSpeed) * 3`
- 底部 wave：`cos(waveSpeed * 1.2) * 5`
- 左右边缘：`± 0.005` 微幅摆动

### 3D 透视呼吸
```
perspective(1100px)
rotateX(14° + sin(frame/2fps)*1.0°)
rotateY(-18° + cos(frame/2.5fps)*1.0°)
driftingX = cos(frame/3.5fps) * 3px
driftingY = sin(frame/3fps) * 5px
```

### 色彩与材质
- 薄膜：米黄色渐变 `rgba(245,237,219,0.98)` → `rgba(224,211,182,0.98)`
- 背景冷灰 `#cdd5df`
- `mix-blend-mode: color-burn` 底图层让视频浸染薄膜材质
- 视频 `opacity: 0.85` 透出薄膜纤维感
- 顶挂钢缆 + 金属夹：4px 渐变线 + 16×42px 金属夹

## 渲染方法（CRF=12 高清版）

**总耗时：~2 分钟，输出 ~12.7MB**

```powershell
# 确定渲染（推荐 — CRF=12 高清）
npx remotion render KnowledgeMembrane out/km-crf12-1080p.mp4 --scale=1 --concurrency=1 --timeout=180000 --overwrite --crf=12
```

**注意：**
- 必须使用 `<Video>`（非 `OffthreadVideo`），此机器 Rust 合成器会 OOM
- `--scale=1` 输出 1920×1080
- `--concurrency=1` 避免 iGPU 内存竞争
- CRF=12 是此机器捆绑 FFmpeg 能稳定渲染的最高质量
- 如需更高 CRF（如 1~10），用系统 ffmpeg 重编码：`ffmpeg -i out/km-crf12-1080p.mp4 -c:v libx264 -crf 8 -preset slow -pix_fmt yuv420p out/km-ultra-1080p.mp4`

## 视频源替换

在 `KnowledgeMembrane.tsx` 的 `contents` 数组中替换：
```ts
const contents = [
  {
    src: staticFile('your_video_540p.mp4'),
    title: '你的标题',
    subtitle: 'SUBTITLE',
    desc: '你的描述文字。',
  },
  // ...最多建议 3~4 个
];
```

视频需放在 `public/` 目录，建议 960×540 `libx264` `-preset ultrafast -crf 24` 以降低解码消耗。

## 关键约束
- **此机器无法使用 WebGL/R3F** — `chrome-headless-shell` 不能捕获 WebGL
- **`staticFile()` 必须用于所有本地资源** — 外部 URL 返回 403
- **Remotion Studio 端口 3001**，渲染端口 3000 — 不能同时运行


---

## 来源：skills/animation/continuous-svg-animation.md（12.7KB 完整）

# 连续手绘 SVG 动画完整架构（Remotion + SketchPath）

## 概述

本文档定义了在 Remotion 中使用 SketchPath（stroke-dasharray 手绘描边）制作**多页连续滚动** SVG 动画的完整架构。

适用场景：科普动画、手绘解说、多页幻灯片式逐绘、长时间连续绘制。

核心思想：同一套 SVG 在 200×200 坐标空间内定义；通过 Slot（槽位）+ Slide（滑动）实现多页连续滚动；通过 buildTimeline 自动构建帧级时间线；笔同步跟随当前绘制元素。

---

## 一、布局体系

所有布局常量定义在文件顶部，根据需求调整：

```
SLOT_W    = 640     # 每槽宽度（3 槽共 1920px）
SLOT_H    = 690     # 内容区高度（剩余留给字幕区）
TOP_OFFSET= 56      # 顶部偏移
SLIDE_DIST= 1280    # 每次滑动距离（2 槽 = 1280px，留 1 旧槽可见）
SLIDE_DUR = 30      # 滑动动画时长（帧）
GAP       = 12      # 轮次间隔
SVG_SZ    = 200     # SVG 坐标空间尺寸
SCALE     = 2.5     # SVG 放大倍数（200→500px）
```

### 布局计算

- 内容区 `TOP_OFFSET` 到 `TOP_OFFSET + SLOT_H`
- 每个 SVG 居中于槽内：偏移 `(SLOT_W - SVG_SZ*SCALE) / 2`
- 3 槽 x 轴位置：`slot * SLOT_W`
- SCALE 选取原则：`SVG_SZ * SCALE < SLOT_W - 安全边距`（建议 SCALE <= 2.5）

---

## 二、数据结构

### 类型定义

```typescript
type SlotIndex = 0 | 1 | 2;

interface SvgContent {
  type: 'svg';
  subpaths: string[];           // SVG path d 字符串数组
  stroke?: string;              // 描边颜色
  strokeWidth?: number;         // 描边宽度
  fillColor?: string;           // 填充色（可选）
}

interface RevealContent { type: 'reveal'; src: string; dir: 'ltr' | 'ttb'; }
interface PullInContent { type: 'pull-in'; src: string; from: 'left' | 'right' | 'top' | 'bottom'; tilt?: number; }
type SlotContent = SvgContent | RevealContent | PullInContent;

interface RoundItem {
  slot: SlotIndex;              // 目标槽位
  content: SlotContent;         // 内容
  duration: number;             // 总绘制帧数（含所有子路径）
}

interface Round {
  items: RoundItem[];           // 本轮所有绘制项
}

interface ItemInst {
  roundIndex: number;
  slot: SlotIndex;
  content: SlotContent;
  startFrame: number;           // 开始帧
  duration: number;             // 持续帧数
  fillReadyFrame: number;       // 填充就绪帧（仅对闭合路径+fillColor有效）
  isScribble?: boolean;         // 涂色跟踪路径（不渲染）
}

interface RoundMeta {
  startFrame: number;
  contentEnd: number;           // 绘制结束帧（之后开始 slide）
  slideEnd: number;             // 滑动结束帧
}
```

---

## 三、时间线系统

### 3.1 buildTimeline

```typescript
function buildTimeline(rounds: Round[]) {
  const items: ItemInst[] = [];
  const roundsMeta: RoundMeta[] = [];
  let cur = 20; // 起始延迟

  rounds.forEach((r, ri) => {
    const roundStart = cur;
    r.items.forEach((it) => {
      if (it.content.type === 'svg') {
        const svgC = it.content as SvgContent;
        const subs = svgC.subpaths;
        const durs = splitDur(it.duration, subs.length);

        if (svgC.fillColor) {
          // 有填充色 → 追加涂色阶段
          const bbox = computeBBox(subs);
          const scribblePath = genScribbleZigzag(bbox, SCRIBBLE_PASSES);
          const scribbleEnd = cur + it.duration + SCRIBBLE_EXTRA;

          // 原始子路径：fillReadyFrame = scribbleEnd（涂色完成后才显示填色）
          subs.forEach((sp, spi) => {
            items.push({ ..., startFrame: cur, duration: durs[spi], fillReadyFrame: scribbleEnd });
            cur += durs[spi];
          });

          // 涂色跟踪路径：不渲染，仅驱动笔
          items.push({
            ..., subpaths: [scribblePath],
            startFrame: cur, duration: SCRIBBLE_EXTRA,
            fillReadyFrame: Infinity,
            isScribble: true,
          });
          cur += SCRIBBLE_EXTRA;
        } else {
          // 无填充：直接分配
          subs.forEach((sp, spi) => {
            const sf = cur, sd = durs[spi];
            items.push({ ..., startFrame: sf, duration: sd, fillReadyFrame: sf + sd });
            cur += sd;
          });
        }
      } else {
        items.push({ ...it, startFrame: cur, fillReadyFrame: cur + it.duration });
        cur += it.duration;
      }
    });
    roundsMeta.push({ startFrame: roundStart, contentEnd: cur, slideEnd: cur + SLIDE_DUR });
    cur += SLIDE_DUR + GAP;
  });
  return { items, roundsMeta, totalFrames: cur + 10 };
}
```

### 3.2 帧均摊（splitDur）

```typescript
function splitDur(total: number, parts: number): number[] {
  const base = Math.floor(total / parts);
  const extra = total - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < extra ? 1 : 0));
}
```

将总帧数尽量均匀地分给各个子路径。适用于多段线、复合 SVG 的逐笔绘制。

### 3.3 时间线节奏

```
[起始延迟 20f] →
  每轮：→ items 顺序绘制（子路径均摊总帧数）→ slide 30f → GAP 12f → 下一轮
```

---

## 四、滑动系统

### 4.1 滑动偏移计算

```typescript
function computeSoff(frame: number, roundsMeta: RoundMeta[]): number {
  let soff = 0;
  for (const rm of roundsMeta) {
    if (frame < rm.contentEnd) break;
    if (frame < rm.slideEnd) {
      return soff + interpolate(frame, [rm.contentEnd, rm.slideEnd], [0, SLIDE_DIST], {
        easing: Easing.bezier(0.4, 0, 0.2, 1),
      });
    }
    soff += SLIDE_DIST;
  }
  return soff;
}
```

### 4.2 可见性过滤

```typescript
const vis = items.filter((it) => {
  if (frame < it.startFrame) return false;
  const ax = it.slot * SLOT_W - soff + it.roundIndex * SLIDE_DIST;
  return ax > -SLOT_W * 2 && ax < 1920; // 不超出屏幕太远
});
```

### 4.3 连续性规则

- `SLIDE_DIST=1280`（2 槽宽度）而非 1920（全屏）
- 滑动后旧内容落在 `x=0`，始终可见
- **第一轮用 3 槽（0、1、2）。从第二轮起跳过槽 0，只画槽 1、2**
- 槽 0 留作旧内容的"视觉锚点"，不覆盖

---

## 五、SVG 准备规范

### 5.1 坐标空间

- 所有路径限定在 **200×200** 坐标空间内
- 超出范围会被 SCALE 放大后溢出槽位
- 圆使用辅助函数：
  ```typescript
  function circ(cx: number, cy: number, r: number): string {
    const k = r * 0.55;
    return `M ${cx} ${cy - r} C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} ... Z`;
  }
  ```

### 5.2 路径格式

- 必须为纯路径 `d` 字符串，`fill="none"` + `stroke="color"`
- 不能用 SMIL 动画、`<line>`、`<circle>`、`<polygon>` 等
- 闭合形状必须以 `Z` 结尾（用于自动判断是否需要填充）
- 多段线/复合图形拆分为 subpaths 数组

### 5.3 填充规则

| 图形类型 | 路径格式 | 填充行为 |
|---------|---------|---------|
| 封闭形状（圆、盾牌、心形） | 以 Z 结尾 | 可设 fillColor |
| 开放线条（勾尾、灯丝） | 不以 Z 结尾 | 自动忽略 fillColor（stroke-only） |
| 标注线（X、FACT 框） | 不以 Z 结尾 | 不设 fillColor |

---

## 六、填充系统：方案选型

### 方案对比

| | 方案 A（双层） | 方案 B（单层·最终采用） |
|--|---------------|----------------------|
| 结构 | 填充 `<path>` + 描边 `SketchPath` 两个独立元素 | 单个 `<path>`，同时控制 fill + stroke |
| 渲染 | 填充层在底层，描边层在上层 | 同一元素 `fill={color}` + `stroke={color}` + `strokeDasharray` |
| 优点 | 填充层可独立做 opacity 淡入，不影响描边 | 代码简洁，无重复路径 |
| 缺点 | 两份 SVG 路径，DOM 多一倍 | 填色淡入需用 `fillOpacity`（SVG 特有属性） |
| 填色时机 | 描边完成后填充层 opacity 0→1 | stroke-dasharray 动画完成后 fill fillOpacity 0→1 |

**最终采用方案 B**：用一个 `<path>` 替代 SketchPath，内联 stroke-dasharray 逻辑，同时通过 `fillOpacity` 控制填色淡入。

### 组件实现（SketchPathFill）

取代 SketchPath，实现方案 B：

```tsx
const SketchPathFill: React.FC<{
  path: string; startFrame: number; duration: number;
  stroke: string; strokeWidth: number;
  fillColor?: string; fillReadyFrame: number;
}> = ({ path, startFrame, duration, stroke, strokeWidth, fillColor, fillReadyFrame }) => {
  const frame = useCurrentFrame();
  const pathLength = useMemo(() => {
    try { return new svgPathProperties(path).getTotalLength(); }
    catch { return 1000; }
  }, [path]);

  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });

  const isClosed = /Z\s*$/i.test(path);
  const fillOpacity = fillColor && isClosed
    ? interpolate(frame, [fillReadyFrame - SCRIBBLE_EXTRA, fillReadyFrame], [0, 1], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      })
    : 1;
  const fill = fillColor && isClosed ? fillColor : 'none';
  const strokeOffset = pathLength * (1 - progress);

  if (frame < startFrame) return null;

  return (
    <path
      d={path}
      fill={fill}
      fillOpacity={fillOpacity}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={pathLength}
      strokeDashoffset={strokeOffset}
    />
  );
};
```

实现要点：
- stroke-dasharray/stroke-dashoffset 驱动描边动画（复刻 SketchPath 逻辑）
- `fillOpacity` 独立控制填色透明度，不影响描边
- `fill` 始终设为 `fillColor`（闭合路径）或 `'none'`（开放路径）
- 非填充项 `fillOpacity=1` 但不设 fillColor → fill='none'，无副作用

## 七、涂色填充系统

### 7.1 涂色路径生成

```typescript
function genScribbleZigzag(bbox, passes: number): string {
  const xMin = bbox.minX, xMax = bbox.maxX;
  const step = (bbox.maxY - bbox.minY) / (passes + 1);
  let d = `M ${xMin} ${bbox.minY + step}`;
  for (let i = 0; i < passes; i++) {
    const y = bbox.minY + step * (i + 1);
    d += ` L ${xMax} ${y}`;          // 水平向右
    if (i + 1 < passes) {
      d += ` L ${xMin} ${bbox.minY + step * (i + 2)}`;  // 对角线向左下
    }
  }
  return d;
}
```

生成一条连续 zigzag 路径，笔从左到右（水平），斜向下折返，再向右，如此反复。

### 7.2 涂色不渲染

`isScribble: true` 标记的 ItemInst 在 SVG `<svg>` 中被跳过：

```tsx
{vis.map((it, idx) => {
  if (it.content.type !== 'svg') return null;
  if (it.isScribble) return null; // ← 涂色轨迹不画线
  ...
})}
```

### 7.3 填色淡入

在 `SketchPathFill` 组件中（取代 SketchPath，内联 stroke-dasharray 逻辑）：

```typescript
const isClosed = /Z\s*$/i.test(path);
const fillOpacity = fillColor && isClosed
  ? interpolate(frame, [fillReadyFrame - SCRIBBLE_EXTRA, fillReadyFrame], [0, 1], {
      extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    })
  : 1;
const fill = fillColor && isClosed ? fillColor : 'none';
```

- `fillReadyFrame` = `scribbleEnd` = 所有子路径画完 + 涂色阶段结束
- 填色从涂色第一笔开始淡入，涂色最后一笔结束时完全显现
- 描边绘制期间 `extrapolateLeft='clamp'` 保证 fillOpacity=0

### 7.4 填色时机验证

填色淡入起点必须是 `fillReadyFrame - SCRIBBLE_EXTRA`（涂色开始），而非 `startFrame + duration`（单条子路径画完）。否则多子路径 SVG 的早期子路径会在后期子路径还没画完时就开始填色。

---

## 八、笔同步

### 8.1 当前绘制项检测

```typescript
const drawingItem = useMemo(() => {
  const sliding = tl.roundsMeta.some((rm) => frame >= rm.contentEnd && frame < rm.slideEnd);
  if (sliding) return null;
  for (let i = vis.length - 1; i >= 0; i--) {
    if (frame < vis[i].startFrame + vis[i].duration) return vis[i];
  }
  return null;
}, [vis, frame, tl.roundsMeta]);
```

- 滑动期间笔不显示（`penShow = false`）
- 从后往前找最后一个还在绘制中的元素

### 8.2 笔位置计算

```typescript
if (drawingItem) {
  const ax = absX(drawingItem.slot, drawingItem.roundIndex);
  const p = interpolate(frame, [drawingItem.startFrame, drawingItem.startFrame + drawingItem.duration], [0, 1], {
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const path = drawingItem.content.subpaths[0];
  const props = new svgPathProperties(path);
  const len = props.getTotalLength();
  const pt = props.getPointAtLength(len * p);
  const ox = (SLOT_W - SVG_SZ * SCALE) / 2;
  const oy = (SLOT_H - SVG_SZ * SCALE) / 2;
  penX = ax + ox + pt.x * SCALE;
  penY = oy + pt.y * SCALE;
}
```

---

## 九、完整创建流程

### Step 1：定义 SVG 路径

在文件顶部定义 SVG 路径常量。每条 SVG 是一个字符串数组（subpaths）。坐标在 200×200 范围内。闭合形状以 Z 结尾。

### Step 2：编写场景内容（ROUNDS）

```typescript
const ROUNDS: Round[] = [
  { items: [
    { slot: 0, content: { type: 'svg', subpaths: SVG_A, stroke: '#333' }, duration: 50 },
    { slot: 1, content: { type: 'svg', subpaths: SVG_B, stroke: '#e63946', strokeWidth: 6 }, duration: 80 },
    { slot: 2, content: { type: 'svg', subpaths: SVG_C, stroke: '#f4d03f', fillColor: '#fef9e7' }, duration: 45 },
  ]},
  // 后续轮次跳过 slot 0
  { items: [
    { slot: 1, content: { type: 'svg', subpaths: SVG_D, stroke: '#457b9d' }, duration: 55 },
    { slot: 2, content: { type: 'svg', subpaths: SVG_E, stroke: '#2a9d8f', fillColor: '#d5f5e3' }, duration: 60 },
  ]},
  // ...
];
```

- 第一轮用满 3 槽，后续轮次跳过槽 0
- `fillColor` 只在闭合路径上有效，开放路径自动忽略
- 有 `fillColor` 会自动追加涂色阶段（+18 帧 zigzag 涂色）

### Step 3：导出并注册

```typescript
// love-animation/index.ts
export { MyScene } from './scene/MyScene';

// src/Root.tsx
import { MyScene } from '../love-animation';
<Composition id="MyScene" component={MyScene} durationInFrames={1500} fps={30} width={1920} height={1080} />
```

**帧数计算**：每添加一个带 `fillColor` 的 SVG 项，总时长增加 18 帧（涂色阶段）。Root.tsx 中的 `durationInFrames` 必须足够大。建议用比 buildTimeline 计算的 totalFrames 多 5% 的余量。

### Step 4：预览

```
npx remotion studio
```

访问 http://localhost:3000 选择对应 Composition。

---

## 十、常见陷阱

| # | 问题 | 现象 | 原因 | 解决 |
|---|------|------|------|------|
| 1 | SVG 是用 fill 色块而非 stroke | 无法使用 SketchPath | 第一次创建 SVG 时用了 fill+SMIL | 重写为 `fill="none"` + `stroke="color"` 纯路径 |
| 2 | 路径坐标超出 200×200 | 放大后溢出槽位 | 路径用了 Y=260 等 | 约束在 0~200 范围内 |
| 3 | SCALE 太大 | SVG 互相挤压重叠 | SCALE=2.8 时 560×560 > 640 槽 | 降到 2.5，配 70px 边距 |
| 4 | SLIDE_DIST=1920 全屏滑 | 旧内容全部消失，无衔接 | 误用全屏滑动 | 改为 1280，留 1 槽可见 |
| 5 | 新轮用槽 0 | 和旧槽 2 残留重叠 | 每轮都从槽 0 开始 | 首轮后跳过槽 0，只用 1、2 |
| 6 | filter 隐藏旧内容 | 失去连续性 | 用 curRoundIdx 过滤 | 保留所有可见内容，不过滤 |
| 7 | 填色在多子路径 SVG 中提前出现 | 路径没画完就填色 | fillOpacity 起点是单条子路径完成 | 改为 `fillReadyFrame - SCRIBBLE_EXTRA` |
| 8 | 嵌入了字幕渲染 | 用户无法控制字幕 | 在 Scene 内加了字幕逻辑 | Scene 只画 SVG+笔，不碰文字 |
| 9 | 涂色横线可见 | 笔动时出线 | 渲染了涂色路径 | 加 `isScribble` 跳过渲染 |
| 10 | 涂色路径断开 | 画一条消失再画下一条 | 用多条独立路径 | 改为一条连续 zigzag 路径 |
| 11 | durationInFrames 不够 | 后面几页没画完被截断 | 加了涂色阶段后总帧数增加 | 计算 totalFrames 后在 Root.tsx 设足够余量 |

---

## 十一、性能注意事项

- `computeBBox` 仅在 `buildTimeline` 时执行一次（非每帧），性能无影响
- `SketchPathFill` 的 `pathLength` 用 `useMemo` 缓存
- `vis` 和 `drawingItem` 用 `useMemo` 避免重复计算
- 每帧只重绘可见 SVG 元素的数量 = vis 数组长度 × 单路径渲染

---

## 十二、关键源码（SexEdScene.tsx）

完整参考实现见 `love-animation/scene/SexEdScene.tsx`。该文件包含了：

- 布局常量
- SVG 路径定义（12+ 组图形）
- 8 轮场景内容映射
- `buildTimeline` + `computeSoff`
- `computeBBox` + `genScribbleZigzag`
- `SketchPathFill` 组件（手绘描边 + fillOpacity 淡入）
- 笔同步
- 渲染输出

创作新场景时，复制该文件模板，替换 SVG 路径和 ROUNDS 数据即可。

