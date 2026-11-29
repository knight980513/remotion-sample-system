/**
 * S09 · 等时圈涟漪
 *
 * 效果：以天府广场为中心，15/30/45/60 分钟的出行范围一圈圈荡开，
 *       真实的驾车路线淡淡压在下面，可以看到它们各自落在哪一圈里。
 *
 * 数据诚实说明：
 *  高德没有直接给出等时圈接口，所以这里不是「画一个好看的圈」，
 *  而是用抓取到的三条真实驾车路线的 总里程 / 总耗时 算出实测平均车速，
 *  再由车速推算各时段的覆盖半径 —— 画面上的数字有出处，标注也写明了是推算值。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AMAP_CENTER} from '../amap-config';
import {pickLeg, TRIPS} from '../data/routes';
import {boundsOf, circleRing, createPlane, lineToPath, ringToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, HudChips, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

const LEGS = TRIPS.map((t) => pickLeg(t, 'driving')).filter(Boolean);
const M = LEGS.reduce((s, l) => s + l.distance, 0);
const S = LEGS.reduce((s, l) => s + l.duration, 0);
const SPEED = M / 1000 / (S / 3600); // km/h

/** 投影范围要按「最大的圈」来定，否则等时圈只占画面一小块 */
const R60 = SPEED;
const PLANE = createPlane(boundsOf([circleRing(AMAP_CENTER, R60 * 1.16)]), {padding: 130});
const K = stageK(PLANE);
const ORIGIN = PLANE.project(AMAP_CENTER);

const STEPS = [15, 30, 45, 60].map((min, i) => {
  const km = (SPEED * min) / 60;
  return {
    min,
    km,
    d: ringToPath(circleRing(AMAP_CENTER, km), PLANE.project),
    r: km / PLANE.kmPerUnit,
    /** 标签沿不同角度摆放，避免四个数字叠在同一方向上 */
    angle: ([-58, -12, 34, 78][i] * Math.PI) / 180,
  };
});

export const S09IsochroneRipple: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s09">
      <MapStage plane={PLANE}>
        {/* 底层：真实路线，用来和等时圈对照 */}
        <g opacity={0.42}>
          {LEGS.map((l, i) => (
            <path key={i} d={lineToPath(l.points, PLANE.project, 2)} fill="none" stroke={C.teal} strokeWidth={3 / K} strokeLinecap="round" />
          ))}
        </g>

        {STEPS.map((s, i) => {
          const t0 = 28 + i * 40;
          const appear = interpolate(frame, [t0, t0 + 26], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (appear <= 0) return null;
          // 涟漪：每圈额外做一次外扩脉冲
          const rip = ((frame - t0) % 74) / 74;
          const ripScale = 1 + rip * 0.075;
          const ripOp = (1 - rip) * 0.5 * appear;
          const color = [C.violet, C.accent, C.teal, C.amber][i];
          return (
            <g key={s.min}>
              <g transform={`translate(${ORIGIN[0]} ${ORIGIN[1]}) scale(${ripScale}) translate(${-ORIGIN[0]} ${-ORIGIN[1]})`}>
                <path d={s.d} fill={color} fillOpacity={appear * 0.07} />
                <path
                  d={s.d}
                  fill="none"
                  stroke={color}
                  strokeOpacity={appear * 0.85}
                  strokeWidth={3 / K}
                  strokeDasharray={`${14 / K} ${10 / K}`}
                />
              </g>
              <path
                d={s.d}
                fill="none"
                stroke={color}
                strokeOpacity={ripOp}
                strokeWidth={7 / K}
                transform={`translate(${ORIGIN[0]} ${ORIGIN[1]}) scale(${1 + rip * 0.16}) translate(${-ORIGIN[0]} ${-ORIGIN[1]})`}
              />
              <text
                x={ORIGIN[0] + Math.cos(s.angle) * s.r}
                y={ORIGIN[1] - Math.sin(s.angle) * s.r}
                fill={color}
                fontSize={24 / K}
                fontWeight={600}
                fontFamily={MONO}
                textAnchor="middle"
                dominantBaseline="middle"
                opacity={appear}
              >
                {s.min}′ · {s.km.toFixed(0)} km
              </text>
            </g>
          );
        })}

        <g transform={`translate(${ORIGIN[0]} ${ORIGIN[1]})`}>
          <circle r={13 / K} fill="#FFFFFF" />
          <circle r={22 / K} fill="none" stroke={C.amber} strokeWidth={3 / K} />
        </g>
      </MapStage>

      <LowerThird
        n={9}
        title="等时圈涟漪"
        sub="按实测平均车速推算的出行范围 · 路径规划 API"
        color={C.violet}
      />

      <HudChips
        start={70}
        items={[
          {label: '实测平均车速', value: `${SPEED.toFixed(0)} km/h`, color: C.teal},
          {label: '60 分钟覆盖', value: `${STEPS[3].km.toFixed(0)} km`, color: C.amber},
        ]}
      />

      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD + 30,
          textAlign: 'right',
          fontSize: 18,
          color: C.faint,
          lineHeight: 1.9,
          opacity: interpolate(frame, [120, 160], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        <div style={{color: C.sub, fontSize: 20, marginBottom: 8}}>计算口径</div>
        <div>平均车速 = 三条真实路线的总里程 ÷ 总耗时</div>
        <div>覆盖半径 = 平均车速 × 时间</div>
        <div style={{marginTop: 8, opacity: 0.7}}>= 推算值，非高德官方等时圈</div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S09_DURATION = DUR_8S;
