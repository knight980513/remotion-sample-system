function circ(cx: number, cy: number, r: number): string {
  const k = r * 0.55;
  return `M ${cx} ${cy - r} C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} C ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} C ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} C ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} Z`;
}

export const subpaths = [
  circ(80, 68, 38),
  'M 108 98 L 155 145',
];

export const defaults = { stroke: '#000' as const, fillColor: '#d6eaf8' as const, duration: 40 };
