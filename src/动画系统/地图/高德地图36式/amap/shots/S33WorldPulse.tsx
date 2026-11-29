/**
 * S33 · 世界地图 · 城市脉冲点亮
 *
 * 效果：以成都为圆心，全球 20 座主要城市按「离成都有多远」的顺序依次点亮——
 *       每亮一座就向外打三圈脉冲、落下一颗常亮的点，并浮出中文地名，
 *       名字的颜色按大洲区分（亚洲蓝 / 欧洲紫 / 非洲橙 / 北美青 / 南美粉 / 大洋洲绿）。
 *       底部的仪表条同步报出正在点亮的城市、国家和它离成都的实测距离。
 *
 *  两条世界图镜头通用、别改的硬规矩：仪表条一律放**底部居中**，不要放右侧
 *  （满幅世界图上右侧竖排面板正好压住东亚，也就是最先点亮的那几座城市）；
 *  底图不要用「压暗矩形」做对比（这张底图本身已经很深色，再压暗就只剩黑、
 *  退化成「看不出有地图」），要提对比就用 feComponentTransfer **提亮**。
 *
 * 关键手法：
 *  1. 点亮顺序不是写死的，是 haversine 距离**排序**出来的——所以上海先亮、
 *     圣保罗和利马最后亮，整段看起来像一轮从中国扩散出去的波。
 *  2. 点的大小 ∝ √人口，这是全片唯一一处数据编码：人口多用大点。
 *  3. 地名标签的上下方向是**逐个手工定的**（dir: -1 在上 / 1 在下）。
 *     世界图这个尺度下 10° 经度只有 ~58px，自动避让算不过来，
 *     手排一遍比写冲突检测省事也更准（PICKS 里每条后面都注了为什么）。
 *  4. 所有地图内的元素挂在同一个 <g> 上，字号线宽一律 /k 反缩放，
 *     镜头缩放时字号恒定（同 S28–S31）。
 *  5. 成都用 GCJ-02、其余用 WGS-84：世界图尺度下两者差约 500 m，
 *     屏上不到 0.02px；但切回国内底图的镜头绝不能这么混用。
 *  6. 相机的**纬度中心要取 8°（略偏南）**，不能取赤道以北。取偏北时
 *     南半球那几座城市（悉尼/开普敦，−34°）会被底部仪表条盖住 —— 实测踩过。
 *     S32–S35 四个世界图镜头的纬度中心都按这条定。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {WORLD, WORLD_FIT, basemapImageProps} from '../basemap';
import {HOME, WORLD_CITIES, type WorldCity} from '../data/world';
import {easeOut, fmt, haversineKm} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, Kicker, LowerThird, Panel, SourceNote} from '../ui';
import {C, DUR_8S, FONT, MONO, PAD} from '../theme';

const PLANE = WORLD.plane;
const BASE = 940;

/** 上场城市：从 48 座里挑出互相离得开、地名又认得出的 20 座 */
type Pick = {name: string; dir: -1 | 1};
const PICKS: Pick[] = [
  {name: '东京', dir: -1}, // 东亚：往上，避开上海
  {name: '上海', dir: 1}, // 与东京相距 1766km，往下
  {name: '新加坡', dir: 1}, // 赤道边，往下才有地方
  {name: '孟买', dir: 1}, // 与迪拜一上一下
  {name: '迪拜', dir: -1},
  {name: '莫斯科', dir: 1}, // 高纬，往上会出画
  {name: '伊斯坦布尔', dir: 1}, // 与莫斯科同经度带，上下错开
  {name: '伦敦', dir: 1},
  {name: '马德里', dir: 1}, // 与伦敦错开 11° 纬度
  {name: '开罗', dir: 1}, // 与伊斯坦布尔同经度，往下压
  {name: '拉各斯', dir: 1},
  {name: '约翰内斯堡', dir: -1}, // 与开普敦一上一下
  {name: '开普敦', dir: -1}, // 往上：往下会被底部仪表条压住（实测）
  {name: '纽约', dir: -1},
  {name: '洛杉矶', dir: 1},
  {name: '墨西哥城', dir: 1},
  {name: '温哥华', dir: 1},
  {name: '圣保罗', dir: -1}, // 与利马上下错开
  {name: '利马', dir: 1},
  {name: '悉尼', dir: 1},
];

const REGION_COLOR: Record<string, string> = {
  亚洲: C.accent,
  欧洲: C.violet,
  非洲: C.amber,
  北美洲: C.teal,
  南美洲: C.pink,
  大洋洲: C.green,
};

/** 按「离成都的球面距离」升序排；距离顺便算一次存下来 */
const PLAN: (WorldCity & {dir: -1 | 1; dist: number; p: [number, number]; color: string})[] = PICKS.map(
  (pk) => {
    const city = WORLD_CITIES.find((c) => c.name === pk.name);
    if (!city) throw new Error(`S33: 城市数据里没有「${pk.name}」，检查 data/world.ts`);
    return {
      ...city,
      dir: pk.dir,
      dist: haversineKm([city.lng, city.lat], [HOME.lng, HOME.lat]),
      p: PLANE.project([city.lng, city.lat]),
      color: REGION_COLOR[city.region] ?? C.accent,
    };
  }
).sort((a, b) => a.dist - b.dist);

const N = PLAN.length;
const MAXPOW = Math.max(...PLAN.map((c) => c.pop));
const MAXDIST = PLAN[N - 1].dist;

/** 点半径：3.2 → 6.6 屏幕像素，按 √人口插值 */
const dotPx = (pop: number) => 3.2 + 3.4 * Math.sqrt(pop / MAXPOW);

const START = 26;
const STAGGER = 16;
const LAST = START + (N - 1) * STAGGER; // 330
const RING_LIFE = 36;
const RING_GAP = 11;

/** 相机：几乎不动，只缓慢推近 4%——运动要来自数据，不是来自镜头 */
const CAM_A = WORLD_FIT;
const CAM_B = WORLD_FIT * 1.04;

/** 叠在地图上的 HUD 文字要带深色投影，否则和底图糊在一起读不出来 */
const HUD_SHADOW: React.CSSProperties = {
  textShadow: '0 1px 9px rgba(6,11,20,0.95), 0 0 3px rgba(6,11,20,0.9)',
};

/** 仪表条里的一个小统计 */
const Stat: React.FC<{label: string; value: string; color?: string; w?: number}> = ({label, value, color = C.ink, w}) => (
  <div style={{minWidth: w}}>
    <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>{label}</div>
    <div style={{fontFamily: MONO, fontSize: 27, fontWeight: 600, color, marginTop: 2, whiteSpace: 'nowrap'}}>{value}</div>
  </div>
);

export const S33WorldPulse: React.FC = () => {
  const frame = useCurrentFrame();

  const push = interpolate(frame, [LAST, DUR_8S - 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scale = CAM_A + (CAM_B - CAM_A) * easeOut(push);
  const k = stageK(PLANE, BASE, scale);
  const px = (v: number) => v / k;

  /* 相机的纬度中心取 8°（略偏南）：这样南半球那几座城市（悉尼/开普敦 −34°）
     会落在屏上 y≈805，正好被「抬」到底部仪表条（top≈930）以上；
     取 24° 时它们会被仪表条盖住（实测过）。 */
  const cp = PLANE.project([0, 8 + 2 * easeOut(push)]);
  const dx = -k * (cp[0] - PLANE.plane / 2);
  const dy = -k * (cp[1] - PLANE.plane / 2);

  const idx = Math.min(N - 1, Math.max(0, Math.floor((frame - START) / STAGGER)));
  const cur = PLAN[idx];
  const regions = new Set(PLAN.slice(0, idx + 1).map((c) => c.region)).size;

  return (
    <Backdrop grid={false} bg={C.bgDeep} vignette={0.4}>
      <MapStage plane={PLANE} base={BASE} scale={scale} dx={dx} dy={dy}>
        <defs>
          {/* 底图提亮（不是压暗）：陆海对比拉出来，城市点才有底可压 */}
          <filter id="s33-map" x="0" y="0" width="100%" height="100%">
            <feComponentTransfer>
              <feFuncR type="linear" slope={1.4} intercept={0.02} />
              <feFuncG type="linear" slope={1.5} intercept={0.03} />
              <feFuncB type="linear" slope={1.66} intercept={0.04} />
            </feComponentTransfer>
          </filter>
        </defs>

        <image href={WORLD.img} {...basemapImageProps} filter="url(#s33-map)" />

        {PLAN.map((c, i) => {
          const t0 = START + i * STAGGER;
          const born = interpolate(frame, [t0, t0 + 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (born <= 0) return null;

          const rDot = px(dotPx(c.pop));
          /* 全部亮完之后的整体轻脉动：每座城市按自己的序号错开相位 */
          const breathe = frame > LAST ? 1 + 0.09 * Math.sin(((frame - LAST) / 26 - i * 0.7) * Math.PI) : 1;
          const labelP = interpolate(frame, [t0 + 6, t0 + 20], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          return (
            <g key={c.name}>
              {/* 三圈脉冲 */}
              {[0, 1, 2].map((ri) => {
                const rt = (frame - t0 - ri * RING_GAP) / RING_LIFE;
                if (rt <= 0 || rt >= 1) return null;
                return (
                  <circle
                    key={ri}
                    cx={c.p[0]}
                    cy={c.p[1]}
                    r={px(1.6 + (11 + ri * 5.5) * rt * breathe)}
                    fill="none"
                    stroke={c.color}
                    strokeOpacity={0.62 * (1 - rt) ** 1.6}
                    strokeWidth={px(1.5) * (1 - rt * 0.55)}
                  />
                );
              })}
              {/* 常亮的底晕 + 实心点 */}
              <circle cx={c.p[0]} cy={c.p[1]} r={px(11) * breathe} fill={c.color} opacity={0.16} />
              <circle cx={c.p[0]} cy={c.p[1]} r={rDot * breathe} fill={c.color} />
              <circle cx={c.p[0]} cy={c.p[1]} r={rDot * 0.42 * breathe} fill={C.ink} opacity={0.9} />

              {/* 地名（含引线），按预设方向放开 */}
              {labelP > 0 ? (
                <g opacity={easeOut(labelP)}>
                  <line
                    x1={c.p[0]}
                    y1={c.p[1] + c.dir * rDot * 1.1}
                    x2={c.p[0]}
                    y2={c.p[1] + c.dir * px(13)}
                    stroke={c.color}
                    strokeOpacity={0.55}
                    strokeWidth={px(1)}
                  />
                  <text
                    x={c.p[0]}
                    y={c.p[1] + c.dir * px(23)}
                    textAnchor="middle"
                    fontFamily={FONT}
                    fontSize={px(20)}
                    fontWeight={600}
                    fill={i === idx ? C.ink : c.color}
                    stroke={C.bgDeep}
                    strokeWidth={px(4.5)}
                    paintOrder="stroke"
                  >
                    {c.name}
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}
      </MapStage>

      <LowerThird
        n={33}
        title="世界地图 · 城市脉冲点亮"
        sub="点亮顺序按「离成都球面距离」升序 · 点径 ∝ √人口"
        color={C.teal}
      />

      {/* 右上：计数。数字压在底图上，文字带深色投影 */}
      <div style={{position: 'absolute', right: PAD, top: PAD + 6, textAlign: 'right'}}>
        <Kicker color={C.faint} style={HUD_SHADOW}>Cities Lit</Kicker>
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
          {String(idx + 1).padStart(2, '0')}
          <span style={{fontSize: 36, color: C.faint}}> / {N}</span>
        </div>
      </div>

      {/* 底部仪表条：压的是南大洋，全世界没有城市落在那里 */}
      <div style={{position: 'absolute', left: '50%', bottom: 126, transform: 'translateX(-50%)'}}>
        <Panel style={{display: 'flex', alignItems: 'center', gap: 28, padding: '16px 30px'}}>
          <div style={{minWidth: 260, flexShrink: 0}}>
            <Kicker color={cur.color}>Now Lighting</Kicker>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 4, whiteSpace: 'nowrap'}}>
              <span style={{fontSize: 40, fontWeight: 600, color: C.ink, letterSpacing: 1}}>{cur.name}</span>
              <span style={{fontFamily: MONO, fontSize: 16, color: C.faint}}>{cur.en.toUpperCase()}</span>
            </div>
            <div style={{fontSize: 18, color: C.sub, marginTop: 2, whiteSpace: 'nowrap'}}>
              {cur.country} · {cur.region}
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <div style={{flexShrink: 0}}>
            <div style={{fontSize: 16, color: C.faint, whiteSpace: 'nowrap'}}>距成都</div>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2, whiteSpace: 'nowrap'}}>
              <span style={{fontFamily: MONO, fontSize: 38, fontWeight: 700, color: cur.color, letterSpacing: -1}}>
                {fmt(cur.dist)}
              </span>
              <span style={{fontSize: 18, color: C.sub}}>km</span>
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <div style={{width: 190, flexShrink: 0}}>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8, whiteSpace: 'nowrap'}}>
              <span style={{fontSize: 16, color: C.faint}}>脉冲半径</span>
              <span style={{fontFamily: MONO, fontSize: 15, color: C.faint}}>{fmt(MAXDIST)} km 为满</span>
            </div>
            <div style={{height: 6, background: C.lineSoft, borderRadius: 3, overflow: 'hidden'}}>
              <div style={{width: `${(cur.dist / MAXDIST) * 100}%`, height: '100%', background: cur.color, borderRadius: 3}} />
            </div>
          </div>
          <div style={{width: 1, height: 72, background: C.line, flexShrink: 0}} />
          <Stat label="已点亮" value={`${idx + 1} / ${N}`} />
          <Stat label="覆盖大洲" value={`${regions} / 6`} color={C.accent} />
          <Stat label="最远城市" value={PLAN[N - 1].name} color={C.pink} />
        </Panel>
      </div>

      <SourceNote text="城市坐标 · Natural Earth（populated places 110m）｜底图 · 高德开放平台 AMap z2" />
    </Backdrop>
  );
};

export const S33_DURATION = DUR_8S;
