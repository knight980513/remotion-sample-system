/**
 * S11 · 3D 柱状地图
 *
 * 效果：面积最大的 10 个区县，在各自真实经纬度上「长出」一根等距（isometric）
 *       立体柱，柱高 = 面积；柱子依次升起，数值用引线拉到柱子两侧标注。
 *
 * 关键手法：
 *  1. 不引入三维库，用等距投影手画三块面 —— 顶面菱形 + 左面 + 右面，
 *     三块用同一色系的三个明度（顶最亮、右最暗），立刻有体积感。
 *  2. 柱体按屏幕 y 从小到大绘制，前排压后排，前后遮挡才正确。
 *  3. 标签不堆在柱顶，而是用引线拉到柱子左右两侧，并做一次
 *     迭代式避让（同侧、纵向重叠就继续上移），所以 10 个数字都能读清。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, createPlane, easeOut} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 138});
const K = stageK(PLANE);

const RANKED = [...DISTRICTS].sort((a, b) => b.areaKm2 - a.areaKm2).slice(0, 10);
const MAX_AREA = RANKED[0]?.areaKm2 ?? 1;
const MAX_H = 200;
const HALF_W = 30;
const COLORS = ['#4EA8FF', '#3FD0B0', '#FFB454', '#FF7A5C', '#A98BFF', '#7BD88F', '#FF8FB1', '#69C9D0', '#8ECBFF', '#C9A6FF'];

type Item = {
  d: (typeof RANKED)[number];
  x: number;
  y: number;
  h: number;
  color: string;
  delay: number;
  labelX: number;
  labelY: number;
  anchor: 'start' | 'end';
  side: number;
};

const ITEMS: Item[] = RANKED.map((d, i) => {
  const c = PLANE.project(d.center);
  return {
    d,
    x: c[0],
    y: c[1],
    h: (d.areaKm2 / MAX_AREA) * MAX_H,
    color: COLORS[i % COLORS.length],
    delay: 30 + i * 14,
    labelX: 0,
    labelY: 0,
    anchor: 'start',
    side: 1,
  };
});

/** 引线侧标 + 迭代避让：按屏幕 y 从下往上占位，同侧冲突就继续上移 */
{
  const LH = 74;
  const cx = PLANE.plane / 2;
  const boxes: {x: number; y: number; w: number; h: number}[] = [];
  for (const it of [...ITEMS].sort((a, b) => b.y - a.y)) {
    const side = it.x < cx ? -1 : 1;
    const w = it.d.name.length * 30 + 96;
    const lx = it.x + side * (HALF_W + 32);
    let ly = it.y - it.h - HALF_W * 0.5 - 18;
    for (let guard = 0; guard < 90; guard++) {
      const hit = boxes.find(
        (p) => Math.abs(p.x - lx) < (p.w + w) / 2 + 10 && Math.abs(p.y - ly) < (p.h + LH) / 2
      );
      if (!hit) break;
      ly = hit.y - LH - 10;
    }
    boxes.push({x: lx, y: ly, w, h: LH});
    it.labelX = lx;
    it.labelY = ly;
    it.anchor = side < 0 ? 'end' : 'start';
    it.side = side;
  }
}

/** 等距投影要按 y 从小到大画（远的先画），前后遮挡才正确 */
const DRAW = [...ITEMS].sort((a, b) => a.y - b.y);

/** 等距柱：顶面菱形 + 左面 + 右面 */
const prism = (x: number, y: number, h: number, w: number) => ({
  top: `M${x} ${y - h - w * 0.5}L${x + w} ${y - h}L${x} ${y - h + w * 0.5}L${x - w} ${y - h}Z`,
  left: `M${x - w} ${y - h}L${x} ${y - h + w * 0.5}L${x} ${y + w * 0.5}L${x - w} ${y}Z`,
  right: `M${x + w} ${y - h}L${x} ${y - h + w * 0.5}L${x} ${y + w * 0.5}L${x + w} ${y}Z`,
});

export const S11ExtrudeColumns: React.FC = () => {
  const frame = useCurrentFrame();

  const camScale = interpolate(frame, [0, 460], [1.05, 0.99], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.035)" gridId="s11">
      <MapStage plane={PLANE} scale={camScale}>
        {/* 地面：市域轮廓的极淡投影，给柱子一个「落点」 */}
        <path
          d={DISTRICTS.flatMap((d) => d.rings)
            .map((r) => `M${r.map((p) => PLANE.project(p).map((n) => n.toFixed(1)).join(' ')).join('L')}Z`)
            .join('')}
          fill={C.accent}
          fillOpacity={0.05}
          stroke={C.ink}
          strokeOpacity={0.14}
          strokeWidth={1.4 / K}
        />

        {/* 先铺影子，再画柱子 */}
        {DRAW.map((it) => {
          const t = interpolate(frame, [it.delay, it.delay + 40], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (t <= 0) return null;
          return (
            <ellipse key={`sh-${it.d.adcode}`} cx={it.x} cy={it.y + HALF_W * 0.5} rx={HALF_W} ry={HALF_W * 0.5} fill="#000000" opacity={0.32 * t} />
          );
        })}

        {DRAW.map((it) => {
          const t = interpolate(frame, [it.delay, it.delay + 40], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (t <= 0) return null;
          const e = easeOut(t);
          const h = Math.max(0.001, it.h * e);
          const {top, left, right} = prism(it.x, it.y, h, HALF_W);
          const labelOp = interpolate(frame, [it.delay + 36, it.delay + 62], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const anchorX = it.x + it.side * HALF_W;
          const anchorY = it.y - h - HALF_W * 0.5;
          return (
            <g key={it.d.adcode}>
              <path d={left} fill={it.color} fillOpacity={0.52} stroke={it.color} strokeOpacity={0.5} strokeWidth={0.6 / K} />
              <path d={right} fill={it.color} fillOpacity={0.26} stroke={it.color} strokeOpacity={0.4} strokeWidth={0.6 / K} />
              <path d={top} fill={it.color} fillOpacity={0.95} />
              <path d={top} fill="none" stroke="#FFFFFF" strokeOpacity={0.5 * e} strokeWidth={1.2 / K} />

              {labelOp > 0 ? (
                <g opacity={labelOp}>
                  <polyline
                    points={`${anchorX} ${anchorY} ${it.labelX + it.side * 8} ${it.labelY + 48 / K} ${it.labelX} ${it.labelY + 44 / K}`}
                    fill="none"
                    stroke={it.color}
                    strokeOpacity={0.6}
                    strokeWidth={1.5 / K}
                  />
                  <text
                    x={it.labelX}
                    y={it.labelY}
                    fill="#FFFFFF"
                    fontSize={28 / K}
                    fontWeight={600}
                    textAnchor={it.anchor}
                    fontFamily="'Noto Sans SC','Microsoft YaHei',sans-serif"
                  >
                    {it.d.name}
                  </text>
                  <text
                    x={it.labelX}
                    y={it.labelY + 32 / K}
                    fill={it.color}
                    fontSize={24 / K}
                    fontWeight={600}
                    textAnchor={it.anchor}
                    fontFamily={MONO}
                  >
                    {it.d.areaKm2.toLocaleString('en-US')}
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}
      </MapStage>

      <LowerThird n={11} title="3D 柱状地图" sub="柱高 = 面积（km²）· 前 10 名区县" color={C.accent} />

      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD + 20,
          textAlign: 'right',
          opacity: interpolate(frame, [340, 386], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        <div style={{fontSize: 19, color: C.faint, letterSpacing: 2}}>前 10 中最大 / 最小</div>
        <div style={{fontFamily: MONO, fontSize: 46, fontWeight: 700, color: C.ink, marginTop: 8}}>
          {RANKED[0].areaKm2.toLocaleString('en-US')}
        </div>
        <div style={{fontFamily: MONO, fontSize: 30, color: C.sub, marginTop: 4}}>
          vs {RANKED[RANKED.length - 1].areaKm2.toLocaleString('en-US')}
        </div>
        <div style={{fontSize: 18, color: C.faint, marginTop: 14}}>
          相差 {(RANKED[0].areaKm2 / RANKED[RANKED.length - 1].areaKm2).toFixed(1)} 倍
        </div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S11_DURATION = DUR_8S;
