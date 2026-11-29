import { useCurrentFrame, interpolate, Easing, Audio, Sequence, staticFile } from 'remotion';

// 音效辅助组件：在指定全局帧播放音效库音效，不参与画面渲染
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const FPS = 30;
const ACTION_DURATION = 60;

const HEAD_RADIUS = 15;
const BODY_LENGTH = 60;
const THIGH_LENGTH = 50;
const SHIN_LENGTH = 40;
const UPPER_ARM = 35;
const FOREARM = 30;

const RUN_CYCLE_FRAMES = 20;
const THIGH_AMPLITUDE = 40;
const ARM_AMPLITUDE = 30;
const BODY_BOUNCE = 5;

const JUMP_SQUAT_DEPTH = -30;
const JUMP_APEX = -100;
const JUMP_LAND_DEPTH = -20;

const SIT_HIP_DROP = 40;
const SIT_THIGH_ANGLE = 80;
const SIT_SHIN_ANGLE = -80;
const SIT_BODY_TILT = -15;

function getRunningPose(frame: number) {
  const cycleFrame = frame % RUN_CYCLE_FRAMES;
  const t = cycleFrame / RUN_CYCLE_FRAMES;

  const leftThigh = THIGH_AMPLITUDE * Math.sin(t * 2 * Math.PI);
  const rightThigh = -leftThigh;

  const leftShin = -Math.max(0, leftThigh) * 0.7;
  const rightShin = -Math.max(0, rightThigh) * 0.7;

  const leftArm = -rightThigh * (ARM_AMPLITUDE / THIGH_AMPLITUDE);
  const rightArm = -leftThigh * (ARM_AMPLITUDE / THIGH_AMPLITUDE);

  return {
    bodyX: frame * 1,
    bodyY: -BODY_BOUNCE * Math.cos(t * 2 * Math.PI),
    bodyRotation: 0,
    leftThigh, rightThigh, leftShin, rightShin, leftArm, rightArm,
  };
}

function getJumpingPose(frame: number) {
  const total = ACTION_DURATION - 1;
  const t = frame / total;

  let bodyY: number;
  let squatProgress: number;

  if (t < 0.25) {
    const p = interpolate(t, [0, 0.25], [0, 1], {
      easing: Easing.in(Easing.quad),
      extrapolateRight: 'clamp',
    });
    bodyY = JUMP_SQUAT_DEPTH * p;
    squatProgress = p;
  } else if (t < 0.45) {
    const p = interpolate(t, [0.25, 0.45], [0, 1], {
      easing: Easing.out(Easing.quad),
      extrapolateRight: 'clamp',
    });
    bodyY = JUMP_SQUAT_DEPTH + (JUMP_APEX - JUMP_SQUAT_DEPTH) * p;
    squatProgress = 1;
  } else if (t < 0.7) {
    const p = interpolate(t, [0.45, 0.7], [0, 1], {
      easing: Easing.inOut(Easing.quad),
      extrapolateRight: 'clamp',
    });
    bodyY = JUMP_APEX + (JUMP_LAND_DEPTH - JUMP_APEX) * p;
    squatProgress = 0;
  } else {
    const p = interpolate(t, [0.7, 1], [0, 1], {
      easing: Easing.out(Easing.quad),
      extrapolateRight: 'clamp',
    });
    bodyY = JUMP_LAND_DEPTH * (1 - p);
    squatProgress = 1 - p;
  }

  const legBend = squatProgress * 50;
  const leftThigh = legBend;
  const rightThigh = legBend;
  const leftShin = -legBend * 0.9;
  const rightShin = -legBend * 0.9;

  let armAngle: number;
  if (t < 0.25) {
    armAngle = interpolate(t, [0, 0.25], [0, -40], { extrapolateRight: 'clamp' });
  } else if (t < 0.45) {
    armAngle = interpolate(t, [0.25, 0.45], [-40, -80], { extrapolateRight: 'clamp' });
  } else if (t < 0.7) {
    armAngle = -70;
  } else {
    armAngle = interpolate(t, [0.7, 1], [-70, 0], { extrapolateRight: 'clamp' });
  }

  return {
    bodyX: 0,
    bodyY,
    bodyRotation: 0,
    leftThigh, rightThigh, leftShin, rightShin,
    leftArm: armAngle, rightArm: armAngle,
  };
}

function getSittingPose(frame: number) {
  const total = ACTION_DURATION - 1;
  const t = frame / total;

  const progress = interpolate(t, [0, 1], [0, 1], {
    easing: Easing.inOut(Easing.quad),
    extrapolateRight: 'clamp',
  });

  return {
    bodyX: 0,
    bodyY: SIT_HIP_DROP * progress,
    bodyRotation: SIT_BODY_TILT * progress,
    leftThigh: SIT_THIGH_ANGLE * progress,
    rightThigh: SIT_THIGH_ANGLE * progress,
    leftShin: SIT_SHIN_ANGLE * progress,
    rightShin: SIT_SHIN_ANGLE * progress,
    leftArm: 0,
    rightArm: 0,
  };
}

export const StickmanAnimation: React.FC = () => {
  const frame = useCurrentFrame();

  const actionIndex = Math.floor(frame / ACTION_DURATION) % 3;
  const localFrame = frame % ACTION_DURATION;

  let pose: ReturnType<typeof getRunningPose>;
  if (actionIndex === 0) {
    pose = getRunningPose(localFrame);
  } else if (actionIndex === 1) {
    pose = getJumpingPose(localFrame);
  } else {
    pose = getSittingPose(localFrame);
  }

  const groundY = THIGH_LENGTH + SHIN_LENGTH;

  return (
    <svg
      viewBox="-120 -180 240 280"
      width="300"
      height="350"
      style={{ background: '#f9f9f9' }}
    >
      <line
        x1={-100} y1={groundY} x2={100} y2={groundY}
        stroke="#ccc" strokeWidth={2}
      />

      <g transform={`translate(${pose.bodyX}, ${pose.bodyY}) rotate(${pose.bodyRotation})`}>
        {/* Left leg */}
        <g transform={`rotate(${pose.leftThigh}, 0, 0)`}>
          <line x1={0} y1={0} x2={0} y2={THIGH_LENGTH}
            stroke="black" strokeWidth={4} strokeLinecap="round" />
          <g transform={`translate(0, ${THIGH_LENGTH}) rotate(${pose.leftShin})`}>
            <line x1={0} y1={0} x2={0} y2={SHIN_LENGTH}
              stroke="black" strokeWidth={4} strokeLinecap="round" />
            <line x1={-8} y1={SHIN_LENGTH} x2={8} y2={SHIN_LENGTH}
              stroke="black" strokeWidth={4} strokeLinecap="round" />
          </g>
        </g>

        {/* Right leg */}
        <g transform={`rotate(${pose.rightThigh}, 0, 0)`}>
          <line x1={0} y1={0} x2={0} y2={THIGH_LENGTH}
            stroke="black" strokeWidth={4} strokeLinecap="round" />
          <g transform={`translate(0, ${THIGH_LENGTH}) rotate(${pose.rightShin})`}>
            <line x1={0} y1={0} x2={0} y2={SHIN_LENGTH}
              stroke="black" strokeWidth={4} strokeLinecap="round" />
            <line x1={-8} y1={SHIN_LENGTH} x2={8} y2={SHIN_LENGTH}
              stroke="black" strokeWidth={4} strokeLinecap="round" />
          </g>
        </g>

        {/* Body */}
        <line x1={0} y1={0} x2={0} y2={-BODY_LENGTH}
          stroke="black" strokeWidth={5} strokeLinecap="round" />

        {/* Head */}
        <circle cx={0} cy={-BODY_LENGTH - HEAD_RADIUS} r={HEAD_RADIUS} fill="black" />

        {/* Left arm */}
        <g transform={`translate(0, ${-BODY_LENGTH}) rotate(${pose.leftArm})`}>
          <line x1={0} y1={0} x2={0} y2={UPPER_ARM}
            stroke="black" strokeWidth={4} strokeLinecap="round" />
          <g transform={`translate(0, ${UPPER_ARM})`}>
            <line x1={0} y1={0} x2={0} y2={FOREARM}
              stroke="black" strokeWidth={4} strokeLinecap="round" />
          </g>
        </g>

        {/* Right arm */}
        <g transform={`translate(0, ${-BODY_LENGTH}) rotate(${pose.rightArm})`}>
          <line x1={0} y1={0} x2={0} y2={UPPER_ARM}
            stroke="black" strokeWidth={4} strokeLinecap="round" />
          <g transform={`translate(0, ${UPPER_ARM})`}>
            <line x1={0} y1={0} x2={0} y2={FOREARM}
              stroke="black" strokeWidth={4} strokeLinecap="round" />
          </g>
        </g>
      </g>

      {/* 音效层（不参与画面）：跑步步频节奏取前 4 步代表，重复动作段不重复配音 */}
      {/* 第 5 帧：跑步第 1 步，右脚触地 */}
      <音效 文件="12脚步/step-01.wav" 帧={5} 音量={0.35} />
      {/* 第 15 帧：跑步第 2 步，左脚触地 */}
      <音效 文件="12脚步/step-02.wav" 帧={15} 音量={0.35} />
      {/* 第 25 帧：跑步第 3 步，右脚触地 */}
      <音效 文件="12脚步/step-01.wav" 帧={25} 音量={0.35} />
      {/* 第 35 帧：跑步第 4 步，左脚触地 */}
      <音效 文件="12脚步/step-02.wav" 帧={35} 音量={0.35} />
      {/* 第 75 帧：跳跃起跳蹬地瞬间（下蹲结束离地） */}
      <音效 文件="12脚步/step-01.wav" 帧={75} 音量={0.35} />
      {/* 第 102 帧：跳跃落地闷响（双脚触地） */}
      <音效 文件="02冲击/impact-07.wav" 帧={102} 音量={0.55} />
    </svg>
  );
};
