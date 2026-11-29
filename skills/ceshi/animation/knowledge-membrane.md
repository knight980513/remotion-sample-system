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
