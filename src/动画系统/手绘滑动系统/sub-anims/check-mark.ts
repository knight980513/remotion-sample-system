function circ(cx: number, cy: number, r: number): string {
  const k = r * 0.55;
  return `M ${cx} ${cy - r} C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} C ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} C ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} C ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} Z`;
}

export const subpaths = [
  circ(100, 100, 75),
  'M 55 100 L 85 135 L 145 65',
];

export const defaults = { stroke: '#000' as const, fillColor: '#d5f5e3' as const, duration: 50 };
