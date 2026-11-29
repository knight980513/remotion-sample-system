import React from 'react';
import {AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {F_BODY, F_HEAD, F_HEI, FilmLook, LightSweep, MaskRise, RevealText, Sub, Stage, backOut, clamp01, easeOut, nz, snz, ss, useBreath} from './kit';

/* 复刻12 v2：两条人生路径对比（4.7s）
   相机缓推 + 左右轻微摇移；吊牌物理摆动（阻尼衰减）；
   人物呼吸；撕纸标签砸落 */

const DUR = 282;

/* 撕纸标签 */
const TornLabel: React.FC<{text: string; color: string; pop: number}> = ({text, color, pop}) => {
  if (pop <= 0) return null;
  return (
    <div style={{
      position: 'relative',
      backgroundColor: '#8f8d88',
      padding: '12px 30px',
      clipPath: 'polygon(0% 18%, 3% 0%, 30% 6%, 55% 0%, 78% 7%, 100% 2%, 98% 30%, 100% 55%, 97% 80%, 100% 100%, 70% 94%, 45% 100%, 20% 93%, 0% 98%, 2% 60%)',
      boxShadow: '0 14px 30px rgba(0,0,0,0.55)',
      transform: `scale(${1.5 - pop * 0.5}) rotate(${(1 - pop) * -5}deg)`,
      opacity: clamp01(pop * 3),
    }}>
      <span style={{fontFamily: F_HEI, fontSize: 44, fontWeight: 700, color, letterSpacing: 3, textShadow: '0 2px 4px rgba(0,0,0,0.4)'}}>
        {text}
      </span>
    </div>
  );
};

/* 牛皮纸吊牌（阻尼摆动） */
const KraftTag: React.FC<{text: string; pop: number; flip?: boolean}> = ({text, pop, flip}) => {
  if (pop <= 0) return null;
  // 衰减钟摆：幅度随时间收敛
  const swing = Math.sin(pop * 26) * (1 - pop) * 16;
  return (
    <div style={{
      transform: `scale(${0.5 + 0.5 * pop}) rotate(${(flip ? -1 : 1) * (6 + swing)}deg)`,
      transformOrigin: flip ? 'top left' : 'top right',
      opacity: clamp01(pop * 2.4),
      filter: 'drop-shadow(0 18px 36px rgba(0,0,0,0.6))',
    }}>
      <svg width={150} height={70} viewBox="0 0 150 70" style={{position: 'absolute', left: flip ? -60 : 90, top: -34}}>
        <path d="M 75 55 C 60 30 30 25 25 40 C 20 55 55 55 75 48 C 95 41 130 41 125 26 C 120 12 90 17 75 55"
          fill="none" stroke="#a8906a" strokeWidth={5} strokeLinecap="round" />
        <circle cx={75} cy={56} r={7} fill="#3a352c" />
      </svg>
      <div style={{
        width: 310, height: 195, borderRadius: 8,
        background: 'linear-gradient(150deg, #d4c496 0%, #c2b184 60%, #b09c70 100%)',
        border: '1px solid #a89468',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{fontFamily: F_HEAD, fontSize: 52, fontWeight: 700, color: '#241f14', letterSpacing: 4, whiteSpace: 'nowrap'}}>
          {text}
        </span>
      </div>
    </div>
  );
};

/* 圆形人物 */
const CirclePortrait: React.FC<{src: string; bg: string; pop: number; eyeBar?: boolean}> = ({src, bg, pop, eyeBar}) => {
  const b = {y: snz(pop * 99, 4) * 3, r: snz(pop * 77, 8) * 0.8};
  return (
    <div style={{
      width: 410, height: 490, position: 'relative',
      transform: `scale(${0.7 + 0.3 * pop}) translateY(${(1 - pop) * 40}px)`,
      opacity: clamp01(pop * 2),
    }}>
      <div style={{
        position: 'absolute', left: 22, top: 30, width: 366, height: 366, borderRadius: '50%',
        background: `radial-gradient(circle at 35% 30%, ${bg}, ${bg}cc 70%)`,
        boxShadow: '0 24px 60px rgba(0,0,0,0.5), inset 0 -14px 30px rgba(0,0,0,0.25)',
      }} />
      <Img src={staticFile(src)} style={{
        position: 'absolute', left: '50%',
        transform: `translateX(-50%) translateY(${b.y}px) rotate(${b.r}deg)`,
        bottom: 6, width: 305, filter: 'contrast(1.06) saturate(0.9)',
      }} />
      {eyeBar ? <div style={{position: 'absolute', left: 152, top: 120, width: 112, height: 23, backgroundColor: '#0a0a0a', borderRadius: 4}} /> : null}
    </div>
  );
};

export const Repl12: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = (at: number) => spring({frame: f - at, fps, config: {damping: 11, stiffness: 140, mass: 0.78}});

  return (
    <AbsoluteFill style={{backgroundColor: '#131313', overflow: 'hidden'}}>
      {/* 相机：缓推 + 左右轻摇（来回注视两组对比） */}
      <Stage from={-30} to={DUR + 40} z={1} pad={14}
        cam={[[-30, 1.14, 70, -20], [140, 1.06, -40, 10], [282, 1.1, 30, -14]]}
        enterPush={0.06} breath={4}>
        {/* 黑底划痕 */}
        <AbsoluteFill style={{
          backgroundColor: '#161616',
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '100% 3px',
        }} />
        {Array.from({length: 14}).map((_, i) => (
          <div key={i} style={{
            position: 'absolute', left: `${nz(i * 3) * 94}%`, top: `${nz(i * 5) * 94}%`,
            width: 50 + nz(i) * 180, height: 1.5,
            backgroundColor: 'rgba(255,255,255,0.07)',
            transform: `rotate(${(nz(i * 7) - 0.5) * 50}deg)`,
          }} />
        ))}
        {/* 中央分隔线 */}
        <div style={{position: 'absolute', left: '50%', top: '12%', bottom: '12%', width: 2, backgroundColor: 'rgba(255,255,255,0.07)'}} />

        {/* VS 标记 */}
        <div style={{
          position: 'absolute', left: '50%', top: 120, transform: `translate(-50%,0) scale(${backOut(ss((f - 6) / 24), 2)})`,
          opacity: ss((f - 6) / 16),
        }}>
          <div style={{
            width: 96, height: 96, borderRadius: '50%',
            background: 'linear-gradient(160deg,#e8e4da,#b8b4aa)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Georgia', fontStyle: 'italic', fontSize: 44, fontWeight: 700, color: '#1a1a1a',
            boxShadow: '0 14px 34px rgba(0,0,0,0.5)',
          }}>
            VS
          </div>
        </div>

        {/* 左：提前进入社会 */}
        <div style={{position: 'absolute', left: 120, top: 190}}>
          <CirclePortrait src="person-cutout.png" bg="#4c4a46" pop={pop(8)} eyeBar />
          <div style={{marginLeft: 34, marginTop: -24}}>
            <TornLabel text="提前进入社会" color="#e8e6e0" pop={pop(18)} />
          </div>
          <div style={{position: 'absolute', left: 330, top: 96, zIndex: 3}}>
            <KraftTag text="成长上限 低" pop={pop(50)} />
          </div>
        </div>

        {/* 右：上学长期深造 */}
        <div style={{position: 'absolute', left: 1060, top: 170}}>
          <CirclePortrait src="asian-businessman-cutout.jpg" bg="#8ed81c" pop={pop(98)} eyeBar />
          <div style={{marginLeft: 44, marginTop: -14}}>
            <TornLabel text="上学长期深造" color="#d8f04a" pop={pop(110)} />
          </div>
          <div style={{position: 'absolute', left: 320, top: 66, zIndex: 3}}>
            <KraftTag text="成长上限 高" pop={pop(142)} flip />
          </div>
        </div>
        <LightSweep opacity={0.06} period={300} />
      </Stage>

      <Sub size={43} subs={[
        [0, 50, '比如16岁进入社会'],
        [54, 92, '虽然能提早产生收益'],
        [96, 150, '但多上学长期深造'],
        [154, 222, '可能用更长的沉淀期'],
        [226, 280, '换更高的成长空间'],
      ]} />
      <FilmLook grain={0.07} vig={0.4} />
    </AbsoluteFill>
  );
};

export const REPL12_DURATION = DUR;
