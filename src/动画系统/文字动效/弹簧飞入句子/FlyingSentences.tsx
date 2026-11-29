import React from 'react';
import {
	AbsoluteFill,
	Audio,
	Sequence,
	staticFile,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';

// 音效辅助组件：按全局帧号触发一次音效，不参与画面布局
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
	<Sequence from={帧} durationInFrames={90} layout="none">
		<Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
	</Sequence>
);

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

			{/* 音效：第一句从右上快速飞入 */}
			<音效 文件="01转场/whoosh-01.wav" 帧={0} 音量={0.3} />
			{/* 音效：第一句"急刹"硬停落定（临界阻尼约13帧刹停） */}
			<音效 文件="02冲击/impact-01.wav" 帧={13} 音量={0.5} />
			{/* 音效：末句从左下缓慢滑入，优雅降落 */}
			<音效 文件="01转场/whoosh-02.wav" 帧={45} 音量={0.25} />
		</AbsoluteFill>
	);
};
