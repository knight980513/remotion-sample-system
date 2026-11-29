import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {F_BODY, F_HEAD, FilmLook, LightSweep, MaskRise, SmoothLine, Sub, Stage, clamp01, easeOut, easeOutQuint, kf, nz, ss, snz, useBreath} from './kit';

/* 复刻10 v2：人生体验能力曲线（10.8s）
   相机：公园虚化推入 → 图表缓推 + 随曲线生长横向跟随 →
   论文小图弹出融合 → 荧光绿下坡带扫满 */

const DUR = 648;

const bell = (x: number, peak: number, w: number) =>
  x >= peak ? Math.exp(-((x - peak) ** 2) / (2 * w * w)) : Math.pow(Math.max(0, x) / peak, 2.1);

const CURVES = [
  {name: '多巴胺', color: '#e8935a', peak: 18, w: 13, at: 46, legAt: 104},
  {name: '反应力', color: '#7ab8a8', peak: 18, w: 17, at: 126, legAt: 186},
  {name: '体能', color: '#b81f3e', peak: 27, w: 21, at: 206, legAt: 266},
  {name: '智力', color: '#b07cc6', peak: 40, w: 30, at: 376, legAt: 436},
];

const sample = (peak: number, w: number, n = 64) =>
  Array.from({length: n + 1}, (_, i) => {
    const x = (i / n) * 80;
    return {x, y: bell(x, peak, w)};
  });

export const Repl10: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const introOut = 1 - ss((f - 20) / 18);
  const chartIn = ss((f - 26) / 30);
  const bandP = ss((f - 454) / 62);
  const insetPop = spring({frame: f - 290, fps, config: {damping: 13, stiffness: 110}});
  const insetOut = 1 - ss((f - 364) / 24);
  const breath = useBreath(3, 180, 4);

  const W = 1240, H = 640, L = 190, T = 40;
  const xOf = (x: number) => L + (x / 80) * W;
  const yOf = (v: number) => T + H - v * H;
  const pathOf = (peak: number, w: number) =>
    sample(peak, w).map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.x).toFixed(1)} ${yOf(p.y).toFixed(1)}`).join(' ');
  const lenOf = (peak: number, w: number) => {
    const pts = sample(peak, w);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(xOf(pts[i].x) - xOf(pts[i - 1].x), yOf(pts[i].y) - yOf(pts[i - 1].y));
    return len;
  };
  const drawOf = (at: number) => ss((f - at) / 66);
  // 相机 x 跟随最新曲线峰值（轻推）
  const camX = -(kf(f, [[46, 30], [126, 20], [206, -20], [376, -70], [648, -90]]));

  return (
    <AbsoluteFill style={{backgroundColor: '#dddad0', overflow: 'hidden'}}>
      {/* ── 公园虚化开场（横向缓移） ── */}
      <Stage from={-30} to={44} z={1} pad={18}
        cam={[[-30, 1.24, -70, -20], [70, 1.08, 60, 20]]} enterPush={0.06} exitPush={0.1} breath={5}>
        <AbsoluteFill style={{background: 'linear-gradient(150deg, #5a7a4a 0%, #7a9a68 45%, #45603a 100%)', filter: 'blur(6px)'}} />
        {Array.from({length: 8}).map((_, i) => (
          <div key={i} style={{
            position: 'absolute', left: `${nz(i * 3) * 92}%`, top: `${nz(i * 5) * 88}%`,
            width: 220 + nz(i) * 400, height: 150 + nz(i + 3) * 260,
            borderRadius: '50%',
            background: `radial-gradient(circle, hsl(${95 + nz(i * 7) * 40}, 34%, ${40 + nz(i) * 16}%), transparent 70%)`,
            filter: 'blur(34px)',
            transform: `translate(${snz(f / 250, i) * 34}px, ${snz(f / 300, i + 4) * 26}px)`,
          }} />
        ))}
      </Stage>

      {/* ── 主图表舞台（相机横向跟随 + 缓推） ── */}
      <Stage from={24} to={DUR + 40} z={3} pad={22}
        cam={[[24, 1.14, 40, -30], [240, 1.06, camX, 0], [648, 1.1, -60, 20]]}
        enterPush={0.06} breath={2.5}>
        <AbsoluteFill style={{backgroundColor: '#ecebe6'}} />
        {Array.from({length: 28}).map((_, i) => (
          <div key={i} style={{
            position: 'absolute', left: `${nz(i * 3) * 99}%`, top: `${nz(i * 3 + 1) * 99}%`,
            width: 3 + nz(i + 5) * 6, height: 3 + nz(i + 5) * 6,
            borderRadius: '50%', backgroundColor: 'rgba(90,80,60,0.11)',
          }} />
        ))}
        <div style={{position: 'absolute', left: 60, top: 26, opacity: chartIn, transform: `translateY(${breath.y * 0.4}px)`}}>
          <MaskRise at={28} y={26}>
            <div style={{fontFamily: F_HEAD, fontSize: 58, fontWeight: 700, color: '#22201a', letterSpacing: 8, textAlign: 'center', width: W + L + 240}}>
              人生体验能力曲线
            </div>
          </MaskRise>
          <svg width={W + L + 240} height={H + 140} viewBox={`0 0 ${W + L + 240} ${H + 140}`}>
            {/* 荧光绿 40-80 下坡带（柔性扫满 + 呼吸） */}
            <rect x={xOf(40)} y={T} width={W * bandP} height={H} fill="#b8e63c" opacity={0.5}
              style={{filter: 'drop-shadow(0 0 18px rgba(184,230,60,0.25))'}} />
            {Array.from({length: 9}).map((_, i) => (
              <line key={`v${i}`} x1={xOf(i * 10)} y1={T} x2={xOf(i * 10)} y2={T + H} stroke="rgba(70,60,45,0.24)" strokeWidth={1.5} />
            ))}
            {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((v) => (
              <line key={`h${v}`} x1={L} y1={yOf(v)} x2={L + W} y2={yOf(v)} stroke="rgba(70,60,45,0.24)" strokeWidth={1.5} />
            ))}
            {[0, 20, 40, 60, 80].map((x) => (
              <text key={x} x={xOf(x)} y={T + H + 42} fontSize={28} fill="#2a2a26" textAnchor="middle" fontFamily={F_BODY} fontWeight={700}>{x}</text>
            ))}
            {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((v) => (
              <text key={v} x={L - 12} y={yOf(v) + 8} fontSize={24} fill="#2a2a26" textAnchor="end" fontFamily={F_BODY} fontWeight={700}>{v.toFixed(1)}</text>
            ))}
            <text x={L + W / 2} y={T + H + 92} fontSize={28} fill="#2a2a26" textAnchor="middle" fontFamily={F_BODY}>年龄（岁）</text>
            <text x={60} y={T + H / 2} fontSize={24} fill="#2a2a26" textAnchor="middle" fontFamily={F_BODY} transform={`rotate(-90 60 ${T + H / 2})`}>归一化水平</text>

            {CURVES.map((c) => {
              const dp = drawOf(c.at);
              const len = lenOf(c.peak, c.w);
              // 光点跟随头部
              const pts = sample(c.peak, c.w);
              const hi = Math.min(pts.length - 1, Math.floor(dp * (pts.length - 1) + 0.5));
              return (
                <g key={c.name}>
                  <SmoothLine d={pathOf(c.peak, c.w)} color={c.color} width={5.5}
                    draw={dp} len={len * 1.03}
                    dotAt={dp > 0.02 && dp < 0.99 ? {x: xOf(pts[hi].x), y: yOf(pts[hi].y)} : undefined} />
                </g>
              );
            })}
          </svg>
        </div>

        {/* 图例（依次滑入 + 呼吸） */}
        <div style={{position: 'absolute', right: 70, top: 300}}>
          {CURVES.map((c, i) => {
            const p = ss((f - c.legAt) / 18);
            const b = 0;
            return (
              <div key={c.name} style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 28, opacity: p, transform: `translate(${(1 - p) * 36}px, ${b * 2}px)`}}>
                <div style={{
                  width: 20, height: 20, borderRadius: '50%', backgroundColor: c.color,
                  boxShadow: `0 0 12px ${c.color}88`,
                }} />
                <span style={{fontFamily: F_BODY, fontSize: 32, color: '#2a2a26', fontWeight: 700}}>{c.name}</span>
              </div>
            );
          })}
        </div>

        {/* 论文小图（弹出 → 融入曲线） */}
        {insetPop > 0 && insetOut > 0 ? (
          <div style={{
            position: 'absolute', right: 44, bottom: 40, zIndex: 10,
            width: 640, backgroundColor: '#f4f3ee',
            boxShadow: '0 30px 70px rgba(0,0,0,0.35)',
            border: '1px solid rgba(60,50,30,0.22)',
            transform: `scale(${0.72 + 0.28 * insetPop}) translateY(${(1 - insetPop) * 70}px) rotate(${(1 - insetPop) * 3}deg)`,
            opacity: insetPop * insetOut,
            padding: '22px 26px 14px',
          }}>
            <div style={{fontFamily: F_BODY, fontSize: 24, fontWeight: 700, color: '#222', textAlign: 'center', letterSpacing: 2}}>
              个人取得诺贝尔奖和重大技术贡献时的年龄
            </div>
            <svg width={590} height={300} viewBox="0 0 590 300">
              {[
                {pts: sample(40, 9, 48), dash: false, color: '#33302a', at: 306},
                {pts: sample(38, 11, 48), dash: true, color: '#b03434', at: 320},
              ].map((c, ci) => {
                const px = (x: number) => 50 + (x / 80) * 500;
                const py = (v: number) => 260 - (v / 0.05) * 230;
                const dp = ss((f - c.at) / 40);
                const path = c.pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`).join(' ');
                let len = 0;
                for (let i = 1; i < c.pts.length; i++) len += Math.hypot(px(c.pts[i].x) - px(c.pts[i - 1].x), py(c.pts[i].y) - py(c.pts[i - 1].y));
                return (
                  <path key={ci} d={path} fill="none" stroke={c.color} strokeWidth={3}
                    strokeDasharray={`${len * dp} ${len * dp + 10}`}
                    strokeDashoffset={c.dash ? 0 : undefined} />
                );
              })}
              <line x1={50} y1={260} x2={560} y2={260} stroke="#333" strokeWidth={2} />
              <text x={300} y={290} fontSize={20} fill="#333" textAnchor="middle" fontFamily="Georgia">Age</text>
            </svg>
          </div>
        ) : null}
        <LightSweep opacity={0.04} period={520} />
      </Stage>

      <Sub size={43} subs={[
        [0, 40, '现代人的身体机能和古人是一样的'],
        [44, 104, '体内负责快乐的多巴胺'],
        [112, 162, '在15-20岁就达到顶峰'],
        [172, 218, '反应力是18岁达到顶峰'],
        [226, 276, '体能的巅峰状态在25-35岁之间'],
        [286, 346, '就连智力也是40岁左右最佳'],
        [356, 420, '不管从哪个维度来看'],
        [426, 482, '人过了40岁就是纯下坡路'],
        [488, 640, '人生体验能力曲线也是如此'],
      ]} />
      <FilmLook grain={0.05} vig={0.2} />
    </AbsoluteFill>
  );
};

export const REPL10_DURATION = DUR;
