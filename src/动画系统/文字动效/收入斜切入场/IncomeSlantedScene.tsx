import React from 'react';
import {
	AbsoluteFill,
	interpolate,
	Easing,
	spring,
	useCurrentFrame,
	useVideoConfig,
	Audio,
	Sequence,
	staticFile,
} from 'remotion';

// 音效辅助组件：在指定全局帧播放音效库音效（不参与画面布局）
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
	<Sequence from={帧} durationInFrames={90} layout="none">
		<Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
	</Sequence>
);

interface Item {
	lines: string[];
	color: string;
	index: number;
}

const ITEMS: Omit<Item, 'index'>[] = [
	{
		lines: ['为什么收入1000以下的', '大部分是16-60岁的适龄者？'],
		color: '#FFB347',
	},
	{
		lines: ['同样收入1000以下', '有37%是就业人群'],
		color: '#5CE1E6',
	},
	{
		lines: ['五千块月薪以上只有0.36亿人'],
		color: '#FF6B35',
	},
];

const TILT = -12;
const STAGGER = 20;
const ENTRY_FRAMES = 16;

const SlantedCard: React.FC<{ item: Item; frame: number; width: number }> = ({
	item,
	frame,
	width,
}) => {
	const { lines, color, index } = item;
	const startFrame = index * STAGGER;
	const relative = frame - startFrame;

	const progress = interpolate(relative, [0, ENTRY_FRAMES], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.bezier(0.16, 1, 0.3, 1),
	});

	const fromRight = index % 2 === 0;
	const startX = fromRight ? width : -width;
	const startY = fromRight ? -180 : 180;
	const tx = interpolate(progress, [0, 1], [startX, 0]);
	const ty = interpolate(progress, [0, 1], [startY, 0]);

	const bounce = spring({
		frame: relative - ENTRY_FRAMES,
		fps: 30,
		config: { stiffness: 140, damping: 14, mass: 0.6 },
	});
	const overshootX = interpolate(bounce, [0, 1], [0, fromRight ? -12 : 12]);

	const opacity = interpolate(relative, [0, 6, ENTRY_FRAMES], [0, 0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<div
			style={{
				position: 'absolute',
				top: `${10 + index * 26}%`,
				width: '100%',
				display: 'flex',
				justifyContent: 'center',
				transform: `translateX(calc(${tx}px + ${overshootX}px)) translateY(${ty}px)`,
				opacity,
			}}
		>
			<div
				style={{
					transform: `rotate(${TILT}deg)`,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					background: 'rgba(0,0,0,0.7)',
					borderLeft: `6px solid ${color}`,
					padding: '14px 48px',
					backdropFilter: 'blur(6px)',
					boxShadow: `0 0 30px ${color}33, 8px 8px 0px rgba(0,0,0,0.5)`,
				}}
			>
				<span
					style={{
						fontSize: 52,
						fontWeight: 800,
						color: '#fff',
						fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
						whiteSpace: 'nowrap',
						letterSpacing: '1px',
						textShadow: `0 0 12px ${color}44`,
					}}
				>
					{lines[0]}
				</span>
				{lines[1] && (
					<span
						style={{
							fontSize: 52,
							fontWeight: 800,
							color,
							fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
							whiteSpace: 'nowrap',
							marginTop: 6,
							letterSpacing: '1px',
							textShadow: `0 0 20px ${color}66`,
						}}
					>
						{lines[1]}
					</span>
				)}
			</div>
		</div>
	);
};

export const IncomeSlantedScene: React.FC = () => {
	const frame = useCurrentFrame();
	const { width } = useVideoConfig();

	return (
		<AbsoluteFill
			style={{
				background: '#00B300',
				overflow: 'hidden',
			}}
		>
			{ITEMS.map((data, i) => (
				<SlantedCard key={i} item={{ ...data, index: i }} frame={frame} width={width} />
			))}
			{/* 音效：第一条标题条从右侧斜切快速滑入 */}
			<音效 文件="01转场/whoosh-03.wav" 帧={0} 音量={0.3} />
			{/* 音效：第一条标题条滑到位后 spring 回弹落位定住 */}
			<音效 文件="02冲击/impact-01.wav" 帧={16} 音量={0.5} />
			{/* 音效：最后一条关键信息条（0.36亿人）斜切滑入 */}
			<音效 文件="01转场/whoosh-03.wav" 帧={40} 音量={0.3} />
			{/* 音效：最后一条信息条落位定住（收尾节奏点） */}
			<音效 文件="02冲击/impact-01.wav" 帧={56} 音量={0.5} />
		</AbsoluteFill>
	);
};
