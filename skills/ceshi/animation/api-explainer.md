# API 解说手绘动画（Api Explainer）

单文件手绘解说动画，所有组件内联，适合流程讲解、概念对比、教程演示。背景使用纸质纹理，笔迹跟随文字和图形。

## 核心设计原则

1. **严格顺序**：每个时刻只出现一个元素，不能同时有两个笔在动
2. **笔跟随文字**：每段文字配一条水平路径，笔扫过时文字逐字出现
3. **先内容后装饰**：如圈重点，必须先出现文字，再画圈
4. **边框有滤镜**：与 WhiteboardSketch 不同，这里边框也加 `handdrawn-sketch` 滤镜
5. **笔固定朝向**：不跟随路径切线旋转，保持自然握笔角度

## 文件结构

```
src/scenes/
└── ApiExplainerScene.tsx  # 单文件，所有组件内联
```

依赖：`svg-path-properties`、`@remotion/google-fonts`（MaShanZheng）

笔图片：`public/pen-transparent.png`（625×500，左侧笔尖在 186,169）

---

## 完整源码

### `ApiExplainerScene.tsx`

```tsx
import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing, staticFile } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { loadFont } from '@remotion/google-fonts/MaShanZheng';

const { fontFamily: maShanZheng } = loadFont();

// ═══════════════════════════════════════════
// 伪随机（抖动用）
// ═══════════════════════════════════════════

const pseudoRandom = (seed: number): number => {
	const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

// ═══════════════════════════════════════════
// 1. HandDrawnFilter — SVG 液化手绘滤镜
// ═══════════════════════════════════════════

const HandDrawnFilter: React.FC = () => {
	const frame = useCurrentFrame();
	const sketchSeed = Math.floor(frame / 3);

	return (
		<svg style={{ position: 'absolute', width: 0, height: 0 }}>
			<defs>
				<filter id="handdrawn-sketch">
					<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" seed={sketchSeed} />
					<feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
				</filter>
			</defs>
		</svg>
	);
};

// ═══════════════════════════════════════════
// 2. SketchPath — SVG 路径描边生长动画
// ═══════════════════════════════════════════

interface SketchPathProps {
	path: string;
	startFrame: number;
	duration: number;
	stroke?: string;
	strokeWidth?: number;
}

const SketchPath: React.FC<SketchPathProps> = ({
	path, startFrame, duration, stroke = '#2d3436', strokeWidth = 5,
}) => {
	const frame = useCurrentFrame();

	const pathLength = useMemo(() => {
		try {
			return new svgPathProperties(path).getTotalLength();
		} catch {
			return 1000;
		}
	}, [path]);

	const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.bezier(0.4, 0, 0.2, 1),
	});

	const strokeOffset = pathLength * (1 - progress);

	if (frame < startFrame) return null;

	return (
		<path
			d={path}
			fill="none"
			stroke={stroke}
			strokeWidth={strokeWidth}
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeDasharray={pathLength}
			strokeDashoffset={strokeOffset}
			style={{ filter: 'url(#handdrawn-sketch)' }}
		/>
	);
};

// ═══════════════════════════════════════════
// 3. WhiteboardHand — 画笔光标跟随
// ═══════════════════════════════════════════

interface WhiteboardHandProps {
	path: string;
	startFrame: number;
	duration: number;
}

const WhiteboardHand: React.FC<WhiteboardHandProps> = ({ path, startFrame, duration }) => {
	const frame = useCurrentFrame();

	const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.bezier(0.4, 0, 0.2, 1),
	});

	const coords = useMemo(() => {
		try {
			const properties = new svgPathProperties(path);
			const totalLength = properties.getTotalLength();
			const currentLength = totalLength * progress;
			return properties.getPointAtLength(currentLength);
		} catch {
			return { x: 0, y: 0 };
		}
	}, [path, progress]);

	if (frame < startFrame || frame > startFrame + duration) return null;

	return (
		<div style={{
			position: 'absolute',
			left: coords.x,
			top: coords.y,
			zIndex: 999,
			pointerEvents: 'none',
		}}>
			<img
				src={staticFile('pen-transparent.png')}
				alt="hand"
				style={{
					width: '180px',
					height: '144px',
					transformOrigin: '54px 49px',
					transform: 'translate(-54px, -49px)',
					filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
				}}
			/>
		</div>
	);
};

// ═══════════════════════════════════════════
// 4. StopMotionText — 定格抖动手写字
// ═══════════════════════════════════════════

interface StopMotionTextProps {
	text: string;
	x: number;
	y: number;
	fontSize: number;
	color: string;
	startFrame: number;
	duration?: number;
}

const StopMotionText: React.FC<StopMotionTextProps> = ({
	text, x, y, fontSize, color, startFrame, duration = 1,
}) => {
	const frame = useCurrentFrame();

	if (frame < startFrame) return null;

	const chars = text.split('');
	const charsToShow = duration <= 1
		? chars.length
		: Math.min(
			chars.length,
			Math.ceil(((frame - startFrame) / duration) * chars.length),
		);

	return (
		<div style={{
			position: 'absolute',
			left: x,
			top: y,
			fontFamily: maShanZheng,
			fontSize: `${fontSize}px`,
			color,
			letterSpacing: '0.05em',
		}}>
			{chars.slice(0, charsToShow).map((char, i) => {
				const jitterX = Math.round(pseudoRandom(startFrame + i * 7) * 2);
				const jitterY = Math.round(pseudoRandom(startFrame + i * 13) * 2);
				const jitterRotate = Math.round(pseudoRandom(startFrame + i * 19) * 3) - 1;
				return (
					<span key={i} style={{
						display: 'inline-block',
						transform: `translate(${jitterX}px, ${jitterY}px) rotate(${jitterRotate}deg)`,
					}}>
						{char}
					</span>
				);
			})}
		</div>
	);
};

// ═══════════════════════════════════════════
// 5. 图形路径（根据主题修改）
// ═══════════════════════════════════════════

const PATH_CLIENT_BOX = 'M 150,450 L 450,450 L 450,650 L 150,650 Z';
const PATH_REQ_ARROW = 'M 450,550 L 780,550 M 760,530 L 780,550 L 760,570';
const PATH_API_BOX = 'M 800,450 L 1120,450 L 1120,650 L 800,650 Z';
const PATH_DATA_ARROW = 'M 1120,550 L 1450,550 M 1430,530 L 1450,550 L 1430,570';
const PATH_DB_BOX = 'M 1470,450 L 1770,450 L 1770,650 L 1470,650 Z';

// ═══════════════════════════════════════════
// 6. 文字路径（水平线，笔扫过时文字逐字出现）
// ═══════════════════════════════════════════

const TEXT_TITLE = 'M 100,180 L 500,180';
const TEXT_SUBTITLE = 'M 430,215 L 860,215';
const TEXT_CLIENT = 'M 170,555 L 475,555';
const TEXT_REQ = 'M 500,520 L 760,520';
const TEXT_API = 'M 865,555 L 1110,555';
const TEXT_DATA = 'M 1180,520 L 1400,520';
const TEXT_DB = 'M 1495,555 L 1790,555';

// ═══════════════════════════════════════════
// 7. 主场景（严格顺序，每次只出现一个元素）
// ═══════════════════════════════════════════

export const ApiExplainerScene: React.FC = () => {
	return (
		<AbsoluteFill style={{ backgroundColor: '#fbf8f3', overflow: 'hidden' }}>
			<HandDrawnFilter />

			<AbsoluteFill style={{
				backgroundImage: `url('https://www.transparenttextures.com/patterns/paper-fibers.png')`,
				opacity: 0.08,
				mixBlendMode: 'multiply',
				pointerEvents: 'none',
			}} />

			{/* SVG 路径画布 */}
			<svg style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'visible' }}>
				<SketchPath path={PATH_CLIENT_BOX} startFrame={32} duration={25} stroke="#2d3436" />
				<SketchPath path={PATH_REQ_ARROW} startFrame={71} duration={20} stroke="#e67e22" strokeWidth={4} />
				<SketchPath path={PATH_API_BOX} startFrame={103} duration={25} stroke="#2d3436" />
				<SketchPath path={PATH_DATA_ARROW} startFrame={142} duration={20} stroke="#e67e22" strokeWidth={4} />
				<SketchPath path={PATH_DB_BOX} startFrame={174} duration={25} stroke="#2d3436" />
			</svg>

			{/* 标题 + 笔 */}
			<StopMotionText text="什么是 API ？" x={100} y={150} fontSize={64} color="#5d4037" startFrame={0} duration={15} />
			<WhiteboardHand path={TEXT_TITLE} startFrame={0} duration={15} />

			<StopMotionText text="—— 用餐馆服务员来打个比方" x={430} y={185} fontSize={28} color="#8d6e63" startFrame={16} duration={15} />
			<WhiteboardHand path={TEXT_SUBTITLE} startFrame={16} duration={15} />

			{/* 图形笔 */}
			<WhiteboardHand path={PATH_CLIENT_BOX} startFrame={32} duration={25} />
			<WhiteboardHand path={PATH_REQ_ARROW} startFrame={71} duration={20} />
			<WhiteboardHand path={PATH_API_BOX} startFrame={103} duration={25} />
			<WhiteboardHand path={PATH_DATA_ARROW} startFrame={142} duration={20} />
			<WhiteboardHand path={PATH_DB_BOX} startFrame={174} duration={25} />

			{/* 文字标注 + 文字笔 */}
			<StopMotionText text="Client (顾客 / 浏览器)" x={170} y={535} fontSize={26} color="#2d3436" startFrame={58} duration={12} />
			<WhiteboardHand path={TEXT_CLIENT} startFrame={58} duration={12} />

			<StopMotionText text="点菜 (API Request)" x={500} y={500} fontSize={22} color="#e67e22" startFrame={92} duration={10} />
			<WhiteboardHand path={TEXT_REQ} startFrame={92} duration={10} />

			<StopMotionText text="API (服务员)" x={865} y={535} fontSize={30} color="#2c3e50" startFrame={129} duration={12} />
			<WhiteboardHand path={TEXT_API} startFrame={129} duration={12} />

			<StopMotionText text="向厨房传达指令" x={1180} y={500} fontSize={22} color="#e67e22" startFrame={163} duration={10} />
			<WhiteboardHand path={TEXT_DATA} startFrame={163} duration={10} />

			<StopMotionText text="Database (后厨系统)" x={1495} y={535} fontSize={26} color="#2d3436" startFrame={200} duration={12} />
			<WhiteboardHand path={TEXT_DB} startFrame={200} duration={12} />
		</AbsoluteFill>
	);
};
```

### `Root.tsx` 注册

```tsx
import { ApiExplainerScene } from './scenes/ApiExplainerScene';
// ...
<Composition id="ApiExplainer" component={ApiExplainerScene} durationInFrames={215} fps={30} width={1920} height={1080} />
```

---

## 如何定制新主题

### 步骤 1：修改图形路径

替换 `PATH_*` 常量为你的主题路径。例如做一个「电商购物流程」：

```tsx
const PATH_USER = 'M 100,400 L 350,400 L 350,600 L 100,600 Z';
const PATH_CART = 'M 500,400 L 750,400 L 750,600 L 500,600 Z';
const PATH_ORDER = 'M 900,400 L 1150,400 L 1150,600 L 900,600 Z';
const PATH_ARROW1 = 'M 350,500 L 500,500';
const PATH_ARROW2 = 'M 750,500 L 900,500';
```

### 步骤 2：修改文字内容

替换 `StopMotionText` 的 `text` 属性：

```tsx
<StopMotionText text="用户浏览商品" x={120} y={500} fontSize={28} color="#2d3436" startFrame={0} duration={15} />
```

### 步骤 3：规划时序

**核心原则：严格顺序，每个元素完成后下一个才开始。**

```
帧 0-15:    标题 + 笔
帧 16-31:   副标题 + 笔
帧 32-56:   用户框 + 笔
帧 57-68:   "用户浏览" 文字 + 笔
帧 69-88:   箭头 1 + 笔
帧 89-113:  购物车框 + 笔
帧 114-125: "加入购物车" 文字 + 笔
...
```

**计算公式**：每个元素的 `startFrame` = 上一个元素的 `startFrame + duration + 间隔`

### 步骤 4：调整颜色

修改 `stroke` 和 `color` 属性：

```tsx
// 图形边框颜色
stroke="#2d3436"    // 深灰（默认）
stroke="#e67e22"    // 橙色（强调）
stroke="#27ae60"    // 绿色（成功）

// 文字颜色
color="#2d3436"     // 深灰
color="#e74c3c"     // 红色（重点）
color="#34495e"     // 蓝灰
```

### 步骤 5：添加圈重点

**关键：先出现文字，再画圈。**

```tsx
// 1. 先出文字
<StopMotionText text="核心卖点" x={500} y={200} fontSize={36} color="#d35400" startFrame={80} duration={8} />
<WhiteboardHand path={TEXT_HIGHLIGHT} startFrame={80} duration={8} />

// 2. 再画圈
<SketchPath path={PATH_CIRCLE} startFrame={90} duration={30} stroke="#e67e22" strokeWidth={3} />
<WhiteboardHand path={PATH_CIRCLE} startFrame={90} duration={30} />
```

---

## 与 WhiteboardSketch 的区别

| 特性 | ApiExplainer | WhiteboardSketch |
|------|-------------|-----------------|
| 文件结构 | 单文件 | 多组件 |
| 边框滤镜 | 有 | 无 |
| 背景 | CSS 纸质纹理 | SVG 滤镜纸张 |
| 适用场景 | 流程讲解 | 脑暴/思维导图 |

---

## 依赖

- `remotion`
- `svg-path-properties` — 获取路径长度和坐标
- `@remotion/google-fonts` — MaShanZheng 字体
- `public/pen-transparent.png` — 握笔图片（625×500，笔尖在左侧 186,169）
