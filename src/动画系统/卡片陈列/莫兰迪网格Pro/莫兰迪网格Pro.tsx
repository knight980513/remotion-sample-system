import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring, Easing, Audio, Sequence, staticFile } from 'remotion';

// 音效辅助组件：在指定全局帧播放音效库中的音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

// 高级莫兰迪 - 设计要点：大留白 / 克制排版 / 悬浮纸片 / 磁性连线 / 微噪声
const ITEMS = [
  { n: '01', title: '原理研究', sub: 'First Principles', desc: '决定上限的底层洞察', accent: '#C9AFA3', bg: '#F6EDE8', dot: '#A8887A' },
  { n: '02', title: '热加载', sub: 'Hot Reload', desc: '边用边改，无感迭代', accent: '#9BB5C8', bg: '#EAF0F6', dot: '#6B8FA8' },
  { n: '03', title: '过程反馈', sub: 'In-Process', desc: '使用中即时给予信号', accent: '#A8C4A8', bg: '#EAF2EA', dot: '#7AA07A' },
  { n: '04', title: '数据反馈', sub: 'Data Loop', desc: '发布后真实数据回流', accent: '#C4B59A', bg: '#F2EFE6', dot: '#9A8A6B' },
  { n: '05', title: '自更新机制', sub: 'Self-Evolution', desc: 'AI 帮你写下一个 Skill', accent: '#B5A9C4', bg: '#F0ECF6', dot: '#8A7CA8' },
];

// U型路径：0→1→2→3 (右) →4 (下) ←3个点，最后回到4下方
const POS = [
  { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 },
  { x: 2, y: 1 }, { x: 1, y: 1 },
];

export const MorandiGridPro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const duration = 300;

  // 镜头微推入 + 视差
  const camProgress = interpolate(frame, [0, duration], [0, 1], { easing: Easing.bezier(0.22, 1, 0.36, 1) });
  const camScale = interpolate(camProgress, [0, 1], [1, 1.035]);
  const camY = interpolate(camProgress, [0, 1], [0, -6]);

  return (
    <AbsoluteFill style={{ background: '#F8F5F1', overflow: 'hidden' }}>
      {/* 底层纸纹 */}
      <div style={{
        position: 'absolute', inset: 0,
        background:
          'radial-gradient(1200px 600px at 50% -10%, rgba(201,175,163,0.18), transparent 60%),' +
          'radial-gradient(900px 500px at 85% 90%, rgba(155,181,200,0.14), transparent 60%),' +
          'linear-gradient(180deg, #F8F5F1 0%, #F2EDE6 100%)',
      }} />
      {/* 噪点 */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.045,
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E")`,
      }} />

      {/* 顶部编排 */}
      <div style={{
        position: 'absolute', top: 64, left: 96, right: 96,
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
        transform: `translateY(${camY}px) scale(${camScale})`, transformOrigin: '50% 0%',
      }}>
        <div>
          <div style={{
            fontFamily: 'Inter, PingFang SC, sans-serif',
            fontSize: 11, letterSpacing: 5, color: '#9A8A7E', fontWeight: 600, marginBottom: 14,
            opacity: interpolate(frame, [0, 18], [0, 1]),
            transform: `translateY(${interpolate(frame, [0, 18], [8, 0])}px)`,
          }}>
            DESIGN SYSTEM — SKILLS
          </div>
          <div style={{
            fontFamily: 'Noto Serif SC, Source Han Serif, serif',
            fontSize: 44, fontWeight: 700, color: '#2B211C', letterSpacing: 2, lineHeight: 1,
            opacity: interpolate(frame, [6, 28], [0, 1]),
            transform: `translateY(${interpolate(frame, [6, 28], [14, 0])}px)`,
          }}>
            自更新 <span style={{ fontWeight: 400, color: '#9A8A7E' }}>体系</span>
          </div>
          <div style={{
            marginTop: 12, width: 56, height: 2, background: '#C9AFA3', borderRadius: 2,
            transformOrigin: 'left',
            transform: `scaleX(${interpolate(frame, [18, 38], [0, 1])})`,
            opacity: interpolate(frame, [18, 28], [0, 1]),
          }} />
        </div>
        <div style={{
          textAlign: 'right', fontFamily: 'Inter, sans-serif',
          opacity: interpolate(frame, [20, 40], [0, 1]),
          transform: `translateY(${interpolate(frame, [20, 40], [8, 0])}px)`,
        }}>
          <div style={{ fontSize: 10, letterSpacing: 3, color: '#B8A99C', fontWeight: 600 }}>05 STAGES</div>
          <div style={{ fontSize: 13, color: '#9A8A7E', marginTop: 4, lineHeight: 1.6 }}>
            从原理到自进化<br />闭环设计
          </div>
        </div>
      </div>

      {/* 卡片舞台 - 居中 */}
      <div style={{
        position: 'absolute', left: '50%', top: 200,
        width: 1120, height: 560,
        transform: `translateX(-50%) translateY(${camY}px) scale(${camScale})`,
        transformOrigin: '50% 0%',
      }}>
        {/* 连接线 SVG - 磁性细线 */}
        <svg width={1120} height={560} style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}>
          {[
            { from: 0, to: 1, dir: 'h' },
            { from: 1, to: 2, dir: 'h' },
            { from: 2, to: 3, dir: 'v' },
            { from: 3, to: 4, dir: 'h-rev' },
          ].map((c, i) => {
            const a = POS[c.from]; const b = POS[c.to];
            const ax = 140 + a.x * 340 + 148; const ay = 44 + a.y * 220 + 88;
            const bx = 140 + b.x * 340 + 148; const by = 44 + b.y * 220 + 88;
            // 起点延迟
            const appearAt = 28 + i * 18;
            const prog = spring({ frame: Math.max(0, frame - appearAt), fps, config: { damping: 18, mass: 0.7 } });
            const len = Math.hypot(bx - ax, by - ay);
            const curLen = len * prog;
            const angle = Math.atan2(by - ay, bx - ax);
            const mx = ax + Math.cos(angle) * curLen;
            const my = ay + Math.sin(angle) * curLen;
            const op = interpolate(frame - appearAt, [0, 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <g key={i} opacity={op}>
                {/* 轨道阴影 */}
                <line x1={ax} y1={ay} x2={bx} y2={by} stroke="rgba(0,0,0,0.06)" strokeWidth={2} strokeLinecap="round" />
                {/* 主线 */}
                <line x1={ax} y1={ay} x2={mx} y2={my} stroke="#9A8A7E" strokeWidth={1.25} strokeLinecap="round" strokeDasharray="0" />
                {/* 箭头 */}
                {prog > 0.9 && (
                  <g transform={`translate(${bx},${by}) rotate(${(angle * 180) / Math.PI})`}>
                    <path d="M -10 -5 L 0 0 L -10 5" fill="none" stroke="#9A8A7E" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
                {/* 移动光点 */}
                {prog < 1 && (
                  <circle cx={mx} cy={my} r={2.5} fill="#C9AFA3" opacity={0.9} />
                )}
              </g>
            );
          })}
        </svg>

        {/* 卡片 */}
        {ITEMS.map((it, i) => {
          const col = POS[i].x; const row = POS[i].y;
          const baseX = 140 + col * 340;
          const baseY = 44 + row * 220;
          const delay = 8 + i * 22;
          const p = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 14, mass: 0.9, stiffness: 90 } });
          const y = interpolate(p, [0, 1], [24, 0]);
          const scale = interpolate(p, [0, 1], [0.92, 1]);
          const rot = interpolate(p, [0, 1], [0.6, 0]);
          const opacity = interpolate(frame - delay, [0, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const isActive = frame > 110 + i * 8 && frame < 220 + i * 5;
          const lift = isActive ? -6 : 0;
          const shadowOp = isActive ? 0.18 : 0.10;

          return (
            <div
              key={i}
              style={{
                position: 'absolute', left: baseX, top: baseY,
                width: 296, height: 176,
                opacity,
                transform: `translateY(${y + lift}px) scale(${scale}) rotate(${rot}deg)`,
              }}
            >
              {/* 悬浮阴影 */}
              <div style={{
                position: 'absolute', inset: 0,
                background: `rgba(43,33,28,${shadowOp})`,
                filter: 'blur(24px)', borderRadius: 20,
                transform: 'translateY(14px) scale(0.92)',
              }} />
              {/* 卡片本体 */}
              <div style={{
                position: 'absolute', inset: 0,
                background: `linear-gradient(180deg, ${it.bg} 0%, #FFFFFF 65%)`,
                borderRadius: 20,
                border: `1px solid rgba(43,33,28,0.07)`,
                boxShadow: isActive
                  ? '0 14px 36px rgba(43,33,28,0.14), 0 1px 0 rgba(255,255,255,0.9) inset'
                  : '0 8px 24px rgba(43,33,28,0.08), 0 1px 0 rgba(255,255,255,0.9) inset',
                overflow: 'hidden',
                padding: '20px 22px 18px',
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              }}>
                {/* 顶部：编号 + 圆点 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                  }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 10,
                      background: '#2B211C', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', fontFamily: 'JetBrains Mono, monospace', fontSize: 11, fontWeight: 700, letterSpacing: 0.5,
                    }}>
                      {it.n}
                    </div>
                    <div>
                      <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, letterSpacing: 2, color: '#B8A99C', fontWeight: 600, lineHeight: 1 }}>{it.sub.toUpperCase()}</div>
                      <div style={{ fontFamily: 'Noto Serif SC, serif', fontSize: 11, color: '#B8A99C', marginTop: 2, letterSpacing: 0.5 }}>{it.sub}</div>
                    </div>
                  </div>
                  <div style={{
                    width: 8, height: 8, borderRadius: 8, background: it.dot,
                    boxShadow: `0 0 0 6px ${it.dot}18`,
                    marginTop: 6,
                    transform: `scale(${isActive ? 1.25 : 1})`,
                  }} />
                </div>

                {/* 标题 */}
                <div>
                  <div style={{
                    fontFamily: 'Noto Serif SC, PingFang SC, serif',
                    fontSize: 20, fontWeight: 700, color: '#2B211C', letterSpacing: 1, lineHeight: 1,
                    marginTop: 6,
                  }}>
                    {it.title}
                  </div>
                  <div style={{
                    fontFamily: 'Inter, PingFang SC, sans-serif',
                    fontSize: 12, color: '#8A7A6E', marginTop: 8, lineHeight: 1.5, fontWeight: 400,
                  }}>
                    {it.desc}
                  </div>
                </div>

                {/* 底部细线 + 装饰 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                  <div style={{ flex: 1, height: 1, background: 'rgba(43,33,28,0.08)' }} />
                  <div style={{ width: 24, height: 1, background: it.accent, borderRadius: 1, opacity: 0.9 }} />
                </div>

                {/* 悬浮光泽 */}
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0, height: 1,
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.9), transparent)',
                  opacity: 0.9,
                }} />
              </div>

              {/* 激活描边 */}
              <div style={{
                position: 'absolute', inset: -1, borderRadius: 20,
                border: `1px solid ${isActive ? it.accent + '55' : 'transparent'}`,
                pointerEvents: 'none',
              }} />
            </div>
          );
        })}
      </div>

      {/* 底部署名 */}
      <div style={{
        position: 'absolute', bottom: 28, left: 96, right: 96,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        opacity: interpolate(frame, [60, 90], [0, 1]),
        transform: `translateY(${interpolate(frame, [60, 90], [8, 0])}px)`,
      }}>
        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 2, color: '#B8A99C' }}>
          MORANDI · MATTE · NEUMORPH
        </div>
        <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#B8A99C' }}>
          Closed loop — Principles → Self-evolution
        </div>
      </div>

      {/* 音效：首张卡片（01 原理研究）spring 弹入落位 */}
      <音效 文件="03弹跳/pop-01.wav" 帧={8} 音量={0.3} />
      {/* 音效：首条磁性连接线从①向②划出（同类连线只配首条） */}
      <音效 文件="01转场/whoosh-03.wav" 帧={28} 音量={0.25} />
      {/* 音效：第⑤张"自更新机制"卡片弹入，五卡集齐 */}
      <音效 文件="03弹跳/pop-02.wav" 帧={96} 音量={0.3} />
      {/* 音效：高亮巡检开始，首张卡片轻轻上浮 */}
      <音效 文件="04点击/click-06.wav" 帧={111} 音量={0.2} />
    </AbsoluteFill>
  );
};
