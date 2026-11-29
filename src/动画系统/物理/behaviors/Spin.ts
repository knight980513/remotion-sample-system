import { interpolate } from 'remotion';

export const calculateFanRotation = (
  frame: number,
  startFrame: number
): number => {
  const t = Math.max(0, frame - startFrame);
  const rampFrames = 30;
  const maxSpeed = 15;

  if (t < rampFrames) {
    return 0.5 * (maxSpeed / rampFrames) * t * t;
  }

  const rampAngle = 0.5 * maxSpeed * rampFrames;
  return rampAngle + maxSpeed * (t - rampFrames);
};
