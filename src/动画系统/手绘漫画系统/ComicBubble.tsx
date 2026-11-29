import React, {useMemo, useState} from 'react';
import {useCurrentFrame, interpolate, useCurrentScale, useRemotionEnvironment} from 'remotion';
import { 本地字体 } from "../../字体/本地字体";

const handFont = 本地字体('Ma Shan Zheng', 'fonts/MaShanZheng-Regular.ttf');

export type Timed = number | {frame: number; value: number}[];

export type BubbleShape = 'round' | 'oval' | 'square' | 'capsule' | 'cloud' | 'scream' | 'double' | 'burst';
export type TailDir = 'top' | 'bottom';
export type TailAim = 'center' | 'left' | 'right';
export type Connector = '尖角' | '圆圈';

export interface ComicBubbleProps {
	/** 对话文字 */
	text: string;
	/** 画面横坐标（1920 坐标系），可用时间轴关键帧 */
	x: Timed;
	/** 画面纵坐标（1080 坐标系），可用时间轴关键帧 */
	y: Timed;
	/** 出现的起始帧 */
	startFrame: number;
	/** 停留帧数 */
	duration: number;
	/** 整体缩放 */
	scale?: number;
	/** 连接样式：尖角（指向说话人的三角尾）/ 圆圈（内心独白的小圆点） */
	connector?: Connector;
	/** 连接点所在边（仅上/下） */
	tailDir?: TailDir;
	/** 指向：上方/下方的尖角或圆点斜向左/右（四个斜向：左上/右上/左下/右下） */
	tailAim?: TailAim;
	/** 文字字号 */
	fontSize?: number;
	/** 气泡形状 */
	shape?: BubbleShape;
	/** 气泡最大宽度（文字自动换行） */
	width?: number;
	/** 气泡最小高度（0 = 自动） */
	height?: number;
	/** 是否启用"预览画面上直接拖拽"（仅在 Studio 预览环境生效） */
	draggable?: boolean;
	/** 拖拽松手时回调（最终坐标，1920×1080 坐标系） */
	onCommit?: (x: number, y: number) => void;
	/** 点击气泡时回调（打开气泡编辑器） */
	onEdit?: () => void;
}

// ─────────────────────────────────────────────────────────────
// 8 种气泡（适配不同情绪/场景），全部"随手手绘"——轮廓带轻微抖动，
// 不再规则几何（圆角矩形/椭圆都会歪一点）。
//   round   圆角矩形 —— 普通对话
//   oval    椭圆     —— 温柔/轻声
//   square  直角框   —— 旁白/解说（故意画歪，像手涂）
//   capsule 胶囊     —— 简短陈述
//   cloud   云朵     —— 梦幻/可爱
//   scream  锯齿     —— 呐喊/愤怒
//   double  双线框   —— 正式/强调
//   burst   爆炸星   —— 惊讶/震撼
// 每个气泡都有两种连接样式：
//   尖角 = 三角尾（指向说话人，可斜指左上/右上/左下/右下）
//   圆圈 = 思想小圆点（内心独白）
// 内部永远是"能包住文字的圆角矩形"，装饰只朝外。
// ─────────────────────────────────────────────────────────────
type Pt = [number, number];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const fmt = (n: number) => Math.round(n * 10) / 10;

const tipOffset = (tailDir: TailDir, tailAim: TailAim, tailLen: number): Pt => {
	const ly = tailDir === 'bottom' ? 1 : -1;
	if (tailAim === 'left') return [-0.75 * tailLen, ly * 1.3 * tailLen];
	if (tailAim === 'right') return [0.75 * tailLen, ly * 1.3 * tailLen];
	return [0, ly * tailLen];
};

const dedupe = (pts: Pt[]): Pt[] =>
	pts.filter((p, i) => i === 0 || Math.abs(p[0] - pts[i - 1][0]) > 0.01 || Math.abs(p[1] - pts[i - 1][1]) > 0.01);

const sampleEdge = (a: Pt, b: Pt, steps: number, out: Pt[]) => {
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
	}
};

const sampleArc = (cx: number, cy: number, r: number, a0: number, a1: number, steps: number, out: Pt[]) => {
	for (let i = 0; i <= steps; i++) {
		const a = a0 + ((a1 - a0) * i) / steps;
		out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
	}
};

// 内部核心圆角矩形轮廓（文字区）
const coreRoundedRectPts = (w: number, h: number, r: number): Pt[] => {
	const pts: Pt[] = [];
	const rr = clamp(r, 4, Math.min(w, h) / 2);
	const c = 8;
	sampleArc(rr, rr, rr, Math.PI, Math.PI * 1.5, c, pts);
	sampleEdge([rr, 0], [w - rr, 0], 14, pts);
	sampleArc(w - rr, rr, rr, -Math.PI / 2, 0, c, pts);
	sampleEdge([w, rr], [w, h - rr], 14, pts);
	sampleArc(w - rr, h - rr, rr, 0, Math.PI / 2, c, pts);
	sampleEdge([w - rr, h], [rr, h], 14, pts);
	sampleArc(rr, h - rr, rr, Math.PI / 2, Math.PI, c, pts);
	sampleEdge([0, h - rr], [0, rr], 14, pts);
	return pts;
};

// 朝外法线
const outwardNormal = (pts: Pt[], i: number, w: number, h: number): Pt => {
	const a = pts[i];
	const b = pts[(i + 1) % pts.length];
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const len = Math.hypot(dx, dy) || 1;
	let nx = -dy / len;
	let ny = dx / len;
	const vx = a[0] - w / 2;
	const vy = a[1] - h / 2;
	if (nx * vx + ny * vy < 0) {
		nx = -nx;
		ny = -ny;
	}
	return [nx, ny];
};

// 手绘抖动：沿法线来回偏移，让轮廓像随手画的
const wobble = (i: number, seed: number, amp: number) =>
	Math.sin(i * 1.71 + seed) * amp + Math.sin(i * 0.47 + seed * 2.3) * amp * 0.55;

const wobblePts = (pts: Pt[], w: number, h: number, amp: number, seed: number): Pt[] =>
	pts.map((p, i) => {
		const [nx, ny] = outwardNormal(pts, i, w, h);
		const wb = wobble(i, seed, amp);
		return [p[0] + nx * wb, p[1] + ny * wb];
	});

// 朝外装饰（f≥0，不侵占文字区）：cloud 鼓包 / teeth 锯齿
const decorate = (pts: Pt[], w: number, h: number, mode: 'cloud' | 'teeth', amp: number): Pt[] => {
	return pts.map((p, i) => {
		const [nx, ny] = outwardNormal(pts, i, w, h);
		const theta = Math.atan2(p[1] - h / 2, p[0] - w / 2);
		let f = 0;
		if (mode === 'cloud') {
			f = Math.max(0, Math.cos(5 * theta)) * 0.55 + Math.max(0, Math.cos(7 * theta + 1.2)) * 0.45;
		} else {
			f = i % 2 === 0 ? 1 : 0;
		}
		return [p[0] + nx * amp * f, p[1] + ny * amp * f];
	});
};

// 锯齿/爆炸星：粗核圆角矩形 + 朝外大牙
const spikePts = (w: number, h: number, amp: number, steps: number): Pt[] => {
	const rr = clamp(Math.min(w, h) * 0.22, 4, Math.min(w, h) / 2);
	const pts: Pt[] = [];
	const seg = (a: Pt, b: Pt, s: number, ox: number, oy: number) => {
		for (let i = 0; i < s; i++) {
			const t0 = i / s, t1 = (i + 1) / s;
			const m0: Pt = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
			const m1: Pt = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
			pts.push(m0, [(m0[0] + m1[0]) / 2 + ox * amp, (m0[1] + m1[1]) / 2 + oy * amp]);
		}
	};
	seg([rr, 0], [w - rr, 0], steps, 0, 1);
	seg([w, rr], [w, h - rr], steps, -1, 0);
	seg([w - rr, h], [rr, h], steps, 0, -1);
	seg([0, h - rr], [0, rr], steps, 1, 0);
	return pts;
};

const catmullRomClosed = (pts: Pt[]): string => {
	const n = pts.length;
	if (n < 3) return '';
	let d = `M ${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
	for (let i = 0; i < n; i++) {
		const p0 = pts[i];
		const p1 = pts[(i + 1) % n];
		const pm = pts[(i - 1 + n) % n];
		const p2 = pts[(i + 2) % n];
		const c1x = p0[0] + (p1[0] - pm[0]) / 6;
		const c1y = p0[1] + (p1[1] - pm[1]) / 6;
		const c2x = p1[0] - (p2[0] - p0[0]) / 6;
		const c2y = p1[1] - (p2[1] - p0[1]) / 6;
		d += ` C ${fmt(c1x)} ${fmt(c1y)}, ${fmt(c2x)} ${fmt(c2y)}, ${fmt(p1[0])} ${fmt(p1[1])}`;
	}
	return d + ' Z';
};

const polyline = (pts: Pt[]): string => {
	if (pts.length < 2) return '';
	let d = `M ${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
	for (let i = 1; i < pts.length; i++) d += ` L ${fmt(pts[i][0])} ${fmt(pts[i][1])}`;
	return d + ' Z';
};

// 在轮廓点中间插入完整三角尾（重复尖端 → Catmull-Rom 形成尖角）
const insertTail = (pts: Pt[], tailDir: TailDir, tailAim: TailAim, w: number, h: number, tailLen: number, tailBase: number): Pt[] => {
	const c = w / 2;
	const onEdge = (p: Pt): boolean =>
		tailDir === 'bottom' ? Math.abs(p[1] - h) < 8 : Math.abs(p[1]) < 8;
	const idx: number[] = [];
	for (let i = 0; i < pts.length; i++) {
		if (onEdge(pts[i]) && Math.abs(pts[i][0] - c) < tailBase / 2) idx.push(i);
	}
	if (idx.length < 2) return pts;
	const i0 = idx[0];
	const i1 = idx[idx.length - 1];
	const [tx, ty] = tipOffset(tailDir, tailAim, tailLen);
	const tip: Pt = tailDir === 'bottom' ? [w / 2 + tx, h + ty] : [w / 2 + tx, 0 + ty];
	return [...pts.slice(0, i0 + 1), tip, tip, tip, ...pts.slice(i1)];
};

// 圆圈（内心独白小圆点），沿斜向指向说话人
const thoughtDots = (w: number, h: number, tailDir: TailDir, tailAim: TailAim): {cx: number; cy: number; r: number}[] => {
	const p0: Pt = tailDir === 'bottom' ? [w / 2, h] : [w / 2, 0];
	const [dx, dy] = tipOffset(tailDir, tailAim, 1);
	const gaps = [22, 38, 54];
	const rs = [12, 8, 5];
	return gaps.map((g, i) => ({cx: p0[0] + dx * g, cy: p0[1] + dy * g, r: rs[i]}));
};

type BubblePathDef = {d: string; sw: number; tx?: number; ty?: number};

const buildBubblePaths = (
	shape: BubbleShape,
	w: number,
	h: number,
	tailDir: TailDir | 'none',
	tailAim: TailAim,
	tailLen: number,
	tailBase: number,
	seed: number,
): BubblePathDef[] => {
	const min = Math.min(w, h);
	const r = min * 0.3;
	const withTail = tailDir !== 'none';
	const doInsert = (pts: Pt[]): Pt[] =>
		withTail ? insertTail(pts, tailDir as TailDir, tailAim, w, h, tailLen, tailBase) : pts;

	let pts: Pt[];
	let smooth = true;
	switch (shape) {
		case 'oval':
			pts = wobblePts(coreRoundedRectPts(w, h, min / 2), w, h, min * 0.022, seed);
			break;
		case 'square':
			pts = wobblePts(coreRoundedRectPts(w, h, 5), w, h, min * 0.04, seed);
			break;
		case 'capsule':
			pts = wobblePts(coreRoundedRectPts(w, h, h / 2), w, h, min * 0.02, seed);
			break;
		case 'cloud':
			pts = decorate(wobblePts(coreRoundedRectPts(w, h, r), w, h, min * 0.015, seed), w, h, 'cloud', min * 0.05);
			break;
		case 'scream':
			pts = spikePts(w, h, min * 0.13, 5);
			smooth = false;
			break;
		case 'burst':
			pts = spikePts(w, h, min * 0.32, 3);
			smooth = false;
			break;
		case 'double': {
			const outer = doInsert(wobblePts(coreRoundedRectPts(w, h, r), w, h, min * 0.02, seed));
			const inner = wobblePts(
				coreRoundedRectPts(w - 22, h - 22, clamp(r - 6, 4, Math.min(w - 22, h - 22) / 2)),
				w - 22,
				h - 22,
				min * 0.02,
				seed + 7,
			);
			return [
				{d: catmullRomClosed(dedupe(outer)), sw: 3},
				{d: catmullRomClosed(dedupe(inner)), sw: 2, tx: 11, ty: 11},
			];
		}
		default:
			pts = wobblePts(coreRoundedRectPts(w, h, r), w, h, min * 0.022, seed);
	}
	pts = doInsert(pts);
	return [{d: smooth ? catmullRomClosed(dedupe(pts)) : polyline(dedupe(pts)), sw: 3}];
};

const useTimed = (value: Timed, def: number): number => {
	const frame = useCurrentFrame();
	if (typeof value === 'number') return value;
	if (!Array.isArray(value) || value.length === 0) return def;
	if (value.length === 1) return value[0].value;
	const frames = value.map((p) => p.frame);
	const values = value.map((p) => p.value);
	try {
		return interpolate(frame, frames, values, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	} catch {
		return values[values.length - 1];
	}
};

// ── 文字自动适配：气泡完全包裹文字（文字与边缘保持足够距离，多行/手动换行都会变大）──
const PAD_X = 42;
const PAD_Y = 34;
const LINE_H = 1.5;

const computeCore = (text: string, fontSize: number, maxW: number, minH: number) => {
	const segments = text.split('\n');
	const longest = Math.max(1, ...segments.map((s) => [...s].length));
	const totalChars = [...text.replace(/\n/g, '')].length;
	const maxInnerW = Math.max(fontSize * 2, maxW - PAD_X * 2);
	// 每行单独计算是否换行：行宽 = min(最长行, 最大内宽)，行数 = 各行换行后的总行数
	const cpl = Math.max(1, Math.floor(maxInnerW / fontSize));
	let lineCount = 0;
	for (const seg of segments) {
		const segLen = [...seg].length;
		lineCount += Math.max(1, Math.ceil(segLen / cpl));
	}
	lineCount = Math.max(segments.length, lineCount, Math.ceil(totalChars / cpl));
	const innerW = clamp(fontSize * longest, fontSize * 3, maxInnerW);
	const innerH = lineCount * fontSize * LINE_H;
	const w = Math.round(innerW + PAD_X * 2);
	const h = Math.max(Math.round(innerH + PAD_Y * 2), minH);
	return {w, h};
};

const TAIL_LEN = 30;
const TAIL_BASE = 70;

export const ComicBubble: React.FC<ComicBubbleProps> = ({
	text,
	x,
	y,
	startFrame,
	duration,
	scale = 1,
	connector = '尖角',
	tailDir = 'bottom',
	tailAim = 'center',
	fontSize = 26,
	shape = 'round',
	width = 420,
	height = 0,
	draggable = false,
	onCommit,
	onEdit,
}) => {
	const frame = useCurrentFrame();
	const px = useTimed(x, 0);
	const py = useTimed(y, 0);
	const end = startFrame + duration;

	const env = useRemotionEnvironment();
	const viewScale = useCurrentScale();
	const editable = draggable && env.isStudio;

	const [drag, setDrag] = useState<{sx: number; sy: number; ox: number; oy: number; dx: number; dy: number} | null>(null);

	const core = useMemo(() => computeCore(text, fontSize, width, height), [text, fontSize, width, height]);
	const cw = core.w;
	const ch = core.h;

	// 抖动种子：由文字决定，每个气泡轮廓不同
	const seed = useMemo(() => [...text].reduce((s, c) => s + c.charCodeAt(0), 0) % 97, [text]);
	const withTail = connector === '尖角';

	const paths = useMemo(
		() => buildBubblePaths(shape, cw, ch, withTail ? tailDir : 'none', tailAim, TAIL_LEN, TAIL_BASE, seed),
		[shape, cw, ch, withTail, tailDir, tailAim, seed],
	);
	const dots = useMemo(
		() => (connector === '圆圈' ? thoughtDots(cw, ch, tailDir, tailAim) : []),
		[connector, cw, ch, tailDir, tailAim],
	);

	if (frame < startFrame || frame >= end) return null;

	// ── 气泡：快速渐显（简单、稍快）+ 轻微放大 ──
	const APPEAR = 8;
	const apP = Math.max(0, Math.min((frame - startFrame) / APPEAR, 1));
	const appearScale = 0.97 + 0.03 * apP;
	const outP = interpolate(frame, [end - 10, end], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const bubbleOp = apP * Math.max(0, outP);

	// ── 文字：打字机式逐字出现（每个字轻微上移+放大，比渐显明显一点又不夸张）──
	const TEXT_START = startFrame + 8;
	const CHAR_GAP = 3;
	let charIdx = 0;
	const charPop = (cStart: number) => {
		const p = Math.max(0, Math.min((frame - cStart) / 6, 1));
		const eased = p * p * (3 - 2 * p);
		return {
			opacity: Math.max(0, Math.min(p * 1.6, 1)),
			ty: 10 * (1 - eased),
			scale: 0.86 + 0.14 * eased,
		};
	};

	const dispX = px + (drag?.dx ?? 0);
	const dispY = py + (drag?.dy ?? 0);

	const onPointerDown = (e: React.PointerEvent) => {
		if (!editable) return;
		e.preventDefault();
		e.stopPropagation();
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
		setDrag({sx: e.clientX, sy: e.clientY, ox: px, oy: py, dx: 0, dy: 0});
	};
	const onPointerMove = (e: React.PointerEvent) => {
		if (!drag) return;
		e.preventDefault();
		e.stopPropagation();
		const dx = (e.clientX - drag.sx) / viewScale;
		const dy = (e.clientY - drag.sy) / viewScale;
		setDrag({...drag, dx, dy});
	};
	const onPointerUp = (e: React.PointerEvent) => {
		if (!drag) return;
		e.preventDefault();
		e.stopPropagation();
		const dx = (e.clientX - drag.sx) / viewScale;
		const dy = (e.clientY - drag.sy) / viewScale;
		const moved = Math.abs(dx) + Math.abs(dy);
		setDrag(null);
		if (moved < 8) {
			onEdit?.();
			return;
		}
		onCommit?.(Math.round(drag.ox + dx), Math.round(drag.oy + dy));
	};
	const blockVSCode = (e: React.SyntheticEvent) => {
		(e as any).nativeEvent?.stopImmediatePropagation?.();
		e.preventDefault();
		e.stopPropagation();
	};
	const onClick = (e: React.MouseEvent) => {
		if (!editable) return;
		blockVSCode(e);
		onEdit?.();
	};
	const onClickCapture = (e: React.MouseEvent) => {
		if (!editable) return;
		blockVSCode(e);
	};
	const onDblClick = (e: React.MouseEvent) => {
		if (!editable) return;
		blockVSCode(e);
		onEdit?.();
	};

	return (
		<div
			style={{
				position: 'absolute',
				left: dispX,
				top: dispY,
				width: cw,
				height: ch,
				zIndex: 600,
				pointerEvents: editable ? 'auto' : 'none',
				cursor: editable ? 'move' : 'default',
				opacity: bubbleOp,
				transform: `scale(${scale * appearScale})`,
				transformOrigin: 'center center',
				...(editable && drag
					? {outline: '2px dashed rgba(0,120,255,0.7)', outlineOffset: 4, borderRadius: 16}
					: {}),
			}}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onPointerCancel={onPointerUp}
			onClick={onClick}
			onClickCapture={onClickCapture}
			onPointerDownCapture={onClickCapture}
			onDoubleClick={onDblClick}
			onDoubleClickCapture={onClickCapture}
		>
			<svg
				width={cw}
				height={ch}
				viewBox={`0 0 ${cw} ${ch}`}
				style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}
			>
				{dots.map((dot, i) => (
					<circle
						key={i}
						cx={dot.cx}
						cy={dot.cy}
						r={dot.r}
						fill="#fff7e8"
						stroke="#222"
						strokeWidth={3}
						filter="url(#handdrawn-sketch)"
					/>
				))}
				{paths.map((p, i) => (
					<g key={i} transform={p.tx != null ? `translate(${p.tx} ${p.ty})` : undefined}>
						<path
							d={p.d}
							fill="#fff7e8"
							stroke="#222"
							strokeWidth={p.sw}
							strokeLinejoin="round"
							filter="url(#handdrawn-sketch)"
						/>
					</g>
				))}
			</svg>
			<div
				style={{
					position: 'absolute',
					left: PAD_X - 2,
					right: PAD_X - 2,
					top: PAD_Y - 6,
					bottom: PAD_Y - 6,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					textAlign: 'center',
					opacity: Math.max(0, outP),
					overflow: 'hidden',
				}}
			>
				{text.split('\n').map((line, li) => (
					<div
						key={li}
						style={{
							display: 'flex',
							flexWrap: 'wrap',
							justifyContent: 'center',
							alignItems: 'center',
							fontFamily: handFont,
							fontSize,
							color: '#222',
							lineHeight: LINE_H,
							minHeight: fontSize * LINE_H,
						}}
					>
						{([...line].length > 0 ? [...line] : ['\u00A0']).map((c, ci) => {
							const p = charPop(TEXT_START + charIdx * CHAR_GAP);
							charIdx++;
							return (
								<span
									key={ci}
									style={{
										display: 'inline-block',
										opacity: p.opacity,
										transform: `translateY(${p.ty}px) scale(${p.scale})`,
									}}
								>
									{c}
								</span>
							);
						})}
					</div>
				))}
			</div>
		</div>
	);
};
