import React, {useRef, useEffect} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';

interface PerspectiveGridProps {
	gridColor?: string;
	bgColor?: string;
	speed?: number;
	gridSize?: number;
	fov?: number;
	maxDepth?: number;
}

export const PerspectiveGrid: React.FC<PerspectiveGridProps> = ({
	gridColor = '#c9c9c9',
	bgColor = '#f5f5f5',
	speed = 3,
	gridSize = 24,
	fov = 640,
	maxDepth = 2600,
}) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();

	// Size canvas ONCE (empty deps) — avoids reallocation every frame
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas || typeof window === 'undefined') return;
		const dpr = window.devicePixelRatio || 1;
		canvas.width = width * dpr;
		canvas.height = height * dpr;
		const ctx = canvas.getContext('2d');
		if (ctx) ctx.scale(dpr, dpr);
	}, [width, height]);

	// Draw only — canvas size is stable
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas || typeof window === 'undefined') return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const cx = width / 2;
		const cy = height / 2;
		const zNear = 60;
		const zFar = maxDepth;
		const X = (cx / fov) * zNear;
		const Y = (cy / fov) * zNear;

		ctx.fillStyle = bgColor;
		ctx.fillRect(0, 0, width, height);

		const offset = (frame * speed) % gridSize;
		const depthCount = Math.max(1, Math.floor((zFar - zNear) / gridSize));
		const zAt = (k: number) => {
			let z = zNear + k * gridSize - offset;
			if (z < zNear) z += depthCount * gridSize;
			return z;
		};

		const clamp = (v: number, a: number, b: number) =>
			Math.min(b, Math.max(a, v));

		// Cross-lines: batch per depth level (4 lines per beginPath)
		for (let k = 0; k <= depthCount; k++) {
			const z = zAt(k);
			const scale = fov / z;
			const depthFade = clamp(1 - z / zFar, 0, 1);

			ctx.strokeStyle = gridColor;
			ctx.globalAlpha = 0.1 + depthFade * 0.5;
			ctx.lineWidth = clamp(scale * 0.15, 0.5, 2.2);
			ctx.beginPath();
			ctx.moveTo(0, cy + Y * scale);
			ctx.lineTo(width, cy + Y * scale);
			ctx.moveTo(0, cy - Y * scale);
			ctx.lineTo(width, cy - Y * scale);
			ctx.moveTo(cx - X * scale, 0);
			ctx.lineTo(cx - X * scale, height);
			ctx.moveTo(cx + X * scale, 0);
			ctx.lineTo(cx + X * scale, height);
			ctx.stroke();
		}

		// Rays: batch ALL rays into single beginPath/stroke (was 2*beginPath per ray)
		ctx.strokeStyle = gridColor;
		ctx.globalAlpha = 0.34;
		ctx.lineWidth = 0.9;
		const rayStep = gridSize;
		const nX = Math.ceil(X / rayStep);
		const nY = Math.ceil(Y / rayStep);

		ctx.beginPath();
		for (let i = -nX; i <= nX; i++) {
			const x = i * rayStep;
			const nx = cx + x * (fov / zNear);
			ctx.moveTo(cx, cy);
			ctx.lineTo(nx, height);
			ctx.moveTo(cx, cy);
			ctx.lineTo(nx, 0);
		}
		for (let j = -nY; j <= nY; j++) {
			const y = j * rayStep;
			const ny = cy + y * (fov / zNear);
			ctx.moveTo(cx, cy);
			ctx.lineTo(0, ny);
			ctx.moveTo(cx, cy);
			ctx.lineTo(width, ny);
		}
		ctx.stroke();

		ctx.globalAlpha = 1;

		// Vignette
		const vig = ctx.createRadialGradient(
			cx, cy, Math.min(width, height) * 0.35,
			cx, cy, Math.max(width, height) * 0.72,
		);
		vig.addColorStop(0, 'rgba(0,0,0,0)');
		vig.addColorStop(1, 'rgba(0,0,0,0.1)');
		ctx.fillStyle = vig;
		ctx.fillRect(0, 0, width, height);
	}, [frame, width, height, gridColor, bgColor, speed, gridSize, fov, maxDepth]);

	return (
		<AbsoluteFill>
			<canvas
				ref={canvasRef}
				style={{
					position: 'absolute',
					top: 0,
					left: 0,
					width,
					height,
				}}
			/>
		</AbsoluteFill>
	);
};
