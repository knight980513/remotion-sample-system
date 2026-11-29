// 从用户手绘的路线 SVG 生成「路线数据.ts」：镜头沿这条不可见曲线的弧长行进。
// 24 幕按弧长均匀落在路线上；路线靠得近的地方幕会重叠，用 sizeFactor 做大小区分。
import fs from 'fs';
import { svgPathProperties } from 'svg-path-properties';

const SVG = String.raw`E:\自媒体项目\李太祖实录\节目单\第一期：我的前四分之一生\预览\路线.svg`;
const OUT = String.raw`D:\remotion样本系统\src\动画系统\手绘漫画系统\路线镜头\路线数据.ts`;
// 路线弧长 5010，均分 24 幕 → 每幕间距 ≈ 208.75 × SCALE。
// SCALE=11.5 → 间距 ≈ 2400 世界单位（用户指定），大于最大幕宽 1536，不重叠但比之前紧凑。
const WORLD_SCALE = 11.5;
const N = 24;

const raw = fs.readFileSync(SVG, 'utf8');
const d = raw.match(/<path[^>]*\bd="([^"]+)"/)[1];
const props = new svgPathProperties(d);
const len = props.getTotalLength();

// 每幕先落在 (i+0.5)/N 的弧长处；路线弯曲会让"弧长远、空间近"的幕叠在一起，
// 所以沿路线向前推，直到与已放好的幕都不重叠（保持先后顺序，不跳出路线）。
const SVG_DIR = String.raw`E:\自媒体项目\李太祖实录\节目单\第一期：我的前四分之一生\svg`;
const halfSize = Array.from({ length: N }, (_, i) => {
  const rawSvg = fs.readFileSync(`${SVG_DIR}\\第${String(i + 1).padStart(2, '0')}幕.svg`, 'utf8');
  const vb = rawSvg.match(/viewBox="\s*0\s+0\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)"/);
  return Math.max(Number(vb[1]), Number(vb[2])) / 2; // 世界单位下的半尺寸
});
const t = [], pos = [];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
for (let i = 0; i < N; i++) {
  let arc = len * (i + 0.5) / N;
  let world;
  for (let tries = 0; tries < 600; tries++) {
    const p = props.getPointAtLength(arc);
    world = [p.x * WORLD_SCALE, p.y * WORLD_SCALE];
    const clash = pos.some((q, j) => dist(world, q) < (halfSize[i] + halfSize[j]) * 1.15);
    if (!clash) break;
    arc += 60;                       // 沿路线往前挪，不离开曲线
    if (arc > len - 30) arc = 30 + (arc - len); // 到头就从起点附近继续
  }
  t.push(Number(arc.toFixed(2)));
  pos.push([Number(world[0].toFixed(1)), Number(world[1].toFixed(1))]);
}

// 注释区：只在「日食」那一幕（第10幕）之后播放一次。
// 位置放在【全部 SVG 绘制区的整体外接框之外】的右侧，和绘制区分开，不重叠。
const ANNOT_SCENES = [10];
const DRAW_BOX = (() => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  pos.forEach((p, i) => {
    minX = Math.min(minX, p[0] - halfSize[i]);
    maxX = Math.max(maxX, p[0] + halfSize[i]);
    minY = Math.min(minY, p[1] - halfSize[i]);
    maxY = Math.max(maxY, p[1] + halfSize[i]);
  });
  return { minX, maxX, minY, maxY };
})();
const annotPos = [
  // 放在全部绘制区【左侧之外】，并与第10幕同高：
  // 这样侧移只有 2200 世界单位，镜头一路都能看到刚画完的场景，
  // 不会像原来放在 maxX+5200 那样横穿一大片空白纸。
  [Number((DRAW_BOX.minX - 1600).toFixed(1)), pos[9][1]],
];

const lines = [
  '// 由 生成路线数据.mjs 自动生成：用户手绘的不可见镜头路线（1000x1000 viewBox）',
  '// camera 沿弧长行进；24 幕按弧长均匀落在曲线上。路线本身不渲染。',
  `export const ROUTE_D = ${JSON.stringify(d)};`,
  `export const ROUTE_LEN = ${len.toFixed(2)};`,
  `export const WORLD_SCALE = ${WORLD_SCALE};`,
  `export const SCENE_T: number[] = [${t.join(', ')}];`,
  `export const SCENE_POS: [number, number][] = [${pos.map((p) => `[${p[0]}, ${p[1]}]`).join(', ')}];`,
  `export const ANNOT_SCENES: number[] = [${ANNOT_SCENES.join(', ')}];`,
  `export const ANNOT_POS: [number, number][] = [${annotPos.map((p) => `[${p[0]}, ${p[1]}]`).join(', ')}];`,
  '',
];
fs.writeFileSync(OUT, lines.join('\n'), 'utf8');
console.log('生成:', OUT, '路线长:', len.toFixed(0), '幕数:', N);
console.log('幕位置:', pos.slice(0, 5));
