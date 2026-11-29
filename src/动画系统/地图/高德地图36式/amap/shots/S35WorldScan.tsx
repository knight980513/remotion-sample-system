/**
 * S35 · 世界地图 · 扫描高亮
 *
 * 效果：一条竖直的扫描光带从西往东扫过全世界，带子走过的地方底图被「显影」——
 *       带子前面是压暗的暗图，带子后面是提亮的明图，边界是一条硬边亮线。
 *       扫到每座城市时打一圈脉冲，然后落下一枚常亮的标记；
 *       其中 15 座主要城市带中文地名。整幅图叠了一层经纬网当量尺，
 *       顶部标出经线刻度。右上角是扫描进度，底部仪表条报当前经度与已确认城市数。
 *       和 S32 不重复：S32 的高亮是**软边径向聚光**（一团一团亮起来、边界模糊），
 *       这条是**硬边线性揭示**（单向推进、边界清晰、带经纬网量尺），
 *       观感是「仪表在扫」而不是「灯在亮」。
 *
 * 关键手法：
 *  1. 显影用 clipPath：底图画两遍 —— 先画压暗的一份，再用 <clipPath>
 *     只把 x < 扫描线 的部分画一份提亮的。比「一条渐变矩形盖上去」干净，
 *     因为边界是真的硬边，不会被渐变的灰阶糊掉。
 *  2. 每座城市的触发帧是**反解**出来的：x_line 从 −40 线性扫到 1040，
 *     于是 city.p[0] 被扫到的进度 f = (x + 40) / 1080，再乘到帧号上。
 *     这样不用每帧做比较，也不会因为帧率/时长改动而错位。
 *  3. 经纬网和刻度都画在平面坐标系里（挂在同一个 <g> 下），
 *     所以镜头一动经纬网跟着地理走，不会像画在屏幕上的网格那样漂。
 *  4. 刻度文字放 y=268 这条线：满幅时它落在屏上 y≈56，
 *     正好在左下角字幕（从 y=88 开始）上方，不会打架。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {WORLD, WORLD_FIT, basemapImageProps} from '../basemap';
import {WORLD_CITIES} from '../data/world';
import {clamp, easeOut} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, Kicker, LowerThird, Panel, SourceNote} from '../ui';
import {C, DUR_8S, FONT, MONO, PAD} from '../theme';

const PLANE = WORLD.plane;
const BASE = 940;

const REGION_COLOR: Record<string, string> = {
  亚洲: C.accent,
  欧洲: C.violet,
  非洲: C.amber,
  北美洲: C.teal,
  南美洲: C.pink,
  大洋洲: C.green,
};

/** 15 座带地名的城市（其余 33 座只落点不出名，避免糊成一片）；dir 同 S33 */
const LABELED: {name: string; dir: -1 | 1}[] = [
  {name: '东京', dir: -1},
  {name: '上海', dir: 1},
  {name: '新加坡', dir: 1},
  {name: '孟买', dir: 1},
  {name: '迪拜', dir: -1},
  {name: '莫斯科', dir: 1},
  {name: '伊斯坦布尔', dir: 1},
  {name: '伦敦', dir: 1},
  {name: '开罗', dir: 1},
  {name: '约翰内斯堡', dir: -1},
  {name: '纽约', dir: -1},
  {name: '洛杉矶', dir: 1},
  {name: '墨西哥城', dir: 1},
  {name: '圣保罗', dir: -1},
  {name: '悉尼', dir: 1},
];

const CITIES = WORLD_CITIES.map((c) => {
  const lab = LABELED.find((l) => l.name === c.name);
  return {
    ...c,
    dir: (lab?.dir ?? 1) as -1 | 1,
    labeled: Boolean(lab),
    p: PLANE.project([c.lng, c.lat]),
    color: REGION_COLOR[c.region] ?? C.accent,
  };
});

const START = 20;
const END = 448;
/** 扫描线在平面上的行程：两头都留出画外余量，保证起手/收尾时整幅图状态干净 */
const X0 = -40;
const X1 = 1040;
const TOTAL_X = X1 - X0;

const dirLabel = (lng: number) => {
  const v = Math.abs(lng);
  return `${lng >= 0 ? '东经' : '西经'} ${v.toFixed(1)}°`;
};

/** 相机：整段几乎不动（扫描本身已经是很强的运动），只推近 3% */
const CAM_A = WORLD_FIT;
const CAM_B = WORLD_FIT * 1.03;

/** 叠在地图上的 HUD 文字要带深色投影，否则和底图糊在一起读不出来 */
const HUD_SHADOW: React.CSSProperties = {
  textShadow: '0 1px 9px rgba(6,11,20,0.95), 0 0 3px rgba(6,11,20,0.9)',
};

export const S35WorldScan: React.FC = () => {
  const frame = useCurrentFrame();
  const s = clamp((frame - START) / (END - START));
  const xl = X0 + TOTAL_X * s;

  const push = interpolate(frame, [40, DUR_8S], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scale = CAM_A + (CAM_B - CAM_A) * easeOut(push);
  const k = stageK(PLANE, BASE, scale);
  const px = (v: number) => v / k;
  /* 相机纬度中心取 10°：全库最南的城市是墨尔本/奥克兰（−37.8°），
     要留在底部仪表条（top≈930）以上 */
  const cp = PLANE.project([0, 10 - 2 * easeOut(push)]);
  const dx = -k * (cp[0] - PLANE.plane / 2);
  const dy = -k * (cp[1] - PLANE.plane / 2);

  /* 扫描线的经度要折回 −180..180：扫到 xl=1040（画外）时按展开算是 194.4°，
     直接显示是错的，折一下才是西经 165.6° */
  const lngOut = ((((xl / 1000) * 360 - 180 + 180) % 360) + 360) % 360 - 180;
  const hit = CITIES.filter((c) => c.p[0] <= xl);
  /* 正在通过的城市：离扫描线最近的那座有名城市 */
  const passing = LABELED.map((l) => CITIES.find((c) => c.name === l.name)!)
    .filter((c) => Math.abs(c.p[0] - xl) < 150)
    .sort((a, b) => Math.abs(a.p[0] - xl) - Math.abs(b.p[0] - xl))[0];

  return (
    <Backdrop grid={false} bg={C.bgDeep} vignette={0.42}>
      <MapStage plane={PLANE} base={BASE} scale={scale} dx={dx} dy={dy}>
        <defs>
          {/* 提亮：扫描线之后的那份底图 */}
          <filter id="s35-map" x="0" y="0" width="100%" height="100%">
            <feComponentTransfer>
              <feFuncR type="linear" slope={1.34} intercept={0.03} />
              <feFuncG type="linear" slope={1.44} intercept={0.04} />
              <feFuncB type="linear" slope={1.58} intercept={0.05} />
            </feComponentTransfer>
          </filter>
          {/* 扫描带的光晕：从透明到扫描线处最亮 */}
          <linearGradient id="s35-band" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={1} y2={0}>
            <stop offset="0%" stopColor={C.accent} stopOpacity={0} />
            <stop offset="72%" stopColor={C.accent} stopOpacity={0.1} />
            <stop offset="100%" stopColor={C.accent} stopOpacity={0.3} />
          </linearGradient>
          <clipPath id="s35-clip">
            <rect x={-400} y={-400} width={Math.max(0, xl + 400)} height={1800} />
          </clipPath>
        </defs>

        {/* 未扫描区：压暗的底图 */}
        <image href={WORLD.img} {...basemapImageProps} />
        <rect x={-400} y={-400} width={1800} height={1800} fill={C.bgDeep} opacity={0.6} />
        {/* 已扫描区：提亮的底图，硬边裁在扫描线处 */}
        <g clipPath="url(#s35-clip)">
          <image href={WORLD.img} {...basemapImageProps} filter="url(#s35-map)" />
        </g>

        {/* 经纬网：每 30° 一条，画在平面里所以跟着地理走 */}
        <g>
          {Array.from({length: 13}, (_, i) => -180 + i * 30).map((lng) => {
            const x = PLANE.project([lng, 0])[0];
            return (
              <line
                key={`m${lng}`}
                x1={x}
                y1={-400}
                x2={x}
                y2={1400}
                stroke={lng === 0 ? C.accent : '#FFFFFF'}
                strokeOpacity={lng === 0 ? 0.22 : 0.075}
                strokeWidth={px(lng === 0 ? 1.3 : 0.9)}
              />
            );
          })}
          {[-60, -30, 0, 30, 60].map((lat) => {
            const y = PLANE.project([0, lat])[1];
            return (
              <line
                key={`p${lat}`}
                x1={-400}
                y1={y}
                x2={1400}
                y2={y}
                stroke={lat === 0 ? C.accent : '#FFFFFF'}
                strokeOpacity={lat === 0 ? 0.2 : 0.07}
                strokeWidth={px(lat === 0 ? 1.3 : 0.9)}
                strokeDasharray={lat === 0 ? `${9 / k} ${7 / k}` : undefined}
              />
            );
          })}
          {/* 经线刻度：文字放平面 y=280，满幅时落在屏上 y≈56，正好在字幕（y=88 起）上方 */}
          {[-120, -60, 0, 60, 120].map((lng) => {
            const x = PLANE.project([lng, 0])[0];
            return (
              <g key={`t${lng}`}>
                <line x1={x} y1={262} x2={x} y2={274} stroke={C.faint} strokeWidth={px(1)} />
                <text
                  x={x}
                  y={294}
                  textAnchor="middle"
                  fontFamily={MONO}
                  fontSize={px(14)}
                  fill={C.faint}
                >
                  {Math.abs(lng)}°{lng === 0 ? '' : lng > 0 ? 'E' : 'W'}
                </text>
              </g>
            );
          })}
          <text x={PLANE.project([-30, 0])[0]} y={PLANE.project([0, 0])[1] - px(8)} textAnchor="middle" fontFamily={MONO} fontSize={px(13)} fill={C.faint} opacity={0.75}>
            赤道 0°
          </text>
        </g>

        {/* 扫描带 + 硬边亮线 */}
        <rect x={xl - 110} y={-400} width={110} height={1800} fill="url(#s35-band)" />
        <rect x={xl - px(2)} y={-400} width={px(4)} height={1800} fill={C.accent} opacity={0.32} />
        <rect x={xl - 0.6} y={-400} width={px(2)} height={1800} fill={C.ink} opacity={0.92} />
        {/* 扫描线的上下端点做成角标，仪表感 */}
        {[-1, 1].map((sg) => {
          const y = PLANE.project([0, sg > 0 ? -62 : 62])[1];
          return <circle key={sg} cx={xl} cy={y} r={px(4)} fill="none" stroke={C.accent} strokeWidth={px(1.4)} opacity={0.8} />;
        })}

        {/* 城市：被扫到就打一圈脉冲，然后落下常亮标记 */}
        {CITIES.map((c) => {
          const f = (c.p[0] - X0) / TOTAL_X;
          const frameHit = START + f * (END - START);
          const age = frame - frameHit;
          if (age < -4) return null;
          const appear = interpolate(age, [-4, 5], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const pt = clamp(age / 34);
          const size = px(2.4 + 2.6 * Math.sqrt(c.pop / 35676000)) * (c.labeled ? 1.5 : 1);
          return (
            <g key={c.name}>
              {pt > 0 && pt < 1 ? (
                <circle
                  cx={c.p[0]}
                  cy={c.p[1]}
                  r={px(2) + px(24) * pt}
                  fill="none"
                  stroke={C.ink}
                  strokeOpacity={0.7 * (1 - pt) ** 1.5}
                  strokeWidth={px(1.6) * (1 - pt * 0.5)}
                />
              ) : null}
              <circle cx={c.p[0]} cy={c.p[1]} r={size * 2.6} fill={c.color} opacity={0.14 * appear} />
              {c.labeled ? (
                <rect
                  x={c.p[0] - size}
                  y={c.p[1] - size}
                  width={size * 2}
                  height={size * 2}
                  fill={c.color}
                  opacity={appear}
                  transform={`rotate(45 ${c.p[0]} ${c.p[1]})`}
                />
              ) : (
                <circle cx={c.p[0]} cy={c.p[1]} r={size} fill={c.color} opacity={0.85 * appear} />
              )}
              {c.labeled && appear > 0 ? (
                <text
                  x={c.p[0]}
                  y={c.p[1] + c.dir * px(22)}
                  textAnchor="middle"
                  fontFamily={FONT}
                  fontSize={px(19)}
                  fontWeight={600}
                  fill={C.ink}
                  stroke={C.bgDeep}
                  strokeWidth={px(4)}
                  paintOrder="stroke"
                  opacity={easeOut(appear)}
                >
                  {c.name}
                </text>
              ) : null}
            </g>
          );
        })}
      </MapStage>

      <LowerThird
        n={35}
        title="世界地图 · 扫描高亮"
        sub="硬边线性揭示 · 经纬网量尺 · 扫描线每 30° 一条经线"
        color={C.coral}
      />

      {/* 右上：扫描进度。数字压在底图上，文字带深色投影 */}
      <div style={{position: 'absolute', right: PAD, top: PAD + 6, textAlign: 'right'}}>
        <Kicker color={C.faint} style={HUD_SHADOW}>Scan Progress</Kicker>
        <div
          style={{
            fontFamily: MONO,
            fontSize: 92,
            fontWeight: 700,
            color: C.ink,
            letterSpacing: -3,
            lineHeight: 1.1,
          }}
        >
          {Math.round(s * 100)}
          <span style={{fontSize: 36, color: C.faint}}>%</span>
        </div>
      </div>

      {/* 底部仪表条：压南大洋，不压任何城市 */}
      <div style={{position: 'absolute', left: '50%', bottom: 126, transform: 'translateX(-50%)'}}>
        <Panel style={{display: 'flex', alignItems: 'center', gap: 28, padding: '16px 30px'}}>
          <div style={{minWidth: 300, flexShrink: 0}}>
            <Kicker color={C.accent}>Scan Line</Kicker>
            <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>扫描带</div>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 4, whiteSpace: 'nowrap'}}>
              <span style={{fontSize: 40, fontWeight: 600, color: C.ink, letterSpacing: 1}}>{dirLabel(lngOut)}</span>
            </div>
            <div style={{fontSize: 18, color: C.sub, marginTop: 2, whiteSpace: 'nowrap'}}>
              {passing ? `正在通过 ${passing.name} · ${passing.country}` : '掠过洋面，未发现城市'}
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <div style={{flexShrink: 0}}>
            <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>已确认城市</div>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2, whiteSpace: 'nowrap'}}>
              <span style={{fontFamily: MONO, fontSize: 38, fontWeight: 700, color: C.ink, letterSpacing: -1}}>
                {hit.length}
              </span>
              <span style={{fontSize: 18, color: C.sub}}>/ {CITIES.length}</span>
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <div style={{width: 190, flexShrink: 0}}>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8, whiteSpace: 'nowrap'}}>
              <span style={{fontSize: 16, color: C.faint}}>扫描进度</span>
              <span style={{fontFamily: MONO, fontSize: 15, color: C.faint}}>{Math.round(s * 100)}%</span>
            </div>
            <div style={{height: 6, background: C.lineSoft, borderRadius: 3, overflow: 'hidden'}}>
              <div style={{width: `${s * 100}%`, height: '100%', background: C.accent, borderRadius: 3}} />
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <div style={{flexShrink: 0}}>
            <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>当前经度</div>
            <div style={{fontFamily: MONO, fontSize: 27, fontWeight: 600, color: C.accent, marginTop: 2, whiteSpace: 'nowrap'}}>
              {lngOut >= 0 ? 'E' : 'W'}
              {Math.abs(lngOut).toFixed(0).padStart(3, '0')}°
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <div style={{flexShrink: 0}}>
            <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>每格</div>
            <div style={{fontFamily: MONO, fontSize: 27, fontWeight: 600, color: C.ink, marginTop: 2, whiteSpace: 'nowrap'}}>30° 经度</div>
          </div>
        </Panel>
      </div>

      <SourceNote text="底图 · 高德开放平台 AMap z2｜城市坐标 · Natural Earth（110m）｜扫描为示意动效" />
    </Backdrop>
  );
};

export const S35_DURATION = DUR_8S;
