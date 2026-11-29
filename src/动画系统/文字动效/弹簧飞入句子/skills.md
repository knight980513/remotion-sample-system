# 弹簧飞入句子 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 1 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：文字动效 | 生成：2026-09-01


---

## 来源：skills/animation/flying-text-effect.md（3.0KB 完整）

# 弹幕对撞飞入动画（FlyingTextEffect）

多句话从不同方向侧飞入场，带急刹 vs 缓慢滑行的弹簧物理对比效果。

---

## 完整源码

### `FlyingSentences.tsx`

```tsx
import React from 'react';
import {
	AbsoluteFill,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';

const SENTENCES = [
	{ text: '第一句话：快速飞入，急刹停下！', color: '#FFDE59', startFrame: 0, from: 'top-right' as const, stopType: 'hard' as const },
	{ text: '第二句话：左下飞入，缓慢滑行停下...', color: '#5CE1E6', startFrame: 15, from: 'bottom-left' as const, stopType: 'soft' as const },
	{ text: '第三句话：右上入场，势如破竹！', color: '#FF914D', startFrame: 30, from: 'top-right' as const, stopType: 'hard' as const },
	{ text: '第四句话：最后一句，优雅降落。', color: '#7ED957', startFrame: 45, from: 'bottom-left' as const, stopType: 'soft' as const },
];

const FlyingText: React.FC<{
	content: typeof SENTENCES[0];
	index: number;
}> = ({ content, index }) => {
	const frame = useCurrentFrame();
	const { fps, width } = useVideoConfig();

	const springConfig = content.stopType === 'hard'
		? { stiffness: 200, damping: 20, mass: 0.5 }
		: { stiffness: 50, damping: 15, mass: 1 };

	const entrance = spring({
		frame: frame - content.startFrame,
		fps,
		config: springConfig,
	});

	const isFromRight = content.from === 'top-right';

	const initialX = isFromRight ? width : -width;
	const initialY = content.from === 'top-right' ? -100 : 100;

	const translateX = interpolate(entrance, [0, 1], [initialX, 0]);
	const translateY = interpolate(entrance, [0, 1], [initialY, 0]);

	const rotate = interpolate(entrance, [0, 1], [isFromRight ? 10 : -10, 0]);

	return (
		<div
			style={{
				position: 'absolute',
				top: `${20 + index * 18}%`,
				width: '100%',
				transform: `translateX(${translateX}px) translateY(${translateY}px) rotate(${rotate}deg)`,
				display: 'flex',
				justifyContent: 'center',
				opacity: entrance,
			}}
		>
			<span
				style={{
					fontSize: 70,
					fontWeight: 900,
					color: content.color,
					whiteSpace: 'nowrap',
					backgroundColor: 'black',
					padding: '10px 40px',
					borderRadius: '10px',
					border: '6px solid white',
					boxShadow: '10px 10px 0px rgba(0,0,0,0.5)',
					fontFamily: 'system-ui, -apple-system, sans-serif',
					textTransform: 'uppercase',
				}}
			>
				{content.text}
			</span>
		</div>
	);
};

export const FlyingSentences: React.FC = () => {
	return (
		<AbsoluteFill style={{ backgroundColor: '#222' }}>
			{SENTENCES.map((s, i) => (
				<FlyingText key={i} content={s} index={i} />
			))}
		</AbsoluteFill>
	);
};
```

### `Root.tsx` 注册

```tsx
import {FlyingSentences} from './FlyingSentences';
// ...
<Composition id="FlyingTextEffect" component={FlyingSentences} durationInFrames={150} fps={30} width={1920} height={1080} />
```

---

## 设计原理

| 参数 | hard（急刹） | soft（滑行） |
|------|-------------|-------------|
| stiffness | 200 | 50 |
| damping | 20 | 15 |
| mass | 0.5 | 1 |
| 效果 | 瞬间吸住、几乎无回弹 | 平滑滑行、带惯性感 |

- **top 间距**：`20 + index * 18`% 保证每句话错落排列
- **旋转**：飞入时倾斜 10°，停稳后归零
- **初始位置**：从 `±width` 外飞入，带 `±100px` 垂直偏移

## 自定义

修改 `SENTENCES` 数组即可更换文字、颜色、飞入方向、刹车类型。每句可独立设置 `startFrame` 控制入场时序。

