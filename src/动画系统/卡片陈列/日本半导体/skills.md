# 日本半导体 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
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

