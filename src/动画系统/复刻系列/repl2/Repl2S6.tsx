import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, backOut, kf} from '../repl/kit';
import {FontInjector, F_PIXEL} from './kit2';
import {CHINA_PROV, CHINA_DASH} from './repl2-china-data';

/* ============================================================
   Repl2S6 — 《中国电力》PPT 动效复刻秀（40s / 2400f / 60fps）
   真实文案 × 代码动效，PPT 手法对照表：
   · 片头缩放＋打字机＋擦除线（＋缓慢推镜）
   · 飞入 cascade＋变色强调（光伏·增速第一）
   · 柱状擦除生长＋数字滚动＋胜者变色（火电·半壁江山）
   · 折线擦除绘制＋跟随标签（十年 5.8→10 万亿度）
   · 地图巡游：北仑→三峡→塔拉滩，路线生长＋跟拍＋标注 cascade
   · morph 交接 ×4（标题→榜首／数值→折线／峰值→地图／塔拉滩→聚合体）
   · 圆形→方形 morph＋kinetic typo＋Logo 演绎收官
   全部 smootherstep；镜头只在事件段运动；退场必清场。
   ============================================================ */

export const REPL2_S6_DURATION = 2400;

const INK = '#eef2f7';
const DIM = '#9fb4d8';
const GREEN = '#35d9a4';
const BLUE = '#5aa7ff';
const YELLOW = '#ffd34d';

const hexLerp = (a: string, b: string, t: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
};

/* ---------- 地图投影（与舞台同源：63px/度） ---------- */
const MAP_DW = 1150;
const MAP_K = MAP_DW / 4095;
const MAP_L = 960 - MAP_DW / 2;
const MAP_T = 560 - (3339 * MAP_K) / 2;
const ex = (lon: number) => MAP_L + (lon - 72) * 63 * MAP_K;
const ey = (lat: number) => MAP_T + (56 - lat) * 63 * MAP_K;

const STN = {
  bl: {lon: 121.85, lat: 29.9, name: '北仑', sub: '火电第一', at: 1650},
  sx: {lon: 111.0, lat: 30.83, name: '三峡', sub: '水电第一', at: 1710},
  tlt: {lon: 100.6, lat: 36.0, name: '塔拉滩', sub: '光伏第一', at: 1790},
};
const P_BL: [number, number] = [ex(121.85), ey(29.9)];
const P_SX: [number, number] = [ex(111.0), ey(30.83)];
const P_TLT: [number, number] = [ex(100.6), ey(36.0)];

/* 地图相机（2D 平移＋推拉，无摇晃；供舞台与过桥共用） */
const mapCam = (f: number): {panX: number; panY: number; s: number} => {
  const tx = kf(f, [[1380, 960], [1470, 960], [1560, 960], [1640, P_BL[0]], [1700, P_SX[0]], [1780, P_TLT[0]], [1880, 960]]);
  const ty = kf(f, [[1380, 560], [1470, 560], [1560, 560], [1640, P_BL[1]], [1700, P_SX[1]], [1780, P_TLT[1]], [1880, 560]]);
  const s = kf(f, [[1380, 0.8], [1470, 1.0], [1560, 1.0], [1640, 1.3], [1700, 1.3], [1780, 1.3], [1880, 1.0], [1920, 1.0]]);
  return {panX: tx - (760 - 960) / s, panY: ty - (600 - 540) / s, s};
};
const mapToScreen = (q: [number, number], f: number): [number, number] => {
  const c = mapCam(f);
  return [960 + c.s * (q[0] - c.panX), 540 + c.s * (q[1] - c.panY)];
};

/* ---------- 静态底 ---------- */
const Stage: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: '#0b0e14', overflow: 'hidden'}}>
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
      <g stroke="rgba(255,255,255,0.055)" strokeWidth={1}>
        {Array.from({length: 12}, (_, i) => (
          <line key={`v${i}`} x1={160 * (i + 1)} y1={0} x2={160 * (i + 1)} y2={1080} />
        ))}
        {Array.from({length: 8}, (_, i) => (
          <line key={`h${i}`} x1={0} y1={135 * (i + 1)} x2={1920} y2={135 * (i + 1)} />
        ))}
      </g>
    </svg>
    <AbsoluteFill style={{background: 'radial-gradient(120% 100% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />
  </AbsoluteFill>
);

const Tag: React.FC<{f: number; a: number; b: number; no: string; name: string}> = ({f, a, b, no, name}) => {
  const op = ss((f - a) / 14) * (1 - ss((f - (b - 18)) / 18));
  if (op <= 0.01) return null;
  return (
    <div style={{position: 'absolute', left: 56, top: 44, opacity: op, fontFamily: F_PIXEL}}>
      <span style={{fontSize: 34, color: GREEN, letterSpacing: 4}}>{no}</span>
      <span style={{fontSize: 34, color: DIM, letterSpacing: 6, marginLeft: 18}}>{name}</span>
    </div>
  );
};

/* ---------- A · 片头（0–240）：缩放＋打字机＋擦除＋推镜 ---------- */
const SegTitle: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 0 || f > 240) return null;
  const out = ss((f - 190) / 28);
  const titleOut = 1 - ss((f - 165) / 28); // 标题提前退场，交给过桥 H1
  const zin = ss((f - 10) / 40);
  const push = 1 + 0.06 * ss((f - 20) / 160);
  const line = ss((f - 60) / 60);
  const typed = '火电 · 水电 · 核电 · 风电 · 光伏'.slice(0, Math.floor((f - 50) / 4) + 1);
  const sub = ss((f - 140) / 30);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '960px 540px'}}>
        <div
          style={{
            position: 'absolute', left: 0, right: 0, top: 400, textAlign: 'center',
            fontFamily: F_PIXEL, fontSize: 118, color: INK, letterSpacing: 14,
            opacity: zin * titleOut, transform: `scale(${lerp(1.5, 1, zin)})`,
            textShadow: '0 6px 30px rgba(0,0,0,0.8)',
          }}
        >
          中国电力
        </div>
        <div style={{position: 'absolute', left: 960 - 300 * line, top: 566, width: 600 * line, height: 4, background: GREEN, boxShadow: '0 0 18px rgba(53,217,164,0.8)'}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 610, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 46, color: DIM, letterSpacing: 8}}>
          {typed}
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 700, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 40, color: GREEN, letterSpacing: 6, opacity: sub}}>
          2024 · 发电总量首破十万亿度
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- 过桥 H1：标题 morph 成榜首（200–600） ---------- */
const BridgeH1: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 200 || f > 600) return null;
  const e = ss((f - 200) / 80);
  const out = ss((f - 560) / 36);
  return (
    <div
      style={{
        position: 'absolute', left: 960, top: lerp(459, 190, e), opacity: 1 - out,
        transform: 'translate(-50%,-50%)', fontFamily: F_PIXEL,
        fontSize: lerp(118, 50, e), color: INK, letterSpacing: lerp(14, 8, e),
        textShadow: '0 6px 30px rgba(0,0,0,0.8)', whiteSpace: 'nowrap',
      }}
    >
      中国电力
    </div>
  );
};

/* ---------- B · 电源榜单 cascade（240–600） ---------- */
const SRC_ROWS = [
  {name: '火电', v: '60%', hot: false},
  {name: '水电', v: '13.6%', hot: false},
  {name: '风电', v: '9.9%', hot: false},
  {name: '光伏', v: '8.3%', hot: true},
  {name: '核电', v: '4.5%', hot: false},
];
const SegList: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 240 || f > 600) return null;
  const out = ss((f - 560) / 35);
  const hot = ss((f - 470) / 25);
  const bump = 1 + 0.07 * Math.sin(hot * Math.PI);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(90,167,255,0.10), transparent 55%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 262, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 40, color: DIM, letterSpacing: 8, opacity: ss((f - 280) / 20)}}>
        五大电源 · 占比 2024
      </div>
      {SRC_ROWS.map((t, i) => {
        const p = ss((f - (300 + i * 24)) / 20);
        if (p <= 0) return null;
        return (
          <div key={t.name} style={{position: 'absolute', left: 300 + lerp(-170, 0, p), top: 348 + i * 104, display: 'flex', alignItems: 'center', gap: 26, opacity: p, transform: t.hot ? `scale(${bump})` : undefined, transformOrigin: 'left center'}}>
            <div style={{width: 22, height: 22, borderRadius: '50%', background: t.hot ? hexLerp(GREEN, YELLOW, hot) : GREEN, boxShadow: `0 0 16px ${GREEN}`}} />
            <div style={{fontFamily: F_PIXEL, fontSize: 56, color: t.hot ? hexLerp(INK, YELLOW, hot) : INK, letterSpacing: 6, width: 200}}>{t.name}</div>
            <div style={{fontFamily: F_PIXEL, fontSize: 56, color: t.hot ? hexLerp(DIM, YELLOW, hot) : DIM, letterSpacing: 2}}>{t.v}</div>
            {t.hot && hot > 0.5 && (
              <div style={{fontFamily: F_PIXEL, fontSize: 34, color: '#0b0e14', background: YELLOW, borderRadius: 10, padding: '4px 16px', letterSpacing: 4, opacity: hot}}>
                增速第一
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------- C · 占比柱状（600–1020） ---------- */
const CBARS = [
  {name: '火电', v: 60},
  {name: '水电', v: 13.6},
  {name: '风电', v: 9.9},
  {name: '光伏', v: 8.3},
  {name: '核电', v: 4.5},
];
const SegBars: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 600 || f > 1020) return null;
  const out = ss((f - 980) / 35);
  const axis = ss((f - 608) / 26);
  const baseX = 425;
  const baseY = 860;
  const maxH = 440;
  const bw = 150;
  const gap = 80;
  const winP = ss((f - 900) / 28);
  const winBump = 1 + 0.06 * Math.sin(winP * Math.PI);
  const fmt = (v: number, g: number) => (v >= 20 ? `${Math.round(v * g)}%` : `${(v * g).toFixed(1)}%`);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(53,217,164,0.10), transparent 60%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 64, color: INK, letterSpacing: 10, opacity: axis}}>
        一度电从哪里来
      </div>
      <div style={{position: 'absolute', left: baseX - 40, top: baseY, width: 1150, height: 4, background: 'rgba(255,255,255,0.75)', opacity: axis}} />
      {CBARS.map((b, i) => {
        const g = ss((f - (645 + i * 36)) / 75);
        if (g <= 0) return null;
        const h = (b.v / 60) * maxH * g;
        const isWin = i === 0;
        return (
          <div key={b.name}>
            <div
              style={{
                position: 'absolute', left: baseX + i * (bw + gap), top: baseY - h, width: bw, height: Math.max(1, h),
                background: isWin ? hexLerp('#2e7f8f', YELLOW, winP) : 'linear-gradient(180deg, #3f95f2, #1f6fd0)',
                borderRadius: '14px 14px 0 0', boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                transform: isWin && winP > 0 ? `scale(${winBump})` : undefined, transformOrigin: 'center bottom',
              }}
            />
            <div style={{position: 'absolute', left: baseX + i * (bw + gap), width: bw + 60, top: baseY - h - 72, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 50, color: isWin ? hexLerp(INK, YELLOW, winP) : INK, opacity: g, whiteSpace: 'nowrap'}}>
              {fmt(b.v, g)}
            </div>
            <div style={{position: 'absolute', left: baseX + i * (bw + gap), width: bw, top: baseY + 22, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 44, color: DIM, opacity: axis}}>
              {b.name}
            </div>
          </div>
        );
      })}
      {winP > 0.5 && (
        <div style={{position: 'absolute', left: 0, right: 0, top: 905, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 38, color: YELLOW, letterSpacing: 6, opacity: winP}}>
          火电 · 半壁江山
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------- 过桥 H2：火电数值飞入折线起点（980–1062） ---------- */
const BridgeH2: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 980 || f > 1064) return null;
  const e = ss((f - 980) / 80);
  const out = 1 - ss((f - 1052) / 12);
  const x = lerp(500, 300, e);
  const y = lerp(500, 733, e);
  return (
    <div
      style={{
        position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(1, 0.55, e)})`,
        fontFamily: F_PIXEL, fontSize: 44, color: YELLOW, background: '#1d2c47',
        border: '3px solid rgba(255,211,77,0.8)', borderRadius: 16, padding: '6px 20px',
        letterSpacing: 2, whiteSpace: 'nowrap', opacity: out, boxShadow: '0 0 24px rgba(255,211,77,0.4)',
      }}
    >
      火电 60%
    </div>
  );
};

/* ---------- D · 十年折线（1020–1380） ---------- */
const DECADE: [number, number][] = [
  [2015, 5.8], [2016, 6.0], [2017, 6.5], [2018, 7.0], [2019, 7.3],
  [2020, 7.6], [2021, 8.4], [2022, 8.9], [2023, 9.5], [2024, 10.0],
];
const DX0 = 300;
const DX1 = 1620;
const DY = (v: number) => 800 - ((v - 5) / 5) * 420;
const X_AT = (i: number) => DX0 + ((DX1 - DX0) / (DECADE.length - 1)) * i;
const yAtDec = (x: number): number => {
  for (let i = 0; i < DECADE.length - 1; i++) {
    const x0 = X_AT(i);
    const x1 = X_AT(i + 1);
    if (x >= x0 && x <= x1) return lerp(DY(DECADE[i][1]), DY(DECADE[i + 1][1]), (x - x0) / (x1 - x0));
  }
  return DY(10.0);
};
const SegLine: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 1020 || f > 1380) return null;
  const out = ss((f - 1340) / 35);
  const draw = ss((f - 1062) / 230);
  const push = 1 + 0.08 * ss((f - 1040) / 280);
  const tipX = DX0 + (DX1 - DX0) * draw;
  const tipY = yAtDec(tipX);
  const tipV = (5 + 5 * draw).toFixed(1);
  const pts = DECADE.map(([ , v], i) => `${X_AT(i)},${DY(v)}`).join(' ');
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '960px 540px'}}>
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(53,217,164,0.07), transparent 55%)'}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 64, color: INK, letterSpacing: 10}}>
          十年 · 从 5.8 到 10 万亿度
        </div>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
          <defs>
            <clipPath id="s6dec">
              <rect x={DX0} y={200} width={Math.max(0, (DX1 - DX0) * draw)} height={700} />
            </clipPath>
          </defs>
          {[380, 506, 632, 758].map((y) => (
            <line key={y} x1={DX0} y1={y} x2={DX1} y2={y} stroke="rgba(255,255,255,0.16)" strokeWidth={2} strokeDasharray="14 12" />
          ))}
          <line x1={DX0} y1={830} x2={DX1} y2={830} stroke="rgba(255,255,255,0.7)" strokeWidth={3} />
          {DECADE.map(([yr], i) => (
            <text key={yr} x={X_AT(i)} y={872} textAnchor="middle" fontSize={30} fill="#cfcfcf" fontFamily="Georgia, serif">
              {yr}
            </text>
          ))}
          <g clipPath="url(#s6dec)">
            <polyline points={pts} fill="none" stroke={GREEN} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
          </g>
        </svg>
        {draw > 0.02 && (
          <div style={{position: 'absolute', left: tipX - 15, top: tipY - 15, width: 30, height: 30, borderRadius: '50%', background: '#fff', boxShadow: '0 0 24px rgba(53,217,164,0.9)'}} />
        )}
        <div style={{position: 'absolute', left: tipX + 20, top: tipY - 70, fontFamily: F_PIXEL, fontSize: 46, color: GREEN, opacity: ss((f - 1120) / 20), whiteSpace: 'nowrap'}}>
          {tipV} 万亿度
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- 过桥 H3：峰值点飞成北仑标注（1340–1660） ---------- */
const BridgeH3: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 1340 || f > 1665) return null;
  const e = ss((f - 1340) / 80);
  const start: [number, number] = [1620, 380];
  const end = mapToScreen(P_BL, Math.min(f, 1650));
  const x = lerp(start[0], end[0], e);
  const y = lerp(start[1], end[1], e);
  const out = 1 - ss((f - 1640) / 25);
  return (
    <div style={{position: 'absolute', left: x - 13, top: y - 13, width: 26, height: 26, borderRadius: '50%', background: YELLOW, boxShadow: '0 0 26px rgba(255,211,77,0.9)', opacity: out}} />
  );
};

/* ---------- E · 电站巡游（1380–1920） ---------- */
const SegMap: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 1380 || f > 1920) return null;
  const fade = ss((f - 1380) / 40) * (1 - ss((f - 1880) / 38));
  const c = mapCam(f);
  const prog = ss((f - 1470) / 320);
  const flow = prog < 1 ? (f - 1470) * 0.004 : 0;
  const d = `M ${P_BL[0]} ${P_BL[1]} L ${P_SX[0]} ${P_SX[1]} L ${P_TLT[0]} ${P_TLT[1]}`;
  return (
    <AbsoluteFill style={{opacity: fade}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 60, color: INK, letterSpacing: 10}}>
        电站巡游 · 北仑 → 三峡 → 塔拉滩
      </div>
      <AbsoluteFill style={{transform: `translate(960px, 540px) scale(${c.s}) translate(${-c.panX}px, ${-c.panY}px)`, transformOrigin: '0 0'}}>
        <svg width={MAP_DW} height={3339 * MAP_K} viewBox="0 0 4095 3339" style={{position: 'absolute', left: MAP_L, top: MAP_T}}>
          <g fill="#1d2c47" stroke="rgba(120,160,220,0.55)" strokeWidth={10} strokeLinejoin="round"
            dangerouslySetInnerHTML={{__html: CHINA_PROV.map((p) => `<path d="${p.d}" />`).join(' ')}} />
          <g fill="rgba(200,215,235,0.5)" dangerouslySetInnerHTML={{__html: CHINA_DASH}} />
        </svg>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', left: 0, top: 0}}>
          <path d={d} fill="none" stroke={YELLOW} strokeWidth={7} strokeLinecap="round" strokeDasharray="18 14" pathLength={1} strokeDashoffset={1 - prog - flow} />
        </svg>
        {Object.values(STN).map((st) => {
          const x = ex(st.lon);
          const y = ey(st.lat);
          const pop = backOut(clamp01((f - st.at) / 14));
          const lp = ss((f - (st.at + 12)) / 16);
          return (
            <React.Fragment key={st.name}>
              {[0, 1].map((j) => {
                const t = f - st.at - j * 26;
                if (t < 0 || t > 95) return null;
                return (
                  <div key={j} style={{position: 'absolute', left: x - (14 + t), top: y - (14 + t), width: (14 + t) * 2, height: (14 + t) * 2, borderRadius: '50%', border: '4px solid rgba(255,211,77,0.9)', opacity: (1 - t / 95) * 0.85}} />
                );
              })}
              {pop > 0 && (
                <div style={{position: 'absolute', left: x - 13, top: y - 13, width: 26, height: 26, borderRadius: '50%', background: YELLOW, boxShadow: '0 0 26px rgba(255,211,77,0.9)', transform: `scale(${pop})`}} />
              )}
              {lp > 0 && (
                <div style={{position: 'absolute', left: x + 24, top: y - 96 + lerp(22, 0, lp), opacity: lp, whiteSpace: 'nowrap'}}>
                  <div style={{fontFamily: F_PIXEL, fontSize: 48, color: INK, letterSpacing: 4, textShadow: '2px 3px 0 rgba(0,0,0,0.85)'}}>{st.name}</div>
                  <div style={{fontFamily: F_PIXEL, fontSize: 34, color: YELLOW, letterSpacing: 4, marginTop: 2}}>{st.sub}</div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- 过桥 H4：塔拉滩光点膨胀成聚合体（1880–1970） ---------- */
const BridgeH4: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 1880 || f > 1970) return null;
  const e = ss((f - 1880) / 70);
  const start = mapToScreen(P_TLT, Math.min(f, 1910));
  const x = lerp(start[0], 590, e);
  const y = lerp(start[1], 530, e);
  const out = 1 - ss((f - 1950) / 20);
  const r = lerp(13, 60, e);
  return (
    <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: 'rgba(53,217,164,0.85)', boxShadow: '0 0 40px rgba(53,217,164,0.7)', opacity: out}} />
  );
};

/* ---------- F · 聚合 morph ＋ 三句 kinetic typo（1920–2220） ---------- */
const PHRASE = ['从三峡', '到塔拉滩', '点亮中国'];
const SegMorph: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 1920 || f > 2220) return null;
  const out = ss((f - 2180) / 36);
  const e = ss((f - 1938) / 135);
  const grow = 1 + 0.15 * Math.sin(ss((f - 1938) / 140) * Math.PI);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(90,167,255,0.08), transparent 50%)'}} />
      <div
        style={{
          position: 'absolute', left: 480, top: 420, width: 220, height: 220,
          borderRadius: lerp(110, 26, e), background: hexLerp(GREEN, BLUE, e),
          transform: `rotate(${e * 90}deg) scale(${f < 1938 || f > 2078 ? 1 : grow})`,
          boxShadow: '0 14px 44px rgba(0,0,0,0.5)', opacity: ss((f - 1928) / 18),
        }}
      />
      <div style={{position: 'absolute', left: 480, top: 680, width: 220, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 40, color: DIM, letterSpacing: 4}}>
        万站聚合
      </div>
      {PHRASE.map((w, i) => {
        const p = ss((f - (1962 + i * 17)) / 20);
        if (p <= 0) return null;
        const dir = i % 2 === 0 ? -1 : 1;
        return (
          <div key={w} style={{position: 'absolute', left: 1080 + lerp(520 * dir, 0, p), top: 350 + i * 150, fontFamily: F_PIXEL, fontSize: 104, color: i === 2 ? YELLOW : INK, letterSpacing: 10, opacity: p, whiteSpace: 'nowrap', textShadow: '3px 4px 0 rgba(0,0,0,0.85)'}}>
            {w}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------- G · 收官演绎（2220–2400） ---------- */
const SegEnd: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 2220) return null;
  const prog = ss((f - 2224) / 60);
  const flash = f >= 2312 && f <= 2324 ? Math.sin(((f - 2312) / 12) * Math.PI) * 0.5 : 0;
  const sub = ss((f - 2332) / 26);
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
        <circle cx={960} cy={460} r={150} fill="none" stroke={GREEN} strokeWidth={12} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog} strokeLinecap="round" />
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 660, display: 'flex', justifyContent: 'center', gap: 26}}>
        {'点亮神州'.split('').map((ch, i) => {
          const p = backOut(clamp01((f - (2282 + i * 9)) / 18));
          if (p <= 0) return null;
          return (
            <span key={i} style={{fontFamily: F_PIXEL, fontSize: 110, color: INK, letterSpacing: 6, transform: `scale(${p})`, textShadow: '3px 4px 0 rgba(0,0,0,0.85)'}}>
              {ch}
            </span>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 830, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 42, color: DIM, letterSpacing: 8, opacity: sub}}>
        火水核风光 · 世界第一
      </div>
      {flash > 0 && <AbsoluteFill style={{backgroundColor: '#fff', opacity: flash}} />}
    </AbsoluteFill>
  );
};

/* ---------- 主组合 ---------- */
export const Repl2S6: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{backgroundColor: '#0b0e14', overflow: 'hidden'}}>
      <FontInjector />
      <Stage />
      <SegTitle />
      <BridgeH1 />
      <SegList />
      <SegBars />
      <BridgeH2 />
      <SegLine />
      <BridgeH3 />
      <SegMap />
      <BridgeH4 />
      <SegMorph />
      <SegEnd />
      <Tag f={f} a={8} b={240} no="01" name="片头缩放 ＋ 打字机" />
      <Tag f={f} a={248} b={600} no="02" name="电源榜单 cascade" />
      <Tag f={f} a={608} b={1020} no="03" name="一度电从哪里来" />
      <Tag f={f} a={1028} b={1380} no="04" name="十年折线" />
      <Tag f={f} a={1388} b={1920} no="05" name="电站巡游" />
      <Tag f={f} a={1928} b={2220} no="06" name="聚合 ＋ 点亮中国" />
      <Tag f={f} a={2228} b={2400} no="07" name="收官演绎" />
    </AbsoluteFill>
  );
};
