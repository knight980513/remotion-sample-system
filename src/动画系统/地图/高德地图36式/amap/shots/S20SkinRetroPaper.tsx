/**
 * S20 · 皮肤：复古纸质地图
 *
 * 效果：底图被染成旧纸的颜色，市域边界像用深褐墨水手绘上去的（线条有细微抖动），
 *       右上角一枚罗盘，左下角一条绸带标题，右下角一枚蜡封，纸上还有咖啡渍。
 *
 * 关键手法：
 *  1. 「手绘墨线」不是靠画得很随意，而是给规整的矢量线加一个
 *     feTurbulence + feDisplacementMap 置换滤镜 —— 线条被噪声推歪几个像素，
 *     立刻有了笔触感。因为这个镜头里边界不做描边生长（避免滤镜每帧重算），
 *     改成整组淡入，滤镜结果会被浏览器缓存，渲染开销很低。
 *  2. 纸纹用 feTurbulence 的 fractalNoise + saturate(0) 得到灰噪点，
 *     再以 multiply 叠上去，比贴一张纹理图更轻。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {CHENGDU} from '../data/boundaries';
import {pickLeg, TRIPS} from '../data/routes';
import {lineToPath, mainRing, ringToPath} from '../geo';
import {CITYMAP, basemapImageProps} from '../basemap';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {DUR_8S, MONO, PAD, W} from '../theme';

const PLANE = CITYMAP.plane;
const K = stageK(PLANE, 800);
const INK = '#4A3722';
const RED = '#A6321F';

const OUTLINE = ringToPath(mainRing(CHENGDU), PLANE.project);
const ROUTES = TRIPS.map((t) => lineToPath(pickLeg(t, 'driving').points, PLANE.project, 2));

/** 罗盘：8 芒星（长短芒交替） */
const star = (points: number, outer: number, inner: number) =>
  Array.from({length: points * 2}, (_, i) => {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');

const Compass: React.FC<{r: number; color: string; ring: string}> = ({r, color, ring}) => (
  <svg width={r * 3.2} height={r * 3.2} viewBox={`${-r * 1.6} ${-r * 1.6} ${r * 3.2} ${r * 3.2}`}>
    <circle r={r * 1.3} fill="none" stroke={ring} strokeWidth={r * 0.05} />
    <circle r={r * 1.12} fill="none" stroke={ring} strokeWidth={r * 0.02} />
    <polygon points={star(4, r * 0.62, r * 0.16)} transform="rotate(45)" fill={ring} opacity="0.55" />
    <polygon points={star(4, r, r * 0.26)} fill={color} opacity="0.92" />
    <circle r={r * 0.12} fill={ring} />
  </svg>
);

export const S20SkinRetroPaper: React.FC = () => {
  const frame = useCurrentFrame();

  const paperIn = interpolate(frame, [0, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const mapIn = interpolate(frame, [26, 108], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const inkIn = interpolate(frame, [96, 188], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const routeIn = interpolate(frame, [186, 250], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const compassIn = interpolate(frame, [212, 274], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bannerIn = interpolate(frame, [236, 296], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const sealRaw = interpolate(frame, [288, 330], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const textIn = interpolate(frame, [320, 380], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop bg="#E8DFC8" grid={false} vignette={0} gridId="s20">
      {/* 纸纹 */}
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: paperIn}}>
        <defs>
          <filter id="s20grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <filter id="s20rough">
            <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="s20stain">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <rect width="1920" height="1080" filter="url(#s20grain)" opacity="0.16" style={{mixBlendMode: 'multiply'}} />
        {/* 咖啡渍 */}
        <g filter="url(#s20stain)" opacity={0.14 * paperIn}>
          <ellipse cx="1612" cy="836" rx="86" ry="78" fill="none" stroke="#8A5C2E" strokeWidth="16" />
          <ellipse cx="1652" cy="806" rx="44" ry="40" fill="none" stroke="#8A5C2E" strokeWidth="8" />
        </g>
      </svg>

      <MapStage plane={PLANE} base={800} dy={44}>
        <defs>
          <filter id="s20rough">
            <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        {/* 底图：染成旧纸色 */}
        <image
          {...basemapImageProps}
          href={CITYMAP.img}
          opacity={0.5 * mapIn}
          style={{filter: 'sepia(0.72) saturate(0.7) contrast(1.02) brightness(1.06)', mixBlendMode: 'multiply'}}
        />

        {/* 墨线边界（带置换滤镜，手绘感） */}
        <g filter="url(#s20rough)" opacity={inkIn}>
          <path d={OUTLINE} fill={INK} fillOpacity={0.06} />
          <path d={OUTLINE} fill="none" stroke={INK} strokeOpacity={0.28} strokeWidth={7 / K} strokeLinejoin="round" />
          <path d={OUTLINE} fill="none" stroke={INK} strokeWidth={2.6 / K} strokeLinejoin="round" />
        </g>

        {/* 旅行路线：红色虚线（真实驾车路径） */}
        {ROUTES.map((d, i) => (
          <g key={i} opacity={routeIn}>
            <path d={d} fill="none" stroke={RED} strokeOpacity={0.28} strokeWidth={6 / K} strokeLinecap="round" />
            <path d={d} fill="none" stroke={RED} strokeWidth={2.4 / K} strokeLinecap="round" strokeDasharray={`${20 / K} ${13 / K}`} />
          </g>
        ))}
      </MapStage>

      {/* 罗盘 */}
      <div
        style={{
          position: 'absolute',
          right: PAD + 40,
          top: PAD + 40,
          opacity: compassIn,
          transform: `rotate(${(1 - compassIn) * -80}deg) scale(${0.7 + 0.3 * compassIn})`,
        }}
      >
        <Compass r={78} color="#6B4A2A" ring="rgba(74,55,34,0.55)" />
      </div>

      <LowerThird n={20} title="皮肤 · 复古纸质" sub="旧纸 + 墨线 + 罗盘 · 底图为高德静态地图 API" color={RED} />

      {/* 绸带标题 */}
      <div
        style={{
          position: 'absolute',
          left: PAD - 20,
          bottom: PAD + 6,
          opacity: bannerIn,
          transform: `translateY(${(1 - bannerIn) * 26}px)`,
        }}
      >
        <div
          style={{
            background: RED,
            color: '#F5EEDC',
            padding: '14px 34px',
            fontSize: 40,
            fontWeight: 600,
            letterSpacing: 10,
            fontFamily: '"Noto Serif SC","SimSun",serif',
            clipPath: 'polygon(18px 0, 100% 0, calc(100% - 18px) 50%, 100% 100%, 18px 100%, 0 50%)',
          }}
        >
          成 都 市 域 图
        </div>
        <div style={{fontSize: 21, color: 'rgba(74,55,34,0.8)', marginTop: 14, letterSpacing: 2, fontFamily: '"Noto Serif SC",serif'}}>
          天府之国 · 面积 {CHENGDU.areaKm2.toLocaleString('en-US')} 平方公里 · 辖 {CHENGDU.rings.length > 0 ? 20 : 20} 区县
        </div>
      </div>

      {/* 蜡封 */}
      <div
        style={{
          position: 'absolute',
          right: PAD + 30,
          bottom: PAD + 10,
          opacity: Math.min(1, sealRaw * 1.6),
          transform: `scale(${1.7 - 0.7 * sealRaw}) rotate(${(1 - sealRaw) * 22}deg)`,
        }}
      >
        <svg width={168} height={168} viewBox="0 0 168 168">
          <circle cx="84" cy="84" r="76" fill={RED} opacity="0.9" />
          <circle cx="84" cy="84" r="66" fill="none" stroke="#F5EEDC" strokeOpacity="0.7" strokeWidth="2.5" strokeDasharray="6 5" />
          <circle cx="84" cy="84" r="50" fill="none" stroke="#F5EEDC" strokeOpacity="0.5" strokeWidth="1.6" />
          <text x="84" y="90" textAnchor="middle" fontSize="34" fontWeight="700" fill="#F5EEDC" opacity="0.94" fontFamily='"Noto Serif SC",serif'>
            蓉
          </text>
        </svg>
      </div>

      {/* 手写注记 */}
      <div
        style={{
          position: 'absolute',
          right: PAD + 220,
          bottom: PAD + 40,
          textAlign: 'right',
          opacity: textIn,
          transform: `translateX(${(1 - textIn) * 20}px)`,
        }}
      >
        {['中心：天府广场 104.07°E 30.66°N', '路网取自高德路径规划实测结果', '边界取自高德行政区划查询'].map((s) => (
          <div
            key={s}
            style={{
              fontSize: 22,
              color: 'rgba(74,55,34,0.85)',
              lineHeight: 2,
              fontFamily: '"Noto Serif SC","KaiTi",serif',
            }}
          >
            {s}
          </div>
        ))}
        <div style={{fontFamily: MONO, fontSize: 17, color: 'rgba(74,55,34,0.5)', marginTop: 12}}>
          底图 {CITYMAP.widthKm.toFixed(0)} × {CITYMAP.heightKm.toFixed(0)} km
        </div>
      </div>

      <SourceNote color="rgba(74,55,34,0.5)" />
    </Backdrop>
  );
};

export const S20_DURATION = DUR_8S;
void W;
