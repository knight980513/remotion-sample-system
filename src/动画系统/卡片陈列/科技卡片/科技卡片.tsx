import React from 'react';
import {
	AbsoluteFill,
	Audio,
	Sequence,
	useCurrentFrame,
	interpolate,
	spring,
	useVideoConfig,
	staticFile,
} from 'remotion';

// 音效辅助组件：在指定全局帧播放一次音效，不参与画面布局
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
	<Sequence from={帧} durationInFrames={90} layout="none">
		<Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
	</Sequence>
);

interface TechCardProps {
	/** 主色调（电光蓝） */
	primary?: string;
	/** 次色调（赛博紫） */
	secondary?: string;
}

export const TechCard: React.FC<TechCardProps> = ({
	primary = '#00f2ff',
	secondary = '#7000ff',
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();

	// 呼吸灯效果：0.4 到 0.7 之间的不透明度震荡
	const glowOpacity = interpolate(Math.sin(frame / 20), [-1, 1], [0.4, 0.7]);

	// 进场动画：缩放进入
	const entrance = spring({frame, fps, config: {damping: 12}});

	return (
		<AbsoluteFill
			style={{
				backgroundColor: '#000',
				justifyContent: 'center',
				alignItems: 'center',
				perspective: '1000px',
			}}
		>
			{/* A. 底部弥散光层 (Bloom Effect) */}
			<div
				style={{
					position: 'absolute',
					width: 300,
					height: 420,
					background: `radial-gradient(circle, ${secondary} 0%, ${primary} 100%)`,
					filter: 'blur(70px)',
					opacity: glowOpacity,
					transform: `scale(${entrance})`,
				}}
			/>

			{/* B. 单纯卡片：轻微透明，透出背后弥散光 */}
			<div
				style={{
					width: 260,
					height: 380,
					borderRadius: 30,
					position: 'relative',
					transform: `scale(${entrance})`,
					boxShadow:
						'0 24px 60px rgba(0,0,0,0.45), 0 0 46px rgba(112,0,255,0.16)',
					background:
						'linear-gradient(160deg, rgba(130,150,255,0.16) 0%, rgba(60,52,120,0.28) 50%, rgba(18,16,38,0.36) 100%)',
					backdropFilter: 'blur(18px)',
					WebkitBackdropFilter: 'blur(18px)',
				}}
			/>

			{/* C. 顶层玻璃微光 */}
			<div
				style={{
					position: 'absolute',
					top: '50%',
					left: '50%',
					width: 260,
					height: 380,
					transform: 'translate(-50%, -50%)',
					pointerEvents: 'none',
					zIndex: 10,
					background:
						'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 45%, transparent 60%, rgba(0,242,255,0.05) 100%)',
					borderRadius: 30,
				}}
			/>

			{/* 音效层：呼吸灯为持续氛围动画不配音，只对齐卡片入场这一次物理事件 */}
			{/* 帧0 卡片 spring 弹入（damping 12 带过冲回弹） */}
			<音效 文件="03弹跳/boing-01.wav" 帧={0} 音量={0.4} />
		</AbsoluteFill>
	);
};
