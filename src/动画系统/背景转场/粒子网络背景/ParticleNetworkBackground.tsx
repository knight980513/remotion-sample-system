import React, { useRef, useEffect, useState } from 'react';
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender } from 'remotion';

const WIDTH = 1920;
const HEIGHT = 1080;
const PARTICLE_COUNT = 100;
const CONNECTION_DIST = 150;
const CONNECTION_DIST_SQ = CONNECTION_DIST * CONNECTION_DIST;

// 确定性伪随机：多 tab 并行渲染时粒子位置保持一致，避免成片里粒子跳变
const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const rand = mulberry32(20260101);
const particles = Array.from({ length: PARTICLE_COUNT }).map(() => ({
	x: rand() * WIDTH,
	y: rand() * HEIGHT,
	vx: (rand() - 0.5) * 0.4,
	vy: (rand() - 0.5) * 0.4,
}));

export const ParticleNetworkBackground: React.FC = () => {
	const frame = useCurrentFrame();
	const canvasRef = useRef<HTMLCanvasElement>(null);
	// canvas 是命令式绘制：必须让 Remotion 等这一帧画完再截图，否则会拍到空白
	const [handle] = useState(() => delayRender('ParticleNetworkBackground draw'));

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) {
			continueRender(handle);
			return;
		}
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			continueRender(handle);
			return;
		}

		// Compute current positions
		const positions = particles.map(p => ({
			x: ((p.x + p.vx * frame * 2) % WIDTH + WIDTH) % WIDTH,
			y: ((p.y + p.vy * frame * 2) % HEIGHT + HEIGHT) % HEIGHT,
		}));

		// Clear
		ctx.clearRect(0, 0, WIDTH, HEIGHT);

		// Draw connections — batch into single path for GPU efficiency
		ctx.lineWidth = 1;
		ctx.beginPath();
		for (let i = 0; i < positions.length; i++) {
			const a = positions[i];
			for (let j = i + 1; j < positions.length; j++) {
				const b = positions[j];
				const dx = a.x - b.x;
				const dy = a.y - b.y;
				const distSq = dx * dx + dy * dy;
				if (distSq > CONNECTION_DIST_SQ) continue;
				const alpha = 0.15 * (1 - Math.sqrt(distSq) / CONNECTION_DIST);
				ctx.strokeStyle = `rgba(0,150,255,${alpha})`;
				ctx.moveTo(a.x, a.y);
				ctx.lineTo(b.x, b.y);
			}
		}
		ctx.stroke();

		// Draw particles — batch into single path
		ctx.fillStyle = 'rgba(0,150,255,0.6)';
		ctx.beginPath();
		for (const p of positions) {
			ctx.moveTo(p.x + 2, p.y);
			ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
		}
		ctx.fill();
		continueRender(handle);
	}, [frame, handle]);

	return (
		<AbsoluteFill style={{ background: '#0a0a0a' }}>
			<canvas ref={canvasRef} width={WIDTH} height={HEIGHT} style={{ width: '100%', height: '100%' }} />
		</AbsoluteFill>
	);
};
