import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, spring, Easing, Audio, Sequence, staticFile } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { 本地字体 } from "../../../字体/本地字体";

const handFont = 本地字体('Ma Shan Zheng', 'fonts/MaShanZheng-Regular.ttf');

// 音效辅助：在指定全局帧播放音效库中的文件（不动动画逻辑）
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
	<Sequence from={帧} durationInFrames={90} layout="none">
		<Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
	</Sequence>
);

// ══════════════════════════════════════════════════
//  类型
// ══════════════════════════════════════════════════

interface PathDef {
	d: string; stroke?: string; strokeWidth?: number; fill?: string;
}

interface ColumnDef {
	label: string; percent?: string; value?: number; color: string;
	iconPaths?: PathDef[]; subtext?: string;
}

interface ArrowDef {
	path: string; color?: string; strokeWidth?: number; delay: number; duration?: number;
}

interface CircleDef {
	x: number; y: number; rx?: number; ry?: number; color?: string; delay: number;
}

interface CalloutDef {
	x: number; y: number; text: string; color?: string;
	fontSize?: number; delay: number; duration?: number; type?: 'speech' | 'cloud' | 'box';
}

interface UnderlineDef {
	x: number; y: number; width?: number; color?: string; delay: number;
}

interface StarDef {
	x: number; y: number; size?: number; color?: string; delay: number;
}

interface KnowledgeSceneConfig {
	title: string; columns: ColumnDef[]; conclusion?: string; subConclusion?: string;
	frameTotal?: number; background?: string;
	arrows?: ArrowDef[]; circles?: CircleDef[]; callouts?: CalloutDef[];
	underlines?: UnderlineDef[]; stars?: StarDef[];
	showPaper?: boolean; showHandDrawn?: boolean;
}

// ══════════════════════════════════════════════════
//  静态滤镜
// ══════════════════════════════════════════════════

const filterSvg = (
	<svg style={{ position: 'absolute', width: 0, height: 0 }}>
		<defs>
			<filter id="gdp-handdrawn">
				<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" result="noise" />
				<feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
			</filter>
		</defs>
	</svg>
);

// ══════════════════════════════════════════════════
//  纸张纹理
// ══════════════════════════════════════════════════

const ComicPaperTexture: React.FC = () => (
	<svg style={{ position: 'absolute', width: '100%', height: '100%' }} pointerEvents="none">
		<defs>
			<filter id="gdp-paper-texture">
				<feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="4" result="noise" />
				<feDiffuseLighting in="noise" lightingColor="#fff" surfaceScale="1.5">
					<feDistantLight azimuth="50" elevation="65" />
				</feDiffuseLighting>
			</filter>
		</defs>
		<rect width="100%" height="100%" filter="url(#gdp-paper-texture)" opacity="0.8" />
	</svg>
);

// ══════════════════════════════════════════════════
//  路径动画
// ══════════════════════════════════════════════════

const SVG_PATH_LEN = 400;

const SvgPathDraw: React.FC<{
	paths: PathDef[]; w: number; h: number; vb?: string;
	duration: number; delay: number; stagger: number;
	defStroke: string; defW: number;
}> = ({ paths, w, h, vb, duration, delay, stagger, defStroke, defW }) => {
	const frame = useCurrentFrame();
	const viewBox = vb ?? `0 0 ${w} ${h}`;
	return (
		<svg width={w} height={h} viewBox={viewBox} style={{ overflow: 'visible', filter: 'url(#gdp-handdrawn)' }}>
			{paths.map((p, i) => {
				const start = delay + i * stagger;
				const rel = Math.max(0, frame - start);
				const progress = interpolate(rel, [0, duration], [0, 1], {
					extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
					easing: Easing.bezier(0.16, 1, 0.3, 1),
				});
				const offset = SVG_PATH_LEN * (1 - progress);
				const fillOp = interpolate(rel, [duration, duration + 10], [0, 1], {
					extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
				});
				return (
					<path key={i} d={p.d} pathLength={SVG_PATH_LEN}
						fill={p.fill || 'transparent'} fillOpacity={p.fill ? fillOp : 0}
						stroke={p.stroke || defStroke} strokeWidth={p.strokeWidth || defW}
						strokeLinecap="round" strokeLinejoin="round"
						strokeDasharray={SVG_PATH_LEN} strokeDashoffset={offset} />
				);
			})}
		</svg>
	);
};

const SingleSvgDraw: React.FC<{
	path: string; duration?: number; delay?: number;
	stroke?: string; strokeWidth?: number;
}> = ({ path, duration = 25, delay = 0, stroke = '#1a1a1a', strokeWidth = 5 }) => {
	const frame = useCurrentFrame();
	const rel = Math.max(0, frame - delay);
	const pathLength = React.useMemo(() => {
		try { return new svgPathProperties(path).getTotalLength(); }
		catch { return 1200; }
	}, [path]);
	const progress = interpolate(rel, [0, duration], [0, 1], {
		extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1),
	});
	if (frame < delay) return null;
	return (
		<svg width="1920" height="1080" style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible', filter: 'url(#gdp-handdrawn)' }} pointerEvents="none">
			<path d={path} fill="none" stroke={stroke} strokeWidth={strokeWidth}
				strokeLinecap="round" strokeLinejoin="round"
				strokeDasharray={pathLength} strokeDashoffset={pathLength * (1 - progress)} />
		</svg>
	);
};

// ══════════════════════════════════════════════════
//  高亮圆圈 / 气泡 / 星星
// ══════════════════════════════════════════════════

const SketchEllipse: React.FC<{
	x: number; y: number; rx?: number; ry?: number; color?: string; delay: number;
}> = ({ x, y, rx = 120, ry = 60, color = '#e74c3c', delay }) => {
	const frame = useCurrentFrame();
	const rel = Math.max(0, frame - delay);
	const progress = interpolate(rel, [0, 20], [0, 1], {
		extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1),
	});
	if (frame < delay) return null;
	return (
		<svg width="1920" height="1080" style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
			<ellipse cx={x} cy={y} rx={rx * progress} ry={ry * progress}
				fill="none" stroke={color} strokeWidth={4} strokeLinecap="round"
				filter="url(#gdp-handdrawn)" />
			{rel > 5 && (
				<ellipse cx={x + 3} cy={y - 2}
					rx={rx * 0.98 * interpolate(rel - 5, [0, 15], [0, 1], { extrapolateRight: 'clamp' })}
					ry={ry * 0.95 * interpolate(rel - 5, [0, 15], [0, 1], { extrapolateRight: 'clamp' })}
					fill="none" stroke={color} strokeWidth={2.5} opacity={0.7} strokeLinecap="round"
					filter="url(#gdp-handdrawn)" />
			)}
		</svg>
	);
};

const CalloutBox: React.FC<{
	x: number; y: number; text: string; color?: string;
	fontSize?: number; delay: number;
}> = ({ x, y, text, color = '#2c3e50', fontSize = 22, delay }) => {
	const frame = useCurrentFrame();
	const rel = Math.max(0, frame - delay);
	const opacity = interpolate(rel, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
	const scale = spring({ frame: rel, fps: 30, config: { damping: 12, mass: 0.8 } });
	if (frame < delay) return null;
	return (
		<div style={{
			position: 'absolute', left: x, top: y, opacity, zIndex: 10,
			transform: `scale(${scale})`, transformOrigin: 'bottom center',
		}}>
			<div style={{
				position: 'relative', background: '#fff', color: '#1a1a1a',
				padding: '12px 24px', borderRadius: 20, border: `4px solid ${color}`,
				fontSize, fontWeight: 900, fontFamily: handFont, whiteSpace: 'nowrap',
				boxShadow: '6px 6px 0px rgba(0,0,0,0.15)',
			}}>
				{text}
				<div style={{ position: 'absolute', bottom: -16, left: 30, width: 0, height: 0, borderStyle: 'solid', borderWidth: '16px 14px 0 14px', borderColor: `${color} transparent transparent transparent` }} />
				<div style={{ position: 'absolute', bottom: -10, left: 32, width: 0, height: 0, borderStyle: 'solid', borderWidth: '13px 12px 0 12px', borderColor: `#fff transparent transparent transparent` }} />
			</div>
		</div>
	);
};

const StarBurst: React.FC<{
	x: number; y: number; size?: number; color?: string; delay: number;
}> = ({ x, y, size = 70, color = '#f1c40f', delay }) => {
	const frame = useCurrentFrame();
	const rel = Math.max(0, frame - delay);
	const s = spring({ frame: rel, fps: 30, config: { damping: 9 } });
	if (frame < delay) return null;
	const outer = size * s, inner = outer * 0.5;
	const pts = Array.from({ length: 20 }, (_, i) => {
		const a = (i * Math.PI) / 10 - Math.PI / 2;
		const r = i % 2 === 0 ? outer : inner;
		return `${Math.cos(a) * r + size},${Math.sin(a) * r + size}`;
	}).join(' L ');
	return (
		<svg width="1920" height="1080" style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
			<polygon points={pts} fill={color} stroke="#1a1a1a" strokeWidth={4}
				transform={`translate(${x - size}, ${y - size})`}
				filter="url(#gdp-handdrawn)" />
		</svg>
	);
};

// ══════════════════════════════════════════════════
//  主场景
// ══════════════════════════════════════════════════

const KnowledgeScene: React.FC<KnowledgeSceneConfig> = ({
	title, columns, conclusion, subConclusion, frameTotal: ft,
	background = '#f9f6f0', arrows = [], circles = [], callouts = [],
	underlines = [], stars = [], showPaper = true, showHandDrawn = true,
}) => {
	const frame = useCurrentFrame();
	const n = columns.length;
	const columnsStart = 45;
	const perColumn = 35;
	const frameTotal = ft ?? 150;

	const fade = (start: number, dur = 15) =>
		interpolate(Math.max(0, frame - start), [0, dur], [0, 1], {
			extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
		});

	const cardY = 280, cardH = 460, gap = 40;
	const totalWidth = 1400;
	const cardW = (totalWidth - gap * (n - 1)) / n;
	const startX = (1920 - totalWidth) / 2;

	return (
		<AbsoluteFill style={{ backgroundColor: background, opacity: fade(0, 15), overflow: 'hidden' }}>
			{filterSvg}
			{showPaper && <ComicPaperTexture />}

			<div style={{ position: 'absolute', top: 60, left: 0, width: '100%', textAlign: 'center', opacity: fade(10) }}>
				<span style={{
					fontSize: 64, fontWeight: 900, color: '#1a1a1a', letterSpacing: '4px',
					background: '#fff', padding: '10px 40px', border: '5px solid #1a1a1a',
					boxShadow: '8px 8px 0px #1a1a1a', display: 'inline-block', transform: 'rotate(-1deg)',
				}}>
					{title}
				</span>
			</div>

			{columns.map((col, i) => {
				const x = startX + i * (cardW + gap);
				const cs = columnsStart + i * perColumn;
				const cardScale = spring({ frame: Math.max(0, frame - cs), fps: 30, config: { damping: 14, mass: 0.9 } });
				const val = col.value ?? 0;
				const maxFillH = cardH * 0.45;
				const currentFillH = interpolate(Math.max(0, frame - (cs + 15)), [0, 30], [0, (val / 60) * maxFillH], {
					extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1),
				});
				if (frame < cs) return null;
				return (
					<div key={col.label} style={{
						position: 'absolute', left: x, top: cardY, width: cardW, height: cardH,
						background: '#fff', border: '5px solid #1a1a1a',
						boxShadow: '8px 8px 0px #1a1a1a', borderRadius: 4,
						transform: `scale(${cardScale}) rotate(${(i - 1) * 0.8}deg)`,
						display: 'flex', flexDirection: 'column', alignItems: 'center',
						padding: '24px 16px', boxSizing: 'border-box',
					}}>
						{col.iconPaths && (
							<div style={{ width: 120, height: 120, marginBottom: 15, transform: 'scale(1.1)' }}>
								<SvgPathDraw paths={col.iconPaths} w={120} h={120} vb="0 0 200 200"
									duration={25} delay={cs + 5} stagger={4} defStroke="#1a1a1a" defW={4.5} />
							</div>
						)}
						<div style={{ fontSize: 34, fontWeight: 900, color: '#1a1a1a', marginBottom: 8, fontFamily: handFont }}>
							{col.label}
						</div>
						<div style={{ flex: 1, width: '70%', background: '#f0f0f0', border: '4px solid #1a1a1a', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', overflow: 'hidden' }}>
							<div style={{ width: '100%', height: currentFillH, background: col.color, borderTop: currentFillH > 0 ? '4px solid #1a1a1a' : 'none' }} />
						</div>
						{col.percent && (
							<div style={{ marginTop: 16, fontSize: 40, fontWeight: 900, color: col.color, textShadow: '2px 2px 0px #1a1a1a' }}>
								{col.percent}
							</div>
						)}
					</div>
				);
			})}

			{arrows.map((arr, i) => (
				<SingleSvgDraw key={`a-${i}`} path={arr.path}
					duration={arr.duration ?? 25} delay={arr.delay}
					stroke={arr.color ?? '#1a1a1a'} strokeWidth={arr.strokeWidth ?? 6} />
			))}
			{circles.map((c, i) => (
				<SketchEllipse key={`c-${i}`} x={c.x} y={c.y} rx={c.rx} ry={c.ry} color={c.color} delay={c.delay} />
			))}
			{stars.map((s, i) => (
				<StarBurst key={`s-${i}`} x={s.x} y={s.y} size={s.size} color={s.color} delay={s.delay} />
			))}
			{callouts.map((c, i) => (
				<CalloutBox key={`cb-${i}`} x={c.x} y={c.y} text={c.text} color={c.color} fontSize={c.fontSize} delay={c.delay} />
			))}
			{underlines.map((u, i) => (
				<SingleSvgDraw key={`u-${i}`}
					path={`M ${u.x},${u.y} L ${u.x + (u.width ?? 200)},${u.y}`}
					duration={15} delay={u.delay} stroke={u.color ?? '#e74c3c'} strokeWidth={5} />
			))}

			{conclusion && (
				<div style={{ position: 'absolute', bottom: 50, left: 0, width: '100%', textAlign: 'center', opacity: fade(frameTotal - 35) }}>
					<div style={{ fontSize: 34, fontWeight: 900, color: '#fff', background: '#1a1a1a', display: 'inline-block', padding: '8px 30px', borderRadius: 4, boxShadow: '4px 4px 0px #e74c3c' }}>
						{conclusion}
					</div>
					{subConclusion && (
						<div style={{ fontSize: 24, fontWeight: 800, color: '#2c3e50', marginTop: 10, fontFamily: handFont }}>
							{subConclusion}
						</div>
					)}
				</div>
			)}

			<div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.04, pointerEvents: 'none', backgroundImage: 'linear-gradient(#000 2px, transparent 2px), linear-gradient(90deg, #000 2px, transparent 2px)', backgroundSize: '40px 40px' }} />

			{/* 首张"消费"卡片 spring 弹入落位（columnsStart=45；后两张同类卡片不逐个配音） */}
			<音效 文件="02冲击/impact-01.wav" 帧={45} 音量={0.55} />
			{/* 手绘箭头从消费卡划出（SingleSvgDraw delay=70，划线） */}
			<音效 文件="01转场/whoosh-03.wav" 帧={70} 音量={0.25} />
			{/* "主驱动力！✨"对话气泡 spring 弹出（callout delay=100） */}
			<音效 文件="03弹跳/pop-02.wav" 帧={100} 音量={0.4} />
			{/* 黄色星星爆出点亮（StarBurst delay=120） */}
			<音效 文件="11魔法/sparkle.wav" 帧={120} 音量={0.3} />
		</AbsoluteFill>
	);
};

// ══════════════════════════════════════════════════
//  三驾马车配置
// ══════════════════════════════════════════════════

const SHOPPING_BAG: PathDef[] = [
	{ d: 'M 45,65 L 45,145 C 45,160 55,168 68,168 L 132,168 C 145,168 155,160 155,145 L 155,65 Z', strokeWidth: 4.5, fill: '#f1c40f' },
	{ d: 'M 65,65 C 65,35 135,35 135,65', strokeWidth: 4.5 }
];

const CHART_TREND: PathDef[] = [
	{ d: 'M 30,160 L 170,160', strokeWidth: 4.5 },
	{ d: 'M 40,160 L 40,40', strokeWidth: 4.5 },
	{ d: 'M 40,160 L 70,110 L 110,130 L 160,50', strokeWidth: 5, stroke: '#e67e22' },
	{ d: 'M 140,50 L 160,50 L 160,70', strokeWidth: 4.5, stroke: '#e67e22' }
];

const GLOBE_EXPORT: PathDef[] = [
	{ d: 'M 100,30 C 138,30 170,62 170,100 C 170,138 138,170 100,170 C 62,170 30,138 30,100 C 30,62 62,30 100,30 Z', strokeWidth: 4.5 },
	{ d: 'M 30,100 L 170,100', strokeWidth: 3.5 },
	{ d: 'M 100,30 C 120,60 120,140 100,170', strokeWidth: 3.5 },
	{ d: 'M 100,30 C 80,60 80,140 100,170', strokeWidth: 3.5 },
	{ d: 'M 130,60 L 165,40 M 165,40 L 145,40 M 165,40 L 165,60', stroke: '#27ae60', strokeWidth: 4.5 }
];

export const ThreeDrivers: React.FC = () => (
	<KnowledgeScene
		title="经济增长三驾马车"
		conclusion="三者共同构成国内生产总值（GDP）"
		subConclusion="消费是基础，投资是关键，净出口是补充"
		background="#fcfbf7"
		columns={[
			{ label: '消费', percent: '54%', value: 54, color: '#3498db', iconPaths: SHOPPING_BAG },
			{ label: '投资', percent: '43%', value: 43, color: '#e67e22', iconPaths: CHART_TREND },
			{ label: '净出口', percent: '3%', value: 3, color: '#27ae60', iconPaths: GLOBE_EXPORT },
		]}
		arrows={[{ path: 'M 480,320 C 580,220 780,220 900,310', color: '#1a1a1a', strokeWidth: 5, delay: 70 }]}
		circles={[{ x: 485, y: 685, rx: 80, ry: 45, color: '#e74c3c', delay: 85 }]}
		callouts={[{ x: 580, y: 150, text: '主驱动力！✨', color: '#1a1a1a', fontSize: 24, delay: 100 }]}
		stars={[{ x: 1430, y: 310, size: 45, color: '#f1c40f', delay: 120 }]}
	/>
);
