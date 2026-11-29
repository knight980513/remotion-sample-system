import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';

/**
 * Repl2S8VoxDeception —— Vox / 现代纪录片 Editorial 信息流（60fps）
 * 一条真实科普叙事：「地图上的两点，为什么会骗人？」
 * 地图 → 曲线路径 → 比例尺 → 数字 → 局部放大 → 照片/视频证据 → 时间线 → 关系网。
 * 非对称构图，大元素+小元素+线条+文字+素材同屏；Morph 与路径同步重组全场。
 * 白底编辑部语言：黑大标题、单一强调色、细线、粗体数字、代码生成素材占位。
 */

const ACTS = [240, 360, 360, 360, 420, 420, 360];
export const VOX_DECEPTION_DURATION = ACTS.reduce((a, d) => a + d, 0);
const STARTS: number[] = [];
ACTS.reduce((acc, d) => {
	STARTS.push(acc);
	return acc + d;
}, 0);

const BG = '#FAFAF8';
const PANEL = '#FFFFFF';
const INK = '#141414';
const MUTED = '#8A8A86';
const HAIR = '#E3E1DA';
const ACC = '#E8442E';
const ACC_DARK = '#C9331F';
const SAND = '#F1ECE1';
const GLASS = 'rgba(255,255,255,0.78)';

const SANS = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
const SERIF = '"Songti SC","Noto Serif SC",serif';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const CLAMP = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const easeIO = {...CLAMP, easing: Easing.inOut(Easing.cubic)};
const kf = (f: number, keys: Array<[number, number]>, easing: (t: number) => number = Easing.inOut(Easing.cubic)) => {
	const xs = keys.map((k) => k[0]);
	const ys = keys.map((k) => k[1]);
	if (f <= xs[0]) return ys[0];
	for (let i = 1; i < xs.length; i++) {
		if (f <= xs[i]) {
			const span = xs[i] - xs[i - 1] || 1;
			return lerp(ys[i - 1], ys[i], easing(clamp01((f - xs[i - 1]) / span)));
		}
	}
	return ys[ys.length - 1];
};
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

type Pt = [number, number];
const linePt = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const cubic = (a: Pt, c1: Pt, c2: Pt, b: Pt, t: number): Pt => {
	const u = 1 - t;
	return [
		u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
		u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1],
	];
};
const cubicTan = (a: Pt, c1: Pt, c2: Pt, b: Pt, t: number): number => {
	const u = 1 - t;
	const dx = 3 * u * u * (c1[0] - a[0]) + 6 * u * t * (c2[0] - c1[0]) + 3 * t * t * (b[0] - c2[0]);
	const dy = 3 * u * u * (c1[1] - a[1]) + 6 * u * t * (c2[1] - c1[1]) + 3 * t * t * (b[1] - c2[1]);
	return (Math.atan2(dy, dx) * 180) / Math.PI;
};
const sampleLen = (fn: (t: number) => Pt, n = 48): number => {
	let total = 0;
	let prev = fn(0);
	for (let i = 1; i <= n; i++) {
		const p = fn(i / n);
		total += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
		prev = p;
	}
	return Math.max(1, total);
};

const A: Pt = [380, 680];
const B: Pt = [1520, 420];
const C1: Pt = [760, 300];
const C2: Pt = [1180, 760];
const MID: Pt = [950, 550];

/* ---------- 通用小件 ---------- */

const Head: React.FC<{kicker: string; folio: string; f: number}> = () => null;

const Cam: React.FC<{cx: number; cy: number; scale: number; children: React.ReactNode}> = ({cx, cy, scale, children}) => (
	<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
		<div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${960 - cx * scale}px, ${540 - cy * scale}px) scale(${scale})`, transformOrigin: '0 0'}}>
			{children}
		</div>
	</div>
);

const Backdrop: React.FC = () => (
	<>
		<div style={{position: 'absolute', inset: 0, background: BG}} />
		<div style={{position: 'absolute', inset: 0, backgroundImage: `linear-gradient(rgba(20,20,20,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(20,20,20,0.045) 1px, transparent 1px)`, backgroundSize: '72px 72px'}} />
		<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(1100px 600px at 50% 0%, rgba(20,20,20,0.05), transparent 70%)'}} />
	</>
);

const ArrowHead: React.FC<{x: number; y: number; angle: number; color?: string; s?: number}> = ({x, y, angle, color = ACC, s = 1}) => (
	<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${angle}deg) scale(${s})`, zIndex: 6}}>
		<div style={{width: 0, height: 0, borderTop: '16px solid transparent', borderBottom: '16px solid transparent', borderLeft: `34px solid ${color}`}} />
	</div>
);

const CityDot: React.FC<{p: Pt; label: string; sub: string}> = ({p, label, sub}) => (
	<div style={{position: 'absolute', left: p[0] - 110, top: p[1] - 96, width: 220, textAlign: 'center', zIndex: 5}}>
		<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 34, color: INK}}>{label}</div>
		<div style={{fontFamily: SANS, fontSize: 22, color: MUTED, letterSpacing: 3}}>{sub}</div>
		<div style={{width: 18, height: 18, borderRadius: 9, background: ACC, border: '4px solid #fff', boxShadow: '0 4px 12px rgba(0,0,0,0.25)', margin: '10px auto 0'}} />
	</div>
);

/* ---------- Act0 钩子 ---------- */
const Act0: React.FC<{f: number}> = ({f}) => {
	const bend = interpolate(f, [170, 235], [0, 70], easeIO);
	const fn = (t: number): Pt => cubic(A, [760, 560 - bend], [1180, 620 + bend * 0.4], B, t);
	const len = sampleLen(fn);
	const draw = interpolate(f, [120, 235], [0, 1], easeIO);
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<Backdrop />
			<Head kicker="VOX 式 · 地图части" folio="01 / 钩子" f={f} />
			<div style={{position: 'absolute', left: 120, top: 250, width: 760}}>
				<div style={{display: 'inline-block', fontFamily: SANS, fontSize: 26, letterSpacing: 6, color: '#fff', background: ACC, padding: '8px 20px', borderRadius: 4}}>地图在说谎</div>
				<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 132, lineHeight: 1.15, color: INK, marginTop: 26}}>直线最短，<br />却最远。</div>
				<div style={{fontFamily: SANS, fontSize: 30, color: MUTED, marginTop: 26, lineHeight: 1.7}}>上海到旧金山，地图上画一条直线，<br />飞机会多飞 4,200 公里。</div>
			</div>
			<div style={{position: 'absolute', left: 1010, top: 250, width: 790, height: 560, background: PANEL, border: `1px solid ${HAIR}`, borderRadius: 14, boxShadow: '0 16px 44px rgba(20,20,20,0.10)', overflow: 'hidden'}}>
				<svg width="790" height="560" style={{position: 'absolute'}}>
					{[0, 1, 2, 3, 4, 5].map((i) => (
						<line key={i} x1="0" y1={90 + i * 76} x2="790" y2={90 + i * 76} stroke={HAIR} strokeWidth="1" />
					))}
					{[0, 1, 2, 3, 4, 5, 6].map((i) => (
						<line key={i} x1={90 + i * 105} y1="0" x2={90 + i * 105} y2="560" stroke={HAIR} strokeWidth="1" />
					))}
					<line x1="90" y1="400" x2="700" y2="180" stroke={MUTED} strokeWidth="3" strokeDasharray="12 10" />
					<path d={`M 90 400 C 300 ${330 - bend * 0.5}, 480 ${300 + bend * 0.3}, 700 180`} fill="none" stroke={ACC} strokeWidth="5" strokeLinecap="round" strokeDasharray={len * 0.45} strokeDashoffset={len * 0.45 * (1 - draw)} />
				</svg>
				<div style={{position: 'absolute', left: 40, top: 30, fontFamily: SANS, fontSize: 22, letterSpacing: 4, color: MUTED}}>上海 PVG → 旧金山 SFO · 示意</div>
				<div style={{position: 'absolute', left: 40, bottom: 30, fontFamily: SANS, fontWeight: 800, fontSize: 44, color: INK}}>+4,200<span style={{fontSize: 24, color: ACC}}> km 冤枉路</span></div>
			</div>
		</div>
	);
};

/* ---------- Act1 地图：直线 Morph 成曲线 ---------- */
const Act1: React.FC<{f: number}> = ({f}) => {
	const q = interpolate(f, [40, 260], [0, 1], easeIO);
	const c1: Pt = [lerp(760, C1[0], q), lerp(550, C1[1], q)];
	const c2: Pt = [lerp(1140, C2[0], q), lerp(550, C2[1], q)];
	const fn = (t: number) => cubic(A, c1, c2, B, t);
	const len = sampleLen(fn);
	const t = interpolate(f, [90, 300], [0, 1], easeIO);
	const p = fn(t);
	const ang = cubicTan(A, c1, c2, B, t);
	const straight = Math.round(lerp(0, 9200, interpolate(f, [40, 200], [0, 1], easeIO)));
	const real = Math.round(lerp(0, 13400, interpolate(f, [80, 280], [0, 1], easeIO)));
	const scale = kf(f, [[0, 1], [359, 1.32]]);
	const cx = kf(f, [[0, 960], [359, MID[0]]]);
	const cy = kf(f, [[0, 540], [359, MID[1]]]);
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<Cam cx={cx} cy={cy} scale={scale}>
				<Backdrop />
				<Head kicker="地图 · 两点之间" folio="02 / 地图" f={f} />
				<div style={{position: 'absolute', left: 96, top: 150, width: 1150, height: 750, background: PANEL, border: `1px solid ${HAIR}`, borderRadius: 14, boxShadow: '0 16px 44px rgba(20,20,20,0.10)', overflow: 'hidden'}}>
					<svg width="1150" height="750" style={{position: 'absolute'}}>
						{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
							<line key={i} x1="0" y1={80 + i * 82} x2="1150" y2={80 + i * 82} stroke={HAIR} strokeWidth="1" />
						))}
						{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
							<line key={i} x1={100 + i * 118} y1="0" x2={100 + i * 118} y2="750" stroke={HAIR} strokeWidth="1" />
						))}
						<path d="M 120 560 L 320 480 L 460 520 L 620 430 L 800 450 L 1030 380" fill="none" stroke="#D8D2C4" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
						<line x1={A[0] - 96} y1={A[1] - 150} x2={B[0] - 96} y2={B[1] - 150} stroke={MUTED} strokeWidth="3" strokeDasharray="12 10" opacity={1 - q * 0.7} />
						<path d={`M ${A[0] - 96} ${A[1] - 150} C ${c1[0] - 96} ${c1[1] - 150}, ${c2[0] - 96} ${c2[1] - 150}, ${B[0] - 96} ${B[1] - 150}`} fill="none" stroke={HAIR} strokeWidth="10" strokeLinecap="round" />
						<path d={`M ${A[0] - 96} ${A[1] - 150} C ${c1[0] - 96} ${c1[1] - 150}, ${c2[0] - 96} ${c2[1] - 150}, ${B[0] - 96} ${B[1] - 150}`} fill="none" stroke={ACC} strokeWidth="5" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - t)} />
					</svg>
					<CityDot p={[A[0] - 96, A[1] - 150]} label="上海" sub="PVG" />
					<CityDot p={[B[0] - 96, B[1] - 150]} label="旧金山" sub="SFO" />
					<div style={{position: 'absolute', left: p[0] - 96 - 130, top: p[1] - 150 - 84, fontFamily: SANS, fontSize: 24, fontWeight: 700, color: '#fff', background: INK, borderRadius: 6, padding: '6px 14px', opacity: t > 0.03 ? 1 : 0}}>MU571 · 巡航中</div>
				</div>
				<ArrowHead x={p[0] - 96 + 96} y={p[1] - 150 + 150} angle={ang} />
				<div style={{position: 'absolute', left: 1300, top: 150, width: 500}}>
					<div style={{background: PANEL, border: `1px solid ${HAIR}`, borderRadius: 14, padding: '28px 32px', boxShadow: '0 12px 30px rgba(20,20,20,0.08)'}}>
						<div style={{fontFamily: SANS, fontSize: 24, letterSpacing: 5, color: MUTED}}>地图直线距离</div>
						<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 72, color: MUTED}}>{fmt(straight)}<span style={{fontSize: 26}}> km</span></div>
					</div>
					<div style={{background: INK, borderRadius: 14, padding: '28px 32px', marginTop: 24, boxShadow: '0 12px 30px rgba(20,20,20,0.22)'}}>
						<div style={{fontFamily: SANS, fontSize: 24, letterSpacing: 5, color: '#fff', opacity: 0.7}}>实际大圆航线</div>
						<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 72, color: '#fff'}}>{fmt(real)}<span style={{fontSize: 26, color: ACC}}> km</span></div>
					</div>
					<svg width="500" height="120" style={{marginTop: 8}}>
						<line x1="10" y1="20" x2="10" y2="100" stroke={INK} strokeWidth="2" />
						<line x1="10" y1="100" x2="490" y2="100" stroke={INK} strokeWidth="2" />
						<line x1="60" y1="100" x2="60" y2={100 - 52 * q} stroke={ACC} strokeWidth="14" />
						<text x="34" y="118" fontSize="20" fill={MUTED} fontFamily={SANS}>直线</text>
						<line x1="180" y1="100" x2="180" y2={100 - 76 * q} stroke={INK} strokeWidth="14" />
						<text x="154" y="118" fontSize="20" fill={MUTED} fontFamily={SANS}>大圆</text>
					</svg>
					<div style={{fontFamily: SANS, fontSize: 26, color: INK, lineHeight: 1.7, marginTop: 6}}>灰虚线越拉越直，红线才是<br />地球表面真正的"直".</div>
				</div>
			</Cam>
		</div>
	);
};

/* ---------- Act2 比例尺：投影把高纬拉长 ---------- */
const Act2: React.FC<{f: number}> = ({f}) => {
	const k = interpolate(f, [40, 300], [0, 1], easeIO);
	const hl = interpolate(f, [120, 200], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<Backdrop />
			<Head kicker="比例尺 · 投影的谎言" folio="03 / 比例尺" f={f} />
			<div style={{position: 'absolute', left: 96, top: 150, width: 1150, height: 750, background: PANEL, border: `1px solid ${HAIR}`, borderRadius: 14, boxShadow: '0 16px 44px rgba(20,20,20,0.10)', overflow: 'hidden'}}>
				<svg width="1150" height="750">
					{[0, 1, 2, 3, 4].map((r) => {
						const y = 120 + r * 130;
						const off = (y - 380) * 0.35 * k;
						return <path key={r} d={`M 60 ${y} C 350 ${y + off * 0.4}, 800 ${y + off}, 1090 ${y + off * 1.2}`} fill="none" stroke={r === 2 ? ACC : HAIR} strokeWidth={r === 2 ? 3 : 1.5} />;
					})}
					{[0, 1, 2, 3, 4, 5, 6].map((i) => (
						<line key={i} x1={140 + i * 148} y1="60" x2={140 + i * 148 + 130 * k} y2="690" stroke={HAIR} strokeWidth="1.5" />
					))}
					<ellipse cx="880" cy={200 - 20 * k} rx={150 + 60 * k} ry={70 + 30 * k} fill="none" stroke={ACC} strokeWidth="3" strokeDasharray="14 10" />
				</svg>
				<div style={{position: 'absolute', left: 760, top: 90, fontFamily: SANS, fontSize: 24, color: ACC_DARK, background: '#fff', border: `1px solid ${ACC}`, borderRadius: 6, padding: '6px 14px'}}>格陵兰 · 被拉大 4 倍?</div>
				<div style={{position: 'absolute', left: 96, top: 620, width: 420}}>
					<div style={{fontFamily: SANS, fontSize: 22, letterSpacing: 4, color: MUTED}}>赤道 · 1000 km</div>
					<div style={{height: 10, background: INK, borderRadius: 5, marginTop: 8, width: 300}} />
				</div>
				<div style={{position: 'absolute', left: 640, top: 620, width: 420}}>
					<div style={{fontFamily: SANS, fontSize: 22, letterSpacing: 4, color: ACC_DARK}}>60°N · 同样 1000 km</div>
					<div style={{height: 10, background: ACC, borderRadius: 5, marginTop: 8, width: 300 + 170 * k}} />
				</div>
			</div>
			<div style={{position: 'absolute', left: 1300, top: 150, width: 500}}>
				<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 64, lineHeight: 1.35, color: INK}}>同一把尺，<br />越往北越长。</div>
				<div style={{position: 'relative', marginTop: 30, display: 'inline-block'}}>
					<div style={{position: 'absolute', inset: '6px -12px', background: ACC, opacity: 0.28, transform: `scaleX(${hl})`, transformOrigin: '0 50%'}} />
					<span style={{position: 'relative', fontFamily: SANS, fontSize: 32, fontWeight: 700, color: INK}}>高纬度被墨卡托拉长</span>
				</div>
				<div style={{fontFamily: SANS, fontSize: 28, color: MUTED, marginTop: 26, lineHeight: 1.8}}>圆柱投影为了保住角度，<br />把两极附近的地面<br />像橡皮一样扯开。</div>
				<div style={{marginTop: 30, background: SAND, borderRadius: 12, padding: '22px 26px'}}>
					<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 56, color: INK}}>×{lerp(1, 4, k).toFixed(1)}</div>
					<div style={{fontFamily: SANS, fontSize: 24, color: MUTED}}>格陵兰视觉膨胀倍数</div>
				</div>
			</div>
		</div>
	);
};

/* ---------- Act3 数字：柱状图 ---------- */
const Act3: React.FC<{f: number}> = ({f}) => {
	const p = interpolate(f, [40, 260], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	const v1 = Math.round(lerp(0, 9200, p));
	const v2 = Math.round(lerp(0, 13400, p));
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<Backdrop />
			<Head kicker="数字 · 差多少" folio="04 / 数字" f={f} />
			<div style={{position: 'absolute', left: 96, top: 150, width: 1050, height: 750, background: PANEL, border: `1px solid ${HAIR}`, borderRadius: 14, boxShadow: '0 16px 44px rgba(20,20,20,0.10)', overflow: 'hidden'}}>
				<svg width="1050" height="750" style={{position: 'absolute'}}>
					{[0, 1, 2, 3, 4].map((i) => (
						<line key={i} x1="120" y1={150 + i * 120} x2="1000" y2={150 + i * 120} stroke={HAIR} strokeWidth="1" />
					))}
					<line x1="120" y1="120" x2="120" y2="670" stroke={INK} strokeWidth="2" />
					<line x1="120" y1="670" x2="1000" y2="670" stroke={INK} strokeWidth="2" />
				</svg>
				<div style={{position: 'absolute', left: 300, bottom: 80, width: 190, height: 200 * p, background: '#D8D2C4', borderRadius: '8px 8px 0 0'}} />
				<div style={{position: 'absolute', left: 300, bottom: 80 + 200 * p + 18, width: 190, textAlign: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 46, color: MUTED}}>{fmt(v1)}</div>
				<div style={{position: 'absolute', left: 290, bottom: 44, width: 210, textAlign: 'center', fontFamily: SANS, fontSize: 26, color: MUTED}}>地图直线</div>
				<div style={{position: 'absolute', left: 620, bottom: 80, width: 190, height: 292 * p, background: ACC, borderRadius: '8px 8px 0 0', boxShadow: '0 10px 26px rgba(232,68,46,0.35)'}} />
				<div style={{position: 'absolute', left: 620, bottom: 80 + 292 * p + 18, width: 190, textAlign: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 46, color: INK}}>{fmt(v2)}</div>
				<div style={{position: 'absolute', left: 610, bottom: 44, width: 210, textAlign: 'center', fontFamily: SANS, fontSize: 26, color: ACC_DARK, fontWeight: 700}}>大圆航线</div>
				<div style={{position: 'absolute', left: 815, bottom: 80 + 292 * p - 40, fontFamily: SANS, fontSize: 24, color: '#fff', background: INK, borderRadius: 6, padding: '6px 14px', opacity: p > 0.6 ? 1 : 0}}>+46%</div>
			</div>
			<div style={{position: 'absolute', left: 1200, top: 150, width: 620}}>
				<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 76, lineHeight: 1.25, color: INK}}>差出<br />一个太平洋。</div>
				<div style={{fontFamily: SERIF, fontSize: 30, fontStyle: 'italic', color: MUTED, marginTop: 28, borderLeft: `4px solid ${ACC}`, paddingLeft: 22}}>“The shortest path is a curve.”<br />—— 每本地理课本都没讲透的一句</div>
				<div style={{marginTop: 30, display: 'flex', gap: 18}}>
					{[0, 1, 2].map((i) => (
						<div key={i} style={{width: 150, height: 96, borderRadius: 10, background: `linear-gradient(135deg, #E8DFCE, ${i === 1 ? '#D96A4A' : '#C9BFA9'})`, border: '3px solid #fff', boxShadow: '0 8px 20px rgba(20,20,20,0.12)', transform: `rotate(${(i - 1) * 5}deg)`}} />
					))}
				</div>
			</div>
		</div>
	);
};

/* ---------- Act4 证据：照片/视频/报纸/手机 + 放大镜 + 跟拍 ---------- */
const Act4: React.FC<{f: number}> = ({f}) => {
	const chipT = interpolate(f, [20, 260], [0, 1], easeIO);
	const qa: Pt = [400, 380];
	const qb: Pt = [1505, 390];
	const qc: Pt = [1100, 300];
	const chip: Pt = cubic(qa, qc, [1400, 620], qb, chipT);
	const chipAng = cubicTan(qa, qc, [1400, 620], qb, chipT);
	const chipLen = sampleLen((t) => cubic(qa, qc, [1400, 620], qb, t));
	const play = clamp01((f - 280) / 120);
	const cx = kf(f, [[0, 960], [260, chip[0]], [300, 1505], [419, 1505]]);
	const cy = kf(f, [[0, 540], [260, chip[1]], [300, 390], [419, 390]]);
	const scale = kf(f, [[0, 1], [260, 1.12], [300, 1.12], [340, 1.45], [419, 1.45]]);
	const magX = 400 + Math.sin(f * 0.05) * 30;
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<Cam cx={cx} cy={cy} scale={scale}>
				<Backdrop />
				<Head kicker="证据 · 眼见为实" folio="05 / 证据" f={f} />
				<div style={{position: 'absolute', left: 96, top: 150, width: 560, height: 400, background: PANEL, border: `1px solid ${HAIR}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 16px 44px rgba(20,20,20,0.10)'}}>
					<svg width="560" height="400">
						{[0, 1, 2, 3].map((i) => (
							<line key={i} x1="0" y1={80 + i * 80} x2="560" y2={80 + i * 80} stroke={HAIR} strokeWidth="1" />
						))}
						<path d="M 60 300 C 200 200, 360 260, 500 140" fill="none" stroke={ACC} strokeWidth="5" strokeLinecap="round" />
					</svg>
					<div style={{position: 'absolute', left: magX - 110, top: 150, width: 220, height: 220, borderRadius: 110, overflow: 'hidden', border: `8px solid ${ACC}`, boxShadow: '0 12px 30px rgba(0,0,0,0.25)', background: PANEL}}>
						<div style={{position: 'absolute', left: 110 - magX * 2, top: 110 - 260, width: 1120, height: 800, transform: 'scale(0.5)', transformOrigin: '0 0'}}>
							<svg width="1120" height="800">
								<path d="M 60 600 C 200 400, 360 520, 500 280" fill="none" stroke={ACC} strokeWidth="14" strokeLinecap="round" />
								<circle cx="280" cy="440" r="26" fill={INK} />
							</svg>
						</div>
					</div>
					<div style={{position: 'absolute', left: 24, bottom: 18, fontFamily: SANS, fontSize: 22, color: MUTED}}>局部放大 · 同源 2×</div>
				</div>
				{[0, 1, 2].map((i) => (
					<div key={i} style={{position: 'absolute', left: 700 + i * 26, top: 190 + i * 44, width: 330, height: 220, borderRadius: 12, background: `linear-gradient(135deg, ${i === 1 ? '#D96A4A,#8A4A33' : '#E4D8BE,#B7A67F'})`, border: '6px solid #fff', boxShadow: '0 14px 34px rgba(20,20,20,0.16)', transform: `rotate(${(i - 1) * 6}deg)`, display: 'flex', alignItems: 'flex-end'}}>
						<div style={{fontFamily: SANS, fontSize: 22, color: '#fff', padding: 14}}>{['白令海上空', '阿留申群岛', '北太平洋'][i]}</div>
					</div>
				))}
				<div style={{position: 'absolute', left: 1230, top: 150, width: 550, height: 330, background: INK, borderRadius: 14, overflow: 'hidden', boxShadow: '0 16px 44px rgba(20,20,20,0.25)'}}>
					<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 250, background: 'linear-gradient(180deg,#3A3A38,#1C1C1A)'}} />
					<div style={{position: 'absolute', left: 250, top: 86, width: 0, height: 0, borderTop: '34px solid transparent', borderBottom: '34px solid transparent', borderLeft: '52px solid #fff', opacity: 1 - play}} />
					<div style={{position: 'absolute', left: 30, bottom: 24, right: 30, height: 8, borderRadius: 4, background: 'rgba(255,255,255,0.25)'}}>
						<div style={{width: `${play * 100}%`, height: 8, borderRadius: 4, background: ACC}} />
					</div>
					<div style={{position: 'absolute', left: 30, top: 22, fontFamily: SANS, fontSize: 22, color: '#fff', letterSpacing: 3}}>驾驶舱视角 · 00:{String(Math.floor(play * 47)).padStart(2, '0')}</div>
				</div>
				<div style={{position: 'absolute', left: 96, top: 580, width: 560, height: 340, background: PANEL, border: `1px solid ${HAIR}`, borderRadius: 6, padding: '30px 34px', boxShadow: '0 12px 30px rgba(20,20,20,0.08)'}}>
					<div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 44, color: INK}}>为什么飞机总往北飞？</div>
					<div style={{fontFamily: SANS, fontSize: 20, letterSpacing: 4, color: MUTED, marginTop: 6}}>北太平洋日报 · 1998 年剪报重排</div>
					{[0, 1, 2].map((i) => (
						<div key={i} style={{display: 'flex', gap: 10, marginTop: 16}}>
							{[0.95, 0.8, 0.88].map((w, j) => (
								<div key={j} style={{height: 12, background: '#E7E2D6', borderRadius: 6, flex: w}} />
							))}
						</div>
					))}
				</div>
				<div style={{position: 'absolute', left: 700, top: 580, width: 480, height: 340, background: GLASS, border: `1px solid ${HAIR}`, borderRadius: 18, padding: '28px 32px', boxShadow: '0 12px 30px rgba(20,20,20,0.10)'}}>
					<div style={{fontFamily: SANS, fontSize: 22, letterSpacing: 5, color: MUTED}}>机上 WIFI · 实时航路</div>
					<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 52, color: INK, marginTop: 10}}>61°N 掠过阿留申</div>
					<svg width="416" height="130" style={{marginTop: 12}}>
						<path d="M 10 100 C 140 20, 280 110, 406 30" fill="none" stroke={HAIR} strokeWidth="8" strokeLinecap="round" />
						<path d="M 10 100 C 140 20, 280 110, 406 30" fill="none" stroke={ACC} strokeWidth="5" strokeLinecap="round" strokeDasharray={440} strokeDashoffset={440 * (1 - chipT)} />
					</svg>
				</div>
				<div style={{position: 'absolute', left: 1230, top: 510, width: 250, height: 410, background: INK, borderRadius: 34, padding: '22px 20px', boxShadow: '0 16px 40px rgba(20,20,20,0.3)'}}>
					<div style={{width: 90, height: 22, borderRadius: 11, background: '#333', margin: '0 auto'}} />
					<div style={{marginTop: 18, background: '#fff', borderRadius: 18, height: 200, overflow: 'hidden', position: 'relative'}}>
						<svg width="210" height="200">
							<path d="M 10 150 C 70 90, 140 120, 200 50" fill="none" stroke={ACC} strokeWidth="6" strokeLinecap="round" />
							<circle cx="105" cy="105" r="10" fill={INK} />
						</svg>
						<div style={{position: 'absolute', left: 14, bottom: 12, fontFamily: SANS, fontWeight: 800, fontSize: 26, color: INK}}>还剩 3h 12m</div>
					</div>
					<div style={{marginTop: 16, background: ACC, borderRadius: 14, textAlign: 'center', fontFamily: SANS, fontWeight: 700, fontSize: 26, color: '#fff', padding: '12px 0'}}>查看大圆航线</div>
				</div>
				<svg width="1920" height="1080" style={{position: 'absolute', inset: 0, zIndex: 4}}>
					<path d={`M ${qa[0]} ${qa[1]} C ${qc[0]} ${qc[1]}, 1400 620, ${qb[0]} ${qb[1]}`} fill="none" stroke={ACC} strokeWidth="3" strokeDasharray="10 10" opacity={0.7} />
				</svg>
				<div style={{position: 'absolute', left: chip[0] - 70, top: chip[1] - 45, width: 140, height: 90, borderRadius: 10, background: 'linear-gradient(135deg,#D96A4A,#8A4A33)', border: '4px solid #fff', boxShadow: '0 10px 24px rgba(0,0,0,0.25)', transform: `rotate(${chipAng * 0.25}deg)`, zIndex: 5}} />
			</Cam>
		</div>
	);
};

/* ---------- Act5 时间线：路径拉直 ---------- */
const Act5: React.FC<{f: number}> = ({f}) => {
	const q = interpolate(f, [200, 330], [0, 1], easeIO);
	const e1: Pt = [lerp(C1[0], lerp(A[0], B[0], 0.33), q), lerp(C1[1], 540, q)];
	const e2: Pt = [lerp(C2[0], lerp(A[0], B[0], 0.66), q), lerp(C2[1], 540, q)];
	const a: Pt = [300, 540];
	const b: Pt = [1620, 540];
	const s1: Pt = [lerp(C1[0], lerp(a[0], b[0], 0.33), q), lerp(C1[1], 540, q)];
	const s2: Pt = [lerp(C2[0], lerp(a[0], b[0], 0.66), q), lerp(C2[1], 540, q)];
	const fn = (t: number) => cubic(a, s1, s2, b, t);
	const t = interpolate(f, [40, 320], [0, 1], easeIO);
	const p = fn(t);
	const ang = cubicTan(a, s1, s2, b, t);
	const stops = [
		{tt: 0.18, city: '上海起飞', time: '01:20', note: '向东爬升至 11,000 米'},
		{tt: 0.52, city: '掠过阿留申', time: '06:40', note: '纬度最高点 61°N'},
		{tt: 0.86, city: '旧金山降落', time: '10:55', note: '全程 10 小时 35 分'},
	];
	const cx = kf(f, [[0, 960], [320, Math.min(1250, Math.max(700, p[0]))]]);
	const labels = ['起飞', '巡航', '降落'];
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<Cam cx={cx} cy={560} scale={1.18}>
				<Backdrop />
				<Head kicker="时间线 · 十小时" folio="06 / 时间线" f={f} />
				<div style={{position: 'absolute', left: 200, top: 300, fontFamily: SANS, fontWeight: 800, fontSize: 60, color: INK}}>11,000 米上空的十小时</div>
				<svg width="1920" height="1080" style={{position: 'absolute', inset: 0}}>
					<path d={`M ${a[0]} ${a[1]} C ${s1[0]} ${s1[1]}, ${s2[0]} ${s2[1]}, ${b[0]} ${b[1]}`} fill="none" stroke={HAIR} strokeWidth="10" strokeLinecap="round" />
					<path d={`M ${a[0]} ${a[1]} C ${s1[0]} ${s1[1]}, ${s2[0]} ${s2[1]}, ${b[0]} ${b[1]}`} fill="none" stroke={ACC} strokeWidth="5" strokeLinecap="round" strokeDasharray={sampleLen(fn)} strokeDashoffset={sampleLen(fn) * (1 - t)} />
				</svg>
				{stops.map((s, i) => {
					const np = fn(s.tt);
					const on = t >= s.tt;
					return (
						<div key={i} style={{position: 'absolute', left: np[0] - 190, top: 640, width: 380, opacity: on ? 1 : 0.25}}>
							<div style={{width: 24, height: 24, borderRadius: 12, background: on ? ACC : PANEL, border: `4px solid ${on ? ACC : HAIR}`, margin: '0 auto'}} />
							<div style={{marginTop: 16, background: on ? INK : PANEL, border: `1px solid ${on ? INK : HAIR}`, borderRadius: 14, padding: '22px 26px', boxShadow: '0 12px 30px rgba(20,20,20,0.12)'}}>
								<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 40, color: on ? '#fff' : INK}}>{s.city}</div>
								<div style={{fontFamily: SANS, fontSize: 26, color: on ? ACC : MUTED, marginTop: 4}}>{s.time} · {s.note}</div>
							</div>
						</div>
					);
				})}
				<ArrowHead x={p[0]} y={p[1]} angle={ang} s={1.2} />
				<div style={{position: 'absolute', left: p[0] - 90, top: p[1] - 150, width: 180, textAlign: 'center', fontFamily: SANS, fontSize: 28, fontWeight: 700, color: '#fff', background: ACC, borderRadius: 8, padding: '8px 0'}}>{labels[Math.min(2, Math.floor(t * 3))]}</div>
				<ArrowHead x={p[0]} y={p[1]} angle={ang} s={1.2} />
			</Cam>
		</div>
	);
	void e1;
	void e2;
};

/* ---------- Act6 关系网 + 收束 ---------- */
const Act6: React.FC<{f: number}> = ({f}) => {
	const nodes: Array<{p: Pt; name: string; sub: string}> = [
		{p: [480, 620], name: '上海', sub: 'PVG'},
		{p: [1440, 620], name: '旧金山', sub: 'SFO'},
		{p: [960, 320], name: '安克雷奇', sub: '备降场'},
		{p: [700, 830], name: '东京', sub: 'NRT'},
		{p: [1240, 830], name: '檀香山', sub: 'HNL'},
	];
	const edges: Array<[number, number]> = [[0, 1], [0, 2], [1, 2], [0, 3], [1, 4], [2, 4]];
	const pulse = ((f - 60) % 60) / 60;
	const scale = kf(f, [[0, 1.22], [140, 1], [240, 1], [359, 1.14]]);
	const cx = kf(f, [[0, 960], [140, 960], [240, 880], [359, 880]]);
	const cy = kf(f, [[0, 600], [140, 540], [359, 520]]);
	const cardO = interpolate(f, [230, 300], [0, 1], easeIO);
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<Cam cx={cx} cy={cy} scale={scale}>
				<Backdrop />
				<Head kicker="关系网 · 天空不是空的" folio="07 / 收束" f={f} />
				{edges.map(([i, j], k) => {
					const p1 = nodes[i].p;
					const p2 = nodes[j].p;
					const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
					const pr = interpolate(f, [10 + k * 18, 60 + k * 18], [0, 1], easeIO);
					return (
						<svg key={k} width="1920" height="1080" style={{position: 'absolute', inset: 0}}>
							<line x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke={k === 0 ? ACC : HAIR} strokeWidth={k === 0 ? 4 : 2.5} strokeDasharray={len} strokeDashoffset={len * (1 - pr)} />
						</svg>
					);
				})}
				<div style={{position: 'absolute', left: 960 - 90 * pulse, top: 500 - 90 * pulse, width: 90 + 180 * pulse, height: 90 + 180 * pulse, borderRadius: '50%', border: '3px solid rgba(232,68,46,0.7)', opacity: 0.8 * (1 - pulse)}} />
				{nodes.map((n) => (
					<div key={n.name} style={{position: 'absolute', left: n.p[0] - 90, top: n.p[1] - 52, width: 180, height: 104, borderRadius: 52, background: PANEL, border: '2px solid rgba(20,20,20,0.85)', boxShadow: '0 10px 24px rgba(20,20,20,0.12)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
						<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 36, color: INK}}>{n.name}</div>
						<div style={{fontFamily: SANS, fontSize: 20, letterSpacing: 3, color: MUTED}}>{n.sub}</div>
					</div>
				))}
				<div style={{position: 'absolute', left: 240, top: 130, width: 1440, opacity: cardO}}>
					<div style={{background: INK, borderRadius: 18, padding: '44px 56px', display: 'flex', alignItems: 'center', gap: 60, boxShadow: '0 20px 60px rgba(0,0,0,0.3)'}}>
						<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 88, color: '#fff', lineHeight: 1.2}}>别信直线。</div>
						<div>
							<div style={{fontFamily: SANS, fontSize: 28, color: '#fff', opacity: 0.75}}>上海 → 旧金山 · 大圆航线</div>
							<div style={{fontFamily: SANS, fontWeight: 800, fontSize: 60, color: ACC}}>13,400 km · 10h35m</div>
						</div>
					</div>
				</div>
			</Cam>
		</div>
	);
};

/* ---------- 主时间线 ---------- */
const renderAct = (i: number, f: number) => {
	switch (i) {
		case 0: return <Act0 f={f} />;
		case 1: return <Act1 f={f} />;
		case 2: return <Act2 f={f} />;
		case 3: return <Act3 f={f} />;
		case 4: return <Act4 f={f} />;
		case 5: return <Act5 f={f} />;
		default: return <Act6 f={f} />;
	}
};

export const VoxDeception: React.FC = () => {
	const frame = useCurrentFrame();
	let index = 0;
	for (let i = 0; i < ACTS.length; i++) {
		if (frame >= STARTS[i]) index = i;
	}
	const local = frame - STARTS[index];
	return (
		<AbsoluteFill style={{background: BG, fontFamily: SANS, overflow: 'hidden'}}>
			{local < 12 && index > 0 ? (
				<div style={{position: 'absolute', inset: 0, opacity: 1 - local / 12}}>{renderAct(index - 1, ACTS[index - 1] - 1)}</div>
			) : null}
			<div style={{position: 'absolute', inset: 0}}>{renderAct(index, local)}</div>
		</AbsoluteFill>
	);
};
