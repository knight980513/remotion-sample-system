import React, {useMemo} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {preloadImage} from '@remotion/preload';
import {clamp01, lerp, ss, backOut} from '../repl/kit';
import {FontInjector, F_PIXEL} from './kit2';
import {BRICS_LAND} from './s8/brics-data';

/* ============================================================
   Repl2S9 — 金砖国家巡礼（米纸编辑风 · 平面全幅）
   · 底：米白条格纸（零贴图零依赖，海洋即条格纸本身）
   · 图：世界陆地单张 PNG + 10 国矢量（台湾已并入中国，南海十段线已画出），
     相机只做 CSS 位移/缩放——纯贴图合成，天然 60fps
   · 矢量只留成员描边 + 当前国 tint，落位后才出现；落位后镜头静止
   · 相机整层 24° 俯视（静态倾斜，原点即屏幕中心，国家中心纹丝不动）；
     信息卡动态避让国家疆域，首都小标贴光晕背离卡片
   · 顺序：中国→印度→俄罗斯→伊朗→阿联酋→埃及→埃塞俄比亚→南非→巴西→印尼
   ============================================================ */

export const REPL2_S9_DURATION = 3480;

preloadImage(staticFile('repl2s8b/brics-world.png'));

/* 画布坐标系：4096×2304（与素材生成脚本同构） */
const CW = 4096;
const CH = 2304;
const X = (lon: number): number => ((lon + 180) / 360) * 3640 + 228;
const Y = (lat: number): number => ((90 - lat) / 180) * 1820 + 242;

/* 各国疆域中心（画面中心锚点用）；俄罗斯 bbox 横跨整图，手动取中西伯利亚 */
const CTR: Record<string, [number, number]> = {};
for (const c of BRICS_LAND) CTR[c.iso] = [c.box.x + c.box.w / 2, c.box.y + c.box.h / 2];
CTR['RUS'] = [X(100), Y(62)];

const INK = '#1d2521';
const PAPER = '#f2ecdd';
const CARD = '#fffdf6';
const CARD_LINE = '#d8cfb8';

const DEF_D: Record<string, string> = {};
for (const c of BRICS_LAND) {
  DEF_D[c.iso] = c.rings
    .map((r) => '<path d="M' + r.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L') + 'Z"/>')
    .join('');
}

/* 聚焦 zoom：国宽占屏约 3/5（1152/国宽），小国封顶 2.6；
   俄罗斯跨 180° 经线，bbox 会横跨整图，用本土跨度 1630px 代替 */
const ZFIT: Record<string, number> = {};
for (const c of BRICS_LAND) {
  const w = c.iso === 'RUS' ? 1630 : Math.max(1, c.box.w);
  ZFIT[c.iso] = Math.min(1152 / w, 2.6);
}

interface Stop {
  iso: string;
  en: string;
  cn: string;
  theme: string;
  accent: string;
  lon: number;
  lat: number;
  cap: string;
  kw: [string, string, string];
  data: string;
  sub: string;
}

const STOPS: Stop[] = [
  {iso: 'CHN', en: 'CHINA', cn: '中国', theme: '中华巨龙', accent: '#C8102E', lon: 116.4, lat: 39.9, cap: '北京 BEIJING', kw: ['制造业增加值世界第一', '14亿人口', '高铁里程世界第一'], data: 'GDP约18万亿美元 · 世界第二', sub: '从这里出发 · 看新兴世界的形状'},
  {iso: 'IND', en: 'INDIA', cn: '印度', theme: '人口第一大国', accent: '#E8590C', lon: 77.2, lat: 28.6, cap: '新德里 NEW DELHI', kw: ['14.5亿人口', 'IT服务外包', '宝莱坞'], data: 'GDP约4万亿美元', sub: '人口超过中国 · 年轻的力量'},
  {iso: 'RUS', en: 'RUSSIA', cn: '俄罗斯', theme: '横跨两洲', accent: '#1C6DD9', lon: 37.6, lat: 55.75, cap: '莫斯科 MOSCOW', kw: ['1700万平方公里', '横跨11个时区', '油气大国'], data: '世界面积第一大国', sub: '从波罗的海到太平洋 · 一口气飞完'},
  {iso: 'IRN', en: 'IRAN', cn: '伊朗', theme: '波斯之光', accent: '#7C3AED', lon: 51.4, lat: 35.7, cap: '德黑兰 TEHRAN', kw: ['石油天然气', '霍尔木兹海峡', '波斯文明'], data: '油气储量世界前列', sub: '高原上的古老帝国'},
  {iso: 'ARE', en: 'UAE', cn: '阿联酋', theme: '沙漠奇迹', accent: '#0E7C7B', lon: 54.4, lat: 24.45, cap: '阿布扎比 ABU DHABI', kw: ['迪拜', '转口贸易', '石油土豪转型'], data: 'GDP约5500亿美元', sub: '把石油变成未来'},
  {iso: 'EGY', en: 'EGYPT', cn: '埃及', theme: '尼罗馈赠', accent: '#B8860B', lon: 31.2, lat: 30.0, cap: '开罗 CAIRO', kw: ['苏伊士运河', '金字塔', '尼罗河'], data: '人口约1.1亿', sub: '运河连起两大洋'},
  {iso: 'ETH', en: 'ETHIOPIA', cn: '埃塞俄比亚', theme: '非洲屋脊', accent: '#5C940D', lon: 38.7, lat: 9.0, cap: '亚的斯亚贝巴 ADDIS ABABA', kw: ['咖啡起源地', '从未被殖民', '非洲联盟总部'], data: '人口超1.2亿 · 非洲第二', sub: '高原上奔跑的国家'},
  {iso: 'ZAF', en: 'SOUTH AFRICA', cn: '南非', theme: '彩虹之国', accent: '#1FA35C', lon: 28.2, lat: -25.75, cap: '比勒陀利亚 PRETORIA', kw: ['好望角', '黄金钻石', '三首都'], data: 'BRICS里的“S” · 2010年加入', sub: '大陆最南端 · 彩虹初生的地方'},
  {iso: 'BRA', en: 'BRAZIL', cn: '巴西', theme: '桑巴大陆', accent: '#D9480F', lon: -47.9, lat: -15.8, cap: '巴西利亚 BRASÍLIA', kw: ['亚马孙雨林', '铁矿大豆', '足球王国'], data: '南美第一大经济体', sub: '横跨大西洋 · 一口气飞过来'},
  {iso: 'IDN', en: 'INDONESIA', cn: '印度尼西亚', theme: '万岛之国', accent: '#D6336C', lon: 106.8, lat: -6.2, cap: '雅加达 JAKARTA', kw: ['2.8亿人口', '1.7万岛屿', '迁都努桑塔拉'], data: '世界第四人口大国 · GDP约1.4万亿美元', sub: '散落在赤道上的珍珠'},
];

const INTRO = 240;
const STEP = 300;
const E_OUT = INTRO + STOPS.length * STEP;
const WORLD = {cx: 2048, cy: 1152, z: 0.52};

interface CamK {
  f: number;
  cx: number;
  cy: number;
  z: number;
}
function buildCam(): CamK[] {
  const keys: CamK[] = [
    {f: 0, ...WORLD},
    {f: 200, ...WORLD},
  ];
  let prev = WORLD;
  STOPS.forEach((s, i) => {
    const S = INTRO + i * STEP;
    const [ax, ay] = CTR[s.iso];
    const z = ZFIT[s.iso];
    keys.push({f: S, ...prev});
    keys.push({f: S + 80, cx: ax, cy: ay, z});
    keys.push({f: S + 270, cx: ax, cy: ay, z});
    prev = {cx: ax, cy: ay, z};
  });
  keys.push({f: E_OUT, ...prev});
  keys.push({f: E_OUT + 150, ...WORLD});
  keys.push({f: E_OUT + 240, ...WORLD});
  return keys;
}
function camAt(f: number, keys: CamK[]): {cx: number; cy: number; z: number} {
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
  return {cx: lerp(k0.cx, k1.cx, e), cy: lerp(k0.cy, k1.cy, e), z: lerp(k0.z, k1.z, e)};
}

/* 屏幕锚点 = 画面中心（倾斜原点同在此，国家中心纹丝不动） */
const AX = 960;
const AY = 540;

export const Repl2S9: React.FC = () => {
  const f = useCurrentFrame();
  const keys = useMemo(buildCam, []);
  const cam = camAt(f, keys);

  const idx = f < INTRO ? -1 : f < E_OUT ? Math.min(STOPS.length - 1, Math.floor((f - INTRO) / STEP)) : STOPS.length;
  const L = idx >= 0 && idx < STOPS.length ? f - (INTRO + idx * STEP) : 0;
  const st = idx >= 0 && idx < STOPS.length ? STOPS[idx] : null;

  const tint = st ? clamp01((L - 70) / 30) : 0;
  const titleS = st ? 0.7 + 0.3 * backOut(clamp01((L - 50) / 45)) : 0;
  const titleO = st ? clamp01((L - 45) / 20) * (1 - clamp01((L - 260) / 35)) : 0;
  const markO = st ? clamp01((L - 90) / 25) * (1 - clamp01((L - 260) / 35)) : 0;

  const introO = f < INTRO ? clamp01((f - 60) / 30) * (1 - clamp01((f - 190) / 45)) : 0;
  const endO = f >= E_OUT ? clamp01((f - E_OUT - 60) / 40) : 0;
  const endFade = f > REPL2_S9_DURATION - 24 ? (f - (REPL2_S9_DURATION - 24)) / 24 : 0;

  /* 信息卡缓慢浮动（小图层，零负担） */
  const floatY = Math.sin((f / 60) * Math.PI * 2 * (1 / 6)) * 8;

  /* 信息卡动态避让：国家中心钉死 (960,540)，卡片落到左右最空一侧（条格纸全高可用） */
  const landM = st ? BRICS_LAND.find((c) => c.iso === st.iso) : undefined;
  const landBW = ((landM && landM.box.w) || 600) * cam.z;
  const landBX0 = 960 - landBW / 2;
  const landBX1 = 960 + landBW / 2;
  const zone: 'left' | 'right' = landBX0 >= 1920 - landBX1 ? 'left' : 'right';
  const cardW = Math.max(300, Math.min(460, (zone === 'left' ? landBX0 : 1920 - landBX1) - 56));
  const enFs = st ? Math.min(92, (cardW - 64) / (st.en.length * 0.55)) : 92;
  const capDir = zone === 'left' ? 1 : -1;

  return (
    <AbsoluteFill style={{backgroundColor: PAPER, overflow: 'hidden', fontFamily: F_PIXEL}}>
      <FontInjector />
      {/* 米纸条格底：海洋即纸本身 */}
      <div style={{position: 'absolute', inset: 0, background: PAPER}} />
      <div
        style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'repeating-linear-gradient(0deg, rgba(122,106,70,0.10) 0 2px, transparent 2px 12px)',
        }}
      />
      {/* 相机：整层 24° 俯视 + 平面位移/缩放（全静态变换，合成器承担） */}
      <div style={{position: 'absolute', inset: 0, transform: 'perspective(1600px) rotateX(24deg)', transformOrigin: '50% 50%'}}>
      <div
        style={{
          position: 'absolute', left: 0, top: 0, width: CW, height: CH,
          transform: `translate(${AX - cam.cx * cam.z}px, ${AY - cam.cy * cam.z}px) scale(${cam.z})`,
          transformOrigin: '0 0',
          willChange: 'transform',
        }}
      >
        <img src={staticFile('repl2s8b/brics-world.png')} width={CW} height={CH} style={{position: 'absolute', left: 0, top: 0, display: 'block'}} alt="" />
        <svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} style={{position: 'absolute', left: 0, top: 0, display: 'block'}}>
          <defs>
            {STOPS.map((s) => (
              <g key={s.iso} id={`b9-${s.iso}`} fillRule="evenodd" dangerouslySetInnerHTML={{__html: DEF_D[s.iso] || ''}} />
            ))}
          </defs>
          {/* 开场：10 国首都光点依次亮起 */}
          {STOPS.map((s, i) => {
            if (f >= INTRO) return null;
            const o = clamp01((f - (50 + i * 13)) / 25);
            if (o <= 0) return null;
            return <circle key={s.iso} cx={X(s.lon)} cy={Y(s.lat)} r={16} fill={s.accent} opacity={o * 0.9} />;
          })}
          {/* 十国淡描边：成员集合感（落位后静止，零重画） */}
          {STOPS.map((s, i) => {
            const active = st && st.iso === s.iso;
            const o = st ? (active ? 1 : 0.3) : f < INTRO ? clamp01((f - (50 + i * 13)) / 25) * 0.5 : 0.3;
            if (o <= 0) return null;
              return <use key={s.iso} href={`#b9-${s.iso}`} fill="none" stroke={active ? st.accent : '#8a938a'} strokeWidth={active ? 0.8 : 0.4} opacity={o} />;
          })}
          {/* 当前国填充 + 首都脉冲（小区域，便宜） */}
          {st && tint > 0 && (
            <use href={`#b9-${st.iso}`} fill={st.accent} opacity={tint * 0.8} />
          )}
          {st && markO > 0 && (() => {
            const px = X(st.lon);
            const py = Y(st.lat);
            const rr = (L % 72) / 72;
            return (
              <g opacity={markO}>
                <circle cx={px} cy={py} r={14 + rr * 42} fill="none" stroke={st.accent} strokeWidth={4} opacity={(1 - rr) * 0.9} />
                <circle cx={px} cy={py} r={11} fill="#fff" stroke={st.accent} strokeWidth={3} />
                <text x={px + capDir * 30} y={py - 24} textAnchor={capDir === 1 ? 'start' : 'end'} fontFamily="Arial,sans-serif" fontWeight={700} fontSize={22} fill={INK} stroke={PAPER} strokeWidth={6} paintOrder="stroke" letterSpacing={2}>
                  {st.cap}
                </text>
              </g>
            );
          })()}
        </svg>
        </div>
      </div>

      {/* 纸面暖色收边（极淡，只压角落） */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(120% 90% at 50% 45%, transparent 70%, rgba(120,100,60,0.14) 100%)', pointerEvents: 'none'}} />

      {/* 开场标题 */}
      {introO > 0 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 200, textAlign: 'center', opacity: introO}}>
          <div style={{fontFamily: 'Impact,"Arial Black",sans-serif', fontSize: 220, color: INK, letterSpacing: -4, textShadow: '0 4px 0 rgba(255,255,255,0.55), 0 18px 50px rgba(60,50,30,0.25)'}}>BRICS</div>
          <div style={{fontFamily: F_PIXEL, fontSize: 52, color: '#8a6d1f', letterSpacing: 14, marginTop: 8}}>金砖国家 · 横跨四大洲</div>
          <div style={{fontFamily: F_PIXEL, fontSize: 30, color: '#6b6455', letterSpacing: 6, marginTop: 18}}>十个成员国 · 一次飞完</div>
        </div>
      )}

      {/* 国家信息卡：单卡片，动态避让国家疆域 */}
      {st && titleO > 0 && (
        <div style={{position: 'absolute', left: zone === 'left' ? 28 : 1920 - 28 - cardW, top: 300 + floatY, width: cardW, opacity: titleO, background: CARD, border: `1px solid ${CARD_LINE}`, borderRadius: 16, padding: '24px 28px', boxShadow: '0 18px 50px rgba(60,50,30,0.16)'}}>
          <div style={{display: 'inline-block', fontFamily: F_PIXEL, fontSize: 32, color: '#fff', background: st.accent, borderRadius: 8, padding: '9px 22px', letterSpacing: 6}}>
            {st.cn} · {st.theme}
          </div>
          <div style={{fontFamily: 'Impact,"Arial Black",sans-serif', fontSize: enFs, color: INK, letterSpacing: -2, lineHeight: 1.02, transform: `scale(${titleS})`, transformOrigin: '0 0', textShadow: '0 2px 0 rgba(255,255,255,0.55), 0 10px 30px rgba(60,50,30,0.22)', marginTop: 10}}>
            {st.en}
          </div>
          {st.kw.map((k, i) => {
            const o = clamp01((L - (110 + i * 30)) / 25) * (1 - clamp01((L - 260) / 35));
            if (o <= 0) return null;
            return (
              <div key={k} style={{display: 'flex', alignItems: 'center', marginTop: 12, opacity: o, transform: `translateX(${(1 - o) * -30 * capDir}px)`}}>
                <div style={{width: 8, height: 36, background: st.accent, borderRadius: 4}} />
                <div style={{fontFamily: F_PIXEL, fontSize: 28, color: INK, marginLeft: 12, letterSpacing: 1}}>{k}</div>
              </div>
            );
          })}
          {(() => {
            const o = clamp01((L - 200) / 25) * (1 - clamp01((L - 260) / 35));
            if (o <= 0) return null;
            return (
              <div style={{fontFamily: F_PIXEL, fontSize: 32, fontWeight: 700, color: INK, marginTop: 14, opacity: o}}>{st.data}</div>
            );
          })()}
          <div style={{fontFamily: F_PIXEL, fontSize: 24, color: '#6b6455', marginTop: 12, paddingTop: 12, borderTop: `1px solid ${CARD_LINE}`}}>{st.sub}</div>
        </div>
      )}

      {/* 收束卡 */}
      {endO > 0 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center', opacity: endO}}>
          <div style={{display: 'inline-block', background: CARD, border: `1px solid ${CARD_LINE}`, borderRadius: 20, padding: '44px 80px', boxShadow: '0 20px 60px rgba(60,50,30,0.18)'}}>
            <div style={{fontFamily: 'Impact,"Arial Black",sans-serif', fontSize: 150, color: INK, letterSpacing: -3}}>BRICS</div>
            <div style={{fontFamily: F_PIXEL, fontSize: 54, color: '#8a6d1f', letterSpacing: 12, marginTop: 10}}>新兴世界的形状</div>
          </div>
        </div>
      )}
      {endFade > 0 && <div style={{position: 'absolute', inset: 0, background: PAPER, opacity: endFade}} />}
    </AbsoluteFill>
  );
};
