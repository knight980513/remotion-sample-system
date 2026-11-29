import React from 'react';
import {
	AbsoluteFill,
	Easing,
	interpolate,
	interpolateColors,
	useCurrentFrame,
} from 'remotion';

/**
 * Repl2S8PathLab —— 浅色高级感路径动画连续实验场（60fps）
 * 一颗信使沿 28 个锚点连续行走，27 种话题化技法：
 * 驿使传书 / 投壶 / 孤雁入群 / 运河粮船 / 日影环行 / 雄鹰盘山 / 太极 /
 * 钱塘潮 / 按图索骥 / 玄奘西行 / 丝路马车 / 飞鸽传书 / 长城关隘 /
 * 江南三镇 / 三星堆探方 / 跟拍船队 / 巡河（平移聚焦拉回）/ 环绕大殿 /
 * 年号更替 / 昼夜交替 / 溪入江 / 放纸鸢 / 黄河改道 / 郑和宝船 /
 * 粮价曲线 / 取经路 / 丝路贸易网与终章。
 * 机位段落单独加长并配取景框 UI，推拉跟摇肉眼可见。
 * 配色：纸色 + 暖墨 + 赭石 / 陶土 / 橄榄，禁用蓝色与深色背景。
 */

const DEMOS: Array<{id: string; title: string; sub: string; dur: number}> = [
	{id: 'line', title: '01 · 直线', sub: '驿使传书 · 驿道直驰', dur: 96},
	{id: 'arc', title: '02 · 弧线', sub: '投壶 · 一箭入壶', dur: 96},
	{id: 'bezier', title: '03 · 贝塞尔', sub: '孤雁入群 · 一阶曲线', dur: 96},
	{id: 'scurve', title: '04 · S 曲线', sub: '运河粮船 · 蜿蜒北上', dur: 108},
	{id: 'circle', title: '05 · 圆周', sub: '日影环行 · 绕行一周', dur: 108},
	{id: 'spiral', title: '06 · 螺旋', sub: '雄鹰盘山 · 两周再落', dur: 108},
	{id: 'fig8', title: '07 · 8 字', sub: '太极 · 阴阳互绕', dur: 108},
	{id: 'tide', title: '08 · 往返', sub: '钱塘潮 · 潮来潮往', dur: 96},
	{id: 'arrow', title: '09 · 箭头朝向', sub: '按图索骥 · 自动对切线', dur: 96},
	{id: 'person', title: '10 · 人物', sub: '玄奘西行 · 影子跟随', dur: 108},
	{id: 'car', title: '11 · 马车', sub: '丝路马车 · 车头转向', dur: 108},
	{id: 'plane', title: '12 · 信鸽', sub: '飞鸽传书 · 航线生长', dur: 108},
	{id: 'nodes', title: '13 · 留节点', sub: '长城关隘 · 走过成线', dur: 108},
	{id: 'text', title: '14 · 文字', sub: '江南三镇 · 到站浮现', dur: 108},
	{id: 'images', title: '15 · 图片', sub: '三星堆探方 · 到站展开', dur: 120},
	{id: 'camfollow', title: '16 · 相机跟拍', sub: '环岛巡逻 · 长距跟拍', dur: 220},
	{id: 'fixedh', title: '17 · 固定高度', sub: '运河四站 · 自上而下聚焦', dur: 240},
	{id: 'camcurve', title: '18 · 曲线相机', sub: '环绕大殿 · 镜头走贝塞尔', dur: 220},
	{id: 'exchange', title: '19 · 物体交换', sub: '年号更替 · 开元到天宝', dur: 108},
	{id: 'cross', title: '20 · 交叉交换', sub: '昼夜交替 · 日月互换', dur: 108},
	{id: 'zoom', title: '21 · 路径加缩放', sub: '溪入江 · 飞入焦点', dur: 108},
	{id: 'four', title: '22 · 四维组合', sub: '放纸鸢 · 位旋缩透同源', dur: 108},
	{id: 'pathmorph', title: '23 · 路径变形', sub: '黄河改道 · 直线变弯', dur: 120},
	{id: 'map', title: '24 · 地图', sub: '郑和宝船 · 航线生长', dur: 144},
	{id: 'chart', title: '25 · 图表', sub: '粮价曲线 · 路径成折线', dur: 132},
	{id: 'timeline', title: '26 · 时间线', sub: '取经路 · 曲线拉直', dur: 144},
	{id: 'network', title: '27 · 网络与终章', sub: '丝路贸易网 · 关系成网', dur: 168},
];
export const PATH_LAB_DURATION = DEMOS.reduce((a, d) => a + d.dur, 0);

const PAPER = '#f5efe1';
const PAPER_DEEP = '#ece1cb';
const CARD = '#fbf8ee';
const INK = '#463e30';
const MUTED = '#8e8471';
const LINE = '#d9cdb2';
const TERRA = '#c06a45';
const OCHRE = '#c99646';
const OLIVE = '#7e8452';
const CLAY = '#a34a38';
const SAND = '#e6dabd';

const FONT = '"Songti SC","Noto Serif SC","PingFang SC","Microsoft YaHei",serif';
const BODY = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const CLAMP = {
	extrapolateLeft: 'clamp' as const,
	extrapolateRight: 'clamp' as const,
};
const easeIO = {...CLAMP, easing: Easing.inOut(Easing.cubic)};

type Pt = [number, number];
type PP = {x: number; y: number; angle: number};

const XS = [240, 516, 792, 1068, 1344, 1620];
const ANCHORS: Pt[] = [];
for (let i = 0; i < DEMOS.length + 1; i++) {
	const row = Math.floor(i / 6);
	const col = i % 6;
	const x = row % 2 === 0 ? XS[col] : XS[5 - col];
	ANCHORS.push([x, row % 2 === 0 ? 700 : 510]);
}

const linePt = (a: Pt, b: Pt, t: number): PP => ({
	x: lerp(a[0], b[0], t),
	y: lerp(a[1], b[1], t),
	angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
});
const quadPt = (a: Pt, c: Pt, b: Pt, t: number): PP => {
	const u = 1 - t;
	return {
		x: u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
		y: u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
		angle:
			(Math.atan2(
				2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1]),
				2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0]),
			) *
				180) /
			Math.PI,
	};
};
const cubicPt = (a: Pt, c1: Pt, c2: Pt, b: Pt, t: number): PP => {
	const u = 1 - t;
	const dx =
		3 * u * u * (c1[0] - a[0]) + 6 * u * t * (c2[0] - c1[0]) + 3 * t * t * (b[0] - c2[0]);
	const dy =
		3 * u * u * (c1[1] - a[1]) + 6 * u * t * (c2[1] - c1[1]) + 3 * t * t * (b[1] - c2[1]);
	return {
		x:
			u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
		y:
			u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1],
		angle: (Math.atan2(dy, dx) * 180) / Math.PI,
	};
};
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const normal = (a: Pt, b: Pt): Pt => {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const len = Math.hypot(dx, dy) || 1;
	return [-dy / len, dx / len];
};
const fig8Pos = (a: Pt, b: Pt, t: number): Pt => {
	const m = mid(a, b);
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const len = Math.hypot(dx, dy) || 1;
	const ux = dx / len;
	const uy = dy / len;
	const s = lerp(-1, 1, t);
	const off = Math.sin(2 * Math.PI * t) * len * 0.16;
	return [m[0] + ux * ((s * len) / 2) + -uy * off, m[1] + uy * ((s * len) / 2) + ux * off];
};
const fig8Pt = (a: Pt, b: Pt, t: number): PP => {
	const p = fig8Pos(a, b, t);
	const q = fig8Pos(a, b, clamp01(t + 0.01));
	return {x: p[0], y: p[1], angle: (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI};
};
const sampleLen = (fn: (t: number) => PP, n = 48): number => {
	let total = 0;
	let prev = fn(0);
	for (let i = 1; i <= n; i++) {
		const p = fn(i / n);
		total += Math.hypot(p.x - prev.x, p.y - prev.y);
		prev = p;
	}
	return total;
};
const quadStr = (a: Pt, c: Pt, b: Pt) => `M ${a[0]} ${a[1]} Q ${c[0]} ${c[1]} ${b[0]} ${b[1]}`;
const cubicStr = (a: Pt, c1: Pt, c2: Pt, b: Pt) =>
	`M ${a[0]} ${a[1]} C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${b[0]} ${b[1]}`;
const routeSegs = (pts: Pt[]): number[] => {
	const lens: number[] = [];
	for (let i = 1; i < pts.length; i++) {
		lens.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) || 1);
	}
	return lens;
};
const routeTotal = (pts: Pt[]): number => routeSegs(pts).reduce((a, b) => a + b, 0);
const routePt = (pts: Pt[], t: number): PP => {
	const lens = routeSegs(pts);
	const total = lens.reduce((a, b) => a + b, 0);
	let target = clamp01(t) * total;
	for (let i = 0; i < lens.length; i++) {
		if (target <= lens[i] || i === lens.length - 1) {
			return linePt(pts[i], pts[i + 1], clamp01(target / lens[i]));
		}
		target -= lens[i];
	}
	const last = pts[pts.length - 1];
	return {x: last[0], y: last[1], angle: 0};
};
const routeFracAt = (pts: Pt[], index: number): number => {
	const lens = routeSegs(pts);
	const total = lens.reduce((a, b) => a + b, 0);
	let acc = 0;
	for (let i = 0; i < index && i < lens.length; i++) acc += lens[i];
	return acc / total;
};
const routeStr = (pts: Pt[]): string => `M ${pts.map((p) => `${p[0]} ${p[1]}`).join(' L ')}`;
const kf = (f: number, keys: Array<[number, number]>, easing: (t: number) => number = Easing.inOut(Easing.cubic)) => {
	const xs = keys.map((k) => k[0]);
	const ys = keys.map((k) => k[1]);
	if (f <= xs[0]) {
		return ys[0];
	}
	for (let i = 1; i < xs.length; i++) {
		if (f <= xs[i]) {
			const span = xs[i] - xs[i - 1] || 1;
			return lerp(ys[i - 1], ys[i], easing(clamp01((f - xs[i - 1]) / span)));
		}
	}
	return ys[ys.length - 1];
};

const STARTS: number[] = [];
DEMOS.reduce((acc, d) => {
	STARTS.push(acc);
	return acc + d.dur;
}, 0);

const Label: React.FC<{index: number; f: number}> = () => null;

/* 取景框：只出现在机位段落，让推拉跟摇肉眼可见 */
const Viewfinder: React.FC<{phase: string}> = () => {
	const L = 64;
	const T = 9;
	const c = INK;
	const corner = (s: React.CSSProperties) => (
		<div style={{position: 'absolute', width: L, height: L, borderColor: c, ...s}} />
	);
	return (
		<div style={{position: 'absolute', inset: 0, zIndex: 15, pointerEvents: 'none'}}>
			{corner({left: 60, top: 170, borderLeft: `${T}px solid`, borderTop: `${T}px solid`})}
			{corner({right: 60, top: 170, borderRight: `${T}px solid`, borderTop: `${T}px solid`})}
			{corner({left: 60, bottom: 70, borderLeft: `${T}px solid`, borderBottom: `${T}px solid`})}
			{corner({right: 60, bottom: 70, borderRight: `${T}px solid`, borderBottom: `${T}px solid`})}
		</div>
	);
};

const Token: React.FC<{x: number; y: number; angle: number; kind: 'dot' | 'arrow' | 'person' | 'car' | 'plane' | 'ship'; color: string; size?: number; opacity?: number}> = ({x, y, angle, kind, color, size = 1, opacity = 1}) => (
	<div style={{position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', opacity, zIndex: 6}}>
		<div style={{transform: `rotate(${kind === 'dot' || kind === 'person' ? 0 : angle}deg) scale(${size})`}}>
			{kind === 'dot' && <div style={{width: 56, height: 56, borderRadius: 28, background: color, border: '6px solid #fbf8ee', boxShadow: '0 10px 26px rgba(96,74,48,0.28)'}} />}
			{kind === 'arrow' && <div style={{width: 0, height: 0, borderTop: '30px solid transparent', borderBottom: '30px solid transparent', borderLeft: `64px solid ${color}`, filter: 'drop-shadow(0 8px 14px rgba(96,74,48,0.25))'}} />}
			{kind === 'person' && (
				<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
					<div style={{width: 40, height: 40, borderRadius: 20, background: color, border: '5px solid #fbf8ee', boxShadow: '0 8px 18px rgba(96,74,48,0.25)'}} />
					<div style={{width: 58, height: 74, borderRadius: 26, background: color, marginTop: 6, border: '5px solid #fbf8ee'}} />
				</div>
			)}
			{kind === 'car' && (
				<div style={{position: 'relative', width: 150, height: 70}}>
					<div style={{position: 'absolute', left: 44, top: 0, width: 62, height: 30, borderRadius: 12, background: color, border: '4px solid #fbf8ee'}} />
					<div style={{position: 'absolute', left: 8, top: 12, width: 134, height: 40, borderRadius: 18, background: color, border: '4px solid #fbf8ee', boxShadow: '0 8px 18px rgba(96,74,48,0.25)'}} />
					<div style={{position: 'absolute', left: 26, top: 46, width: 26, height: 26, borderRadius: 13, background: INK}} />
					<div style={{position: 'absolute', left: 98, top: 46, width: 26, height: 26, borderRadius: 13, background: INK}} />
				</div>
			)}
			{kind === 'plane' && <div style={{width: 0, height: 0, borderTop: '26px solid transparent', borderBottom: '26px solid transparent', borderLeft: `72px solid ${color}`, filter: 'drop-shadow(0 8px 14px rgba(96,74,48,0.25))'}} />}
			{kind === 'ship' && (
				<div style={{position: 'relative', width: 130, height: 96}}>
					<div style={{position: 'absolute', left: 60, top: 0, width: 7, height: 60, background: INK, borderRadius: 3}} />
					<div style={{position: 'absolute', left: 67, top: 8, width: 0, height: 0, borderTop: '24px solid transparent', borderBottom: '24px solid transparent', borderLeft: `40px solid ${OCHRE}`}} />
					<div style={{position: 'absolute', left: 12, top: 58, width: 106, height: 28, borderRadius: '6px 6px 30px 30px', background: color, border: '4px solid #fbf8ee', boxShadow: '0 8px 18px rgba(96,74,48,0.25)'}} />
				</div>
			)}
		</div>
	</div>
);

const Ghosts: React.FC<{fn: (t: number) => PP; t: number; color: string}> = ({fn, t, color}) => (
	<>
		{[0.06, 0.12, 0.18].map((back, i) => {
			const p = fn(clamp01(t - back));
			return <Token key={i} x={p.x} y={p.y} angle={p.angle} kind="dot" color={color} size={0.7 - i * 0.12} opacity={0.28 - i * 0.08} />;
		})}
	</>
);

const Guide: React.FC<{d: string; p: number; len: number; color?: string; width?: number}> = ({d, p, len, color = LINE, width = 4}) => (
	<svg width="1920" height="1080" style={{position: 'absolute', inset: 0, zIndex: 2}}>
		<path d={d} fill="none" stroke={color} strokeWidth={Math.max(2, width * 0.55)} strokeLinecap="round" opacity={0.85} />
		<path d={d} fill="none" stroke={TERRA} strokeWidth={width * 0.85} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - clamp01(p))} />
	</svg>
);

const Cam: React.FC<{cx: number; cy: number; scale: number; children: React.ReactNode}> = ({cx, cy, scale, children}) => (
	<div style={{position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 4}}>
		<div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${960 - cx * scale}px, ${540 - cy * scale}px) scale(${scale})`, transformOrigin: '0 0'}}>
			{children}
		</div>
	</div>
);

/* 01 直线 · 驿使传书 */
const DLine: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 80], [0, 1], easeIO);
	const p = linePt(a, b, t);
	return (
		<>
			<div style={{position: 'absolute', left: a[0] - 90, top: a[1] + 70, width: 180, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: MUTED}}>驿站出发</div>
			<Guide d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} p={t} len={Math.hypot(b[0] - a[0], b[1] - a[1])} />
			<Ghosts fn={(tt) => linePt(a, b, tt)} t={t} color={TERRA} />
			<Token x={p.x} y={p.y} angle={p.angle} kind="dot" color={TERRA} />
		</>
	);
};

/* 02 弧线 · 投壶 */
const DArc: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 72], [0, 1], easeIO);
	const m = mid(a, b);
	const n = normal(a, b);
	const c: Pt = [m[0] + n[0] * 180, m[1] + n[1] * 180];
	const fn = (tt: number) => quadPt(a, c, b, tt);
	const p = fn(t);
	const scored = interpolate(f, [66, 78], [0, 1], CLAMP);
	return (
		<>
			<Guide d={quadStr(a, c, b)} p={t} len={sampleLen(fn)} />
			<div style={{position: 'absolute', left: b[0] - 45, top: b[1] - 10, width: 90, height: 110, borderRadius: '14px 14px 30px 30px', background: OCHRE, border: '5px solid #fbf8ee', boxShadow: '0 10px 24px rgba(96,74,48,0.22)'}} />
			<div style={{position: 'absolute', left: b[0] - 90, top: b[1] + 115, width: 180, textAlign: 'center', fontFamily: FONT, fontSize: 36, color: INK}}>壶</div>
			<Ghosts fn={fn} t={t} color={OCHRE} />
			<Token x={p.x} y={lerp(p.y, b[1] - 40, scored)} angle={p.angle} kind="arrow" color={OCHRE} size={0.8} />
			<div style={{position: 'absolute', left: b[0] - 110, top: b[1] - 130, width: 220, textAlign: 'center', fontFamily: FONT, fontSize: 44, color: CLAY, opacity: scored}}>中！</div>
		</>
	);
};

/* 03 贝塞尔 · 孤雁入群 */
const DBezier: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 80], [0, 1], easeIO);
	const c1: Pt = [lerp(a[0], b[0], 0.3), Math.min(a[1], b[1]) - 170];
	const c2: Pt = [lerp(a[0], b[0], 0.7), Math.max(a[1], b[1]) + 120];
	const fn = (tt: number) => cubicPt(a, c1, c2, b, tt);
	const p = fn(t);
	return (
		<>
			<Guide d={cubicStr(a, c1, c2, b)} p={t} len={sampleLen(fn)} />
			{[0.12, 0.24].map((back, i) => {
				const q = fn(clamp01(t - back));
				return <Token key={i} x={q.x} y={q.y - 60 - i * 40} angle={q.angle} kind="plane" color={SAND} size={0.7} opacity={0.9} />;
			})}
			<Token x={p.x} y={p.y} angle={p.angle} kind="plane" color={TERRA} />
			<div style={{position: 'absolute', left: b[0] - 110, top: b[1] + 50, width: 220, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: MUTED}}>孤雁归队</div>
		</>
	);
};

/* 04 S 曲线 · 运河粮船 */
const DSCurve: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [6, 92], [0, 1], easeIO);
	const dx = b[0] - a[0];
	const c1: Pt = [a[0] + dx * 0.35, a[1] - 190];
	const c2: Pt = [b[0] - dx * 0.35, b[1] + 190];
	const fn = (tt: number) => cubicPt(a, c1, c2, b, tt);
	const p = fn(t);
	return (
		<>
			<Guide d={cubicStr(a, c1, c2, b)} p={t} len={sampleLen(fn)} width={6} />
			<Ghosts fn={fn} t={t} color={OLIVE} />
			<Token x={p.x} y={p.y} angle={p.angle} kind="ship" color={TERRA} size={0.85} />
			<div style={{position: 'absolute', left: a[0] - 110, top: a[1] + 60, width: 220, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: MUTED}}>江南粮船北上</div>
		</>
	);
};

/* 05 圆周 · 日影环行 */
const DCircle: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [6, 92], [0, 1], easeIO);
	const m = mid(a, b);
	const r = Math.max(60, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
	const start = Math.atan2(a[1] - m[1], a[0] - m[0]);
	const ang = start + Math.PI * 3 * t;
	const p = {x: m[0] + r * Math.cos(ang), y: m[1] + r * Math.sin(ang)};
	return (
		<>
			<svg width="1920" height="1080" style={{position: 'absolute', inset: 0, zIndex: 2}}>
				<circle cx={m[0]} cy={m[1]} r={r} fill="none" stroke={LINE} strokeWidth="4" strokeDasharray="14 14" />
			</svg>
			<div style={{position: 'absolute', left: m[0] - 60, top: m[1] - 60, width: 120, height: 120, borderRadius: 60, background: OCHRE, border: '6px solid #fbf8ee', boxShadow: '0 10px 26px rgba(96,74,48,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 44, color: CARD}}>晷</div>
			<Token x={p.x} y={p.y} angle={0} kind="dot" color={CLAY} />
			<div style={{position: 'absolute', left: m[0] - 130, top: m[1] + r + 24, width: 260, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: MUTED}}>日影绕行一周再抵达</div>
		</>
	);
};

/* 06 螺旋 · 雄鹰盘山 */
const DSpiral: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const tc = interpolate(f, [8, 92], [0, 1], easeIO);
	const fn = (tt: number): PP => {
		const cx = lerp(a[0], b[0], tt);
		const cy = lerp(a[1], b[1], tt);
		const r = Math.sin(Math.PI * tt) * 150;
		const ang = Math.PI * 4 * tt;
		return {x: cx + r * Math.cos(ang), y: cy + r * Math.sin(ang) * 0.7, angle: 0};
	};
	const pos = (tt: number) => {
		const q = fn(tt);
		const q2 = fn(clamp01(tt + 0.01));
		return {x: q.x, y: q.y, angle: (Math.atan2(q2.y - q.y, q2.x - q.x) * 180) / Math.PI};
	};
	let dStr = '';
	for (let i = 0; i <= 80; i++) {
		const q = fn(i / 80);
		dStr += `${i === 0 ? 'M' : 'L'} ${q.x} ${q.y} `;
	}
	const p = pos(tc);
	return (
		<>
			<Guide d={dStr} p={tc} len={sampleLen((tt) => fn(tt), 80)} />
			<Token x={p.x} y={p.y} angle={p.angle} kind="plane" color={INK} size={1.05} />
			<div style={{position: 'absolute', left: b[0] - 130, top: b[1] + 56, width: 260, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: MUTED}}>盘旋两周 · 俯冲落点</div>
		</>
	);
};

/* 07 8 字 · 太极 */
const DFig8: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [6, 92], [0, 1], easeIO);
	const fn = (tt: number) => fig8Pt(a, b, tt);
	let dStr = '';
	for (let i = 0; i <= 60; i++) {
		const p = fig8Pos(a, b, i / 60);
		dStr += `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]} `;
	}
	const m = mid(a, b);
	return (
		<>
			<Guide d={dStr} p={t} len={sampleLen(fn)} />
			<div style={{position: 'absolute', left: m[0] - 100, top: m[1] - 228, width: 200, textAlign: 'center', fontFamily: FONT, fontSize: 72, color: INK, opacity: 0.5}}>阴</div>
			<div style={{position: 'absolute', left: m[0] - 100, top: m[1] + 172, width: 200, textAlign: 'center', fontFamily: FONT, fontSize: 72, color: TERRA, opacity: 0.6}}>阳</div>
			<Token x={fn(t).x} y={fn(t).y} angle={fn(t).angle} kind="dot" color={OCHRE} />
		</>
	);
};

/* 08 往返 · 钱塘潮 */
const DTide: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const tt = interpolate(f, [8, 80], [0, 1], CLAMP);
	const tri = tt < 0.5 ? tt * 2 : 2 - tt * 2;
	const p = linePt(a, b, tri);
	const baseAngle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
	const waterH = 230 + Math.sin(Math.PI * tt) * 140;
	return (
		<>
			<div style={{position: 'absolute', left: 240, bottom: 90, width: 1440, height: waterH, borderRadius: 26, background: `linear-gradient(180deg,#e3cfa4,${OCHRE})`, opacity: 0.55}} />
			<Guide d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} p={1} len={Math.hypot(b[0] - a[0], b[1] - a[1])} color={SAND} />
			<Token x={p.x} y={p.y - 20} angle={tt < 0.5 ? baseAngle : baseAngle + 180} kind="ship" color={TERRA} size={0.8} />
			<div style={{position: 'absolute', left: 0, top: 880, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 52, color: INK}}>{tt < 0.5 ? '潮来 · 溯江而上' : '潮往 · 顺流而归'}</div>
		</>
	);
};

/* 09 箭头 · 按图索骥 */
const DArrow: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 80], [0, 1], easeIO);
	const m = mid(a, b);
	const n = normal(a, b);
	const c: Pt = [m[0] + n[0] * 200, m[1] + n[1] * 200];
	const fn = (tt: number) => quadPt(a, c, b, tt);
	const p = fn(t);
	return (
		<>
			<Guide d={quadStr(a, c, b)} p={t} len={sampleLen(fn)} />
			<Token x={p.x} y={p.y} angle={p.angle} kind="arrow" color={TERRA} size={1.15} />
			<div style={{position: 'absolute', left: p.x + 60, top: p.y - 96, fontFamily: BODY, fontSize: 26, color: INK, background: CARD, border: `1px solid ${LINE}`, borderRadius: 12, padding: '8px 16px'}}>{Math.round(p.angle)}° 贴着切线走</div>
			<div style={{position: 'absolute', left: b[0] - 90, top: b[1] + 52, width: 180, textAlign: 'center', fontFamily: FONT, fontSize: 40, color: INK, opacity: interpolate(f, [64, 78], [0, 1], CLAMP)}}>骥</div>
		</>
	);
};

/* 10 人物 · 玄奘西行 */
const DPerson: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 92], [0, 1], easeIO);
	const c1: Pt = [lerp(a[0], b[0], 0.4), Math.min(a[1], b[1]) - 120];
	const c2: Pt = [lerp(a[0], b[0], 0.7), Math.max(a[1], b[1]) + 60];
	const fn = (tt: number) => cubicPt(a, c1, c2, b, tt);
	const p = fn(t);
	const s = fn(clamp01(t - 0.07));
	return (
		<>
			<Guide d={cubicStr(a, c1, c2, b)} p={t} len={sampleLen(fn)} color={SAND} />
			<div style={{position: 'absolute', left: a[0] - 110, top: a[1] + 90, width: 220, textAlign: 'center', fontFamily: FONT, fontSize: 38, color: INK}}>长安出发</div>
			<Token x={s.x} y={s.y + 16} angle={0} kind="person" color={SAND} size={0.9} opacity={0.85} />
			<Token x={p.x} y={p.y} angle={0} kind="person" color={TERRA} />
			<div style={{position: 'absolute', left: p.x - 90, top: p.y - 170, width: 180, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: INK, background: CARD, border: `1px solid ${LINE}`, borderRadius: 12, padding: '6px 0'}}>玄奘</div>
		</>
	);
};

/* 11 马车 · 丝路马车 */
const DCar: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 92], [0, 1], easeIO);
	const m = mid(a, b);
	const n = normal(a, b);
	const c: Pt = [m[0] + n[0] * 130, m[1] + n[1] * 130];
	const fn = (tt: number) => quadPt(a, c, b, tt);
	const p = fn(t);
	return (
		<>
			<Guide d={quadStr(a, c, b)} p={t} len={sampleLen(fn)} color={SAND} />
			<Token x={p.x} y={p.y} angle={p.angle} kind="car" color={OCHRE} />
			<div style={{position: 'absolute', left: p.x - 110, top: p.y + 70, width: 220, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: MUTED}}>驼铃马车 · 弯道转向</div>
		</>
	);
};

/* 12 信鸽 · 飞鸽传书 */
const DPlane: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [6, 92], [0, 1], {...CLAMP, easing: Easing.inOut(Easing.quad)});
	const c1: Pt = [lerp(a[0], b[0], 0.35), Math.min(a[1], b[1]) - 230];
	const c2: Pt = [lerp(a[0], b[0], 0.7), Math.min(a[1], b[1]) - 230];
	const fn = (tt: number) => cubicPt(a, c1, c2, b, tt);
	const p = fn(t);
	return (
		<>
			<Guide d={cubicStr(a, c1, c2, b)} p={t} len={sampleLen(fn)} />
			<Token x={p.x} y={p.y} angle={p.angle} kind="plane" color={CLAY} size={1.1} />
			<div style={{position: 'absolute', left: b[0] - 130, top: b[1] + 52, width: 260, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: INK, opacity: interpolate(f, [72, 86], [0, 1], CLAMP)}}>家书送到 · 落翅</div>
		</>
	);
};

/* 13 留节点 · 长城关隘 */
const GUAN = ['山海关', '居庸关', '嘉峪关', '玉门关'];
const DNodes: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [6, 80], [0, 1], easeIO);
	return (
		<>
			<Guide d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} p={t} len={Math.hypot(b[0] - a[0], b[1] - a[1])} />
			{GUAN.map((n, i) => {
				const tt = (i + 1) / 5;
				const np = linePt(a, b, tt);
				const o = interpolate(t, [tt, tt + 0.04], [0, 1], CLAMP);
				return (
					<div key={n} style={{position: 'absolute', left: np.x - 80, top: np.y - 120, width: 160, textAlign: 'center', opacity: o}}>
						<div style={{width: 40, height: 40, borderRadius: 8, background: CARD, border: `5px solid ${TERRA}`, margin: '0 auto'}} />
						<div style={{fontFamily: BODY, fontSize: 26, color: INK, marginTop: 8}}>{n}</div>
					</div>
				);
			})}
			{(() => {
				const p = linePt(a, b, t);
				return <Token x={p.x} y={p.y} angle={p.angle} kind="dot" color={TERRA} />;
			})()}
		</>
	);
};

/* 14 文字 · 江南三镇 */
const DText: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [6, 80], [0, 1], easeIO);
	const m = mid(a, b);
	const n = normal(a, b);
	const c: Pt = [m[0] + n[0] * 150, m[1] + n[1] * 150];
	const fn = (tt: number) => quadPt(a, c, b, tt);
	const names = ['苏州', '杭州', '扬州'];
	return (
		<>
			<Guide d={quadStr(a, c, b)} p={t} len={sampleLen(fn)} />
			{names.map((name, i) => {
				const tt = 0.25 + i * 0.25;
				const np = fn(tt);
				return (
					<div key={name} style={{position: 'absolute', left: np.x - 90, top: np.y - 116, width: 180, textAlign: 'center', fontFamily: FONT, fontSize: 42, color: INK, background: CARD, border: `1px solid ${LINE}`, borderRadius: 14, padding: '6px 0', opacity: interpolate(t, [tt + 0.03, tt + 0.1], [0, 1], CLAMP)}}>
						{name}
					</div>
				);
			})}
			{(() => {
				const p = fn(t);
				return <Token x={p.x} y={p.y} angle={p.angle} kind="dot" color={OCHRE} />;
			})()}
		</>
	);
};

/* 15 图片 · 三星堆探方 */
const DImages: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [6, 66], [0, 1], easeIO);
	const p1 = linePt(a, b, 0.45);
	const p2 = linePt(a, b, 0.85);
	const e1 = interpolate(f, [40, 62], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	const e2 = interpolate(f, [62, 86], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	const card = (p: PP, e: number, title: string, grad: string) => (
		<div style={{position: 'absolute', left: p.x - 150 * e, top: p.y - 200 * e, width: 300 * e, height: 190 * e, borderRadius: 18 * e, background: grad, border: `${Math.max(1, 5 * e)}px solid ${CARD}`, boxShadow: '0 14px 30px rgba(96,74,48,0.22)', opacity: e, display: 'flex', alignItems: 'flex-end', overflow: 'hidden'}}>
			<div style={{fontFamily: BODY, fontSize: 26 * e, color: CARD, padding: 14 * e}}>{title}</div>
		</div>
	);
	return (
		<>
			<Guide d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} p={t} len={Math.hypot(b[0] - a[0], b[1] - a[1])} color={SAND} />
			{card(p1, e1, '三号坑 · 青铜人像', `linear-gradient(135deg,#dfc49a,${TERRA})`)}
			{card(p2, e2, '八号坑 · 金面具', `linear-gradient(135deg,#e8d9a8,${OCHRE})`)}
			{(() => {
				const p = linePt(a, b, t);
				return <Token x={p.x} y={p.y} angle={p.angle} kind="dot" color={TERRA} />;
			})()}
		</>
	);
};

/* 16 相机跟拍 · 环岛巡逻：近三千像素长距跟拍 */
const DCamFollow: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const route: Pt[] = [a, [360, 780], [1560, 400], b];
	const t = interpolate(f, [10, 200], [0, 1], easeIO);
	const p = routePt(route, t);
	return (
		<>
			<Cam cx={p.x} cy={p.y} scale={1.45}>
				<Guide d={routeStr(route)} p={t} len={routeTotal(route)} width={6} />
				<Ghosts fn={(tt) => routePt(route, tt)} t={t} color={TERRA} />
				<Token x={p.x} y={p.y} angle={p.angle} kind="ship" color={TERRA} />
				<div style={{position: 'absolute', left: 300, top: 840, fontFamily: BODY, fontSize: 28, color: MUTED}}>环岛一周 · 去而复返</div>
				<div style={{position: 'absolute', left: 1240, top: 300, fontFamily: BODY, fontSize: 28, color: MUTED}}>全程横跨整个画幅</div>
			</Cam>
			<Viewfinder phase="跟拍中 · 镜头追船" />
		</>
	);
};

/* 17 固定高度 · 运河四站：镜头自上而下逐个聚焦 */
const DSTOPS = ['闸口', '码头', '粮仓', '灯塔'];
const DFixedH: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const mx = Math.min(1420, Math.max(500, (a[0] + b[0]) / 2));
	const stops: Pt[] = [[mx, 200], [mx, 420], [mx, 640], [mx, 850]];
	const route: Pt[] = [a, ...stops, b];
	const f0 = routeFracAt(route, 1);
	const f1 = routeFracAt(route, 2);
	const f2 = routeFracAt(route, 3);
	const f3 = routeFracAt(route, 4);
	const rt = kf(f, [[0, 0], [28, f0], [58, f0], [80, f1], [110, f1], [132, f2], [162, f2], [184, f3], [214, f3], [239, 1]]);
	const scale = kf(f, [[0, 1], [28, 1], [38, 1.6], [58, 1.6], [68, 1], [80, 1], [90, 1.6], [110, 1.6], [120, 1], [132, 1], [142, 1.6], [162, 1.6], [172, 1], [184, 1], [194, 1.6], [214, 1.6], [224, 1], [239, 1]]);
	const p = routePt(route, rt);
	const phase = f < 62 ? '第一站 · 闸口' : f < 114 ? '第二站 · 码头' : f < 166 ? '第三站 · 粮仓' : f < 218 ? '第四站 · 灯塔' : '巡河完毕 · 拉回';
	return (
		<>
			<Cam cx={p.x} cy={p.y} scale={scale}>
				<div style={{position: 'absolute', left: mx - 70, top: 120, width: 140, height: 810, borderRadius: 60, background: SAND, opacity: 0.75}} />
				<Guide d={routeStr(route)} p={rt} len={routeTotal(route)} width={5} />
				{stops.map((s, i) => (
					<div key={i} style={{position: 'absolute', left: mx + 120, top: s[1] - 42, width: 210, height: 84, borderRadius: 18, background: CARD, border: `2px solid ${LINE}`, boxShadow: '0 10px 24px rgba(96,74,48,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 40, color: INK}}>
						{DSTOPS[i]}
					</div>
				))}
				<Token x={p.x} y={p.y} angle={p.angle} kind="ship" color={OCHRE} />
			</Cam>
			<Viewfinder phase={`自上而下 · ${phase}`} />
		</>
	);
};

/* 18 曲线相机 · 环绕大殿：大半径绕行一周半 */
const DCamCurve: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [10, 200], [0, 1], easeIO);
	const R = 520;
	const ang = -Math.PI / 2 + t * Math.PI * 3;
	const camP: Pt = [b[0] + R * Math.cos(ang), b[1] + R * Math.sin(ang) * 0.75];
	return (
		<>
			<Cam cx={camP[0]} cy={camP[1]} scale={1.3}>
				<svg width="1920" height="1080" style={{position: 'absolute', inset: 0, zIndex: 2}}>
					<ellipse cx={b[0]} cy={b[1]} rx={R} ry={R * 0.75} fill="none" stroke={LINE} strokeWidth="5" strokeDasharray="12 12" />
				</svg>
				<div style={{position: 'absolute', left: b[0] - 130, top: b[1] - 90, width: 260, height: 180, borderRadius: 18, background: CARD, border: `2px solid ${LINE}`, boxShadow: '0 14px 30px rgba(96,74,48,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 56, color: INK}}>
					太和殿
				</div>
				<div style={{position: 'absolute', left: b[0] - 14, top: b[1] - 190, width: 28, height: 80, background: TERRA, borderRadius: 6}} />
				<Token x={b[0]} y={b[1] + 170} angle={0} kind="dot" color={CLAY} size={1 + 0.15 * Math.sin(f * 0.15)} />
			</Cam>
			<Viewfinder phase="环绕中 · 一周半" />
		</>
	);
};

/* 19 物体交换 · 年号更替 */
const DExchange: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const out = interpolate(f, [8, 52], [0, 1], easeIO);
	const enter = interpolate(f, [44, 92], [0, 1], easeIO);
	const pa = linePt(a, b, out);
	const pb = linePt([a[0] - 170, a[1] + 70], a, enter);
	const color = interpolateColors(enter, [0, 1], [TERRA, OLIVE]);
	return (
		<>
			<Guide d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} p={out} len={Math.hypot(b[0] - a[0], b[1] - a[1])} color={SAND} />
			<div style={{position: 'absolute', left: pa.x, top: pa.y, transform: 'translate(-50%,-50%)', opacity: 1 - enter}}>
				<div style={{width: 88, height: 88, borderRadius: 20, background: TERRA, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: FONT, fontSize: 44}}>開</div>
				<div style={{fontFamily: BODY, fontSize: 24, color: MUTED, marginTop: 8, textAlign: 'center'}}>开元</div>
			</div>
			<div style={{position: 'absolute', left: lerp(pb.x, b[0], enter), top: lerp(pb.y, b[1], enter), transform: 'translate(-50%,-50%)', opacity: enter}}>
				<div style={{width: 88, height: 88, borderRadius: 44, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: FONT, fontSize: 44}}>寶</div>
				<div style={{fontFamily: BODY, fontSize: 24, color: MUTED, marginTop: 8, textAlign: 'center'}}>天宝</div>
			</div>
		</>
	);
};

/* 20 交叉交换 · 昼夜交替 */
const DCross: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 88], [0, 1], easeIO);
	const pa = linePt(a, b, t);
	const pb = linePt(b, a, t);
	const meet = 1 - Math.abs(t - 0.5) * 2;
	return (
		<>
			<svg width="1920" height="1080" style={{position: 'absolute', inset: 0, zIndex: 2}}>
				<line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={LINE} strokeWidth="4" />
				<line x1={a[0]} y1={a[1] - 80} x2={b[0]} y2={b[1] - 80} stroke={SAND} strokeWidth="4" />
			</svg>
			<div style={{position: 'absolute', left: pa.x, top: pa.y, transform: `translate(-50%,-50%) scale(${1 + meet * 0.35})`}}>
				<div style={{width: 76, height: 76, borderRadius: 38, background: OCHRE, border: '5px solid #fbf8ee', display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: FONT, fontSize: 40}}>日</div>
			</div>
			<div style={{position: 'absolute', left: pb.x, top: pb.y - 80, transform: `translate(-50%,-50%) scale(${1 + meet * 0.35})`}}>
				<div style={{width: 76, height: 76, borderRadius: 38, background: '#cbb98e', border: '5px solid #fbf8ee', display: 'flex', alignItems: 'center', justifyContent: 'center', color: INK, fontFamily: FONT, fontSize: 40}}>月</div>
			</div>
			<div style={{position: 'absolute', left: 0, top: 890, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 46, color: INK, opacity: meet > 0.75 ? 1 : 0}}>黄昏相遇 · 昼夜交班</div>
		</>
	);
};

/* 21 路径加缩放 · 溪入江 */
const DZoom: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 88], [0, 1], easeIO);
	const p = linePt(a, b, t);
	return (
		<>
			<Guide d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} p={t} len={Math.hypot(b[0] - a[0], b[1] - a[1])} color={SAND} width={lerp(5, 14, t)} />
			<Token x={p.x} y={p.y} angle={p.angle} kind="dot" color={TERRA} size={lerp(0.5, 1.4, t)} opacity={lerp(0.4, 1, t)} />
			<div style={{position: 'absolute', left: a[0] - 130, top: a[1] + 62, width: 260, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: MUTED}}>上游溪流</div>
			<div style={{position: 'absolute', left: b[0] - 130, top: b[1] + 62, width: 260, textAlign: 'center', fontFamily: BODY, fontSize: 30, color: INK, opacity: interpolate(f, [66, 80], [0, 1], CLAMP)}}>下游大江</div>
		</>
	);
};

/* 22 四维组合 · 放纸鸢 */
const DFour: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 88], [0, 1], easeIO);
	const p = linePt(a, b, t);
	return (
		<>
			<Guide d={`M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`} p={t} len={Math.hypot(b[0] - a[0], b[1] - a[1])} color={SAND} />
			<div style={{position: 'absolute', left: p.x, top: p.y, transform: `translate(-50%,-50%) rotate(${lerp(0, 300, t)}deg) scale(${lerp(0.7, 1.2, t)})`, opacity: lerp(0.45, 1, t)}}>
				<div style={{width: 110, height: 110, background: CARD, border: `4px solid ${TERRA}`, transform: 'rotate(45deg)', borderRadius: 14, boxShadow: '0 12px 26px rgba(96,74,48,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
					<div style={{transform: 'rotate(-45deg)', fontFamily: FONT, fontSize: 44, color: INK}}>鸢</div>
				</div>
				{[1, 2, 3].map((k) => (
					<div key={k} style={{position: 'absolute', left: 44 - k * 26, top: 100 + k * 30, width: 22, height: 22, borderRadius: 11, background: OCHRE, opacity: 0.8}} />
				))}
			</div>
		</>
	);
};

/* 23 路径变形 · 黄河改道 */
const DPathMorph: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [10, 84], [0, 1], easeIO);
	const bend = interpolate(f, [12, 80], [0, 235], easeIO);
	const m = mid(a, b);
	const n = normal(a, b);
	const c: Pt = [m[0] + n[0] * bend, m[1] + n[1] * bend];
	const fn = (tt: number) => quadPt(a, c, b, tt);
	const p = fn(t);
	return (
		<>
			<svg width="1920" height="1080" style={{position: 'absolute', inset: 0, zIndex: 2}}>
				<line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={SAND} strokeWidth="7" strokeDasharray="16 12" />
			</svg>
			<Guide d={quadStr(a, c, b)} p={1} len={Math.max(1, sampleLen(fn))} color={OCHRE} width={5} />
			<Token x={p.x} y={p.y} angle={p.angle} kind="dot" color={OCHRE} />
			<div style={{position: 'absolute', left: a[0] - 130, top: a[1] - 110, width: 260, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: MUTED}}>汉代故道（虚线）</div>
			<div style={{position: 'absolute', left: b[0] - 130, top: b[1] + 56, width: 260, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: INK}}>改道后的新河</div>
		</>
	);
};

/* 24 地图 · 郑和宝船 */
const DMap: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 110], [0, 1], {...CLAMP, easing: Easing.inOut(Easing.quad)});
	const c1: Pt = [lerp(a[0], b[0], 0.35), Math.min(a[1], b[1]) - 180];
	const c2: Pt = [lerp(a[0], b[0], 0.7), Math.min(a[1], b[1]) - 180];
	const fn = (tt: number) => cubicPt(a, c1, c2, b, tt);
	const p = fn(t);
	const rel = (q: Pt): Pt => [q[0] - 380, q[1] - 300];
	return (
		<>
			<div style={{position: 'absolute', left: 380, top: 300, width: 1160, height: 540, borderRadius: 28, background: CARD, border: `1px solid ${LINE}`, boxShadow: '0 18px 44px rgba(96,74,48,0.14)', overflow: 'hidden'}}>
				<div style={{position: 'absolute', left: 0, top: 0, width: 1160, height: 60, background: SAND, opacity: 0.6}} />
				<div style={{position: 'absolute', left: 40, top: 12, fontFamily: BODY, fontSize: 26, color: MUTED}}>郑和下西洋 · 太仓刘家港起锚</div>
				<svg width="1160" height="540" style={{position: 'absolute'}}>
					<path d="M -40 400 C 220 320, 420 450, 640 350 S 960 290, 1200 370" fill="none" stroke={LINE} strokeWidth="3" />
				</svg>
				<svg width="1160" height="540" style={{position: 'absolute'}}>
					<path d={cubicStr(rel(a), rel(c1), rel(c2), rel(b))} fill="none" stroke={TERRA} strokeWidth="5" strokeLinecap="round" strokeDasharray={900} strokeDashoffset={900 * (1 - t)} />
				</svg>
				<div style={{position: 'absolute', left: rel(a)[0] - 70, top: rel(a)[1] - 92, width: 140, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: INK}}>太仓</div>
				<div style={{position: 'absolute', left: rel(b)[0] - 70, top: rel(b)[1] - 92, width: 140, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: INK, opacity: interpolate(f, [88, 104], [0, 1], CLAMP)}}>满剌加</div>
			</div>
			<Token x={p.x} y={p.y} angle={p.angle} kind="ship" color={CLAY} />
		</>
	);
};

/* 25 图表 · 粮价曲线 */
const DChart: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const t = interpolate(f, [8, 84], [0, 1], easeIO);
	const raw = [a, linePt(a, b, 0.3), linePt(a, b, 0.55), linePt(a, b, 0.8), b];
	const pts: Pt[] = raw.map((p) => ('x' in p ? [p.x, p.y] : p) as Pt);
	const dStr = `M ${pts.map((p) => `${p[0]} ${p[1]}`).join(' L ')}`;
	const tags = ['开元 · 斗米十文', '', '天宝 · 斗米百文', '', ''];
	return (
		<>
			<div style={{position: 'absolute', left: 420, top: 300, width: 1080, height: 520, opacity: interpolate(f, [48, 64], [0, 1], CLAMP)}}>
				<div style={{position: 'absolute', left: 0, bottom: 60, width: 6, height: 400, background: LINE, borderRadius: 3}} />
				<div style={{position: 'absolute', left: 0, bottom: 60, width: 1020, height: 6, background: LINE, borderRadius: 3}} />
			</div>
			<Guide d={dStr} p={t} len={sampleLen((tt) => linePt(a, b, tt)) * 1.2} />
			{pts.map((p, i) => (
				<div key={i}>
					<div style={{position: 'absolute', left: p[0] - 14, top: p[1] - 14, width: 28, height: 28, borderRadius: 14, background: CARD, border: `5px solid ${OLIVE}`, opacity: interpolate(t, [(i + 1) / 6, (i + 1) / 6 + 0.05], [0, 1], CLAMP)}} />
					{tags[i] ? (
						<div style={{position: 'absolute', left: p[0] - 130, top: p[1] - 92, width: 260, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: INK, background: CARD, border: `1px solid ${LINE}`, borderRadius: 12, padding: '6px 0', opacity: interpolate(t, [(i + 1) / 6 + 0.05, (i + 1) / 6 + 0.12], [0, 1], CLAMP)}}>{tags[i]}</div>
					) : null}
				</div>
			))}
			{(() => {
				const p = linePt(a, b, t);
				return <Token x={p.x} y={p.y} angle={0} kind="dot" color={OLIVE} />;
			})()}
		</>
	);
};

/* 26 时间线 · 取经路 */
const QUJING = ['长安', '凉州', '敦煌', '那烂陀'];
const DTimeline: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const travel = interpolate(f, [6, 62], [0, 1], easeIO);
	const straighten = interpolate(f, [70, 118], [0, 1], easeIO);
	const m = mid(a, b);
	const n = normal(a, b);
	const c: Pt = [m[0] + n[0] * 170, m[1] + n[1] * 170];
	const fn = (tt: number) => quadPt(a, c, b, tt);
	return (
		<>
			<Guide d={quadStr(a, c, b)} p={travel} len={sampleLen(fn)} />
			{QUJING.map((y, i) => {
				const tt = 0.12 + i * 0.25;
				const np = fn(Math.min(1, tt));
				const ex = 420 + i * 360;
				const x = lerp(np.x, ex, straighten);
				const yy = lerp(np.y, 640, straighten);
				const o = interpolate(travel, [tt, tt + 0.05], [0, 1], CLAMP);
				return (
					<div key={y} style={{position: 'absolute', left: x - 70, top: yy - 13, width: 140, textAlign: 'center', opacity: o}}>
						<div style={{width: 26, height: 26, borderRadius: 13, background: CARD, border: `5px solid ${TERRA}`, margin: '0 auto'}} />
						<div style={{fontFamily: FONT, fontSize: 36, color: INK, marginTop: 10}}>{y}</div>
					</div>
				);
			})}
			{straighten > 0 && (
				<div style={{position: 'absolute', left: 380, top: 637, width: 1160, height: 6, borderRadius: 3, background: TERRA, opacity: straighten}} />
			)}
			{(() => {
				const p = fn(travel);
				return <Token x={p.x} y={p.y} angle={p.angle} kind="person" color={TERRA} size={0.9} />;
			})()}
		</>
	);
};

/* 27 网络与终章 · 丝路贸易网 */
const DNetwork: React.FC<{f: number; a: Pt; b: Pt}> = ({f, a, b}) => {
	const nodes: Array<{p: Pt; name: string}> = [
		{p: a, name: '长安'},
		{p: b, name: '敦煌'},
		{p: [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 160], name: '撒马尔罕'},
		{p: [(a[0] + b[0]) / 2 + 150, Math.max(a[1], b[1]) + 70], name: '罗马'},
	];
	const edges: Array<[number, number]> = [[0, 1], [0, 2], [1, 2], [2, 3], [0, 3]];
	const zoom = interpolate(f, [110, 140], [1, 1.14], easeIO);
	const hop = interpolate(f, [8, 104], [0, edges.length - 0.01], CLAMP);
	const ei = Math.min(edges.length - 1, Math.floor(hop));
	const et = hop - ei;
	const pa = nodes[edges[ei][0]].p;
	const pb = nodes[edges[ei][1]].p;
	const hp = linePt(pa, pb, et);
	return (
		<>
		<Cam cx={960} cy={600} scale={zoom}>
			{edges.map(([i, j], k) => {
				const p1 = nodes[i].p;
				const p2 = nodes[j].p;
				const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
				return (
					<svg key={k} width="1920" height="1080" style={{position: 'absolute', inset: 0, zIndex: 2}}>
						<line x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke={k % 2 ? OCHRE : TERRA} strokeWidth="4" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - clamp01(interpolate(f, [10 + k * 16, 34 + k * 16], [0, 1], CLAMP)))} opacity={0.9} />
					</svg>
				);
			})}
			{nodes.map((n, i) => (
				<div key={n.name} style={{position: 'absolute', left: n.p[0] - 80, top: n.p[1] - 48, width: 160, height: 96, borderRadius: i === 0 ? 24 : 48, background: i % 2 ? CARD : SAND, border: `2px solid ${LINE}`, boxShadow: '0 10px 24px rgba(96,74,48,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 38, color: INK, opacity: interpolate(f, [8 + i * 16, 24 + i * 16], [0, 1], CLAMP), zIndex: 5}}>
					{n.name}
				</div>
			))}
			<Token x={hp.x} y={hp.y} angle={hp.angle} kind="dot" color={CLAY} />
		</Cam>
			<div style={{position: 'absolute', left: 0, top: 880, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 56, color: INK, opacity: interpolate(f, [120, 140], [0, 1], CLAMP), zIndex: 7}}>丝路成网 · 驼铃抵达罗马</div>
		</>
	);
};

const renderDemo = (index: number, f: number) => {
	const a = ANCHORS[index];
	const b = ANCHORS[index + 1];
	switch (DEMOS[index].id) {
		case 'line': return <DLine f={f} a={a} b={b} />;
		case 'arc': return <DArc f={f} a={a} b={b} />;
		case 'bezier': return <DBezier f={f} a={a} b={b} />;
		case 'scurve': return <DSCurve f={f} a={a} b={b} />;
		case 'circle': return <DCircle f={f} a={a} b={b} />;
		case 'spiral': return <DSpiral f={f} a={a} b={b} />;
		case 'fig8': return <DFig8 f={f} a={a} b={b} />;
		case 'tide': return <DTide f={f} a={a} b={b} />;
		case 'arrow': return <DArrow f={f} a={a} b={b} />;
		case 'person': return <DPerson f={f} a={a} b={b} />;
		case 'car': return <DCar f={f} a={a} b={b} />;
		case 'plane': return <DPlane f={f} a={a} b={b} />;
		case 'nodes': return <DNodes f={f} a={a} b={b} />;
		case 'text': return <DText f={f} a={a} b={b} />;
		case 'images': return <DImages f={f} a={a} b={b} />;
		case 'camfollow': return <DCamFollow f={f} a={a} b={b} />;
		case 'fixedh': return <DFixedH f={f} a={a} b={b} />;
		case 'camcurve': return <DCamCurve f={f} a={a} b={b} />;
		case 'exchange': return <DExchange f={f} a={a} b={b} />;
		case 'cross': return <DCross f={f} a={a} b={b} />;
		case 'zoom': return <DZoom f={f} a={a} b={b} />;
		case 'four': return <DFour f={f} a={a} b={b} />;
		case 'pathmorph': return <DPathMorph f={f} a={a} b={b} />;
		case 'map': return <DMap f={f} a={a} b={b} />;
		case 'chart': return <DChart f={f} a={a} b={b} />;
		case 'timeline': return <DTimeline f={f} a={a} b={b} />;
		default: return <DNetwork f={f} a={a} b={b} />;
	}
};

export const PathLab: React.FC = () => {
	const frame = useCurrentFrame();
	let index = 0;
	for (let i = 0; i < DEMOS.length; i++) {
		if (frame >= STARTS[i]) index = i;
	}
	const local = frame - STARTS[index];
	const total = PATH_LAB_DURATION - 1;

	return (
		<AbsoluteFill style={{background: PAPER, fontFamily: BODY, overflow: 'hidden'}}>
			<div style={{position: 'absolute', inset: 0, background: `radial-gradient(900px 500px at 80% 12%, rgba(201,150,70,0.13), transparent 70%), radial-gradient(1000px 620px at 12% 88%, rgba(126,132,82,0.12), transparent 70%), linear-gradient(180deg, ${PAPER} 0%, ${PAPER_DEEP} 100%)`}} />
			<div style={{position: 'absolute', inset: 0, backgroundImage: `linear-gradient(rgba(70,62,48,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(70,62,48,0.05) 1px, transparent 1px)`, backgroundSize: '72px 72px'}} />
			{local < 12 && index > 0 ? (
				<div style={{position: 'absolute', inset: 0, opacity: 1 - local / 12, zIndex: 4}}>
					{renderDemo(index - 1, DEMOS[index - 1].dur - 1)}
				</div>
			) : null}
			<div style={{position: 'absolute', inset: 0, zIndex: 5}}>{renderDemo(index, local)}</div>
		</AbsoluteFill>
	);
};
