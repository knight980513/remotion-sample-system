import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, spring, interpolate } from 'remotion';

/* ───── 音效辅助 ───── */
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const YELLOW = '#d6a117';
const GOLD = '#f0c040';
const BG_TOP = '#fff9ed';
const BG_BOT = '#fdf0d8';
const CHAT_BG = '#f8f2e6';
const INK = '#1a1508';
const GRAY = 'rgba(0,0,0,0.4)';

interface ChatMsg {
  type: 'text';
  text: string;
  sender: 'me' | 'them';
  name: string;
  delay: number;
}

const MESSAGES: ChatMsg[] = [
  { type: 'text', text: '各位朋友，欢迎收看今天的《时事锐评》', sender: 'me', name: '锐评君', delay: 0 },
  { type: 'text', text: '今天我们来聊聊国产手机这十年的格局之变', sender: 'me', name: '锐评君', delay: 35 },
  { type: 'text', text: '从"中华酷联"到"华米OV"——这个转变，值得深思', sender: 'me', name: '锐评君', delay: 70 },
  { type: 'text', text: '2026年国产高端手机市场份额：华为42%、小米28%、OPPO 22%、vivo 18%', sender: 'them', name: '数据助手', delay: 105 },
  { type: 'text', text: '这个数据很有说服力……华为的反弹比预期更猛', sender: 'them', name: '数据助手', delay: 140 },
  { type: 'text', text: '没错，但更关键的是供应链的底层逻辑变了', sender: 'me', name: '锐评君', delay: 175 },
  { type: 'text', text: '以前是"组装为王"，现在是"芯片定乾坤"', sender: 'me', name: '锐评君', delay: 210 },
];

/* ───── 3D 消息气泡 ───── */
const MessageBubble: React.FC<{ msg: ChatMsg; enterAt: number }> = ({ msg, enterAt }) => {
  const frame = useCurrentFrame();
  const rel = Math.max(0, frame - enterAt);
  const isMe = msg.sender === 'me';

  const entryS = spring({ frame: rel, fps: 30, config: { damping: 14, stiffness: 180, mass: 0.5 } });
  const op = interpolate(rel, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  const floatZ = interpolate(rel, [0, 20], [80, 0], { extrapolateRight: 'clamp' });

  // 单个消息的 3D 倾斜（缓慢浮动）
  const tilt = interpolate(Math.sin(rel / 50 + enterAt / 100), [-1, 1], [-2, 2]);

  return (
    <div style={{
      display: 'flex', flexDirection: isMe ? 'row-reverse' : 'row',
      alignItems: 'flex-end', gap: 10,
      opacity: op,
      transform: `perspective(600px) rotateY(${isMe ? tilt : -tilt}deg) translateZ(${-floatZ}px) scale(${entryS})`,
      transformOrigin: isMe ? 'right bottom' : 'left bottom',
      transformStyle: 'preserve-3d',
    }}>
      {/* 头像 */}
      <div style={{
        width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
        background: isMe ? `linear-gradient(135deg, ${YELLOW}, ${GOLD})` : '#e8e0d4',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 15, fontWeight: 900, color: isMe ? '#1a1508' : '#666',
        boxShadow: isMe ? '0 3px 10px rgba(214,161,23,0.2)' : 'none',
      }}>
        {isMe ? '锐' : 'D'}
      </div>

      <div style={{
        display: 'flex', flexDirection: 'column',
        alignItems: isMe ? 'flex-end' : 'flex-start',
        maxWidth: '72%',
        transformStyle: 'preserve-3d',
      }}>
        <span style={{
          fontSize: 12, color: GRAY, marginBottom: 4, fontWeight: 700,
          fontFamily: '"PingFang SC", "Microsoft YaHei", sans-serif',
          padding: isMe ? '0 4px 0 0' : '0 0 0 4px',
        }}>
          {msg.name}
        </span>

        {/* 3D 气泡卡片 */}
        <div style={{
          position: 'relative',
          padding: '12px 18px',
          borderRadius: isMe ? '18px 18px 6px 18px' : '18px 18px 18px 6px',
          background: isMe ? `linear-gradient(135deg, ${YELLOW}, ${GOLD})` : '#ffffff',
          color: isMe ? '#1a1508' : INK,
          fontSize: 15, lineHeight: 1.6, fontWeight: 600,
          transform: 'translateZ(4px)',
          // 3D 厚度（多层阴影模拟卡片厚度）
          boxShadow: isMe
            ? [
                '0 2px 0 rgba(180,135,20,0.3)',        // 底边厚度
                '0 4px 0 rgba(180,135,20,0.15)',
                '0 6px 0 rgba(180,135,20,0.06)',
                '0 8px 20px rgba(214,161,23,0.2)',    // 扩散阴影
              ].join(', ')
            : [
                '0 2px 0 rgba(0,0,0,0.03)',
                '0 4px 0 rgba(0,0,0,0.02)',
                '0 6px 0 rgba(0,0,0,0.01)',
                '0 8px 24px rgba(0,0,0,0.06)',
              ].join(', '),
          border: isMe ? 'none' : '1px solid rgba(0,0,0,0.04)',
        }}>
          {msg.text}
        </div>
      </div>
    </div>
  );
};

/* ───── 时间分割 ───── */
const TimeStamp: React.FC<{ label: string; enterAt: number }> = ({ label, enterAt }) => {
  const frame = useCurrentFrame();
  const rel = Math.max(0, frame - enterAt);
  const op = interpolate(rel, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: op, margin: '2px 0' }}>
      <div style={{ flex: 1, height: 1, background: 'rgba(0,0,0,0.06)' }} />
      <span style={{ fontSize: 11, color: GRAY, fontWeight: 600, fontFamily: '"PingFang SC", "Microsoft YaHei", sans-serif' }}>{label}</span>
      <div style={{ flex: 1, height: 1, background: 'rgba(0,0,0,0.06)' }} />
    </div>
  );
};

/* ───── 输入指示器 ───── */
const TypingIndicator: React.FC<{ name: string; enterAt: number }> = ({ name, enterAt }) => {
  const frame = useCurrentFrame();
  const rel = Math.max(0, frame - enterAt);
  const op = interpolate(rel, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, opacity: op }}>
      <div style={{
        width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
        background: '#e8e0d4',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 15, fontWeight: 900, color: '#666',
      }}>
        D
      </div>
      <div style={{
        padding: '10px 18px', borderRadius: 16, background: '#ffffff',
        border: '1px solid rgba(0,0,0,0.04)',
        display: 'flex', alignItems: 'center', gap: 4,
        boxShadow: '0 2px 0 rgba(0,0,0,0.02), 0 4px 0 rgba(0,0,0,0.01), 0 6px 16px rgba(0,0,0,0.04)',
      }}>
        <span style={{ fontSize: 12, color: GRAY, fontWeight: 600, marginRight: 4 }}>{name} 正在输入</span>
        {[0, 1, 2].map((i) => {
          const b = spring({ frame: Math.max(0, rel - i * 6), fps: 30, config: { damping: 10, stiffness: 300, mass: 0.3 } });
          return <div key={i} style={{ width: 5, height: 5, borderRadius: '50%', background: GRAY, transform: `translateY(${-b * 5}px)` }} />;
        })}
      </div>
    </div>
  );
};

/* ───── 主场景 ───── */
export const ChatFrame: React.FC = () => {
  const frame = useCurrentFrame();
  const cardEntry = spring({ frame, fps: 30, config: { damping: 18, stiffness: 80, mass: 0.7 } });
  const lastDelay = MESSAGES[MESSAGES.length - 1].delay;

  return (
    <AbsoluteFill style={{
      background: `linear-gradient(180deg, ${BG_TOP}, ${BG_BOT})`,
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      overflow: 'hidden',
    }}>
      {/* 手机框 */}
      <div style={{
        width: 400, height: 740, borderRadius: 36,
        background: CHAT_BG, overflow: 'hidden',
        transform: `scale(${cardEntry}) translateY(${interpolate(cardEntry, [0, 1], [30, 0])}px)`,
        opacity: cardEntry,
        display: 'flex', flexDirection: 'column',
        boxShadow: '0 8px 40px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.04)',
      }}>
        {/* 顶栏 */}
        <div style={{
          padding: '16px 20px', background: `linear-gradient(135deg, ${YELLOW}, ${GOLD})`,
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
            background: 'rgba(26,21,8,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 15, fontWeight: 900, color: '#1a1508',
          }}>
            锐
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 900, color: '#1a1508' }}>时事锐评</div>
            <div style={{ fontSize: 11, color: 'rgba(26,21,8,0.5)', fontWeight: 600 }}>在线 · 深度解读</div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#1a1508', letterSpacing: '0.06em', opacity: 0.7 }}>LIVE</span>
        </div>

        {/* 聊天区 */}
        <div style={{
          flex: 1, padding: '16px 16px 12px',
          display: 'flex', flexDirection: 'column', gap: 16,
          overflow: 'hidden', justifyContent: 'flex-end',
        }}>
          {frame >= 0 && <TimeStamp label="2026年7月11日" enterAt={0} />}

          {MESSAGES.map((msg, i) =>
            frame >= msg.delay ? <MessageBubble key={i} msg={msg} enterAt={msg.delay} /> : null
          )}

          {frame >= lastDelay + 28 && <TypingIndicator name="数据助手" enterAt={lastDelay + 28} />}
        </div>

        {/* 输入栏 */}
        <div style={{
          padding: '10px 14px 14px',
          display: 'flex', gap: 8, alignItems: 'center',
          borderTop: '1px solid rgba(0,0,0,0.04)',
        }}>
          <div style={{
            flex: 1, padding: '10px 16px', borderRadius: 22,
            background: '#ffffff', border: '1px solid rgba(0,0,0,0.06)',
            color: GRAY, fontSize: 13, fontWeight: 500,
          }}>
            输入消息...
          </div>
          <div style={{
            width: 38, height: 38, borderRadius: '50%',
            background: `linear-gradient(135deg, ${YELLOW}, ${GOLD})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#1a1508', fontSize: 17, fontWeight: 900,
            boxShadow: '0 2px 0 rgba(180,135,20,0.2), 0 4px 12px rgba(214,161,23,0.15)',
          }}>
            ↑
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', padding: '0 0 8px' }}>
          <div style={{ width: 130, height: 5, borderRadius: 3, background: 'rgba(0,0,0,0.06)' }} />
        </div>
      </div>

      {/* 音效层 */}
      {/* 开场：第一条消息气泡弹出 */}
      <音效 文件="03弹跳/bubble-01.wav" 帧={0} 音量={0.35} />
      {/* 数据助手首次回复：发送方切换节奏点，气泡弹出 */}
      <音效 文件="03弹跳/bubble-02.wav" 帧={105} 音量={0.35} />
      {/* 最后一条消息弹出：收尾节奏点 */}
      <音效 文件="03弹跳/bubble-01.wav" 帧={210} 音量={0.3} />
      {/* 输入指示器出现：三点弹跳 */}
      <音效 文件="03弹跳/pop-02.wav" 帧={238} 音量={0.3} />
    </AbsoluteFill>
  );
};
