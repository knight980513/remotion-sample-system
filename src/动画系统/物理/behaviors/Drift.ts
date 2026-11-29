export interface DriftState {
  x: number;
  y: number;
  rotation: number;
}

export const calculateDrift = (
  frame: number,
  startFrame: number,
  windStrength: number
): DriftState => {
  const t = Math.max(0, frame - startFrame);

  const x = -(windStrength * 0.12 * t * t);
  const y = Math.sin(t * 0.08) * 20;
  const rotation = Math.sin(t * 0.15) * 25;

  return { x, y, rotation };
};
