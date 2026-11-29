/**
 * S19 · 皮肤：工程蓝图
 *
 * 效果：整张图变成一张「城市规划图」—— 深蓝底、细密网格、
 *       市域用 45° 影线填充、路网用虚线画成规划线路，右下角是标准图纸标题栏。
 *
 * 关键手法：
 *  影线用 <pattern patternTransform="rotate(45)">，再把市域轮廓当填充区，
 *  一行代码就得到工程图里最常见的填充语言。
 *  底图图片在这里刻意不用 —— 蓝图是「抽象出结构」的风格，不是「美化照片」。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CHENGDU, DISTRICTS} from '../data/boundaries';
import {pickLeg, TRIPS} from '../data/routes';
import {poiByKey} from '../data/poi';
import {lineToPath, mainRing, ringToPath, ringsToPath} from '../geo';
import {CITYMAP} from '../basemap';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {DUR_8S, MONO, PAD} from '../theme';

const PLANE = CITYMAP.plane;
const K = stageK(PLANE, 780);
const CYAN = '#6FE3FF';
const AMBER = '#FFCF7A';

const OUTLINE = ringToPath(mainRing(CHENGDU), PLANE.project);
const DISTRICTS_D = ringsToPath(DISTRICTS.flatMap((d) => d.rings), PLANE.project);
const ROUTES = TRIPS.map((t) => lineToPath(pickLeg(t, 'driving').points, PLANE.project, 2));
const METRO = poiByKey('地铁站').points.map((p) => PLANE.project([p.lng, p.lat]));

export const S19SkinBlueprint: React.FC = () => {
  const frame = useCurrentFrame();

  const gridIn = interpolate(frame, [0, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shapeIn = interpolate(frame, [26, 130], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const routeIn = interpolate(frame, [132, 210], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const blockIn = interpolate(frame, [216, 268], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop bg="#062640" grid={false} vignette={0.45} gridId="s19">
      {/* 网格 */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: gridIn}}>
        <defs>
          <pattern id="s19fine" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="rgba(111,227,255,0.09)" strokeWidth="1" />
          </pattern>
          <pattern id="s19major" width="200" height="200" patternUnits="userSpaceOnUse">
            <path d="M200 0H0V200" fill="none" stroke="rgba(111,227,255,0.2)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1920" height="1080" fill="url(#s19fine)" />
        <rect width="1920" height="1080" fill="url(#s19major)" />
      </svg>

      <MapStage plane={PLANE} base={780} dy={60} filter="none">
        <defs>
          <pattern id="s19city" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="24" stroke="rgba(111,227,255,0.3)" strokeWidth={1.4 / K} />
          </pattern>
        </defs>

        {/* 市域：影线填充 */}
        <path d={OUTLINE} fill="url(#s19city)" opacity={shapeIn * 0.9} />

        {/* 区县界 */}
        <path d={DISTRICTS_D} fill="none" stroke={CYAN} strokeOpacity={0.4 * shapeIn} strokeWidth={1.1 / K} />

        {/* 市域轮廓 */}
        <path d={OUTLINE} fill="none" stroke={CYAN} strokeOpacity={0.2} strokeWidth={10 / K} strokeLinejoin="round" />
        <path
          d={OUTLINE}
          fill="none"
          stroke={CYAN}
          strokeWidth={3 / K}
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - shapeIn}
        />

        {/* 路网（真实路径规划结果） */}
        {ROUTES.map((d, i) => (
          <g key={i}>
            <path d={d} fill="none" stroke={AMBER} strokeOpacity={0.16} strokeWidth={9 / K} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - routeIn} />
            <path
              d={d}
              fill="none"
              stroke={AMBER}
              strokeOpacity={0.8}
              strokeWidth={2.2 / K}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${9 / K} ${7 / K}`}
            />
          </g>
        ))}

        {/* 站点：十字标记 */}
        {METRO.map((p, i) => (
          <g key={i} transform={`translate(${p[0]} ${p[1]})`} opacity={routeIn}>
            <line x1={-7 / K} y1={0} x2={7 / K} y2={0} stroke={CYAN} strokeWidth={1.6 / K} opacity={0.6} />
            <line x1={0} y1={-7 / K} x2={0} y2={7 / K} stroke={CYAN} strokeWidth={1.6 / K} opacity={0.6} />
          </g>
        ))}

        {/* 尺寸标注 */}
        <g opacity={blockIn}>
          <line x1={0} y1={PLANE.plane + 44} x2={PLANE.plane} y2={PLANE.plane + 44} stroke={AMBER} strokeOpacity={0.75} strokeWidth={1.6 / K} />
          <line x1={0} y1={PLANE.plane + 30} x2={0} y2={PLANE.plane + 58} stroke={AMBER} strokeOpacity={0.75} strokeWidth={1.6 / K} />
          <line x1={PLANE.plane} y1={PLANE.plane + 30} x2={PLANE.plane} y2={PLANE.plane + 58} stroke={AMBER} strokeOpacity={0.75} strokeWidth={1.6 / K} />
          <text x={PLANE.plane / 2} y={PLANE.plane + 86} fill={AMBER} fontSize={26 / K} textAnchor="middle" fontFamily={MONO}>
            {CITYMAP.widthKm.toFixed(1)} km
          </text>
        </g>
      </MapStage>

      <LowerThird n={19} title="皮肤 · 工程蓝图" sub="结构优先的抽象表达 · 边界 / 路网 / 站点" color={CYAN} />

      {/* 图纸标题栏 */}
      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: 268,
          width: 380,
          border: `2px solid ${CYAN}`,
          opacity: blockIn,
          background: 'rgba(4,26,44,0.7)',
        }}
      >
        <div style={{padding: '12px 16px', borderBottom: `1px solid rgba(111,227,255,0.5)`, fontSize: 22, fontWeight: 600, color: '#FFFFFF', letterSpacing: 2}}>
          成都市域 · 结构与路网
        </div>
        {[
          ['投影', 'Web Mercator'],
          ['坐标系', 'GCJ-02（火星坐标）'],
          ['图幅', `${CITYMAP.widthKm.toFixed(1)} × ${CITYMAP.heightKm.toFixed(1)} km`],
          ['区县', `${DISTRICTS.length} 个`],
          ['路网', `${ROUTES.length} 条实测路线`],
          ['站点', `${METRO.length} 座（样例）`],
          ['来源', '高德开放平台'],
        ].map(([k, v]) => (
          <div key={k} style={{display: 'flex', borderBottom: '1px solid rgba(111,227,255,0.18)'}}>
            <div style={{width: 108, padding: '8px 12px', fontSize: 17, color: 'rgba(111,227,255,0.85)', borderRight: '1px solid rgba(111,227,255,0.18)'}}>
              {k}
            </div>
            <div style={{flex: 1, padding: '8px 12px', fontSize: 17, color: 'rgba(255,255,255,0.86)', fontFamily: MONO}}>{v}</div>
          </div>
        ))}
      </div>

      <SourceNote color="rgba(111,227,255,0.45)" />
    </Backdrop>
  );
};

export const S19_DURATION = DUR_8S;
