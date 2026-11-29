import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing, staticFile, Audio, Sequence } from 'remotion';

// 音效辅助组件：在指定全局帧播放音效库音效，不参与画面渲染
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);
import { svgPathProperties } from 'svg-path-properties';
import { 本地字体 } from "../../../字体/本地字体";
import { calculateDrift } from '../../物理/behaviors/Drift';

const maShanZheng = 本地字体('Ma Shan Zheng', 'fonts/MaShanZheng-Regular.ttf');

const pseudoRandom = (seed: number): number => {
	const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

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

const PATH_CLIENT_BOX = 'M 150,450 L 450,450 L 450,650 L 150,650 Z';
const PATH_REQ_ARROW = 'M 450,550 L 780,550 M 760,530 L 780,550 L 760,570';
const PATH_API_BOX = 'M 800,450 L 1120,450 L 1120,650 L 800,650 Z';
const PATH_DATA_ARROW = 'M 1120,550 L 1450,550 M 1430,530 L 1450,550 L 1430,570';
const PATH_DB_BOX = 'M 1470,450 L 1770,450 L 1770,650 L 1470,650 Z';

const TEXT_TITLE = 'M 100,180 L 500,180';
const TEXT_SUBTITLE = 'M 430,215 L 860,215';
const TEXT_CLIENT = 'M 170,555 L 475,555';
const TEXT_REQ = 'M 500,520 L 760,520';
const TEXT_API = 'M 865,555 L 1110,555';
const TEXT_DATA = 'M 1180,520 L 1400,520';
const TEXT_DB = 'M 1495,555 L 1790,555';

const FeatherBlowing: React.FC<{ frame: number }> = ({ frame }) => {
  const windStart = 165;
  const windStrength = frame > windStart
    ? interpolate(frame, [windStart, windStart + 40], [0, 4], { extrapolateRight: 'clamp' })
    : 0;
  const drift = calculateDrift(frame, windStart, windStrength);
  const opacity = interpolate(frame, [windStart + 30, windStart + 50], [1, 0.3], { extrapolateRight: 'clamp' });

  return (
    <div style={{
      position: 'absolute', left: 300, top: 500,
      transform: `translate(${drift.x}px, ${drift.y}px) rotate(${drift.rotation}deg)`,
      opacity,
      filter: 'url(#handdrawn-sketch)', pointerEvents: 'none',
    }}>
      <svg width="50" height="16" viewBox="0 0 50 16">
        <path d="M0,8 C16,-8 33,-8 50,8 C33,24 16,24 0,8" fill="#a5d8ff" stroke="#5d4037" strokeWidth="1.5" />
      </svg>
    </div>
  );
};

export const ApiExplainerScene: React.FC = () => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{ backgroundColor: '#fbf8f3', overflow: 'hidden' }}>
			<HandDrawnFilter />

			<AbsoluteFill style={{
				backgroundImage: `url('https://www.transparenttextures.com/patterns/paper-fibers.png')`,
				opacity: 0.08,
				mixBlendMode: 'multiply',
				pointerEvents: 'none',
			}} />

			<svg style={{ position: 'absolute', width: '100%', height: '100%', overflow: 'visible' }}>
				<SketchPath path={PATH_CLIENT_BOX} startFrame={32} duration={25} stroke="#2d3436" />
				<SketchPath path={PATH_REQ_ARROW} startFrame={71} duration={20} stroke="#e67e22" strokeWidth={4} />
				<SketchPath path={PATH_API_BOX} startFrame={103} duration={25} stroke="#2d3436" />
				<SketchPath path={PATH_DATA_ARROW} startFrame={142} duration={20} stroke="#e67e22" strokeWidth={4} />
				<SketchPath path={PATH_DB_BOX} startFrame={174} duration={25} stroke="#2d3436" />
			</svg>

			<StopMotionText text="什么是 API ？" x={100} y={150} fontSize={64} color="#5d4037" startFrame={0} duration={15} />
			<WhiteboardHand path={TEXT_TITLE} startFrame={0} duration={15} />

			<StopMotionText text="—— 用餐馆服务员来打个比方" x={430} y={185} fontSize={28} color="#8d6e63" startFrame={16} duration={15} />
			<WhiteboardHand path={TEXT_SUBTITLE} startFrame={16} duration={15} />

			<WhiteboardHand path={PATH_CLIENT_BOX} startFrame={32} duration={25} />
			<WhiteboardHand path={PATH_REQ_ARROW} startFrame={71} duration={20} />
			<WhiteboardHand path={PATH_API_BOX} startFrame={103} duration={25} />
			<WhiteboardHand path={PATH_DATA_ARROW} startFrame={142} duration={20} />
			<WhiteboardHand path={PATH_DB_BOX} startFrame={174} duration={25} />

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

			{/* 🪶 羽毛数据流隐喻 — 从 Client 吹向 Database */}
			<FeatherBlowing frame={frame} />

			{/* 音效层（不参与画面）：三个盒子结构重复，只配核心 API 盒；羽毛飘动属持续氛围动画，不配音 */}
			{/* 第 0 帧：标题「什么是 API？」起笔 */}
			<音效 文件="05打字/keypress-01.wav" 帧={0} 音量={0.3} />
			{/* 第 71 帧：请求箭头快速划出（点菜 API Request） */}
			<音效 文件="01转场/whoosh-03.wav" 帧={71} 音量={0.3} />
			{/* 第 103 帧：核心 API 盒子开始绘制 */}
			<音效 文件="05打字/keypress-01.wav" 帧={103} 音量={0.25} />
			{/* 第 142 帧：数据箭头快速划出（向厨房传达指令） */}
			<音效 文件="01转场/whoosh-03.wav" 帧={142} 音量={0.3} />
		</AbsoluteFill>
	);
};
