import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {F_BODY, F_HEAD, F_HEI, FilmLook, LightSweep, MaskRise, RevealText, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻17 v2：反内卷章节（14.9s）
   开场人像圈穿越 → 饼图卡（扇区平滑扫出）→ 相机拉开成双圆对比 →
   绿图标弹入 → 红色警示扫过 → 公文滚动+红下划线 → 标题文件叠入 */

const DUR = 894;
const GREEN = '#8ed81c';

const CarSvg: React.FC<{p: number}> = ({p}) => (
  <svg width={300} height={150} viewBox="0 0 300 150" style={{opacity: clamp01(p * 2), transform: `translateY(${(1 - backOut(p, 1.5)) * 26}px)`}}>
    <path d="M 30 105 L 42 72 Q 52 52 84 48 L 190 44 Q 232 46 248 70 L 262 96 Q 272 100 272 110 L 268 122 L 226 124 A 24 24 0 1 0 178 124 L 112 124 A 24 24 0 1 0 64 124 L 34 122 Q 26 114 30 105 Z" fill="#f2f2f0" stroke="#c8c8c4" strokeWidth={3} />
    <path d="M 96 58 L 186 55 Q 214 57 226 72 L 236 88 L 88 92 Z" fill="#3a4650" />
    <circle cx={94} cy={124} r={22} fill="#1c1c1c" />
    <circle cx={94} cy={124} r={10} fill="#8a9298" />
    <circle cx={214} cy={124} r={22} fill="#1c1c1c" />
    <circle cx={214} cy={124} r={10} fill="#8a9298" />
  </svg>
);

const RobotSvg: React.FC<{p: number}> = ({p}) => (
  <svg width={300} height={200} viewBox="0 0 300 200" style={{opacity: clamp01(p * 2), transform: `translateY(${(1 - backOut(p, 1.5)) * 26}px)`}}>
    <rect x={100} y={170} width={110} height={22} rx={6} fill="#e8e8e4" stroke="#b8b8b4" strokeWidth={2} />
    <rect x={140} y={110} width={26} height={66} rx={8} fill="#f2f2f0" stroke="#c8c8c4" strokeWidth={2} transform="rotate(8 153 110)" />
    <rect x={130} y={56} width={24} height={70} rx={8} fill="#f2f2f0" stroke="#c8c8c4" strokeWidth={2} transform="rotate(-24 142 126)" />
    <circle cx={152} cy={112} r={14} fill="#e0e0dc" stroke="#b0b0ac" strokeWidth={2} />
    <rect x={88} y={40} width={58} height={16} rx={8} fill="#f2f2f0" stroke="#c8c8c4" strokeWidth={2} transform="rotate(-16 117 48)" />
    <path d="M 84 36 L 60 18 M 84 48 L 58 58" stroke="#9aa0a4" strokeWidth={9} strokeLinecap="round" />
  </svg>
);

const PieCard: React.FC<{p: number; size: number; pct: number; num: string; sub: string; sweep: number; warn?: number; children?: React.ReactNode}> = ({p, size, pct, num, sub, sweep, warn = 0, children}) => (
  <div style={{
    width: size, height: size, borderRadius: '50%', position: 'relative',
    opacity: clamp01(p * 2),
    transform: `scale(${0.85 + 0.15 * p})`,
    backgroundColor: '#b5b1a8',
    backgroundImage: 'linear-gradient(rgba(60,60,55,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(60,60,55,0.16) 1px, transparent 1px)',
    backgroundSize: `${size / 9}px ${size / 9}px`,
    overflow: 'hidden',
    boxShadow: '0 34px 90px rgba(0,0,0,0.6)',
  }}>
    <div style={{
      position: 'absolute', inset: 0,
      background: `conic-gradient(#edebe3 0deg ${360 - pct * 3.6}deg, transparent ${360 - pct * 3.6}deg 360deg)`,
      transform: `rotate(-90deg) scale(${sweep})`,
    }} />
    <div style={{
      position: 'absolute', inset: 0,
      background: `conic-gradient(${GREEN} 0deg ${pct * 3.6}deg, transparent ${pct * 3.6}deg 360deg)`,
      transform: 'rotate(-90deg)',
      opacity: sweep,
      filter: 'drop-shadow(0 0 16px rgba(142,216,28,0.4))',
    }} />
    {children}
    <div style={{position: 'absolute', left: 0, right: 0, top: size * 0.12, textAlign: 'center', pointerEvents: 'none'}}>
      <div style={{fontFamily: 'Georgia, serif', fontSize: size * 0.15, fontWeight: 700, color: '#2a2a26', textShadow: '2px 2px 0 rgba(255,255,255,0.5)'}}>{num}</div>
      <div style={{fontFamily: F_HEAD, fontSize: size * 0.05, fontWeight: 700, color: '#3a3a34', marginTop: 6}}>{sub}</div>
    </div>
  </div>
);

const GIcon: React.FC<{kind: 'case' | 'target' | 'gears'; label: string; pop: number}> = ({kind, label, pop}) => {
  if (pop <= 0) return null;
  return (
    <div style={{textAlign: 'center', transform: `scale(${backOut(pop, 1.8)})`, opacity: clamp01(pop * 2)}}>
      <svg width={94} height={94} viewBox="0 0 92 92" style={{filter: 'drop-shadow(0 10px 22px rgba(120,180,20,0.3))'}}>
        {kind === 'case' ? (
          <g fill={GREEN}>
            <rect x={12} y={30} width={68} height={46} rx={7} />
            <path d="M 34 30 L 34 20 Q 34 14 40 14 L 52 14 Q 58 14 58 20 L 58 30" fill="none" stroke={GREEN} strokeWidth={7} />
            <rect x={12} y={48} width={68} height={7} fill="#3a4a12" />
          </g>
        ) : kind === 'target' ? (
          <g>
            <circle cx={46} cy={46} r={36} fill="none" stroke={GREEN} strokeWidth={9} />
            <circle cx={46} cy={46} r={16} fill={GREEN} />
            <line x1={46} y1={46} x2={84} y2={10} stroke={GREEN} strokeWidth={7} strokeLinecap="round" />
            <polygon points="88,2 90,18 74,14" fill={GREEN} />
          </g>
        ) : (
          <g fill={GREEN}>
            <circle cx={36} cy={40} r={20} />
            <circle cx={36} cy={40} r={8} fill="#141414" />
            <circle cx={68} cy={62} r={13} />
            <circle cx={68} cy={62} r={5} fill="#141414" />
          </g>
        )}
      </svg>
      <div style={{fontFamily: F_HEI, fontSize: 26, fontWeight: 700, color: GREEN, marginTop: 6}}>{label}</div>
    </div>
  );
};

export const Repl17: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const introP = spring({frame: f - 2, fps, config: {damping: 12, stiffness: 130}});
  const introOut = 1 - ss((f - 34) / 16);
  const c1In = ss((f - 44) / 28);
  const sweep1 = ss((f - 58) / 38);
  const numP1 = ss((f - 90) / 18);
  const carP = ss((f - 102) / 24);
  const dualT = ss((f - 178) / 34);
  const c1X = kf(f, [[178, 480], [212, 130]]);
  const c1S = kf(f, [[178, 1], [212, 0.62]]);
  const c2In = ss((f - 196) / 30);
  const sweep2 = ss((f - 210) / 36);
  const numP2 = ss((f - 238) / 18);
  const robotP = ss((f - 246) / 24);
  const arrowP = spring({frame: f - 268, fps, config: {damping: 11, stiffness: 140, mass: 0.75}});
  const iconP = (d: number) => spring({frame: f - d, fps, config: {damping: 11, stiffness: 140, mass: 0.75}});
  const warnIn = ss((f - 452) / 26);
  const presenterP = spring({frame: f - 538, fps, config: {damping: 12, stiffness: 120}});
  const docIn = ss((f - 648) / 26);
  const scroll = ss((f - 662) / 56);
  const underline = ss((f - 690) / 28);
  const docZoom = ss((f - 716) / 34);
  const docScale = kf(f, [[716, 1.9], [750, 1]]);
  const docY = kf(f, [[716, 420], [750, 0]]);
  const doc2In = ss((f - 776) / 28);
  const gridIn = ss((f - 826) / 32);
  const blueprintB = useBreath(3, 210, 11);

  const docLines = [
    'Recently, an industry association released an initiative on',
    'maintaining fair competition order and promoting healthy',
    'development. Since May 23, one automaker took the lead in',
    'launching deep price cuts, and many followed, sparking a new',
    'round of "price war" panic. Disorderly price wars worsen',
    'involution-style competition, squeeze profit margins,',
    'affect product quality and after-sales service, and harm',
    'consumer rights and industry health.',
  ];

  return (
    <AbsoluteFill style={{backgroundColor: '#171715', overflow: 'hidden'}}>
      {/* ── 主舞台：图纸底 + 相机（近景→拉开→缓移） ── */}
      <Stage from={-30} to={660} z={1} pad={26}
        cam={[[-30, 1.2, -60, -40], [180, 1.04, 0, 0], [400, 1.08, 40, -20], [660, 1.16, -40, 20]]}
        enterPush={0.07} exitPush={0.08} breath={4}>
        <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: 0.32, transform: `translate(${blueprintB.x}px, ${blueprintB.y}px)`}}>
          {[0, 1, 2].map((i) => (
            <g key={i} stroke="#5a5f66" strokeWidth={1.5} fill="none" opacity={0.8 - i * 0.2}>
              <circle cx={1250 + i * 160} cy={180 + i * 120} r={200 - i * 40} />
              <circle cx={1250 + i * 160} cy={180 + i * 120} r={90 - i * 20} />
              <rect x={1120 + i * 150} y={560 + i * 90} width={300 - i * 60} height={180 - i * 40} />
              <line x1={1100 + i * 160} y1={300 + i * 100} x2={1600 + i * 100} y2={240 + i * 140} />
            </g>
          ))}
        </svg>
        <MaskRise at={40} y={26}>
          <div style={{position: 'absolute', right: 60, top: 44, fontFamily: F_HEAD, fontSize: 40, fontWeight: 700, color: '#d8d6cc', letterSpacing: 4}}>
            五月："反内卷"进行时
          </div>
        </MaskRise>

        {/* 开场人像圆（穿越消失） */}
        <div style={{position: 'absolute', left: '50%', top: 130, transform: `translateX(-50%) scale(${(0.6 + 0.4 * introP) * (1 + introOut * 0.5)})`, opacity: introP * introOut}}>
          <div style={{width: 430, height: 430, borderRadius: '50%', overflow: 'hidden', border: '5px solid #d8d6cc', background: 'linear-gradient(180deg, #5a6a72, #3a4a52)', boxShadow: '0 30px 80px rgba(0,0,0,0.6)'}}>
            <div style={{position: 'absolute', left: '50%', top: 92, transform: 'translateX(-50%)', width: 122, height: 122, borderRadius: '50%', backgroundColor: '#d8c0a4'}} />
            <div style={{position: 'absolute', left: '50%', top: 214, transform: 'translateX(-50%)', width: 234, height: 226, borderRadius: '52px 52px 0 0', backgroundColor: '#7a9ab8'}} />
          </div>
        </div>

        {/* 饼图卡1（位置+缩放由相机拉开控制） */}
        <div style={{position: 'absolute', left: c1X - 265, top: 250}}>
          <div style={{transform: `scale(${c1S})`, transformOrigin: 'center'}}>
            <PieCard p={c1In} size={530} pct={3.9} sweep={sweep1}
              num={numP1 > 0.3 ? '3.9%' : ''} sub={numP1 > 0.5 ? '2025·1-4月利润率' : ''}>
              <div style={{position: 'absolute', left: '50%', bottom: 44, transform: 'translateX(-50%)'}}>
                <CarSvg p={carP} />
              </div>
              {warnIn > 0 ? (
                <div style={{position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden'}}>
                  <div style={{
                    position: 'absolute', left: '10%', bottom: 24, width: 310, height: 150,
                    background: 'radial-gradient(ellipse at 50% 60%, rgba(200,30,30,0.6), transparent 75%)',
                    opacity: warnIn * 0.9,
                  }} />
                  <svg width={130} height={120} viewBox="0 0 130 120" style={{position: 'absolute', left: 30, bottom: 56}}>
                    <path d="M 110 10 C 70 30 40 60 30 96" fill="none" stroke="#c81e1e" strokeWidth={12}
                      strokeLinecap="round" strokeDasharray={130} strokeDashoffset={130 * (1 - warnIn)} />
                    <polygon points="24,116 12,84 48,92" fill="#c81e1e" />
                  </svg>
                </div>
              ) : null}
            </PieCard>
          </div>
        </div>

        {/* 饼图卡2 */}
        <div style={{position: 'absolute', left: 1170, top: 185}}>
          <PieCard p={c2In} size={630} pct={4.87} sweep={sweep2}
            num={numP2 > 0.3 ? '4.87%' : ''} sub={numP2 > 0.5 ? '工业平均利润率' : ''}>
            <div style={{position: 'absolute', left: '50%', bottom: 28, transform: 'translateX(-50%)'}}>
              <RobotSvg p={robotP} />
            </div>
          </PieCard>
        </div>

        {/* 中间箭头 */}
        <div style={{position: 'absolute', left: 830, top: 415, transform: `scale(${0.5 + 0.5 * arrowP})`, opacity: clamp01(arrowP * 2)}}>
          <svg width={155} height={135} viewBox="0 0 150 130">
            <polygon points="10,65 70,15 70,42 142,42 142,88 70,88 70,115" fill="#eceae2" stroke="#3a3a34" strokeWidth={4} />
          </svg>
        </div>

        {/* 绿图标组 */}
        <div style={{position: 'absolute', left: 90, bottom: 90, display: 'flex', gap: 48, alignItems: 'flex-end'}}>
          <GIcon kind="case" label="管理" pop={iconP(352)} />
          <GIcon kind="target" label="营销" pop={iconP(376)} />
          <GIcon kind="gears" label="生产" pop={iconP(400)} />
        </div>

        {/* 讲解员圆窗 */}
        <div style={{position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * presenterP})`, opacity: clamp01(presenterP * 2)}}>
          <div style={{width: 390, height: 390, borderRadius: '50%', overflow: 'hidden', background: 'linear-gradient(180deg, #6a7a82, #4a5a62)', boxShadow: '0 30px 80px rgba(0,0,0,0.55)'}}>
            <div style={{position: 'absolute', left: '50%', top: 82, transform: 'translateX(-50%)', width: 112, height: 112, borderRadius: '50%', backgroundColor: '#d8c0a4'}} />
            <div style={{position: 'absolute', left: '50%', top: 194, transform: 'translateX(-50%)', width: 214, height: 204, borderRadius: '48px 48px 0 0', backgroundColor: '#8aa8c4'}} />
          </div>
        </div>
      </Stage>

      {/* ── 公文舞台（推近→拉远→标题叠入） ── */}
      <Stage from={652} to={DUR + 40} z={5} pad={24}
        cam={[[652, 1.18, 0, -60], [750, 1.0, 0, 0], [894, 1.06, 20, -10]]}
        enterPush={0.07} breath={2.5}>
        <AbsoluteFill style={{backgroundColor: '#e8e6e0'}} />
        <div style={{
          position: 'absolute', left: '50%', top: 70,
          transform: `translateX(-50%) scale(${docScale}) translateY(${docY}px)`,
          transformOrigin: 'top center',
          width: 1310, backgroundColor: '#f7f6f1',
          boxShadow: '0 40px 100px rgba(0,0,0,0.3)',
          padding: '60px 90px',
        }}>
          <div style={{textAlign: 'center', fontFamily: F_HEAD, fontSize: 38, fontWeight: 700, color: '#1a1a1a', letterSpacing: 2, borderBottom: '3px solid #b8302a', paddingBottom: 18, lineHeight: 1.6}}>
            关于维护公平竞争秩序 促进行业健康发展的倡议
          </div>
          <div style={{overflow: 'hidden', height: 560, marginTop: 30}}>
            <div style={{transform: `translateY(${kf(f, [[662, 0], [716, -190]])}px)`}}>
              {docLines.map((l, i) => (
                <p key={i} style={{fontFamily: F_BODY, fontSize: 33, color: '#2a2a2a', lineHeight: 1.9, margin: '0 0 6px', textIndent: '2em', whiteSpace: 'nowrap'}}>
                  {l}
                </p>
              ))}
              <div style={{position: 'relative', marginTop: 8}}>
                <div style={{
                  position: 'absolute', left: -6, bottom: 2, height: 5, width: `${underline * 104}%`,
                  background: 'linear-gradient(90deg, #d0342c, #b82420)', borderRadius: 3,
                  boxShadow: '0 2px 8px rgba(200,50,40,0.4)',
                }} />
                <p style={{fontFamily: F_BODY, fontSize: 33, color: '#2a2a2a', lineHeight: 1.9, textIndent: '2em', whiteSpace: 'nowrap', margin: 0}}>
                  disorderly "price war" competition must stop.
                </p>
              </div>
            </div>
          </div>
        </div>
        {/* 标题文件叠入 */}
        <div style={{
          position: 'absolute', left: '50%', top: 402, width: 1420,
          transform: `translateX(-50%) translateY(${(1 - easeOut(doc2In)) * 110}px) rotate(${(1 - doc2In) * 1.5}deg)`,
          opacity: doc2In, zIndex: 13,
        }}>
          <div style={{
            background: 'linear-gradient(160deg, #f8f7f2, #efeee8)',
            boxShadow: '0 30px 80px rgba(0,0,0,0.4)',
            padding: '46px 72px', borderTop: '6px solid #b8302a',
          }}>
            <div style={{fontFamily: F_HEAD, fontSize: 48, fontWeight: 700, color: '#141414', lineHeight: 1.6, letterSpacing: 1}}>
              中国商务部：针对汽车业"内卷式"竞争 加强综合整治与合规引导
            </div>
            <div style={{fontFamily: F_BODY, fontSize: 24, color: '#8a8a86', marginTop: 16}}>
              2025年06月05日 18:36　来源：中国新闻网
            </div>
          </div>
        </div>
        {/* 半调图片网格 */}
        <div style={{position: 'absolute', left: '50%', bottom: -16, transform: 'translateX(-50%)', display: 'flex', gap: 18, opacity: gridIn, zIndex: 13}}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{
              width: 330, height: 200,
              backgroundColor: '#2a2438',
              backgroundImage: 'radial-gradient(circle, rgba(230,225,235,0.25) 1.5px, transparent 1.8px)',
              backgroundSize: '6px 6px',
              transform: `translateY(${(1 - ss((f - 828 - i * 6) / 24)) * 70}px)`,
            }} />
          ))}
        </div>
        <LightSweep opacity={0.03} period={520} />
      </Stage>

      <Sub size={42} subs={[
        [0, 36, '咱不卷了'],
        [46, 138, '2025年刚刚4个月'],
        [144, 240, '整个汽车行业利润率降到只有3.9%'],
        [246, 300, '什么概念呢'],
        [306, 372, '造车作为工业皇冠上的明珠'],
        [378, 440, '利润率低于工业平均水平'],
        [446, 510, '车企但凡在管理、营销、生产上'],
        [516, 576, '遇到点小意外'],
        [582, 646, '当然很多车企不出意外也亏钱'],
        [652, 716, '5月之后国内的思路变了'],
        [722, 790, '工信部等多部委及行业商协会接连发声'],
        [796, 888, '反内卷成了行业共识'],
      ]} />
      <FilmLook grain={0.06} vig={0.28} />
    </AbsoluteFill>
  );
};

export const REPL17_DURATION = DUR;
