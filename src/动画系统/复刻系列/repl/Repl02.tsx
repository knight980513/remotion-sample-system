import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {Bg, F_BODY, F_HEAD, F_HEI, F_KAI, F_YH, FilmLook, GrowBar, LightSweep, MaskRise, RevealText, Sub, Stage, backOut, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻02 v2：越南经济解说（17.6s）
   四幕全部带相机：金字塔缓推 + 高亮带扫入 → 薪资卡横移对比 →
   地图/圆标镜头推拉 → 胶片转场纵移 */

const DUR = 1056;
const AGE = ['100+', '95-99', '90-94', '85-89', '80-84', '75-79', '70-74', '65-69', '60-64', '55-59', '50-54', '45-49', '40-44', '35-39', '30-34', '25-29', '20-24', '15-19', '10-14', '5-9', '0-4'];
const MALE = [0.03, 0.08, 0.16, 0.32, 0.5, 0.72, 0.9, 1.25, 1.55, 1.85, 2.15, 2.45, 2.65, 3.35, 3.55, 2.75, 2.85, 3.05, 3.25, 3.35, 3.45];
const FEMALE = [0.08, 0.14, 0.26, 0.45, 0.62, 0.85, 1.05, 1.4, 1.7, 2.0, 2.3, 2.55, 2.7, 3.4, 3.55, 2.8, 2.85, 3.0, 3.15, 3.2, 3.3];

export const Repl02: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  const barP = (i: number) => easeOutQuint(ss((f - 16 - (20 - i) * 2.4) / 30));
  const bandP = easeOut(ss((f - 108) / 46));
  const corpPop = (d: number) => spring({frame: f - (480 + d), fps, config: {damping: 12, stiffness: 130, mass: 0.8}});
  const breathA = useBreath(4, 160, 2);

  return (
    <AbsoluteFill style={{backgroundColor: '#0e0e0c', overflow: 'hidden', fontFamily: F_YH}}>
      {/* ── 幕1：人口金字塔（缓推 + 高亮带扫入） ── */}
      <Stage from={-30} to={258} z={1} pad={34}
        cam={[[0, 1.22, 50, -40], [270, 1.04, -20, 30]]} breath={4}
        enterPush={0.09} exitPush={0.07}>
        <Bg base="#26313a" blobs={[
          ['rgba(120,160,190,0.22)', 20, 20, 46, 3],
          ['rgba(220,170,160,0.14)', 80, 75, 50, 7],
        ]} dark={0.12} />
        <div style={{
          position: 'absolute', left: '50%', top: 66, transform: `translateX(-50%) translateY(${breathA.y * 0.4}px)`,
          width: 1010, backgroundColor: 'rgba(242,240,233,0.9)', borderRadius: 20,
          boxShadow: '0 40px 100px rgba(0,0,0,0.5)',
          padding: '30px 44px 24px',
        }}>
          <MaskRise at={8} y={24}>
            <div style={{display: 'flex', justifyContent: 'space-between', padding: '0 64px', fontSize: 26, color: '#1c1c1e', fontWeight: 700, marginBottom: 12}}>
              <span>男 Male</span><span>女 Female</span>
            </div>
          </MaskRise>
          <div style={{position: 'relative'}}>
            {/* 劳动年龄高亮带：从左扫入 */}
            <div style={{
              position: 'absolute', left: -46, right: -46, top: 11 * 26, height: 7 * 26,
              backgroundColor: 'rgba(255,255,255,0.95)',
              boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
              clipPath: `inset(0 ${(1 - bandP) * 100}% 0 0)`,
            }} />
            {AGE.map((age, i) => {
              const g = barP(i);
              const onBand = i >= 11 && i <= 17;
              return (
                <div key={age} style={{display: 'flex', alignItems: 'center', height: 26}}>
                  <div style={{width: 78, fontSize: 17, color: onBand ? '#141414' : '#3a3a3e', textAlign: 'right', paddingRight: 10, fontWeight: onBand ? 700 : 400}}>{age}</div>
                  <div style={{flex: 1, display: 'flex', justifyContent: 'flex-end'}}>
                    <div style={{width: `${(MALE[i] / 5) * 100 * g}%`, height: 21, backgroundColor: '#2f6db8', borderRadius: '3px 0 0 3px', boxShadow: 'inset -2px 0 0 rgba(0,0,0,0.2)'}} />
                  </div>
                  <div style={{width: 2, height: 26, backgroundColor: '#1a1a1a', opacity: 0.6}} />
                  <div style={{flex: 1}}>
                    <div style={{width: `${(FEMALE[i] / 5) * 100 * g}%`, height: 21, backgroundColor: '#dfa2ab', borderRadius: '0 3px 3px 0', boxShadow: 'inset 2px 0 0 rgba(0,0,0,0.15)'}} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <LightSweep opacity={0.06} period={500} />
      </Stage>

      {/* ── 幕2：平均月薪对比（卡片推入 + 双条形接力生长） ── */}
      <Stage from={250} to={408} z={2} pad={30}
        cam={[[250, 1.14, 120, 20], [408, 1.0, 0, 0]]} enterPush={0.08} exitPush={0.05}>
        <Bg base="#31402f" blobs={[
          ['rgba(150,200,130,0.25)', 25, 25, 48, 4],
          ['rgba(240,220,160,0.18)', 78, 70, 46, 9],
        ]} dark={0.1} />
        <div style={{
          position: 'absolute', left: 64, right: 64, top: 30, bottom: 112,
          backgroundColor: 'rgba(250,249,245,0.94)', borderRadius: 28,
          boxShadow: '0 40px 100px rgba(0,0,0,0.4)',
          padding: '38px 70px', transform: `translateY(${(1 - ss((f - 254) / 30)) * 80}px)`,
        }}>
          <RevealText text="平均月薪对比" at={260} style={{justifyContent: 'center', fontFamily: F_HEAD, fontSize: 48, fontWeight: 700, color: '#1e5c38', letterSpacing: 8}} />
          {[
            {at: 276, val: 430, w: 0.1, color: '#8e1f2a', label: '430$', flag: 'vn'},
            {at: 322, val: 4300, w: 0.96, color: '#2c3e6b', label: '4300$', flag: 'us'},
          ].map((row, ri) => {
            const p = easeOutQuint(ss((f - row.at) / 40));
            const flagP = backOut(ss((f - row.at) / 20), 2);
            return (
              <div key={ri} style={{display: 'flex', alignItems: 'center', gap: 30, marginTop: ri === 0 ? 62 : 52}}>
                <div style={{transform: `scale(${0.5 + 0.5 * flagP}) rotate(${(1 - flagP) * (ri ? 6 : -6)}deg)`, filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.3))'}}>
                  {row.flag === 'vn' ? (
                    <svg width={118} height={80} viewBox="0 0 30 20" style={{borderRadius: 8}}>
                      <rect width="30" height="20" fill="#da251d" />
                      <polygon points="15,4 16.8,9.4 22.5,9.4 17.9,12.7 19.6,18 15,14.7 10.4,18 12.1,12.7 7.5,9.4 13.2,9.4" fill="#ffde00" />
                    </svg>
                  ) : (
                    <svg width={118} height={80} viewBox="0 0 30 20" style={{borderRadius: 8}}>
                      <rect width="30" height="20" fill="#fff" />
                      {[0, 2, 4, 6, 8, 10, 12].map((i) => <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#b22234" />)}
                      <rect width="13" height={(20 / 13) * 7} fill="#3c3b6e" />
                    </svg>
                  )}
                </div>
                <div style={{position: 'relative', height: 76, flex: 1}}>
                  <div style={{
                    position: 'absolute', left: 0, top: 0, bottom: 0,
                    width: `${row.w * 100 * p}%`, minWidth: 10,
                    background: `linear-gradient(90deg, ${row.color}, ${row.color}dd)`,
                    borderRadius: 12,
                    boxShadow: `0 12px 30px ${row.color}55, inset 0 -8px 14px rgba(0,0,0,0.25)`,
                  }}>
                    <div style={{position: 'absolute', inset: 0, borderRadius: 12, background: 'linear-gradient(180deg, rgba(255,255,255,0.22), transparent 40%)'}} />
                  </div>
                  <div style={{
                    position: 'absolute', left: `${row.w * 100 * p + 1.2}%`, top: '50%',
                    transform: `translateY(-50%) scale(${backOut(ss((f - row.at - 30) / 18), 2.4)})`,
                    opacity: ss((f - row.at - 26) / 12),
                    backgroundColor: row.color, color: '#fff', borderRadius: 12,
                    fontFamily: F_HEI, fontSize: 42, fontWeight: 700, padding: '8px 24px',
                    boxShadow: `0 10px 26px ${row.color}66`,
                  }}>
                    {row.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Stage>

      {/* ── 幕3：地图 + 工厂 + 公司圆标（镜头缓推，圆标逐个弹入） ── */}
      <Stage from={400} to={978} z={3} pad={32}
        cam={[[400, 1.16, -60, 40], [700, 1.0, 0, -10], [978, 1.1, 60, 30]]}
        enterPush={0.06} exitPush={0.06} breath={3}>
        <Bg base="#3a4438" blobs={[
          ['rgba(140,180,120,0.24)', 30, 30, 50, 2],
          ['rgba(220,190,140,0.16)', 80, 60, 44, 6],
        ]} dark={0.1} />
        {/* 地图（左，微呼吸） */}
        <div style={{position: 'absolute', left: -30, top: 40, transform: `translateY(${breathA.y}px)`}}>
          <svg width={600} height={1000} viewBox="0 0 560 1080">
            <rect width="560" height="1080" rx={20} fill="rgba(238,232,214,0.92)" />
            <path d="M 60 40 L 250 40 L 280 120 L 240 210 L 300 320 L 270 430 L 330 560 L 300 700 L 350 830 L 300 940 L 220 1010 L 160 930 L 200 800 L 150 660 L 190 520 L 140 380 L 180 250 L 120 150 Z" fill="#6f9a4e" />
            <path d="M 250 40 L 420 80 L 430 220 L 350 300 L 280 120 Z" fill="#b9c9a0" />
            <path d="M 0 620 L 120 640 L 200 780 L 140 940 L 0 960 Z" fill="#a8c4d4" />
            {[['河内', 210, 130], ['岘港', 262, 520], ['胡志明市', 235, 890]].map(([n, x, y], i) => {
              const dp = backOut(ss((f - 470 - i * 20) / 22), 2.2);
              return (
                <g key={n as string} opacity={dp} transform={`translate(${x},${y}) scale(${0.5 + dp * 0.5})`}>
                  <circle r={8} fill="#2a2a2a" />
                  <circle r={16} fill="none" stroke="#2a2a2a" strokeWidth={2} opacity={0.4} />
                  <text x={18} y={6} fontSize={20} fill="#2a2a2a" fontFamily="SimHei">{n as string}</text>
                </g>
              );
            })}
          </svg>
        </div>
        {/* 工厂（中部，缓缓升起） */}
        <div style={{position: 'absolute', left: 600, right: 0, top: 320, opacity: ss((f - 440) / 34), transform: `translateY(${(1 - ss((f - 440) / 34)) * 60}px)`}}>
          <svg width={1080} height={420} viewBox="0 0 1000 420">
            <rect x="40" y="60" width="920" height="320" fill="#ccd2d8" stroke="#98a0a8" strokeWidth={3} />
            <rect x="40" y="60" width="920" height="52" fill="#aab2ba" />
            {Array.from({length: 12}).map((_, i) => (
              <React.Fragment key={i}>
                <rect x={80 + i * 74} y={140} width={48} height={34} fill="#5d6870" />
                <rect x={80 + i * 74} y={210} width={48} height={34} fill="#5d6870" />
              </React.Fragment>
            ))}
            <rect x="380" y="300" width="240" height="80" fill="#8a9096" />
            <rect x="0" y="380" width="1000" height="40" fill="#9aa39a" />
          </svg>
        </div>
        {/* 公司圆标（横向排开 + 弹入 + 呼吸） */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 92, display: 'flex', justifyContent: 'center', gap: 42}}>
          {[
            {label: '三星', color: '#1428a0', d: 0},
            {label: '苹果', color: '#1a1a1a', d: 86},
            {label: '英特尔', color: '#0068b5', d: 172},
            {label: '英伟达', color: '#76b900', d: 258},
            {label: 'SPACEX', color: '#0a0a0a', d: 344},
          ].map((c, i) => {
            const p = corpPop(c.d);
            const b = 0;
            if (p <= 0) return <div key={c.label} style={{width: 130, height: 130}} />;
            return (
              <div key={c.label} style={{
                width: 130, height: 130, borderRadius: '50%',
                background: 'linear-gradient(160deg, #ffffff, #eceade)',
                border: `3px solid ${c.color}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 16px 40px rgba(0,0,0,0.35), 0 0 0 ${8 + b * 4}px ${c.color}14`,
                transform: `translateY(${b * 3}px) scale(${0.4 + 0.6 * p}) rotate(${(1 - p) * 16}deg)`,
                opacity: clamp01(p * 2),
                fontFamily: F_HEI, fontSize: 26, fontWeight: 700, color: c.color,
              }}>
                {c.label}
              </div>
            );
          })}
        </div>
      </Stage>

      {/* ── 幕4：胶片齿孔转场（纵移 + 光斑） ── */}
      <Stage from={970} to={DUR + 30} z={5} pad={26}
        cam={[[970, 1.1, 0, -80], [1056, 1.0, 0, 0]]} enterPush={0.05}>
        <AbsoluteFill style={{backgroundColor: '#060606'}}>
          <div style={{position: 'absolute', left: 90, right: 90, top: 40, bottom: 150, overflow: 'hidden', backgroundColor: '#2a4a58'}}>
            <div style={{position: 'absolute', inset: -60, filter: 'blur(24px)'}}>
              <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #9fc3cf 0%, #48788c 45%, #23404e 100%)'}} />
              {Array.from({length: 8}).map((_, i) => (
                <div key={i} style={{
                  position: 'absolute', left: 100 + i * 220 + snz(i, 2) * 60,
                  top: `${(f * (0.5 + nz(i) * 0.5)) % 140 - 20}%`,
                  width: 50 + nz(i + 9) * 90, height: 460 + nz(i + 3) * 320,
                  background: `rgba(230,240,244,${0.14 + nz(i + 7) * 0.3})`,
                  filter: 'blur(12px)',
                }} />
              ))}
            </div>
            <LightSweep opacity={0.12} period={300} />
          </div>
          {[0, 1].map((pi) => (
            <div key={pi} style={{position: 'absolute', left: 0, right: 0, height: 46, backgroundColor: '#0a0a0a', [pi === 0 ? 'top' : 'bottom']: 0} as React.CSSProperties}>
              <div style={{display: 'flex', gap: 24, paddingLeft: 12, transform: `translateX(${((f * (pi ? -2.4 : 2.4)) % 52)}px)`}}>
                {Array.from({length: 42}).map((_, i) => (
                  <div key={i} style={{width: 26, height: 30, borderRadius: 6, backgroundColor: '#e4e4e0', margin: 7}} />
                ))}
              </div>
            </div>
          ))}
        </AbsoluteFill>
      </Stage>

      <Sub size={43} subs={[
        [6, 88, '越南是全世界最年轻的国家之一'],
        [92, 168, '25到49岁的黄金劳动力'],
        [172, 244, '占全国总人口的4成以上'],
        [252, 316, '越南人的平均月薪在430美元左右'],
        [322, 392, '而美国人的平均月薪在4300美元左右'],
        [402, 424, '年轻又便宜的劳动力'],
        [470, 556, '三星有一半的手机在越南生产'],
        [566, 638, '苹果计划把两成产能放在越南'],
        [648, 730, '英特尔正在越南建设全球最大封测厂'],
        [740, 828, '英伟达决定把数据中心建在越南'],
        [838, 930, '而马斯克的SpaceX也计划在越南投资'],
        [982, 1054, '继上世纪七八十年代亚洲四小龙崛起'],
      ]} />
      <FilmLook grain={0.07} vig={0.36} />
    </AbsoluteFill>
  );
};

export const REPL02_DURATION = DUR;
