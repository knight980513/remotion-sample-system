import React, { useMemo } from 'react';
import {
	AbsoluteFill,
	useCurrentFrame,
	interpolate,
	Easing,
	staticFile,
	Sequence,
	Audio,
} from 'remotion';

// 音效辅助组件：在指定全局帧播放音效库音效，不参与画面渲染
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
	<Sequence from={帧} durationInFrames={90} layout="none">
		<Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
	</Sequence>
);
import { svgPathProperties } from 'svg-path-properties';
import { Lightbulb, Search, BarChart3 } from 'lucide-react';

const PAGE2_OFFSET = 1000;
const PAGE3_OFFSET = 2000;
const PAGE4_OFFSET = 3000;
const PAGE5_OFFSET = 4000;
const PAGE6_OFFSET = 5000;

const START_OFFSET = 54;

const FRAG_COLS = 8;
const FRAG_ROWS = 5;
const FW = 1920 / FRAG_COLS;
const FH = 1080 / FRAG_ROWS;
type Fragment = { col: number; row: number; tx: number; ty: number; dist: number; rot: number; ballDx: number; ballDy: number; };
const fragments: Fragment[] = [];
for (let r = 0; r < FRAG_ROWS; r++) {
	for (let c = 0; c < FRAG_COLS; c++) {
		const tx = c * FW;
		const ty = r * FH;
		const cx = tx + FW / 2;
		const cy = ty + FH / 2;
		const dist = Math.sqrt(
			((cx - 960) / 960) ** 2 + ((cy - 540) / 540) ** 2
		);
		const seed = c * 127.1 + r * 311.7;
		const rot = ((Math.sin(seed) * 43758.5453) % 1) * 70 - 35;
		const ballSeed = c * 17.1 + r * 53.7;
		const ballDx = ((Math.sin(ballSeed * 127.1 + 311.7) * 43758.5453) % 1) * 24 - 12;
		const ballDy = ((Math.sin(ballSeed * 127.1 + 311.7 + 3) * 43758.5453) % 1) * 24 - 12;
		fragments.push({ col: c, row: r, tx, ty, dist, rot, ballDx, ballDy });
	}
}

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

const SketchPath: React.FC<{
	path: string; startFrame: number; duration: number;
	stroke?: string; strokeWidth?: number; fill?: string; noFilter?: boolean;
}> = ({ path, startFrame, duration, stroke = '#2d3436', strokeWidth = 4, fill = 'none', noFilter = false }) => {
	const frame = useCurrentFrame();
	const pathLength = useMemo(() => {
		try { return new svgPathProperties(path).getTotalLength(); }
		catch { return 1000; }
	}, [path]);
	const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
		easing: Easing.bezier(0.4, 0, 0.2, 1),
	});
	if (frame < startFrame) return null;
	return (
		<path d={path} fill={fill} stroke={stroke} strokeWidth={strokeWidth}
			strokeLinecap="round" strokeLinejoin="round"
			filter={noFilter ? undefined : 'url(#handdrawn-sketch)'}
			strokeDasharray={pathLength} strokeDashoffset={pathLength * (1 - progress)} />
	);
};

const SketchHand: React.FC<{ path: string; startFrame: number; duration: number }> = ({ path, startFrame, duration }) => {
	const frame = useCurrentFrame();
	const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
		easing: Easing.bezier(0.4, 0, 0.2, 1),
	});
	const props = useMemo(() => new svgPathProperties(path), [path]);
	const coords = useMemo(() => {
		try { return props.getPointAtLength(props.getTotalLength() * progress); }
		catch { return { x: 0, y: 0 }; }
	}, [props, progress]);
	if (frame < startFrame || frame > startFrame + duration) return null;
	return (
		<div style={{ position: 'absolute', left: coords.x, top: coords.y, zIndex: 999, pointerEvents: 'none' }}>
			<img src={staticFile('pen-transparent.png')} alt="hand"
				style={{ width: 150, height: 120, transformOrigin: '54px 49px', transform: 'translate(-54px, -49px) rotate(-10deg)',
					filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.15))' }} />
		</div>
	);
};

const pseudoRandom = (seed: number): number => {
	const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

function buildLines(x0: number, y0: number, w: number, h: number, step: number): string {
	const rows = Math.floor(h / step);
	let d = '';
	for (let i = 0; i < rows; i++) {
		const y = y0 + i * step + step / 2;
		d += `M ${x0},${Math.round(y)} L ${x0 + w},${Math.round(y)}`;
	}
	return d;
}

const IMG_X = 1250;
const IMG_Y = 470;
const IMG_W = 260;
const IMG_H = 330;
const SHADE_LINES = buildLines(IMG_X - 5, IMG_Y - 5, IMG_W + 10, IMG_H + 10, 11);

const ImageShadeReveal: React.FC<{
	src: string; startFrame: number; duration: number;
}> = ({ src, startFrame, duration }) => {
	const frame = useCurrentFrame();
	const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
		easing: Easing.bezier(0.4, 0, 0.2, 1),
	});
	const revealPct = progress * 100;
	const clipInset = `inset(0 0 ${100 - revealPct}% 0)`;
	const penX = IMG_X + IMG_W / 2;
	const penY = IMG_Y + (progress * IMG_H);
	return (
		<>
			<div style={{ position: 'absolute', left: IMG_X, top: IMG_Y, width: IMG_W, height: IMG_H, clipPath: clipInset }}>
				<svg width={IMG_W + 10} height={IMG_H + 10} style={{ position: 'absolute', left: -5, top: -5, overflow: 'visible' }}>
					<path d={SHADE_LINES} fill="none" stroke="#8b7355" strokeWidth={1.5} strokeLinecap="round" />
				</svg>
				<img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0 }} />
			</div>
			{frame >= startFrame && frame < startFrame + duration && (
				<div style={{ position: 'absolute', left: penX, top: penY, zIndex: 999, pointerEvents: 'none' }}>
					<img src={staticFile('pen-transparent.png')} alt="hand"
						style={{ width: 150, height: 120, transformOrigin: '54px 49px', transform: 'translate(-54px, -49px) rotate(-10deg)',
							filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.15))' }} />
				</div>
			)}
		</>
	);
};

// ─── Page 1 paths ───
const PATH_CORE_BOX = 'M 150,150 C 350,130 650,160 850,150 C 870,300 840,450 850,550 C 600,570 350,540 150,550 C 130,400 160,250 150,150 Z';
const PATH_ARROW = 'M 850,350 Q 930,320 980,280 M 960,260 L 980,280 L 955,300';
const PATH_CIRCLE = 'M 1030,220 C 1150,170 1250,210 1240,280 C 1220,360 1060,380 1000,320 C 960,270 1020,190 1140,180 C 1230,170 1260,240 1250,290';
const PATH_UNDERLINE = 'M 1000,350 Q 1060,365 1120,350 T 1240,352';
const PATH_BUBBLE = 'M 400,680 L 450,680 L 460,650 L 490,680 L 750,680 L 750,800 L 400,800 Z';
const PATH_CHECKBOX = 'M 1000,680 L 1040,680 L 1040,720 L 1000,720 Z';
const PATH_CHECK = 'M 995,695 L 1015,715 L 1050,670';

// ─── Page 3 paths ───
const GEAR_OUTER = 'M 500,200 C 550,200 600,240 620,290 L 640,285 L 645,305 L 625,310 C 630,330 625,350 615,365 L 630,380 L 615,395 L 600,380 C 585,395 560,405 535,405 L 530,425 L 510,420 L 515,400 C 495,390 480,375 470,355 L 450,360 L 445,340 L 465,335 C 465,315 475,295 490,280 L 475,265 L 490,250 L 505,265 C 520,255 540,250 560,250 L 565,230 L 585,235 L 580,255 Z';
const GEAR_INNER = 'M 540,290 C 570,290 590,310 590,340 C 590,370 570,390 540,390 C 510,390 490,370 490,340 C 490,310 510,290 540,290';
const CLOUD_PATH = 'M 300,400 C 300,370 330,350 360,360 C 380,330 430,330 450,360 C 480,350 510,370 500,400 C 520,420 500,440 470,440 L 330,440 C 300,440 280,420 300,400 Z';

// ─── Page 4 paths (Balloon + Flowchart) ───
const BALLOON_OUTLINE = 'M 960,250 C 880,250 830,330 830,420 C 830,510 880,570 960,570 C 1040,570 1090,510 1090,420 C 1090,330 1040,250 960,250 Z';
const BALLOON_STRING = 'M 960,570 L 960,750';
const BALLOON_BASKET = 'M 930,750 L 990,750 L 980,770 L 940,770 Z';
const FLOW_NODE_1 = 'M 200,150 L 500,150 L 500,220 L 200,220 Z';
const FLOW_NODE_2 = 'M 200,350 L 500,350 L 500,420 L 200,420 Z';
const FLOW_NODE_3 = 'M 200,550 L 500,550 L 500,620 L 200,620 Z';
const FLOW_NODE_4 = 'M 200,750 L 500,750 L 500,820 L 200,820 Z';
const FLOW_ARROW_1 = 'M 350,220 L 350,330 M 335,310 L 350,330 L 365,310';
const FLOW_ARROW_2 = 'M 350,420 L 350,530 M 335,510 L 350,530 L 365,510';
const FLOW_ARROW_3 = 'M 350,620 L 350,730 M 335,710 L 350,730 L 365,710';

// Right side flowchart branch
const FLOW_RNODE_1 = 'M 700,250 L 1000,250 L 1000,320 L 700,320 Z';
const FLOW_RNODE_2 = 'M 700,450 L 1000,450 L 1000,520 L 700,520 Z';
const FLOW_RNODE_3 = 'M 700,650 L 1000,650 L 1000,720 L 700,720 Z';
const FLOW_RARROW_1 = 'M 350,500 L 680,285 M 660,270 L 680,285 L 655,295';
const FLOW_RARROW_2 = 'M 350,700 L 680,485 M 660,470 L 680,485 L 655,495';
const FLOW_BRIDGE = 'M 500,185 L 700,265 M 680,250 L 700,265 L 675,275';

// ─── Page 5 paths (Tree + Jiangsu) ───
const TREE_ROOT = 'M 300,100 L 300,160';
const TREE_L1 = 'M 300,160 L 200,260 M 300,160 L 400,260 M 300,160 L 520,260';
const TREE_L2A = 'M 200,260 L 130,370 M 200,260 L 270,370';
const TREE_L2B = 'M 400,260 L 330,370 M 400,260 L 470,370';
const TREE_L2C = 'M 520,260 L 450,370 M 520,260 L 590,370';
const TREE_NODE = (cx: number, cy: number, r = 18): string =>
	`M ${cx - r},${cy} A ${r},${r} 0 1,1 ${cx + r},${cy} A ${r},${r} 0 1,1 ${cx - r},${cy} Z`;

const JIANGSU_PATH = 'M 660.69 237.77 L 660.61 237.79 L 660.67 237.85 L 660.60 237.89 L 660.61 238.04 L 660.56 238.09 L 660.55 238.24 L 660.37 238.31 L 660.31 237.92 L 660.34 237.78 L 660.23 237.39 L 660.16 237.44 L 660.14 237.28 L 660.16 237.12 L 660.05 236.92 L 659.93 236.87 L 659.89 236.70 L 659.95 236.68 L 659.92 236.56 L 659.84 236.56 L 659.83 236.34 L 659.69 236.20 L 659.60 236.19 L 659.59 236.04 L 659.53 236.00 L 659.51 236.25 L 659.28 236.15 L 659.16 236.15 L 659.14 236.22 L 659.02 236.28 L 658.77 236.34 L 658.68 236.53 L 658.67 236.93 L 658.60 236.96 L 658.59 237.11 L 658.65 237.13 L 658.61 237.43 L 658.73 237.39 L 658.74 237.48 L 658.84 237.54 L 658.87 237.72 L 659.10 237.98 L 659.09 238.06 L 659.25 238.15 L 659.38 238.15 L 659.50 238.23 L 659.52 238.33 L 659.62 238.51 L 659.80 238.43 L 659.93 238.51 L 659.91 238.62 L 659.96 238.69 L 659.93 238.96 L 660.11 239.23 L 660.06 239.46 L 660.10 239.53 L 660.28 239.63 L 660.29 239.74 L 660.43 239.88 L 660.57 239.90 L 660.62 239.84 L 660.69 239.89 L 660.79 239.80 L 660.90 240.04 L 660.97 240.06 L 661.14 239.92 L 661.21 240.01 L 661.26 240.24 L 661.36 240.18 L 661.40 240.05 L 661.49 240.21 L 661.49 240.46 L 661.59 240.70 L 661.68 240.64 L 661.69 240.72 L 661.64 241.21 L 661.61 241.25 L 661.67 241.42 L 661.76 241.32 L 661.88 241.31 L 662.00 241.38 L 662.16 241.25 L 662.27 241.30 L 662.37 241.18 L 662.48 241.18 L 662.58 241.31 L 662.60 241.62 L 662.47 241.82 L 662.48 241.92 L 662.46 242.43 L 662.34 242.36 L 662.28 242.51 L 662.26 242.74 L 662.29 242.86 L 662.21 243.04 L 662.17 243.27 L 662.09 243.34 L 662.09 243.50 L 662.17 243.50 L 662.20 243.69 L 662.30 243.81 L 662.31 243.89 L 662.55 243.74 L 662.62 243.53 L 662.70 243.64 L 662.71 243.98 L 662.76 244.35 L 662.77 244.47 L 662.82 244.60 L 662.90 244.60 L 662.87 244.70 L 662.78 244.74 L 662.74 244.83 L 662.78 245.12 L 662.89 245.13 L 662.89 245.40 L 662.96 245.49 L 663.03 245.45 L 663.06 245.67 L 663.14 245.69 L 663.22 245.57 L 663.30 245.66 L 663.47 245.62 L 663.49 245.67 L 663.65 245.56 L 663.79 245.67 L 663.90 245.59 L 663.86 245.44 L 663.87 245.10 L 663.87 245.10 L 664.02 245.09 L 664.05 244.81 L 664.10 244.80 L 664.11 244.65 L 664.21 244.65 L 664.21 244.65 L 664.21 244.72 L 664.30 244.73 L 664.43 244.65 L 664.49 244.66 L 664.57 245.00 L 664.70 245.23 L 664.85 245.21 L 664.92 245.72 L 664.91 246.01 L 664.96 246.15 L 664.93 246.28 L 664.78 246.36 L 664.82 246.46 L 664.76 246.61 L 664.63 246.81 L 664.54 246.55 L 664.39 246.59 L 664.27 246.37 L 664.27 246.37 L 664.20 246.38 L 664.24 246.21 L 664.10 246.32 L 664.05 246.16 L 663.97 246.26 L 663.91 246.17 L 663.86 246.23 L 663.82 246.12 L 663.75 246.23 L 663.69 246.21 L 663.63 246.28 L 663.55 246.18 L 663.49 246.24 L 663.48 246.34 L 663.58 246.45 L 663.54 246.69 L 663.62 246.75 L 663.76 246.73 L 663.74 247.02 L 663.78 247.35 L 663.68 247.46 L 663.72 247.68 L 663.65 247.86 L 663.36 247.92 L 663.32 248.05 L 663.34 248.23 L 663.19 248.38 L 663.10 248.43 L 663.09 248.82 L 663.03 249.05 L 663.27 249.27 L 663.26 249.37 L 663.34 249.44 L 663.29 249.71 L 663.41 249.75 L 663.38 249.86 L 663.46 249.91 L 663.49 249.84 L 663.65 249.79 L 663.68 249.91 L 663.77 250.00 L 663.65 250.16 L 663.65 250.26 L 663.86 250.33 L 663.88 250.15 L 663.94 250.12 L 664.01 250.39 L 664.13 250.37 L 664.18 250.63 L 664.19 250.82 L 664.19 250.90 L 664.12 251.36 L 664.05 251.43 L 663.93 251.48 L 663.88 251.45 L 663.82 251.66 L 663.84 251.83 L 663.90 251.85 L 663.99 252.06 L 664.16 252.01 L 664.41 252.03 L 664.48 252.01 L 664.68 252.04 L 664.68 251.97 L 664.80 251.78 L 664.88 251.78 L 664.89 251.88 L 665.04 251.97 L 665.10 251.92 L 665.20 251.93 L 665.22 251.75 L 665.28 251.94 L 665.25 252.13 L 665.31 252.30 L 665.42 252.28 L 665.47 252.37 L 665.63 252.36 L 665.78 252.58 L 665.83 252.49 L 665.95 252.32 L 666.01 252.39 L 666.03 252.32 L 666.18 252.28 L 666.24 252.41 L 666.28 252.30 L 666.40 252.35 L 666.49 252.32 L 666.55 252.59 L 666.64 252.79 L 666.67 252.93 L 666.78 253.02 L 666.91 253.23 L 667.00 253.31 L 667.16 253.36 L 667.37 253.33 L 667.49 253.27 L 667.46 253.53 L 667.61 253.46 L 667.63 253.38 L 667.65 253.64 L 667.69 253.73 L 667.75 254.06 L 667.79 254.08 L 667.92 253.75 L 667.98 253.67 L 668.12 253.70 L 668.18 253.55 L 668.25 253.54 L 668.24 253.33 L 668.19 253.24 L 668.22 253.17 L 668.32 253.21 L 668.38 253.06 L 668.49 253.02 L 668.59 253.09 L 668.67 252.97 L 668.65 252.64 L 668.58 252.61 L 668.62 252.47 L 668.73 252.44 L 668.93 252.47 L 669.06 252.37 L 669.02 251.99 L 669.09 251.79 L 669.21 251.86 L 669.18 251.57 L 669.14 251.44 L 669.21 251.36 L 669.28 251.12 L 669.43 250.93 L 669.44 251.00 L 669.56 250.91 L 669.56 250.91 L 669.65 250.85 L 669.72 250.67 L 669.53 250.40 L 669.21 249.81 L 669.15 249.79 L 669.33 249.46 L 669.48 249.34 L 669.61 249.32 L 669.74 249.47 L 669.85 249.75 L 670.00 249.81 L 670.22 250.03 L 670.32 250.05 L 670.48 250.16 L 671.06 250.40 L 671.04 249.96 L 670.87 249.33 L 670.79 248.95 L 670.61 248.61 L 670.58 248.50 L 670.06 248.17 L 670.09 248.10 L 669.91 247.99 L 670.00 247.85 L 669.99 247.63 L 669.89 247.54 L 669.83 246.91 L 669.76 246.78 L 669.67 246.72 L 669.49 246.68 L 669.23 246.49 L 669.16 246.31 L 669.06 246.28 L 668.93 246.16 L 668.80 246.13 L 668.84 246.03 L 668.81 245.83 L 668.70 245.75 L 668.78 245.69 L 668.83 245.49 L 668.85 245.07 L 668.79 244.92 L 668.74 244.44 L 668.71 244.36 L 668.60 244.26 L 668.61 244.06 L 668.54 243.57 L 668.49 243.45 L 668.52 243.29 L 668.48 243.16 L 668.38 243.15 L 668.31 243.02 L 668.26 242.59 L 668.18 242.24 L 668.05 241.83 L 668.02 241.78 L 667.96 241.60 L 667.85 241.11 L 667.75 240.78 L 667.48 239.78 L 667.44 239.41 L 667.37 239.08 L 667.36 238.86 L 666.90 238.50 L 666.58 238.21 L 666.25 238.09 L 666.18 237.97 L 665.87 237.74 L 665.80 237.64 L 665.71 237.54 L 665.48 237.29 L 665.61 237.03 L 665.46 236.97 L 665.29 236.95 L 665.54 236.94 L 665.55 236.94 L 665.42 236.81 L 665.42 236.88 L 665.29 236.90 L 665.14 236.85 L 665.05 236.76 L 664.97 236.75 L 664.93 236.63 L 664.89 236.36 L 664.92 236.21 L 664.91 235.97 L 664.97 235.68 L 665.08 235.60 L 665.09 235.77 L 665.13 235.75 L 665.09 235.59 L 665.12 235.56 L 665.08 235.39 L 665.00 235.35 L 664.93 235.43 L 664.75 235.48 L 664.70 235.65 L 664.50 235.65 L 664.32 235.71 L 664.29 235.67 L 664.14 235.78 L 664.13 236.13 L 664.01 236.43 L 664.00 236.56 L 663.94 236.77 L 663.87 236.78 L 663.82 236.98 L 663.92 237.00 L 663.96 237.08 L 663.87 237.20 L 663.76 237.27 L 663.70 237.20 L 663.57 237.20 L 663.56 237.11 L 663.44 237.15 L 663.25 237.36 L 663.28 237.50 L 663.20 237.49 L 663.17 237.63 L 663.20 238.00 L 663.15 238.15 L 663.12 238.34 L 663.07 238.40 L 662.87 238.36 L 662.84 238.44 L 662.71 238.44 L 662.71 238.55 L 662.62 238.55 L 662.62 238.23 L 662.52 238.11 L 662.59 238.01 L 662.63 237.84 L 662.40 237.73 L 662.48 237.54 L 662.41 237.37 L 662.34 237.39 L 662.11 237.27 L 662.02 237.30 L 662.01 237.41 L 661.76 237.38 L 661.76 237.68 L 661.78 237.95 L 661.52 237.83 L 661.46 238.03 L 661.36 238.07 L 661.32 238.19 L 661.20 238.17 L 661.03 238.10 L 660.90 237.82 L 660.90 237.73 L 660.82 237.67 L 660.72 237.72 L 660.72 237.72 L 660.71 237.75 L 660.71 237.75 L 660.69 237.77 Z';

// ─── Page 2 chart data ───
const CHART_DATA = [
	{ label: '1月', value: 120 },
	{ label: '2月', value: 180 },
	{ label: '3月', value: 140 },
	{ label: '4月', value: 290 },
	{ label: '5月', value: 230 },
	{ label: '6月', value: 380 },
];
const CHART_X = 150;
const CHART_Y = 450;
const SPACING = 100;

const genBarPath = (index: number, value: number): string => {
	const x = CHART_X + index * SPACING + 20;
	const w = 40;
	const h = value;
	const btm = CHART_Y;
	const top = CHART_Y - h;
	return `M ${x},${btm} L ${x},${top} L ${x + w},${top} L ${x + w},${btm} Z`;
};

const genLinePath = (): string => CHART_DATA.map((d, i) => {
	const x = CHART_X + i * SPACING + 40;
	const y = CHART_Y - d.value;
	if (i === 0) return `M ${x},${y}`;
	const px = CHART_X + (i - 1) * SPACING + 40;
	const py = CHART_Y - CHART_DATA[i - 1].value;
	return `C ${px + 30},${py - 5} ${x - 30},${y + 5} ${x},${y}`;
}).join(' ');

// ─── Page 2 evolution paths ───
const PATH_USER_A = 'M 900,200 C 900,170 930,170 930,200 C 930,230 900,230 900,200 M 915,225 L 915,270 M 915,240 L 895,250 M 915,240 L 935,250 M 915,270 L 900,310 M 915,270 L 930,310';
const PATH_COMP_B = 'M 1300,210 L 1420,210 L 1420,290 L 1300,290 Z M 1330,290 L 1310,320 L 1410,320 L 1390,290 M 1340,320 L 1380,320';
const PATH_CONNECT = 'M 950,250 Q 1120,130 1280,230 M 1260,205 L 1280,230 L 1250,240';
const PATH_THINK = 'M 1080,140 C 1060,110 1100,80 1130,100 C 1160,80 1200,110 1180,140 C 1200,170 1160,200 1130,180 C 1100,200 1060,170 1080,140 Z';

// ─── Live data counter ───
const LiveCounter: React.FC<{ start: number; duration: number }> = ({ start, duration }) => {
	const frame = useCurrentFrame();
	const total = interpolate(frame, [start, start + duration], [120, 380], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
		easing: Easing.bezier(0.4, 0, 0.2, 1),
	});
	const px = interpolate(frame, [start, start + duration], [CHART_X + 40, CHART_X + 5 * SPACING + 40]);
	const py = CHART_Y - total - 40;
	if (frame < start) return null;
	return (
		<div style={{ position: 'absolute', left: px, top: py, filter: 'url(#handdrawn-sketch)' }}>
			<svg width="100" height="40" style={{ position: 'absolute', top: -10, left: -15 }}>
				<path d="M 0,25 C 10,5 60,0 80,10 C 90,20 70,35 40,35 C 10,35 2,28 0,25 Z" fill="#ffeaa7" stroke="#fdcb6e" strokeWidth={2} />
			</svg>
			<span style={{ fontFamily: '"Segoe Print", "Comic Sans MS", cursive', fontSize: 24, fontWeight: 'bold', color: '#d63031', position: 'relative', zIndex: 2 }}>
				${Math.round(total)}k
			</span>
		</div>
	);
};

// ─── Jiangsu brush fill component ───
const JiangsuBrushFill: React.FC<{ start: number }> = ({ start }) => {
	const frame = useCurrentFrame();
	const progress = interpolate(frame, [start, start + 35], [0, 1], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
		easing: Easing.bezier(0.4, 0, 0.2, 1),
	});
	return (
		<g>
			<clipPath id="jiangsu-map-clip">
				<path d={JIANGSU_PATH} />
			</clipPath>
			<g clipPath="url(#jiangsu-map-clip)">
				<rect x="650" y="230" width="30" height={progress * 30} fill="#e74c3c" fillOpacity={0.55} />
			</g>
		</g>
	);
};

const CITY_DATA = [
	{ name: '南京', cx: 663, cy: 242 },
	{ name: '苏州', cx: 665, cy: 249 },
	{ name: '无锡', cx: 664, cy: 247 },
	{ name: '常州', cx: 663, cy: 245 },
	{ name: '徐州', cx: 659, cy: 238 },
	{ name: '南通', cx: 665, cy: 243 },
];

const CityDot: React.FC<{ cx: number; cy: number; label: string; start: number }> = ({ cx, cy, label, start }) => {
	const frame = useCurrentFrame();
	const s = interpolate(frame, [start, start + 8], [0, 1], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
	});
	if (frame < start) return null;
	return (
		<g transform={`scale(15) translate(-650, -230)`}>
			<circle cx={cx} cy={cy} r={3} fill="#e74c3c" transform={`scale(${s})`} style={{ transformOrigin: `${cx}px ${cy}px` }} />
			<text x={cx + 5} y={cy + 1} fontSize="4" fill="#333" fontFamily='"Microsoft YaHei", "PingFang SC", "SimHei", sans-serif'>{label}</text>
		</g>
	);
};

// ─── Lightbulb icon ───
const LIGHTBULB_PATH = 'M 80,10 C 50,10 30,35 30,60 C 30,85 50,95 55,105 L 55,115 C 55,120 60,125 65,125 L 95,125 C 100,125 105,120 105,115 L 105,105 C 110,95 130,85 130,60 C 130,35 110,10 80,10 Z';
const BULB_BASE = 'M 65,130 L 95,130 L 95,135 L 65,135 Z';
const BULB_FILAMENT = 'M 75,70 L 80,90 L 85,70';

// ─── Magnifying glass icon ───
const MAGNIFIER_RING = 'M 50,50 A 40,40 0 1,1 49,50';
const MAGNIFIER_HANDLE = 'M 80,80 L 120,120';

export const WhiteboardV4: React.FC = () => {
	const frame = useCurrentFrame();

	const expandProg = interpolate(frame, [0, START_OFFSET], [0, 1], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
		easing: Easing.bezier(0.15, 0.85, 0.3, 1),
	});

	return (
		<AbsoluteFill style={{
			backgroundColor: frame < START_OFFSET ? '#00ff00' : '#f9f6f0',
			overflow: 'hidden',
		}}>
			<svg style={{ position: 'absolute', width: '100%', height: '100%' }}
				viewBox="0 0 1920 1080" pointerEvents="none">
				<defs>
					<filter id="paperFilter">
						<feTurbulence type="fractalNoise" baseFrequency="0.04"
							numOctaves="4" result="noise" />
						<feDiffuseLighting in="noise" lightingColor="#fff"
							surfaceScale="1.5">
							<feDistantLight azimuth="60" elevation="50" />
						</feDiffuseLighting>
					</filter>
					<pattern id="paperPattern" patternUnits="userSpaceOnUse"
						width="1920" height="1080">
						<rect width="1920" height="1080" fill="#f9f6f0" />
						<rect width="1920" height="1080" fill="none"
							filter="url(#paperFilter)" opacity="0.7" />
					</pattern>
				</defs>

				{/* Entrance: fragments spread from center ball */}
				{frame < START_OFFSET && fragments.map((f, i) => {
					const delay = 0.15 + f.dist * 0.55;
					const localProg = interpolate(expandProg, [delay, 1], [0, 1], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					});
					const easeProg = Easing.bezier(
						0.2, 0.9, 0.3, 1
					)(localProg);
					const ex = interpolate(easeProg, [0, 1],
						[960 - FW / 2 + f.ballDx, f.tx]);
					const ey = interpolate(easeProg, [0, 1],
						[540 - FH / 2 + f.ballDy, f.ty]);
					const er = interpolate(easeProg, [0, 1], [f.rot, 0]);
					return (
						<g key={i}
							transform={`translate(${ex}, ${ey}) rotate(${er})`}>
							<rect width={FW} height={FH}
								fill="url(#paperPattern)" />
						</g>
					);
				})}

				{/* After entrance: full-screen paper */}
				{frame >= START_OFFSET && (
					<rect width="1920" height="1080"
						fill="url(#paperPattern)" />
				)}
			</svg>

			<SketchFilter />

			<Sequence from={START_OFFSET}>
				<MainContentImpl />
			</Sequence>

			{/* 音效层（不参与画面）：本组件帧号为全局帧；MainContentImpl 内部帧号需 +54（其 Sequence from=54）。
			    长视频只取 10 个关键节点：翻页纸张声 + 各页标题起笔打字声，页内重复书写不配音。 */}
			{/* 第 6 帧：开场纸片从中心炸开铺成画布 */}
			<音效 文件="08纸张/paper-slide.wav" 帧={6} 音量={0.3} />
			{/* 第 54 帧：第 1 页标题「独立开发者脑暴画布」起笔 */}
			<音效 文件="05打字/typewriter-01.wav" 帧={54} 音量={0.3} />
			{/* 第 282 帧（本地 228）：画布滚动翻到第 2 页 */}
			<音效 文件="08纸张/paper-slide.wav" 帧={282} 音量={0.3} />
			{/* 第 314 帧（本地 260）：第 2 页标题「上半年营收增长趋势」起笔 */}
			<音效 文件="05打字/typewriter-02.wav" 帧={314} 音量={0.3} />
			{/* 第 669 帧（本地 615）：第 3 页人物照片显影定格 */}
			<音效 文件="04点击/click-04.wav" 帧={669} 音量={0.3} />
			{/* 第 834 帧（本地 780）：热气球绘制完成向上放飞 */}
			<音效 文件="01转场/whoosh-05.wav" 帧={834} 音量={0.3} />
			{/* 第 914 帧（本地 860）：画布滚动翻到第 4 页 */}
			<音效 文件="08纸张/paper-slide.wav" 帧={914} 音量={0.3} />
			{/* 第 944 帧（本地 890）：第 4 页标题「生成式 AI 技术落地路径」起笔 */}
			<音效 文件="05打字/typewriter-03.wav" 帧={944} 音量={0.3} />
			{/* 第 1174 帧（本地 1120）：第 5 页标题「数字经济知识体系」起笔 */}
			<音效 文件="05打字/typewriter-01.wav" 帧={1174} 音量={0.3} />
			{/* 第 1599 帧（本地 1545）：第 6 页标题「深度思考工具箱」起笔 */}
			<音效 文件="05打字/typewriter-02.wav" 帧={1599} 音量={0.3} />
		</AbsoluteFill>
	);
};

const MainContentImpl: React.FC = () => {
	const frame = useCurrentFrame();
	const linePath = useMemo(() => genLinePath(), []);

	const scrollY = interpolate(frame,
		[228, 260, 585, 615, 860, 890, 1090, 1120, 1510, 1540],
		[0, PAGE2_OFFSET, PAGE2_OFFSET, PAGE3_OFFSET, PAGE3_OFFSET, PAGE4_OFFSET, PAGE4_OFFSET, PAGE5_OFFSET, PAGE5_OFFSET, PAGE6_OFFSET],
		{ extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.35, 0, 0.2, 1) },
	);

	const flyProg = interpolate(frame, [780, 860], [0, 1], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
	});
	const balloonX = 960;
	const balloonY = 250 - flyProg * 600;
	const swing = Math.sin(frame * 0.15) * 15;

	return (
		<div style={{ transform: `translateY(-${scrollY}px)`, width: '100%', height: '100%' }}>
			<svg width={1920} height={6000} style={{ position: 'absolute', overflow: 'visible' }}>
				<g transform="translate(0, 0)">
					<SketchPath path={PATH_CORE_BOX} startFrame={10} duration={15} stroke="#2c3e50" strokeWidth={4} />
					<SketchPath path={PATH_ARROW} startFrame={64} duration={16} stroke="#7f8c8d" strokeWidth={3} />
					<SketchPath path={PATH_CIRCLE} startFrame={93} duration={25} stroke="#e67e22" strokeWidth={3} />
					<SketchPath path={PATH_UNDERLINE} startFrame={118} duration={15} stroke="#e67e22" strokeWidth={3} />
					<SketchPath path={PATH_BUBBLE} startFrame={133} duration={25} stroke="#16a085" strokeWidth={3} />
					<SketchPath path={PATH_CHECKBOX} startFrame={184} duration={16} stroke="#2c3e50" strokeWidth={3} />
					<SketchPath path={PATH_CHECK} startFrame={213} duration={15} stroke="#27ae60" strokeWidth={4} />
				</g>
				<g transform={`translate(0, ${PAGE2_OFFSET})`}>
					<SketchPath path={`M ${CHART_X},80 L ${CHART_X},${CHART_Y} L ${CHART_X + 600},${CHART_Y}`} startFrame={275} duration={20} stroke="#7f8c8d" strokeWidth={3} />
					{CHART_DATA.map((d, i) => (
						<SketchPath key={i} path={genBarPath(i, d.value)} startFrame={295 + i * 15} duration={15} stroke="#bdc3c7" strokeWidth={2} />
					))}
					<SketchPath path={linePath} startFrame={385} duration={60} stroke="#e74c3c" strokeWidth={5} />
					<SketchPath path={PATH_USER_A} startFrame={460} duration={30} stroke="#2980b9" strokeWidth={4} />
					<SketchPath path={PATH_COMP_B} startFrame={490} duration={35} stroke="#27ae60" strokeWidth={4} />
					<SketchPath path={PATH_CONNECT} startFrame={525} duration={25} stroke="#8e44ad" strokeWidth={4} />
					<SketchPath path={PATH_THINK} startFrame={550} duration={25} stroke="#d35400" strokeWidth={3} fill="rgba(243, 156, 18, 0.1)" />
				</g>
				<g transform={`translate(0, ${PAGE3_OFFSET})`}>
					<SketchPath path={GEAR_OUTER} startFrame={667} duration={30} stroke="#7f8c8d" strokeWidth={3} />
					<SketchPath path={GEAR_INNER} startFrame={697} duration={15} stroke="#7f8c8d" strokeWidth={2} />
					<SketchPath path={CLOUD_PATH} startFrame={712} duration={20} stroke="#95a5a6" strokeWidth={2} fill="#ecf0f120" />

					{/* Balloon paths removed — now drawn in HTML div below */}
				</g>

				{/* Page 4 — Flowchart (sequential) */}
				<g transform={`translate(0, ${PAGE4_OFFSET})`}>
					<SketchPath path={FLOW_NODE_1} startFrame={905} duration={10} stroke="#2c3e50" strokeWidth={3} />
					<SketchPath path={FLOW_BRIDGE} startFrame={920} duration={8} stroke="#7f8c8d" strokeWidth={2} />
					<SketchPath path={FLOW_RNODE_1} startFrame={928} duration={8} stroke="#9b59b6" strokeWidth={3} />
					<SketchPath path={FLOW_ARROW_1} startFrame={941} duration={10} stroke="#7f8c8d" strokeWidth={2} />
					<SketchPath path={FLOW_NODE_2} startFrame={951} duration={10} stroke="#2980b9" strokeWidth={3} />
					<SketchPath path={FLOW_RARROW_1} startFrame={966} duration={10} stroke="#7f8c8d" strokeWidth={2} />
					<SketchPath path={FLOW_RNODE_2} startFrame={976} duration={8} stroke="#1abc9c" strokeWidth={3} />
					<SketchPath path={FLOW_ARROW_2} startFrame={991} duration={10} stroke="#7f8c8d" strokeWidth={2} />
					<SketchPath path={FLOW_NODE_3} startFrame={1001} duration={10} stroke="#27ae60" strokeWidth={3} />
					<SketchPath path={FLOW_RARROW_2} startFrame={1016} duration={10} stroke="#7f8c8d" strokeWidth={2} />
					<SketchPath path={FLOW_RNODE_3} startFrame={1026} duration={8} stroke="#d35400" strokeWidth={3} />
					<SketchPath path={FLOW_ARROW_3} startFrame={1041} duration={10} stroke="#7f8c8d" strokeWidth={2} />
					<SketchPath path={FLOW_NODE_4} startFrame={1051} duration={10} stroke="#e67e22" strokeWidth={3} />
				</g>

				{/* Page 5 — Tree + Jiangsu (strictly sequential) */}
				<g transform={`translate(0, ${PAGE5_OFFSET})`}>
					<SketchPath path={TREE_ROOT} startFrame={1137} duration={10} stroke="#555" strokeWidth={3} noFilter />
					<SketchPath path={TREE_L1} startFrame={1152} duration={20} stroke="#555" strokeWidth={2.5} noFilter />
					<SketchPath path={TREE_L2A} startFrame={1207} duration={15} stroke="#888" strokeWidth={2} noFilter />
					<SketchPath path={TREE_L2B} startFrame={1250} duration={15} stroke="#888" strokeWidth={2} noFilter />
					<SketchPath path={TREE_L2C} startFrame={1293} duration={15} stroke="#888" strokeWidth={2} noFilter />
					<TreeNodeCircle cx={300} cy={100} start={1147} color="#2c3e50" />
					<TreeNodeCircle cx={200} cy={260} start={1173} color="#2980b9" />
					<TreeNodeCircle cx={400} cy={260} start={1178} color="#27ae60" />
					<TreeNodeCircle cx={520} cy={260} start={1183} color="#e67e22" />
					<TreeNodeCircle cx={130} cy={370} start={1223} color="#8e44ad" />
					<TreeNodeCircle cx={270} cy={370} start={1231} color="#1abc9c" />
					<TreeNodeCircle cx={330} cy={370} start={1266} color="#e74c3c" />
					<TreeNodeCircle cx={470} cy={370} start={1274} color="#3498db" />
					<TreeNodeCircle cx={450} cy={370} start={1309} color="#f39c12" />
					<TreeNodeCircle cx={590} cy={370} start={1317} color="#9b59b6" />
				</g>

				{/* Page 6 — no paths here; all handled in HTML div SVGs with SvgPen */}
			</svg>

			{/* Page 1 */}
			<div style={{ position: 'absolute', top: 0, left: 0, width: 1920, height: 1080 }}>
				<SketchTextWithHand text="独立开发者脑暴画布" x={200} y={150} fontSize={56} color="#2c3e50" startFrame={0} duration={10} />
				<SketchHand path={PATH_CORE_BOX} startFrame={10} duration={15} />
				<SketchTextWithHand text="1. 核心定位: 移动端轻量级 IDE" x={200} y={310} fontSize={28} color="#34495e" startFrame={25} duration={13} />
				<SketchTextWithHand text="2. 目标平台: Android & iOS" x={200} y={380} fontSize={28} color="#34495e" startFrame={38} duration={13} />
				<SketchTextWithHand text="3. 核心卖点: 100% 离线编译运行" x={200} y={450} fontSize={28} color="#e74c3c" startFrame={51} duration={13} />
				<SketchHand path={PATH_ARROW} startFrame={64} duration={16} />
				<SketchTextWithHand text="杀手级功能" x={1020} y={210} fontSize={36} color="#d35400" startFrame={80} duration={13} />
				<SketchHand path={PATH_CIRCLE} startFrame={93} duration={25} />
				<SketchHand path={PATH_UNDERLINE} startFrame={118} duration={15} />
				<SketchHand path={PATH_BUBBLE} startFrame={133} duration={25} />
				<SketchTextWithHand text="* 优先跑通 C 语言与 Python" x={430} y={700} fontSize={22} color="#16a085" startFrame={158} duration={13} />
				<SketchTextWithHand text="不要一上来就搞复杂多语言架构！" x={430} y={740} fontSize={20} color="#7f8c8d" startFrame={171} duration={13} />
				<SketchHand path={PATH_CHECKBOX} startFrame={184} duration={16} />
				<SketchTextWithHand text="UI 框架原型设计 (Stitch 导出)" x={1070} y={682} fontSize={24} color="#34495e" startFrame={200} duration={13} />
				<SketchHand path={PATH_CHECK} startFrame={213} duration={15} />
			</div>

			{/* Page 2 */}
			<div style={{ position: 'absolute', top: PAGE2_OFFSET, left: 0, width: 1920, height: 1080 }}>
				<SketchTextWithHand text="上半年营收增长趋势" x={CHART_X} y={40} fontSize={36} color="#2c3e50" startFrame={260} duration={15} />
				<SketchHand path={`M ${CHART_X},80 L ${CHART_X},${CHART_Y} L ${CHART_X + 600},${CHART_Y}`} startFrame={275} duration={20} />
				{CHART_DATA.map((d, i) => (
					<SketchHand key={i} path={genBarPath(i, d.value)} startFrame={295 + i * 15} duration={15} />
				))}
				<SketchHand path={linePath} startFrame={385} duration={60} />
				{CHART_DATA.map((d, i) => (
					<SketchTextWithHand key={`xl-${i}`} text={d.label} x={CHART_X + i * SPACING + 25} y={CHART_Y + 15} fontSize={20} color="#7f8c8d" startFrame={295 + i * 15} />
				))}
				<LiveCounter start={385} duration={60} />
				<SketchTextWithHand text="核心技术演进路径" x={950} y={40} fontSize={36} color="#2c3e50" startFrame={445} duration={15} />
				<SketchHand path={PATH_USER_A} startFrame={460} duration={30} />
				<SketchTextWithHand text="开发者需求" x={875} y={330} fontSize={22} color="#2980b9" startFrame={490} />
				<SketchHand path={PATH_COMP_B} startFrame={491} duration={35} />
				<SketchTextWithHand text="云端生产力" x={1285} y={340} fontSize={22} color="#27ae60" startFrame={526} />
				<SketchHand path={PATH_CONNECT} startFrame={527} duration={25} />
				<SketchHand path={PATH_THINK} startFrame={552} duration={25} />
				<SketchTextWithHand text="灵感碰撞" x={1100} y={130} fontSize={20} color="#d35400" startFrame={577} duration={10} />
			</div>

			{/* Page 3 — Image + Gear + Cloud + Balloon (pen-follow on all) */}
			<div style={{ position: 'absolute', top: PAGE3_OFFSET, left: 0, width: 1920, height: 1080 }}>
				<ImageShadeReveal src="leijun-rmbg.png" startFrame={615} duration={52} />
				<SketchHand path={GEAR_OUTER} startFrame={667} duration={30} />
				<SketchHand path={GEAR_INNER} startFrame={697} duration={15} />
				<SketchHand path={CLOUD_PATH} startFrame={712} duration={20} />

				{/* Balloon group — drawn then flies upward in same div */}
				<div style={{
					position: 'absolute', left: 960, top: 570,
					transform: `translate(${frame >= 780 ? swing : 0}px, ${frame >= 780 ? -flyProg * 600 : 0}px)`,
				}}>
					<svg width={1920} height={1080} style={{ position: 'absolute', left: -960, top: -570, overflow: 'visible' }}>
						<SketchPath path={BALLOON_OUTLINE} startFrame={740} duration={22} stroke="#ff6b6b" strokeWidth={3} noFilter />
						<SketchPath path={BALLOON_STRING} startFrame={762} duration={8} stroke="#555" strokeWidth={2} noFilter />
						<SketchPath path={BALLOON_BASKET} startFrame={770} duration={10} stroke="#8b4513" strokeWidth={2.5} noFilter />
					</svg>
				</div>

				<SketchTextWithHand text="灵感放飞" x={1150} y={140} fontSize={32} color="#ff6b6b" startFrame={780} duration={12} />
			</div>

			{/* Page 4 — 技术趋势流程图 (strictly sequential, no overlap) */}
			<div style={{ position: 'absolute', top: PAGE4_OFFSET, left: 0, width: 1920, height: 1080 }}>
				<SketchTextWithHand text="生成式 AI 技术落地路径" x={150} y={60} fontSize={40} color="#2c3e50" startFrame={890} duration={15} />
				<SketchHand path={FLOW_NODE_1} startFrame={905} duration={10} />
				<SketchTextWithHand text="算力基础设施" x={260} y={165} fontSize={26} color="#2c3e50" startFrame={915} duration={6} />
				<SketchHand path={FLOW_BRIDGE} startFrame={921} duration={8} />
				<SketchHand path={FLOW_RNODE_1} startFrame={929} duration={8} />
				<SketchTextWithHand text="GPU 集群 → 混合精度训练" x={740} y={265} fontSize={22} color="#9b59b6" startFrame={937} duration={6} />
				<SketchHand path={FLOW_ARROW_1} startFrame={943} duration={10} />
				<SketchHand path={FLOW_NODE_2} startFrame={953} duration={10} />
				<SketchTextWithHand text="基础大模型" x={260} y={365} fontSize={26} color="#2980b9" startFrame={963} duration={6} />
				<SketchHand path={FLOW_RARROW_1} startFrame={969} duration={10} />
				<SketchHand path={FLOW_RNODE_2} startFrame={979} duration={8} />
				<SketchTextWithHand text="多模态理解 → 代码生成" x={740} y={465} fontSize={22} color="#1abc9c" startFrame={987} duration={6} />
				<SketchHand path={FLOW_ARROW_2} startFrame={993} duration={10} />
				<SketchHand path={FLOW_NODE_3} startFrame={1003} duration={10} />
				<SketchTextWithHand text="垂直行业应用" x={260} y={565} fontSize={26} color="#27ae60" startFrame={1013} duration={6} />
				<SketchHand path={FLOW_RARROW_2} startFrame={1019} duration={10} />
				<SketchHand path={FLOW_RNODE_3} startFrame={1029} duration={8} />
				<SketchTextWithHand text="智能客服 → 文档分析" x={740} y={665} fontSize={22} color="#d35400" startFrame={1037} duration={6} />
				<SketchHand path={FLOW_ARROW_3} startFrame={1043} duration={10} />
				<SketchHand path={FLOW_NODE_4} startFrame={1053} duration={10} />
				<SketchTextWithHand text="用户体验重构" x={260} y={765} fontSize={26} color="#e67e22" startFrame={1063} duration={6} />
			</div>

			{/* Page 5 — 知识树 + 江苏省 (sequential, each with pen hand) */}
			<div style={{ position: 'absolute', top: PAGE5_OFFSET, left: 0, width: 1920, height: 1080 }}>
				<SketchTextWithHand text="数字经济知识体系" x={200} y={50} fontSize={36} color="#2c3e50" startFrame={1120} duration={10} />
				<SketchTextWithHand text="数字经济" x={315} y={95} fontSize={24} color="#2c3e50" startFrame={1130} duration={7} />
				{/* Tree root */}
				<SketchHand path={TREE_ROOT} startFrame={1137} duration={10} />
				{/* L1 */}
				<SketchHand path={TREE_L1} startFrame={1152} duration={20} />
				<SketchTextWithHand text="数字产业化" x={100} y={255} fontSize={20} color="#2980b9" startFrame={1192} duration={5} />
				<SketchTextWithHand text="产业数字化" x={410} y={255} fontSize={20} color="#27ae60" startFrame={1197} duration={5} />
				<SketchTextWithHand text="数字化治理" x={530} y={255} fontSize={20} color="#e67e22" startFrame={1202} duration={5} />
				{/* L2A — strictly after L1 labels finish (1207) */}
				<SketchHand path={TREE_L2A} startFrame={1207} duration={15} />
				<SketchTextWithHand text="芯片" x={70} y={370} fontSize={17} color="#8e44ad" startFrame={1240} duration={5} />
				<SketchTextWithHand text="通信" x={210} y={370} fontSize={17} color="#1abc9c" startFrame={1245} duration={5} />
				{/* L2B — strictly after L2A labels finish (1250) */}
				<SketchHand path={TREE_L2B} startFrame={1250} duration={15} />
				<SketchTextWithHand text="金融" x={275} y={370} fontSize={17} color="#e74c3c" startFrame={1283} duration={5} />
				<SketchTextWithHand text="制造" x={490} y={370} fontSize={17} color="#3498db" startFrame={1288} duration={5} />
				{/* L2C — strictly after L2B labels finish (1293) */}
				<SketchHand path={TREE_L2C} startFrame={1293} duration={15} />
				<SketchTextWithHand text="政务" x={470} y={370} fontSize={17} color="#f39c12" startFrame={1326} duration={5} />
				<SketchTextWithHand text="安全" x={620} y={370} fontSize={17} color="#9b59b6" startFrame={1331} duration={5} />

				{/* Jiangsu section — after tree finishes (1336) */}
				<div style={{ position: 'absolute', left: 950, top: 20, width: 920, height: 1040 }}>
					<SketchTextWithHand text="江苏省数字经济版图" x={0} y={30} fontSize={36} color="#2c3e50" startFrame={1338} duration={10} />
					<div style={{ position: 'absolute', left: 100, top: 80, width: 500, height: 720, overflow: 'hidden' }}>
						<svg width="500" height="720" viewBox="650 230 25 30" style={{ overflow: 'visible' }}>
							<SketchPath path={JIANGSU_PATH} startFrame={1348} duration={40} stroke="#e74c3c" strokeWidth={0.4} noFilter />
							<SketchHand path={JIANGSU_PATH} startFrame={1348} duration={40} />
							<JiangsuBrushFill start={1388} />
							{CITY_DATA.map((city, i) => (
								<CityDot key={city.name} cx={city.cx} cy={city.cy} label={city.name} start={1423 + i * 5} />
							))}
						</svg>
					</div>
					<SketchTextWithHand text="GDP 12.8万亿" x={610} y={150} fontSize={28} color="#e74c3c" startFrame={1453} duration={5} />
					<SketchTextWithHand text="数字经济占比 >50%" x={610} y={200} fontSize={24} color="#2980b9" startFrame={1460} duration={5} />
					<SketchTextWithHand text="集成电路产量全国第一" x={610} y={250} fontSize={22} color="#27ae60" startFrame={1467} duration={5} />
					<SketchTextWithHand text="苏州: 电子信息产业基地" x={610} y={320} fontSize={20} color="#555" startFrame={1475} duration={5} />
					<SketchTextWithHand text="南京: 软件信息服务业中心" x={610} y={360} fontSize={20} color="#555" startFrame={1482} duration={5} />
					<SketchTextWithHand text="无锡: 物联网产业高地" x={610} y={400} fontSize={20} color="#555" startFrame={1489} duration={5} />
					<SketchTextWithHand text="常州: 新能源产业新城" x={610} y={440} fontSize={20} color="#555" startFrame={1496} duration={5} />
				</div>
			</div>

			{/* Page 6 — 深度思考工具箱 (lucide icons + rough decorative frames) */}
			<div style={{ position: 'absolute', top: PAGE6_OFFSET, left: 0, width: 1920, height: 1080 }}>
				<SketchTextWithHand text="深度思考工具箱" x={150} y={60} fontSize={40} color="#2c3e50" startFrame={1545} duration={12} />

				{/* Card 1: 创新洞察 — Lightbulb */}
				<div style={{ position: 'absolute', left: 80, top: 170, width: 520, height: 440 }}>
					<svg width="520" height="440" style={{ position: 'absolute', top: 0, left: 0 }}>
						<SketchPath path="M 15,15 L 505,15 L 505,425 L 15,425 Z" startFrame={1560} duration={15} stroke="#e67e22" strokeWidth={2.5} noFilter />
						<SketchPath path="M 5,5 L 515,5 L 515,435 L 5,435 Z" startFrame={1562} duration={12} stroke="#f39c12" strokeWidth={1} noFilter />
					</svg>
					<div style={{ position: 'absolute', left: 155, top: 25, filter: 'url(#handdrawn-sketch)' }}>
						<Lightbulb size={200} color="#e67e22" strokeWidth={1.2} />
					</div>
					<SketchTextWithHand text="创新洞察" x={200} y={260} fontSize={32} color="#e67e22" startFrame={1580} duration={8} />
					<SketchTextWithHand text="发现未被满足的需求" x={140} y={310} fontSize={20} color="#7f8c8d" startFrame={1592} duration={10} />
					<SketchTextWithHand text="从用户痛点出发，挖掘深层需求" x={120} y={345} fontSize={17} color="#95a5a6" startFrame={1602} duration={10} />
				</div>

				{/* Card 2: 深度调研 — Search */}
				<div style={{ position: 'absolute', left: 700, top: 170, width: 520, height: 440 }}>
					<svg width="520" height="440" style={{ position: 'absolute', top: 0, left: 0 }}>
						<SketchPath path="M 15,15 L 505,15 L 505,425 L 15,425 Z" startFrame={1615} duration={15} stroke="#3498db" strokeWidth={2.5} noFilter />
						<SketchPath path="M 5,5 L 515,5 L 515,435 L 5,435 Z" startFrame={1617} duration={12} stroke="#5dade2" strokeWidth={1} noFilter />
					</svg>
					<div style={{ position: 'absolute', left: 155, top: 25, filter: 'url(#handdrawn-sketch)' }}>
						<Search size={200} color="#3498db" strokeWidth={1.2} />
					</div>
					<SketchTextWithHand text="深度调研" x={200} y={260} fontSize={32} color="#3498db" startFrame={1635} duration={8} />
					<SketchTextWithHand text="从数据中挖掘真相" x={140} y={310} fontSize={20} color="#7f8c8d" startFrame={1647} duration={10} />
					<SketchTextWithHand text="定量分析 + 定性洞察，交叉验证" x={120} y={345} fontSize={17} color="#95a5a6" startFrame={1657} duration={10} />
				</div>

				{/* Card 3: 数据趋势 — BarChart3 + data cards */}
				<div style={{ position: 'absolute', left: 1320, top: 170, width: 520, height: 440 }}>
					<svg width="520" height="440" style={{ position: 'absolute', top: 0, left: 0 }}>
						<SketchPath path="M 15,15 L 505,15 L 505,425 L 15,425 Z" startFrame={1670} duration={15} stroke="#e74c3c" strokeWidth={2.5} noFilter />
						<SketchPath path="M 5,5 L 515,5 L 515,435 L 5,435 Z" startFrame={1672} duration={12} stroke="#e77" strokeWidth={1} noFilter />
					</svg>
					<div style={{ position: 'absolute', left: 155, top: 25, filter: 'url(#handdrawn-sketch)' }}>
						<BarChart3 size={200} color="#e74c3c" strokeWidth={1.2} />
					</div>
					<SketchTextWithHand text="数据趋势" x={200} y={260} fontSize={32} color="#e74c3c" startFrame={1690} duration={8} />
					<SketchTextWithHand text="用数据驱动决策" x={140} y={310} fontSize={20} color="#7f8c8d" startFrame={1702} duration={10} />
					<div style={{ position: 'absolute', left: 30, top: 340 }}>
						<SketchTextWithHand text="↑ 营收增长 23.6%" x={0} y={0} fontSize={18} color="#e74c3c" startFrame={1715} duration={8} />
					</div>
					<div style={{ position: 'absolute', left: 30, top: 370 }}>
						<SketchTextWithHand text="→ 用户增长 47.2%" x={0} y={0} fontSize={18} color="#3498db" startFrame={1725} duration={8} />
					</div>
					<div style={{ position: 'absolute', left: 30, top: 400 }}>
						<SketchTextWithHand text="• 市场渗透率同比 +12.4%" x={0} y={0} fontSize={16} color="#7f8c8d" startFrame={1735} duration={8} />
					</div>
					<div style={{ position: 'absolute', left: 30, top: 430 }}>
						<SketchTextWithHand text="• NPS 净推荐值 68" x={0} y={0} fontSize={16} color="#7f8c8d" startFrame={1745} duration={8} />
					</div>
				</div>
			</div>
		</div>
	);
};

const textUnderline = (x: number, y: number, text: string, fontSize: number, isEnglish?: boolean): string => {
	const w = text.length * (isEnglish ? fontSize * 0.6 : fontSize * 0.9);
	return `M ${x},${y + fontSize + 6} L ${x + w},${y + fontSize + 6}`;
};

const SketchTextWithHand: React.FC<{
	text: string; x: number; y: number; fontSize?: number; color?: string;
	startFrame: number; duration?: number; isEnglish?: boolean;
}> = ({ text, x, y, fontSize = 28, color = '#2c3e50', startFrame, duration = 1, isEnglish = false }) => {
	const frame = useCurrentFrame();
	if (frame < startFrame) return null;
	const chars = text.split('');
	const charsToShow = duration <= 1 ? chars.length
		: Math.min(chars.length, Math.ceil(((frame - startFrame) / duration) * chars.length));
	const ulPath = textUnderline(x, y, text, fontSize, isEnglish);
	return (
		<>
			{frame < startFrame + duration && (
				<SketchHand path={ulPath} startFrame={startFrame} duration={duration} />
			)}
			<div style={{ position: 'absolute', left: x, top: y,
				fontFamily: isEnglish ? '"Segoe Print", "Comic Sans MS", cursive' : '"Microsoft YaHei", "PingFang SC", "SimHei", sans-serif',
				fontSize: `${fontSize}px`, color, letterSpacing: '0.05em', filter: 'url(#handdrawn-sketch)' }}>
				{chars.slice(0, charsToShow).map((char, i) => (
					<span key={i} style={{ display: 'inline-block',
						transform: `translate(${Math.round(pseudoRandom(startFrame + i * 7) * 1.5)}px, ${Math.round(pseudoRandom(startFrame + i * 13) * 1.5)}px) rotate(${Math.round(pseudoRandom(startFrame + i * 19) * 2) - 1}deg)` }}>
						{char}
					</span>
				))}
			</div>
		</>
	);
};

const SvgPen: React.FC<{ path: string; startFrame: number; duration: number }> = ({ path, startFrame, duration }) => {
	const frame = useCurrentFrame();
	const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
		easing: Easing.bezier(0.4, 0, 0.2, 1),
	});
	const props = useMemo(() => new svgPathProperties(path), [path]);
	const coords = useMemo(() => {
		try { return props.getPointAtLength(props.getTotalLength() * progress); }
		catch { return { x: 0, y: 0 }; }
	}, [props, progress]);
	if (frame < startFrame || frame > startFrame + duration) return null;
	return (
		<g transform={`translate(${coords.x - 54}, ${coords.y - 49}) rotate(-10 54 49)`}>
			<image href={staticFile('pen-transparent.png')} width={150} height={120} />
		</g>
	);
};

const TreeNodeCircle: React.FC<{ cx: number; cy: number; start: number; color: string }> = ({ cx, cy, start, color }) => {
	const frame = useCurrentFrame();
	const s = interpolate(frame, [start, start + 8], [0, 1], {
		extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
	});
	if (frame < start) return null;
	return <circle cx={cx} cy={cy} r={8} fill={color} transform={`scale(${s})`} style={{ transformOrigin: `${cx}px ${cy}px` }} />;
};
