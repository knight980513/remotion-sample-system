/**
 * S32 · 世界地图 · 区域聚光
 *
 * 效果：整张世界地图一开始压得很暗，只隐约看得见大陆轮廓；
 *       然后一束束「聚光」按顺序在世界各地亮起——东亚、中东、欧洲、
 *       北非、南部非洲、北美、南美、大洋洲——每次亮起都把那一带的
 *       陆地、海岸线和国界照出来，并浮出地名。
 *       全部亮完后镜头缓缓推近，收在「全球节点」的整体格局上。
 *
 * 关键手法：
 *  1. 聚光用 SVG <mask>：黑色底盖住全图，再用几团「白心→透明边」的
 *     径向渐变挖洞。渐变坐标用 userSpaceOnUse 钉在墨卡托平面上，
 *     所以洞跟着地理坐标走，镜头推拉不会漂。
 *  2. 每处灯的亮度是一个纯量 h（0→1 亮起，之后回落到 0.55 让位给下一个，
 *     但保持亮着），既做遮罩强度、也做环的粗细、文字的透明度 —— 一个量驱动全部，
 *     不会出现「灯亮了标签还没到」这种不同步。
 *  3. 镜头用 centerOn(lng, lat, scale) 反解 dx/dy：先算 k 再反解，
 *     顺序反了会每帧漂移（同 S31 跟拍相机）。
 *  4. 底图是高德 z2 四宫格拼的全球墨卡托正方形，深色化走的不是反相，
 *     而是按颜色分离海陆再压暗（见 tmp/bake-world-dark.mjs）。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {WORLD, WORLD_FIT, basemapImageProps} from '../basemap';
import {easeOut} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, FONT, MONO, PAD} from '../theme';

const BASE = 940;
const PLANE = WORLD.plane;
/** 平面单位 → 千米（世界图上 1 单位 ≈ 18.9 km） */
const KM = (km: number) => km / PLANE.kmPerUnit;

/** 亮起的顺序：从东往西铺，最后收在整幅图上 */
const SPOTS = [
  {name: '东亚', sub: '东京 · 首尔 · 上海', lng: 132, lat: 33, r: KM(2100), tint: C.accent},
  {name: '中东', sub: '迪拜 · 伊斯坦布尔', lng: 50, lat: 27, r: KM(1700), tint: C.amber},
  {name: '欧洲', sub: '柏林 · 巴黎 · 伦敦', lng: 10, lat: 50, r: KM(1600), tint: C.violet},
  {name: '北非', sub: '开罗 · 卡萨布兰卡', lng: 18, lat: 27, r: KM(1800), tint: C.coral},
  {name: '南部非洲', sub: '约翰内斯堡 · 开普敦', lng: 26, lat: -22, r: KM(1700), tint: C.green},
  {name: '北美', sub: '纽约 · 芝加哥 · 多伦多', lng: -80, lat: 40, r: KM(2000), tint: C.teal},
  {name: '南美', sub: '圣保罗 · 布宜诺斯艾利斯', lng: -55, lat: -22, r: KM(2000), tint: C.pink},
  {name: '大洋洲', sub: '悉尼 · 墨尔本 · 奥克兰', lng: 148, lat: -30, r: KM(1900), tint: C.accent},
];

const START = 34;
const STAGGER = 46;
const OPEN = 30;
const COOL_AT = 40;
const COOL = 54;
const COOL_TO = 0.68;

const SPOTS_XY = SPOTS.map((s) => ({...s, p: PLANE.project([s.lng, s.lat])}));

/** 基准机位：起手稍近（可见 ~306° 经度），收尾拉到满幅（世界整幅进来）。
 *  横向只挪 8° 给一点「世界在沉下来」的感觉——横向余量窄，不能多动。 */
const CAM_A = WORLD_FIT * 1.081; // ≈2.40 → 可见经度 ±153°
const CAM_B = WORLD_FIT; // 2.22 → 可见经度 ±169°（几乎整幅）

export const S32WorldSpotlight: React.FC = () => {
  const frame = useCurrentFrame();

  const push = interpolate(frame, [START + SPOTS.length * STAGGER - 30, DUR_8S - 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const scale = CAM_A + (CAM_B - CAM_A) * easeOut(push);
  const k = stageK(PLANE, BASE, scale);

  /* 镜头：整段只做「纵向平移 + 轻微拉远」，横向几乎不动（余量不够） */
  const cx = 8 - 8 * easeOut(push);
  const cy = 44 - 24 * easeOut(push);
  const cp = PLANE.project([cx, cy]);
  const dx = -k * (cp[0] - PLANE.plane / 2);
  const dy = -k * (cp[1] - PLANE.plane / 2);

  return (
    <Backdrop grid={false} bg={C.bgDeep} vignette={0.42}>
      <MapStage plane={PLANE} base={BASE} scale={scale} dx={dx} dy={dy}>
        <defs>
          {/* 提亮滤镜：聚光处不是「少压暗」，而是把底图本身提亮一份盖回去。
              深色底图上「压暗 + 挖洞」只能让亮处回到原色，看起来是「不均匀」而不是「被照亮」；
              提亮副本才真的发光。蓝色斜率给大一点，光带冷调。 */}
          <filter id="s32-boost" x="-5%" y="-5%" width="110%" height="110%">
            <feComponentTransfer>
              <feFuncR type="linear" slope={1.85} intercept={0.04} />
              <feFuncG type="linear" slope={2.0} intercept={0.05} />
              <feFuncB type="linear" slope={2.3} intercept={0.07} />
            </feComponentTransfer>
          </filter>
          {SPOTS_XY.map((s, i) => (
            <radialGradient key={`sg${i}`} id={`s32-spot-${i}`} gradientUnits="userSpaceOnUse" cx={s.p[0]} cy={s.p[1]} r={s.r}>
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
              <stop offset="58%" stopColor="#FFFFFF" stopOpacity={0.82} />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
            </radialGradient>
          ))}
          <radialGradient id="s32-spot-hard" gradientUnits="userSpaceOnUse" cx={0} cy={0} r={1}>
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
          </radialGradient>
          <mask id="s32-spotmask" maskUnits="userSpaceOnUse" x={-400} y={-400} width={1800} height={1800}>
            <rect x={-400} y={-400} width={1800} height={1800} fill="#000000" />
            {SPOTS_XY.map((s, i) => {
              const t0 = START + i * STAGGER;
              const lit = interpolate(frame, [t0, t0 + OPEN], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              const cool = interpolate(frame, [t0 + COOL_AT, t0 + COOL_AT + COOL], [1, COOL_TO], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              const h = easeOut(lit) * cool;
              if (h <= 0.001) return null;
              return (
                <g key={`sm${i}`} opacity={h}>
                  <circle cx={s.p[0]} cy={s.p[1]} r={s.r} fill={`url(#s32-spot-${i})`} />
                </g>
              );
            })}
          </mask>
        </defs>

        {/* 底图 */}
        <image href={WORLD.img} {...basemapImageProps} />
        {/* 全图压暗：没亮的地方只留一层轮廓 */}
        <rect x={-400} y={-400} width={1800} height={1800} fill={C.bgDeep} opacity={0.58} />
        {/* 聚光处：把底图提亮一份，用遮罩只留在洞内 */}
        <image href={WORLD.img} {...basemapImageProps} filter="url(#s32-boost)" mask="url(#s32-spotmask)" />
        {/* 再补一点冷色，让「被照亮」这件事有颜色 */}
        <rect x={-400} y={-400} width={1800} height={1800} fill={C.accent} opacity={0.09} mask="url(#s32-spotmask)" />

        {/* 每处光的圈 + 地名 */}
        {SPOTS_XY.map((s, i) => {
          const t0 = START + i * STAGGER;
          const lit = interpolate(frame, [t0, t0 + OPEN], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (lit <= 0) return null;
          const e = easeOut(lit);
          const cool = interpolate(frame, [t0 + COOL_AT, t0 + COOL_AT + COOL], [1, COOL_TO], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const h = e * cool;
          // 外扩的细环：开灯瞬间从 0.55r 弹到 1.15r 再收回 1r
          const ringR = s.r * (0.55 + 0.6 * e) * (1 + 0.06 * Math.sin(Math.min(1, lit) * Math.PI));
          const labelY = s.p[1] - s.r * 0.62;
          return (
            <g key={`ring${i}`} opacity={h}>
              <circle cx={s.p[0]} cy={s.p[1]} r={ringR} fill="none" stroke={s.tint} strokeOpacity={0.22 * (1 - e) + 0.14} strokeWidth={1.6 / k} />
              <circle cx={s.p[0]} cy={s.p[1]} r={s.r * 1.0} fill="none" stroke={s.tint} strokeOpacity={0.3} strokeWidth={1.2 / k} strokeDasharray={`${6 / k} ${7 / k}`} />
              <circle cx={s.p[0]} cy={s.p[1]} r={3.4 / k} fill={s.tint} />
              <g transform={`translate(${s.p[0]} ${labelY})`} opacity={Math.min(1, h * 1.5)}>
                <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontSize={28 / k} fontWeight={600} fill={C.ink} stroke={C.bgDeep} strokeWidth={4.5 / k} paintOrder="stroke">
                  {s.name}
                </text>
                <text x={0} y={24 / k} textAnchor="middle" fontFamily={MONO} fontSize={16 / k} fill={C.sub} stroke={C.bgDeep} strokeWidth={3.5 / k} paintOrder="stroke">
                  {s.sub}
                </text>
              </g>
            </g>
          );
        })}
      </MapStage>

      <LowerThird n={32} title="世界地图 · 区域聚光" sub="高德静态地图 z2 全球底图 · 城市坐标来自 Natural Earth" color={C.accent} />

      {/* 右上：已亮区域计数。数字压在底图上，加深色投影保证可读 */}
      <div style={{position: 'absolute', right: PAD, top: PAD + 10, textAlign: 'right'}}>
        <div
          style={{
            fontFamily: MONO,
            fontSize: 20,
            letterSpacing: 2,
            color: C.faint,
            textShadow: '0 1px 9px rgba(6,11,20,0.95), 0 0 3px rgba(6,11,20,0.9)',
          }}
        >
          LIT REGIONS
        </div>
        <div style={{fontFamily: MONO, fontSize: 104, fontWeight: 700, color: C.ink, letterSpacing: -3, lineHeight: 1.06}}>
          {String(Math.min(SPOTS_XY.length, Math.max(0, Math.floor((frame - START) / STAGGER) + 1))).padStart(2, '0')}
          <span style={{fontSize: 40, color: C.faint}}> / {SPOTS_XY.length}</span>
        </div>
      </div>

      <SourceNote text="底图 · 高德开放平台 AMap（静态地图 z2，GS(2018)1709号）｜城市数据 · Natural Earth" />
    </Backdrop>
  );
};

export const S32_DURATION = DUR_8S;
