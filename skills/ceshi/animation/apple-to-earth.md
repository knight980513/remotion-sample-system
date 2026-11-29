# Apple To Earth — flubber 路径变形形态演化

两个闭合 SVG 路径之间的平滑形态变形，附带颜色过渡和特征元素淡入淡出。

## 文件结构

```
src/
├── AppleToEarth.tsx   # 主组件（AppleToEarth 导出, 60帧, 30fps, 1920×1080）
└── Root.tsx           # 注册 Composition
```

依赖：`flubber`

## 完整源码

### `AppleToEarth.tsx`

```tsx
import { useCurrentFrame, interpolate, interpolateColors } from 'remotion';
import { useMemo } from 'react';
import { interpolate as flubberInterpolate } from 'flubber';

const applePath = 'M100,45 C75,45 50,70 50,105 C50,150 75,175 100,175 C125,175 150,150 150,105 C150,70 125,45 100,45 Z';
const earthPath  = 'M100,40 A60,60 0 1,1 100,160 A60,60 0 1,1 100,40 Z';

export const AppleToEarth = () => {
  const frame = useCurrentFrame();

  const morphProgress = interpolate(frame, [15, 45], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pathInterpolator = useMemo(
    () => flubberInterpolate(applePath, earthPath, { maxSegmentLength: 2 }),
    [],
  );

  const currentPath = pathInterpolator(morphProgress);

  const fillColor = interpolateColors(morphProgress, [0, 1], ['#ff3b30', '#007aff']);

  const appleDetailOpacity = interpolate(frame, [10, 25], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const earthLineOpacity = interpolate(frame, [35, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f5f5f7' }}>
      <svg viewBox="0 0 200 200" width={300} height={300}>
        <path d={currentPath} fill={fillColor} stroke="#222" strokeWidth={2} strokeLinejoin="round" />

        <g opacity={appleDetailOpacity}>
          <path d="M100,45 L100,28" stroke="#795548" strokeWidth={3} strokeLinecap="round" />
          <path d="M100,32 Q118,22 128,35 Q115,45 100,32 Z" fill="#4cd964" stroke="#2e7d32" strokeWidth={1.5} />
        </g>

        <g opacity={earthLineOpacity}>
          <line x1="40" y1="100" x2="160" y2="100" stroke="white" strokeWidth={1.5} opacity={0.7} />
          <ellipse cx="100" cy="100" rx="60" ry="20" fill="none" stroke="white" strokeWidth={1.5} opacity={0.7} />
          <ellipse cx="100" cy="100" rx="20" ry="60" fill="none" stroke="white" strokeWidth={1.5} opacity={0.7} />
        </g>
      </svg>
    </div>
  );
};
```

## 核心机制

| 特性 | 实现 |
|------|------|
| 路径变形 | `flubber.interpolate(applePath, earthPath, { maxSegmentLength: 2 })` |
| 变形时间轴 | `interpolate(frame, [15, 45], [0, 1])`，第 15 帧开始，第 45 帧完成 |
| 颜色过渡 | `interpolate(morphProgress, [0,1], ['#ff3b30','#007aff'], 'rgb')` 红→蓝渐变 |
| 苹果细节 | 柄+叶子，第 10-25 帧淡出 |
| 地球细节 | 经纬线，第 35-50 帧淡入 |
| 精度控制 | `maxSegmentLength: 2`，路径拆分更细，变形更丝滑 |

## 渲染命令

```powershell
npx remotion render AppleToEarth out/apple-to-earth.mp4 --scale=1 --concurrency=1 --timeout=120000 --overwrite
```

## 可调参数

| 参数 | 说明 |
|------|------|
| `morphProgress` 的帧范围 `[15, 45]` | 控制变形起止时刻 |
| `maxSegmentLength` | 变形精度（默认 10，越小越细腻） |
| `applePath` / `earthPath` | 替换为其他闭合 SVG 路径即可复用 |
| `fillColor` 的目标色值 | 形状变形时同步颜色 |

## 扩展玩法

**循环变形：**
```tsx
const morphProgress = Math.abs(Math.sin(frame * 0.03));
```

**概念转场**（替换路径即可）：
- 灯泡→大脑
- 种子→大树
- 硬币→GDP图表
- 信封→消息图标

## 约束
- 需安装 flubber：`npm install flubber`
- 两个路径都必须是**单闭合路径**才能获得最佳效果
- 不要将细节特征（柄、叶子、经纬线）塞进变形路径中，应分层做透明度过渡
