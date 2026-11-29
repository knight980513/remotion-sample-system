import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {F_BODY, F_HEAD, F_HEI, F_KAI, F_YH, FilmLook, LightSweep, MaskRise, RevealText, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻08 v2：人均寿命科普（17.1s）
   五幕纸纹场景，每幕独立相机缓推；标题逐字、印章砸落带尘、
   年龄线稿依次立起（弹性）、诗卡逐行浮出 */

const DUR = 1026;
const PAPER_BG = '#e7e3d8';
const GREEN = '#b8e63c';

const PaperBase: React.FC = () => (
  <>
    {Array.from({length: 34}).map((_, i) => (
      <div key={i} style={{
        position: 'absolute',
        left: `${nz(i * 3) * 99}%`, top: `${nz(i * 3 + 1) * 99}%`,
        width: 3 + nz(i + 5) * 7, height: 3 + nz(i + 5) * 7,
        borderRadius: '50%', backgroundColor: 'rgba(90,80,60,0.15)',
        transform: `translate(${snz(i, 2) * 8}px, 0)`,
      }} />
    ))}
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(160deg, rgba(255,253,244,0.5) 0%, transparent 45%, rgba(120,105,80,0.12) 100%)'}} />
  </>
);

const AgeFigure: React.FC<{stage: number; p: number}> = ({stage, p}) => {
  const h = [96, 150, 200, 240, 262, 272][stage];
  const c = '#4a463e';
  return (
    <div style={{opacity: clamp01(p * 2), transform: `translateY(${(1 - backOut(p, 1.6)) * 40}px)`, position: 'relative', width: 160, height: 330, display: 'flex', alignItems: 'flex-end', justifyContent: 'center'}}>
      <svg width={150} height={h} viewBox={`0 0 150 ${h}`}>
        <circle cx={75} cy={h * 0.1} r={h * 0.09} fill="none" stroke={c} strokeWidth={2.4} />
        {stage === 0 ? (
          <ellipse cx={75} cy={h * 0.55} rx={h * 0.42} ry={h * 0.4} fill="none" stroke={c} strokeWidth={2.4} />
        ) : (
          <>
            <path d={`M ${75 - h * 0.13} ${h * 0.2} L ${75 + h * 0.13} ${h * 0.2} L ${75 + h * 0.24} ${h * 0.62} L ${75 - h * 0.24} ${h * 0.62} Z`} fill="none" stroke={c} strokeWidth={2.4} />
            <path d={`M ${75 - h * 0.24} ${h * 0.62} L ${75 + h * 0.24} ${h * 0.62} L ${75 + h * 0.3} ${h * 0.96} L ${75 - h * 0.3} ${h * 0.96} Z`} fill="none" stroke={c} strokeWidth={2.4} />
            <line x1={75 - h * 0.12} y1={h * 0.24} x2={75 - h * 0.22} y2={h * 0.45} stroke={c} strokeWidth={2.2} />
            <line x1={75 + h * 0.12} y1={h * 0.24} x2={75 + h * 0.22} y2={h * 0.45} stroke={c} strokeWidth={2.2} />
            {stage >= 4 ? <line x1={75 + h * 0.26} y1={h * 0.42} x2={75 + h * 0.3} y2={h * 0.95} stroke={c} strokeWidth={2.2} /> : null}
          </>
        )}
      </svg>
    </div>
  );
};

const RedBrush: React.FC<{text: string; pop: number; style?: React.CSSProperties; fontSize?: number}> = ({text, pop, style, fontSize = 52}) => {
  if (pop <= 0) return null;
  return (
    <div style={{
      position: 'absolute',
      background: 'linear-gradient(160deg, #d0343e, #b02430)',
      color: '#f5efe4', padding: '8px 30px',
      clipPath: 'polygon(2% 8%, 97% 0%, 100% 88%, 96% 100%, 3% 96%, 0% 12%)',
      fontFamily: F_KAI, fontSize, fontWeight: 700, letterSpacing: 6,
      boxShadow: '0 14px 34px rgba(120,20,20,0.35)',
      transform: `scale(${1.6 - pop * 0.6}) rotate(${(1 - pop) * -14 - 2}deg)`,
      opacity: clamp01(pop * 3),
      ...style,
    }}>
      {text}
    </div>
  );
};

export const Repl08: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const greenA = ss((f - 30) / 36);
  const bIn = ss((f - 98) / 34);
  const hlW1 = ss((f - 300) / 26);
  const hlW2 = ss((f - 338) / 28);
  const age35 = f >= 352;
  const dimTitle = ss((f - 366) / 26);
  const presenterP = spring({frame: f - 200, fps, config: {damping: 13, stiffness: 110}});
  const stamp1 = spring({frame: f - 486, fps, config: {damping: 10, stiffness: 170, mass: 0.65}});
  const stamp2 = spring({frame: f - 534, fps, config: {damping: 10, stiffness: 170, mass: 0.65}});
  const stageP = (s: number) => backOut(ss((f - 604 - s * 34) / 30), 1.5);
  const lineP = (i: number) => easeOut(ss((f - 820 - i * 14) / 24));
  const greenB = ss((f - 884) / 28);
  const noteIn = easeOut(ss((f - 918) / 26));
  const sealPop = spring({frame: f - 944, fps, config: {damping: 10, stiffness: 150, mass: 0.68}});

  return (
    <AbsoluteFill style={{backgroundColor: '#d6d1c4', overflow: 'hidden'}}>
      {/* ── 幕A：英文标题 + 荧光绿 ── */}
      <Stage from={-30} to={108} z={1} pad={26}
        cam={[[-30, 1.18, -60, -30], [108, 1.02, 30, 20]]} enterPush={0.07} exitPush={0.06} breath={4}>
        <AbsoluteFill style={{backgroundColor: PAPER_BG}}><PaperBase /></AbsoluteFill>
        <div style={{position: 'absolute', left: 64, top: 130, fontFamily: 'Georgia, serif', fontWeight: 700}}>
          <RevealText
            text={'Average life expectancy'}
            at={4} stagger={2.4}
            style={{fontSize: 92, color: '#7d9bc4', lineHeight: 1.4, letterSpacing: 1}}
          />
          <div style={{position: 'relative', display: 'inline-block', marginTop: 10}}>
            <span style={{position: 'absolute', left: -8, right: -8, top: 10, bottom: 2, background: `linear-gradient(90deg, #c9ef5e, ${GREEN})`, transform: `scaleX(${greenA})`, transformOrigin: 'left', opacity: 0.9, borderRadius: 4}} />
            <RevealText
              text={'and dying in ancient Rome'}
              at={16} stagger={2}
              style={{fontSize: 92, color: '#5a7aa8', lineHeight: 1.4, position: 'relative'}}
            />
          </div>
        </div>
        <div style={{
          position: 'absolute', right: 70, top: 130, width: 370, height: 430,
          borderRadius: '0 0 50% 50%', overflow: 'hidden',
          opacity: ss((f - 10) / 24), transform: `translateY(${(1 - ss((f - 10) / 30)) * 50}px)`,
          boxShadow: '0 30px 70px rgba(0,0,0,0.25)',
          background: 'linear-gradient(160deg, #d4dcc8, #b8c4b0)',
        }}>
          <div style={{position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgba(30,40,20,0.55) 1px, transparent 1.3px)', backgroundSize: '4px 4px'}} />
        </div>
      </Stage>

      {/* ── 幕B：新闻卡 + 讲解员小窗 + 高亮换数 ── */}
      <Stage from={100} to={482} z={3} pad={28}
        cam={[[100, 1.14, 50, -20], [300, 1.04, -20, 10], [482, 1.12, -50, 30]]}
        enterPush={0.07} exitPush={0.05} breath={3}>
        <AbsoluteFill style={{backgroundColor: PAPER_BG}}><PaperBase /></AbsoluteFill>
        <div style={{
          position: 'absolute', left: '50%', top: '50%',
          transform: `translate(-50%,-50%) translateY(${(1 - bIn) * 70}px)`,
          width: 1740, backgroundColor: '#f5f3ed', borderRadius: 10,
          boxShadow: '0 40px 100px rgba(40,30,10,0.3)',
          padding: '50px 68px',
        }}>
          <div style={{fontFamily: F_HEI, fontSize: 60, fontWeight: 700, color: '#1c1c1c', lineHeight: 1.55, opacity: 1 - dimTitle * 0.7}}>
            国家统计局：人均预期寿命从
            <span style={{position: 'relative'}}>
              <span style={{background: GREEN, padding: '0 6px', position: 'absolute', inset: 0, transform: `scaleX(${hlW1})`, transformOrigin: 'left'}} />
              <span style={{position: 'relative'}}>新中国成立</span>
            </span>
            <br />
            <span style={{position: 'relative'}}>
              <span style={{background: GREEN, padding: '0 6px', position: 'absolute', inset: 0, transform: `scaleX(${hlW2})`, transformOrigin: 'left'}} />
              <span style={{position: 'relative'}}>初期的{age35 ? '35' : '??'}岁</span>
            </span>
            {' '}提升到2023年的78.6岁
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 32, opacity: ss((f - 150) / 20)}}>
            <div style={{width: 56, height: 56, borderRadius: 12, background: 'linear-gradient(160deg,#d0343e,#a82030)', color: '#fff', fontFamily: F_KAI, fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>封面</div>
            <div>
              <div style={{fontSize: 30, fontWeight: 700, color: '#222', fontFamily: F_YH}}>封面新闻</div>
              <div style={{fontSize: 21, color: '#888'}}>2024-09-25 14:34 发布于四川</div>
            </div>
          </div>
          <p style={{fontFamily: F_BODY, fontSize: 33, color: '#242424', lineHeight: 1.85, marginTop: 36, marginBottom: 0, opacity: ss((f - 180) / 20)}}>
            国家统计局25日发布的新中国75年经济社会发展成就系列报告显示，75年来我国医疗卫生事业取得巨大成就，人民总体健康水平位居中高收入国家前列。
          </p>
        </div>
        <div style={{
          position: 'absolute', left: 66, top: 250, width: 252, height: 322,
          borderRadius: 18, overflow: 'hidden', border: '4px solid #fff',
          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
          transform: `translateX(${(presenterP - 1) * 340}px) rotate(${(1 - presenterP) * -4}deg)`,
          background: 'linear-gradient(180deg, #465660 0%, #2e3a42 100%)',
        }}>
          <div style={{position: 'absolute', left: '50%', top: '34%', transform: 'translateX(-50%)', width: 76, height: 76, borderRadius: '50%', backgroundColor: '#d8c0a4'}} />
          <div style={{position: 'absolute', left: '50%', top: '62%', transform: 'translateX(-50%)', width: 152, height: 132, borderRadius: '40px 40px 0 0', backgroundColor: '#c8d4dc'}} />
        </div>
      </Stage>

      {/* ── 幕C：战乱 / 夭折 ── */}
      <Stage from={478} to={602} z={4} pad={26}
        cam={[[478, 1.1, -40, 20], [602, 1.02, 30, -10]]} enterPush={0.06} exitPush={0.05}>
        <AbsoluteFill style={{backgroundColor: PAPER_BG}}><PaperBase /></AbsoluteFill>
        <div style={{position: 'absolute', left: 280, top: 170, opacity: clamp01(stamp1 * 2)}}>
          <svg width={240} height={190} viewBox="0 0 220 180">
            <line x1={30} y1={150} x2={170} y2={30} stroke="#3a3630" strokeWidth={6} strokeLinecap="round" />
            <line x1={190} y1={150} x2={50} y2={30} stroke="#3a3630" strokeWidth={6} strokeLinecap="round" />
            <line x1={50} y1={130} x2={38} y2={118} stroke="#3a3630" strokeWidth={9} strokeLinecap="round" />
            <line x1={170} y1={130} x2={182} y2={118} stroke="#3a3630" strokeWidth={9} strokeLinecap="round" />
          </svg>
        </div>
        <RedBrush text="战乱" pop={stamp1} style={{left: 320, top: 380}} />
        <div style={{position: 'absolute', left: 1160, top: 160, opacity: clamp01(stamp2 * 2)}}>
          <svg width={260} height={210} viewBox="0 0 240 200">
            <path d="M 60 170 Q 60 90 120 90 Q 180 90 180 170 Z" fill="none" stroke="#3a3630" strokeWidth={4} />
            <circle cx={120} cy={120} r={26} fill="none" stroke="#3a3630" strokeWidth={4} />
            <path d="M 150 80 Q 150 30 185 30 Q 220 30 220 70 Q 220 96 196 96 L 200 110 L 182 100 L 170 112 L 162 98 Z" fill="none" stroke="#3a3630" strokeWidth={4} />
          </svg>
        </div>
        <RedBrush text="夭折" pop={stamp2} style={{left: 1210, top: 380}} />
      </Stage>

      {/* ── 幕D：年龄阶段（依次立起 + 相机横移） ── */}
      <Stage from={598} to={798} z={5} pad={26}
        cam={[[598, 1.14, 120, 0], [798, 1.02, -60, 0]]} enterPush={0.06} exitPush={0.05}>
        <AbsoluteFill style={{backgroundColor: PAPER_BG}}><PaperBase /></AbsoluteFill>
        <div style={{position: 'absolute', left: 90, right: 90, top: 240, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between'}}>
          {['出生', '10岁', '20岁', '30岁', '40岁', '50岁'].map((label, s) => (
            <div key={label} style={{textAlign: 'center', width: 210}}>
              <AgeFigure stage={s} p={stageP(s)} />
              <div style={{fontFamily: F_KAI, fontSize: 46, fontWeight: 700, color: '#3a362e', marginTop: 14, opacity: clamp01(stageP(s) * 2)}}>
                {label}
              </div>
            </div>
          ))}
        </div>
      </Stage>

      {/* ── 幕E：诗卡 ── */}
      <Stage from={792} to={DUR + 40} z={6} pad={26}
        cam={[[792, 1.12, 60, -30], [1026, 1.0, -20, 10]]} enterPush={0.06} breath={3}>
        <AbsoluteFill style={{backgroundColor: PAPER_BG}}><PaperBase /></AbsoluteFill>
        <div style={{position: 'absolute', left: 140, top: 80}}>
          <MaskRise at={800} y={30}>
            <div style={{fontFamily: F_KAI, fontSize: 58, fontWeight: 700, color: '#2e2a22', letterSpacing: 8}}>
              赠卫八处士（节选）
            </div>
          </MaskRise>
          <MaskRise at={812} y={18}>
            <div style={{fontFamily: F_KAI, fontSize: 28, color: '#5a544a', marginTop: 12, letterSpacing: 4}}>唐 · 杜甫</div>
          </MaskRise>
          {[
            '人生不相见，动如参与商。',
            '今夕复何夕，共此灯烛光。',
            '少壮能几时，鬓发各已苍。',
            '访旧半为鬼，惊呼热中肠。',
          ].map((line, i) => (
            <div key={i} style={{position: 'relative', marginTop: 22, opacity: lineP(i), transform: `translateY(${(1 - lineP(i)) * 20}px)`}}>
              {i === 3 ? (
                <span style={{position: 'absolute', left: -10, top: 4, bottom: 4, width: `${greenB * 47}%`, background: `linear-gradient(90deg, #c9ef5e, ${GREEN})`, borderRadius: 4}} />
              ) : null}
              <span style={{position: 'relative', fontFamily: F_KAI, fontSize: 54, color: '#26221a', letterSpacing: 5}}>{line}</span>
            </div>
          ))}
          <div style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 24, opacity: noteIn, transform: `translateY(${(1 - noteIn) * -16}px)`}}>
            <div style={{width: 0, height: 0, borderLeft: '13px solid transparent', borderRight: '13px solid transparent', borderTop: '17px solid #2e2a22'}} />
            <span style={{fontFamily: F_BODY, fontSize: 31, color: '#33302a'}}>译：打听故友大半都已逝去了</span>
          </div>
        </div>
        <svg width={430} height={640} viewBox="0 0 420 620" style={{position: 'absolute', right: 110, bottom: 30, opacity: easeOut(ss((f - 900) / 44))}}>
          <path d="M 210 90 Q 250 90 255 135 Q 258 165 240 180 L 250 200 Q 300 220 310 300 L 330 560 Q 260 600 180 590 Q 120 580 110 520 L 130 300 Q 140 225 190 200 L 200 180 Q 172 168 172 135 Q 174 92 210 90 Z" fill="#2a2620" opacity={0.92} />
          <path d="M 240 120 Q 280 130 300 170" stroke="#2a2620" strokeWidth={30} fill="none" strokeLinecap="round" />
        </svg>
        <RedBrush text="48岁杜甫" pop={sealPop} style={{right: 330, bottom: 240}} fontSize={46} />
      </Stage>

      <Sub size={43} subs={[
        [0, 34, '平均预期寿命却是20岁'],
        [38, 96, '古罗马时期呢'],
        [100, 170, '新中国成立时'],
        [176, 250, '你知道中国人均'],
        [256, 330, '中国人能活到多少岁'],
        [336, 400, '答案非常震撼'],
        [406, 468, '我看到答案非常震惊'],
        [480, 588, '而且哪怕我们剔除掉战乱和婴儿夭折'],
        [592, 680, '一个刚出生的古代人'],
        [684, 770, '就这样一年一年长大'],
        [786, 856, '所以杜甫48岁时'],
        [862, 940, '写了一句诗叫"访旧半为鬼"'],
        [946, 1024, '说48岁时一半的朋友都不在了'],
      ]} />
      <FilmLook grain={0.07} vig={0.24} dust={false} />
    </AbsoluteFill>
  );
};

export const REPL08_DURATION = DUR;
