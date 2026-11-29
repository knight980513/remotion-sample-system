import React, {useRef, useEffect} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';

interface GridDemoProps {
	/** 推进速度：世界单位/帧 */
	speed?: number;
	/** 光带间隔（世界单位），越小带越密 */
	bandSpacing?: number;
	/** 焦距 px，越大透视越平缓 */
	fov?: number;
	/** 最远深度 */
	maxDepth?: number;
}

const WARM_LIGHT = '255,244,224';

export const GridDemo: React.FC<GridDemoProps> = ({
	speed = 4,
	bandSpacing = 420,
	fov = 640,
	maxDepth = 2600,
}) => {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas || typeof window === 'undefined') return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const dpr = window.devicePixelRatio || 1;
		canvas.width = width * dpr;
		canvas.height = height * dpr;
		ctx.scale(dpr, dpr);

		const cx = width / 2;
		const cyV = height * 0.42; // 灭点略偏上（地平线视角）
		// 轻微呼吸缩放，增强推进氛围
		const f = fov * (1 + 0.015 * Math.sin(frame * 0.05));
		const zNear = 80;
		const zFar = maxDepth;

		// 世界坐标墙面偏移：近边恰好贴住画面边缘
		const X = (cx * zNear) / f;
		const YB = ((height - cyV) * zNear) / f;
		const YT = (cyV * zNear) / f;

		const project = (x: number, y: number, z: number) => ({
			sx: cx + (x * f) / z,
			sy: cyV + (y * f) / z,
		});
		const clamp = (v: number, a: number, b: number) =>
			Math.min(b, Math.max(a, v));

		const quad = (pts: Array<[number, number]>) => {
			ctx.beginPath();
			ctx.moveTo(pts[0][0], pts[0][1]);
			for (let i = 1; i < pts.length; i++) {
				ctx.lineTo(pts[i][0], pts[i][1]);
			}
			ctx.closePath();
			ctx.fill();
		};

		// ---- 1) 基础天空渐变（兜底，保证拼接无缝隙）----
		const sky = ctx.createLinearGradient(0, 0, 0, height);
		sky.addColorStop(0, '#FFE9C8');
		sky.addColorStop(0.55, '#FFC98F');
		sky.addColorStop(1, '#F39A5A');
		ctx.fillStyle = sky;
		ctx.fillRect(0, 0, width, height);

		const farYFloor = cyV + (YB * f) / zFar;
		const farYCeil = cyV - (YT * f) / zFar;
		const farXLeft = cx - (X * f) / zFar;
		const farXRight = cx + (X * f) / zFar;

		// ---- 2) 四面暖色渐变墙 ----
		// 地板（近深陶土 → 远亮杏色）
		const floorG = ctx.createLinearGradient(cx, height, cx, farYFloor);
		floorG.addColorStop(0, '#C96A32');
		floorG.addColorStop(0.55, '#EF9350');
		floorG.addColorStop(1, '#FFE0B0');
		ctx.fillStyle = floorG;
		quad([
			[0, height],
			[width, height],
			[width, farYFloor],
			[0, farYFloor],
		]);

		// 天花板（比地板暗一档）
		const ceilG = ctx.createLinearGradient(cx, 0, cx, farYCeil);
		ceilG.addColorStop(0, '#C25A2B');
		ceilG.addColorStop(0.55, '#E97A3F');
		ceilG.addColorStop(1, '#FFC98F');
		ctx.fillStyle = ceilG;
		quad([
			[0, 0],
			[width, 0],
			[width, farYCeil],
			[0, farYCeil],
		]);

		// 左墙
		const leftG = ctx.createLinearGradient(0, cyV, farXLeft, cyV);
		leftG.addColorStop(0, '#C96A36');
		leftG.addColorStop(0.55, '#EF8A47');
		leftG.addColorStop(1, '#FFD9A0');
		ctx.fillStyle = leftG;
		quad([
			[0, 0],
			[0, height],
			[farXLeft, farYFloor],
			[farXLeft, farYCeil],
		]);

		// 右墙
		const rightG = ctx.createLinearGradient(width, cyV, farXRight, cyV);
		rightG.addColorStop(0, '#C96A36');
		rightG.addColorStop(0.55, '#EF8A47');
		rightG.addColorStop(1, '#FFD9A0');
		ctx.fillStyle = rightG;
		quad([
			[width, 0],
			[width, height],
			[farXRight, farYFloor],
			[farXRight, farYCeil],
		]);

		// ---- 3) 推进柔光带（从灭点涌向镜头，代替网格线）----
		const bandCount = Math.max(1, Math.floor((zFar - zNear) / bandSpacing));
		const offset = (frame * speed) % bandSpacing;

		for (let k = 0; k <= bandCount; k++) {
			let z = zNear + k * bandSpacing - offset;
			if (z < zNear) z += bandCount * bandSpacing;
			const scale = f / z;
			const depthFade = clamp(1 - z / zFar, 0, 1);
			const alpha = 0.06 + depthFade * 0.42;
			const thick = 5 * scale;

			// 地板 / 天花板（横向柔光带）
			const drawHBand = (y: number) => {
				const g = ctx.createLinearGradient(0, y - thick, 0, y + thick);
				g.addColorStop(0, `rgba(${WARM_LIGHT},0)`);
				g.addColorStop(0.5, `rgba(${WARM_LIGHT},${alpha})`);
				g.addColorStop(1, `rgba(${WARM_LIGHT},0)`);
				ctx.fillStyle = g;
				ctx.fillRect(0, y - thick, width, thick * 2);
			};

			// 左墙 / 右墙（竖向柔光带）
			const drawVBand = (x: number) => {
				const g = ctx.createLinearGradient(x - thick, 0, x + thick, 0);
				g.addColorStop(0, `rgba(${WARM_LIGHT},0)`);
				g.addColorStop(0.5, `rgba(${WARM_LIGHT},${alpha * 0.9})`);
				g.addColorStop(1, `rgba(${WARM_LIGHT},0)`);
				ctx.fillStyle = g;
				ctx.fillRect(x - thick, 0, thick * 2, height);
			};

			drawHBand(cyV + YB * scale);
			drawHBand(cyV - YT * scale);
			drawVBand(cx - X * scale);
			drawVBand(cx + X * scale);
		}

		// ---- 4) 灭点暖光球（日落光源）----
		const glowR = Math.max(width, height) * 0.55;
		const glow = ctx.createRadialGradient(cx, cyV, 0, cx, cyV, glowR);
		glow.addColorStop(0, 'rgba(255,250,235,0.95)');
		glow.addColorStop(0.18, 'rgba(255,214,140,0.55)');
		glow.addColorStop(0.45, 'rgba(255,150,70,0.18)');
		glow.addColorStop(1, 'rgba(255,150,70,0)');
		ctx.fillStyle = glow;
		ctx.fillRect(0, 0, width, height);

		// ---- 5) 暖色角部暗角 ----
		const vg = ctx.createRadialGradient(
			cx,
			cyV,
			Math.min(width, height) * 0.35,
			cx,
			cyV,
			Math.max(width, height) * 0.8,
		);
		vg.addColorStop(0, 'rgba(120,50,20,0)');
		vg.addColorStop(1, 'rgba(120,50,20,0.28)');
		ctx.fillStyle = vg;
		ctx.fillRect(0, 0, width, height);
	}, [frame, width, height, speed, bandSpacing, fov, maxDepth]);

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
