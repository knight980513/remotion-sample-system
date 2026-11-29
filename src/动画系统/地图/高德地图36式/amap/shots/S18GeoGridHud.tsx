/**
 * S18 · 经纬网格 + 比例尺 HUD
 *
 * 效果：地图上铺开一套经纬网，左下角给出真实比例尺，一个探针在图上缓慢游走并
 *       实时报出它所在位置的经纬度；四角是「技术画面」的取景框。
 *
 * 关键手法：
 *  墨卡托投影下「等经度 → 竖直线」「等纬度 → 水平线」，所以经纬网是一个规整的矩形网格，
 *  每一条线的位置只要投影一次就能直接当成 SVG 的 x / y 用，不需要描点。
 *  比例尺长度由 plane.kmPerUnit 反算，画出来的长度是真的等于 20 公里。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AMAP_CENTER} from '../amap-config';
import {CHENGDU} from '../data/boundaries';
import {boundsOfAreas, createPlane, lerp, mainRing, ringToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, MONO, PAD} from '../theme';

const PLANE = createPlane(boundsOfAreas([CHENGDU]), {padding: 96});
const K = stageK(PLANE);
const B = PLANE.bounds;
const D = ringToPath(mainRing(CHENGDU), PLANE.project);

const LNG_STEP = 0.25;
const LAT_STEP = 0.2;

const LNG_LINES: {lng: number; x: number}[] = [];
for (let lng = Math.ceil(B.minLng / LNG_STEP) * LNG_STEP; lng <= B.maxLng; lng += LNG_STEP) {
  LNG_LINES.push({lng: Math.round(lng * 100) / 100, x: PLANE.project([lng, B.minLat])[0]});
}
const LAT_LINES: {lat: number; y: number}[] = [];
for (let lat = Math.ceil(B.minLat / LAT_STEP) * LAT_STEP; lat <= B.maxLat; lat += LAT_STEP) {
  LAT_LINES.push({lat: Math.round(lat * 100) / 100, y: PLANE.project([B.minLng, lat])[1]});
}

/** 比例尺：20 公里在平面里有多长 */
const SCALE_KM = 20;
const SCALE_LEN = SCALE_KM / PLANE.kmPerUnit;

export const S18GeoGridHud: React.FC = () => {
  const frame = useCurrentFrame();

  const gridIn = interpolate(frame, [10, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shapeIn = interpolate(frame, [40, 120], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const t = (frame / 480) % 1;
  const probeLng = lerp(B.minLng + 0.16, B.maxLng - 0.16, t);
  const probeLat = lerp(B.maxLat - 0.14, B.minLat + 0.14, t);
  const PROBE = PLANE.project([probeLng, probeLat]);
  const hudIn = interpolate(frame, [140, 186], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.02)" gridId="s18">
      <MapStage plane={PLANE}>
        {/* 经纬网 */}
        <g opacity={gridIn}>
          {LNG_LINES.map((l) => (
            <line key={`lng${l.lng}`} x1={l.x} y1={0} x2={l.x} y2={PLANE.plane} stroke={C.ink} strokeOpacity={0.14} strokeWidth={1 / K} />
          ))}
          {LAT_LINES.map((l) => (
            <line key={`lat${l.lat}`} x1={0} y1={l.y} x2={PLANE.plane} y2={l.y} stroke={C.ink} strokeOpacity={0.14} strokeWidth={1 / K} />
          ))}
          {/* 每 1° 加粗 */}
          {LNG_LINES.filter((l) => Math.abs(l.lng % 1) < 1e-6).map((l) => (
            <line key={`lngm${l.lng}`} x1={l.x} y1={0} x2={l.x} y2={PLANE.plane} stroke={C.teal} strokeOpacity={0.3} strokeWidth={1.6 / K} />
          ))}
          {LAT_LINES.filter((l) => Math.abs(l.lat % 1) < 1e-6).map((l) => (
            <line key={`latm${l.lat}`} x1={0} y1={l.y} x2={PLANE.plane} y2={l.y} stroke={C.teal} strokeOpacity={0.3} strokeWidth={1.6 / K} />
          ))}
        </g>

        {/* 经度标注（下沿） */}
        {LNG_LINES.map((l) => (
          <text key={`lt${l.lng}`} x={l.x} y={PLANE.plane - 18} fill={C.faint} fontSize={17 / K} textAnchor="middle" fontFamily={MONO} opacity={gridIn}>
            {l.lng.toFixed(2)}
          </text>
        ))}
        {/* 纬度标注（右沿） */}
        {LAT_LINES.map((l) => (
          <text key={`ln${l.lat}`} x={PLANE.plane - 14} y={l.y - 8 / K} fill={C.faint} fontSize={17 / K} textAnchor="end" fontFamily={MONO} opacity={gridIn}>
            {l.lat.toFixed(2)}°N
          </text>
        ))}

        {/* 市域轮廓 */}
        <path d={D} fill={C.accent} fillOpacity={0.05 * shapeIn} />
        <path d={D} fill="none" stroke={C.accent} strokeOpacity={0.9} strokeWidth={3 / K} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - shapeIn} />

        {/* 中心十字 */}
        <g transform={`translate(${PLANE.project(AMAP_CENTER)[0]} ${PLANE.project(AMAP_CENTER)[1]})`} opacity={shapeIn}>
          <line x1={-22 / K} y1={0} x2={22 / K} y2={0} stroke={C.amber} strokeWidth={2 / K} />
          <line x1={0} y1={-22 / K} x2={0} y2={22 / K} stroke={C.amber} strokeWidth={2 / K} />
          <circle r={5 / K} fill={C.amber} />
        </g>

        {/* 探针 */}
        <g transform={`translate(${PROBE[0]} ${PROBE[1]})`} opacity={hudIn}>
          <circle r={30 / K} fill="none" stroke={C.coral} strokeOpacity={0.4} strokeWidth={1.6 / K} />
          <line x1={-44 / K} y1={0} x2={44 / K} y2={0} stroke={C.coral} strokeOpacity={0.6} strokeWidth={1.4 / K} />
          <line x1={0} y1={-44 / K} x2={0} y2={44 / K} stroke={C.coral} strokeOpacity={0.6} strokeWidth={1.4 / K} />
          <circle r={4 / K} fill={C.coral} />
        </g>

        {/* 比例尺 */}
        <g transform={`translate(${PLANE.plane * 0.08} ${PLANE.plane * 0.9})`} opacity={shapeIn}>
          <line x1={0} y1={0} x2={SCALE_LEN} y2={0} stroke={C.ink} strokeWidth={3 / K} />
          <line x1={0} y1={-10 / K} x2={0} y2={10 / K} stroke={C.ink} strokeWidth={3 / K} />
          <line x1={SCALE_LEN} y1={-10 / K} x2={SCALE_LEN} y2={10 / K} stroke={C.ink} strokeWidth={3 / K} />
          <text x={SCALE_LEN / 2} y={-22 / K} fill={C.sub} fontSize={20 / K} textAnchor="middle" fontFamily={MONO}>
            {SCALE_KM} km
          </text>
        </g>
      </MapStage>

      <LowerThird n={18} title="经纬网格 + 比例尺" sub="真实比例尺与坐标读数 · 行政区划 / 地理编码 API" color={C.teal} />

      {/* 四角取景框 */}
      {[
        {top: PAD - 40, left: PAD - 40, bt: true, bl: true},
        {top: PAD - 40, right: PAD - 40, bt: true, br: true},
        {bottom: PAD - 40, left: PAD - 40, bb: true, bl: true},
        {bottom: PAD - 40, right: PAD - 40, bb: true, br: true},
      ].map((s, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: 54,
            height: 54,
            opacity: 0.5 * gridIn,
            ...(s.top !== undefined ? {top: s.top} : {}),
            ...(s.bottom !== undefined ? {bottom: s.bottom} : {}),
            ...(s.left !== undefined ? {left: s.left} : {}),
            ...(s.right !== undefined ? {right: s.right} : {}),
            borderTop: s.bt ? `2px solid ${C.teal}` : undefined,
            borderBottom: s.bb ? `2px solid ${C.teal}` : undefined,
            borderLeft: s.bl ? `2px solid ${C.teal}` : undefined,
            borderRight: s.br ? `2px solid ${C.teal}` : undefined,
          }}
        />
      ))}

      {/* 探针读数 */}
      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD + 20,
          opacity: hudIn,
          background: 'rgba(10,17,30,0.72)',
          border: `1px solid ${C.line}`,
          borderRadius: 12,
          padding: '16px 22px',
          backdropFilter: 'blur(12px)',
          fontFamily: MONO,
          textAlign: 'right',
        }}
      >
        <div style={{fontSize: 17, color: C.faint, letterSpacing: 2, marginBottom: 10}}>探针坐标</div>
        <div style={{fontSize: 30, fontWeight: 600, color: C.coral}}>{probeLng.toFixed(4)}°E</div>
        <div style={{fontSize: 30, fontWeight: 600, color: C.coral, marginTop: 4}}>{probeLat.toFixed(4)}°N</div>
        <div style={{fontSize: 16, color: C.faint, marginTop: 12}}>GCJ-02 · Web Mercator</div>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S18_DURATION = DUR_8S;
