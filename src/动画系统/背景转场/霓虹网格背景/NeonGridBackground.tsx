import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

export const NeonGridBackground: React.FC = () => {
	const frame = useCurrentFrame();
	const offset = (frame * 4) % 60;

	return (
		<AbsoluteFill
			style={{
				background: '#080710',
				overflow: 'hidden',
				perspective: '500px',
			}}
		>
			<div
				style={{
					position: 'absolute',
					width: '300%',
					height: '300%',
					left: '-100%',
					top: '-100%',
					transform: 'rotateX(70deg)',
					backgroundImage: `
						linear-gradient(rgba(0,242,254,0.12) 1px, transparent 1px),
						linear-gradient(90deg, rgba(0,242,254,0.12) 1px, transparent 1px)
					`,
					backgroundSize: '60px 60px',
					backgroundPosition: `0 ${offset}px`,
				}}
			/>
			<div
				style={{
					position: 'absolute',
					inset: 0,
					background:
						'radial-gradient(circle at center, transparent 40%, rgba(0,0,0,0.5))',
				}}
			/>
		</AbsoluteFill>
	);
};
