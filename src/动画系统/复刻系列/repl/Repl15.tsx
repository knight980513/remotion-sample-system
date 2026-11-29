import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Bg, F_BODY, F_HEAD, F_HEI, FilmLook, LightSweep, MaskRise, RevealText, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻15 v2：大模型训练成本（8.1s）
   GPU 阵列斜向波浪浮现（相机掠过）→ 摇镜沿波浪时间轴右移，
   节点（时钟/钞票/鲸鱼）带光晕弹入 → 切入卡通场景（推进） */

const DUR = 486;
const GREEN = '#b8e63c';

const waveY = (t: number) => 540 + Math.sin(t * Math.PI * 4) * 120;
const NODES = [
  {x: 260, t: 0.14, label: '80个小时', kind: 'clock' as const},
  {x: 1000, t: 0.38, label: '29.4万美元', kind: 'money' as const},
  {x: 1740, t: 0.62, label: '', kind: 'whale' as const},
];

export const Repl15: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rowP = (r: number) => easeOut(ss((f - 4 - r * 3) / 18));
  const textOut = 1 - ss((f - 100) / 24);
  const waveDraw = ss((f - 106) / 92);
  const nodePop = (at: number) => spring({frame: f - at, fps, config: {damping: 12, stiffness: 130, mass: 0.75}});
  const cartoonIn = ss((f - 338) / 62);
  const logosPop = spring({frame: f - 350, fps, config: {damping: 12, stiffness: 120}});
  const gridB = useBreath(3, 190, 5);

  const wavePath = (() => {
    const pts: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const x = -200 + (i / 120) * 3200;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x} ${waveY(i / 120)}`);
    }
    return pts.join(' ');
  })();

  return (
    <AbsoluteFill style={{backgroundColor: '#0c0e06', overflow: 'hidden', fontFamily: F_BODY}}>
      {/* ── 主舞台：相机从 GPU 阵列摇向波浪深处 ── */}
      <Stage from={-30} to={400} z={1} pad={26}
        cam={[[-30, 1.18, 80, -40], [140, 1.08, 0, 0], [300, 1.02, -560, 30], [400, 1.06, -640, 40]]}
        enterPush={0.07} exitPush={0.08} breath={5}>
        <Bg base="#131508" blobs={[
          ['rgba(140,170,60,0.14)', 30, 30, 46, 2],
          ['rgba(60,80,30,0.3)', 75, 70, 52, 6],
        ]} dark={0.08} />
        {/* 幽灵大字 */}
        <div style={{
          position: 'absolute', left: 60, top: 170,
          fontFamily: F_HEAD, fontSize: 310, fontWeight: 700,
          color: 'rgba(130,150,70,0.12)', letterSpacing: 44, whiteSpace: 'nowrap',
          opacity: ss((f - 150) / 54) * (1 - cartoonIn),
          transform: `translateX(0px)`,
        }}>
          深度求索
        </div>
        {/* GPU 阵列（反向视差：比相机移动慢） */}
        <div style={{
          position: 'absolute', left: -80, top: 140,
          opacity: (1 - cartoonIn * 0.85),
          transform: `translateX(${kf(f, [[-30, 0], [400, 320]])}px) translateY(${gridB.y}px)`,
        }}>
          {Array.from({length: 10}).map((_, r) => (
            <div key={r} style={{display: 'flex', marginBottom: 10, opacity: rowP(r)}}>
              {Array.from({length: 17}).map((_, c) => (
                <div key={c} style={{
                  width: 82, height: 52, marginRight: 8,
                  background: 'linear-gradient(160deg, #e2e2de 0%, #a8a8a4 45%, #70706c 100%)',
                  transform: `skewY(-6deg)`,
                  borderRadius: 3,
                  boxShadow: '0 7px 0 #3a3a36, 0 14px 24px rgba(0,0,0,0.55)',
                  position: 'relative',
                }}>
                  <div style={{position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: '55%', height: 8, backgroundColor: '#eeeee8', borderRadius: 2}} />
                </div>
              ))}
            </div>
          ))}
          {/* 荧光绿大字 */}
          <div style={{
            position: 'absolute', left: 280, top: 230, zIndex: 3,
            opacity: ss((f - 30) / 28) * textOut,
            fontFamily: 'Georgia, serif', fontSize: 122, fontWeight: 700, color: GREEN,
            letterSpacing: 6, lineHeight: 1.5, whiteSpace: 'nowrap',
            textShadow: '0 0 30px rgba(184,230,60,0.45), 4px 6px 0 rgba(20,30,6,0.8)',
          }}>
            512张<br />H800GPU
          </div>
        </div>

        {/* 波浪时间轴（相机横移的主景） */}
        <svg width={3400} height={1080} viewBox="0 0 3400 1080" style={{position: 'absolute', left: 0, top: 0}}>
          <path d={wavePath} fill="none" stroke={GREEN} strokeWidth={5.5} strokeLinecap="round"
            strokeDasharray={3700} strokeDashoffset={3700 * (1 - waveDraw)}
            style={{filter: 'drop-shadow(0 0 12px rgba(184,230,60,0.4))'}} />
        </svg>
        {NODES.map((n, i) => {
          const p = nodePop(132 + i * 46);
          if (p <= 0) return null;
          const b = 0;
          return (
            <div key={i} style={{
              position: 'absolute', left: n.x, top: waveY(n.t) - 116,
              transform: `translateX(-50%) translateY(${b * 4}px) scale(${0.5 + 0.5 * p})`,
              opacity: clamp01(p * 2), textAlign: 'center',
            }}>
              <div style={{filter: `drop-shadow(0 0 24px rgba(184,230,60,${0.25 * p}))`}}>
                {n.kind === 'clock' ? (
                  <svg width={132} height={132} viewBox="0 0 130 130">
                    <circle cx={65} cy={65} r={60} fill="#f0ede4" stroke="#1a1a14" strokeWidth={7} />
                    {Array.from({length: 12}).map((_, k) => (
                      <line key={k} x1={65 + 46 * Math.cos((k * Math.PI) / 6)} y1={65 + 46 * Math.sin((k * Math.PI) / 6)}
                        x2={65 + 54 * Math.cos((k * Math.PI) / 6)} y2={65 + 54 * Math.sin((k * Math.PI) / 6)} stroke="#1a1a14" strokeWidth={3} />
                    ))}
                    <line x1={65} y1={65} x2={65} y2={28} stroke="#1a1a14" strokeWidth={5} />
                    <line x1={65} y1={65} x2={92} y2={78} stroke="#1a1a14" strokeWidth={4} />
                  </svg>
                ) : n.kind === 'money' ? (
                  <svg width={190} height={120} viewBox="0 0 190 120">
                    {[0, 1, 2].map((k) => (
                      <g key={k} transform={`translate(${20 + k * 46},${62 - k * 14}) rotate(${-4 + k * 4})`}>
                        <rect width={110} height={52} rx={4} fill="#e2ead8" stroke="#6a7a5a" strokeWidth={2} />
                        <ellipse cx={55} cy={26} rx={20} ry={24} fill="none" stroke="#6a7a5a" strokeWidth={2} />
                      </g>
                    ))}
                  </svg>
                ) : (
                  <div style={{
                    width: 170, height: 170, borderRadius: '50%',
                    background: 'radial-gradient(circle at 35% 30%, #ffffff, #e2e2de)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 18px 44px rgba(0,0,0,0.5)',
                  }}>
                    <svg width={110} height={110} viewBox="0 0 110 110">
                      <path d="M 20 70 C 20 40 45 25 68 30 C 88 34 95 50 92 62 L 20 62 Z" fill="#3b4fc0" />
                      <path d="M 60 62 L 92 62 L 78 84 Z" fill="#3b4fc0" />
                      <circle cx={74} cy={42} r={5} fill="#fff" />
                      <path d="M 30 42 Q 40 30 55 34" fill="none" stroke="#3b4fc0" strokeWidth={5} strokeLinecap="round" />
                    </svg>
                  </div>
                )}
              </div>
              {n.label ? (
                <div style={{marginTop: 16, fontFamily: F_HEI, fontSize: 31, fontWeight: 700, color: GREEN, whiteSpace: 'nowrap', textShadow: '0 2px 10px rgba(0,0,0,0.6)'}}>
                  {n.label}
                </div>
              ) : null}
            </div>
          );
        })}
        <LightSweep opacity={0.05} period={420} />
      </Stage>

      {/* ── 卡通场景（推进） ── */}
      <Stage from={394} to={DUR + 40} z={4} pad={22}
        cam={[[394, 1.16, -50, -20], [486, 1.04, 30, 10]]} enterPush={0.08} breath={4}>
        <AbsoluteFill style={{display: 'flex'}}>
          <div style={{flex: 1.2, background: 'linear-gradient(180deg, #c8a888 0%, #e8d8b8 55%, #8aa878 100%)'}} />
          <div style={{flex: 1, background: 'linear-gradient(180deg, #5a7a9a 0%, #7a9a68 100%)'}} />
        </AbsoluteFill>
        {/* 公司名单圆标 */}
        <div style={{
          position: 'absolute', left: 200, top: 16,
          width: 340, height: 340, borderRadius: '50%',
          background: 'radial-gradient(circle at 35% 30%, #ffffff, #eae8e0)',
          transform: `scale(${0.5 + 0.5 * logosPop})`, opacity: clamp01(logosPop * 2),
          boxShadow: '0 24px 60px rgba(0,0,0,0.4)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 7,
        }}>
          {[
            {t: 'NVIDIA', c: '#3a7a12', s: 35},
            {t: 'Broadcom', c: '#c0392b', s: 26},
            {t: 'Google', c: '#4285f4', s: 35},
            {t: 'Microsoft', c: '#5a5a5a', s: 28},
            {t: 'ORACLE', c: '#c0392b', s: 26},
          ].map((l) => (
            <span key={l.t} style={{fontFamily: F_HEI, fontWeight: 700, fontSize: l.s, color: l.c}}>{l.t}</span>
          ))}
        </div>
        {/* deepseek 圆标 */}
        <div style={{
          position: 'absolute', right: 190, bottom: 130,
          width: 136, height: 136, borderRadius: '50%',
          background: 'radial-gradient(circle at 35% 30%, #ffffff, #e6e6e2)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          transform: `scale(${0.5 + 0.5 * logosPop})`, opacity: clamp01(logosPop * 2),
          boxShadow: '0 16px 40px rgba(0,0,0,0.35)',
        }}>
          <svg width={72} height={72} viewBox="0 0 110 110">
            <path d="M 20 70 C 20 40 45 25 68 30 C 88 34 95 50 92 62 L 20 62 Z" fill="#3b4fc0" />
            <path d="M 60 62 L 92 62 L 78 84 Z" fill="#3b4fc0" />
          </svg>
          <span style={{fontFamily: F_BODY, fontSize: 17, color: '#3b4fc0', fontWeight: 700}}>deepseek</span>
        </div>
      </Stage>

      <Sub size={43} subs={[
        [0, 54, '这家公司用512'],
        [58, 108, '被阉割过的中国特供版H800GPU'],
        [150, 240, '仅用了557.6万美元的算力成本'],
        [246, 330, '训练出一个大模型'],
        [420, 486, '直接引爆全球的算法'],
      ]} />
      <FilmLook grain={0.06} vig={0.3} />
    </AbsoluteFill>
  );
};

export const REPL15_DURATION = DUR;
