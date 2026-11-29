# MultiActionCharacter — 纯代码骨骼驱动13种动作的完整系统

基于 SVG 关节嵌套旋转 + 三角函数 + Remotion 缓动的骨骼动画系统。单角色居中，自动切换 13 种不同动作。

## 文件结构

```
src/
├── SkeletonRunner.tsx      # 主组件（MultiActionCharacter 导出, 920帧, 30fps, 1920×1080）
└── Root.tsx                # 注册 Composition
```

## 完整源码

### `SkeletonRunner.tsx`

```tsx
import { useCurrentFrame, interpolate, Easing } from 'remotion';

const SKELETON = {
  headRadius: 16, neckLength: 8, torsoLength: 60,
  upperArmLength: 35, lowerArmLength: 30,
  thighLength: 45, calfLength: 40, footLength: 12,
};

// 13 个动作函数：idle, walk, run, jump, sit, wave, bend, kick, clap, punch, moonwalk, think, exclaim
// 每个返回 { bodyY, bodyRotation, torsoAngle, headAngle,
//            leftUpperArm, rightUpperArm, leftLowerArm, rightLowerArm,
//            leftThigh, rightThigh, leftCalf, rightCalf }

const idlePose = (frame: number) => {
  const breath = Math.sin(frame * 0.12) * 2;
  return {
    bodyY: breath, bodyRotation: 0, torsoAngle: 0, headAngle: 0,
    leftUpperArm: -3, rightUpperArm: 3, leftLowerArm: 0, rightLowerArm: 0,
    leftThigh: 0, rightThigh: 0, leftCalf: 0, rightCalf: 0,
  };
};

// ...（完整源码见 src/SkeletonRunner.tsx）

const actionQueue = [
  { name: 'idle', fn: idlePose, duration: 60 },
  { name: 'walk', fn: walkPose, duration: 80 },
  { name: 'run', fn: runPose, duration: 80 },
  { name: 'jump', fn: jumpPose, duration: 90 },
  { name: 'sit', fn: sitPose, duration: 80 },
  { name: 'wave', fn: wavePose, duration: 70 },
  { name: 'bend', fn: bendPose, duration: 70 },
  { name: 'kick', fn: kickPose, duration: 60 },
  { name: 'clap', fn: clapPose, duration: 70 },
  { name: 'punch', fn: punchPose, duration: 60 },
  { name: 'moonwalk', fn: moonwalkPose, duration: 80 },
  { name: 'think', fn: thinkPose, duration: 60 },
  { name: 'exclaim', fn: exclaimPose, duration: 60 },
];

const getActionProgress = (frame: number) => {
  let elapsed = 0;
  for (let i = 0; i < actionQueue.length; i++) {
    const dur = actionQueue[i].duration;
    if (frame < elapsed + dur)
      return { action: actionQueue[i], localFrame: frame - elapsed, index: i };
    elapsed += dur;
  }
  const total = actionQueue.reduce((s, a) => s + a.duration, 0);
  return getActionProgress(frame % total);
};

export const MultiActionCharacter: React.FC = () => {
  const frame = useCurrentFrame();
  const { action, localFrame } = getActionProgress(frame);
  const pose = action.fn(localFrame);
  // ... SVG rendering
};
```

完整源码见 `src/SkeletonRunner.tsx`。

## 核心机制

| 特性 | 实现 |
|------|------|
| 13 个动作 | idle → walk → run → jump → sit → wave → bend → kick → clap → punch → moonwalk → think → exclaim |
| 动作队列 | `actionQueue` 数组按顺序播放，每动作独立时长 |
| 自动循环 | `getActionProgress` 总时长超出后取模循环 |
| 骨骼驱动 | SVG `<g>` 嵌套 + `rotate(angle, cx, cy)` |
| 12 种关节 | bodyY, bodyRotation, torsoAngle, headAngle, 双臂上下臂, 双腿大小腿 |

## 渲染命令

```powershell
npx remotion render MultiActionCharacter out/multi-action-character.mp4 --scale=1 --concurrency=1 --timeout=120000 --overwrite
```

## 动作列表

| 动作 | 时长(帧) | 描述 |
|------|---------|------|
| idle | 60 | 站立呼吸 |
| walk | 80 | 行走 |
| run | 80 | 跑步 |
| jump | 90 | 跳跃（四段缓动） |
| sit | 80 | 坐下 |
| wave | 70 | 挥手 |
| bend | 70 | 弯腰 |
| kick | 60 | 踢腿 |
| clap | 70 | 鼓掌 |
| punch | 60 | 出拳 |
| moonwalk | 80 | 太空步 |
| think | 60 | 抱臂沉思 |
| exclaim | 60 | 仰天感叹 |

## 扩展方法

1. 编写新函数 `const xxxPose = (frame: number) => ({ ...13个关节值 })`
2. 加入 `actionQueue` 数组：`{ name: 'xxx', fn: xxxPose, duration: 60 }`

