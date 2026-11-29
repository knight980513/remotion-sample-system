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
		relativeFrame,
		[0, duration],
		[0, 1],
		{
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
			easing: easing,
		}
	);

	const TILT_ANGLE = -12;

	const isFromRight = data.from === 'top-right';
	const startX = isFromRight ? width : -width;
	const startY = isFromRight ? -200 : 200;

	const tx = interpolate(progress, [0, 1], [startX, 0]);
	const ty = interpolate(progress, [0, 1], [startY, 0]);

	return (
		<div
			style={{
				position: 'absolute',
				top: `${22 + index * 18}%`,
				width: '100%',
				transform: `translateX(${tx}px) translateY(${ty}px)`,
				display: 'flex',
				justifyContent: 'center',
				opacity: interpolate(progress, [0, 0.2], [0, 1]),
			}}
		>
			<div
				style={{
					transform: `rotate(${TILT_ANGLE}deg) skewX(${TILT_ANGLE}deg)`,
					backgroundColor: '#000',
					border: '5px solid #fff',
					padding: '12px 60px',
					boxShadow: '15px 15px 0px rgba(0,0,0,0.8)',
					display: 'inline-block',
				}}
			>
				<span
					style={{
						fontSize: 80,
						fontWeight: 900,
						color: data.color,
						whiteSpace: 'nowrap',
						fontFamily: 'Impact, Arial Black, sans-serif',
						letterSpacing: '2px',
						textShadow: '3px 3px 0px #000',
					}}
				>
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
			{/* 音效：第一条标语牌斜切快速滑入 */}
			<音效 文件="01转场/whoosh-03.wav" 帧={0} 音量={0.3} />
			{/* 音效：第一条标语牌 hard 模式急停砸定（15帧滑入，约帧9停稳） */}
			<音效 文件="02冲击/impact-02.wav" 帧={9} 音量={0.55} />
			{/* 音效：最终目标句标语牌斜切入场（收尾节奏点） */}
			<音效 文件="01转场/whoosh-03.wav" 帧={36} 音量={0.3} />
		</AbsoluteFill>
	);
};
