// 从 24 个 SVG 生成 Remotion 数据（无限平面动画）。
// ── 用户累计要求（注释存档）──────────────────────────────────
// 1. 笔尖必须是绘制前沿：线条只在笔尖已走过处出现，笔尖右侧绝不提前出现。
// 2. 不靠加快笔速来缩短时长；靠缩短路线（只描主轮廓）来缩短。
// 3. 但路径数少的幕原本笔速偏慢，同样要提速（MIN_SPEED 下限）。
// 4. 主轮廓最多 35 条（用户要求不要绘制太多）；挑选时把画面分四个象限，
//    每象限至少一条，再按象限轮转补齐，避免左侧画半天、右侧一笔没画就出图。
//    【踩坑】parsed 必须有 idx 字段，否则 Set 用 undefined 去重会让筛选失效、仍输出全部路径。
// 5. 用最近邻相接抬笔 + 沿真实路径 getPointAtLength 连续描线，笔在离散点间不跳。
// 6. RDP 容差 1（约 0.5px），保持曲线平滑，不做大容差导致多边形。
// 7. 图片与 SVG 同幕号一一对应；取景按内容框 contentW/H + 内容中心，不写死 500。
// 8. 蛇形网格排布，镜头上下左右都走且各幕不重叠。
// 9. 停留 = 笔消失空档 3 + 图片淡入 30 + 图片出现后静止 30 帧。
// 14) 幕的世界位置改成弯曲蛇形：右上 → 左下交替，带正弦弯曲，不再水平左右平移。
// 其余细节由源位图在停留阶段淡入补全。
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { svgPathProperties } from 'svg-path-properties';

const BASE = String.raw`E:\自媒体项目\李太祖实录\节目单\第一期：我的前四分之一生`;
const SVG_DIR = path.join(BASE, 'svg');
const OUT = String.raw`D:\remotion样本系统\src\动画系统\手绘漫画系统\无限平面手绘\数据.ts`;
// 分镜脚本：用每镜时长决定该幕绘制帧数 → 笔速随文案自然变化
const STORY = JSON.parse(fs.readFileSync(String.raw`D:\自媒体工作台\频道\李太祖实录\2026-10-15 我要写信给斯大林，我要留在过去的26年我的人生走马灯\分镜.json`, 'utf8'));
const NARRATION = STORY.scenes.slice(1, 25); // 去掉标题句；镜25 无图

// 种子伪随机（构建期确定，渲染期无随机）：让距离/大小看着杂乱但可复现
let seed = 20261128;
const rnd = () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rand = (a, b) => a + rnd() * (b - a);

const COLS = 6, N_SCENES = 24;
// 24 幕：弯曲蛇形，但每步的横向距离、坡度、换行距、弯曲幅度都由种子随机给出，
// 不再有肉眼可见的周期规律。仍保证最小间距 > 最大幕宽，避免幕重叠。
const CENTERS = [[0, 0]];
const SIZE_FACTORS = Array.from({ length: N_SCENES }, () => rand(0.55, 1.15));
let px = 0, py = 0;
for (let i = 1; i < N_SCENES; i++) {
  const row = Math.floor(i / COLS), prevRow = Math.floor((i - 1) / COLS);
  if (row !== prevRow) {
    py += rand(5200, 7200);
    px += rand(-420, 420);
  } else {
    const dir = row % 2 === 0 ? 1 : -1;   // 偶数行右上，奇数行左下
    px += dir * rand(1550, 2450);
    py -= dir * rand(620, 1380);
  }
  CENTERS.push([Math.round(px + Math.sin(i * 0.73 + 1.2) * rand(80, 280)), Math.round(py)]);
}
const LABELS = Array.from({ length: N_SCENES }, (_, i) => `第${String(i + 1).padStart(2, '0')}幕`);
// 主轮廓最多 45 条（用户从 35 上调）；条数本身少于 45 就全画。
// 挑选：四象限各至少一条、再轮转补齐（分布均衡）；
// 输出顺序按「质心扫掠」排序（x + y*0.45 递增），笔沿画面连续推进，
// 不在象限之间来回跳（用户要求绘制不要跳脱）。
const MAX_STROKES = 45;
const pickStrokes = (parsed, cw, ch) => {
  if (parsed.length <= MAX_STROKES) return [...parsed];
  const centroid = (p) => {
    const n = 16, len = p.len;
    let x = 0, y = 0;
    for (let k = 0; k < n; k++) {
      const q = p.props.getPointAtLength(len * k / (n - 1));
      x += q.x; y += q.y;
    }
    return { x: x / n, y: y / n };
  };
  const quad = (p) => {
    const c = centroid(p);
    return (c.x >= cw / 2 ? 1 : 0) + (c.y >= ch / 2 ? 2 : 0);
  };
  const byLen = [...parsed].sort((a, b) => b.len - a.len);
  const chosen = new Set();
  for (let q = 0; q < 4; q++) {
    const cand = byLen.find((p) => !chosen.has(p.idx) && quad(p) === q);
    if (cand) chosen.add(cand.idx);
  }
  while (chosen.size < MAX_STROKES) {
    let added = false;
    for (let q = 0; q < 4 && chosen.size < MAX_STROKES; q++) {
      const cand = byLen.find((p) => !chosen.has(p.idx) && quad(p) === q);
      if (cand) { chosen.add(cand.idx); added = true; }
    }
    if (!added) break;
  }
  const selected = parsed.filter((p) => chosen.has(p.idx));
  const cache = new Map(selected.map((p) => [p.idx, centroid(p)]));
  return selected.sort((a, b) => {
    const ca = cache.get(a.idx), cb = cache.get(b.idx);
    return (ca.x + ca.y * 0.45) - (cb.x + cb.y * 0.45);
  });
};
const RDP_EPS = 1;      // 简化容差（SVG 单位，缩放后约 1px，保持曲线平滑）
const MIN_FRAMES = 40;  // 单幕绘制帧数下限，避免一闪而过
// 本次实现：三档变速幕、橘色点睛幕、幕间随机转场时长
const TIERED = new Set([9, 11, 17, 19, 23]);
const ACCENT = new Set([11, 15, 17, 19, 22]);
const PAN_CHOICES = [21, 24, 27, 30, 33]; // 0.7–1.1 秒（用户要求转场更快）
// 停留 = 笔消失空档 3 帧 + 图片淡入 30 帧 + 图片出现后静止 30 帧（1 秒）
const HOLD = 63, PAN = 60, FINAL_ZOOM = 65; // 结尾全景拉远 65 帧

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const perp = (p, a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  return L === 0 ? Math.hypot(p.x - a.x, p.y - a.y)
    : Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / L;
};
const rdp = (pts, eps) => {
  if (pts.length < 3) return pts;
  let idx = 0, max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perp(pts[i], pts[0], pts[pts.length - 1]);
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [pts[0], pts[pts.length - 1]];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
};
const polyLen = pts => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
const polyD = pts => 'M ' + pts.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ');
function routeLen(items) {
  const starts = items.map(i => i.start), ends = items.map(i => i.end);
  let first = 0, minX = Infinity;
  starts.forEach((s, i) => { if (s.x < minX) { minX = s.x; first = i; } });
  const unused = new Set(items.map((_, i) => i));
  unused.delete(first);
  let cur = ends[first], travel = 0;
  while (unused.size) {
    let bi = -1, bd = Infinity;
    unused.forEach(i => { const d = dist(cur, starts[i]); if (d < bd) { bd = d; bi = i; } });
    if (bi < 0) break;
    travel += bd; cur = ends[bi]; unused.delete(bi);
  }
  return items.reduce((s, i) => s + i.len, 0) + travel;
}
const jstr = s => JSON.stringify(s);

const scenes = [];
for (let i = 1; i <= N_SCENES; i++) {
  const raw = fs.readFileSync(path.join(SVG_DIR, `第${String(i).padStart(2, '0')}幕.svg`), 'utf8');
  const vb = raw.match(/viewBox="\s*0\s+0\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)"/);
  const cw = vb ? Number(vb[1]) : 1000, ch = vb ? Number(vb[2]) : 1000;
  const scaleX = 1, scaleY = 1;
  const rawPaths = [...raw.matchAll(/<path\s+([^>]*)\/>/g)].map(m => m[1]);
  const parsed = rawPaths.map((attrs, idx) => {
    const a = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
    const props = new svgPathProperties(a.d);
    return { idx, d: a.d, width: parseFloat(a['stroke-width'] || '9'), props, len: props.getTotalLength() };
  });

  // 绘制时长由分镜旁白的自然语速决定：文案长 → 画得久 → 笔自然变慢；
  // 不再按路线长度硬算，也不做笔速下限（用户明确要求按文案速度调整笔速）。
  const narrSec = NARRATION[i - 1].dur;
  const sceneFrames = Math.round(narrSec * 30);
  const drawFrames = clamp(sceneFrames - HOLD - (i < N_SCENES ? PAN : 0), MIN_FRAMES, 600);
  // 主轮廓条数按规则取（<=30 全画，<100 画 30，>=100 每多 10 条加 2 条）
  const top = pickStrokes(parsed, cw, ch);
  const chosen = top.map(p => {
    const n = clamp(Math.floor(p.len / 3), 16, 160);
    const pts = [];
    for (let k = 0; k < n; k++) pts.push(p.props.getPointAtLength(p.len * k / (n - 1)));
    const simp = rdp(pts, RDP_EPS);
    const d = polyD(simp);
    const pr = new svgPathProperties(d);
    const len = pr.getTotalLength();
    return { d, width: p.width, len, start: pr.getPointAtLength(0), end: pr.getPointAtLength(len) };
  });

  // 笔画重要度分档：快铺(后 60%) / 主描(中间 35%) / 点睛(最长 5%)
  const byLenIdx = chosen.map((p, idx) => ({ idx, len: p.len })).sort((a, b) => b.len - a.len);
  const rank = new Map(byLenIdx.map((o, k) => [o.idx, k / Math.max(1, chosen.length - 1)]));
  const tierOf = (idx) => {
    const r = rank.get(idx);
    return r < 0.05 ? 'accent' : r < 0.4 ? 'main' : 'fast';
  };
  const paths = chosen.map((p, idx) => ({
    d: p.d, width: p.width,
    tier: TIERED.has(i) ? tierOf(idx) : 'main',
    accent: ACCENT.has(i) && rank.get(idx) < 0.08,
  }));
  scenes.push({
    label: LABELS[i - 1], cx: CENTERS[i - 1][0], cy: CENTERS[i - 1][1],
    drawFrames, contentW: cw, contentH: ch, sizeFactor: SIZE_FACTORS[i - 1],
    panFrames: PAN_CHOICES[Math.floor(rnd() * PAN_CHOICES.length)],
    tiered: TIERED.has(i),
    image: `素材/手绘漫画系统/无限平面手绘/第${String(i).padStart(2, '0')}幕.png`,
    paths,
  });
}

const lines = [
  '// 由 生成无限平面数据.mjs 自动生成：24 幕蛇形网格；主轮廓条数按规则；RDP eps1；笔速有下限。',
  '// 勿手改：改规则请改生成器后重新运行 node 生成无限平面数据.mjs。',
  'export interface PlanePath { d: string; width: number; tier: string; accent: boolean; }',
  'export interface PlaneScene { label: string; cx: number; cy: number; drawFrames: number; contentW: number; contentH: number; sizeFactor: number; panFrames: number; tiered: boolean; image: string; paths: PlanePath[]; }',
  'export const SCENES: PlaneScene[] = [',
];
scenes.forEach(sc => {
  lines.push('  {');
  lines.push(`    label: ${jstr(sc.label)}, cx: ${sc.cx}, cy: ${sc.cy}, drawFrames: ${sc.drawFrames},`);
  lines.push(`    contentW: ${sc.contentW}, contentH: ${sc.contentH}, sizeFactor: ${sc.sizeFactor.toFixed(4)},`);
  lines.push(`    panFrames: ${sc.panFrames}, tiered: ${sc.tiered}, image: ${jstr(sc.image)},`);
  lines.push('    paths: [');
  sc.paths.forEach(p => lines.push(`      { d: ${jstr(p.d)}, width: ${p.width}, tier: ${jstr(p.tier)}, accent: ${p.accent} },`));
  lines.push('    ],');
  lines.push('  },');
});
lines.push('];');
lines.push(`export const HOLD_FRAMES = ${HOLD};`);
lines.push(`export const PAN_FRAMES = ${PAN};`);
lines.push(`export const FINAL_ZOOM = ${FINAL_ZOOM};`);
const total = scenes.reduce((s, x) => s + x.drawFrames, 0) + scenes.length * HOLD + (scenes.length - 1) * PAN;
lines.push(`export const TOTAL_FRAMES = ${total + FINAL_ZOOM};`);
fs.writeFileSync(OUT, lines.join('\n') + '\n', 'utf8');

console.log('生成:', OUT);
console.log('绘制帧数:', scenes.map(s => s.drawFrames));
console.log('总帧数:', total, `(${(total / 30).toFixed(1)}s)`);

