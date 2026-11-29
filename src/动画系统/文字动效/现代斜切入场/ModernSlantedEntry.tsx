import React from 'react';
import {
	AbsoluteFill,
	interpolate,
	Easing,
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
		relativeFrame,
		[0, duration],
		[0, 1],
		{
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
			easing: easing,
		}
	);

	const isFromRight = data.from === 'top-right';
	const startX = isFromRight ? width : -width;
	const startY = isFromRight ? -150 : 150;

	const tx = interpolate(progress, [0, 1], [startX, 0]);
	const ty = interpolate(progress, [0, 1], [startY, 0]);

	const TILT = -15;

	return (
		<div
			style={{
				position: 'absolute',
				top: `${20 + index * 18}%`,
				width: '100%',
				transform: `translateX(${tx}px) translateY(${ty}px)`,
				display: 'flex',
				justifyContent: isFromRight ? 'flex-end' : 'flex-start',
				padding: '0 10%',
				opacity: interpolate(progress, [0, 0.1], [0, 1]),
			}}
		>
			<div
				style={{
					display: 'flex',
					alignItems: 'center',
					transform: `rotate(${TILT}deg)`,
					backgroundColor: 'rgba(255, 255, 255, 0.05)',
					backdropFilter: 'blur(10px)',
					borderLeft: !isFromRight ? `8px solid ${data.color}` : 'none',
					borderRight: isFromRight ? `8px solid ${data.color}` : 'none',
					padding: '10px 40px',
					minWidth: '600px',
					boxShadow: `0 10px 30px rgba(0,0,0,0.3)`,
				}}
			>
				<span
					style={{
						fontSize: 64,
						fontWeight: 800,
						color: '#fff',
						fontFamily: 'system-ui, -apple-system, sans-serif',
						letterSpacing: '1px',
						textShadow: `0 0 20px ${data.color}66`,
					}}
				>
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
			{/* 音效：第一条栏目 hard 模式斜切快速滑入 */}
			<音效 文件="01转场/whoosh-03.wav" 帧={0} 音量={0.3} />
			{/* 音效：第一条栏目 hard 模式急停砸定（18帧滑入，约帧10停稳） */}
			<音效 文件="02冲击/impact-02.wav" 帧={10} 音量={0.55} />
			{/* 音效：最后一条栏目斜切入场（收尾节奏点） */}
			<音效 文件="01转场/whoosh-03.wav" 帧={36} 音量={0.3} />
		</AbsoluteFill>
	);
};
