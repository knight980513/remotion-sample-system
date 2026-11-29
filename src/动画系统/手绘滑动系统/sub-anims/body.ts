function circ(cx: number, cy: number, r: number): string {
  const k = r * 0.55;
  return `M ${cx} ${cy - r} C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} C ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} C ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} C ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} Z`;
}

export const subpaths = [
  circ(100, 40, 28),
  'M 100 68 L 100 80',
  'M 100 80 L 70 80 L 55 160 L 80 165 L 85 135 L 115 135 L 120 165 L 145 160 L 130 80 Z',
  'M 70 90 L 30 140 L 45 148 L 72 108',
  'M 130 90 L 170 140 L 155 148 L 128 108',
  'M 72 160 L 58 195 L 70 195 L 80 170',
  'M 128 160 L 142 195 L 130 195 L 120 170',
];

export const defaults = { stroke: '#000' as const, fillColor: '#e8f4f8' as const, duration: 80 };
