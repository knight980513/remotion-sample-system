import React, { useMemo, useState, useEffect } from 'react';
import {
	AbsoluteFill,
	useCurrentFrame,
	interpolate,
	Easing,
	staticFile,
	delayRender,
	continueRender,
	Audio,
	Sequence,
} from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { preloadStrokeData, getMedians } from '../../数据/stroke-data';

// Page heights and viewport scrolling configuration
const PAGE2_OFFSET = 1080; // Adjusted to match page height
const PAGE3_OFFSET = 2160; // Adjusted to match page height (2 * 1080)

// 音效辅助组件：在指定帧播放音效库中的一条音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
	<Sequence from={帧} durationInFrames={90} layout="none">
		<Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
	</Sequence>
);

// Setup font family for the handwritten feel
const FONT_FAMILY = 'LXGW WenKai';
const FONT_CSS = `@font-face{font-family:"${FONT_FAMILY}";src:url("${staticFile('fonts/LXGWWenKai-Regular.ttf')}") format("truetype");font-display:swap}`;
const GlobalFonts: React.FC = () => <style>{FONT_CSS}</style>;

// Helper for generating slightly random seeds
const pseudoRandom = (seed: number): number => {
	const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

// SVG Filter for hand-drawn sketch distortion
const SketchFilter: React.FC = () => (
	<svg style={{ position: 'absolute', width: 0, height: 0 }}>
		<defs>
			<filter id="handdrawn-sketch">
				<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
				<feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
			</filter>
		</defs>
	</svg>
);

// Paper texture background generator
const PaperTexture: React.FC = () => (
	<svg style={{ position: 'absolute', width: '100%', height: '100%' }} viewBox="0 0 1920 1080" pointerEvents="none">
		<defs>
			<filter id="paperFilter">
				<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" result="noise" />
				<feDiffuseLighting in="noise" lightingColor="#fff" surfaceScale="1.5">
					<feDistantLight azimuth="60" elevation="50" />
				</feDiffuseLighting>
			</filter>
			<pattern id="paperPattern" patternUnits="userSpaceOnUse" width="1920" height="1080">
				<rect width="1920" height="1080" fill="#f9f6f0" />
				<rect width="1920" height="1080" fill="none" filter="url(#paperFilter)" opacity="0.75" />
			</pattern>
		</defs>
		<rect width="1920" height="1080" fill="url(#paperPattern)" />
	</svg>
);

// Standard SketchPath component for drawing paths progress-wise
const SketchPath: React.FC<{
	path: string;
	startFrame: number;
	duration: number;
	stroke?: string;
	strokeWidth?: number;
	fill?: string;
	noFilter?: boolean;
}> = ({ path, startFrame, duration, stroke = '#2d3436', strokeWidth = 4, fill = 'none', noFilter = false }) => {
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

	if (frame < startFrame) return null;

	return (
		<path
			d={path}
			fill={fill}
			stroke={stroke}
			strokeWidth={strokeWidth}
			strokeLinecap="round"
			strokeLinejoin="round"
			filter={noFilter ? undefined : 'url(#handdrawn-sketch)'}
			strokeDasharray={pathLength}
			strokeDashoffset={pathLength * (1 - progress)}
		/>
	);
};

// Hand holding pen tracker component
const SketchHand: React.FC<{ path: string; startFrame: number; duration: number }> = ({
	path,
	startFrame,
	duration,
}) => {
	const frame = useCurrentFrame();
	const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.bezier(0.4, 0, 0.2, 1),
	});

	const props = useMemo(() => new svgPathProperties(path), [path]);
	const coords = useMemo(() => {
		try {
			return props.getPointAtLength(props.getTotalLength() * progress);
		} catch {
			return { x: 0, y: 0 };
		}
	}, [props, progress]);

	if (frame < startFrame || frame > startFrame + duration) return null;

	return (
		<div style={{ position: 'absolute', left: coords.x, top: coords.y, zIndex: 999, pointerEvents: 'none' }}>
			<img
				src={staticFile('pen-transparent.png')}
				alt="hand"
				style={{
					width: 150,
					height: 120,
					transformOrigin: '54px 49px',
					transform: 'translate(-54px, -49px) rotate(-10deg)',
					filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.15))',
				}}
			/>
		</div>
	);
};

// Dynamic text underline generator
const textUnderline = (x: number, y: number, text: string, fontSize: number, isEnglish?: boolean): string => {
	const w = text.length * (isEnglish ? fontSize * 0.6 : fontSize * 0.95);
	return `M ${x},${y + fontSize + 8} L ${x + w},${y + fontSize + 8}`;
};

// ─── Context for stroke data readiness ───
const MmhContext = React.createContext(false);

// Helper to convert median coordinate to viewBox coordinate
const medianToViewBox = (mx: number, my: number, scale: number): { x: number; y: number } => ({
	x: mx * scale,
	y: (900 - my) * scale,
});

// Build array of median trail points for a character
const buildMedianPoints = (medians: number[][][], scale: number, charOffset: number): { x: number; y: number }[] => {
	const pts: { x: number; y: number }[] = [];
	medians.forEach((stroke) => {
		stroke.forEach(([mx, my]) => {
			const vb = medianToViewBox(mx, my, scale);
			pts.push({ x: charOffset + vb.x, y: vb.y });
		});
	});
	return pts;
};

// Core component for drawing text using median-point mask reveal (no per-stroke SVG paths)
const SketchTextWithHand: React.FC<{
	text: string;
	x: number;
	y: number;
	fontSize?: number;
	color?: string;
	startFrame: number;
	duration?: number;
	isEnglish?: boolean;
}> = ({ text, x, y, fontSize = 28, color = '#2c3e50', startFrame, duration = 1, isEnglish = false }) => {
	const frame = useCurrentFrame();
	const mmhReady = React.useContext(MmhContext);
	const charMedians = React.useMemo(() => {
		if (!mmhReady) return null;
		return text.split('').map((char) => getMedians(char) ?? null);
	}, [text, mmhReady]);

	const textFrame = frame - startFrame;
	if (textFrame < 0) return null;

	if (!charMedians || charMedians.every((m) => m === null)) {
		// Fallback: simple char-by-char reveal
		const chars = text.split('');
		const charsToShow = duration <= 1 ? chars.length : Math.min(chars.length, Math.ceil(((frame - startFrame) / duration) * chars.length));
		return (
			<div
				style={{
					position: 'absolute',
					left: x,
					top: y,
					fontFamily: isEnglish ? '"Segoe Print", "Comic Sans MS", cursive' : `"${FONT_FAMILY}", "Microsoft YaHei", "PingFang SC", sans-serif`,
					fontSize: `${fontSize}px`,
					color,
					letterSpacing: '0.05em',
					filter: 'url(#handdrawn-sketch)',
					fontWeight: '600',
				}}
			>
				{chars.slice(0, charsToShow).map((char, i) => (
					<span
						key={i}
						style={{
							display: 'inline-block',
							transform: `translate(${Math.round(pseudoRandom(startFrame + i * 7) * 1.5)}px, ${Math.round(
								pseudoRandom(startFrame + i * 13) * 1.5
							)}px) rotate(${Math.round(pseudoRandom(startFrame + i * 19) * 2) - 1}deg)`,
						}}
					>
						{char}
					</span>
				))}
			</div>
		);
	}

	// Median-based reveal
	const scale = fontSize / 1024;
	const CHAR_GAP = 8; // Adjusted for tighter spacing
	const CHAR_STEP = fontSize + CHAR_GAP;
	const chars = text.split('');
	const FRAMES_PER_CHAR = Math.floor(duration / chars.length);

	const curIdx = Math.min(Math.floor(textFrame / FRAMES_PER_CHAR), chars.length - 1);
	const charProg = Math.min(1, (textFrame - curIdx * FRAMES_PER_CHAR) / FRAMES_PER_CHAR);

	let trailPoints: { x: number; y: number }[] = [];

	const md = charMedians[curIdx];
	if (md) {
		const pts = buildMedianPoints(md, scale, curIdx * CHAR_STEP);
		const cutIdx = Math.floor(charProg * pts.length);
		trailPoints = pts.slice(0, Math.max(1, cutIdx));
	}

	const lastPt = trailPoints.length > 0 ? trailPoints[trailPoints.length - 1] : null;
	const penX = lastPt ? x + lastPt.x : x;
	const penY = lastPt ? y + lastPt.y : y + fontSize * 0.5;

	const showPen = textFrame < duration - 1 && charProg < 1;
	const svgW = CHAR_STEP * chars.length;

	return (
		<>
			<svg width={svgW} height={fontSize}
				viewBox={`0 0 ${svgW} ${fontSize}`}
				style={{ position: 'absolute', left: x, top: y }}>
				<defs>
					<mask id={`wmask-${startFrame}`}>
						<rect width="100%" height="100%" fill="black" />
						{trailPoints.length > 0 && (
							<circle cx={trailPoints[0].x} cy={trailPoints[0].y}
								r={fontSize * 0.45} fill="white" />
						)}
						{trailPoints.map((pt, i) => (
							<circle key={i} cx={pt.x} cy={pt.y}
								r={fontSize * 0.35} fill="white" />
						))}
					</mask>
				</defs>
				{chars.map((char, idx) => {
					if (idx > curIdx) return null;
					return (
						<text key={idx} x={idx * CHAR_STEP} y={fontSize}
							fontFamily={`"${FONT_FAMILY}"`} fontSize={fontSize} fill={color}
							mask={idx === curIdx ? `url(#wmask-${startFrame})` : undefined}>
							{char}
						</text>
					);
				})}
			</svg>
			{showPen && (
				<div style={{ position: 'absolute', left: penX, top: penY, zIndex: 999, pointerEvents: 'none' }}>
					<img src={staticFile('pen-transparent.png')} alt="hand"
						style={{ width: 120, height: 96, transformOrigin: '36px 32px',
							transform: 'translate(-36px, -32px) rotate(-10deg)',
							filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.15))' }}
					/>
				</div>
			)}
		</>
	);
};

// Layout generators for hand-drawn rectangular cards and borders
const genRoughRectPath = (x: number, y: number, w: number, h: number): string => {
	return `M ${x},${y} C ${x + w * 0.3},${y - 2} ${x + w * 0.7},${y + 3} ${x + w},${y} C ${x + w + 3},${y + h * 0.3} ${
		x + w - 2
	},${y + h * 0.7} ${x + w},${y + h} C ${x + w * 0.7},${y + h + 2} ${x + w * 0.3},${y + h - 3} ${x},${y + h} C ${
		x - 2
	},${y + h * 0.7} ${x + 1},${y + h * 0.3} ${x},${y}`;
};

// RED Cross draw helper (M1... L1... M2... L2...)
const genCrossPath = (cx: number, cy: number, size: number): string => {
	const x = cx - size / 2;
	const y = cy - size / 2;
	return `M ${x},${y} L ${x + size},${y + size} M ${x + size},${y} L ${x},${y + size}`;
};

// GREEN Check draw helper
const genCheckPath = (cx: number, cy: number, size: number): string => {
	const x = cx - size * 0.5;
	const y = cy + size * 0.1;
	return `M ${x},${y} L ${x + size * 0.35},${y + size * 0.35} L ${x + size},${y - size * 0.55}`;
};

// Emphasis Circle draw helper
const genCirclePath = (cx: number, cy: number, r: number): string => {
	return `M ${cx - r},${cy} C ${cx - r},${cy - r * 1.15} ${cx + r},${cy - r * 1.15} ${cx + r},${cy} C ${cx + r},${
		cy + r * 1.15
	} ${cx - r * 0.85},${cy + r * 1.15} ${cx - r},${cy + r * 0.15}`;
};

// Arrow pointing downwards
const PATH_DOWN_ARROW = 'M 960,650 Q 960,780 960,820 M 940,800 L 960,820 L 980,800';

// ─── Programmatic timeline logic to strictly follow single-element drawing ───
let currentFrame = 15;
const addStep = (duration: number) => {
	const start = currentFrame;
	currentFrame += duration;
	return { start, duration };
};

// --- Page 1 steps ---
const p1Title = addStep(25);
const p1Text1 = addStep(18);
const p1Text2 = addStep(26);
const p1Text3 = addStep(26);
const p1Text4 = addStep(22);
const p1EmphasisCircle = addStep(18);
const p1Arrow = addStep(15);
const p1Hold = 20;
const p1EndFrame = currentFrame + p1Hold;
currentFrame += p1Hold; // frame 185

// Scroll to Page 2 (30 frames transition)
const scroll1Start = p1EndFrame;
const scroll1End = scroll1Start + 30;
currentFrame = scroll1End; // frame 215

// --- Page 2 steps (Horizonal overview of candidates) ---
const p2Title = addStep(25);
const p2Intro = addStep(30);

// Set up 5 horizontal cards
const cardWidth = 280;
const cardHeight = 440;
const cardGap = 45;
const cardStartX = (1920 - (5 * cardWidth + 4 * cardGap)) / 2; // ~170px
const cardY = 380;

const p2Cards = Array.from({ length: 5 }, (_, i) => {
	const borderStep = addStep(15);
	const textStep = addStep(14);
	return { borderStep, textStep };
});

const p2Hold = 25;
const p2EndFrame = currentFrame + p2Hold;
currentFrame += p2Hold; // frame 435

// Scroll to Page 3 (30 frames transition)
const scroll2Start = p2EndFrame;
const scroll2End = scroll2Start + 30;
currentFrame = scroll2End; // frame 465

// --- Page 3 steps (2x2 vetting cells) ---
// Cell 1: Africa & West Asia
const p3Cell1Box = addStep(15);
const p3Cell1Title = addStep(14);
const p3Cell1Desc = addStep(22);
const p3Cell1Cross = addStep(15);

// Cell 2: Eastern Europe
const p3Cell2Box = addStep(15);
const p3Cell2Title = addStep(14);
const p3Cell2Desc = addStep(24);
const p3Cell2Cross = addStep(15);

// Cell 3: Americas
const p3Cell3Box = addStep(15);
const p3Cell3Title = addStep(14);
const p3Cell3Desc = addStep(26);
const p3Cell3Cross = addStep(15);

// Cell 4: South Asia & Southeast Asia ⭐ (The Chosen One)
const p3Cell4Box = addStep(20);
const p3Cell4Title = addStep(16);
const p3Cell4Desc = addStep(22);
const p3Cell4Check = addStep(16);
const p3Cell4Stars = addStep(16);

// Final hold
const p3Hold = 60;
export const TOTAL_FRAMES = currentFrame + p3Hold;

export const SupplyChainWhiteboard: React.FC = () => {
	const frame = useCurrentFrame();
	const [mmhReady, setMmhReady] = useState(false);
	useEffect(() => {
		const handle = delayRender();
		preloadStrokeData().then(() => { setMmhReady(true); continueRender(handle); });
	}, []);

	// Calculate scrolling translation based on active frames
	const scrollY = interpolate(
		frame,
		[scroll1Start, scroll1End, scroll2Start, scroll2End],
		[0, PAGE2_OFFSET, PAGE2_OFFSET, PAGE3_OFFSET],
		{
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
			easing: Easing.bezier(0.35, 0, 0.2, 1),
		}
	);

	return (
		<MmhContext.Provider value={mmhReady}>
		<AbsoluteFill style={{ backgroundColor: '#f9f6f0', overflow: 'hidden' }}>
			{/* Inject local font rules & SVG filters */}
			<GlobalFonts />
			<SketchFilter />

			{/* Beautiful paper texture base layer */}
			<PaperTexture />

			{/* Main scroll container */}
			<div style={{ transform: `translateY(-${scrollY}px)`, width: '100%', height: '100%' }}>
				
				{/* ═══════════════════════════════════════════════════════════════════════ */}
				{/* PAGE 1: Core Question Setup                                           */}
				{/* ═══════════════════════════════════════════════════════════════════════ */}
				<div style={{ position: 'absolute', top: 0, left: 0, width: 1920, height: 1080 }}>
					{/* SVG Layout for Page 1 Hand-Drawn Borders & Lines */}
					<svg width={1920} height={1080} style={{ position: 'absolute', overflow: 'visible' }}>
						{/* Title underline */}
						<SketchPath
							path={textUnderline(150, 80, '中国替代，究竟能加谁？', 56)}
							startFrame={p1Title.start}
							duration={p1Title.duration}
							stroke="#2c3e50"
							strokeWidth={5}
						/>
						{/* Red emphasis circle around "究竟可以加谁" */}
						<SketchPath
							path={genCirclePath(680, 500, 160)}
							startFrame={p1EmphasisCircle.start}
							duration={p1EmphasisCircle.duration}
							stroke="#e74c3c"
							strokeWidth={4.5}
						/>
						{/* Arrow pointing downward indicating scrolling */}
						<SketchPath
							path={PATH_DOWN_ARROW}
							startFrame={p1Arrow.start}
							duration={p1Arrow.duration}
							stroke="#7f8c8d"
							strokeWidth={4.5}
						/>
					</svg>

					{/* Title Text */}
					<SketchTextWithHand
						text="中国替代，究竟能加谁？"
						x={150}
						y={80}
						fontSize={56}
						color="#2c3e50"
						startFrame={p1Title.start}
						duration={p1Title.duration}
					/>

					{/* Context & Exposition writing */}
					<SketchTextWithHand
						text="让我们从头梳理整个思路："
						x={150}
						y={240}
						fontSize={32}
						color="#34495e"
						startFrame={p1Text1.start}
						duration={p1Text1.duration}
					/>
					<SketchTextWithHand
						text="假设现在拆解中国供应链轻而易举，"
						x={150}
						y={320}
						fontSize={30}
						color="#34495e"
						startFrame={p1Text2.start}
						duration={p1Text2.duration}
					/>
					<SketchTextWithHand
						text="那么很多人所讲的「中国替代」、"
						x={150}
						y={400}
						fontSize={30}
						color="#34495e"
						startFrame={p1Text3.start}
						duration={p1Text3.duration}
					/>
					<SketchTextWithHand
						text="「中国加1」究竟可以加谁？"
						x={150}
						y={480}
						fontSize={32}
						color="#e74c3c"
						startFrame={p1Text4.start}
						duration={p1Text4.duration}
					/>

					{/* Hands mapping for Page 1 custom path animations */}
					<SketchHand path={genCirclePath(680, 500, 160)} startFrame={p1EmphasisCircle.start} duration={p1EmphasisCircle.duration} />
					<SketchHand path={PATH_DOWN_ARROW} startFrame={p1Arrow.start} duration={p1Arrow.duration} />
				</div>

				{/* ═══════════════════════════════════════════════════════════════════════ */}
				{/* PAGE 2: Overview of 5 Candidates                                      */}
				{/* ═══════════════════════════════════════════════════════════════════════ */}
				<div style={{ position: 'absolute', top: PAGE2_OFFSET, left: 0, width: 1920, height: 1080 }}>
					<svg width={1920} height={1080} style={{ position: 'absolute', overflow: 'visible' }}>
						{/* Title underline */}
						<SketchPath
							path={textUnderline(150, 60, '理论上的五个替代候选区', 44)}
							startFrame={p2Title.start}
							duration={p2Title.duration}
							stroke="#2c3e50"
							strokeWidth={4.5}
						/>

						{/* Five horizontal candidate card outlines */}
						{p2Cards.map((card, i) => {
							const cx = cardStartX + i * (cardWidth + cardGap);
							const borderPath = genRoughRectPath(cx, cardY, cardWidth, cardHeight);
							const isChosen = i === 3; // index 3 is South Asia / Southeast Asia
							return (
								<g key={i}>
									<SketchPath
										path={borderPath}
										startFrame={card.borderStep.start}
										duration={card.borderStep.duration}
										stroke={isChosen ? '#f1c40f' : '#7f8c8d'}
										strokeWidth={isChosen ? 4.5 : 3.5}
										fill={isChosen ? 'rgba(241, 196, 15, 0.05)' : 'none'}
									/>
								</g>
							);
						})}
					</svg>

					{/* Page 2 Title Text */}
					<SketchTextWithHand
						text="理论上的五个替代候选区"
						x={150}
						y={60}
						fontSize={44}
						color="#2c3e50"
						startFrame={p2Title.start}
						duration={p2Title.duration}
					/>

					{/* Page 2 Intro line */}
					<SketchTextWithHand
						text="当我们翻开世界地图，真正在理论上有替代可能性的只有这五个版块："
						x={150}
						y={180}
						fontSize={28}
						color="#34495e"
						startFrame={p2Intro.start}
						duration={p2Intro.duration}
					/>

					{/* Page 2 Candidate Card Contents */}
					{[
						{ title: 'A. 非洲地区', desc: '劳动力巨大 / 局势复杂' },
						{ title: 'B. 东欧版块', desc: '靠近老牌西欧 / GDP不低' },
						{ title: 'C. 西亚地区', desc: '资源丰沛 / 地缘动荡' },
						{ title: 'D. 南亚东南亚', desc: '⭐ 备受瞩目 / 人口红利', color: '#e67e22' },
						{ title: 'E. 美洲南美', desc: '矿产富庶 / 打螺丝未知数' },
					].map((card, i) => {
						const cx = cardStartX + i * (cardWidth + cardGap);
						const borderPath = genRoughRectPath(cx, cardY, cardWidth, cardHeight);
						const cardSteps = p2Cards[i];

						return (
							<React.Fragment key={i}>
								{/* Draw hand for card border */}
								<SketchHand path={borderPath} startFrame={cardSteps.borderStep.start} duration={cardSteps.borderStep.duration} />

								{/* Write Text on Card */}
								<SketchTextWithHand
									text={card.title}
									x={cx + 30}
									y={cardY + 50}
									fontSize={24}
									color={card.color || '#2c3e50'}
									startFrame={cardSteps.textStep.start}
									duration={cardSteps.textStep.duration}
								/>
								
								{/* Write description / labels inside cards */}
								<div style={{ position: 'absolute', left: cx + 30, top: cardY + 120 }}>
									<SketchTextWithHand
										text={card.desc}
										x={0}
										y={0}
										fontSize={18}
										color="#7f8c8d"
										startFrame={cardSteps.textStep.start + 5}
										duration={cardSteps.textStep.duration}
									/>
								</div>
							</React.Fragment>
						);
					})}
				</div>

				{/* ═══════════════════════════════════════════════════════════════════════ */}
				{/* PAGE 3: Humorous Vetting and Final Choice                             */}
				{/* ═══════════════════════════════════════════════════════════════════════ */}
				<div style={{ position: 'absolute', top: PAGE3_OFFSET, left: 0, width: 1920, height: 1080 }}>
					<svg width={1920} height={1080} style={{ position: 'absolute', overflow: 'visible' }}>
						{/* 4 Vetting grid boxes layout */}
						{/* Cell 1: Africa & West Asia */}
						<SketchPath
							path={genRoughRectPath(150, 100, 760, 380)}
							startFrame={p3Cell1Box.start}
							duration={p3Cell1Box.duration}
							stroke="#7f8c8d"
							strokeWidth={3}
						/>
						{/* Huge Red cross on Box 1 */}
						<SketchPath
							path={genCrossPath(530, 290, 220)}
							startFrame={p3Cell1Cross.start}
							duration={p3Cell1Cross.duration}
							stroke="#e74c3c"
							strokeWidth={8}
							noFilter
						/>

						{/* Cell 2: Eastern Europe */}
						<SketchPath
							path={genRoughRectPath(1010, 100, 760, 380)}
							startFrame={p3Cell2Box.start}
							duration={p3Cell2Box.duration}
							stroke="#7f8c8d"
							strokeWidth={3}
						/>
						{/* Huge Red cross on Box 2 */}
						<SketchPath
							path={genCrossPath(1390, 290, 220)}
							startFrame={p3Cell2Cross.start}
							duration={p3Cell2Cross.duration}
							stroke="#e74c3c"
							strokeWidth={8}
							noFilter
						/>

						{/* Cell 3: Americas */}
						<SketchPath
							path={genRoughRectPath(150, 540, 760, 380)}
							startFrame={p3Cell3Box.start}
							duration={p3Cell3Box.duration}
							stroke="#7f8c8d"
							strokeWidth={3}
						/>
						{/* Screwdriver / Screw rough icon path */}
						<SketchPath
							path="M 680,680 L 720,720 M 675,695 L 705,725 M 715,685 L 685,715"
							startFrame={p3Cell3Cross.start - 8}
							duration={8}
							stroke="#7f8c8d"
							strokeWidth={2}
						/>
						{/* Huge Red cross on Box 3 */}
						<SketchPath
							path={genCrossPath(530, 730, 220)}
							startFrame={p3Cell3Cross.start}
							duration={p3Cell3Cross.duration}
							stroke="#e74c3c"
							strokeWidth={8}
							noFilter
						/>

						{/* Cell 4: South Asia & Southeast Asia ⭐ (The Chosen One) */}
						<SketchPath
							path={genRoughRectPath(1010, 540, 760, 380)}
							startFrame={p3Cell4Box.start}
							duration={p3Cell4Box.duration}
							stroke="#2ecc71"
							strokeWidth={4.5}
							fill="rgba(46, 204, 113, 0.05)"
						/>
						{/* Big Green Check ✔ */}
						<SketchPath
							path={genCheckPath(1390, 730, 200)}
							startFrame={p3Cell4Check.start}
							duration={p3Cell4Check.duration}
							stroke="#2ecc71"
							strokeWidth={8}
							noFilter
						/>

						{/* Sparkling stars around the green check mark */}
						<SketchPath
							path="M 1250,650 L 1260,670 L 1280,675 L 1260,690 L 1250,710 L 1240,690 L 1220,675 L 1240,670 Z"
							startFrame={p3Cell4Stars.start}
							duration={p3Cell4Stars.duration}
							stroke="#f1c40f"
							strokeWidth={2.5}
							fill="#f1c40f22"
						/>
						<SketchPath
							path="M 1520,760 L 1525,775 L 1540,780 L 1525,790 L 1520,805 L 1515,790 L 1500,780 L 1515,775 Z"
							startFrame={p3Cell4Stars.start + 5}
							duration={p3Cell4Stars.duration - 5}
							stroke="#f1c40f"
							strokeWidth={2.5}
							fill="#f1c40f22"
						/>
					</svg>

					{/* ── Cell 1 Renderings ── */}
					<SketchHand path={genRoughRectPath(150, 100, 760, 380)} startFrame={p3Cell1Box.start} duration={p3Cell1Box.duration} />
					<SketchTextWithHand
						text="1. 非洲和西亚"
						x={180}
						y={130}
						fontSize={32}
						color="#2c3e50"
						startFrame={p3Cell1Title.start}
						duration={p3Cell1Title.duration}
					/>
					<div style={{ position: 'absolute', left: 180, top: 220 }}>
						<SketchTextWithHand
							text="几乎不用考虑。"
							x={0}
							y={0}
							fontSize={24}
							color="#7f8c8d"
							startFrame={p3Cell1Desc.start}
							duration={p3Cell1Desc.duration}
						/>
						<SketchTextWithHand
							text="工业配套匮乏，地缘局势莫测。"
							x={0}
							y={45}
							fontSize={22}
							color="#95a5a6"
							startFrame={p3Cell1Desc.start + 8}
							duration={p3Cell1Desc.duration}
						/>
					</div>
					<SketchHand path={genCrossPath(530, 290, 220)} startFrame={p3Cell1Cross.start} duration={p3Cell1Cross.duration} />

					{/* ── Cell 2 Renderings ── */}
					<SketchHand path={genRoughRectPath(1010, 100, 760, 380)} startFrame={p3Cell2Box.start} duration={p3Cell2Box.duration} />
					<SketchTextWithHand
						text="2. 东欧地区"
						x={1040}
						y={130}
						fontSize={32}
						color="#2c3e50"
						startFrame={p3Cell2Title.start}
						duration={p3Cell2Title.duration}
					/>
					<div style={{ position: 'absolute', left: 1040, top: 220 }}>
						<SketchTextWithHand
							text="属于典型的「没西欧命得西欧病」"
							x={0}
							y={0}
							fontSize={24}
							color="#c0392b"
							startFrame={p3Cell2Desc.start}
							duration={p3Cell2Desc.duration}
						/>
						<SketchTextWithHand
							text="福利要求高，更何况GDP也不低，也pass。"
							x={0}
							y={45}
							fontSize={22}
							color="#7f8c8d"
							startFrame={p3Cell2Desc.start + 10}
							duration={p3Cell2Desc.duration}
						/>
					</div>
					<SketchHand path={genCrossPath(1390, 290, 220)} startFrame={p3Cell2Cross.start} duration={p3Cell2Cross.duration} />

					{/* ── Cell 3 Renderings ── */}
					<SketchHand path={genRoughRectPath(150, 540, 760, 380)} startFrame={p3Cell3Box.start} duration={p3Cell3Box.duration} />
					<SketchTextWithHand
						text="3. 美洲 (特别是南美)"
						x={180}
						y={570}
						fontSize={32}
						color="#2c3e50"
						startFrame={p3Cell3Title.start}
						duration={p3Cell3Title.duration}
					/>
					<div style={{ position: 'absolute', left: 180, top: 660 }}>
						<SketchTextWithHand
							text="南美大区优秀的匹配机制，"
							x={0}
							y={0}
							fontSize={24}
							color="#c0392b"
							startFrame={p3Cell3Desc.start}
							duration={p3Cell3Desc.duration}
						/>
						<SketchTextWithHand
							text="不可能让「打螺丝」在这片土地上大规模存活。"
							x={0}
							y={45}
							fontSize={22}
							color="#7f8c8d"
							startFrame={p3Cell3Desc.start + 10}
							duration={p3Cell3Desc.duration}
						/>
					</div>
					<SketchHand path={genCrossPath(530, 730, 220)} startFrame={p3Cell3Cross.start} duration={p3Cell3Cross.duration} />

					{/* ── Cell 4 Renderings ── */}
					<SketchHand path={genRoughRectPath(1010, 540, 760, 380)} startFrame={p3Cell4Box.start} duration={p3Cell4Box.duration} />
					<SketchTextWithHand
						text="4. 南亚 & 东南亚 ⭐"
						x={1040}
						y={570}
						fontSize={34}
						color="#27ae60"
						startFrame={p3Cell4Title.start}
						duration={p3Cell4Title.duration}
					/>
					<div style={{ position: 'absolute', left: 1040, top: 660 }}>
						<SketchTextWithHand
							text="理论与现实交织的可行解。"
							x={0}
							y={0}
							fontSize={25}
							color="#27ae60"
							startFrame={p3Cell4Desc.start}
							duration={p3Cell4Desc.duration}
						/>
						<SketchTextWithHand
							text="具有成熟的供应链承接潜力！"
							x={0}
							y={45}
							fontSize={22}
							color="#2ecc71"
							startFrame={p3Cell4Desc.start + 8}
							duration={p3Cell4Desc.duration}
						/>
					</div>
					<SketchHand path={genCheckPath(1390, 730, 200)} startFrame={p3Cell4Check.start} duration={p3Cell4Check.duration} />

					{/* Hands/Pens for secondary icons on Page 3 */}
					<SketchHand path="M 1250,650 L 1260,670 L 1280,675 L 1260,690 L 1250,710" startFrame={p3Cell4Stars.start} duration={p3Cell4Stars.duration} />
				</div>

			</div>

			{/* 音效：红笔圈出「究竟可以加谁」强调圈注 */}
			<音效 文件="01转场/whoosh-03.wav" 帧={132} 音量={0.25} />
			{/* 音效：白板整页向下滚动，翻到候选区页 */}
			<音效 文件="08纸张/paper-slide.wav" 帧={185} 音量={0.35} />
			{/* 音效：白板再次下滚，进入筛选定论页 */}
			<音效 文件="08纸张/paper-slide.wav" 帧={440} 音量={0.35} />
			{/* 音效：第一个大红叉划下（非洲西亚被pass） */}
			<音效 文件="02冲击/impact-03.wav" 帧={521} 音量={0.55} />
			{/* 音效：第二个大红叉划下（东欧被pass） */}
			<音效 文件="02冲击/impact-03.wav" 帧={589} 音量={0.55} />
			{/* 音效：第三个大红叉划下（美洲被pass） */}
			<音效 文件="02冲击/impact-03.wav" 帧={659} 音量={0.55} />
			{/* 音效：绿色大对勾画出（南亚东南亚当选） */}
			<音效 文件="11魔法/chime-01.wav" 帧={732} 音量={0.4} />
			{/* 音效：对勾旁星星点缀闪现 */}
			<音效 文件="11魔法/sparkle.wav" 帧={748} 音量={0.3} />
		</AbsoluteFill>
		</MmhContext.Provider>
	);
};
