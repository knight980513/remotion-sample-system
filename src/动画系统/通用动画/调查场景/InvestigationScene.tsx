import React from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  useCurrentFrame,
  Video,
  staticFile,
} from 'remotion';

const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const HighlightSpan: React.FC<{ children: React.ReactNode; delay: number; startFrame: number }> = ({ children, delay, startFrame }) => {
  const frame = useCurrentFrame();
  const widthProgress = interpolate(
    frame - startFrame - delay,
    [0, 15],
    [0, 100],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <span style={{ position: 'relative', display: 'inline-block', color: '#1a1a1a', fontWeight: 'bold' }}>
      <span
        style={{
          position: 'absolute',
          left: 0,
          top: '10%',
          bottom: '10%',
          width: `${widthProgress}%`,
          backgroundColor: '#e63946',
          zIndex: -1,
          transform: 'skewX(-3deg)',
          borderRadius: '0 4px 4px 0',
        }}
      />
      <span style={{ position: 'relative', zIndex: 1, color: 'white' }}>{children}</span>
    </span>
  );
};

const ScrollText: React.FC<{ children: React.ReactNode; delay: number }> = ({ children, delay }) => {
  const frame = useCurrentFrame();
  const local = frame - delay;
  const opacity = interpolate(local, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div style={{ opacity, marginBottom: '20px' }}>
      {children}
    </div>
  );
};

export const InvestigationScene: React.FC = () => {
  const frame = useCurrentFrame();
  const scrollY = interpolate(frame, [0, 40, 600], [1000, 1000, -1500], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: '#1a1a1a', overflow: 'hidden' }}>
      <AbsoluteFill>
        <Video
          src={staticFile('market_street_crowd_1_pexels_540p.mp4')}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          muted
          loop
        />
        <div style={{
          position: 'absolute', inset: 0,
          background: `
            radial-gradient(ellipse at 30% 40%, rgba(42,42,62,0.4) 0%, rgba(0,0,0,0.6) 100%)
          `,
        }} />
        <div style={{
          position: 'absolute', inset: 0,
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
          backgroundColor: 'rgba(255,255,255,0.04)',
        }} />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          perspective: '1200px',
        }}
      >
        <div
          style={{
            width: '84%',
            fontFamily: 'sans-serif',
            fontSize: '40px',
            lineHeight: '1.5',
            transform: 'rotateX(4deg) rotateY(-12deg) rotateZ(1.5deg)',
            transformStyle: 'preserve-3d',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'relative',
              backgroundColor: 'rgba(252,249,242,0.5)',
              borderRadius: 16,
              boxShadow: `
                0 2px 4px rgba(0,0,0,0.06),
                0 8px 24px rgba(0,0,0,0.1),
                0 32px 64px rgba(0,0,0,0.15)
              `,
              padding: '60px 80px',
              transform: `translateY(${scrollY}px)`,
              border: '1px solid rgba(255,255,255,0.6)',
              outline: '1px solid transparent',
            }}
          >
            <div style={{
              position: 'absolute', inset: 0, borderRadius: 16, overflow: 'hidden', pointerEvents: 'none',
              zIndex: 0,
            }}>
              <svg width="100%" height="100%" style={{ position: 'absolute' }}>
                <filter id="card-noise">
                  <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="4" stitchTiles="stitch" />
                  <feColorMatrix type="saturate" values="0" />
                  <feComponentTransfer>
                    <feFuncR type="linear" slope="0.4" intercept="0.3" />
                    <feFuncG type="linear" slope="0.4" intercept="0.3" />
                    <feFuncB type="linear" slope="0.4" intercept="0.3" />
                  </feComponentTransfer>
                </filter>
                <rect width="100%" height="100%" filter="url(#card-noise)" opacity="0.06" />
              </svg>
              <div style={{
                position: 'absolute', inset: 0,
                background: 'radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.4) 0%, transparent 60%)',
              }} />
            </div>

            <div style={{ position: 'relative', zIndex: 1 }}>
              <ScrollText delay={2}>
                <span style={{ fontSize: '48px', fontWeight: 'bold', color: '#c0392b' }}>小米</span>
              </ScrollText>
              <ScrollText delay={5}>
                2022年1月：<HighlightSpan delay={5} startFrame={0}>被追缴65.3亿卢比</HighlightSpan>（约5.7亿元人民币）税款，<br />
                <span style={{ fontSize: '34px', color: '#111' }}>理由是未将特许权使用费计入进口商品价值。印度税务部门指控小米印度子公司以"特许权使用费"名义向母公司非法汇款，违反了外汇管理法。</span>
              </ScrollText>
              <ScrollText delay={8}>
                <span style={{ fontSize: '34px', color: '#111' }}>小米多次强调其经营合法合规，并通过法律途径申诉。2023年4月，印度执法局冻结了小米印度约555.1亿卢比（约合48亿元人民币）的资产，引发国际社会广泛关注。</span>
              </ScrollText>
              <ScrollText delay={11}>
                <span style={{ fontSize: '34px', color: '#111' }}>2023年10月，印度高等法院部分驳回了小米的申诉请求，案件仍在进一步审理中。行业分析师指出，此案可能对中资企业在印度的营商环境产生深远影响。</span>
              </ScrollText>

              <div style={{ height: '50px' }} />

              <ScrollText delay={14}>
                <span style={{ fontSize: '48px', fontWeight: 'bold', color: '#c0392b' }}>OPPO</span>
              </ScrollText>
              <ScrollText delay={17}>
                2022年7月：<HighlightSpan delay={17} startFrame={0}>被指控逃避439亿卢比</HighlightSpan>（约5.5亿美元）关税，<br />
                <span style={{ fontSize: '34px', color: '#111' }}>因未将特许权使用费纳入进口申报。印度税收情报局（DRI）指控OPPO在进口手机零部件时，未将部分专利授权费计入商品价值，涉嫌逃税。</span>
              </ScrollText>
              <ScrollText delay={20}>
                <span style={{ fontSize: '34px', color: '#111' }}>2021年底：曾遭印度税务部门突击搜查，指控其"涉嫌逃税"。OPPO表示将积极配合调查，并已按照相关法规补缴了部分税款。此案成为继小米之后，第二起引发高度关注的中资企业税务纠纷。</span>
              </ScrollText>
              <ScrollText delay={65}>
                <span style={{ fontSize: '34px', color: '#111' }}>2023年8月，消息人士透露OPPO已与印度政府达成部分和解协议，同意支付约65亿卢比以解决部分争议，但核心指控仍在法律程序中。</span>
              </ScrollText>

              <div style={{ height: '50px' }} />

              <ScrollText delay={100}>
                <span style={{ fontSize: '48px', fontWeight: 'bold', color: '#c0392b' }}>vivo</span>
              </ScrollText>
              <ScrollText delay={103}>
                2022年7月：<HighlightSpan delay={103} startFrame={0}>被印度执法局冻结约46.5亿卢比</HighlightSpan>（约4亿元人民币）资产，<br />
                <span style={{ fontSize: '34px', color: '#111' }}>理由与小米案类似，指控其通过关联公司向境外转移资金。印度执法局（ED）在多个邦对vivo印度关联公司进行了突击搜查。</span>
              </ScrollText>
              <ScrollText delay={140}>
                <span style={{ fontSize: '34px', color: '#111' }}>vivo已向德里高等法院提起诉讼，质疑冻结令的合法性。2023年初，法院要求vivo提供约1.2亿美元银行担保以解冻部分账户。vivo强调一直遵守印度法律法规，将坚决捍卫自身权益。</span>
              </ScrollText>

              <div style={{ height: '50px' }} />

              <ScrollText delay={170}>
                <span style={{ fontSize: '48px', fontWeight: 'bold', color: '#c0392b' }}>华为</span>
              </ScrollText>
              <ScrollText delay={173}>
                2020年至今：在印度市场持续面临<HighlightSpan delay={173} startFrame={0}>税务审查和业务限制</HighlightSpan>，<br />
                <span style={{ fontSize: '34px', color: '#111' }}>印度政府以国家安全为由，将华为排除在5G网络建设之外。同时，印度税务部门对华为在印度的关联公司进行了多次税务审查，涉及转让定价和特许权使用费等争议。</span>
              </ScrollText>
              <ScrollText delay={210}>
                <span style={{ fontSize: '34px', color: '#111' }}>尽管华为在印度仍有研发中心，但其电信设备销售业务已大幅萎缩。2023年，华为印度收入较巅峰时期下降了超过70%，裁员比例超过60%。</span>
              </ScrollText>

              <div style={{ height: '50px' }} />

              <ScrollText delay={240}>
                <span style={{ fontSize: '48px', fontWeight: 'bold', color: '#c0392b' }}>中兴</span>
              </ScrollText>
              <ScrollText delay={243}>
                2016–2023年：<HighlightSpan delay={243} startFrame={0}>多次遭遇印度税务部门调查和资产冻结</HighlightSpan>，<br />
                <span style={{ fontSize: '34px', color: '#111' }}>印度税务局指控中兴通讯在印度的子公司通过虚假交易和高额特许权使用费将利润转移至境外。2017年，印度税务部门曾要求中兴补缴约3.5亿人民币的税款。</span>
              </ScrollText>
              <ScrollText delay={280}>
                <span style={{ fontSize: '34px', color: '#111' }}>2023年，随着中印关系持续紧张，中兴在印度的电信设备市场份额进一步萎缩，业务已基本处于停滞状态。行业观察人士认为，中资科技企业在印度的黄金时期已经过去。</span>
              </ScrollText>
            </div>
          </div>
        </div>
      </AbsoluteFill>

      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 133, zIndex: 1, pointerEvents: 'none',
        background: `
          linear-gradient(180deg, rgba(26,26,26,1) 0%, rgba(26,26,26,0.95) 25%, rgba(26,26,26,0.6) 55%, rgba(26,26,26,0) 80%, rgba(26,26,26,0) 100%),
          linear-gradient(182deg, rgba(26,26,26,0.98) 0%, rgba(26,26,26,0.92) 27%, rgba(26,26,26,0.55) 57%, rgba(26,26,26,0) 82%, rgba(26,26,26,0) 100%),
          linear-gradient(178deg, rgba(26,26,26,0.95) 0%, rgba(26,26,26,0.9) 23%, rgba(26,26,26,0.5) 53%, rgba(26,26,26,0) 78%, rgba(26,26,26,0) 100%)
        `,
      }} />

      {/* 开场快门定格，调查档案开场 */}
      <音效 文件="04点击/click-04.wav" 帧={0} 音量={0.25} />
      {/* 小米段落红色高亮划线扫过（开场唯一在画面内的划线） */}
      <音效 文件="01转场/whoosh-03.wav" 帧={10} 音量={0.2} />
      {/* 文档卡片开始向上滑动 */}
      <音效 文件="08纸张/paper-slide.wav" 帧={40} 音量={0.3} />
      {/* vivo 节滚入画面中心，翻节节奏点 */}
      <音效 文件="08纸张/page-flip-02.wav" 帧={260} 音量={0.22} />
    </AbsoluteFill>
  );
};
