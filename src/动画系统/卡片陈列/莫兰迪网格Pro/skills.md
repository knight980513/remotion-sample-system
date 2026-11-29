# 莫兰迪网格Pro - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 5 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：卡片陈列 | 生成：2026-09-01


---

## 来源：skills/component/premium-glass-studio.md（7.5KB 完整）

# Premium Glass Studio — 高级质感玻璃屏 + 轻薄底座 + 水潭倒影

R3F 高级玻璃屏幕（RoundedBox 封装，8:5 比例）+ 轻薄玻璃台子（含中文文字）+ 三个视频顺序切换 + 水波纹倒影（MeshReflectorMaterial distortion）。

## 文件结构

```
src/
├── PremiumGlassStudio.tsx   # 主组件（PremiumGlassStudio 导出, 300帧, 30fps, 1920×1080）
└── Root.tsx                 # 注册 Composition
```

依赖：`three`, `@react-three/fiber`(`@react-three/drei`), `@remotion/three`

## 完整源码

### `PremiumGlassStudio.tsx`

```tsx
import { ThreeCanvas } from '@remotion/three';
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, staticFile } from 'remotion';
import * as THREE from 'three';
import {
  RoundedBox,
  Center,
  Environment,
  MeshReflectorMaterial,
} from '@react-three/drei';
import { canUseWebGL } from './utils/canUseWebGL';

const VIDEOS = [
  staticFile('city_street_night_1_pexels_540p.mp4'),
  staticFile('city_street_day_1_pexels_540p.mp4'),
  staticFile('market_street_crowd_1_pexels_540p.mp4'),
];

const SEGMENT = 100;

function toAbsoluteUrl(path: string): string {
  try {
    return new URL(path, window.location.origin).href;
  } catch {
    return path;
  }
}

function useSafeVideoTexture(src: string): THREE.VideoTexture | null {
  const [tex, setTex] = useState<THREE.VideoTexture | null>(null);

  useEffect(() => {
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.loop = true;
    vid.muted = true;
    vid.playsInline = true;
    vid.src = toAbsoluteUrl(src);

    const onCanPlay = () => {
      vid.play().catch(() => {});
      const t = new THREE.VideoTexture(vid);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      setTex(t);
    };

    const onError = (e: Event) => {
      const el = e.target as HTMLVideoElement;
      console.error('Video error:', el.error?.message ?? 'unknown');
    };

    vid.addEventListener('canplay', onCanPlay);
    vid.addEventListener('error', onError);
    vid.load();

    return () => {
      vid.removeEventListener('canplay', onCanPlay);
      vid.removeEventListener('error', onError);
      vid.pause();
      vid.src = '';
    };
  }, [src]);

  return tex;
}

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const activeIndex = Math.min(Math.floor(frame / SEGMENT), VIDEOS.length - 1);
  const tex = useSafeVideoTexture(VIDEOS[activeIndex]);

  useEffect(() => {
    if (tex) tex.offset.y = -(frame / fps) * 0.15;
  }, [tex, frame, fps]);

  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[0, 4, 5]} intensity={0.6} />

      <Center position={[0, 0, 0]}>
        <group position={[0, 0, 0]} rotation={[0, 0.08, 0]}>
          <RoundedBox args={[9.5, 0.25, 3.5]} radius={0.02} smoothness={4}>
            <meshPhysicalMaterial
              transmission={0.95}
              roughness={0.05}
              thickness={1.5}
              ior={1.52}
              clearcoat={1}
              color="#f4f7fa"
            />
          </RoundedBox>
          <mesh position={[0, 0.13, 1.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6, 0.5]} />
            <meshBasicMaterial color="black" transparent opacity={0.6} />
          </mesh>
        </group>

        <group position={[0, 3, 0]} rotation={[0, 0.08, 0]}>
          <RoundedBox args={[8, 5, 0.15]} radius={0.03} smoothness={4}>
            <meshPhysicalMaterial
              transmission={1}
              roughness={0.01}
              thickness={0.5}
              ior={1.5}
              clearcoat={1}
              clearcoatRoughness={0.05}
              color="#ffffff"
              envMapIntensity={1.8}
            />
          </RoundedBox>
          <mesh position={[0, 0, -0.01]}>
            <planeGeometry args={[7.6, 4.75]} />
            <meshBasicMaterial
              map={tex}
              color={tex ? 'white' : '#111'}
              toneMapped={false}
            />
          </mesh>
        </group>
      </Center>

      <mesh position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[50, 50]} />
        <MeshReflectorMaterial
          blur={[300, 100]}
          resolution={512}
          mixBlur={0.8}
          mixStrength={80}
          roughness={0.1}
          depthScale={1.2}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#f4f7fa"
          metalness={0.2}
          mirror={0.8}
          distortion={0.5}
        />
      </mesh>

      <Environment preset="studio" />
    </>
  );
};

export const PremiumGlassStudio: React.FC = () => {
  const [webglOk, setWebglOk] = useState<boolean | null>(null);

  useEffect(() => {
    setWebglOk(canUseWebGL());
  }, []);

  if (webglOk === false) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#ffffff',
          color: '#94a3b8',
          fontFamily: 'system-ui, sans-serif',
          padding: 48,
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          lineHeight: 1.6,
        }}
      >
        <div style={{ maxWidth: 560 }}>
          <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 12, color: '#334155' }}>
            需要 WebGL
          </div>
          <div style={{ fontSize: 14 }}>本合成使用 Three.js，请开启浏览器硬件加速。</div>
        </div>
      </AbsoluteFill>
    );
  }

  if (webglOk === null) {
    return <AbsoluteFill style={{ backgroundColor: '#ffffff' }} />;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#ffffff' }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        dpr={[1, 1.5]}
        gl={{
          alpha: false,
          antialias: true,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        }}
        camera={{ position: [-1.8, 3, 7], fov: 55 }}
        onCreated={({ scene, camera }) => {
          scene.background = new THREE.Color('#ffffff');
          camera.lookAt(0, 2.2, 0);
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
| 玻璃屏幕 | `RoundedBox` 8×5, `transmission:1`, `roughness:0.01`, `thickness:0.5`, `ior:1.5`, `clearcoat:1`, `envMapIntensity:1.8` |
| 屏幕内容 | 内置 `planeGeometry 7.6×4.75` + `meshBasicMaterial` `toneMapped:false`（自发光 OLED 效果） |
| 视频纹理 | 自定义 `useSafeVideoTexture`（`document.createElement('video')` + 绝对 URL） |
| 视频切换 | 每 `SEGMENT=100` 帧切换到下一个视频（instant cut），滚动速度 `-(frame/fps)*0.15` |
| 玻璃台子 | `RoundedBox` 9.5×0.25×3.5, `transmission:0.95`, `thickness:1.5`, 冷蓝色 `#f4f7fa` |
| 台子文字 | 黑色半透明平面 (`opacity:0.6`) 贴于台面，内容"电视画面/图片内容/文字信息" |
| 底部水潭倒影 | `MeshReflectorMaterial` + `blur:[300,100]` + `distortion:0.5`（水波纹畸变） + `mirror:0.8` |
| 环境光 | `Environment preset="studio"` 提供玻璃反射 |
| 摄像机 | `position:[-1.8, 3, 7]`, `fov:55`，左微侧俯视 |
| 透视 | 整体 `rotation: [0, 0.08, 0]` 微旋转，左近右远 |
| 性能 | `dpr:[1,1.5]` 限制像素比，`shadows:false`，简化灯光（仅 ambient + directional） |

## 渲染命令

```powershell
npx remotion render PremiumGlassStudio out/premium-glass-1080p.mp4 --scale=1 --concurrency=1 --timeout=180000 --overwrite --crf=12
```

## 内容替换

修改 `VIDEOS` 数组即可增减视频源：
```ts
const VIDEOS = [
  staticFile('your_video_540p.mp4'),
  // ...
];
```

每段视频时长 = `SEGMENT / fps` = 100/30 ≈ 3.33 秒。修改 `SEGMENT` 可调整。

## 关键约束
- **需要 WebGL** — 此 iGPU 机器可能无法捕获 WebGL 输出
- **视频纹理** — 使用 `document.createElement('video')` + `VideoTexture` + 绝对 URL（`window.location.origin`），非 `useVideoTexture` from drei
- **环境贴图** — `Environment preset="studio"` 需从 drei CDN 加载 HDR，网络需通畅
- **单视频加载** — 每次只创建 1 个 video element，切换 source 时销毁重建


---

## 来源：skills/component/ui-style-hub.md（5.3KB 完整）

# UI 风格集（UIStyleHub）

静态 CSS 卡片样式展示，14 种不同视觉风格，适合作为视频中 UI 元素的样式参考库或风格选择器。

## 核心设计

所有样式用纯 CSS 实现，无动画/时序依赖。每个卡片 190px 高，4 列网格布局。

## 文件结构

```
src/
├── UIStyleHub.tsx    # 主组件，纯展示
├── UIStyleHub.css    # 14 种卡片样式
└── Root.tsx          # 注册 Composition
```

依赖：`@remotion/google-fonts/Montserrat`

## 完整源码

### `UIStyleHub.tsx`

```tsx
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import './UIStyleHub.css';

const { fontFamily } = loadFont();

export const UIStyleHub: React.FC = () => {
    return (
        <AbsoluteFill className="container-root" style={{ fontFamily }}>
            <h1 className="title-h1">UI STYLE HUB</h1>

            <div className="grid-layout">
                {/* 1. 新拟态 */}
                <div className="card-inner style-neumorphism">
                    <h3>新拟态</h3>
                    <p>内凹点击反馈状态</p>
                </div>

                {/* 2. 现代极简 */}
                <div className="card-inner style-modern">
                    <h3>现代极简</h3>
                    <p>悬浮阴影展示</p>
                </div>

                {/* 3. 极简线框 */}
                <div className="card-inner style-wireframe">
                    <h3>极简线框</h3>
                    <p>粗边框结构美学</p>
                </div>

                {/* 4. 经典毛玻璃 */}
                <div className="card-inner style-classic-glass">
                    <h3>经典毛玻璃</h3>
                    <p>10px背景模糊效果</p>
                </div>

                {/* 5. 侧边强调 */}
                <div className="card-inner style-accent">
                    <h3>侧边强调</h3>
                    <p>视觉锚点引导</p>
                </div>

                {/* 6. 玻璃拟态 */}
                <div className="glass-wrap">
                    <div className="card-inner style-vibrant-glass">
                        <h3>玻璃拟态</h3>
                        <p>幻彩叠加效果</p>
                    </div>
                </div>

                {/* 7. 拟物化 (经典) */}
                <div className="card-inner style-skeuo-classic">
                    <h3>经典拟物</h3>
                    <p>暗黑金属质感</p>
                </div>

                {/* 8. 波普复古 */}
                <div className="card-inner style-pop-retro">
                    <h3>波普复古</h3>
                    <p>硬影偏移状态</p>
                </div>

                {/* 9. 3D 粘土 */}
                <div className="perspective-wrap">
                    <div className="card-inner style-3d-clay">
                        <h3>3D 粘土</h3>
                        <p>自动旋转浮动动画</p>
                    </div>
                </div>

                {/* 10. 酸性设计 */}
                <div className="card-inner style-acid">
                    <h3>酸性设计</h3>
                    <p>斜体扭曲与荧光色</p>
                </div>

                {/* 11. 墨色岩层 */}
                <div className="card-inner rock-card">
                    <div className="card-icon">⛰️</div>
                    <h3>墨色岩层</h3>
                    <p>深邃岩质 · 顶层微光复刻</p>
                </div>

                {/* 12. 琥珀 */}
                <div className="card-inner amber-card">
                    <div className="card-icon">🍂</div>
                    <h3>琥珀</h3>
                    <p>温暖通透 · 金色半透明复刻</p>
                </div>

                {/* 13. 粘土拟态 */}
                <div className="card-inner clay-card">
                    <div className="card-icon">🏺</div>
                    <h3>粘土拟态</h3>
                    <p>柔软厚实 · 14px底厚复刻</p>
                </div>

                {/* 14. 拟物化 */}
                <div className="card-inner skeuo-card">
                    <div className="card-icon">🎛️</div>
                    <h3>拟物化</h3>
                    <p>光影内嵌 · 现实纹理复刻</p>
                </div>
            </div>
        </AbsoluteFill>
    );
};
```

### `UIStyleHub.css`

完整样式见 `src/UIStyleHub.css`（200 行），包含 14 种卡片样式的 CSS。

## 14 种样式速查

| # | 名称 | CSS 类 | 核心特征 |
|---|------|--------|---------|
| 1 | 新拟态 | `style-neumorphism` | 内阴影，`inset box-shadow` |
| 2 | 现代极简 | `style-modern` | 白色卡片 + 大阴影悬浮 |
| 3 | 极简线框 | `style-wireframe` | `border: 2px solid #000`，无圆角 |
| 4 | 经典毛玻璃 | `style-classic-glass` | `backdrop-filter: blur(10px)` |
| 5 | 侧边强调 | `style-accent` | `border-left: 12px solid #4facfe` |
| 6 | 玻璃拟态 | `style-vibrant-glass` | 幻彩渐变背景 + blur 叠加 |
| 7 | 经典拟物 | `style-skeuo-classic` | 深色渐变 + 内发光，金属质感 |
| 8 | 波普复古 | `style-pop-retro` | 黄色底 + 黑色硬影偏移 14px |
| 9 | 3D 粘土 | `style-3d-clay` | 多向光影 + CSS `rotateX/Y` 动画 |
| 10 | 酸性设计 | `style-acid` | `#ccff00` 荧光绿 + skew 斜体 |
| 11 | 墨色岩层 | `rock-card` | 深色渐变 + 顶部微光，岩石纹理 |
| 12 | 琥珀 | `amber-card` | 金色半透明 + blur，温暖光泽 |
| 13 | 粘土拟态 | `clay-card` | 暖色底 + 底部 14px 实色阴影 |
| 14 | 拟物化 | `skeuo-card` | 内嵌光影 + 金属边框 |

## 如何在视频中使用

在 `Root.tsx` 注册：

```tsx
import { UIStyleHub } from './UIStyleHub';

<Composition id="UIStyleHub" component={UIStyleHub} durationInFrames={300} fps={30} width={1920} height={1080} />
```

### 嵌入其他合成

```tsx
import './UIStyleHub.css';

<div className="card-inner style-modern">
  <h3>标题</h3>
  <p>描述文字</p>
</div>
```

## 如何新增样式

在 `UIStyleHub.css` 追加一个新类，然后到 `UIStyleHub.tsx` 的 `<div className="grid-layout">` 中加一个卡片：

```css
.style-mynew {
    background: ...;
    border-radius: ...;
    box-shadow: ...;
    color: ...;
}
```

```tsx
<div className="card-inner style-mynew">
    <h3>新样式名称</h3>
    <p>描述</p>
</div>
```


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

## 来源：skills/animation/vox-slideshow.md（17.8KB 完整）

# Vox 风格纪录片动效（Image-Cutout Documentary Style）

Vox（Vox.com）风格的纪录片视频动效，核心特征是 **以图片为主体、抠图揭幕式入场**。不是文字卡片，而是**图片级视觉叙事**。

---

## 核心视觉语言

| 特征 | 实现方式 |
|------|---------|
| **图片揭幕** | 图片通过 clip-path strip / wipe / curtain 方式渐次揭示，不是 fade-in |
| **抠图合成** | 人物/物体去背景后浮在场景上，多层嵌套 |
| **CSS Mask 羽化** | `maskImage: linear-gradient(to right, black 30%, transparent 85%)` 软边缘 |
| **纸纹叠加** | `mixBlendMode: 'multiply'` 纸纹覆盖所有图层 |
| **3D 卡片** | `perspective() rotateY() translateZ()` 卡片立体感 |
| **黄色标线** | 从左到右展开的黄色高亮条（不是 stripe，是标注线） |
| **文字揭幕** | `clipPath: inset(0 X% 0 0)` 文字从左到右展开 |
| **15fps 阶梯** | 图形元素帧量化 `Math.floor(frame/2)*2`，角色元素保持 30fps |
| **快入慢出** | 前 20% 时间走 60% 距离，后 80% 慢着陆 |
| **视差漂移** | 背景图缓慢移动，前景固定 |

---

## 抠图揭幕（核心效果）

图片不是淡入，而是**像胶片被拉出一样先后露出来**。

### 技法 1：垂直 Strip Reveal（垂直条掀开）

```tsx
const clipReveal = (frame: number, delay: number, strips: number = 6): string => {
  const progress = Math.max(0, Math.min(1, (frame - delay) / 30));
  const stepped = Math.floor(progress * strips) / strips;
  // strips 条逐行揭开
  const heights: string[] = [];
  for (let i = 0; i < strips; i++) {
    const stripProgress = Math.max(0, Math.min(1, (progress - i / strips) * strips));
    const h = stripProgress * (100 / strips);
    heights.push(`${i * (100 / strips)}% ${i * (100 / strips) + h}%`);
  }
  return `polygon(${heights.map(h => `0% ${h}`).join(', ')}, 100% ${heights.map(h => `${h.split(' ')[1]}`).join(', ')})`;
};
```

效果：图片从顶部开始，像卷帘一样分 6 条逐段揭开，每条有阶梯延迟。

### 技法 2：水平 Wipe Reveal（横向擦入）

```tsx
const wipeReveal = (frame: number, delay: number): string => {
  const progress = Math.max(0, Math.min(1, (frame - delay) / 35));
  const stepped = Math.floor(progress * 8) / 8;
  return `inset(0 ${(1 - stepped) * 100}% 0 0)`;
};
```

效果：图片从左侧像胶片被拉出一样横向展开，8 步阶梯。

### 技法 3：Mask Gradient 羽化（软边缘）

```tsx
// 左边缘硬、右边缘渐变消失
maskImage: 'linear-gradient(to right, black 50%, transparent 90%)'

// 中心聚焦、边缘羽化
maskImage: 'radial-gradient(circle at 50% 50%, black 60%, transparent 100%)'

// 上下羽化
maskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%)'
```

---

## 5 种 Slide 类型

### 1. `hero` — 全幅标题图

整张图片做背景，文字叠加其上。图片通过 strip reveal 入场。

```
┌──────────────────────────────────┐
│  █████████████████████████████  │  ← 图片逐条揭开
│  ██                          ██  │
│  ██   国产手机 十年 洗牌       ██  │  ← 大字叠加
│  ██   从中华酷联到华米OV       ██  │
│  ██                          ██  │
│  █████████████████████████████  │
│                                  │
│  深度数据  ← kicker (mono)      │
│                                  │
│  纸纹叠加 (multiply)  ░░░░░     │
└──────────────────────────────────┘
```

**实现**：`Img` + `clipPath: wipeReveal(frame, delay)` + 文字 `AbsoluteFill` 绝对定位叠加

### 2. `cutout` — 抠图人物/物体

背景图 + 去背景的人物/物体浮在场景上。可多个人物/物体分层。

```
┌──────────────────────────────────┐
│  ╱╲╱╲╱╲╱╲╱╲╱╲╱╲                │  ← 背景图（慢漂移）
│ ╱                            ╲   │
││      🧑  ← 抠图人物（浮层）     │  │
││                               │  │
││          🏭  ← 抠图物体        │  │
││  "说明文字..." ← 文字标注       │  │
│ ╲                            ╱   │
│  ╲╱╲╱╲╱╲╱╲╱╲╱╲╱                │
│                                  │
│  纸纹叠加 ░░░░░░░░░░░░░░░░      │
└──────────────────────────────────┘
```

**实现**：背景 `Img` 带 parallax 慢漂移 + 前景 `Img` 带透明 PNG（抠图好的素材）+ 文字 `clipPath` 展开 + 箭头/指示线动画

### 3. `dual` — 左右分屏

左图右文（或反），图片侧有 mask 渐变羽化边缘，文字侧是 3D 纸纹卡片。

```
┌──────────┬───────────────────────┐
│          │  ┌───────────────────┐ │
│  图片    │  │                   │ │
│   ~~~~   │  │  由于财阀的激进     │ │
│   mask   │  │  扩张以及金融监管    │ │
│  渐变边缘 │  │  的宽松...          │ │
│          │  │                    │ │
│          │  │  ██████████████    │ │  ← 黄色高亮条
│          │  └───────────────────┘ │
│          │  3D 透视卡片           │
├──────────┴───────────────────────┤
│  mix-blend-mode: multiply        │
└──────────────────────────────────┘
```

**实现**：左 55% `Img` + `maskImage: linear-gradient(to right, black 30%, transparent 85%)` + 右 45% 纸纹卡片带 `perspective rotateY translateZ`

### 4. `data` — 数据卡片

纸纹卡片 + 柱状图 + 数据标注。卡片从右侧滑入，柱子逐条升起。

```
┌──────────────────────────────────┐
│                                  │
│    ┌────┬────────────────────┐   │
│    │ ██ │ 2026 高端手机份额   │   │
│    │ ██ │                     │   │
│    │ ██ │  ███               │   │
│    │ ██ │ █ █ █  ← 逐条升起  │   │
│    │ ██ │ 42% 28% 22% 18%    │   │
│    │ ██ │ 华为 小米 OPPO vivo │   │
│    │ ██ │          Counterpoint│   │
│    └────┴────────────────────┘   │
│                          🧑👉   │  ← 火柴人指图
│                                  │
└──────────────────────────────────┘
```

**实现**：`VoxCard`（纸纹卡片容器）+ SVG `rect` 逐个 `interpolate` 高度 + `VoxText` 文字 + `VoxPerson` 角色

### 5. `quote` — 引文视图

大字号引文 + 底部来源，背景可以是纸纹/纯色/模糊图片。

```
┌──────────────────────────────────┐
│                                  │
│    ┌────────────────────────┐    │
│    │                        │    │
│    │  "未来五年每个国家      │    │
│    │   都需要自己的芯片      │    │
│    │   供应链"              │    │  ← 引文从左到右展开
│    │                        │    │
│    │  —— Semiconductor     │    │  ← 来源
│    │      Industry Assoc    │    │
│    └────────────────────────┘    │
│                                  │
│  ████████████  ← 黄色高亮线     │
└──────────────────────────────────┘
```

---

## 基础技术组件

### PaperTexture 纸纹（全局叠加）

```tsx
const PaperOverlay: React.FC<{opacity?: number}> = ({opacity = 0.12}) => (
  <div style={{
    position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 999,
    mixBlendMode: 'multiply',
    background:
      `radial-gradient(circle at 14% 18%, rgba(255,255,255,0.5), transparent 30%),
       radial-gradient(circle at 86% 20%, rgba(214,161,23,0.1), transparent 28%),
       repeating-linear-gradient(0deg, rgba(76,58,24,0.04) 0 1px, transparent 1px 58px),
       repeating-linear-gradient(90deg, rgba(76,58,24,0.03) 0 1px, transparent 1px 72px),
       radial-gradient(circle at 1px 1px, rgba(35,24,7,0.06) 1px, transparent 1.1px)`,
    backgroundSize: '100% 100%, 100% 100%, 58px 58px, 72px 72px, 9px 9px',
    opacity,
  }} />
);
```

### VoxText 文字（15fps + 阶梯展开）

```tsx
const VoxText: React.FC<{
  frame: number; delay?: number; dur?: number;
  style?: React.CSSProperties; children: React.ReactNode;
}> = ({frame, delay = 0, dur = 14, style, children}) => {
  const f = Math.floor(Math.max(0, frame - delay) / 2) * 2;
  const entry = voxEase(Math.min(1, f / dur));
  return (
    <div style={{
      ...style,
      opacity: entry < 0.3 ? entry / 0.3 : 1,
      transform: `translateY(${entry < 0.6 ? (1 - entry / 0.6) * 24 : 0}px)`,
      clipPath: `inset(0 ${(1 - Math.floor(entry * 6) / 6) * 100}% 0 0)`,
    }}>
      {children}
    </div>
  );
};
```

（完整 `voxEase` 见下方动画引擎）

### VoxCard 纸纹卡片

```tsx
const VoxCard: React.FC<{
  frame: number; delay?: number;
  style?: React.CSSProperties; children: React.ReactNode;
}> = ({frame, delay = 0, style, children}) => {
  const f = Math.floor(Math.max(0, frame - delay) / 2) * 2;
  const entry = voxEase(Math.min(1, f / 14));
  return (
    <div style={{
      backgroundColor: 'rgba(248,243,232,0.96)',
      border: '1px solid rgba(34,24,10,0.18)',
      boxShadow: '0 18px 40px rgba(0,0,0,0.24)',
      borderRadius: 0,
      opacity: entry < 0.3 ? entry / 0.3 : 1,
      transform: `translateX(${entry < 0.6 ? -28 + entry / 0.6 * 28 : 0}px)`,
      overflow: 'hidden', position: 'relative', zIndex: 1,
      ...style,
    }}>
      {children}
    </div>
  );
};
```

### VoxPerson 火柴人

SVG 火柴人，从右侧走入 + 可指图。完整源码同 `src/VoxExplainerScene.tsx`。

---

## 动画引擎

```tsx
// 15fps 量化
function gfx(raw: number): number {
  return Math.floor(raw / 2) * 2;
}

// 快入慢出缓动
function voxEase(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < 0.2) return (t / 0.2) * 0.6;
  const p = (t - 0.2) / 0.8;
  return 0.6 + 0.38 * (1 - Math.pow(1 - p, 2.4)) + 0.02 * Math.sin(p * Math.PI) * (1 - p);
}

// 带延迟的入口值
function vox(raw: number, delay: number, dur: number): number {
  return voxEase(Math.max(0, Math.min(1, (raw - delay) / dur)));
}
```

---

## 完整示例：抠图揭幕 + 人物浮层

```tsx
import React from 'react';
import {AbsoluteFill, Img, interpolate, useCurrentFrame, spring} from 'remotion';

const BG = '#f2efe8';
const INK = '#1f2937';

/* 纸纹 */
const PaperOverlay: React.FC = () => (
  <div style={{
    position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 999,
    mixBlendMode: 'multiply',
    background: `
      radial-gradient(circle at 14% 18%, rgba(255,255,255,0.5), transparent 30%),
      radial-gradient(circle at 86% 20%, rgba(214,161,23,0.1), transparent 28%),
      repeating-linear-gradient(0deg, rgba(76,58,24,0.04) 0 1px, transparent 1px 58px),
      repeating-linear-gradient(90deg, rgba(76,58,24,0.03) 0 1px, transparent 1px 72px),
      radial-gradient(circle at 1px 1px, rgba(35,24,7,0.06) 1px, transparent 1.1px)
    `,
    backgroundSize: '100% 100%, 100% 100%, 58px 58px, 72px 72px, 9px 9px',
    opacity: 0.12,
  }} />
);

/* Vox 缓动 */
function voxEase(t: number): number {
  if (t <= 0) return 0; if (t >= 1) return 1;
  if (t < 0.2) return (t / 0.2) * 0.6;
  const p = (t - 0.2) / 0.8;
  return 0.6 + 0.38 * (1 - Math.pow(1 - p, 2.4)) + 0.02 * Math.sin(p * Math.PI) * (1 - p);
}

/* 图片 Strip Reveal（6 条逐段揭开） */
function stripPolygon(frame: number, delay: number, strips = 6): string {
  const raw = Math.floor(Math.max(0, frame - delay) / 2) * 2;
  const prog = voxEase(Math.min(1, raw / 35));
  const parts: string[] = [];
  for (let i = 0; i < strips; i++) {
    const sp = Math.max(0, Math.min(1, (prog - i / strips) * strips));
    const y0 = (i / strips) * 100;
    const y1 = Math.min(100, y0 + sp * (100 / strips));
    parts.push(`0% ${y0}%, 100% ${y0}%, 100% ${y1}%, 0% ${y1}%`);
  }
  return `polygon(${parts.join(', ')})`;
}

/* 抠图揭幕场景 */
export const VoxCutoutScene: React.FC = () => {
  const frame = useCurrentFrame();
  const revealDelay = 0;
  const clipPath = stripPolygon(frame, revealDelay);

  // 火柴人走入
  const charWalk = spring({frame: Math.max(0, frame - 20), fps: 30, config: {damping: 50, stiffness: 90, mass: 1}});
  const charX = charWalk * 750 + 600;  // 走到画面中央附近

  // 图片漂移
  const bgOffset = interpolate(frame, [0, 150], [0, -20], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: BG, overflow: 'hidden'}}>
      {/* ── 背景图：带 strip reveal ── */}
      <div style={{position: 'absolute', inset: 0, clipPath}}>
        <Img
          src="data:image/svg+xml;base64,<...你的背景图 data URI...>"
          style={{
            width: '100%', height: '100%', objectFit: 'cover',
            transform: `translateX(${bgOffset}px) scale(1.05)`,
          }}
        />
      </div>

      {/* ── 抠图人物浮层 ── */}
      <Img
        src="data:image/svg+xml;base64,<...去背景的人物/物体...>"
        style={{
          position: 'absolute',
          left: '55%', top: '35%',
          width: '25%',
          opacity: interpolate(frame, [10, 25], [0, 1], {extrapolateRight: 'clamp'}),
          transform: `translateY(${interpolate(frame, [10, 25], [30, 0])}px)`,
        }}
      />

      {/* ── 文字叠加 ── */}
      <div style={{
        position: 'absolute', left: '6%', top: '18%', zIndex: 2,
        clipPath: `inset(0 ${interpolate(frame, [15, 40], [100, 0], {extrapolateRight: 'clamp'})}% 0 0)`,
      }}>
        <div style={{
          fontFamily: '"IBM Plex Mono", monospace', fontSize: 13, fontWeight: 700,
          letterSpacing: '0.12em', textTransform: 'uppercase',
          color: 'rgba(31,41,55,0.6)', marginBottom: 6,
        }}>
          深度数据
        </div>
        <div style={{
          fontFamily: '"Inter", sans-serif', fontSize: 44, fontWeight: 900,
          lineHeight: 1, letterSpacing: '-0.03em',
          color: INK,
        }}>
          国产手机十年洗牌
        </div>
      </div>

      {/* ── 火柴人 ── */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3}}>
        <g transform={`translate(${charX}, 620)`}>
          <circle cx={0} cy={-50} r={22} fill={INK} />
          <rect x={-12} y={-28} width={24} height={40} rx={4} fill={INK} />
          <line x1={-12} y1={-18} x2={-32} y2={-6} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <line x1={12} y1={-18} x2={42} y2={-24} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <line x1={-6} y1={12} x2={-6} y2={46} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <line x1={6} y1={12} x2={6} y2={46} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        </g>
      </svg>

      {/* ── 纸纹叠加（最上层） ── */}
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

---

## 5 种 Slide 实现模板

### 1. HeroSlide — 全幅标题图

```tsx
export const HeroSlide: React.FC<{
  frame: number; src: string; headline: string[]; kicker?: string;
}> = ({frame, src, headline, kicker}) => {
  const revealDelay = 0, textDelay = 10;
  const clipPath = stripPolygon(frame, revealDelay);
  return (
    <AbsoluteFill style={{bg: BG, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, clipPath}}>
        <Img src={src} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      {kicker && <VoxText frame={frame} delay={textDelay} dur={10} style={{position: 'absolute', left: 90, top: 160, fontFamily: 'mono', fontSize: 13, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(31,41,55,0.6)'}}>{kicker}</VoxText>}
      <div style={{position: 'absolute', left: 90, top: 200, display: 'flex', flexWrap: 'wrap', gap: '4px 8px'}}>
        {headline.map((chunk, i) => (
          <VoxText key={i} frame={frame} delay={textDelay + 6 + i * 5} dur={12}
            style={{fontFamily: '"Inter", sans-serif', fontSize: 46, fontWeight: 900, lineHeight: 0.92, letterSpacing: '-0.03em', color: INK}}>
            {chunk}
          </VoxText>
        ))}
      </div>
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

### 2. CutoutSlide — 抠图合成

```tsx
export const CutoutSlide: React.FC<{
  frame: number; bgSrc: string; cutouts: {src: string; x: string; y: string; w: string}[];
  texts?: {text: string; x: string; y: string}[];
}> = ({frame, bgSrc, cutouts, texts}) => {
  const clipPath = stripPolygon(frame, 0);
  return (
    <AbsoluteFill style={{bg: BG, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, clipPath}}>
        <Img src={bgSrc} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      {cutouts.map((c, i) => (
        <Img key={i} src={c.src}
          style={{
            position: 'absolute', left: c.x, top: c.y, width: c.w,
            opacity: interpolate(frame, [5 + i * 5, 20 + i * 5], [0, 1]),
            transform: `translateY(${interpolate(frame, [5 + i * 5, 20 + i * 5], [20, 0])}px)`,
          }}
        />
      ))}
      {texts?.map((t, i) => (
        <div key={i} style={{
          position: 'absolute', left: t.x, top: t.y,
          clipPath: `inset(0 ${interpolate(frame, [15 + i * 5, 35 + i * 5], [100, 0])}% 0 0)`,
          fontFamily: 'serif', fontSize: 18, color: INK,
        }}>{t.text}</div>
      ))}
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

### 3. DualSlide — 左右分屏

```tsx
export const DualSlide: React.FC<{
  frame: number; bgSrc: string; text: string; subtext?: string;
}> = ({frame, bgSrc, text, subtext}) => {
  const imgOpacity = interpolate(frame, [0, 30], [0, 1]);
  return (
    <AbsoluteFill style={{bg: '#1a1a2e', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', left: 0, top: 0, width: '55%', height: '100%',
        opacity: imgOpacity,
        maskImage: 'linear-gradient(to right, black 30%, transparent 90%)',
        WebkitMaskImage: 'linear-gradient(to right, black 30%, transparent 90%)',
      }}>
        <Img src={bgSrc} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      <div style={{position: 'absolute', right: '5%', top: '15%', width: '38%'}}>
        <VoxCard frame={frame} delay={4}>
          <div style={{fontFamily: 'serif', fontSize: 20, fontWeight: 500, lineHeight: 1.4, color: INK}}>
            {text}
          </div>
          {subtext && <div style={{marginTop: 12, fontFamily: 'mono', fontSize: 11, color: 'rgba(31,41,55,0.5)', textTransform: 'uppercase', letterSpacing: '0.1em'}}>{subtext}</div>}
        </VoxCard>
      </div>
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

### 4. DataSlide — 数据卡片

同 `src/VoxExplainerScene.tsx` 中的 `Phase2` 实现。柱状图逐条升起 + 标注 + 火柴人。

### 5. QuoteSlide — 引文

```tsx
export const QuoteSlide: React.FC<{
  frame: number; quote: string; source: string; bgColor?: string;
}> = ({frame, quote, source, bgColor = BG}) => {
  const clipReveal = `inset(0 ${interpolate(frame, [5, 40], [100, 0])}% 0 0)`;
  return (
    <AbsoluteFill style={{backgroundColor: bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{width: '70%', position: 'relative'}}>
        <div style={{fontFamily: 'serif', fontSize: 32, lineHeight: 1.5, color: INK, clipPath: clipReveal}}>
          "{quote}"
        </div>
        <div style={{
          position: 'absolute', left: 0, bottom: -8, height: 28,
          backgroundColor: '#ffeb3b', zIndex: -1,
          opacity: 0.35,
          width: interpolate(frame, [15, 45], [0, 100], {extrapolateRight: 'clamp'}) + '%',
        }} />
        <div style={{marginTop: 30, fontFamily: 'mono', fontSize: 12, color: 'rgba(31,41,55,0.5)', letterSpacing: '0.1em', opacity: interpolate(frame, [35, 50], [0, 1])}}>
          {source}
        </div>
      </div>
      <PaperOverlay />
    </AbsoluteFill>
  );
};
```

---

## 素材准备

| 素材类型 | 格式 | 说明 |
|---------|------|------|
| 背景图 | JPEG/PNG, 1920×1080 | 全幅图片，建议深色/中性色 |
| 抠图人物 | PNG 透明背景 | 人物去背景，浮层使用 |
| 抠图物体 | PNG 透明背景 | 产品/建筑/地图等 |
| SVG 图表 | inline SVG | 柱状图/饼图等 |

**抠图处理**：使用 `skills/media/remove-bg.md` 中的 rembg 流程。

---

## AGENTS.md 路由

```markdown
| "Vox 动效" / "纪录片风格" / "图片揭幕" / "抠图动画" / "vox documentary" | `skills/animation/vox-slideshow.md` |
```

---

## 快速工作流

1. 准备素材（背景图 + 抠图 PNG）
2. 按上述模板拼装 slide 组件
3. 在 `src/Root.tsx` 注册 `<Composition>`
4. `npm run dev` 预览
5. `npm run render <composition-id> out/output.mp4`

