/**
 * S27 · 指标卡阵
 *
 * 效果：左边 8 张指标卡（地铁站 / 公园 / 医院 / 高校 / 购物中心 / 咖啡馆 / 博物馆 / 银行），
 *       一张一张被点亮；每点亮一张，右边地图上就浮起这一类点位的分布，
 *       上一类自动沉下去。八张卡走完，等于把一座城市的「功能图层」翻了一遍。
 *
 * 关键手法：
 *  1) 8 个类别的点位全部常驻在图里，切换靠每个类别一个「权重」w：
 *     透明度 = 0.06 + 0.94 × w。所以切换是「此消彼长」，没有增删节点的抖动。
 *  2) 每个类别的 w 用「升 14 帧 / 停 22 帧 / 降 10 帧」的窗口，窗口首尾相接，
 *     任意时刻只有一个类别是亮的 —— 观众不会看糊。
 *  3) 卡片的进度条按「该类点位数量 / 最大数量」画，顺手给出了量级对比。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {POI_CATEGORIES} from '../data/poi';
import {boundsOfAreas, createPlane, ringsToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 110});
const MAP_BASE = 700;
const DX = 400;
const K = stageK(PLANE, MAP_BASE);

const CATS = POI_CATEGORIES.map((c) => ({
  key: c.key,
  label: c.label,
  color: c.color,
  count: c.points.length,
  pts: c.points.map((p) => PLANE.project([p.lng, p.lat])),
}));
const MAX_COUNT = Math.max(...CATS.map((c) => c.count));

const WIN = 46;
const START = 60;

const CARD_X = [130, 470];
const CARD_W = 306;
const CARD_H = 118;
const ROW_Y = 232;
const ROW_GAP = 22;

export const S27CategoryCards: React.FC = () => {
  const frame = useCurrentFrame();

  const wOf = (i: number) => {
    const s = START + i * WIN;
    const up = interpolate(frame, [s, s + 14], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const down = interpolate(frame, [s + 36, s + WIN], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    return up * down;
  };

  const intro = interpolate(frame, [8, 58], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const tail = interpolate(frame, [START + CATS.length * WIN + 14, START + CATS.length * WIN + 54], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.028)" gridId="s27">
      <MapStage plane={PLANE} base={MAP_BASE} dx={DX} opacity={intro}>
        <path
          d={ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE.project)}
          fill="#0D1626"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={1.2 / K}
        />
        {CATS.map((c, i) => {
          const w = wOf(i);
          return (
            <g key={c.key} opacity={0.08 + 0.92 * w}>
              {c.pts.map((p, j) => (
                <circle
                  key={j}
                  cx={p[0]}
                  cy={p[1]}
                  r={(2.2 + w * 1.8) / K}
                  fill={c.color}
                  fillOpacity={0.85}
                />
              ))}
            </g>
          );
        })}
      </MapStage>

      <LowerThird n={27} title="指标卡阵" sub="8 类 POI 图层轮播 · 关键字搜索 API" color={C.teal} />

      {CATS.map((c, i) => {
        const w = wOf(i);
        const col = i % 2;
        const row = Math.floor(i / 2);
        const enter = interpolate(frame, [14 + i * 5, 46 + i * 5], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const lift = w * 8;
        const barW = (c.count / MAX_COUNT) * 220;
        return (
          <div
            key={c.key}
            style={{
              position: 'absolute',
              left: CARD_X[col],
              top: ROW_Y + row * (CARD_H + ROW_GAP) - lift,
              width: CARD_W,
              height: CARD_H,
              opacity: enter * (0.55 + 0.45 * Math.max(w, 0.32)),
              transform: `translateY(${(1 - enter) * 16}px) scale(${1 + w * 0.035})`,
              transformOrigin: 'left center',
              background: w > 0.4 ? 'rgba(20,34,54,0.92)' : 'rgba(12,20,34,0.72)',
              border: `1px solid ${w > 0.4 ? c.color : 'rgba(255,255,255,0.1)'}`,
              borderLeft: `4px solid ${c.color}`,
              borderRadius: 14,
              padding: '14px 18px',
              boxShadow: w > 0.4 ? `0 12px 34px ${c.color}33` : 'none',
              backdropFilter: 'blur(10px)',
            }}
          >
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
              <span style={{fontSize: 22, fontWeight: 600, color: w > 0.4 ? C.ink : C.sub}}>{c.label}</span>
              <span style={{fontFamily: MONO, fontSize: 30, fontWeight: 700, color: c.color}}>{c.count}</span>
            </div>
            <div
              style={{
                marginTop: 12,
                height: 8,
                borderRadius: 4,
                background: 'rgba(255,255,255,0.07)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: barW * enter,
                  height: '100%',
                  borderRadius: 4,
                  background: c.color,
                  opacity: 0.55 + 0.45 * w,
                }}
              />
            </div>
            <div style={{fontFamily: MONO, fontSize: 15, color: C.faint, marginTop: 9, letterSpacing: 1.5}}>
              LAYER {String(i + 1).padStart(2, '0')} · POI
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: 'absolute',
          left: 130,
          bottom: PAD - 40,
          opacity: tail,
        }}
      >
        <div style={{fontSize: 18, color: C.faint, letterSpacing: 2}}>八类点位合计</div>
        <div style={{fontFamily: MONO, fontSize: 40, fontWeight: 700, color: C.ink, marginTop: 4}}>
          {CATS.reduce((s, c) => s + c.count, 0).toLocaleString('en-US')}
          <span style={{fontSize: 20, color: C.sub}}> 个采样点</span>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          right: PAD,
          bottom: PAD - 40,
          textAlign: 'right',
          opacity: tail,
          fontSize: 19,
          color: C.faint,
          lineHeight: 1.7,
        }}
      >
        坐标来自关键字搜索 API 的真实返回
        <br />
        每类最多取 75 条
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S27_DURATION = DUR_8S;
