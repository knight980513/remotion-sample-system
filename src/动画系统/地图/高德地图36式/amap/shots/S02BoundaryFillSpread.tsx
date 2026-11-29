/**
 * S02 · 轮廓填充展开（环状扩张）
 *
 * 效果：市域轮廓已经画好，然后从天府广场开始一圈圈向外填充，
 *       同时画出 10/20/30/40/50 km 的等距刻度圆 —— 对应成都真实存在的环状城市结构。
 *
 * 关键手法：
 *  用一个圆形遮罩（radialGradient 做软边）逐步放大，
 *  作用在填充路径上就得到「从中心长出来」的效果；
 *  等距圆按填充波前的位置逐个出现，把「扩张」这件事量化出来。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AMAP_CENTER} from '../amap-config';
import {CHENGDU, DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, createPlane, mainRing, ringToPath, ringsToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {C, DUR_8S, PAD} from '../theme';
import {Backdrop, LowerThird, SourceNote} from '../ui';

const RING = mainRing(CHENGDU);
const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 70});
const K = stageK(PLANE);
const D = ringToPath(RING, PLANE.project);
const DISTRICT_D = ringsToPath(
  DISTRICTS.flatMap((d) => d.rings),
  PLANE.project
);
const CX = PLANE.project(AMAP_CENTER)[0];
const CY = PLANE.project(AMAP_CENTER)[1];
const KM2U = (km: number) => km / PLANE.kmPerUnit;
const RINGS_KM = [10, 20, 30, 40, 50];

export const S02BoundaryFillSpread: React.FC = () => {
  const frame = useCurrentFrame();

  const wave = KM2U(
    interpolate(frame, [44, 258], [0, 82], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );

  const outlineOp = interpolate(frame, [0, 26, 210, 250], [0, 0.4, 0.4, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const districtOp = interpolate(frame, [222, 286], [0, 0.75], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const centerIn = interpolate(frame, [262, 300], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pulse = 1 + Math.sin(frame / 7) * 0.14;

  return (
    <Backdrop gridColor="rgba(255,255,255,0.035)" gridId="s02">
      <MapStage plane={PLANE}>
        <defs>
          <radialGradient id="s02soft">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="68%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#000000" />
          </radialGradient>
          <linearGradient id="s02fill" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0%" stopColor={C.violet} />
            <stop offset="55%" stopColor={C.accent} />
            <stop offset="100%" stopColor={C.teal} />
          </linearGradient>
          <mask id="s02reveal">
            <rect x="-200" y="-200" width={PLANE.plane + 400} height={PLANE.plane + 400} fill="#000000" />
            <circle cx={CX} cy={CY} r={wave} fill="url(#s02soft)" />
          </mask>
        </defs>

        {/* 填充（被圆形遮罩逐步揭开） */}
        <path d={D} fill="url(#s02fill)" fillOpacity={0.42} mask="url(#s02reveal)" />

        {/* 等距刻度圆：波前扫到才出现 */}
        {RINGS_KM.map((km) => {
          const p = interpolate(frame, [44 + km * 4.2, 44 + km * 4.2 + 26], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (p <= 0) return null;
          return (
            <g key={km} opacity={p * 0.55}>
              <circle
                cx={CX}
                cy={CY}
                r={KM2U(km)}
                fill="none"
                stroke={C.ink}
                strokeOpacity={0.5}
                strokeWidth={1.4 / K}
                strokeDasharray={`${9 / K} ${11 / K}`}
              />
              <text
                x={CX + KM2U(km) * 0.707}
                y={CY - KM2U(km) * 0.707}
                fill={C.sub}
                fontSize={19 / K}
                fontFamily="'JetBrains Mono',Consolas,monospace"
                textAnchor="middle"
              >
                {km} km
              </text>
            </g>
          );
        })}

        {/* 区县界 */}
        <path d={DISTRICT_D} fill="none" stroke={C.ink} strokeOpacity={districtOp * 0.5} strokeWidth={1.2 / K} />

        {/* 主轮廓 */}
        <path d={D} fill="none" stroke={C.ink} strokeOpacity={outlineOp} strokeWidth={3.4 / K} strokeLinejoin="round" />
        <path
          d={D}
          fill="none"
          stroke={C.accent}
          strokeOpacity={outlineOp * 0.55}
          strokeWidth={12 / K}
          strokeLinejoin="round"
        />

        {/* 中心点 */}
        {centerIn > 0 ? (
          <g transform={`translate(${CX} ${CY})`} opacity={centerIn}>
            <circle r={(46 / K) * pulse} fill={C.amber} fillOpacity={0.14} />
            <circle r={15 / K} fill={C.amber} fillOpacity={0.3} />
            <circle r={8 / K} fill="#FFFFFF" />
            <text
              x={26 / K}
              y={-22 / K}
              fill={C.ink}
              fontSize={26 / K}
              fontWeight={600}
              fontFamily="'Noto Sans SC','Microsoft YaHei',sans-serif"
            >
              天府广场
            </text>
          </g>
        ) : null}
      </MapStage>

      <LowerThird n={2} title="轮廓填充展开" sub="从城市中心向外扩张 · 高德地理编码定位中心" color={C.violet} />

      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD + 40,
          textAlign: 'right',
          opacity: interpolate(frame, [60, 92], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 2}}>填充半径</div>
        <span
          style={{
            fontFamily: '"JetBrains Mono",Consolas,monospace',
            fontSize: 68,
            fontWeight: 700,
            color: C.accent,
            letterSpacing: -2,
          }}
        >
          {(wave * PLANE.kmPerUnit).toFixed(0)}
          <span style={{fontSize: 26, color: C.sub}}> km</span>
        </span>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S02_DURATION = DUR_8S;
