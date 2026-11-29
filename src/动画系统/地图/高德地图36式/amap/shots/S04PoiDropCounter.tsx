/**
 * S04 · 撒点计数
 *
 * 效果：地铁站点被一个个「扔」到地图上，落点弹一下并留下水波纹；
 *       左上角计数器同步累加；全部落完后一道亮波从左到右扫过全部点位。
 *
 * 关键手法：
 *  落下动画用 easeOutBack（越过终点再回弹），落点反馈是「外扩的细圆环」；
 *  计数器的数字直接由同一帧的进度换算，和画面严格同步，不会各说各话。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CHENGDU, DISTRICTS} from '../data/boundaries';
import {poiByKey} from '../data/poi';
import {boundsOfAreas, createPlane, mainRing, ringToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

const CAT = poiByKey('地铁站');
const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 104});
const K = stageK(PLANE);
const OUTLINE = ringToPath(mainRing(CHENGDU), PLANE.project);
const PTS = CAT.points.map((p) => ({...p, xy: PLANE.project([p.lng, p.lat])}));

const START = 26;
const STAGGER = 2.4;
const DROP = 34;
const DONE = START + PTS.length * STAGGER + DROP;

export const S04PoiDropCounter: React.FC = () => {
  const frame = useCurrentFrame();

  const sweep = interpolate(frame, [DONE + 16, DONE + 76], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const counted = Math.min(PTS.length, Math.max(0, Math.floor((frame - START) / STAGGER)));

  return (
    <Backdrop gridColor="rgba(255,255,255,0.035)" gridId="s04">
      <MapStage plane={PLANE}>
        {/* 底图轮廓（只作参照，压得很暗） */}
        <path d={OUTLINE} fill={C.accent} fillOpacity={0.045} stroke={C.ink} strokeOpacity={0.16} strokeWidth={2 / K} />

        {PTS.map((p, i) => {
          const d0 = START + i * STAGGER;
          const t = interpolate(frame, [d0, d0 + DROP], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (t <= 0) return null;
          const e = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
          const y = p.xy[1] - (1 - e) * 120;
          const ringT = interpolate(frame, [d0 + DROP - 2, d0 + DROP + 26], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          // 扫过后短暂提亮
          const nx = (p.xy[0] - 90) / 820;
          const lit = nx < sweep ? interpolate(frame, [DONE + 16 + nx * 60, DONE + 16 + nx * 60 + 26], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }) : 0;
          return (
            <g key={`${p.name}-${i}`} transform={`translate(${p.xy[0]} ${y})`}>
              {ringT > 0 && ringT < 1 ? (
                <circle r={(6 + 40 * ringT) / K} fill="none" stroke={CAT.color} strokeOpacity={(1 - ringT) * 0.8} strokeWidth={2 / K} />
              ) : null}
              <circle r={((lit > 0 ? 9 : 6.5) / K) * (1 + lit * 0.6)} fill={lit > 0 ? '#FFFFFF' : CAT.color} />
              {lit > 0 ? <circle r={17 / K} fill="none" stroke={CAT.color} strokeOpacity={lit * 0.85} strokeWidth={2.6 / K} /> : null}
            </g>
          );
        })}
      </MapStage>

      <LowerThird n={4} title="撒点计数" sub={`${CAT.label}点位逐个落下 · 高德关键字搜索 API`} color={CAT.color} />

      <div style={{position: 'absolute', right: PAD, top: PAD + 24, textAlign: 'right'}}>
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 2}}>{CAT.label}点位</div>
        <div
          style={{
            fontFamily: MONO,
            fontSize: 128,
            fontWeight: 700,
            color: C.ink,
            letterSpacing: -5,
            lineHeight: 1.05,
          }}
        >
          {counted}
        </div>
        <div style={{fontSize: 20, color: C.sub, marginTop: 6}}>高德关键字搜索返回样例</div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S04_DURATION = DUR_8S;
