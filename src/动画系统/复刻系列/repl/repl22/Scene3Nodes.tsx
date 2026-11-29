/**
 * Repl22 场景3 —— 三段微距照片背景 + 蓝色节点图逐步生长（250 帧）
 * 背景：水滴 / 油泡 / 乳液飞溅三张图库微距照片，代码内 Ken Burns + 调色切换；
 * 节点图全部代码绘制：胶囊「β-D-葡萄糖苷」带运动模糊飞入、「水杨苷」圆恒常存在、
 * 「水杨醇」「葡萄糖」同步淡入、「水杨酸」+ 氧化边；连线 draw-on + 斜体边标签。
 *  0-2.0s    水滴微距（代码节点：水杨苷 + 胶囊飞入）
 *  2.0-3.3s  油泡微距（水杨醇 + 葡萄糖 同步淡入 + 水解边）
 *  3.3-4.2s  乳液飞溅微距（水杨酸 + 氧化边）
 */
import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  DrawEdge,
  EdgeLabel,
  KenImage,
  NODE_BLUE,
  NodeCircle,
  Subtitles,
  ProgressBar,
  seg,
} from './kit22';

export const SCENE3_DURATION = 250;

const BG2 = 120;
const BG3 = 200;

const pill = {x: 420, y: 354};
const salicin = {x: 702, y: 539};
const alcohol = {x: 1035, y: 318};
const acid = {x: 1517, y: 322};
const glucose = {x: 1035, y: 769};

/** 胶囊飞入（带运动模糊拖影） */
const FlyPill: React.FC<{at: number; x: number; y: number; label: string}> = ({at, x, y, label}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: f - at, fps, config: {damping: 16, stiffness: 90, mass: 0.7}});
  const px = interpolate(p, [0, 1], [x - 620, x]);
  return (
    <div
      style={{
        position: 'absolute',
        left: px,
        top: y,
        transform: `translate(-50%,-50%) scale(${0.7 + p * 0.3})`,
        opacity: Math.min(1, p * 1.6),
        filter: p < 0.85 ? `blur(${(1 - p) * 14}px)` : 'none',
      }}
    >
      <div
        style={{
          background: `linear-gradient(180deg, #3f95f2, ${NODE_BLUE})`,
          color: '#fff',
          fontFamily: '"Microsoft YaHei", sans-serif',
          fontWeight: 900,
          fontSize: 30,
          letterSpacing: 2,
          padding: '13px 26px',
          borderRadius: 999,
          boxShadow: '0 6px 18px rgba(0,40,90,0.45)',
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    </div>
  );
};

export const Scene3Nodes: React.FC = () => {
  const f = useCurrentFrame();
  const bg1o = f < BG2 ? 1 : Math.max(0, 1 - seg(f, BG2, BG2 + 8));
  const bg2o = f >= BG2 ? (f < BG3 ? 1 : Math.max(0, 1 - seg(f, BG3, BG3 + 8))) : 0;
  const bg3o = f >= BG3 ? 1 : 0;
  const twinP = seg(f, 155, 175);

  return (
    <AbsoluteFill style={{background: '#3b3e43', overflow: 'hidden'}}>
      {/* 三段微距照片背景（代码内 Ken Burns + 调色） */}
      {bg1o > 0 && (
        <AbsoluteFill style={{opacity: bg1o}}>
          <KenImage
            src="repl22/net/droplet.jpg"
            zoomFrom={1.05}
            zoomTo={1.16}
            grade="saturate(0.65) brightness(0.82)"
            darken={0.18}
            vig={0.5}
          />
        </AbsoluteFill>
      )}
      {bg2o > 0 && (
        <AbsoluteFill style={{opacity: bg2o}}>
          <KenImage
            src="repl22/net/oilbubbles.jpg"
            zoomFrom={1.08}
            zoomTo={1.18}
            grade="saturate(0.5) brightness(0.8) hue-rotate(-8deg)"
            darken={0.22}
            vig={0.5}
          />
        </AbsoluteFill>
      )}
      {bg3o > 0 && (
        <AbsoluteFill style={{opacity: bg3o}}>
          <KenImage
            src="repl22/net/milk.jpg"
            zoomFrom={1.05}
            zoomTo={1.15}
            grade="saturate(0.55) brightness(0.9)"
            darken={0.12}
            vig={0.45}
          />
        </AbsoluteFill>
      )}

      {/* 连线 draw-on */}
      <DrawEdge at={55} x1={490} y1={388} x2={648} y2={492} />
      <DrawEdge at={150} x1={762} y1={488} x2={952} y2={368} />
      <DrawEdge at={150} x1={766} y1={590} x2={950} y2={722} />
      <DrawEdge at={205} x1={1132} y1={318} x2={1440} y2={322} />

      {/* 边标签 */}
      <EdgeLabel at={168} x={870} y={408} text="水解" rot={-32} />
      <EdgeLabel at={168} x={874} y={668} text="水解" rot={32} />
      <EdgeLabel at={214} x={1286} y={296} text="氧化" rot={2} />

      {/* 节点 */}
      <FlyPill at={55} x={pill.x} y={pill.y} label="β-D-葡萄糖苷" />
      <NodeCircle at={-30} x={salicin.x} y={salicin.y} label="水杨苷" r={92} />
      {[alcohol, glucose].map((n, i) => (
        <div key={i} style={{opacity: twinP, transform: `scale(${0.9 + twinP * 0.1})`}}>
          <NodeCircle at={155} x={n.x} y={n.y} label={i === 0 ? '水杨醇' : '葡萄糖'} r={94} />
        </div>
      ))}
      <div style={{opacity: seg(f, 213, 228)}}>
        <NodeCircle at={215} x={acid.x} y={acid.y} label="水杨酸" r={75} />
      </div>

      <Subtitles
        subs={[
          [0, 36, '水杨苷是一种由葡萄糖'],
          [40, 116, '和水杨醇结合而成的β-D-葡萄糖苷'],
          [120, 210, '水解可以得到葡萄糖和水杨醇'],
          [214, SCENE3_DURATION, '水杨醇继续氧化会形成水杨酸'],
        ]}
      />
      <ProgressBar />
    </AbsoluteFill>
  );
};
