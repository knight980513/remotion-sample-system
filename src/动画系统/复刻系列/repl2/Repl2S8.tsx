import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, backOut} from '../repl/kit';
import {FontInjector, F_PIXEL} from './kit2';
import {ASEAN_LAND} from './s8/asean-data';

/* ============================================================
   Repl2S8 — 复刻：东盟十一国地图巡礼（深色卫星风 · 伪透视俯视）
   · 参考 复刻视频5（棱镜档案体）：深色底图 + 国家强调色填充发光 +
     巨型英文标题 + 强调色关键词 + 中文解说字幕 + 倾斜视角顺滑飞行
   · 投影：纯等距圆柱（无压缩不变形），完整世界地图观感；全 2D，相机只做平移/推拉
   · 性能：底 = 单色海洋（零贴图零依赖）；图上只留东盟精模矢量
     （底色 + 各国 tint + 当前国描边），且点亮推迟到落位后——
     俯冲段矢量零参与；逐帧只改 opacity；
     无经纬网、无高斯模糊、无首帧测量
   · 顺序（北→南飞行链）：缅甸→泰国→老挝→越南→柬埔寨→马来西亚→
     新加坡→文莱→菲律宾→印度尼西亚→东帝汶
   ============================================================ */

export const REPL2_S8_DURATION = 4230;

/* 纯等距圆柱全球投影：x ∈ [0,21600]（-180°~180°），y ∈ [0,10800]（90°~-90°） */
const PXD = 60;
const MAP_W = 360 * PXD;
const MAP_H = 180 * PXD;
const mx = (lon: number) => (lon + 180) * PXD;
const myRaw = (lat: number) => (90 - lat) * PXD;
const mxy = (lon: number, lat: number): [number, number] => [mx(lon), myRaw(lat)];

/* ---------- 国家脚本 ---------- */
interface Stop {
  iso: string;
  en: string;
  cn: string;
  theme: string;
  accent: string;
  anchor: [number, number];
  cap: string;
  kw: [string, string, string];
  sub: string;
  maxZoom: number;
}
const STOPS: Stop[] = [
  {iso: 'MMR', en: 'MYANMAR', cn: '缅甸', theme: '佛塔之国', accent: '#FFB300', anchor: [96.2, 19.75], cap: '内比都 NAYPYIDAW', kw: ['蒲甘万塔', '伊洛瓦底江', '玉石翡翠'], sub: '亚洲佛塔最多的国家在这里', maxZoom: 1.6},
  {iso: 'THA', en: 'THAILAND', cn: '泰国', theme: '微笑暹罗', accent: '#FF7A1A', anchor: [100.5, 13.75], cap: '曼谷 BANGKOK', kw: ['大米出口前三', '东方底特律', '泰丝'], sub: '从素可泰走来 · 从未被殖民的王国', maxZoom: 1.6},
  {iso: 'LAO', en: 'LAOS', cn: '老挝', theme: '中南半岛屋脊', accent: '#A6E22E', anchor: [102.6, 17.97], cap: '万象 VIENTIANE', kw: ['中老铁路', '湄公河', '东南亚蓄电池'], sub: '用水电点亮邻国的高山之国', maxZoom: 1.7},
  {iso: 'VNM', en: 'VIETNAM', cn: '越南', theme: 'S形海岸线', accent: '#FF2D2D', anchor: [105.85, 21.0], cap: '河内 HANOI', kw: ['3260公里海岸', '咖啡出口第二', '下龙湾'], sub: '狭长国土 · 紧紧抱住大海', maxZoom: 1.6},
  {iso: 'KHM', en: 'CAMBODIA', cn: '柬埔寨', theme: '吴哥王朝', accent: '#B45CFF', anchor: [104.9, 11.55], cap: '金边 PHNOM PENH', kw: ['吴哥窟', '洞里萨湖', '高棉微笑'], sub: '一座寺庙撑起的国家名片', maxZoom: 1.9},
  {iso: 'MYS', en: 'MALAYSIA', cn: '马来西亚', theme: '一国两地', accent: '#2ED573', anchor: [101.7, 3.13], cap: '吉隆坡 KUALA LUMPUR', kw: ['马六甲海峡', '棕榈油', '双子塔'], sub: '被南海分开 · 被海峡连起', maxZoom: 1.5},
  {iso: 'SGP', en: 'SINGAPORE', cn: '新加坡', theme: '狮城', accent: '#FF2E88', anchor: [103.82, 1.35], cap: '新加坡 SINGAPORE', kw: ['马六甲咽喉', '转口贸易', '花园城市'], sub: '724平方公里 · 世界级港口', maxZoom: 2.6},
  {iso: 'BRN', en: 'BRUNEI', cn: '文莱', theme: '石油苏丹国', accent: '#2ED3D5', anchor: [114.94, 4.9], cap: '斯里巴加湾市', sub: '', kw: ['油气立国', '苏丹', '人均极富'], maxZoom: 2.6},
  {iso: 'PHL', en: 'PHILIPPINES', cn: '菲律宾', theme: '七千岛屿', accent: '#35C4FF', anchor: [121.0, 14.6], cap: '马尼拉 MANILA', kw: ['7641个岛屿', '镍钴矿', '台风走廊'], sub: '散落在西太平洋的群岛', maxZoom: 1.5},
  {iso: 'IDN', en: 'INDONESIA', cn: '印度尼西亚', theme: '万岛之国', accent: '#FFC400', anchor: [113, -1.5], cap: '雅加达 JAKARTA', kw: ['1.7万岛屿', '280万平方公里', '迁都努桑塔拉'], sub: '东西横跨 · 比美国本土还宽', maxZoom: 1.5},
  {iso: 'TLS', en: 'TIMOR-LESTE', cn: '东帝汶', theme: '最年轻成员', accent: '#F2F2F2', anchor: [125.57, -8.55], cap: '帝力 DILI', kw: ['2025年加入', '第11个成员', '石油基金'], sub: '千禧年独立 · 去年加入东盟', maxZoom: 2.4},
];
const BRN_CAP_FIX = 'BANDAR SERI BEGAWAN';

const INTRO = 300;
const STOP = 330;
const OUTRO = 300;
const E_OUT = INTRO + STOPS.length * STOP;
const ASEAN_C: [number, number] = [114, 7];

/* ---------- 路径烘焙（一次）：裸 path（无 fill/stroke，由 <use> 处继承） ---------- */
interface Baked {
  perBare: Record<string, string>;
  box: Record<string, {x: number; y: number; w: number; h: number}>;
}
function bake(): Baked {
  const pt = (p: [number, number]): string => `${mx(p[0]).toFixed(1)} ${myRaw(p[1]).toFixed(1)}`;
  const ring = (r: Array<[number, number]>): string => '<path d="M' + r.map((p) => pt(p)).join('L') + 'Z"/>';
  const perBare: Record<string, string> = {};
  const box: Baked['box'] = {};
  for (const c of ASEAN_LAND) {
    perBare[c.iso] = c.rings.map(ring).join('');
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = -1e9;
    let y1 = -1e9;
    for (const r of c.rings) {
      for (const p of r) {
        const X = mx(p[0]);
        const Y = myRaw(p[1]);
        if (X < x0) x0 = X;
        if (Y < y0) y0 = Y;
        if (X > x1) x1 = X;
        if (Y > y1) y1 = Y;
      }
    }
    box[c.iso] = {x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0)};
  }
  return {perBare, box};
}

/* ---------- 相机 ---------- */
interface CamK {
  f: number;
  lon: number;
  lat: number;
  z: number;
}
function fitZoom(iso: string, box: Baked['box'], maxZ: number): number {
  const b = box[iso];
  return Math.min(1500 / b.w, 700 / b.h, maxZ);
}
function buildCam(box: Baked['box']): CamK[] {
  const keys: CamK[] = [
    {f: 0, lon: ASEAN_C[0], lat: ASEAN_C[1], z: 0.52},
    {f: INTRO, lon: ASEAN_C[0], lat: ASEAN_C[1], z: 0.44},
  ];
  let prevLon = ASEAN_C[0];
  let prevLat = ASEAN_C[1];
  let prevZ = 0.44;
  STOPS.forEach((s) => {
    const S = INTRO + STOPS.indexOf(s) * STOP;
    const [ax, ay] = s.anchor;
    const zF = fitZoom(s.iso, box, s.maxZoom);
    const mLon = (prevLon + ax) / 2;
    const mLat = (prevLat + ay) / 2;
    keys.push({f: S, lon: prevLon, lat: prevLat, z: prevZ});
    keys.push({f: S + 45, lon: mLon, lat: mLat, z: Math.max(0.32, Math.min(prevZ, zF) * 0.62)});
    keys.push({f: S + 130, lon: ax, lat: ay, z: zF});
    keys.push({f: S + 300, lon: ax + 0.4, lat: ay - 0.2, z: zF * 1.06});
    prevLon = ax + 0.4;
    prevLat = ay - 0.2;
    prevZ = zF * 1.06;
  });
  keys.push({f: E_OUT, lon: prevLon, lat: prevLat, z: prevZ});
  keys.push({f: E_OUT + 150, lon: ASEAN_C[0], lat: ASEAN_C[1], z: 0.5});
  keys.push({f: E_OUT + 300, lon: ASEAN_C[0], lat: ASEAN_C[1], z: 0.48});
  return keys;
}
function camAt(f: number, keys: CamK[]): {cx: number; cy: number; zoom: number} {
  let k0 = keys[0];
  let k1 = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (f >= keys[i].f && f <= keys[i + 1].f) {
      k0 = keys[i];
      k1 = keys[i + 1];
      break;
    }
  }
  const e = ss(clamp01((f - k0.f) / Math.max(1, k1.f - k0.f)));
  const lon = lerp(k0.lon, k1.lon, e);
  const lat = lerp(k0.lat, k1.lat, e);
  const zoom = lerp(k0.z, k1.z, e);
  const sx = mx(lon);
  const sy = myRaw(lat);
  return {cx: sx, cy: sy, zoom};
}

const SEAS: Array<{t: string; lon: number; lat: number}> = [
  {t: 'SOUTH CHINA SEA', lon: 114.5, lat: 12.5},
  {t: 'ANDAMAN SEA', lon: 93.6, lat: 9.5},
  {t: 'JAVA SEA', lon: 109, lat: -6.5},
  {t: 'CELEBES SEA', lon: 121.5, lat: 1.5},
  {t: 'BANDA SEA', lon: 127.5, lat: -5.5},
];

/* defs 只挂载一次（memo，baked 不变则逐帧不碰 DOM） */
const LandDefs: React.FC<{baked: Baked}> = React.memo(({baked}) => (
  <svg width={0} height={0} style={{position: 'absolute'}} aria-hidden="true">
    <defs>
      <linearGradient id="abg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0a1420" />
        <stop offset="0.45" stopColor="#060b13" />
        <stop offset="1" stopColor="#030509" />
      </linearGradient>
      <g id="ab" fillRule="evenodd" dangerouslySetInnerHTML={{__html: STOPS.map((s) => baked.perBare[s.iso] || '').join('')}} />
      {STOPS.map((s) => (
        <g key={s.iso} id={`ac-${s.iso}`} fillRule="evenodd" dangerouslySetInnerHTML={{__html: baked.perBare[s.iso] || ''}} />
      ))}
    </defs>
  </svg>
));
LandDefs.displayName = 'LandDefs';

/* ---------- 主组件 ---------- */
export const Repl2S8: React.FC = () => {
  const f = useCurrentFrame();
  const baked = useMemo(bake, []);
  const camKeys = useMemo(() => buildCam(baked.box), [baked]);
  const cam = camAt(f, camKeys);

  const idx = f < INTRO ? -1 : f < E_OUT ? Math.min(STOPS.length - 1, Math.floor((f - INTRO) / STOP)) : STOPS.length;
  const L = idx >= 0 && idx < STOPS.length ? f - (INTRO + idx * STOP) : 0;
  const st = idx >= 0 && idx < STOPS.length ? STOPS[idx] : null;

  const tint = (i: number): number => {
    if (f < INTRO) return clamp01((f - (60 + i * 16)) / 40) * 0.9;
    if (f >= E_OUT) return Math.max(
      i < idx ? 0.22 : 0,
      clamp01((f - E_OUT - 40 - i * 14) / 70),
    );
    if (i < idx) return 0.22;
    /* 点亮推迟到落位后（L100）：俯冲段只有贴图在动，矢量零参与 */
    if (i === idx) return clamp01((L - 100) / 30);
    return 0.9 * (1 - clamp01((f - INTRO) / 60));
  };
  const tops = STOPS.map((_, i) => tint(i));

  const ignite = st ? clamp01((L - 100) / 30) : 0;
  const titleS = st ? 0.75 + 0.25 * backOut(clamp01((L - 70) / 45)) : 0;
  const titleO = st ? clamp01((L - 60) / 20) * (1 - clamp01((L - 258) / 52)) : 0;
  const subO = st
    ? clamp01((L - 105) / 25) * (1 - clamp01((L - 250) / 40))
    : f < INTRO
      ? clamp01((f - 120) / 30) * (1 - clamp01((f - 240) / 50))
      : clamp01((f - E_OUT - 120) / 40);
  const markO = st ? clamp01((L - 90) / 30) * (1 - clamp01((L - 255) / 45)) : 0;

  const introTitleO = f < INTRO ? clamp01((f - 90) / 30) * (1 - clamp01((f - 235) / 55)) : 0;
  const introTitleS = 0.8 + 0.2 * backOut(clamp01((f - 90) / 50));
  const endTitleO = f >= E_OUT ? clamp01((f - E_OUT - 90) / 40) : 0;
  const endFade = f > REPL2_S8_DURATION - 24 ? (f - (REPL2_S8_DURATION - 24)) / 24 : 0;
  /* 高亮呼吸：进场后两拍即收敛为常亮，避免全程逐帧重画 */
  const pulseEnv = 1 - clamp01((L - 160) / 60);
  const pulse = 0.75 + 0.25 * Math.sin((f / 60) * Math.PI * 2 * 0.9) * pulseEnv;

  const titleSize = st ? Math.min(150, 700 / (st.en.length * 0.55)) : 150;
  const hiO = ignite * pulse;

  return (
    <AbsoluteFill style={{backgroundColor: '#04060b', overflow: 'hidden', fontFamily: F_PIXEL}}>
      <FontInjector />
      <LandDefs baked={baked} />
      {/* 相机：单个 viewBox SVG（与 MapHighlightScene / MapHighlightCity 同款做法）。
          目标地图点落在屏幕锚点（聚焦段右侧 1240,500，标题让位左侧；
          开场/收束回中），视口恒为 1920×1080，浏览器只光栅化视口内矢量；
          整层 perspective 俯视 9°，标注尺寸除以 zoom，屏幕等大 */}
      {(() => {
        const z = cam.zoom;
        const vw = 1920 / z;
        const vh = 1080 / z;
        const ramp = ss(clamp01((f - INTRO) / 60)) * (1 - ss(clamp01((f - E_OUT) / 60)));
        const SX = lerp(960, 1240, ramp);
        const SY = lerp(470, 500, ramp);
        /* 图层 2400×1350（四周各 240px 出血），倾斜后仍盖满 1920×1080；
           取景足迹 vw/vh 不变，缩放感与之前一致 */
        const vb = `${cam.cx - (vw * (SX + 240)) / 2400} ${cam.cy - (vh * (SY + 135)) / 1350} ${vw} ${vh}`;
        return (
          <div style={{position: 'absolute', inset: 0, transform: 'perspective(1600px) rotateX(9deg)', transformOrigin: '50% 42%'}}>
          <svg width="2400" height="1350" viewBox={vb} style={{position: 'absolute', left: -240, top: -135, display: 'block'}}>
            {/* 底：单色海洋，全视口覆盖，零贴图零依赖 */}
            <rect x={-30000} y={-30000} width={60000} height={60000} fill="url(#abg)" />
            {/* 图上只留东盟：底色 + 各国 tint + 当前国描边高亮 */}
            <use href="#ab" fill="#243129" stroke="#04060a" strokeWidth={1.2} />
            {STOPS.map((s, i) =>
              tops[i] > 0.003 ? <use key={s.iso} href={`#ac-${s.iso}`} fill={s.accent} opacity={tops[i]} /> : null,
            )}
            {st && hiO > 0.003 ? (
              <use href={`#ac-${st.iso}`} fill="none" stroke={st.accent} strokeWidth={3} opacity={hiO} />
            ) : null}
            {SEAS.map((s) => {
              const [X, Y] = mxy(s.lon, s.lat);
              const o = 1 - clamp01((z - 1.8) / 0.8);
              if (o <= 0) return null;
              return (
                <text key={s.t} x={X} y={Y} textAnchor="middle" fontFamily="Arial,sans-serif" fontSize={30 / z} letterSpacing={5 / z} fill="rgba(150,180,210,0.42)" opacity={o}>
                  {s.t}
                </text>
              );
            })}
            {st && markO > 0 && (() => {
              const [X, Y] = mxy(st.anchor[0], st.anchor[1]);
              const rr = (L % 72) / 72;
              const R = (14 + rr * 46) / z;
              return (
                <g opacity={markO}>
                  <circle cx={X} cy={Y} r={R} fill="none" stroke={st.accent} strokeWidth={3 / z} opacity={(1 - rr) * 0.9} />
                  <circle cx={X} cy={Y} r={15 / z} fill="none" stroke={st.accent} strokeWidth={4 / z} />
                  <circle cx={X} cy={Y} r={8 / z} fill="#fff" />
                  <text x={X + 26 / z} y={Y - 14 / z} fontFamily="Arial,sans-serif" fontWeight={700} fontSize={30 / z} letterSpacing={3 / z} fill="#fff">
                    {st.iso === 'BRN' ? BRN_CAP_FIX : st.cap}
                  </text>
                </g>
              );
            })()}
          </svg>
          </div>
        );
      })()}

      {/* 暗角 */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(120% 90% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)', pointerEvents: 'none'}} />

      {/* 开场标题 */}
      {introTitleO > 0 && (
        <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: introTitleO}}>
          <div style={{fontFamily: 'Impact,"Arial Black",sans-serif', fontSize: 230, color: '#fff', letterSpacing: -4, transform: `scale(${introTitleS})`, textShadow: '0 10px 60px rgba(0,0,0,0.7)'}}>ASEAN</div>
          <div style={{fontFamily: F_PIXEL, fontSize: 54, color: '#FFC400', letterSpacing: 14, marginTop: 10}}>东南亚国家联盟 · 十一国</div>
          <div style={{fontFamily: F_PIXEL, fontSize: 32, color: 'rgba(255,255,255,0.75)', letterSpacing: 6, marginTop: 22}}>从缅甸到东帝汶 · 一次看完东盟</div>
        </div>
      )}

      {/* 国家标题 + 主题：左侧竖排，悬浮于图上（多层投影 + 微倾），不压国家轮廓 */}
      {st && titleO > 0 && (
        <div style={{position: 'absolute', left: 120, top: 290, width: 820, opacity: titleO, pointerEvents: 'none', transform: 'perspective(1000px) rotateX(4deg)', transformOrigin: '0 0'}}>
          <div style={{display: 'inline-block', fontFamily: F_PIXEL, fontSize: 34, color: '#fff', background: st.accent, borderRadius: 8, padding: '10px 26px', letterSpacing: 8, boxShadow: `0 10px 30px ${st.accent}66, 0 4px 12px rgba(0,0,0,0.5)`}}>{st.cn} · {st.theme}</div>
          <div style={{fontFamily: 'Impact,"Arial Black",sans-serif', fontSize: titleSize, color: '#fff', letterSpacing: -3, lineHeight: 1.02, transform: `scale(${titleS})`, transformOrigin: '0 0', textShadow: '0 2px 0 rgba(0,0,0,0.45), 0 14px 34px rgba(0,0,0,0.6), 0 34px 90px rgba(0,0,0,0.55)', marginTop: 14}}>{st.en}</div>
        </div>
      )}

      {/* 强调色关键词 */}
      {st && (
        <div style={{position: 'absolute', left: 120, top: 640}}>
          {st.kw.map((k, i) => {
            const o = clamp01((L - (120 + i * 30)) / 25) * (1 - clamp01((L - 258) / 42));
            if (o <= 0) return null;
            return (
              <div key={k} style={{display: 'flex', alignItems: 'center', marginTop: i === 0 ? 0 : 14, opacity: o, transform: `translateX(${(1 - o) * -46}px)`}}>
                <div style={{width: 10, height: 44, background: st.accent, borderRadius: 5, boxShadow: `0 0 18px ${st.accent}`}} />
                <div style={{fontFamily: F_PIXEL, fontSize: 36, color: '#fff', background: 'rgba(0,0,0,0.55)', borderRadius: 8, padding: '8px 22px', marginLeft: 16, letterSpacing: 2}}>{k}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* 中文字幕 */}
      {(subO > 0) && (
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 56, textAlign: 'center', opacity: subO, pointerEvents: 'none'}}>
          <span style={{fontFamily: F_PIXEL, fontSize: 37, color: '#fff', background: 'rgba(0,0,0,0.62)', borderRadius: 10, padding: '12px 34px', letterSpacing: 2}}>
            {st ? st.sub : f < INTRO ? '十一个国家 · 一次讲完' : '东南亚 · 十一国'}
          </span>
        </div>
      )}

      {/* 收束卡 */}
      {endTitleO > 0 && (
        <div style={{position: 'absolute', left: 240, right: 240, top: 120, opacity: endTitleO}}>
          <div style={{background: 'rgba(8,10,14,0.82)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 20, padding: '40px 56px', display: 'flex', alignItems: 'center', gap: 56}}>
            <div style={{fontFamily: F_PIXEL, fontSize: 84, color: '#fff', lineHeight: 1.25}}>别信直线。</div>
            <div>
              <div style={{fontFamily: F_PIXEL, fontSize: 30, color: 'rgba(255,255,255,0.7)', letterSpacing: 3}}>东盟十一国 · 从曼德勒到帝力</div>
              <div style={{fontFamily: 'Impact,"Arial Black",sans-serif', fontSize: 64, color: '#FFC400', marginTop: 8}}>ASEAN · 11 NATIONS</div>
            </div>
          </div>
        </div>
      )}
      {endFade > 0 && <div style={{position: 'absolute', inset: 0, background: '#000', opacity: endFade}} />}
    </AbsoluteFill>
  );
};
