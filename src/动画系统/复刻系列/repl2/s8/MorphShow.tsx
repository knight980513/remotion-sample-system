import React from 'react';
import {
	AbsoluteFill,
	Easing,
	interpolate,
	interpolateColors,
	spring,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';

/**
 * Repl2S8MorphShow —— 浅色高级感 Morph 连续实验场（60fps）
 * 28 个话题化实验，每个效果都配一个贴合的真实话题：
 * 驿使传书 / 种子 / 铜钱 / 玉璧 / 上河图 / 江山漫游 / 浑天仪 / 活字九州 /
 * 四大发明 / 节气分组 / 静夜思 / 大运河 / 漕粮 / 朝代轴 / 丝路 / 众与人口 /
 * 角楼四季 / 皮影 / 早市夜市 / 四大名著选项卡 / 十二生肖轮播 / 城门今昔对比 /
 * 造纸五步 / 科举漏斗 / 验印放大镜 / 点将聚光灯 / 入画推镜 / 长卷收束。
 * 配色：纸色 + 暖墨 + 陶土 / 赭石 / 橄榄，禁用蓝色与深色背景。
 */

const DEMOS: Array<{id: string; title: string; sub: string; dur: number}> = [
	{id: 'position', title: '01 · 位置', sub: '驿使传书 · 长安到洛阳', dur: 96},
	{id: 'scale', title: '02 · 尺寸', sub: '一粒种子长成大树', dur: 96},
	{id: 'rotate', title: '03 · 翻面', sub: '铜钱翻面 · 通宝与月纹', dur: 96},
	{id: 'shape', title: '04 · 形状', sub: '玉璧成玺 · 外圆内方', dur: 96},
	{id: 'card', title: '05 · 卡片展开', sub: '清明上河图 · 缩略到全屏', dur: 132},
	{id: 'window', title: '06 · 图片窗口', sub: '江山漫游 · 窗口扫长卷', dur: 120},
	{id: 'explode', title: '07 · 爆炸图', sub: '浑天仪拆解 · 一变多', dur: 120},
	{id: 'merge', title: '08 · 聚合', sub: '九州碎片聚成一印', dur: 120},
	{id: 'layout', title: '09 · 布局重排', sub: '四大发明 · 年代与影响', dur: 120},
	{id: 'reflow', title: '10 · 列表流转', sub: '八节气 · 横排纵列网格', dur: 120},
	{id: 'textpos', title: '11 · 文字走位', sub: '静夜思 · 点亮明月', dur: 108},
	{id: 'number', title: '12 · 数字解释', sub: '大运河 · 1797公里', dur: 108},
	{id: 'chart', title: '13 · 文字变图表', sub: '漕粮占比 · 68%', dur: 120},
	{id: 'timeline', title: '14 · 卡片变时间线', sub: '朝代轴 · 六朝拉长', dur: 120},
	{id: 'mapnode', title: '15 · 卡片变地图节点', sub: '丝路落点 · 长安到敦煌', dur: 120},
	{id: 'titlebreak', title: '16 · 标题拆解', sub: '众与人口 · 一字三分', dur: 120},
	{id: 'photoswap', title: '17 · 图片替换', sub: '角楼四季 · 春去夏来', dur: 108},
	{id: 'videowin', title: '18 · 视频窗口', sub: '皮影戏台 · 小窗到全屏', dur: 132},
	{id: 'scene', title: '19 · 场景整体', sub: '早市变夜市 · 全场换位', dur: 132},
	{id: 'tabs', title: '20 · 选项卡', sub: '四大名著 · 点选切换', dur: 144},
	{id: 'carousel', title: '21 · 轮播', sub: '十二生肖 · 无限跑马灯', dur: 132},
	{id: 'compare', title: '22 · 今昔对比', sub: '城门今昔 · 滑杆分割', dur: 120},
	{id: 'steps', title: '23 · 步骤', sub: '造纸五步 · 节点点亮', dur: 144},
	{id: 'funnel', title: '24 · 漏斗', sub: '科举之路 · 层层筛选', dur: 132},
	{id: 'magnifier', title: '25 · 放大镜', sub: '验印 · 细看笔锋', dur: 132},
	{id: 'spotlight', title: '26 · 聚光灯', sub: '点将 · 光落武松', dur: 120},
	{id: 'camera', title: '27 · 相机', sub: '入画 · 推镜看桥', dur: 156},
	{id: 'finale', title: '28 · 终章', sub: '长卷收束 · 万物变形', dur: 156},
	{id: 'focus4', title: '29 · 四点聚焦', sub: '专注力四法 · 自上而下', dur: 220},
	{id: 'bigtree', title: '30 · 分枝树', sub: '太极分枝 · 大括号分组', dur: 280},
	{id: 'brace', title: '31 · 大括号', sub: '春之六节气 · 逐条展开', dur: 220},
];
export const MORPH_SHOW_DURATION = DEMOS.reduce((a, d) => a + d.dur, 0);

const PAPER = '#f5efe1';
const PAPER_DEEP = '#ece2cd';
const CARD = '#fbf8ee';
const INK = '#463e30';
const MUTED = '#8e8471';
const LINE = '#d9cdb2';
const TERRA = '#c06a45';
const OCHRE = '#c99646';
const OLIVE = '#7e8452';
const CLAY = '#a34a38';
const SAND = '#e6dabd';
const SEPIA = '#e0cfa8';

const FONT = '"Songti SC","Noto Serif SC","PingFang SC","Microsoft YaHei",serif';
const BODY = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const CLAMP = {
	extrapolateLeft: 'clamp' as const,
	extrapolateRight: 'clamp' as const,
};
const easeIO = {...CLAMP, easing: Easing.inOut(Easing.cubic)};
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

const softShadow = '0 18px 44px rgba(96,74,48,0.16)';
const hairShadow = '0 6px 18px rgba(96,74,48,0.12)';

const STARTS: number[] = [];
DEMOS.reduce((acc, d) => {
	STARTS.push(acc);
	return acc + d.dur;
}, 0);

const Label: React.FC<{index: number; f: number}> = () => null;

const Stage: React.FC<{children: React.ReactNode}> = ({children}) => (
	<div style={{position: 'absolute', inset: 0, zIndex: 2}}>{children}</div>
);

const Caption: React.FC<{x: number; y: number; children: React.ReactNode}> = () => null;

/* 01 位置 · 驿使传书 */
const D01: React.FC<{f: number}> = ({f}) => {
	const x = kf(f, [[0, 380], [28, 380], [72, 1450], [95, 1450]]);
	const y = kf(f, [[0, 680], [28, 680], [50, 560], [72, 640], [95, 640]]);
	return (
		<Stage>
			<div style={{position: 'absolute', left: 300, top: 770, width: 160, textAlign: 'center', fontFamily: FONT, fontSize: 44, color: INK}}>长安</div>
			<div style={{position: 'absolute', left: 1450, top: 770, width: 160, textAlign: 'center', fontFamily: FONT, fontSize: 44, color: INK}}>洛阳</div>
			<div style={{position: 'absolute', left: 330, top: 700, width: 1190, height: 5, background: LINE, borderRadius: 3}} />
			{[18, 12, 6].map((back) => {
				const bx = kf(Math.max(0, f - back), [[0, 380], [28, 380], [72, 1450], [95, 1450]]);
				const by = kf(Math.max(0, f - back), [[0, 680], [28, 680], [50, 560], [72, 640], [95, 640]]);
				return (
					<div key={back} style={{position: 'absolute', left: bx - 66, top: by - 66, width: 132, height: 132, borderRadius: 26, background: SAND, opacity: 0.5 - back * 0.015}} />
				);
			})}
			<div style={{position: 'absolute', left: x - 78, top: y - 78, width: 156, height: 156, borderRadius: 30, background: TERRA, boxShadow: softShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: FONT, fontSize: 64}}>
				信
			</div>
			<Caption x={380} y={860}>起点停留 → 中途驿站 → 终点落位</Caption>
		</Stage>
	);
};

/* 02 尺寸 · 一粒种子 */
const D02: React.FC<{f: number}> = ({f}) => {
	const p = interpolate(f, [10, 78], [0, 1], easeIO);
	const w = lerp(170, 620, p);
	const h = lerp(170, 340, p);
	const sprout = interpolate(f, [52, 78], [0, 1], CLAMP);
	return (
		<Stage>
			<div style={{position: 'absolute', left: 760 - w / 2, top: 620 - h / 2, width: w, height: h, borderRadius: lerp(85, 36, p), background: CARD, border: `1px solid ${LINE}`, boxShadow: softShadow, overflow: 'hidden'}}>
				<div style={{position: 'absolute', left: 44, top: 36, fontFamily: FONT, fontSize: lerp(44, 62, p), color: INK}}>一粒种子</div>
				<div style={{position: 'absolute', right: 60, bottom: 30, width: 44, height: 120 * sprout, background: OLIVE, borderRadius: 20, opacity: sprout}} />
				<div style={{position: 'absolute', right: 30, bottom: 90 + 40 * sprout, width: 90, height: 44, background: OLIVE, borderRadius: '50%', opacity: sprout, transform: 'rotate(-24deg)'}} />
				<div style={{position: 'absolute', right: 76, bottom: 110 + 40 * sprout, width: 90, height: 44, background: OLIVE, borderRadius: '50%', opacity: sprout, transform: 'rotate(24deg)'}} />
				<div style={{position: 'absolute', left: 44, bottom: 36, fontFamily: BODY, fontSize: 27, color: MUTED, opacity: interpolate(f, [48, 68], [0, 1], CLAMP)}}>
					尺寸与位置同步长大，幼苗随后破土。
				</div>
			</div>
			<Caption x={420} y={860}>width / height / radius 同一进度插值</Caption>
		</Stage>
	);
};

/* 03 翻面 · 铜钱 */
const D03: React.FC<{f: number}> = ({f}) => {
	const p = interpolate(f, [8, 80], [0, 1], easeIO);
	const edge = Math.cos(p * Math.PI);
	const face = p < 0.5 ? 'front' : 'back';
	return (
		<Stage>
			<div style={{position: 'absolute', left: lerp(420, 1250, p), top: 480, width: 300, height: 300, transform: `scaleX(${Math.max(0.08, Math.abs(edge))})`}}>
				<div style={{width: 300, height: 300, borderRadius: 150, background: OCHRE, border: '10px solid #a87c33', boxShadow: softShadow, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
					{face === 'front' ? (
						<div style={{textAlign: 'center', fontFamily: FONT, fontSize: 44, color: '#fdf3dd', lineHeight: 1.5}}>開元<br />通寶</div>
					) : (
						<div style={{width: 120, height: 120, borderRadius: 60, border: '10px solid #fdf3dd', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 44, color: '#fdf3dd'}}>月</div>
					)}
				</div>
			</div>
			<Caption x={560} y={860}>压扁到边缘时换面 · 实体翻转感</Caption>
		</Stage>
	);
};

/* 04 形状 · 玉璧成玺 */
const D04: React.FC<{f: number}> = ({f}) => {
	const p = interpolate(f, [8, 76], [0, 1], {...CLAMP, easing: Easing.inOut(Easing.quad)});
	const color = interpolateColors(p, [0, 1], [OCHRE, CLAY]);
	return (
		<Stage>
			<div style={{position: 'absolute', left: 780, top: 400, width: 360, height: 360, borderRadius: lerp(180, 40, p), background: color, boxShadow: softShadow, transform: `rotate(${lerp(0, 90, p)}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 120, color: CARD, opacity: interpolate(f, [40, 60], [0, 1], CLAMP)}}>
				璽
			</div>
			<Caption x={620} y={860}>圆盘收角成印 · 外圆内方</Caption>
		</Stage>
	);
};

/* 05 卡片展开 · 清明上河图 */
const D05: React.FC<{f: number}> = ({f}) => {
	const p1 = interpolate(f, [8, 62], [0, 1], easeIO);
	const p2 = interpolate(f, [66, 118], [0, 1], easeIO);
	const x = lerp(lerp(300, 560, p1), 120, p2);
	const y = lerp(lerp(560, 330, p1), 200, p2);
	const w = lerp(lerp(560, 980, p1), 1680, p2);
	const h = lerp(lerp(320, 500, p1), 740, p2);
	const r = lerp(lerp(28, 32, p1), 0, p2);
	return (
		<Stage>
			<div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: r, background: `linear-gradient(180deg,#ecdfc2 0%,#ddc194 45%,#c98f5f 75%,#a86a42 100%)`, overflow: 'hidden', boxShadow: softShadow}}>
				<div style={{position: 'absolute', left: 0, right: 0, top: '52%', height: 90, background: '#b98a5c'}} />
				<div style={{position: 'absolute', left: '8%', top: '30%', width: '26%', height: 26, borderRadius: 13, border: '10px solid #7e4a35', borderBottom: 'none', borderLeft: 'none', borderRight: 'none'}} />
				<div style={{position: 'absolute', left: 60, top: 52, fontFamily: FONT, fontSize: interpolate(p2, [0, 1], [44, 88]), color: '#fff8e8'}}>清明上河图</div>
				<div style={{position: 'absolute', left: 60, bottom: 48, fontFamily: BODY, fontSize: 30, color: '#fff3da', opacity: interpolate(f, [86, 108], [0, 1], CLAMP)}}>
					虹桥上下 · 汴河千帆过尽
				</div>
			</div>
			<Caption x={140} y={968}>缩略图 → 卡片 → 全屏 · 容器变形是关键</Caption>
		</Stage>
	);
};

/* 06 图片窗口 · 江山漫游 */
const D06: React.FC<{f: number}> = ({f}) => {
	const p = interpolate(f, [8, 104], [0, 1], easeIO);
	return (
		<Stage>
			<div style={{position: 'absolute', left: lerp(360, 460, p), top: lerp(460, 300, p), width: lerp(560, 1000, p), height: lerp(380, 560, p), borderRadius: lerp(40, 18, p), background: CARD, border: `6px solid ${CARD}`, boxShadow: softShadow, overflow: 'hidden'}}>
				<div style={{position: 'absolute', left: lerp(0, -640, p), top: 0, width: 1900, height: 560, background: `linear-gradient(180deg,#e7d6ae 0%,#d3b078 30%,${OLIVE} 55%,#5c6238 78%,#41452a 100%)`}} />
				<div style={{position: 'absolute', left: lerp(200, -440, p), top: 330, width: 500, height: 60, borderRadius: 30, background: '#efe3c6', opacity: 0.85}} />
				<div style={{position: 'absolute', left: 48, bottom: 30, fontFamily: FONT, fontSize: 44, color: CARD}}>窗口横扫 · 千里江山入框来</div>
			</div>
			<Caption x={560} y={900}>overflow hidden + 内层长卷反向漫游</Caption>
		</Stage>
	);
};

/* 07 爆炸图 · 浑天仪拆解 */
const PART_LABELS = ['底座', '立柱', '子午环', '赤道环', '转轴', '天球'];
const D07: React.FC<{f: number}> = ({f}) => {
	const d = interpolate(f, [10, 70], [0, 265], {...CLAMP, easing: Easing.out(Easing.cubic)});
	const note = interpolate(f, [60, 84], [0, 1], CLAMP);
	return (
		<Stage>
			{PART_LABELS.map((t, i) => {
				const a = (i * Math.PI) / 3 - Math.PI / 2;
				return (
					<div key={t} style={{position: 'absolute', left: 960 + Math.cos(a) * d - 95, top: 600 + Math.sin(a) * d * 0.72 - 55, width: 190, height: 110, borderRadius: i % 2 ? 26 : 55, background: i % 2 ? OCHRE : TERRA, boxShadow: hairShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: BODY, fontSize: 32}}>
						{t}
					</div>
				);
			})}
			<div style={{position: 'absolute', left: 898, top: 538, width: 124, height: 124, borderRadius: 62, background: CARD, border: `2px solid ${LINE}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 40, color: INK}}>
				核
			</div>
			<div style={{position: 'absolute', left: 0, top: 880, width: 1920, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: INK, opacity: note}}>浑天仪 · 六部件各归其位</div>
			<Caption x={700} y={930}>中心保留 · 零件飞散 · 说明延迟浮现</Caption>
		</Stage>
	);
};

/* 08 聚合 · 九州碎片聚成一印 */
const ZHOU = ['冀', '兖', '青', '徐', '扬', '荆'];
const D08: React.FC<{f: number; fps: number}> = ({f, fps}) => {
	const s = spring({frame: Math.max(0, f - 74), fps, config: {damping: 13, stiffness: 120}});
	return (
		<Stage>
			{ZHOU.map((t, i) => {
				const a = (i * Math.PI) / 3 - Math.PI / 2;
				const p = interpolate(f, [8 + i * 7, 66 + i * 7], [0, 1], easeIO);
				const d = lerp(265, 0, p);
				return (
					<div key={t} style={{position: 'absolute', left: 960 + Math.cos(a) * d - 62, top: 600 + Math.sin(a) * d * 0.72 - 62, width: 124, height: 124, borderRadius: 24, background: CARD, border: `1px solid ${LINE}`, boxShadow: hairShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 56, color: INK, opacity: interpolate(f, [78, 100], [1, 0], CLAMP)}}>
						{t}
					</div>
				);
			})}
			<div style={{position: 'absolute', left: 850, top: 490, width: 220, height: 220, borderRadius: 46, background: CLAY, boxShadow: softShadow, transform: `scale(${lerp(0.6, 1, s)})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: FONT, fontSize: 96}}>
				九州
			</div>
			<Caption x={660} y={880}>六州碎片收敛 · 落印一次坐实</Caption>
		</Stage>
	);
};

/* 09 布局重排 · 四大发明 */
const INVENTS = [
	{name: '造纸', dyn: '汉 · 蔡伦'},
	{name: '火药', dyn: '唐 · 炼丹家'},
	{name: '印刷', dyn: '宋 · 毕昇'},
	{name: '指南针', dyn: '宋 · 航海'},
];
const D09: React.FC<{f: number}> = ({f}) => {
	const rowX = [400, 740, 1080, 1420];
	const order = [2, 3, 0, 1];
	return (
		<Stage>
			<div style={{position: 'absolute', left: 400, top: 260, fontFamily: BODY, fontSize: 26, color: MUTED, opacity: interpolate(f, [0, 20], [1, 0], CLAMP)}}>按年代排列 ↓</div>
			<div style={{position: 'absolute', left: 400, top: 260, fontFamily: BODY, fontSize: 26, color: TERRA, opacity: interpolate(f, [70, 90], [0, 1], CLAMP)}}>按影响重排 ↓</div>
			{INVENTS.map((c, i) => {
				const target = order[i];
				const p = interpolate(f, [10 + i * 9, 70 + i * 9], [0, 1], easeIO);
				return (
					<div key={c.name} style={{position: 'absolute', left: lerp(rowX[i], 430, p) - 130, top: lerp(560, 350 + target * 140, p) - 70, width: 260, height: 140, borderRadius: 24, background: i % 2 ? CARD : SAND, border: `1px solid ${LINE}`, boxShadow: hairShadow, padding: '18px 24px'}}>
						<div style={{fontFamily: FONT, fontSize: 52, color: INK}}>{c.name}</div>
						<div style={{fontFamily: BODY, fontSize: 24, color: MUTED, marginTop: 6}}>{c.dyn}</div>
					</div>
				);
			})}
			<Caption x={430} y={920}>稳定 key + 延迟错峰 · 介绍多种现象的利器</Caption>
		</Stage>
	);
};

/* 10 列表流转 · 八节气 */
const JIEQI = ['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'];
const D10: React.FC<{f: number}> = ({f}) => {
	const p1 = interpolate(f, [8, 46], [0, 1], easeIO);
	const p2 = interpolate(f, [56, 100], [0, 1], easeIO);
	return (
		<Stage>
			{JIEQI.map((c, i) => {
				const rx = 200 + i * 212;
				const ry = 600;
				const rw = 190;
				const rh = 110;
				const cxp = 480;
				const cyp = 170 + i * 100;
				const cw = 250;
				const ch = 82;
				const gx = 500 + (i % 4) * 300;
				const gy = 450 + Math.floor(i / 4) * 175;
				const gw = 280;
				const gh = 150;
				const x = lerp(lerp(rx, cxp, p1), gx, p2);
				const y = lerp(lerp(ry, cyp, p1), gy, p2);
				const w = lerp(lerp(rw, cw, p1), gw, p2);
				const h = lerp(lerp(rh, ch, p1), gh, p2);
				return (
					<div key={c} style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: 22, background: i % 2 ? CARD : SAND, border: `1px solid ${LINE}`, boxShadow: hairShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: lerp(lerp(40, 32, p1), 46, p2), color: INK}}>
						{c}
					</div>
				);
			})}
			<Caption x={480} y={900}>横排 → 纵列 → 网格 · 同一批节气牌</Caption>
		</Stage>
	);
};

/* 11 文字走位 · 静夜思 */
const D11: React.FC<{f: number}> = ({f}) => {
	const words = ['举头', '望明月', '低头', '思故乡'];
	return (
		<Stage>
			<div style={{position: 'absolute', left: 0, top: 480, width: 1920, display: 'flex', justifyContent: 'center', gap: 60}}>
				{words.map((w, i) => {
					const p = interpolate(f, [10 + i * 8, 62 + i * 8], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
					const hot = i === 1;
					return (
						<div key={w} style={{fontFamily: FONT, fontSize: lerp(60, hot ? 116 : 72, p), fontWeight: 700, color: hot ? TERRA : INK, transform: `translate(${(i - 1.5) * lerp(0, 24, p)}px, ${lerp(110, (i - 1.5) * 40, p)}px)`}}>
							{w}
						</div>
					);
				})}
			</div>
			<Caption x={660} y={860}>四组词散开 · 明月被点亮放大</Caption>
		</Stage>
	);
};

/* 12 数字解释 · 大运河 */
const D12: React.FC<{f: number}> = ({f}) => {
	const value = Math.round(kf(f, [[8, 0], [70, 1797]]));
	const unit = f < 44 ? '' : f < 72 ? '公里' : '公里 · 贯通南北';
	return (
		<Stage>
			<div style={{position: 'absolute', left: 0, top: 300, width: 1920, textAlign: 'center', fontFamily: BODY, fontSize: 32, color: MUTED, letterSpacing: 10}}>隋唐大运河全长</div>
			<div style={{position: 'absolute', left: 0, top: 430, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: interpolate(f, [8, 76], [120, 150], CLAMP), color: INK}}>
				{value}
				<span style={{fontSize: unit.length > 2 ? 40 : 54, color: TERRA, marginLeft: 18}}>{unit}</span>
			</div>
			<div style={{position: 'absolute', left: 560, top: 720, width: 800, height: 10, borderRadius: 5, background: SAND}}>
				<div style={{width: `${(value / 1797) * 100}%`, height: 10, borderRadius: 5, background: TERRA}} />
			</div>
			<Caption x={700} y={860}>数值滚动分段 · 单位延迟生长</Caption>
		</Stage>
	);
};

/* 13 文字变图表 · 漕粮占比 */
const D13: React.FC<{f: number}> = ({f}) => {
	const p = interpolate(f, [8, 96], [0, 1], CLAMP);
	const C = 2 * Math.PI * 110;
	return (
		<Stage>
			<div style={{position: 'absolute', left: 0, top: 360, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 130, color: INK, opacity: interpolate(f, [8, 40], [1, 0], CLAMP)}}>
				68%
			</div>
			<div style={{position: 'absolute', left: 0, top: 530, width: 1920, textAlign: 'center', fontFamily: BODY, fontSize: 28, color: MUTED, opacity: interpolate(f, [8, 40], [1, 0], CLAMP)}}>江南漕粮占全国</div>
			<div style={{position: 'absolute', left: 510, top: 770, width: 900, height: 44, borderRadius: 22, background: SAND, overflow: 'hidden', opacity: interpolate(f, [34, 48], [0, 1], CLAMP)}}>
				<div style={{width: 900 * 0.68 * clamp01(interpolate(p, [0.3, 0.62], [0, 1], CLAMP)), height: 44, background: `linear-gradient(90deg, ${TERRA}, ${OCHRE})`}} />
			</div>
			<svg width="1920" height="1080" style={{position: 'absolute', inset: 0}}>
				<circle cx="960" cy="590" r="110" fill="none" stroke={SAND} strokeWidth="32" opacity={interpolate(f, [60, 72], [0, 1], CLAMP)} />
				<circle cx="960" cy="590" r="110" fill="none" stroke={OLIVE} strokeWidth="32" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - 0.68 * clamp01(interpolate(p, [0.62, 1], [0, 1], CLAMP)))} opacity={interpolate(f, [60, 72], [0, 1], CLAMP)} transform="rotate(-90 960 590)" />
			</svg>
			<Caption x={660} y={900}>同一进度驱动文字条形圆环</Caption>
		</Stage>
	);
};

/* 14 卡片变时间线 · 朝代轴 */
const DYNASTY = ['汉', '唐', '宋', '元', '明', '清'];
const D14: React.FC<{f: number}> = ({f}) => {
	const stretch = interpolate(f, [10, 56], [0, 1], easeIO);
	return (
		<Stage>
			<div style={{position: 'absolute', left: lerp(300, 300, stretch), top: lerp(500, 626, stretch), width: lerp(420, 1320, stretch), height: lerp(200, 12, stretch), borderRadius: 12, background: TERRA, boxShadow: hairShadow}} />
			{DYNASTY.map((y, i) => {
				const o = interpolate(f, [50 + i * 7, 64 + i * 7], [0, 1], CLAMP);
				const x = 300 + i * 264;
				return (
					<div key={y} style={{position: 'absolute', left: x - 60, top: 620, width: 120, textAlign: 'center', opacity: o}}>
						<div style={{width: 26, height: 26, borderRadius: 13, background: CARD, border: `4px solid ${TERRA}`, margin: '0 auto'}} />
						<div style={{fontFamily: FONT, fontSize: 40, color: INK, marginTop: 10}}>{y}</div>
					</div>
				);
			})}
			<div style={{position: 'absolute', left: 700, top: 380, width: 280, height: 160, borderRadius: 18, background: CARD, border: `1px solid ${LINE}`, boxShadow: hairShadow, opacity: interpolate(f, [72, 88], [0, 1], CLAMP), display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 44, color: INK}}>
				盛唐气象
			</div>
			<Caption x={480} y={900}>卡片拉长成轴 · 唐节点长出图片</Caption>
		</Stage>
	);
};

/* 15 卡片变地图节点 · 丝路落点 */
const D15: React.FC<{f: number}> = ({f}) => {
	const p = interpolate(f, [8, 64], [0, 1], easeIO);
	const route = interpolate(f, [62, 100], [0, 1], CLAMP);
	const pulse = (f % 48) / 48;
	return (
		<Stage>
			<div style={{position: 'absolute', left: 380, top: 300, width: 1160, height: 560, borderRadius: 28, background: CARD, border: `1px solid ${LINE}`, boxShadow: softShadow, overflow: 'hidden'}}>
				<svg width="1160" height="560" style={{position: 'absolute'}}>
					<path d="M -40 420 C 240 320, 420 470, 640 360 S 980 300, 1220 380" fill="none" stroke={LINE} strokeWidth="3" />
					<path d="M -40 470 C 260 380, 440 520, 660 410 S 990 350, 1220 430" fill="none" stroke={SAND} strokeWidth="3" />
					<path d="M 320 30 L 640 130" fill="none" stroke={TERRA} strokeWidth="7" strokeLinecap="round" strokeDasharray={400} strokeDashoffset={400 * (1 - route)} />
				</svg>
				<div style={{position: 'absolute', left: lerp(180, 303, p), top: lerp(380, 13, p), width: lerp(300, 34, p), height: lerp(120, 34, p), borderRadius: lerp(20, 17, p), background: TERRA, boxShadow: hairShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: BODY, fontSize: 30, color: CARD, overflow: 'hidden'}}>
					{p < 0.7 ? '长安' : ''}
				</div>
				<div style={{position: 'absolute', left: 303 - 90 * pulse, top: 13 - 90 * pulse, width: 34 + 180 * pulse, height: 34 + 180 * pulse, borderRadius: '50%', border: `3px solid ${TERRA}`, opacity: 0.7 * (1 - pulse) * interpolate(f, [50, 64], [0, 1], CLAMP)}} />
				<div style={{position: 'absolute', left: 640, top: 100, fontFamily: BODY, fontSize: 30, color: INK, opacity: route}}>敦煌 · 丝路西行</div>
			</div>
			<Caption x={480} y={900}>长安卡收缩成点 · 再向西点亮敦煌</Caption>
		</Stage>
	);
};

/* 16 标题拆解 · 众与人口 */
const D16: React.FC<{f: number}> = ({f}) => {
	const p1 = interpolate(f, [8, 48], [0, 1], easeIO);
	const p2 = interpolate(f, [56, 100], [0, 1], easeIO);
	const targets: Array<[number, number]> = [[620, 480], [960, 430], [1300, 480]];
	const bars = [0.4, 0.75, 1];
	const labels = ['汉 · 五千万', '唐 · 八千万', '宋 · 上亿'];
	return (
		<Stage>
			<div style={{position: 'absolute', left: 0, top: 380, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 150, color: INK, opacity: interpolate(f, [8, 30], [1, 0], CLAMP)}}>众</div>
			{targets.map((t, i) => {
				const x = lerp(960, t[0], p1);
				const y = lerp(470, t[1], p1);
				return (
					<div key={i} style={{position: 'absolute', left: x - 55, top: y - 55, width: 110, height: 110, borderRadius: 26, background: CARD, border: `1px solid ${LINE}`, boxShadow: hairShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 62, color: INK, opacity: interpolate(f, [14, 26], [0, 1], CLAMP)}}>
						人
					</div>
				);
			})}
			{bars.map((b, i) => (
				<div key={i} style={{position: 'absolute', left: targets[i][0] - 45, bottom: 190, width: 90, height: 280 * b * p2, borderRadius: 16, background: i === 2 ? TERRA : OCHRE, opacity: p2}} />
			))}
			{labels.map((t, i) => (
				<div key={t} style={{position: 'absolute', left: targets[i][0] - 110, bottom: 130, width: 220, textAlign: 'center', fontFamily: BODY, fontSize: 25, color: INK, opacity: p2}}>{t}</div>
			))}
			<Caption x={640} y={920}>一字三分 · 再长成三代人口柱</Caption>
		</Stage>
	);
};

/* 17 图片替换 · 角楼四季 */
const D17: React.FC<{f: number}> = ({f}) => {
	const out = interpolate(f, [8, 48], [0, 1], {...CLAMP, easing: Easing.in(Easing.cubic)});
	const enter = interpolate(f, [42, 92], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	return (
		<Stage>
			<div style={{position: 'absolute', left: 0, top: 300, width: 1920, textAlign: 'center', fontFamily: BODY, fontSize: 28, color: MUTED, letterSpacing: 8}}>角楼四季 · 同一机位</div>
			<div style={{position: 'absolute', left: 660, top: 380, width: 600, height: 420, borderRadius: 26, background: `linear-gradient(180deg,#e8d9b8,#d9b98c 55%,${OLIVE} 100%)`, boxShadow: softShadow, transform: `translate(${lerp(0, -180, out)}px, 0) rotate(${lerp(0, -10, out)}deg) scale(${lerp(1, 0.82, out)})`, opacity: 1 - out, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 64, color: CARD}}>
				春分
			</div>
			<div style={{position: 'absolute', left: 660, top: 380, width: 600, height: 420, borderRadius: 26, background: `linear-gradient(180deg,#e9c88f,#d99a55 55%,${TERRA} 100%)`, boxShadow: softShadow, transform: `translate(${lerp(180, 0, enter)}px, 0) rotate(${lerp(10, 0, enter)}deg) scale(${lerp(0.82, 1, enter)})`, opacity: enter, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 64, color: CARD}}>
				夏至
			</div>
			<Caption x={660} y={880}>春滑出夏展开 · 秋冬同理可复用</Caption>
		</Stage>
	);
};

/* 18 视频窗口 · 皮影戏台 */
const D18: React.FC<{f: number}> = ({f}) => {
	const p1 = interpolate(f, [8, 48], [0, 1], easeIO);
	const p2 = interpolate(f, [56, 112], [0, 1], easeIO);
	const x = lerp(lerp(300, 1060, p1), 460, p2);
	const y = lerp(lerp(560, 320, p1), 250, p2);
	const w = lerp(560, 1000, p2);
	const h = lerp(320, 580, p2);
	const play = kf(f, [[0, 0], [120, 1]]);
	const bob = Math.sin(f * 0.25) * 10;
	return (
		<Stage>
			<div style={{position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: lerp(26, 12, p2), background: '#efe0bd', border: `6px solid ${INK}`, boxShadow: softShadow, overflow: 'hidden'}}>
				<div style={{position: 'absolute', right: 120, top: 90, width: 110, height: 110, borderRadius: 55, background: TERRA, opacity: 0.85}} />
				<div style={{position: 'absolute', left: 180 + bob, bottom: 120, width: 70, height: 170, borderRadius: 30, background: INK}} />
				<div style={{position: 'absolute', left: 165 + bob, bottom: 260, width: 100, height: 70, borderRadius: 30, background: INK}} />
				<div style={{position: 'absolute', left: 330 - bob, bottom: 120, width: 110, height: 110, borderRadius: 20, background: INK}} />
				<div style={{position: 'absolute', left: 60, bottom: 56, right: 60, height: 12, borderRadius: 6, background: 'rgba(70,62,48,0.2)'}}>
					<div style={{width: `${play * 100}%`, height: 12, borderRadius: 6, background: TERRA}} />
				</div>
				<div style={{position: 'absolute', left: 60, top: 40, fontFamily: FONT, fontSize: 40, color: INK}}>皮影 · 大圣闹天宫</div>
			</div>
			<Caption x={480} y={900}>戏台先走位再放大 · 影人全程在动</Caption>
		</Stage>
	);
};

/* 19 场景整体 · 早市变夜市 */
const D19: React.FC<{f: number}> = ({f}) => {
	const p = interpolate(f, [8, 100], [0, 1], easeIO);
	const item = (i: number, x0: number, y0: number, x1: number, y1: number, node: React.ReactNode) => {
		const q = interpolate(f, [8 + i * 7, 78 + i * 7], [0, 1], easeIO);
		return (
			<div style={{position: 'absolute', left: lerp(x0, x1, q), top: lerp(y0, y1, q)}}>
				{node}
			</div>
		);
	};
	const stalls = ['茶摊', '饼铺', '花市'];
	return (
		<Stage>
			{item(0, 300, 300, 1290, 280, <div style={{fontFamily: FONT, fontSize: 72, color: INK, width: 480}}>{p < 0.5 ? '清晨早市' : '华灯夜市'}</div>)}
			{stalls.map((s, i) =>
				item(i + 1, 300 + i * 420, 560, 420 + i * 380, 600, (
					<div style={{width: 300, height: 190, borderRadius: 20, background: i === 1 ? SAND : CARD, border: `1px solid ${LINE}`, boxShadow: hairShadow, padding: '20px 26px'}}>
						<div style={{width: 248, height: 40, borderRadius: 8, background: i === 1 ? TERRA : OCHRE, opacity: 0.75}} />
						<div style={{fontFamily: FONT, fontSize: 46, color: INK, marginTop: 16}}>{s}</div>
					</div>
				)),
			)}
			{item(4, 300, 800, 1300, 800, (
				<div style={{display: 'flex', gap: 18}}>
					{[0, 1, 2, 3, 4].map((k) => (
						<div key={k} style={{width: 40, height: 40, borderRadius: 20, background: k % 2 ? OCHRE : TERRA, opacity: 0.85}} />
					))}
				</div>
			))}
			<div style={{position: 'absolute', inset: 0, background: TERRA, opacity: 0.16 * p, pointerEvents: 'none'}} />
			{[0, 1, 2].map((k) => (
				<div key={k} style={{position: 'absolute', left: 500 + k * 420, top: 220, width: 54, height: 54, borderRadius: 27, background: OCHRE, boxShadow: '0 0 30px 12px rgba(201,150,70,0.5)', opacity: p}} />
			))}
			<Caption x={480} y={920}>统一进度 · 主次 stagger · 灯笼随夜而亮</Caption>
		</Stage>
	);
};

/* 20 选项卡 · 四大名著 */
const BOOKS = [
	{name: '红楼梦', author: '曹雪芹', line: '满纸荒唐言 · 一把辛酸泪', c: TERRA},
	{name: '西游记', author: '吴承恩', line: '敢问路在何方 · 路在脚下', c: OCHRE},
	{name: '水浒传', author: '施耐庵', line: '替天行道 · 一百单八将', c: OLIVE},
	{name: '三国演义', author: '罗贯中', line: '话说天下大势 · 分久必合', c: CLAY},
];
const D20: React.FC<{f: number}> = ({f}) => {
	const idx = Math.min(3, Math.floor(f / 36));
	const ix = kf(f, [[0, 330], [30, 330], [40, 650], [66, 650], [76, 970], [102, 970], [112, 1290], [140, 1290]]);
	const local = f - idx * 36;
	const enter = interpolate(local, [0, 14], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	const b = BOOKS[idx];
	return (
		<Stage>
			{BOOKS.map((t, i) => (
				<div key={t.name} style={{position: 'absolute', left: 330 + i * 320, top: 300, width: 300, height: 96, borderRadius: 48, background: i === idx ? INK : CARD, border: `1px solid ${LINE}`, boxShadow: hairShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 44, color: i === idx ? CARD : INK}}>
					{t.name.slice(0, 2)}
				</div>
			))}
			<div style={{position: 'absolute', left: ix, top: 408, width: 300, height: 10, borderRadius: 5, background: TERRA}} />
			<div style={{position: 'absolute', left: 460 + (1 - enter) * 70, top: 480, width: 1000, height: 320, borderRadius: 30, background: CARD, border: `1px solid ${LINE}`, boxShadow: softShadow, opacity: enter, overflow: 'hidden'}}>
				<div style={{position: 'absolute', left: 60, top: 60, width: 200, height: 200, borderRadius: 24, background: b.c, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: FONT, fontSize: 72}}>
					{b.name.slice(0, 1)}
				</div>
				<div style={{position: 'absolute', left: 310, top: 66, fontFamily: FONT, fontSize: 68, color: INK}}>{b.name}</div>
				<div style={{position: 'absolute', left: 310, top: 160, fontFamily: BODY, fontSize: 30, color: MUTED}}>{b.author} 著</div>
				<div style={{position: 'absolute', left: 310, top: 220, fontFamily: BODY, fontSize: 30, color: INK}}>{b.line}</div>
			</div>
			<Caption x={460} y={880}>指示条滑动 · 内容卡同步变形 · 介绍多现象必备</Caption>
		</Stage>
	);
};

/* 21 轮播 · 十二生肖 */
const ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const D21: React.FC<{f: number}> = ({f}) => {
	const step = 224;
	const totalW = 12 * step;
	const offset = f * 7;
	return (
		<Stage>
			<div style={{position: 'absolute', left: 0, top: 300, width: 1920, textAlign: 'center', fontFamily: BODY, fontSize: 28, color: MUTED, letterSpacing: 10}}>十二生肖 · 子鼠开轮</div>
			<div style={{position: 'absolute', left: 957, top: 420, width: 6, height: 330, background: TERRA, borderRadius: 3, opacity: 0.7}} />
			{ANIMALS.map((t, i) => {
				const rel = (((i * step - offset) % totalW) + totalW) % totalW;
				const x = 960 + (rel - totalW / 2);
				const near = clamp01(1 - Math.abs(x - 960) / 760);
				if (near <= 0) return null;
				return (
					<div key={t} style={{position: 'absolute', left: x - 95 * (0.8 + 0.4 * near), top: 470 - 60 * near, width: 190 * (0.8 + 0.4 * near), height: 230 * (0.8 + 0.4 * near), borderRadius: 26, background: i % 2 ? CARD : SAND, border: `2px solid ${near > 0.85 ? TERRA : LINE}`, boxShadow: hairShadow, opacity: 0.35 + 0.65 * near, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
						<div style={{fontFamily: FONT, fontSize: 90 * (0.8 + 0.4 * near), color: INK}}>{t}</div>
						<div style={{fontFamily: BODY, fontSize: 24, color: MUTED}}>第{i + 1}位</div>
					</div>
				);
			})}
			<Caption x={620} y={880}>中央高亮线 · 两侧渐隐 · 首尾无缝衔接</Caption>
		</Stage>
	);
};

/* 22 今昔对比 · 城门滑杆 */
const D22: React.FC<{f: number}> = ({f}) => {
	const dx = kf(f, [[0, 1150], [36, 700], [72, 1220], [100, 960], [119, 960]]);
	return (
		<Stage>
			<div style={{position: 'absolute', left: 360, top: 280, width: 1200, height: 560, borderRadius: 28, overflow: 'hidden', boxShadow: softShadow, background: `linear-gradient(180deg,#e5c88f,#cf9248 60%,#a86a42 100%)`}}>
				<div style={{position: 'absolute', left: 420, bottom: 0, width: 360, height: 380, background: '#8a5a38', borderRadius: '180px 180px 0 0'}} />
				<div style={{position: 'absolute', left: 60, top: 40, fontFamily: FONT, fontSize: 52, color: '#fff5df'}}>今 · 车水马龙</div>
				<div style={{position: 'absolute', left: 0, top: 0, width: dx - 360, height: 560, overflow: 'hidden', background: SEPIA}}>
					<div style={{position: 'absolute', left: 0, top: 0, width: 1200, height: 560}}>
						<div style={{position: 'absolute', left: 480, bottom: 0, width: 240, height: 340, background: '#9a7c50'}} />
						<div style={{position: 'absolute', left: 520, bottom: 60, width: 160, height: 200, borderRadius: '80px 80px 0 0', background: SEPIA}} />
						<div style={{position: 'absolute', left: 60, top: 40, fontFamily: FONT, fontSize: 52, color: '#6b5636'}}>昔 · 青砖城门</div>
					</div>
				</div>
				<div style={{position: 'absolute', left: dx - 360 - 3, top: 0, width: 6, height: 560, background: CARD}} />
				<div style={{position: 'absolute', left: dx - 360 - 37, top: 253, width: 74, height: 74, borderRadius: 37, background: TERRA, border: '5px solid #fbf8ee', display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: BODY, fontSize: 30}}>⇔</div>
			</div>
			<Caption x={560} y={900}>滑杆左右扫 · 今昔同框 · 手柄即焦点</Caption>
		</Stage>
	);
};

/* 23 步骤 · 造纸五步 */
const PAPER_STEPS = [
	{kv: '斩竹', de: '取竹漂塘'},
	{kv: '沤料', de: '石灰蒸煮'},
	{kv: '捶打', de: '舂臼成泥'},
	{kv: '抄纸', de: '帘抄纸膜'},
	{kv: '晾晒', de: '焙干成纸'},
];
const D23: React.FC<{f: number}> = ({f}) => {
	const lineW = kf(f, [[8, 0], [120, 1200], [143, 1200]]);
	return (
		<Stage>
			<div style={{position: 'absolute', left: 360, top: 300, width: 1200, textAlign: 'center', fontFamily: FONT, fontSize: 56, color: INK}}>蔡伦造纸 · 五步成纸</div>
			<div style={{position: 'absolute', left: 360, top: 458, width: 1200, height: 6, borderRadius: 3, background: SAND}}>
				<div style={{width: lineW, height: 6, borderRadius: 3, background: TERRA}} />
			</div>
			{PAPER_STEPS.map((s, i) => {
				const x = 360 + i * 300;
				const on = f > 16 + i * 24;
				const pop = interpolate(f, [16 + i * 24, 30 + i * 24], [0.6, 1], CLAMP);
				return (
					<div key={s.kv} style={{position: 'absolute', left: x - 110, top: 430, width: 220, textAlign: 'center', opacity: on ? 1 : 0.45, transform: `scale(${pop})`}}>
						<div style={{width: 64, height: 64, borderRadius: 32, background: on ? TERRA : CARD, border: `3px solid ${on ? TERRA : LINE}`, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: on ? CARD : MUTED, fontFamily: FONT, fontSize: 32}}>{i + 1}</div>
						<div style={{fontFamily: FONT, fontSize: 44, color: INK, marginTop: 14}}>{s.kv}</div>
						<div style={{fontFamily: BODY, fontSize: 24, color: MUTED, marginTop: 6}}>{s.de}</div>
					</div>
				);
			})}
			<Caption x={560} y={900}>连接线生长 · 节点逐个点亮 · 流程类通用</Caption>
		</Stage>
	);
};

/* 24 漏斗 · 科举之路 */
const D24: React.FC<{f: number}> = ({f}) => {
	const n = Math.round(kf(f, [[8, 40000], [60, 3800], [110, 300]]));
	const tiers = [
		{label: '乡试', w: 1100, y: 400},
		{label: '会试', w: 760, y: 530},
		{label: '殿试', w: 420, y: 660},
	];
	return (
		<Stage>
			<div style={{position: 'absolute', left: 0, top: 270, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 56, color: INK}}>科举之路 · 层层筛选</div>
			{tiers.map((t, i) => (
				<div key={t.label} style={{position: 'absolute', left: 960 - t.w / 2, top: t.y, width: t.w, height: 110, background: i === 2 ? TERRA : i === 1 ? OCHRE : SAND, clipPath: 'polygon(4% 0, 96% 0, 88% 100%, 12% 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 44, color: i === 2 ? CARD : INK, opacity: interpolate(f, [8 + i * 20, 24 + i * 20], [0, 1], CLAMP)}}>
					{t.label}
				</div>
			))}
			{[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
				const x0 = 560 + k * 115;
				const y = kf(f, [[8 + k * 4, 330], [118, 830]]);
				if (y > 762) return null;
				const q = clamp01((y - 330) / 500);
				return (
					<div key={k} style={{position: 'absolute', left: lerp(x0, 960, q) - 14, top: y - 14, width: 28, height: 28, borderRadius: 14, background: k < 2 ? TERRA : LINE, opacity: y > 700 ? Math.max(0, 1 - (y - 700) / 62) : 0.9}} />
				);
			})}
			<div style={{position: 'absolute', left: 0, top: 830, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 64, color: CLAY}}>仅存 {n} 人</div>
			<Caption x={640} y={940}>考生下落收窄 · 数字同步递减</Caption>
		</Stage>
	);
};

/* 25 放大镜 · 验印 */
const SealScene: React.FC = () => (
	<>
		<div style={{position: 'absolute', left: 560, top: 300, width: 800, height: 480, borderRadius: 12, background: '#f3e8cf', border: `1px solid ${LINE}`}} />
		<div style={{position: 'absolute', left: 805, top: 445, width: 190, height: 190, borderRadius: 18, background: CLAY, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: FONT, fontSize: 120}}>
			印
		</div>
		<div style={{position: 'absolute', left: 620, top: 660, fontFamily: BODY, fontSize: 26, color: MUTED}}>传国之印 · 细看笔锋转折</div>
	</>
);
const D25: React.FC<{f: number}> = ({f}) => {
	const lx = kf(f, [[8, 700], [60, 900], [110, 1110]]);
	const ly = 540 + Math.sin(f * 0.12) * 36;
	const S = 2.4;
	return (
		<Stage>
			<SealScene />
			<div style={{position: 'absolute', left: lx - 112, top: ly - 112, width: 224, height: 224, borderRadius: 112, overflow: 'hidden', border: `10px solid ${TERRA}`, boxShadow: softShadow, background: '#f3e8cf'}}>
				<div style={{position: 'absolute', left: 112 - lx * S, top: 112 - ly * S, width: 1920, height: 1080, transform: `scale(${S})`, transformOrigin: '0 0'}}>
					<SealScene />
				</div>
			</div>
			<Caption x={620} y={880}>镜内为 2.4 倍同源放大 · 笔画转折毕现</Caption>
		</Stage>
	);
};

/* 26 聚光灯 · 点将 */
const HEROES = [
	{name: '林冲', bg: OCHRE},
	{name: '武松', bg: TERRA},
	{name: '鲁智深', bg: OLIVE},
	{name: '李逵', bg: CLAY},
];
const D26: React.FC<{f: number}> = ({f}) => {
	const sx = kf(f, [[8, 480], [58, 1440], [72, 1440], [84, 800], [119, 800]]);
	const settled = interpolate(f, [88, 102], [0, 1], CLAMP);
	return (
		<Stage>
			{HEROES.map((t, i) => (
				<div key={t.name} style={{position: 'absolute', left: 480 + i * 320 - 95, top: 460, width: 190, height: 190, borderRadius: 95, background: t.bg, border: '8px solid #fbf8ee', boxShadow: hairShadow, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: FONT, fontSize: 72}}>
					{t.name[0]}
				</div>
			))}
			{HEROES.map((t, i) => (
				<div key={t.name} style={{position: 'absolute', left: 480 + i * 320 - 95, top: 675, width: 190, textAlign: 'center', fontFamily: FONT, fontSize: 44, color: INK}}>{t.name}</div>
			))}
			<div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle 185px at ${sx}px 555px, rgba(0,0,0,0) 0 168px, rgba(93,77,55,0.45) 186px)`, pointerEvents: 'none'}} />
			<div style={{position: 'absolute', left: 610, top: 760, width: 380, height: 120, borderRadius: 22, background: CARD, border: `2px solid ${TERRA}`, boxShadow: softShadow, opacity: settled, transform: `translateY(${(1 - settled) * 30}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
				<div style={{fontFamily: FONT, fontSize: 44, color: INK}}>行者武松</div>
				<div style={{fontFamily: BODY, fontSize: 24, color: MUTED}}>景阳冈打虎 · 就位</div>
			</div>
			<Caption x={620} y={920}>光束横扫四将 · 落定武松出牌</Caption>
		</Stage>
	);
};

/* 27 相机 · 入画 */
const D27: React.FC<{f: number}> = ({f}) => {
	const scale = kf(f, [[10, 1], [100, 1.7], [118, 1.7], [150, 1.12]]);
	return (
		<Stage>
			<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
				<div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${960 - 1150 * scale}px, ${540 - 600 * scale}px) scale(${scale})`, transformOrigin: '0 0'}}>
					<div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg,#eee0bd 0%,#ddbe8d 45%,#c08a54 100%)`}} />
					<div style={{position: 'absolute', left: 240, top: 120, width: 130, height: 130, borderRadius: 65, background: OCHRE}} />
					<div style={{position: 'absolute', left: 0, top: 0, width: 700, height: 560, background: OLIVE, opacity: 0.55, clipPath: 'polygon(0 100%, 38% 30%, 70% 100%)'}} />
					<div style={{position: 'absolute', left: 1150, top: 200, width: 700, height: 480, background: '#6d7440', opacity: 0.6, clipPath: 'polygon(0 100%, 45% 20%, 100% 100%)'}} />
					<div style={{position: 'absolute', left: 0, right: 0, top: 640, height: 440, background: '#c9a066'}} />
					<div style={{position: 'absolute', left: 900, top: 520, width: 500, height: 200, borderRadius: '250px 250px 0 0', border: '34px solid #7e4a35', borderBottom: 'none'}} />
					<div style={{position: 'absolute', left: 1080, top: 700, width: 150, height: 54, borderRadius: 12, background: '#5c3a26'}} />
					<div style={{position: 'absolute', left: 1140, top: 640, width: 30, height: 70, borderRadius: 12, background: '#3d2c1e'}} />
					<div style={{position: 'absolute', left: 300, top: 780, width: 26, height: 60, borderRadius: 12, background: '#3d2c1e'}} />
					<div style={{position: 'absolute', left: 1500, top: 760, width: 26, height: 60, borderRadius: 12, background: '#3d2c1e'}} />
				</div>
			</div>
			<Caption x={620} y={920}>镜头只做推拉 · 事件外完全静止</Caption>
		</Stage>
	);
};

/* 28 终章 · 长卷收束 */
const FINALE = [
	{zi: '画', label: '上河图', c: TERRA},
	{zi: '仪', label: '浑天仪', c: OCHRE},
	{zi: '字', label: '活字', c: OLIVE},
	{zi: '书', label: '名著', c: CLAY},
	{zi: '肖', label: '生肖', c: TERRA},
	{zi: '河', label: '运河', c: OCHRE},
];
const D28: React.FC<{f: number; fps: number}> = ({f, fps}) => {
	const s = spring({frame: Math.max(0, f - 84), fps, config: {damping: 14, stiffness: 110}});
	return (
		<Stage>
			{FINALE.map((t, i) => {
				const p = interpolate(f, [8 + i * 10, 52 + i * 10], [0, 1], easeIO);
				const fromLeft = i % 2 === 0;
				return (
					<div key={t.label} style={{position: 'absolute', left: lerp(fromLeft ? -260 : 1980, 250 + i * 245, p), top: 560, width: 200, height: 240, borderRadius: 26, background: CARD, border: `2px solid ${LINE}`, boxShadow: hairShadow, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
						<div style={{width: 96, height: 96, borderRadius: 24, background: t.c, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CARD, fontFamily: FONT, fontSize: 56}}>{t.zi}</div>
						<div style={{fontFamily: BODY, fontSize: 28, color: INK, marginTop: 14}}>{t.label}</div>
					</div>
				);
			})}
			<div style={{position: 'absolute', left: 0, top: 300, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 96 * s, color: INK, opacity: s}}>万物皆可变形</div>
			<Caption x={620} y={900}>六话题卡片归位 · 全片无一次硬切</Caption>
		</Stage>
	);
};

/* 29 四点聚焦 · 镜头自上而下展示四点 */
const FOCUS4 = [
	{kv: '远离手机', de: '睡前一小时放下它'},
	{kv: '番茄工作法', de: '25分钟专注 + 5分钟休息'},
	{kv: '一次一件事', de: '多任务等于没任务'},
	{kv: '睡前不熬夜', de: '熬夜是大脑的高利贷'},
];
const FOCUS_Y = [300, 470, 640, 810];
const D29: React.FC<{f: number}> = ({f}) => {
	const cy = kf(f, [[0, 555], [30, 555], [44, 300], [76, 300], [90, 470], [122, 470], [136, 640], [168, 640], [182, 810], [214, 810], [219, 810]]);
	const scale = kf(f, [[0, 1], [30, 1], [44, 1.55], [214, 1.55], [219, 1.55]]);
	const active = f < 44 ? -1 : f < 90 ? 0 : f < 136 ? 1 : f < 182 ? 2 : 3;
	return (
		<Stage>
			<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
				<div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${960 - 960 * scale}px, ${540 - cy * scale}px) scale(${scale})`, transformOrigin: '0 0'}}>
					<div style={{position: 'absolute', left: 0, top: 130, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 60, color: INK}}>提高专注力的四个方法</div>
					{FOCUS4.map((t, i) => (
						<div key={t.kv} style={{position: 'absolute', left: 360, top: FOCUS_Y[i] - 65, width: 1200, height: 130, borderRadius: 24, background: CARD, border: `2px solid ${i === active ? TERRA : LINE}`, boxShadow: i === active ? softShadow : hairShadow, opacity: active === -1 || i === active ? 1 : 0.45, display: 'flex', alignItems: 'center', padding: '0 40px'}}>
							<div style={{width: 64, height: 64, borderRadius: 32, background: i === active ? TERRA : SAND, display: 'flex', alignItems: 'center', justifyContent: 'center', color: i === active ? CARD : INK, fontFamily: FONT, fontSize: 36}}>{i + 1}</div>
							<div style={{marginLeft: 30}}>
								<div style={{fontFamily: FONT, fontSize: 52, color: INK}}>{t.kv}</div>
								<div style={{fontFamily: BODY, fontSize: 26, color: MUTED}}>{t.de}</div>
							</div>
						</div>
					))}
				</div>
			</div>
			<div style={{position: 'absolute', left: 0, top: 880, width: 1920, textAlign: 'center', fontFamily: BODY, fontSize: 26, color: MUTED}}>
				{active === -1 ? '先看全貌' : `聚焦第${active + 1}点 · ${FOCUS4[active].kv}`}
			</div>
			<Caption x={480} y={920}>总览 → 逐点下移聚焦 · 博主常用四点式</Caption>
		</Stage>
	);
};

/* 30 分枝树 · 太极分枝：同根裂变，大括号分组巡枝 */
const BT_Y = [200, 400, 600, 800];
const BT_L1 = ['阴', '阳'];
const BT_L2 = ['少阳', '太阴', '太阳', '少阴'];
const BT_L3 = ['巽', '坎', '艮', '坤', '乾', '兑', '离', '震'];
const BRANCH_INFO = [
	{title: '阴之一脉', desc: '少阳 · 太阴 · 巽坎艮坤'},
	{title: '阳之一脉', desc: '太阳 · 少阴 · 乾兑离震'},
];
const D30: React.FC<{f: number}> = ({f}) => {
	const leafX = (i: number) => 240 + (i * 1440) / 7;
	const l2x = (i: number) => (leafX(2 * i) + leafX(2 * i + 1)) / 2;
	const l1x = (i: number) => (l2x(2 * i) + l2x(2 * i + 1)) / 2;
	const pos = (level: number, i: number): [number, number] =>
		level === 0 ? [960, BT_Y[0]] : level === 1 ? [l1x(i), BT_Y[1]] : level === 2 ? [l2x(i), BT_Y[2]] : [leafX(i), BT_Y[3]];
	const branchOf = (level: number, i: number): number =>
		level === 0 ? -1 : level === 1 ? i : level === 2 ? (i < 2 ? 0 : 1) : i < 4 ? 0 : 1;
	// 每个节点单独一个节拍：广度优先，一个一个长出来
	const BFS: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [2, 0], [2, 1], [2, 2], [2, 3], [3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7]];
	const orderOf = (level: number, i: number): number =>
		level === 0 ? 0 : level === 1 ? 1 + i : level === 2 ? 3 + i : 7 + i;
	const grow = (level: number, i: number) => {
		const o = orderOf(level, i);
		const q = interpolate(f, [6 + o * 12, 18 + o * 12], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
		const parent = level === 0 ? pos(0, 0) : pos(level - 1, Math.floor(i / 2));
		const slot = pos(level, i);
		return {x: lerp(parent[0], slot[0], q), y: lerp(parent[1], slot[1], q), s: lerp(0.25, 1, q), o: q};
	};
	const rootQ = interpolate(f, [2, 16], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	const edgeP = (o: number) => interpolate(f, [o * 12, 10 + o * 12], [0, 1], easeIO);
	const focus = f < 196 ? -1 : f < 228 ? 0 : f < 262 ? 1 : 2;
	const cx = kf(f, [[0, 960], [196, 960], [210, 496], [228, 496], [246, 1423], [262, 1423], [279, 960]]);
	const cy = kf(f, [[0, 540], [196, 540], [210, 627], [262, 627], [279, 540]]);
	const scale = kf(f, [[0, 1], [196, 1], [210, 2], [262, 2], [279, 1]]);
	const po = Math.min(14, Math.max(0, Math.floor((f - 6) / 12)));
	const pp = pos(BFS[po][0], BFS[po][1]);
	const pulseO = f < 6 || f > 190 ? 0 : 1;
	const ring = pulseO > 0 ? ((f - 6) % 12) / 12 : 0;
	const dim = (b: number) => (focus === -1 || focus === 2 ? 1 : b === -1 || b === focus ? 1 : 0.3);
	const edges: Array<{a: [number, number]; b: [number, number]; k: number; br: number; o: number}> = [];
	const counts = [2, 4, 8];
	for (let k = 1; k <= 3; k++) {
		for (let i = 0; i < counts[k - 1]; i++) {
			edges.push({a: pos(k - 1, Math.floor(i / 2)), b: pos(k, i), k, br: branchOf(k, i), o: orderOf(k, i)});
		}
	}
	const card = (key: string, level: number, i: number, name: string, w: number, h: number, fs: number, bg: string, fg: string) => {
		const g = grow(level, i);
		const b = branchOf(level, i);
		return (
			<div key={key} style={{position: 'absolute', left: g.x - w / 2, top: g.y - h / 2, width: w, height: h, borderRadius: 22, background: bg, border: `2px solid ${LINE}`, boxShadow: '0 10px 24px rgba(96,74,48,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: fs, color: fg, transform: `scale(${g.s})`, opacity: g.o * dim(b), zIndex: 5}}>
				{name}
			</div>
		);
	};
	return (
		<Stage>
			<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
				<div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${960 - cx * scale}px, ${540 - cy * scale}px) scale(${scale})`, transformOrigin: '0 0'}}>
					<svg width="1920" height="1080" style={{position: 'absolute', inset: 0}}>
						{edges.map((e, i) => {
							const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
							const p = edgeP(e.o);
							return (
								<g key={i} opacity={dim(e.br)}>
								<line x1={e.a[0]} y1={e.a[1]} x2={e.b[0]} y2={e.b[1]} stroke={LINE} strokeWidth="4" strokeLinecap="round" />
								<line x1={e.a[0]} y1={e.a[1]} x2={e.b[0]} y2={e.b[1]} stroke={TERRA} strokeWidth="4" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
								</g>
							);
						})}
					</svg>
					<div style={{position: 'absolute', left: 960 - 54, top: 200 - 54, width: 108, height: 108, borderRadius: 54, background: `conic-gradient(from 90deg, ${INK} 0 50%, ${CARD} 50% 100%)`, border: `5px solid ${INK}`, boxShadow: '0 10px 26px rgba(96,74,48,0.25)', transform: `scale(${lerp(0.4, 1, rootQ)})`, opacity: rootQ, zIndex: 5}}>
						<div style={{position: 'absolute', left: 40, top: 12, width: 18, height: 18, borderRadius: 9, background: CARD}} />
						<div style={{position: 'absolute', left: 40, bottom: 12, width: 18, height: 18, borderRadius: 9, background: INK}} />
					</div>
					<div style={{position: 'absolute', left: 960 - 90, top: 272, width: 180, textAlign: 'center', fontFamily: FONT, fontSize: 34, color: INK, opacity: rootQ, zIndex: 5}}>太极</div>
					{BT_L1.map((t, i) => card(`l1-${i}`, 1, i, t, 150, 92, 48, i === 1 ? OCHRE : CARD, i === 1 ? CARD : INK))}
					{BT_L2.map((t, i) => card(`l2-${i}`, 2, i, t, 170, 88, 40, i % 2 ? SAND : CARD, INK))}
					{BT_L3.map((t, i) => card(`l3-${i}`, 3, i, t, 168, 100, 58, i % 2 ? CARD : SAND, INK))}
					{pulseO > 0 && (
						<>
							<div style={{position: 'absolute', left: pp[0] - 16, top: pp[1] - 16, width: 32, height: 32, borderRadius: 16, background: TERRA, boxShadow: '0 0 18px 6px rgba(192,106,69,0.55)', zIndex: 6}} />
							<div style={{position: 'absolute', left: pp[0] - 16 - ring * 44, top: pp[1] - 16 - ring * 44, width: 32 + ring * 88, height: 32 + ring * 88, borderRadius: '50%', border: '3px solid rgba(192,106,69,0.7)', opacity: 1 - ring, zIndex: 6}} />
						</>
					)}
				</div>
			</div>
			<div style={{position: 'absolute', left: 0, top: 140, width: 1920, textAlign: 'center', fontFamily: FONT, fontSize: 56, color: INK, opacity: interpolate(f, [262, 276], [0, 1], CLAMP), zIndex: 6}}>
				同根分枝 · 万物归一
			</div>
			<Caption x={780} y={920}>逐个长出 · 左右巡枝聚焦文字</Caption>
		</Stage>
	);
};

/* 31 大括号 · 春之六节气：总述在左，大括号逐条展开，镜头逐条聚焦 */
const JIEQI6 = [
	{name: '立春', date: '2月3日', note: '东风解冻 · �蛰始振'},
	{name: '雨水', date: '2月18日', note: '草木萌动 · 獭祭鱼'},
	{name: '惊蛰', date: '3月5日', note: '春雷响 · 万物长'},
	{name: '春分', date: '3月20日', note: '昼夜平分 · 燕来时'},
	{name: '清明', date: '4月4日', note: '气清景明 · 万物皆显'},
	{name: '谷雨', date: '4月19日', note: '雨生百谷 · 萍始生'},
];
const JQ_Y = [379, 479, 579, 679, 779, 879];
const D31: React.FC<{f: number}> = ({f}) => {
	const braceSY = interpolate(f, [8, 42], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	const chun = interpolate(f, [4, 26], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
	const cy = kf(f, [[0, 540], [50, 540], [62, 379], [76, 379], [88, 479], [102, 479], [114, 579], [128, 579], [140, 679], [154, 679], [166, 779], [180, 779], [192, 879], [202, 879], [214, 540], [219, 540]]);
	const cx = kf(f, [[0, 960], [50, 960], [62, 1250], [202, 1250], [214, 960], [219, 960]]);
	const scale = kf(f, [[0, 1], [50, 1], [62, 1.45], [202, 1.45], [214, 1], [219, 1]]);
	const active = f < 50 || f >= 206 ? -1 : Math.min(5, Math.floor((f - 56) / 26));
	const sumO = interpolate(f, [206, 216], [0, 1], CLAMP);
	return (
		<Stage>
			<div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
				<div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translate(${960 - cx * scale}px, ${540 - cy * scale}px) scale(${scale})`, transformOrigin: '0 0'}}>
					<div style={{position: 'absolute', left: 300, top: 380, width: 320, height: 420, borderRadius: 30, background: CARD, border: `2px solid ${LINE}`, boxShadow: softShadow, transform: `scale(${lerp(0.6, 1, chun)})`, opacity: chun, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
						<div style={{fontFamily: FONT, fontSize: 230, color: TERRA, lineHeight: 1}}>春</div>
						<div style={{fontFamily: BODY, fontSize: 28, color: MUTED, letterSpacing: 12, marginTop: 10}}>春季总述</div>
					</div>
					<svg width="1920" height="1080" style={{position: 'absolute', inset: 0}}>
						<path d="M 826 291 L 786 291 C 766 370 744 470 734 555 L 726 585 L 734 615 C 744 700 766 800 786 879 L 826 879" fill="none" stroke={TERRA} strokeWidth={15} strokeLinecap="round" strokeLinejoin="miter" strokeDasharray={900} strokeDashoffset={900 * (1 - braceSY)} opacity={0.95} />
					</svg>
					{JIEQI6.map((t, i) => {
						const q = interpolate(f, [44 + i * 26, 64 + i * 26], [0, 1], {...CLAMP, easing: Easing.out(Easing.cubic)});
						const hot = active !== -1 && i === active;
						return (
							<div key={t.name} style={{position: 'absolute', left: lerp(940, 880, q), top: 335 + i * 100 - 44, width: 740, height: 88, borderRadius: 20, background: CARD, border: `2px solid ${hot ? TERRA : LINE}`, boxShadow: hot ? softShadow : hairShadow, opacity: q * (active === -1 || i === active ? 1 : 0.5), display: 'flex', alignItems: 'center', padding: '0 30px'}}>
								<div style={{fontFamily: FONT, fontSize: 52, color: hot ? TERRA : INK, width: 150}}>{t.name}</div>
								<div style={{fontFamily: BODY, fontSize: 24, color: MUTED, width: 130}}>{t.date}</div>
								<div style={{fontFamily: BODY, fontSize: 26, color: INK}}>{t.note}</div>
							</div>
						);
					})}
				</div>
			</div>
			<div style={{position: 'absolute', left: 0, top: 200, width: 1920, textAlign: 'center', opacity: sumO}}>
				<span style={{fontFamily: FONT, fontSize: 52, color: INK, background: CARD, border: `2px solid ${TERRA}`, borderRadius: 999, padding: '12px 54px'}}>春生 · 六气流转 · 万物萌发</span>
			</div>
			<Caption x={480} y={950}>总述在左 · 大括号逐条展开 · 镜头逐条聚焦</Caption>
		</Stage>
	);
};

const renderDemo = (index: number, f: number, fps: number) => {
	switch (DEMOS[index].id) {
		case 'position': return <D01 f={f} />;
		case 'scale': return <D02 f={f} />;
		case 'rotate': return <D03 f={f} />;
		case 'shape': return <D04 f={f} />;
		case 'card': return <D05 f={f} />;
		case 'window': return <D06 f={f} />;
		case 'explode': return <D07 f={f} />;
		case 'merge': return <D08 f={f} fps={fps} />;
		case 'layout': return <D09 f={f} />;
		case 'reflow': return <D10 f={f} />;
		case 'textpos': return <D11 f={f} />;
		case 'number': return <D12 f={f} />;
		case 'chart': return <D13 f={f} />;
		case 'timeline': return <D14 f={f} />;
		case 'mapnode': return <D15 f={f} />;
		case 'titlebreak': return <D16 f={f} />;
		case 'photoswap': return <D17 f={f} />;
		case 'videowin': return <D18 f={f} />;
		case 'scene': return <D19 f={f} />;
		case 'tabs': return <D20 f={f} />;
		case 'carousel': return <D21 f={f} />;
		case 'compare': return <D22 f={f} />;
		case 'steps': return <D23 f={f} />;
		case 'funnel': return <D24 f={f} />;
		case 'magnifier': return <D25 f={f} />;
		case 'spotlight': return <D26 f={f} />;
		case 'camera': return <D27 f={f} />;
		case 'focus4': return <D29 f={f} />;
		case 'bigtree': return <D30 f={f} />;
		case 'brace': return <D31 f={f} />;
		default: return <D28 f={f} fps={fps} />;
	}
};

export const MorphShow: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	let index = 0;
	for (let i = 0; i < DEMOS.length; i++) {
		if (frame >= STARTS[i]) index = i;
	}
	const local = frame - STARTS[index];

	return (
		<AbsoluteFill style={{background: PAPER, fontFamily: BODY, overflow: 'hidden'}}>
			<div style={{position: 'absolute', inset: 0, background: `radial-gradient(900px 500px at 20% 10%, rgba(201,150,70,0.14), transparent 70%), radial-gradient(1000px 620px at 85% 85%, rgba(192,106,69,0.12), transparent 70%), linear-gradient(180deg, ${PAPER} 0%, ${PAPER_DEEP} 100%)`}} />
			<div style={{position: 'absolute', inset: 0, backgroundImage: `linear-gradient(rgba(70,62,48,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(70,62,48,0.055) 1px, transparent 1px)`, backgroundSize: '72px 72px'}} />
			{local < 14 && index > 0 ? (
				<div style={{position: 'absolute', inset: 0, opacity: 1 - local / 14, zIndex: 2}}>
					{renderDemo(index - 1, DEMOS[index - 1].dur - 1, fps)}
				</div>
			) : null}
			<div style={{position: 'absolute', inset: 0, zIndex: 3}}>
				{renderDemo(index, local, fps)}
			</div>
		</AbsoluteFill>
	);
};
