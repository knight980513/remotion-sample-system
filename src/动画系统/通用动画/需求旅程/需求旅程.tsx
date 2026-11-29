import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, spring, Easing, staticFile, Audio, Sequence } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { 本地字体 } from "../../../字体/本地字体";

const handFont = 本地字体('Ma Shan Zheng', 'fonts/MaShanZheng-Regular.ttf');

// 音效辅助组件：在指定帧播放音效库中的一条音效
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

interface PanelDef {
	title: string; desc: string; color: string;
	customDraw: (frame: number, startFrame: number) => React.ReactNode;
}

interface ComicConfig {
	mainTitle: string; panels: PanelDef[]; epilogue?: string;
}

// ══════════════════════════════════════════════════
//  滤镜 & 纹理
// ══════════════════════════════════════════════════

const filterSvg = (
	<svg style={{ position: 'absolute', width: 0, height: 0 }}>
		<defs>
			<filter id="comic-shake">
				<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise" />
				<feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
			</filter>
		</defs>
	</svg>
);

const ComicTexture: React.FC = () => (
	<svg style={{ position: 'absolute', width: '100%', height: '100%' }} pointerEvents="none">
		<defs>
			<filter id="comic-paper">
				<feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="4" result="noise" />
				<feDiffuseLighting in="noise" lightingColor="#fff" surfaceScale="1.8">
					<feDistantLight azimuth="40" elevation="60" />
				</feDiffuseLighting>
			</filter>
		</defs>
		<rect width="100%" height="100%" filter="url(#comic-paper)" opacity="0.85" />
	</svg>
);

// ══════════════════════════════════════════════════
//  手绘路径动
// ══════════════════════════════════════════════════

const HandPath: React.FC<{
	d: string; duration: number; delay: number;
	stroke?: string; strokeWidth?: number; fill?: string; fillDelay?: number;
}> = ({ d, duration, delay, stroke = '#1a1a1a', strokeWidth = 4, fill = 'transparent', fillDelay = 15 }) => {
	const frame = useCurrentFrame();
	const rel = Math.max(0, frame - delay);
	const pathLength = React.useMemo(() => {
		try { return new svgPathProperties(d).getTotalLength(); }
		catch { return 1000; }
	}, [d]);
	const progress = interpolate(rel, [0, duration], [0, 1], {
		extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1),
	});
	const fillOp = interpolate(Math.max(0, frame - (delay + fillDelay)), [0, 10], [0, 1], { extrapolateRight: 'clamp' });
	if (frame < delay) return null;
	return (
		<path
			d={d} fill={fill} fillOpacity={fill ? fillOp : 0}
			stroke={stroke} strokeWidth={strokeWidth}
			strokeLinecap="round" strokeLinejoin="round"
			strokeDasharray={pathLength} strokeDashoffset={pathLength * (1 - progress)}
			filter="url(#comic-shake)"
		/>
	);
};

// ══════════════════════════════════════════════════
//  对话气泡
// ══════════════════════════════════════════════════

const ComicSpeechBubble: React.FC<{
	x: number; y: number; text: string; delay: number; arrowLeft?: boolean;
}> = ({ x, y, text, delay, arrowLeft = true }) => {
	const frame = useCurrentFrame();
	const rel = Math.max(0, frame - delay);
	const scale = spring({ frame: rel, fps: 30, config: { damping: 11 } });
	const opacity = interpolate(rel, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
	if (frame < delay) return null;
	return (
		<div style={{ position: 'absolute', left: x, top: y, opacity, transform: `scale(${scale})`, transformOrigin: 'bottom center', zIndex: 99 }}>
			<div style={{
				position: 'relative', background: '#fff', color: '#1a1a1a', padding: '10px 20px',
				borderRadius: 18, border: '4px solid #1a1a1a', fontSize: 22, fontWeight: 900,
				fontFamily: handFont, whiteSpace: 'nowrap', boxShadow: '5px 5px 0px #1a1a1a',
			}}>
				{text}
				<div style={{ position: 'absolute', bottom: -15, [arrowLeft ? 'left' : 'right']: 25, width: 0, height: 0, borderStyle: 'solid', borderWidth: '15px 12px 0 12px', borderColor: '#1a1a1a transparent transparent transparent' }} />
				<div style={{ position: 'absolute', bottom: -9, [arrowLeft ? 'left' : 'right']: 27, width: 0, height: 0, borderStyle: 'solid', borderWidth: '12px 10px 0 10px', borderColor: '#fff transparent transparent transparent' }} />
			</div>
		</div>
	);
};

// ══════════════════════════════════════════════════
//  高亮红圈
// ══════════════════════════════════════════════════

const HandCircle: React.FC<{
	cx: number; cy: number; rx: number; ry: number; delay: number; color?: string;
}> = ({ cx, cy, rx, ry, delay, color = '#e74c3c' }) => {
	const frame = useCurrentFrame();
	const rel = Math.max(0, frame - delay);
	const progress = interpolate(rel, [0, 20], [0, 1], {
		extrapolateRight: 'clamp', easing: Easing.bezier(0.25, 1, 0.5, 1),
	});
	if (frame < delay) return null;
	return (
		<ellipse
			cx={cx} cy={cy} rx={rx * progress} ry={ry * progress}
			fill="none" stroke={color} strokeWidth={4} strokeLinecap="round"
			filter="url(#comic-shake)"
		/>
	);
};

// ══════════════════════════════════════════════════
//  小星
// ══════════════════════════════════════════════════

const ComicStar: React.FC<{
	x: number; y: number; size?: number; delay: number; color?: string;
}> = ({ x, y, size = 30, delay, color = '#f1c40f' }) => {
	const frame = useCurrentFrame();
	const rel = Math.max(0, frame - delay);
	const scale = spring({ frame: rel, fps: 30, config: { damping: 9 } });
	const opacity = interpolate(rel, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
	if (frame < delay) return null;
	const starPath = `M ${size},0 L ${size * 1.3},${size * 0.7} L ${size * 2},${size} L ${size * 1.3},${size * 1.3} L ${size},${size * 2} L ${size * 0.7},${size * 1.3} L 0,${size} L ${size * 0.7},${size * 0.7} Z`;
	return (
		<svg width={size * 2} height={size * 2} style={{ position: 'absolute', left: x - size, top: y - size, opacity, transform: `scale(${scale})`, transformOrigin: 'center', overflow: 'visible' }} pointerEvents="none">
			<path d={starPath} fill={color} stroke="#1a1a1a" strokeWidth={3} filter="url(#comic-shake)" />
		</svg>
	);
};

// ══════════════════════════════════════════════════
//  漫画场景框架
// ══════════════════════════════════════════════════

const ComicScene: React.FC<ComicConfig> = ({ mainTitle, panels, epilogue }) => {
	const frame = useCurrentFrame();
	const n = panels.length;
	const panelY = 280, panelH = 500, gap = 35;
	const totalW = 1560;
	const panelW = (totalW - gap * (n - 1)) / n;
	const startX = (1920 - totalW) / 2;
	const lastPanelStart = 40 + (n - 1) * 35;
	const epilogueFrame = lastPanelStart + 38 + 20;

	return (
		<AbsoluteFill style={{ backgroundColor: '#faf7f0', overflow: 'hidden' }}>
			{filterSvg}
			<ComicTexture />
			<div style={{ position: 'absolute', top: 60, width: '100%', textAlign: 'center', opacity: interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' }) }}>
				<h1 style={{
					display: 'inline-block', fontSize: 68, fontWeight: 900, color: '#fff',
					backgroundColor: '#e74c3c', padding: '12px 50px', border: '6px solid #1a1a1a',
					boxShadow: '10px 10px 0px #1a1a1a', transform: 'rotate(-1.5deg)',
					letterSpacing: '4px', margin: 0, fontFamily: handFont,
				}}>
					{mainTitle}
				</h1>
			</div>
			{panels.map((panel, i) => {
				const x = startX + i * (panelW + gap);
				const startFrame = 40 + i * 35;
				const pop = spring({ frame: Math.max(0, frame - startFrame), fps: 30, config: { damping: 13, mass: 0.9 } });
				const panelOpacity = interpolate(frame, [startFrame, startFrame + 10], [0, 1], { extrapolateRight: 'clamp' });
				if (frame < startFrame) return null;
				return (
					<div key={panel.title} style={{
						position: 'absolute', left: x, top: panelY, width: panelW, height: panelH,
						backgroundColor: '#fff', border: '5px solid #1a1a1a',
						boxShadow: '8px 8px 0px #1a1a1a',
						transform: `scale(${pop}) rotate(${(i - 1) * 1.2}deg)`,
						opacity: panelOpacity, display: 'flex', flexDirection: 'column',
						boxSizing: 'border-box', overflow: 'hidden',
					}}>
						<div style={{
							background: panel.color, borderBottom: '4px solid #1a1a1a',
							padding: 10, textAlign: 'center', fontSize: 28, fontWeight: 900,
							color: '#1a1a1a', fontFamily: handFont,
						}}>
							{panel.title}
						</div>
						<div style={{ flex: 1, position: 'relative', background: '#fff', overflow: 'hidden' }}>
							{panel.customDraw(frame, startFrame)}
						</div>
						<div style={{
							borderTop: '4px solid #1a1a1a', background: '#fcfcfc', padding: 12,
							fontSize: 20, fontWeight: 800, color: '#2c3e50', minHeight: 70,
							fontFamily: handFont, lineHeight: 1.4, boxSizing: 'border-box',
						}}>
							{panel.desc}
						</div>
					</div>
				);
			})}
			{epilogue && frame > epilogueFrame && (
				<div style={{
					position: 'absolute', bottom: 45, width: '100%', textAlign: 'center',
					opacity: interpolate(frame, [epilogueFrame, epilogueFrame + 15], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
				}}>
					<div style={{
						display: 'inline-block', backgroundColor: '#1a1a1a', color: '#fff',
						padding: '8px 30px', fontSize: 26, fontWeight: 800, fontFamily: handFont,
						borderRadius: 4, boxShadow: '4px 4px 0px #3498db',
					}}>
						{epilogue}
					</div>
				</div>
			)}

			{/* 音效：第一格「脑洞大开」漫画面板弹入 */}
			<音效 文件="03弹跳/pop-01.wav" 帧={40} 音量={0.4} />
			{/* 音效：第二格「连夜编码」漫画面板弹入 */}
			<音效 文件="03弹跳/pop-02.wav" 帧={75} 音量={0.4} />
			{/* 音效：第三格「围追堵截」漫画面板弹入 */}
			<音效 文件="03弹跳/pop-03.wav" 帧={110} 音量={0.4} />
			{/* 音效：第四格「冲上云霄」漫画面板弹入 */}
			<音效 文件="03弹跳/pop-04.wav" 帧={145} 音量={0.4} />
		</AbsoluteFill>
	);
};

// ══════════════════════════════════════════════════
//  第一格：原型线稿
// ══════════════════════════════════════════════════

const drawPanel1 = (frame: number, start: number) => (
	<>
		<svg width="100%" height="100%" viewBox="0 0 300 300" style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}>
			<HandPath d="M 60,30 L 240,30 C 250,30 250,40 250,50 L 250,250 C 250,260 240,260 240,260 L 60,260 C 50,260 50,250 50,250 L 50,50 C 50,40 50,30 60,30 Z" duration={25} delay={start + 5} />
			<HandPath d="M 70,50 L 230,50 L 230,120 L 70,120 Z" duration={15} delay={start + 15} fill="#ecf0f1" />
			<HandPath d="M 70,50 L 230,120" duration={10} delay={start + 22} />
			<HandPath d="M 230,50 L 70,120" duration={10} delay={start + 25} />
			<HandPath d="M 80,150 L 140,150 L 140,180 L 80,180 Z" duration={12} delay={start + 28} fill="#ffeaa7" />
			<HandPath d="M 160,150 L 220,150 L 220,180 L 160,180 Z" duration={12} delay={start + 32} />
		</svg>
		<ComicSpeechBubble x={120} y={40} text="这个需求很简单! 👇" delay={start + 35} />
	</>
);

// ══════════════════════════════════════════════════
//  第二格：敲代码
// ══════════════════════════════════════════════════

const drawPanel2 = (frame: number, start: number) => (
	<>
		<svg width="100%" height="100%" viewBox="0 0 300 300" style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}>
			<HandPath d="M 60,50 C 40,50 40,70 40,90 L 40,120 C 40,135 30,140 20,140 C 30,140 40,145 40,160 L 40,190 C 40,210 40,230 60,230" duration={20} delay={start + 5} strokeWidth={6} stroke="#2980b9" />
			<HandPath d="M 240,50 C 260,50 260,70 260,90 L 260,120 C 260,135 270,140 280,140 C 270,140 260,145 260,160 L 260,190 C 260,210 260,230 240,230" duration={20} delay={start + 8} strokeWidth={6} stroke="#2980b9" />
			<HandPath d="M 80,80 L 180,80" duration={10} delay={start + 15} strokeWidth={5} />
			<HandPath d="M 100,120 L 220,120" duration={12} delay={start + 20} strokeWidth={5} />
			<HandPath d="M 100,160 L 160,160" duration={8} delay={start + 25} strokeWidth={5} />
			<HandCircle cx={130} cy={160} rx={45} ry={20} delay={start + 32} />
		</svg>
		<ComicSpeechBubble x={20} y={160} text="怎么跑不通?! 😭" delay={start + 38} arrowLeft={false} />
		<ComicStar x={50} y={40} delay={start + 15} />
		<ComicStar x={250} y={70} size={20} delay={start + 25} />
	</>
);

// ══════════════════════════════════════════════════
//  第三格：捉 Bug
// ══════════════════════════════════════════════════

const drawPanel3 = (frame: number, start: number) => (
	<>
		<svg width="100%" height="100%" viewBox="0 0 300 300" style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}>
			<HandPath d="M 110,110 C 145,75 205,75 240,110 C 275,145 275,205 240,240 C 205,275 145,275 110,240 C 75,205 75,145 110,110 Z" duration={22} delay={start + 5} strokeWidth={5} stroke="#27ae60" fill="#e8f8f5" />
			<HandPath d="M 130,220 L 40,290" duration={15} delay={start + 18} strokeWidth={8} stroke="#1a1a1a" />
			<HandPath d="M 160,160 C 160,140 190,140 190,160 C 190,180 160,180 160,160 Z" duration={12} delay={start + 22} fill="#e74c3c" strokeWidth={3} />
			<HandPath d="M 160,150 L 150,145" duration={5} delay={start + 28} />
			<HandPath d="M 190,150 L 200,145" duration={5} delay={start + 30} />
			<HandPath d="M 155,165 L 145,168 M 155,175 L 145,180 M 195,165 L 205,168 M 195,175 L 205,180" duration={10} delay={start + 32} strokeWidth={2.5} />
		</svg>
		<ComicSpeechBubble x={100} y={40} text="又捕捉到一个! 🐛" delay={start + 35} />
	</>
);

// ══════════════════════════════════════════════════
//  第四格：上线火箭
// ══════════════════════════════════════════════════

const drawPanel4 = (frame: number, start: number) => (
	<>
		<svg width="100%" height="100%" viewBox="0 0 300 300" style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}>
			<HandPath d="M 150,40 C 170,80 180,120 180,180 L 120,180 C 120,120 130,80 150,40 Z" duration={20} delay={start + 5} fill="#ffffff" strokeWidth={5} />
			<HandPath d="M 120,150 L 90,190 L 120,180 Z" duration={10} delay={start + 18} fill="#e74c3c" />
			<HandPath d="M 180,150 L 210,190 L 180,180 Z" duration={10} delay={start + 20} fill="#e74c3c" />
			<HandPath d="M 150,100 C 160,100 160,110 150,110 C 140,110 140,100 150,100 Z" duration={10} delay={start + 24} fill="#3498db" />
			<HandPath d="M 130,190 L 110,240 L 135,220 L 150,260 L 165,220 L 190,240 L 170,190 Z" duration={15} delay={start + 26} fill="#f1c40f" strokeWidth={3} />
			<HandPath d="M 50,80 L 45,40 M 250,90 L 255,50 M 80,240 L 75,210" duration={12} delay={start + 12} strokeWidth={2.5} stroke="#95a5a6" />
		</svg>
		<ComicSpeechBubble x={20} y={100} text="顺利发布成功! 🚀" delay={start + 32} />
		<ComicStar x={150} y={20} size={25} delay={start + 35} />
	</>
);

// ══════════════════════════════════════════════════
//  最终导出
// ══════════════════════════════════════════════════

export const RequirementJourney: React.FC = () => (
	<ComicScene
		mainTitle="需求研发的奇幻漂流"
		epilogue="致敬每一位在黑夜中默默填坑的开发者 ☕"
		panels={[
			{ title: '1. 脑洞大开', desc: '产品经理拍了拍脑袋，在纸上画出了一个"颠覆级"的草图方案。', color: '#ffeaa7', customDraw: drawPanel1 },
			{ title: '2. 连夜编码', desc: '研发同学疯狂敲击键盘，直到触发了那个意料之外的报错红圈。', color: '#fab1a0', customDraw: drawPanel2 },
			{ title: '3. 围追堵截', desc: '测试大佬带上高倍放大镜，无情地揪出了隐藏在角落的 Bug 臭虫。', color: '#55efc4', customDraw: drawPanel3 },
			{ title: '4. 冲上云霄', desc: '历经九九八十一难，版本终于化作一枚火箭，顺利上线发布！', color: '#74b9ff', customDraw: drawPanel4 },
		]}
	/>
);
