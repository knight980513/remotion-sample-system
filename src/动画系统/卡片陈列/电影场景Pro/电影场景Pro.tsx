import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing, spring } from 'remotion';

const CARDS = [
  { user: '学术小王', role: 'DATA ANALYST', text: '这组数据太强了，模型已经收敛到新边界', color: '#E8E6E1', avatar: '#B8C4D4', z: -520, x: -140, y: -260 },
  { user: '科技评论员', role: 'TECH REVIEW', text: '能量密度提升10倍，航空级应用正式打开', color: '#FFFFFF', avatar: '#FF6B8A', z: 0, x: 0, y: 0, featured: true },
  { user: '实验室观察员', role: 'LAB NOTES', text: '活性离子消耗降低90%，循环寿命超预期', color: '#E8E6E1', avatar: '#2D7DFF', z: 520, x: 160, y: 270 },
  { user: '产业观察', role: 'INDUSTRY', text: '供应链正在重构，成本曲线被彻底改写', color: '#E8E6E1', avatar: '#1A1A1A', z: -260, x: 120, y: -110, small: true },
  { user: '前沿速览', role: 'FRONTIER', text: '下一步：固态电解质的量产临界点', color: '#E8E6E1', avatar: '#C9A84A', z: 320, x: -110, y: 180, small: true },
];

const ProCard: React.FC<{ c: typeof CARDS[0]; frame: number; focusZ: number;}> = ({ c, frame, focusZ }) => {
  const dz = c.z - focusZ;
  const absZ = Math.abs(dz);
  const blur = absZ / 55;
  const scale = interpolate(absZ, [0, 520], [1, 0.86]);
  const opacity = interpolate(absZ, [0, 520], [1, 0.42]);
  const sat = interpolate(absZ, [0, 520], [1, 0.35]);
  const isFocus = absZ < 60;

  // 焦内卡片微呼吸
  const breathe = isFocus ? Math.sin(frame * 0.06) * 1.5 : 0;

  return (
    <div style={{
      position: 'absolute',
      left: '50%', top: '50%',
      width: c.small ? 520 : 680,
      padding: c.small ? '22px 26px' : '32px 36px',
      background: c.featured
        ? 'linear-gradient(180deg, #FFFFFF 0%, #FCFCFB 100%)'
        : 'rgba(255,255,255,0.96)',
      borderRadius: 16,
      display: 'flex', gap: 18, alignItems: 'flex-start',
      boxShadow: isFocus
        ? '0 28px 80px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.9) inset, 0 1px 0 rgba(255,255,255,1) inset'
        : '0 16px 48px rgba(0,0,0,0.28), 0 0 0 1px rgba(255,255,255,0.6) inset',
      transform: `translate(-50%, -50%) translate3d(${c.x}px, ${c.y + breathe}px, ${c.z}px) scale(${scale})`,
      filter: `blur(${blur}px) saturate(${sat})`,
      opacity,
      border: isFocus ? '1px solid rgba(201,168,74,0.18)' : '1px solid rgba(0,0,0,0.06)',
    }}>
      {/* 聚焦光条 */}
      {isFocus && (
        <div style={{
          position: 'absolute', top: 0, left: 14, right: 14, height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(201,168,74,0.5), transparent)',
        }} />
      )}
      <div style={{
        width: isFocus ? 54 : 44, height: isFocus ? 54 : 44, borderRadius: '50%',
        background: c.avatar, flexShrink: 0, marginTop: 2,
        boxShadow: isFocus ? '0 4px 16px rgba(0,0,0,0.15)' : 'none',
        border: '2px solid rgba(255,255,255,0.9)',
      }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 6 }}>
          <span style={{
            fontFamily: 'Inter, PingFang SC, sans-serif',
            fontWeight: 700, color: '#1A1A1A',
            fontSize: c.small ? 16 : 18, letterSpacing: 0.2,
          }}>{c.user}</span>
          <span style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 9, letterSpacing: 1.5, color: '#9A9A9A', fontWeight: 600,
          }}>{c.role}</span>
          {isFocus && <span style={{
            marginLeft: 'auto', fontSize: 9, letterSpacing: 1.2, color: '#C9A84A', fontWeight: 700,
            background: 'rgba(201,168,74,0.12)', padding: '2px 8px', borderRadius: 20, fontFamily: 'JetBrains Mono, monospace',
          }}>IN FOCUS</span>}
        </div>
        <div style={{
          fontFamily: 'Noto Serif SC, PingFang SC, serif',
          color: '#1A1A1A',
          fontSize: c.small ? 18 : 22,
          lineHeight: 1.45,
          fontWeight: c.featured ? 600 : 500,
          letterSpacing: 0.2,
        }}>
          {c.text}
        </div>
        {isFocus && (
          <div style={{
            marginTop: 12, display: 'flex', gap: 8, alignItems: 'center',
            fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#9A9A9A', letterSpacing: 0.5,
          }}>
            <span style={{ width: 28, height: 1, background: '#E5E5E5' }} />
            12.4k 讨论 · 2小时前
          </div>
        )}
      </div>
    </div>
  );
};

export const CinematicScenePro: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  // 镜头：推轨 + 轻微环绕 + 呼吸
  const p = interpolate(frame, [0, durationInFrames], [0, 1], { easing: Easing.bezier(0.33, 0, 0.67, 1) });
  // Z轴焦点从 -200 推到 +200，制造焦点转移
  const focusZ = interpolate(p, [0, 1], [-260, 260]);
  const camX = interpolate(p, [0, 1], [180, -180]);
  const camY = interpolate(p, [0, 1], [-14, 14]) + Math.sin(frame * 0.02) * 4;
  const camRotY = interpolate(p, [0, 1], [-18, 16]);
  const camRotX = interpolate(p, [0, 1], [6, -3]);
  // 景深光圈开合
  const aperture = interpolate(frame, [0, 40, durationInFrames - 40, durationInFrames], [0.5, 1, 1, 0.5]);

  // 灯光扫描
  const lightX = interpolate(p, [0, 1], [-400, 400]);

  return (
    <AbsoluteFill style={{ background: '#070708', overflow: 'hidden' }}>
      {/* 底色 + 网格 */}
      <AbsoluteFill style={{
        background:
          'radial-gradient(1000px 600px at 50% 50%, #1A1A1E 0%, #0A0A0B 55%, #000000 100%)',
      }} />
      {/* 细网格 */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.06,
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
        transform: `translateX(${camX * 0.06}px) translateY(${camY * 0.06}px)`,
      }} />
      {/* 扫描光 */}
      <div style={{
        position: 'absolute', top: 0, bottom: 0, width: 2,
        left: `calc(50% + ${lightX}px)`,
        background: 'linear-gradient(180deg, transparent, rgba(201,168,74,0.35), transparent)',
        filter: 'blur(1px)', opacity: 0.6 * aperture,
      }} />
      {/* 顶部标题 */}
      <div style={{
        position: 'absolute', top: 48, left: 0, right: 0, textAlign: 'center', zIndex: 10,
        opacity: interpolate(frame, [0, 24], [0, 1]),
        transform: `translateY(${interpolate(frame, [0, 24], [10, 0])}px)`,
      }}>
        <div style={{
          fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 4, color: 'rgba(255,255,255,0.45)', fontWeight: 600,
        }}>
          CINEMATIC · DEPTH OF FIELD — 5 LAYERS
        </div>
        <div style={{
          marginTop: 8, fontFamily: 'Noto Serif SC, serif', fontSize: 13, color: 'rgba(255,255,255,0.28)', letterSpacing: 1,
        }}>
          焦点跟随 · 真实虚化 · 磨砂光斑
        </div>
      </div>

      {/* 3D 舞台 */}
      <div style={{
        width: '100%', height: '100%',
        perspective: '1400px',
        perspectiveOrigin: `50% ${50 + camY * 0.1}%`,
        display: 'flex', justifyContent: 'center', alignItems: 'center',
      }}>
        <div style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${camRotX}deg) rotateY(${camRotY}deg) translateX(${camX}px) translateY(${camY}px)`,
          width: '100%', height: '100%', position: 'relative',
        }}>
          {/* 景深参考线 - 地面 */}
          <div style={{
            position: 'absolute', left: '50%', top: '50%',
            width: 1200, height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)',
            transform: 'translate(-50%, 220px) rotateX(75deg)',
          }} />

          {CARDS.map((c, i) => (
            <ProCard key={i} c={c} frame={frame} focusZ={focusZ} />
          ))}

          {/* 焦点框 - 跟随 */}
          <div style={{
            position: 'absolute', left: '50%', top: '50%',
            width: 720, height: 110, border: '1px solid rgba(201,168,74,0.0)',
            transform: `translate(-50%, -50%) translate3d(0,0,${focusZ}px)`,
            boxShadow: '0 0 0 1px rgba(201,168,74,0.12)', borderRadius: 16, opacity: 0.0,
          }} />
        </div>
      </div>

      {/* 暗角 + 晕影 */}
      <AbsoluteFill style={{
        background: 'radial-gradient(1200px 800px at 50% 50%, transparent 40%, rgba(0,0,0,0.55) 85%, rgba(0,0,0,0.85) 100%)',
        pointerEvents: 'none',
      }} />
      {/* 顶部光晕 */}
      <div style={{
        position: 'absolute', top: -120, left: '50%', width: 800, height: 400,
        background: 'radial-gradient(ellipse at 50% 0%, rgba(201,168,74,0.14), transparent 70%)',
        transform: 'translateX(-50%)', filter: 'blur(24px)', opacity: aperture,
      }} />
      {/* 底部信息条 */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 52,
        background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.65))',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 32px',
        borderTop: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 2, color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>FOCUS Z</span>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#fff', background: 'rgba(255,255,255,0.08)', padding: '3px 10px', borderRadius: 20 }}>
            {Math.round(focusZ)}mm
          </span>
          <span style={{ width: 1, height: 14, background: 'rgba(255,255,255,0.12)' }} />
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 1.5, color: 'rgba(255,255,255,0.35)' }}>
            f/1.4 · 50mm · APERTURE {aperture.toFixed(2)}
          </span>
        </div>
        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, letterSpacing: 1, color: 'rgba(255,255,255,0.35)' }}>
          {frame} / {durationInFrames} — DOLLY + ORBIT
        </div>
      </div>

      {/* 焦点指示点 */}
      <div style={{
        position: 'absolute', right: 32, top: '50%', transform: 'translateY(-50%)',
        display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center',
      }}>
        {CARDS.map((c, i) => {
          const dist = Math.abs(c.z - focusZ);
          const isActive = dist < 80;
          return (
            <div key={i} style={{
              width: isActive ? 14 : 6, height: isActive ? 14 : 6, borderRadius: '50%',
              background: isActive ? '#C9A84A' : 'rgba(255,255,255,0.18)',
              border: isActive ? '2px solid rgba(255,255,255,0.9)' : 'none',
              boxShadow: isActive ? '0 0 12px rgba(201,168,74,0.6)' : 'none',
            }} />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
