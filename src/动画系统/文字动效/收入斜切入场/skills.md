# 收入斜切入场 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：文字动效 | 生成：2026-09-01


---

## 来源：skills/animation/slanted-entry.md（6.2KB 完整）

# 倾斜飞入卡片动画（SlantedEntry）

多句话以固定 -12° 倾斜角从对角飞入，无回弹、带急刹 vs 平滑减速的 easing 对比。

---

## 完整源码

### `SlantedEntry.tsx`

```tsx
import React from 'react';
import {
	AbsoluteFill,
	interpolate,
	Easing,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';

const SENTENCES = [
	{ text: '第一阶段：战略布局', color: '#ffde59', start: 0, from: 'top-right', mode: 'hard' },
	{ text: '第二阶段：快速响应', color: '#5ce1e6', start: 12, from: 'bottom-left', mode: 'soft' },
	{ text: '第三阶段：数据驱动', color: '#ff914d', start: 24, from: 'top-right', mode: 'hard' },
	{ text: '最终目标：全域覆盖', color: '#7ed957', start: 36, from: 'bottom-left', mode: 'soft' },
];

const SlantedSentence: React.FC<{
	data: typeof SENTENCES[0];
	index: number;
}> = ({ data, index }) => {
	const frame = useCurrentFrame();
	const { width, height } = useVideoConfig();

	const duration = 15;
	const relativeFrame = frame - data.start;

	const easing = data.mode === 'hard'
		? Easing.bezier(0, 1, 0.5, 1)
		: Easing.bezier(0.1, 0.5, 0.1, 1);

	const progress = interpolate(
		relativeFrame, [0, duration], [0, 1],
		{ extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing }
	);

	const TILT_ANGLE = -12;

	const isFromRight = data.from === 'top-right';
	const startX = isFromRight ? width : -width;
	const startY = isFromRight ? -200 : 200;

	const tx = interpolate(progress, [0, 1], [startX, 0]);
	const ty = interpolate(progress, [0, 1], [startY, 0]);

	return (
		<div style={{
			position: 'absolute',
			top: `${22 + index * 18}%`,
			width: '100%',
			transform: `translateX(${tx}px) translateY(${ty}px)`,
			display: 'flex',
			justifyContent: 'center',
			opacity: interpolate(progress, [0, 0.2], [0, 1]),
		}}>
			<div style={{
				transform: `rotate(${TILT_ANGLE}deg) skewX(${TILT_ANGLE}deg)`,
				backgroundColor: '#000',
				border: '5px solid #fff',
				padding: '12px 60px',
				boxShadow: '15px 15px 0px rgba(0,0,0,0.8)',
				display: 'inline-block',
			}}>
				<span style={{
					fontSize: 80, fontWeight: 900, color: data.color,
					whiteSpace: 'nowrap', fontFamily: 'Impact, Arial Black, sans-serif',
					letterSpacing: '2px', textShadow: '3px 3px 0px #000',
				}}>
					{data.text}
				</span>
			</div>
		</div>
	);
};

export const SlantedEntry: React.FC = () => {
	return (
		<AbsoluteFill style={{ backgroundColor: '#00B300' }}>
			{SENTENCES.map((item, i) => (
				<SlantedSentence key={i} data={item} index={i} />
			))}
		</AbsoluteFill>
	);
};
```

### `Root.tsx` 注册

```tsx
import {SlantedEntry} from './SlantedEntry';
// ...
<Composition id="SlantedTextAnimation" component={SlantedEntry} durationInFrames={150} fps={30} width={1920} height={1080} />
```

---

## 核心设计

| 特性 | 实现 |
|------|------|
| **无回弹** | 用 `Easing.bezier` + `interpolate`，不用 `spring`，在 progress=1 精确停止 |
| **固定倾斜** | `rotate(-12deg) skewX(-12deg)`，飞入全过程保持不变 |
| **急刹(hard)** | `Easing.bezier(0, 1, 0.5, 1)` — 起点即冲刺，终点撞墙式急停 |
| **平滑(soft)** | `Easing.bezier(0.1, 0.5, 0.1, 1)` — 更长减速区间，平滑滑行 |
| **对角飞入** | top-right 从 `(width, -200)` 出发，bottom-left 从 `(-width, 200)` 出发 |
| **错落排列** | `top: 22 + index * 18%` 四点梯次分布 |

---

## 变体：现代科技风（ModernSlantedEntry）

去掉黑框白边的漫画风格，改用半透明玻璃拟态 + 侧边高亮条。适合商业、科技、科普场景。

### 完整源码

```tsx
import React from 'react';
import {
	AbsoluteFill,
	interpolate,
	Easing,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';

const SENTENCES = [
	{ text: '01 深度市场分析报告', color: '#00F2FF', start: 0, from: 'top-right', mode: 'hard' },
	{ text: '02 全球供应链优化方案', color: '#7000FF', start: 12, from: 'bottom-left', mode: 'soft' },
	{ text: '03 数字化转型战略核心', color: '#FF007A', start: 24, from: 'top-right', mode: 'hard' },
	{ text: '04 持续性增长指标监测', color: '#CCFF00', start: 36, from: 'bottom-left', mode: 'soft' },
];

const ModernItem: React.FC<{
	data: typeof SENTENCES[0];
	index: number;
}> = ({ data, index }) => {
	const frame = useCurrentFrame();
	const { width } = useVideoConfig();

	const duration = 18;
	const relativeFrame = frame - data.start;

	const easing = data.mode === 'hard'
		? Easing.bezier(0.16, 1, 0.3, 1)
		: Easing.bezier(0.25, 0.1, 0.25, 1);

	const progress = interpolate(
		relativeFrame, [0, duration], [0, 1],
		{ extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing }
	);

	const isFromRight = data.from === 'top-right';
	const startX = isFromRight ? width : -width;
	const startY = isFromRight ? -150 : 150;

	const tx = interpolate(progress, [0, 1], [startX, 0]);
	const ty = interpolate(progress, [0, 1], [startY, 0]);

	const TILT = -15;

	return (
		<div style={{
			position: 'absolute', top: `${20 + index * 18}%`, width: '100%',
			transform: `translateX(${tx}px) translateY(${ty}px)`,
			display: 'flex', justifyContent: isFromRight ? 'flex-end' : 'flex-start',
			padding: '0 10%', opacity: interpolate(progress, [0, 0.1], [0, 1]),
		}}>
			<div style={{
				display: 'flex', alignItems: 'center',
				transform: `rotate(${TILT}deg)`,
				backgroundColor: 'rgba(255, 255, 255, 0.05)',
				backdropFilter: 'blur(10px)',
				borderLeft: !isFromRight ? `8px solid ${data.color}` : 'none',
				borderRight: isFromRight ? `8px solid ${data.color}` : 'none',
				padding: '10px 40px', minWidth: '600px',
				boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
			}}>
				<span style={{
					fontSize: 64, fontWeight: 800, color: '#fff',
					fontFamily: 'system-ui, -apple-system, sans-serif',
					letterSpacing: '1px',
					textShadow: `0 0 20px ${data.color}66`,
				}}>
					<span style={{ color: data.color, marginRight: 20 }}>
						{data.text.slice(0, 2)}
					</span>
					{data.text.slice(2)}
				</span>
			</div>
		</div>
	);
};

export const ModernSlantedEntry: React.FC = () => {
	return (
		<AbsoluteFill style={{
			backgroundColor: '#00B300',
		}}>
			{SENTENCES.map((item, i) => (
				<ModernItem key={i} data={item} index={i} />
			))}
		</AbsoluteFill>
	);
};
```

### 对比

| 特征 | 经典版（SlantedEntry） | 现代版（ModernSlantedEntry） |
|------|----------------------|---------------------------|
| 背景色 | `#00B300` 绿幕 | `#00B300` 绿幕 |
| 卡片风格 | 黑框 + 白边 + 粗阴影 | 玻璃拟态 `backdrop-filter: blur` |
| 装饰 | box-shadow 偏移阴影 | 侧边高亮 Accent Bar（8px） |
| 文字对齐 | 居中 | 根据方向左右对齐 |
| 编号 | 无 | 分离彩色编号（01 02 03 04） |
| 倾斜角 | -12° | -15° |
| 入场时长 | 15帧 | 18帧 |
| 场景 | 漫画、娱乐、快剪 | 商业、科技、财经 |

## 自定义

- 修改 `SENTENCES` 数组：文字、颜色、入场时序、方向、急刹/平滑模式
- 修改 `TILT` / `TILT_ANGLE` 变量改变倾斜角度
- 修改 `duration` 控制飞行速度
- 修改 `start` 值控制每句入场延迟

