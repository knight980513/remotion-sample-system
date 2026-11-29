import React, {useMemo} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {preloadImage} from '@remotion/preload';
import {clamp01, lerp, ss, nz, snz, backOut} from '../repl/kit';
import {FontInjector, F_PIXEL, SubW, Wm, LimeIcon, type LimeIconName, type SubEntry} from './kit2';
import {CHINA_PROV, CHINA_DASH} from './repl2-china-data';
import {CHINA_SQ} from './repl2-china-mask';

/* 首帧即开始并行拉取大资源，避免 <Img> 等进入时间线才加载导致的画面延迟 */
preloadImage(staticFile('repl2/china-flat.png'));
preloadImage(staticFile('repl2/earth-night.jpg'));

/* 强调某省：把省名加入 HIGHLIGHT_PROV（如 ['西藏自治区', '台湾省']），
 * 该省即以 HOT_COLOR 覆盖绘制；为空时零开销、画面不变 */
const HIGHLIGHT_PROV: string[] = [];
const HOT_COLOR = '#d9482f';
const DASH_COLOR = '#f2ecdc'; // 十段线（浅色，与深海底区分）

/* ============================================================
   Repl2S5 — 复刻：发电站数据大片（中国地图 · 伪透视俯视）
   · 底图：中国 34 省级 + 十段线真矢量（repl2-china-data.ts，台湾/
     钓鱼岛/赤尾屿/南海岛礁齐全），沿 Y 切 10 条带按远近压缩拼出俯视感；
     相机只做 2D 平移/推拉/侧倾（光栅层全缓存，60fps）
   · 镜头：场站间弧线过渡时拉高见远方，落位后缓慢推进——事件之间静止
   · 场站白色小图标立于地图上，荧光绿线框锥形连线（地面）
     连接立牌式信息板（背景巨字水印 + 荧绿图标/大数字逐个弹入）
   · 中国发电站粒子图（china svg 蒙版）开场级联展开，拉远时回归
   · 结尾镜头拉远展平 → 1/3 饼图扫出 → 巨型数字砸入 → 夜光地图收尾
   ============================================================ */

export const REPL2_S5_DURATION = 3960;

/* 中国投影：等距圆柱 63px/度（与旧世界舞台同宽，相机 zoom 档位不用改），
 * 经 72–137° / 纬 3–56°（南到曾母暗沙以南，北到漠河以北），形状不变形 */
const PXD = 63;
const LON0 = 72;
const LAT_TOP2 = 56;
const MAP_W = 4095;
const MAP_H = 3339;
const mx = (lon: number) => (lon - LON0) * PXD;
const my = (lat: number) => (LAT_TOP2 - lat) * PXD;

/* ---------- 伪透视（2D 条带）：真 3D 透视（preserve-3d + rotateX）在 Studio 里
 * 飞行即掉帧——4096 宽矢量逐帧重栅格，无解。改为沿 Y 切 10 条带，每带按远近
 * 拼出俯视感（顶部远压缩 0.5 → 底部近 1.0，整体接近中国真实轮廓比例）；
 * 相机只做 2D 平移/缩放/侧倾，
 * 光栅层全缓存。锚点/信息板/粒子/高亮一律走 yMap() 换算。 ---------- */
const BAND_N = 10;
const C_TOP = 0.5;
const C_BOT = 1.0;
const BAND_FH = MAP_H / BAND_N;
const bandC = (i: number): number => C_TOP + ((C_BOT - C_TOP) * (i + 0.5)) / BAND_N;
const BAND_SY: number[] = (() => {
  const arr: number[] = [0];
  for (let i = 0; i < BAND_N; i++) arr.push(arr[i] + BAND_FH * bandC(i));
  return arr;
})();
const MAP_SH = BAND_SY[BAND_N]; // 压缩后地图总高度（约 895）
const yMap = (y: number): number => {
  const i = Math.max(0, Math.min(BAND_N - 1, Math.floor(y / BAND_FH)));
  return BAND_SY[i] + (y - i * BAND_FH) * bandC(i);
};

/* ---------- 场站数据 ---------- */
type Stat = {icon: LimeIconName; value: string; unit?: string; label: string; at: number};
type Station = {
  lat: number;
  lon: number;
  name: string;
  header: string;
  title: string;
  wm: string;
  anchor: 'coal' | 'nuke' | 'dam' | 'canyon' | 'solar' | 'wind';
  smoke: number;
  arrive: number;
  panelAt: number;
  fadeAt: number;
  stats: Stat[];
};

const ST: Station[] = [
  {
    lat: 29.9, lon: 121.85, name: '北仑', header: '世界第一火电', title: '北仑发电厂', wm: '火电', anchor: 'coal', smoke: 3,
    arrive: 264, panelAt: 286, fadeAt: 612,
    stats: [
      {icon: 'bolt', value: '734', unit: '万千瓦', label: '总装机容量', at: 408},
      {icon: 'home', value: '200', unit: '万', label: '可供家庭数量', at: 576},
    ],
  },
  {
    lat: 36.97, lon: 122.43, name: '石岛湾', header: '世界首个四代核电站', title: '石岛湾核电站', wm: '核电', anchor: 'nuke', smoke: 1,
    arrive: 720, panelAt: 744, fadeAt: 1170,
    stats: [
      {icon: 'nuke', value: '固有安全', label: '不会熔毁', at: 870},
      {icon: 'shield', value: '安全级别', label: '领先国际', at: 1050},
    ],
  },
  {
    lat: 30.83, lon: 111.0, name: '三峡', header: '世界第一水电', title: '三峡水力发电站', wm: '水电', anchor: 'dam', smoke: 0,
    arrive: 1290, panelAt: 1314, fadeAt: 1572,
    stats: [
      {icon: 'dam', value: '世界最大', label: '水利枢纽', at: 1404},
      {icon: 'year', value: '1000', unit: '亿度', label: '年发电量', at: 1440},
    ],
  },
  {
    lat: 29.3, lon: 95.3, name: '雅江', header: '多项世界第一水电', title: '雅鲁藏布江下游水电站', wm: '水电', anchor: 'canyon', smoke: 0,
    arrive: 1668, panelAt: 1692, fadeAt: 1938,
    stats: [
      {icon: 'yuan', value: '1.2', unit: '万亿', label: '总投资', at: 1758},
      {icon: 'crane', value: '人类历史上', label: '最大基建工程', at: 1836},
    ],
  },
  {
    lat: 36.0, lon: 100.6, name: '塔拉滩', header: '世界第一光电', title: '塔拉滩光伏园区', wm: '光电', anchor: 'solar', smoke: 0,
    arrive: 2022, panelAt: 2046, fadeAt: 2430,
    stats: [
      {icon: 'solar', value: '1000', unit: '万块', label: '光伏板', at: 2142},
      {icon: 'area', value: '609', label: '平方公里', at: 2268},
    ],
  },
  {
    lat: 40.5, lon: 95.8, name: '酒泉', header: '世界第一风电', title: '酒泉风电基地', wm: '风电', anchor: 'wind', smoke: 0,
    arrive: 2514, panelAt: 2538, fadeAt: 2934,
    stats: [{icon: 'wind', value: '世界第一个', label: '千万千瓦级风电基地', at: 2616}],
  },
];

const stP = (i: number): [number, number] => [mx(ST[i].lon), my(ST[i].lat)];
const midP = (i: number, j: number): [number, number] => {
  const a = stP(i);
  const b = stP(j);
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
};
const CHINA_P: [number, number] = [mx(104), my(34)];

/* ---------- 相机关键帧（目标地图点 / 缩放 / 倾角） ---------- */
type CamKey = {f: number; p: [number, number]; z: number; t: number};
const CK: CamKey[] = [
  {f: 0, p: CHINA_P, z: 0.8, t: 58},
  {f: 180, p: CHINA_P, z: 1.02, t: 58},
  {f: 264, p: stP(0), z: 1.16, t: 58},
  {f: 612, p: stP(0), z: 1.12, t: 58},
  {f: 666, p: midP(0, 1), z: 0.6, t: 58},
  {f: 720, p: stP(1), z: 1.16, t: 58},
  {f: 1170, p: stP(1), z: 1.12, t: 58},
  {f: 1230, p: midP(1, 2), z: 0.58, t: 58},
  {f: 1290, p: stP(2), z: 1.16, t: 58},
  {f: 1572, p: stP(2), z: 1.12, t: 58},
  {f: 1620, p: midP(2, 3), z: 0.58, t: 58},
  {f: 1668, p: stP(3), z: 1.16, t: 58},
  {f: 1938, p: stP(3), z: 1.12, t: 58},
  {f: 1980, p: midP(3, 4), z: 0.58, t: 58},
  {f: 2022, p: stP(4), z: 1.16, t: 58},
  {f: 2430, p: stP(4), z: 1.12, t: 58},
  {f: 2472, p: midP(4, 5), z: 0.6, t: 58},
  {f: 2514, p: stP(5), z: 1.16, t: 58},
  {f: 2934, p: stP(5), z: 1.12, t: 58},
  {f: 3060, p: CHINA_P, z: 0.52, t: 54},
  {f: 3180, p: CHINA_P, z: 0.46, t: 48},
  {f: 3390, p: CHINA_P, z: 0.5, t: 14},
  {f: 3960, p: CHINA_P, z: 0.53, t: 14},
];

/* 屏幕锚定目标点（场站锚点落在画面左下 1/3 处，信息板向右上展开） */
const TX = 600;
const TY = 655;

const camAt = (f: number): {panX: number; panY: number; zoom: number} => {
  let k0 = CK[0];
  let k1 = CK[CK.length - 1];
  for (let i = 0; i < CK.length - 1; i++) {
    if (f >= CK[i].f && f <= CK[i + 1].f) {
      k0 = CK[i];
      k1 = CK[i + 1];
      break;
    }
  }
  const e = ss(clamp01((f - k0.f) / Math.max(1, k1.f - k0.f)));
  const p: [number, number] = [lerp(k0.p[0], k1.p[0], e), lerp(k0.p[1], k1.p[1], e)];
  const zoom = lerp(k0.z, k1.z, e);

  /* 目标地图点 → 压缩坐标系；锚定其落在屏幕 (TX,TY) 求相机平移（左上角原点公式）。
   * 注意：无侧倾、无抖动——地图角度全程固定，只有相机平移/推拉；
   * 横滚 banking 已删除（飞行中左右摇晃的来源）。 */
  const sx = p[0];
  const sy = yMap(p[1]);
  const dx = (TX - 960) / zoom;
  const dy = (TY - 540) / zoom;

  return {
    /* 事件之间相机完全静止（说明文档原则①）：禁止常驻抖动/漂移，
       静止段 transform 不变，浏览器可缓存光栅层，预览/渲染才跑得动 */
    panX: sx - dx,
    panY: sy - dy,
    zoom,
  };
};

/* ---------- 中国地图底图（34 省 + 十段线，SVG 内联）
 * 性能设计（必读）：
 * ① 路径只在 <defs> 里挂载一次（LandDefs 经 React.memo + hotKey 包裹，
 *    除非高亮名单变化，否则逐帧不碰 DOM）；
 * ② 10 条带各用 <use> 引用同一份路径 + viewBox 切片——DOM 只有一份，
 *    每带光栅一次即缓存；相机是纯 2D 变换，只做纹理合成；
 * ③ 逐帧变化的只有 fill / stroke-width 属性（纯属性更新）；
 * ④ 条带向下多切 2px 叠放，同源像素覆盖，接缝不可见。
 * 注意：3D 透视舞台里 <img> 实测不绘制、CSS filter 禁用——本文件一律不用。 ---------- */
const LandDefs: React.FC<{hotKey: string}> = React.memo(() => (
  <svg width={0} height={0} style={{position: 'absolute'}} aria-hidden="true">
    <defs>
      <g id="s5land" dangerouslySetInnerHTML={{__html: CHINA_PROV.map((p) => `<path d="${p.d}" />`).join(' ')}} />
      <g id="s5dash" dangerouslySetInnerHTML={{__html: CHINA_DASH}} />
      <g
        id="s5hot"
        dangerouslySetInnerHTML={{
          __html: CHINA_PROV.filter((p) => HIGHLIGHT_PROV.includes(p.name))
            .map((p) => `<path d="${p.d}" />`)
            .join(' '),
        }}
      />
    </defs>
  </svg>
));
LandDefs.displayName = 'LandDefs';

const LAND_RGB: [number, number, number] = [204, 215, 189]; // #ccd7bd
const landFill = (b: number): string =>
  `rgb(${Math.round(LAND_RGB[0] * b)},${Math.round(LAND_RGB[1] * b)},${Math.round(LAND_RGB[2] * b)})`;

/* 条带地图 + 经纬网（div 实现，全部静态属性，静止段零 DOM 写） */
const MapBands: React.FC<{fill: string; strokeW: number}> = ({fill, strokeW}) => (
  <div style={{position: 'absolute', left: 0, top: 0, width: MAP_W, height: MAP_SH}}>
    {Array.from({length: BAND_N}, (_, i) => {
      const y0 = i * BAND_FH;
      const last = i === BAND_N - 1;
      const sliceH = last ? BAND_FH : BAND_FH + 2;
      const dh = BAND_SY[i + 1] - BAND_SY[i] + (last ? 0 : 2 * bandC(i));
      return (
        <svg
          key={i}
          width={MAP_W}
          height={dh}
          viewBox={`0 ${y0} ${MAP_W} ${sliceH}`}
          preserveAspectRatio="none"
          style={{position: 'absolute', left: 0, top: BAND_SY[i], pointerEvents: 'none'}}
        >
          <g fill={fill} stroke="rgba(46,88,138,0.9)" strokeWidth={strokeW} strokeLinejoin="round">
            <use href="#s5land" />
          </g>
          <g fill={DASH_COLOR}>
            <use href="#s5dash" />
          </g>
          <g fill={HOT_COLOR}>
            <use href="#s5hot" />
          </g>
        </svg>
      );
    })}
    {Array.from({length: 6}, (_, k) => 80 + k * 10).map((lon) => (
      <div
        key={`ln${lon}`}
        style={{position: 'absolute', left: mx(lon), top: 0, width: 1.5, height: MAP_SH, backgroundColor: 'rgba(255,255,255,0.07)'}}
      />
    ))}
    {Array.from({length: 5}, (_, k) => 10 + k * 10).map((lat) => (
      <div
        key={`lt${lat}`}
        style={{position: 'absolute', left: 0, top: yMap(my(lat)), width: MAP_W, height: 1.5, backgroundColor: 'rgba(255,255,255,0.07)'}}
      />
    ))}
  </div>
);

/* ---------- 地区高亮（在地图平面上按经纬度盖色块 + 光环，轻量 div 实现）
 * 用法：在 HOTS 里加一条，如 {lon: 104, lat: 34, r: 260, color: 'rgba(198,242,30,0.28)', at: 0, out: 99999}
 * 就会在对应地区盖高亮色并带呼吸光环；at/out 控制出现/消失帧。 ---------- */
type Hot = {lon: number; lat: number; r: number; color: string; at: number; out: number};
const HOTS: Hot[] = [];

const HotLayer: React.FC<{f: number}> = ({f}) => {
  if (HOTS.length === 0) return null;
  return (
    <>
      {HOTS.map((h, i) => {
        if (f < h.at || f > h.out) return null;
        const pin = ss((f - h.at) / 18);
        const pulse = 0.75 + Math.abs(snz(f / 30, i * 13)) * 0.25;
        return (
          <div
            key={`hot-${i}`}
            style={{
              position: 'absolute',
              left: mx(h.lon),
              top: yMap(my(h.lat)),
              width: h.r * 2,
              height: h.r * 2,
              transform: 'translate(-50%,-50%)',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${h.color} 0%, transparent 70%)`,
              boxShadow: `0 0 60px ${h.color}`,
              opacity: pin * pulse,
              pointerEvents: 'none',
            }}
          />
        );
      })}
    </>
  );
};
/* ---------- 场站锚点小图标 ---------- */
const AnchorIcon: React.FC<{type: Station['anchor']}> = ({type}) => {
  const glyph: Record<Station['anchor'], React.ReactNode> = {
    coal: (
      <>
        <rect x="6" y="34" width="72" height="28" rx="3" fill="#eef4f8" />
        {[14, 34, 54].map((x) => (
          <rect key={x} x={x} y="8" width="9" height="28" rx="3" fill="#dbe6ee" />
        ))}
        <rect x="10" y="42" width="12" height="9" fill="#3f78c2" />
        <rect x="30" y="42" width="12" height="9" fill="#3f78c2" />
        <rect x="50" y="42" width="12" height="9" fill="#3f78c2" />
      </>
    ),
    nuke: (
      <>
        <path d="M 12 62 L 12 34 Q 26 12 40 34 L 40 62 Z" fill="#eef4f8" />
        <path d="M 44 62 L 44 40 Q 56 24 68 40 L 68 62 Z" fill="#dbe6ee" />
        <rect x="8" y="58" width="64" height="7" rx="2" fill="#c9d8e4" />
      </>
    ),
    dam: (
      <>
        <path d="M 8 62 L 20 20 L 30 20 L 22 62 Z" fill="#eef4f8" />
        <path d="M 30 62 Q 48 52 76 56 L 76 62 Z" fill="#7fb2e0" />
        <path d="M 30 20 L 76 30 L 76 40 Q 50 36 30 40 Z" fill="#dbe6ee" />
      </>
    ),
    canyon: (
      <>
        <path d="M 4 14 Q 24 26 30 62 L 20 62 Q 14 32 4 22 Z" fill="#d9cdb8" />
        <path d="M 80 14 Q 60 26 54 62 L 64 62 Q 70 32 80 22 Z" fill="#d9cdb8" />
        <path d="M 28 40 L 56 40 L 52 62 L 32 62 Z" fill="#eef4f8" />
        <path d="M 30 46 L 54 46" stroke="#7fb2e0" strokeWidth="4" />
      </>
    ),
    solar: (
      <>
        <path d="M 8 44 L 30 30 L 72 30 L 56 46 Z" fill="#1d3f7e" stroke="#eef4f8" strokeWidth="2.5" />
        <path d="M 30 30 L 34 44 M 44 30 L 48 44 M 20 37 L 64 37" stroke="#9fc2ea" strokeWidth="2" />
        <rect x="28" y="46" width="6" height="12" fill="#eef4f8" />
        <rect x="20" y="56" width="24" height="4" fill="#eef4f8" />
      </>
    ),
    wind: (
      <>
        {[
          [18, 26],
          [44, 12],
          [68, 30],
        ].map(([x, y], i) => (
          <g key={i}>
            <rect x={x - 1.5} y={y} width="3" height={58 - y} fill="#eef4f8" />
            <path d={`M ${x} ${y} l -12 6 l 12 3 z`} fill="#f6fafc" />
            <path d={`M ${x} ${y} l 12 6 l -12 3 z`} fill="#e2ecf2" />
            <circle cx={x} cy={y} r="3" fill="#fff" />
          </g>
        ))}
      </>
    ),
  };
  return (
    <svg width={84} height={64} viewBox="0 0 84 64" style={{filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.65))'}}>
      {glyph[type]}
    </svg>
  );
};

/* ---------- 烟雾 ---------- */
const Smoke: React.FC<{n: number; f: number}> = ({n, f}) => (
  <>
    {Array.from({length: n * 2}, (_, i) => {
      const cyc = (f * 0.022 + i * 0.16) % 1;
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: 30 + (i % n) * 16 - cyc * 46,
            top: -10 - cyc * 88,
            width: 20 + cyc * 34,
            height: 20 + cyc * 34,
            borderRadius: '50%',
            backgroundColor: `rgba(238,244,250,${0.5 * (1 - cyc)})`,
            filter: 'blur(4px)',
          }}
        />
      );
    })}
  </>
);

/* ---------- 中国粒子图（地图平面上的点阵，蒙版级联展开）
 * 蒙版用文档内 <mask id="s5chinamask">（ChinaMask，下方定义），直接复用
 * #s5land 省界、与舞台同一坐标系——严丝合缝。
 * 注意：不要用 public/china-with-taiwan.svg 做蒙版，该文件中国只占画布
 * 一小角（x563-700/800）且带坏字节，永远对不齐。 ---------- */
const DOT_BX = mx(73);
const DOT_BY = yMap(my(54));
const DOT_BW = mx(135.5) - mx(73);
const DOT_BH = yMap(my(17.5)) - yMap(my(54));

/* 蒙版定义：省界已在构建期压好（CHINA_SQ），与点阵盒子同坐标系，
 * 挂载一次，常驻（memo，无 props 则永不更新） */
const ChinaMask: React.FC = React.memo(() => (
  <svg width={0} height={0} style={{position: 'absolute'}} aria-hidden="true">
    <defs>
      <mask id="s5chinamask" maskUnits="userSpaceOnUse" x="0" y="0" width={DOT_BW} height={DOT_BH}>
        <g transform={`translate(${-DOT_BX},${-DOT_BY})`} fill="#fff">
          <g dangerouslySetInnerHTML={{__html: CHINA_SQ}} />
        </g>
      </mask>
    </defs>
  </svg>
));
ChinaMask.displayName = 'ChinaMask';

const CHINA_MASK_URL = 'url(#s5chinamask)';
const ChinaDots: React.FC<{reveal: number; opacity: number}> = ({reveal, opacity}) => {
  /* 透明度为 0 时直接卸载：否则隐形图层每帧仍因 backgroundPosition 变化而重绘 */
  if (opacity <= 0.01) return null;
  const p = ss(reveal);
  const bx = DOT_BX;
  const by = DOT_BY;
  const bw = DOT_BW;
  const bh = DOT_BH;
  return (
    <div
      style={{
        position: 'absolute',
        left: bx,
        top: by,
        width: bw,
        height: bh,
        opacity,
        transform: `scale(${lerp(0.94, 1, p)})`,
        transformOrigin: '52% 55%',
        maskImage: `radial-gradient(circle at 52% 55%, black ${p * 135}%, transparent ${p * 135 + 8}%)`,
        WebkitMaskImage: `radial-gradient(circle at 52% 55%, black ${p * 135}%, transparent ${p * 135 + 8}%)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(circle, rgba(223,246,236,0.95) 4.2px, transparent 6.2px)',
          backgroundSize: '24px 24px',
          maskImage: CHINA_MASK_URL,
          WebkitMaskImage: CHINA_MASK_URL,
          maskSize: '100% 100%',
          WebkitMaskSize: '100% 100%',
          opacity: 0.9,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.9) 3.2px, transparent 5px)',
          backgroundSize: '34px 34px',
          maskImage: CHINA_MASK_URL,
          WebkitMaskImage: CHINA_MASK_URL,
          maskSize: '100% 100%',
          WebkitMaskSize: '100% 100%',
          opacity: 0.5,
        }}
      />
    </div>
  );
};

/* ---------- 信息板（立在地图上的立牌，压缩坐标系） ---------- */
const PANEL_W = 560;
const PANEL_H = 600;
const Billboard: React.FC<{st: Station; f: number}> = ({st, f}) => {
  const inP = ss((f - st.panelAt) / 24);
  const outP = ss((f - st.fadeAt) / 16);
  const op = inP * (1 - outP);
  if (op <= 0.01) return null;
  const ax = mx(st.lon);
  const ay = yMap(my(st.lat));
  const isText = (s: Stat) => !s.unit && s.value.length > 3;
  const corners: [number, number][] = [
    [ax + 66, ay - 40],
    [ax + 66 + PANEL_W, ay - 40],
    [ax + 66 + PANEL_W, ay + 26],
    [ax + 66, ay + 26],
  ];
  return (
    <>
      {/* 地面锥形连线（压缩坐标系，随地图走） */}
      <svg
        width={MAP_W}
        height={MAP_SH}
        viewBox={`0 0 ${MAP_W} ${MAP_SH}`}
        style={{position: 'absolute', left: 0, top: 0, opacity: op, pointerEvents: 'none'}}
      >
        {corners.map(([cx2, cy2], i) => {
          const p = ss(clamp01((f - st.panelAt + 10 - i * 4) / 14));
          return (
            <line
              key={i}
              x1={ax}
              y1={ay}
              x2={cx2}
              y2={cy2}
              stroke="rgba(206,240,80,0.7)"
              strokeWidth={2.2}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - p}
            />
          );
        })}
        <rect
          x={ax - 56}
          y={ay - 62}
          width={118}
          height={86}
          fill="none"
          stroke="rgba(206,240,80,0.8)"
          strokeWidth={2.2}
          opacity={ss((f - st.arrive) / 14)}
        />
      </svg>
      {/* 立牌 */}
      <div
        style={{
          position: 'absolute',
          left: ax + 66,
          top: ay - PANEL_H + 100,
          width: PANEL_W,
          height: PANEL_H,
          transformOrigin: '0% 100%',
          /* 轻微透视：上缘后仰 + 左转一点，纯静态（不随帧变，无性能/运动成本） */
          transform: `perspective(1200px) rotateX(6deg) rotateY(-7deg) rotateZ(-4deg)`,
          opacity: op,
          clipPath: `inset(0 ${(1 - inP) * 100}% 0 0)`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(7,10,15,0.8)',
            border: '2px solid rgba(206,240,80,0.4)',
            boxShadow: '0 30px 90px rgba(0,0,0,0.55), inset 0 0 110px rgba(10,25,45,0.4)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              right: -30,
              bottom: -100,
              fontFamily: F_PIXEL,
              fontSize: 330,
              color: 'rgba(190,200,212,0.09)',
              letterSpacing: 12,
              whiteSpace: 'nowrap',
              opacity: ss((f - st.panelAt - 8) / 24),
            }}
          >
            {st.wm}
          </div>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 40,
              textAlign: 'center',
              fontFamily: F_PIXEL,
              fontSize: 30,
              color: '#e6ebe8',
              letterSpacing: 9,
              clipPath: `inset(0 ${(1 - ss((f - st.panelAt + 6) / 16)) * 100}% 0 0)`,
            }}
          >
            {st.header}
          </div>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 90,
              textAlign: 'center',
              fontFamily: F_PIXEL,
              fontSize: 58,
              color: '#f5f7f3',
              letterSpacing: 5,
              textShadow: '0 4px 16px rgba(0,0,0,0.85)',
              clipPath: `inset(0 ${(1 - ss((f - st.panelAt + 14) / 18)) * 100}% 0 0)`,
            }}
          >
            —— {st.title} ——
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 226, display: 'flex', justifyContent: 'center', gap: 78}}>
            {st.stats.map((s, i) => {
              const p = backOut(clamp01((f - s.at) / 20), 1.8);
              if (p <= 0) return null;
              return (
                <div
                  key={i}
                  style={{
                    textAlign: 'center',
                    opacity: clamp01((f - s.at) / 6),
                    transform: `scale(${lerp(0.2, 1, p)}) translateY(${lerp(30, 0, p)}px)`,
                  }}
                >
                  <div style={{display: 'flex', justifyContent: 'center'}}>
                    <LimeIcon name={s.icon} size={isText(s) ? 104 : 92} />
                  </div>
                  {isText(s) ? (
                    <>
                      <div style={{fontFamily: F_PIXEL, fontSize: 54, color: '#c6f21e', letterSpacing: 4, marginTop: 8, textShadow: '0 0 20px rgba(198,242,30,0.4)'}}>
                        {s.value}
                      </div>
                      <div style={{fontFamily: F_PIXEL, fontSize: 44, color: '#c6f21e', letterSpacing: 4, marginTop: 4}}>{s.label}</div>
                    </>
                  ) : (
                    <>
                      <div style={{marginTop: 6, display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 8}}>
                        <span style={{fontFamily: F_PIXEL, fontSize: 114, lineHeight: 1, color: '#c6f21e', textShadow: '0 0 30px rgba(198,242,30,0.45), 4px 6px 0 rgba(8,10,2,0.7)'}}>
                          {s.value}
                        </span>
                        <span style={{fontFamily: F_PIXEL, fontSize: 36, color: '#c6f21e'}}>{s.unit}</span>
                      </div>
                      <div style={{fontFamily: F_PIXEL, fontSize: 30, color: '#c6f21e', letterSpacing: 5, marginTop: 8}}>{s.label}</div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};

/* ---------- 主组合 ---------- */
export const Repl2S5: React.FC = () => {
  const f = useCurrentFrame();
  const cam = useMemo(() => camAt(f), [f]);

  const brightness = lerp(0.55, 1, ss((f - 150) / 55));
  const dotsReveal = (f - 26) / 170;
  const dotsOpacity = Math.max(1 - ss((f - 190) / 44), ss((f - 2960) / 90));
  const stageFade = 1 - ss((f - 3760) / 200);
  const nightIn = ss((f - 3708) / 46);
  const flatIn = ss((f - 3210) / 64);
  const ringP = ss((f - 3348) / 46);
  const wedgeP = ss((f - 3378) / 80);
  const wedge = 'M 960 600 L 960 358 A 620 235 0 0 1 1497 735 Z';
  const chars = '1,000,000,000,000'.split('');
  const endFade = f > REPL2_S5_DURATION - 12 ? (f - (REPL2_S5_DURATION - 12)) / 12 : 0;

  const SUBS: SubEntry[] = [
    [6, 86, '地图上的这些小点'],
    [96, 238, '约两万五千个'],
    [228, 352, '火电世界第一的北仑发电厂在这里'],
    [366, 528, '它的总装机容量高达734万千瓦'],
    [540, 606, '一个电厂就可供200万个家庭'],
    [618, 700, '世界第一个第四代核电站石岛湾'],
    [804, 996, '在这里它被称为"不会熔毁的反应堆"'],
    [1044, 1164, '安全级别领先国际'],
    [1188, 1284, '现任世界第一'],
    [1332, 1476, '它不仅是世界最大的水利枢纽'],
    [1494, 1590, '并且年发电量能超1000亿度'],
    [1614, 1734, '而总投资1.2万亿的雅江在这里'],
    [1812, 1920, '它是人类历史上最大的基建工程'],
    [1914, 1980, '光电'],
    [1992, 2130, '世界第一的塔拉滩光伏园区在这里'],
    [2148, 2268, '它总共铺设了超过1000万块光伏板'],
    [2280, 2412, '总面积居然有609平方公里'],
    [2460, 2574, '世界第一的酒泉风电基地在这里'],
    [2628, 2724, '它号称"陆上三峡"'],
    [2736, 2934, '是世界上第一个千万千瓦级风电基地'],
    [2982, 3108, '和其他上万个电站一起'],
    [3120, 3372, '被同样世界第一的电网连接起来'],
    [3300, 3504, '创造并输送了全世界三分之一的电力'],
    [3480, 3684, '也就是10万亿度电'],
    [3702, 3798, '但是很多人认的是另一张图'],
    [3804, 3946, 'NASA发布的全球夜晚灯光图'],
  ];

  const flash = f >= 176 && f <= 186 ? Math.sin(((f - 176) / 10) * Math.PI) * 0.55 : 0;

  return (
    <AbsoluteFill style={{backgroundColor: '#02040a', overflow: 'hidden'}}>
      <FontInjector />
      {/* 太空网格（地图边缘之外可见） */}
      <AbsoluteFill style={{opacity: 0.5}}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
          <g stroke="rgba(255,255,255,0.10)" strokeWidth={1}>
            {Array.from({length: 12}, (_, i) => (
              <line key={`h${i}`} x1={0} y1={90 + i * 90} x2={1920} y2={90 + i * 90} />
            ))}
            {Array.from({length: 22}, (_, i) => (
              <line key={`v${i}`} x1={i * 92} y1={0} x2={i * 92} y2={1080} />
            ))}
          </g>
        </svg>
      </AbsoluteFill>

      {/* ===== 2D 地图舞台（伪透视条带 + 纯 2D 相机，全程 GPU 合成） ===== */}
      <AbsoluteFill>
        <LandDefs hotKey={HIGHLIGHT_PROV.join('|')} />
        <ChinaMask />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: '0 0',
            transform: `translate(${960}px, ${540}px) scale(${cam.zoom}) translate(${-cam.panX}px, ${-cam.panY}px)`,
          }}
        >
          {/* 海洋底板（压缩坐标系；右侧留大——锚点钉在画面左 1/3，拉远时右侧看得远） */}
          <div style={{position: 'absolute', left: -300, top: -1600, width: MAP_W + 2700, height: MAP_SH + 3200, backgroundColor: '#0a1f3c'}} />
          {/* 世界地图（真实国界矢量条带；描边用常量 2.4，zoom 变化时宽度自然跟随，
             杜绝逐帧重描边的跳变与开销） */}
          <MapBands fill={landFill(brightness)} strokeW={2.4} />
          {/* 地区高亮层（HOTS 为空时不渲染任何东西） */}
          <HotLayer f={f} />
          {/* 中国粒子图 */}
          <ChinaDots reveal={dotsReveal} opacity={dotsOpacity} />
          {/* 拉远阶段的白色电站簇 */}
          {ST.map((st, i) => {
            if (f < 3140 + i * 14) return null;
            const pop = backOut(clamp01((f - (3140 + i * 14)) / 18), 1.7);
            const pulse = 0.7 + Math.abs(snz(f / 22, i * 7)) * 0.3;
            return (
              <div
                key={`cl-${i}`}
                style={{
                  position: 'absolute',
                  left: mx(st.lon),
                  top: yMap(my(st.lat)),
                  width: 150,
                  height: 96,
                  transform: 'translate(-50%,-50%)',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.98) 1.8px, transparent 2.6px)',
                    backgroundSize: '8px 8px',
                    opacity: pulse * pop,
                    boxShadow: '0 0 36px rgba(255,255,255,0.5)',
                  }}
                />
              </div>
            );
          })}
          {/* 场站锚点 + 信息板 */}
          {ST.map((st, i) => {
            if (f < st.arrive - 26 || f > st.fadeAt + 40) return null;
            const pop = backOut(clamp01((f - (st.arrive - 14)) / 16), 1.6);
            return (
              <div
                key={`an-${i}`}
                style={{
                  position: 'absolute',
                  left: mx(st.lon),
                  top: yMap(my(st.lat)),
                  transform: `translate(-50%,-88%) scale(${pop})`,
                  transformOrigin: '50% 100%',
                }}
              >
                <AnchorIcon type={st.anchor} />
                {st.smoke > 0 && f > st.arrive ? (
                  <div style={{position: 'absolute', left: 22, top: -4}}>
                    <Smoke n={st.smoke} f={f - st.arrive} />
                  </div>
                ) : null}
              </div>
            );
          })}
          {ST.map((st, i) => (
            <Billboard key={`bb-${i}`} st={st} f={f} />
          ))}
        </div>
      </AbsoluteFill>

      {/* ===== 结尾：展平地图 + 饼图 + 巨型数字 + 夜光图 ===== */}
      <AbsoluteFill style={{opacity: flatIn, zIndex: 40}}>
        <AbsoluteFill style={{perspective: 1600, perspectiveOrigin: '50% 45%'}}>
          <AbsoluteFill style={{transform: `rotateX(${lerp(26, 12, flatIn)}deg) rotateZ(-3deg) scale(${lerp(1.18, 1.02, flatIn)})`}}>
            <Img
              src={staticFile('repl2/china-flat.png')}
              style={{width: '100%', height: '100%', objectFit: 'cover', opacity: 1 - nightIn, filter: 'brightness(0.96)'}}
            />
            <Img
              src={staticFile('repl2/earth-night.jpg')}
              style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: nightIn, transform: `scale(${lerp(1, 1.09, ss((f - 3708) / 240))})`}}
            />
            <AbsoluteFill style={{background: 'radial-gradient(115% 105% at 50% 46%, transparent 46%, rgba(1,4,12,0.7) 100%)'}} />
          </AbsoluteFill>
        </AbsoluteFill>
        {/* 1/3 饼图 */}
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          style={{position: 'absolute', left: 0, top: 0, opacity: (1 - nightIn) * 0.96, transform: 'perspective(1600px) rotateX(12deg) rotateZ(-3deg)'}}
        >
          <ellipse
            cx={960}
            cy={600}
            rx={620}
            ry={235}
            fill="none"
            stroke="rgba(206,242,42,0.95)"
            strokeWidth={7}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - ringP}
            transform="rotate(-8 960 600)"
          />
          <g transform="rotate(-8 960 600)">
            <path d={wedge} fill="rgba(70,95,8,0.9)" transform="translate(-10 18)" opacity={wedgeP} />
            <path d={wedge} fill="rgba(214,244,62,0.92)" opacity={wedgeP} />
          </g>
        </svg>
        {/* 巨型数字 */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 372, display: 'flex', justifyContent: 'center', opacity: 1 - nightIn * 0.9}}>
          {chars.map((ch, i) => {
            const p = backOut(clamp01((f - 3444 - i * 2.2) / 16), 1.7);
            if (p <= 0) return null;
            return (
              <span
                key={i}
                style={{
                  fontFamily: F_PIXEL,
                  fontSize: 205,
                  lineHeight: 1,
                  color: 'rgba(216,244,63,0.88)',
                  textShadow: '0 0 34px rgba(190,240,30,0.35)',
                  opacity: clamp01((f - 3444 - i * 2.2) / 5),
                  transform: `translateY(${lerp(320, 0, p)}px) rotate(${(nz(i) - 0.5) * 3}deg)`,
                  whiteSpace: 'pre',
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      </AbsoluteFill>

      <Wm />
      <AbsoluteFill style={{backgroundColor: '#cfe4ff', opacity: flash, zIndex: 60}} />
      <SubW subs={SUBS} bottom={64} size={54} />
      <AbsoluteFill style={{backgroundColor: '#000', opacity: endFade, zIndex: 80}} />
      {/* 舞台整体淡出（夜光图阶段地图微光即可） */}
      <AbsoluteFill style={{backgroundColor: 'rgb(2,5,14)', opacity: (1 - stageFade) * 0.35, zIndex: 30, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
