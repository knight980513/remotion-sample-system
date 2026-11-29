import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Bg, F_BODY, F_HEAD, F_HEI, F_KAI, FilmLook, LightSweep, MaskRise, RevealText, Ring, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻19 v2：对等关税（10.7s）
   标题故障入场 → 相机右移 + 缩小退为角标 → 四国卡对角波浪弹入
   （Ring 平滑扫出）→ 横移到撕纸数据卡（红箭头砸落） */

const DUR = 642;
const GREEN = '#8ed81c';

const StatueSvg: React.FC<{p: number}> = ({p}) => (
  <svg width={370} height={490} viewBox="0 0 360 480" style={{opacity: clamp01(p * 2)}}>
    <g fill="#7ab8a0">
      <path d="M 165 30 L 165 55 L 150 40 M 180 25 L 180 55 M 195 30 L 210 40 L 195 55" stroke="#7ab8a0" strokeWidth={6} fill="none" />
      <circle cx={180} cy={80} r={34} />
      <path d="M 200 100 L 245 30 L 258 38 L 216 112 Z" />
      <rect x={238} y={0} width={18} height={40} rx={6} />
      <ellipse cx={247} cy={-6} rx={20} ry={14} />
      <path d="M 150 112 L 212 112 L 250 240 L 236 470 L 120 470 L 112 240 Z" />
      <path d="M 150 130 L 112 170 L 120 230 L 150 210 Z" />
      <rect x={92} y={160} width={40} height={70} rx={4} />
    </g>
  </svg>
);

const PassedStamp: React.FC<{pop: number}> = ({pop}) => {
  if (pop <= 0) return null;
  return (
    <div style={{
      position: 'absolute', left: 1040, top: 190,
      transform: `rotate(-12deg) scale(${2.2 - backOut(pop, 1.2) * 1.2})`,
      opacity: clamp01(pop * 3),
      border: '10px double #c22a30', borderRadius: 20,
      color: '#c22a30', fontFamily: 'Georgia, serif', fontSize: 92, fontWeight: 700,
      padding: '10px 42px', letterSpacing: 8,
      mixBlendMode: 'screen',
      textShadow: '0 0 24px rgba(194,42,48,0.6)',
    }}>
      PASSED
      <div style={{position: 'absolute', inset: -14, border: '3px solid #c22a30', borderRadius: 26, opacity: 0.6}} />
    </div>
  );
};

/* 正确的国旗（欧盟 / 墨西哥 / 日本 / 加拿大） */
const Landmark: React.FC<{kind: string}> = ({kind}) => {
  if (kind === 'eu') {
    // 欧盟旗：蓝底 + 12 金星正圆排列
    return (
      <svg width="100%" height="100%" viewBox="0 0 120 120" style={{display: 'block'}}>
        <rect width="120" height="120" fill="#0b3d91" />
        {Array.from({length: 12}).map((_, i) => {
          const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
          const cx = 60 + Math.cos(a) * 38;
          const cy = 60 + Math.sin(a) * 38;
          return (
            <g key={i} transform={`translate(${cx},${cy})`}>
              {[0, 72, 144, 216, 288].map((ra) => (
                <polygon key={ra} points="0,-4.6 1.35,-1.42 4.37,-1.42 1.9,0.55 2.8,3.52 0,1.7 -2.8,3.52 -1.9,0.55 -4.37,-1.42 -1.35,-1.42"
                  fill="#FFCC00" transform={`rotate(${ra})`} />
              ))}
            </g>
          );
        })}
      </svg>
    );
  }
  if (kind === 'mexico') {
    // 墨西哥旗：绿白红三竖条 + 中心国徽（鹰叼蛇立于仙人掌，简化）
    return (
      <svg width="100%" height="100%" viewBox="0 0 120 120" style={{display: 'block'}}>
        <rect width="40" height="120" fill="#006847" />
        <rect x="40" width="40" height="120" fill="#ffffff" />
        <rect x="80" width="40" height="120" fill="#ce1126" />
        <g transform="translate(60,60)">
          <ellipse cx="0" cy="10" rx="17" ry="6" fill="#6b4e2e" opacity={0.55} />
          <path d="M 0 -18 C 8 -16 13 -8 12 0 C 11 8 4 13 -2 12 C -10 11 -14 4 -13 -4 C -12 -12 -7 -18 0 -18 Z" fill="#6b4e2e" />
          <path d="M -3 -14 C 2 -13 5 -8 4 -3 C 3 1 -1 3 -4 2 C -8 1 -10 -3 -9 -8 C -8 -12 -6 -14 -3 -14 Z" fill="#8a6a3e" />
          <path d="M -12 -2 C -16 2 -17 8 -14 12 C -10 10 -8 6 -9 1 Z" fill="#4a7a3a" />
          <path d="M 10 4 C 14 8 15 14 12 18 C 8 16 6 12 7 7 Z" fill="#4a7a3a" />
          <path d="M -1 -6 C 3 -4 5 0 4 4 L 0 6 C -2 2 -3 -3 -1 -6 Z" fill="#c8a03a" />
        </g>
      </svg>
    );
  }
  if (kind === 'japan') {
    // 日本旗：白底 + 正红日章
    return (
      <svg width="100%" height="100%" viewBox="0 0 120 120" style={{display: 'block'}}>
        <rect width="120" height="120" fill="#ffffff" />
        <circle cx="60" cy="60" r="30" fill="#bc002d" />
      </svg>
    );
  }
  // 加拿大旗：红白红 + 红枫叶
  return (
    <svg width="100%" height="100%" viewBox="0 0 120 120" style={{display: 'block'}}>
      <rect width="120" height="120" fill="#ffffff" />
      <rect width="30" height="120" fill="#d80621" />
      <rect x="90" width="30" height="120" fill="#d80621" />
      <g transform="translate(60,60) scale(1.55)" fill="#d80621">
        <path d="M 0 -22 L 3 -15 L 8 -17 L 6 -9 L 12 -11 L 10 -4 L 17 -4 L 11 2 L 16 6 L 6 8 L 7 15 L 1 11 L -1 20 L -3 11 L -9 15 L -8 8 L -18 6 L -12 2 L -19 -4 L -11 -4 L -13 -12 L -7 -9 L -9 -18 L -4 -15 Z" />
        <rect x="-1.6" y="8" width="3.2" height="14" />
      </g>
    </svg>
  );
};

const TornCard: React.FC<{x: number; y: number; pct: string; label: string; pop: number; arrowP: number; children: React.ReactNode}> = ({x, y, pct, label, pop, arrowP, children}) => {
  if (pop <= 0) return null;
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width: 570,
      opacity: clamp01(pop * 2),
      transform: `translateY(${(1 - backOut(pop, 1.4)) * -90}px) rotate(${(nz(x) - 0.5) * 2}deg)`,
    }}>
      <div style={{display: 'flex', alignItems: 'flex-start', gap: 12}}>
        <svg width={112} height={132} viewBox="0 0 110 130" style={{
          opacity: clamp01(arrowP * 2),
          transform: `translateY(${(1 - backOut(arrowP, 1.8)) * -60}px)`,
          filter: 'drop-shadow(0 10px 20px rgba(184,35,42,0.4))',
        }}>
          <polygon points="28,0 82,0 82,72 108,72 55,128 2,72 28,72" fill="#b8232a" />
          <polygon points="34,8 76,8 76,80 98,80 55,120 12,80 34,80" fill="none" stroke="#e8e6dc" strokeWidth={5} />
        </svg>
        <span style={{
          fontFamily: F_HEI, fontSize: 152, fontWeight: 700, lineHeight: 1,
          background: `linear-gradient(180deg, #d2f05a, ${GREEN})`,
          WebkitBackgroundClip: 'text', color: 'transparent',
          filter: 'drop-shadow(5px 7px 0 rgba(0,0,0,0.55))',
        }}>{pct}</span>
      </div>
      <div style={{
        position: 'relative', marginTop: -10, marginLeft: 30,
        width: 490, height: 255,
        clipPath: 'polygon(0% 12%, 4% 2%, 30% 8%, 55% 0%, 82% 6%, 100% 2%, 97% 40%, 100% 70%, 96% 98%, 70% 92%, 40% 100%, 12% 94%, 0% 100%, 3% 55%)',
        boxShadow: '0 24px 54px rgba(0,0,0,0.6)',
        overflow: 'hidden',
      }}>
        {children}
      </div>
      <MaskRise at={Math.round(x / 2)} y={22}>
        <div style={{fontFamily: F_HEAD, fontSize: 58, fontWeight: 700, marginLeft: 40, marginTop: 14, letterSpacing: 5, color: '#d8e8b0', textShadow: '3px 4px 0 rgba(0,0,0,0.65)'}}>
          {label}
        </div>
      </MaskRise>
    </div>
  );
};

export const Repl19: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const titleP = spring({frame: f - 2, fps, config: {damping: 12, stiffness: 120}});
  const shrink = ss((f - 86) / 30);          // 标题缩小退场
  const glitchJ = f < 70 && f % 14 < 3 ? (nz(f) - 0.5) * 16 : 0;
  const stampPop = spring({frame: f - 40, fps, config: {damping: 10, stiffness: 190, mass: 0.62}});
  const countryPop = (d: number) => spring({frame: f - d, fps, config: {damping: 11, stiffness: 140, mass: 0.78}});
  const countrySweep = (d: number) => ss((f - d) / 36);
  const stat1Pop = spring({frame: f - 276, fps, config: {damping: 13, stiffness: 110}});
  const arrow1 = ss((f - 302) / 24);
  const stat2Pop = spring({frame: f - 456, fps, config: {damping: 13, stiffness: 110}});
  const arrow2 = ss((f - 482) / 24);
  const factoryIn = ss((f - 340) / 44);
  const statB = useBreath(3, 190, 7);

  return (
    <AbsoluteFill style={{backgroundColor: '#141412', overflow: 'hidden'}}>
      {/* ── 标题舞台（相机：正面 → 右移缩小让位） ── */}
      <Stage from={-30} to={280} z={1} pad={22}
        cam={[[-30, 1.18, -30, -20], [90, 1.06, 0, 0], [300, 1.3, 520, -160]]}
        enterPush={0.06} exitPush={0.04} breath={4}>
        <Bg base="#151512" blobs={[
          ['rgba(142,216,28,0.06)', 40, 35, 46, 2],
          ['rgba(60,55,30,0.3)', 75, 70, 50, 6],
        ]} dark={0.1} />
        {/* 自由女神（随相机右移+缩小成角标） */}
        <div style={{
          position: 'absolute', left: '50%', top: 120,
          transform: `translateX(-50%) translateX(${glitchJ}px) scale(${(1 - shrink * 0.62)})`,
          transformOrigin: '50% 20%',
          opacity: 1 - shrink * 0.72,
        }}>
          <StatueSvg p={titleP} />
        </div>
        <div style={{
          position: 'absolute', left: '50%', top: 290,
          transform: `translateX(-50%) scale(${1 - shrink * 0.62})`,
          opacity: 1 - shrink * 0.72,
        }}>
          <svg width={430} height={430} viewBox="0 0 420 420">
            <circle cx={210} cy={210} r={190} fill="none" stroke={GREEN} strokeWidth={9} opacity={0.8} />
            <circle cx={210} cy={210} r={148} fill="none" stroke={GREEN} strokeWidth={5} opacity={0.35} />
          </svg>
        </div>
        <div style={{
          position: 'absolute', left: '50%', top: 86,
          transform: `translateX(-50%) translateX(${glitchJ}px) scale(${1 - shrink * 0.68})`,
          transformOrigin: '78% 10%',
          opacity: 1 - shrink * 0.78,
          whiteSpace: 'nowrap',
        }}>
          <div style={{
            fontFamily: F_HEI, fontSize: 242, fontWeight: 700, letterSpacing: 10,
            backgroundImage: 'repeating-linear-gradient(45deg, rgba(180,220,60,0.96) 0 4px, rgba(120,160,30,0.96) 4px 7px)',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
            filter: 'drop-shadow(7px 9px 0 rgba(25,35,8,0.85))',
          }}>
            对等关税
          </div>
        </div>
        <PassedStamp pop={stampPop * (1 - shrink)} />
        <MaskRise at={6} y={22}>
          <div style={{position: 'absolute', right: 60, top: 40, fontFamily: F_KAI, fontStyle: 'italic', fontSize: 42, fontWeight: 700, color: '#e8e6dc', letterSpacing: 4}}>
            八月：狼真的来了
          </div>
        </MaskRise>
      </Stage>

      {/* ── 四国关税卡（相机缓推 + 呼吸） ── */}
      <Stage from={86} to={DUR + 40} z={4} pad={18}
        cam={[[86, 1.12, -50, -20], [400, 1.02, 20, 10], [642, 1.08, -30, -10]]}
        enterPush={0.05} breath={3}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 392, display: 'flex', justifyContent: 'center', gap: 70}}>
          {[
            {pct: 15, label: '欧盟', icon: <Landmark kind="eu" />, d: 96},
            {pct: 20, label: '墨西哥', icon: <Landmark kind="mexico" />, d: 136},
            {pct: 20, label: '日本', icon: <Landmark kind="japan" />, d: 176},
            {pct: 35, label: '加拿大', icon: <Landmark kind="canada" />, d: 216},
          ].map((c, i) => {
            const p = countryPop(c.d);
            const b = 0; // 抖动已移除：卡片保持稳定
            return (
              <div key={c.label} style={{
                textAlign: 'center', width: 265,
                transform: `translateY(${(1 - p) * 40 + b * 3}px) scale(${0.6 + 0.4 * p})`,
                opacity: clamp01(p * 2),
              }}>
                <div style={{fontFamily: F_HEI, fontSize: 88, fontWeight: 700, color: GREEN, marginBottom: -20, textShadow: '0 6px 20px rgba(0,0,0,0.4)'}}>
                  {c.pct}%
                </div>
                <div style={{display: 'flex', justifyContent: 'center'}}>
                  <Ring size={205} pct={1} sweep={countrySweep(c.d)} color={GREEN} width={23}>
                    {c.icon}
                  </Ring>
                </div>
                <div style={{fontFamily: F_HEAD, fontSize: 42, fontWeight: 700, color: GREEN, marginTop: 12, letterSpacing: 5, textShadow: '0 3px 12px rgba(0,0,0,0.4)'}}>
                  {c.label}
                </div>
              </div>
            );
          })}
        </div>
        {/* 工厂背景 */}
        <AbsoluteFill style={{opacity: factoryIn, background: 'linear-gradient(180deg, #7a8288 0%, #9aa2a4 55%, #6a7274 100%)'}}>
          <div style={{position: 'absolute', left: 90, top: 300, width: 620, height: 320, backgroundColor: '#c8ccd0', border: '4px solid #8a9298'}} />
          <div style={{position: 'absolute', left: 640, top: 380, width: 70, height: 240, backgroundColor: '#8a9298'}} />
          <AbsoluteFill style={{background: 'rgba(16,16,12,0.35)'}} />
        </AbsoluteFill>
        {/* 撕纸数据卡 */}
        <TornCard x={100} y={40} pct="37%" label="德国汽车业" pop={stat1Pop} arrowP={arrow1}>
          <svg width="100%" height="100%" viewBox="0 0 480 250" style={{position: 'absolute', inset: 0}}>
            <rect width="480" height="250" fill="#b8ab92" />
            <g>
              <path d="M 40 190 L 52 150 Q 60 132 88 128 L 168 122 Q 196 124 210 144 L 222 168 Q 230 172 230 180 L 226 196 L 40 198 Z" fill="#1c1c1c" />
              <circle cx={86} cy={196} r={20} fill="#0a0a0a" />
              <circle cx={186} cy={196} r={20} fill="#0a0a0a" />
            </g>
            <g>
              <path d="M 220 200 L 230 164 Q 238 148 264 144 L 336 140 Q 362 142 374 160 L 386 182 Q 394 186 394 192 L 390 206 L 220 208 Z" fill="#f2f2f0" stroke="#b8b8b4" strokeWidth={2} />
              <circle cx={262} cy={206} r={19} fill="#2a2a2a" />
              <circle cx={352} cy={206} r={19} fill="#2a2a2a" />
            </g>
          </svg>
        </TornCard>
        <TornCard x={1160} y={40} pct="29%" label="法国农业品" pop={stat2Pop} arrowP={arrow2}>
          <svg width="100%" height="100%" viewBox="0 0 480 250" style={{position: 'absolute', inset: 0}}>
            <rect width="480" height="250" fill="#c2b498" />
            <path d="M 70 190 L 110 120 L 230 116 L 250 190 Z" fill="#e8c44a" stroke="#c8a02a" strokeWidth={3} />
            <circle cx={130} cy={160} r={9} fill="#c8a02a" />
            <circle cx={175} cy={145} r={7} fill="#c8a02a" />
            <circle cx={205} cy={168} r={8} fill="#c8a02a" />
            <rect x={330} y={60} width={34} height={52} rx={6} fill="#2a0e10" />
            <rect x={338} y={30} width={18} height={36} fill="#2a0e10" />
            <rect x={322} y={108} width={50} height={92} rx={10} fill="#38121a" />
            <rect x={330} y={124} width={34} height={46} fill="#e8e0d0" />
          </svg>
        </TornCard>
      </Stage>

      <Sub size={42} subs={[
        [0, 88, '特朗普喊了大半年的"对等关税"终于正式生效'],
        [96, 180, '包括欧洲老铁、贸易伙伴'],
        [186, 268, '征收10%至41%不等的关税'],
        [276, 360, '当月德国汽车对美销量就环比暴跌 37%'],
        [366, 452, '宝马、奔驰被迫暂停部分美国工厂的产能'],
        [458, 542, '法国的葡萄酒、奶酪对美出口额同比下滑 29%'],
        [548, 638, '具体的清单就太长了'],
      ]} />
      <FilmLook grain={0.07} vig={0.34} />
    </AbsoluteFill>
  );
};

export const REPL19_DURATION = DUR;
