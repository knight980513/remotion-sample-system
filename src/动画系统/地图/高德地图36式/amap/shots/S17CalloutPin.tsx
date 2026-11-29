/**
 * S17 · 标注点弹出
 *
 * 效果：镜头从全域推近到某一个具体点位，一枚图钉落下，右侧弹出信息卡，
 *       卡片和地图之间用一条引线连起来，旁边散着同类的其他点位作参照。
 *
 * 关键手法：
 *  推近不是「把地图放大」那么简单 —— 要先算出「让目标点落在指定屏幕位置」
 *  所需的平移量。MapStage 的变换是 translate → scale → translate，
 *  所以 dx/dy 必须每帧跟着 scale 重算：
 *     dx = 目标屏幕 x − 画面中心 − k × (目标平面 x − 平面中心)
 *  这样推近过程中目标点会稳稳停在同一个位置，不会漂走。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {poiByKey} from '../data/poi';
import {boundsOfAreas, createPlane} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, HudChips, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, PAD, W} from '../theme';

const CAT = poiByKey('购物中心');
const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 104});
const BASE = 940;

const TARGET = CAT.points.find((p) => p.name.includes('春熙')) ?? CAT.points[0];
const T_P = PLANE.project([TARGET.lng, TARGET.lat]);
const OTHERS = CAT.points
  .filter((p) => p !== TARGET)
  .map((p) => ({...p, xy: PLANE.project([p.lng, p.lat])}));

/** 目标点要落在屏幕的这个位置 */
const TX = 620;
const TY = 448;
const CARD_X = 980;

export const S17CalloutPin: React.FC = () => {
  const frame = useCurrentFrame();

  const t = interpolate(frame, [18, 132], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const e = 1 - (1 - t) ** 3;
  const scale = 1 + e * 2.3;

  // 让 T_P 始终停在 (TX, TY)
  const k = stageK(PLANE, BASE, scale);
  const focusX = PLANE.plane / 2 + (T_P[0] - PLANE.plane / 2) * e;
  const focusY = PLANE.plane / 2 + (T_P[1] - PLANE.plane / 2) * e;
  const dx = TX - W / 2 - k * (focusX - PLANE.plane / 2);
  const dy = TY - H / 2 - k * (focusY - PLANE.plane / 2);

  const pinDrop = interpolate(frame, [120, 152], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pinE = 1 + 2 * (pinDrop - 1) ** 3 + 1.6 * (pinDrop - 1) ** 2;
  const cardIn = interpolate(frame, [150, 196], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.03)" gridId="s17">
      <MapStage plane={PLANE} base={BASE} scale={scale} dx={dx} dy={dy}>
        {/* 其他同类点位作参照 */}
        {OTHERS.map((p, i) => (
          <circle key={i} cx={p.xy[0]} cy={p.xy[1]} r={5 / k} fill={CAT.color} fillOpacity={0.55} />
        ))}

        {/* 目标高亮环 */}
        <g transform={`translate(${T_P[0]} ${T_P[1]})`}>
          <circle r={(30 + 26 * (1 - pinDrop)) / k} fill="none" stroke={CAT.color} strokeOpacity={0.5 * pinDrop} strokeWidth={2.4 / k} />
          <circle r={26 / k} fill={CAT.color} fillOpacity={0.18} />
        </g>

        {/* 图钉 */}
        <g transform={`translate(${T_P[0]} ${T_P[1] - (1 - pinE) * 120})`} opacity={pinDrop > 0.02 ? 1 : 0}>
          <path
            d={`M0 0L${-22 / k} ${-46 / k}A${26 / k} ${26 / k} 0 1 1 ${22 / k} ${-46 / k}Z`}
            fill={C.coral}
            stroke="#FFFFFF"
            strokeOpacity={0.66}
            strokeWidth={1.6 / k}
          />
          <circle cy={-46 / k} r={10 / k} fill="#FFFFFF" />
          {pinDrop > 0 && pinDrop < 1 ? (
            <ellipse cy={0} rx={(24 * (1 - Math.abs(1 - 2 * pinDrop))) / k + 8 / k} ry={7 / k} fill="#FFFFFF" fillOpacity={0.3} />
          ) : null}
        </g>

        {/* 引线：从图钉水平拉到卡片 */}
        {cardIn > 0.1 ? (
          <line
            x1={T_P[0] + 18 / k}
            y1={T_P[1] - 0 / k}
            x2={(CARD_X - 40 - (W / 2 + dx)) / k + PLANE.plane / 2}
            y2={(TY - (H / 2 + dy)) / k + PLANE.plane / 2}
            stroke={C.coral}
            strokeOpacity={0.55 * cardIn}
            strokeWidth={1.8 / k}
            strokeDasharray={`${8 / k} ${7 / k}`}
          />
        ) : null}
      </MapStage>

      <LowerThird n={17} title="标注点弹出" sub="镜头推近到具体点位 · 关键字搜索 + ID 查询 API" color={C.coral} />

      <div
        style={{
          position: 'absolute',
          left: CARD_X,
          top: TY - 128,
          width: 700,
          opacity: cardIn,
          transform: `translateX(${(1 - cardIn) * 26}px)`,
          background: 'rgba(10,17,30,0.78)',
          border: `1px solid ${C.line}`,
          borderLeft: `5px solid ${C.coral}`,
          borderRadius: 16,
          padding: '26px 30px',
          backdropFilter: 'blur(14px)',
        }}
      >
        <div style={{fontFamily: MONO, fontSize: 18, color: C.coral, letterSpacing: 3, marginBottom: 12}}>
          {CAT.label} · POI
        </div>
        <div style={{fontSize: 44, fontWeight: 600, color: C.ink, lineHeight: 1.3}}>{TARGET.name}</div>
        <div style={{display: 'flex', gap: 40, marginTop: 22, flexWrap: 'wrap'}}>
          <div>
            <div style={{fontSize: 17, color: C.faint, marginBottom: 4}}>所在区</div>
            <div style={{fontSize: 24, color: C.ink}}>{TARGET.adname || '成都市'}</div>
          </div>
          <div>
            <div style={{fontSize: 17, color: C.faint, marginBottom: 4}}>坐标（GCJ-02）</div>
            <div style={{fontFamily: MONO, fontSize: 22, color: C.sub}}>
              {TARGET.lng.toFixed(5)}, {TARGET.lat.toFixed(5)}
            </div>
          </div>
        </div>
        <div style={{fontSize: 17, color: C.faint, marginTop: 20, lineHeight: 1.7}}>
          同图另有 {OTHERS.length} 个同类点位作参照
        </div>
      </div>

      <HudChips
        start={170}
        items={[
          {label: '点位总数', value: `${CAT.points.length}`, color: CAT.color},
          {label: '当前层级', value: '街区级', color: C.sub},
        ]}
      />

      <SourceNote />
    </Backdrop>
  );
};

export const S17_DURATION = DUR_8S;
