/**
 * 高德动画镜头库 · 视觉主题
 * 全库共用一套深色底 + 单一主色系，保证 32 个镜头拼在一起像同一部片子。
 * 皮肤组（S19–S22）会覆盖底图配色，但排版层始终复用这里的变量。
 */

export const FONT =
  '"Noto Sans SC","Microsoft YaHei","PingFang SC","Hiragino Sans GB",system-ui,sans-serif';
export const MONO = '"JetBrains Mono","Consolas","SF Mono",ui-monospace,monospace';

/** 主色板（深色底） */
export const C = {
  bg: '#0A111E',
  bgDeep: '#060B14',
  bgSoft: '#121B2C',
  panel: 'rgba(255,255,255,0.05)',
  panelStrong: 'rgba(255,255,255,0.09)',
  line: 'rgba(255,255,255,0.12)',
  lineSoft: 'rgba(255,255,255,0.06)',
  ink: '#F1F5FB',
  sub: 'rgba(241,245,251,0.64)',
  faint: 'rgba(241,245,251,0.34)',
  accent: '#4EA8FF',
  amber: '#FFB454',
  teal: '#3FD0B0',
  coral: '#FF7A5C',
  violet: '#A98BFF',
  green: '#7BD88F',
  red: '#FF6B6B',
  pink: '#FF8FB1',
} as const;

/** 浅色底（纸质 / 蓝图皮肤用） */
export const L = {
  bg: '#F2EFE8',
  paper: '#FAF7F0',
  ink: '#1E2633',
  sub: 'rgba(30,38,51,0.62)',
  faint: 'rgba(30,38,51,0.30)',
  line: 'rgba(30,38,51,0.18)',
  accent: '#2E6FBF',
  red: '#B7352F',
  amber: '#B8801F',
} as const;

/** 分类色序（区县分级填色 / 多路线用） */
export const SERIES = [
  '#4EA8FF',
  '#3FD0B0',
  '#FFB454',
  '#FF7A5C',
  '#A98BFF',
  '#7BD88F',
  '#FF8FB1',
  '#69C9D0',
] as const;

/** 区县分级填色的 5 档色阶（浅→深，冷色） */
export const RAMP_BLUE = ['#1B3A5C', '#215683', '#2A7BB8', '#4EA8FF', '#8ECBFF'] as const;
/** 暖色阶（热力 / 高强度用） */
export const RAMP_WARM = ['#3A2A1F', '#6B4522', '#A9672A', '#E08C33', '#FFB454'] as const;

/** 统一的画面尺寸与安全边距 */
export const W = 1920;
export const H = 1080;
export const PAD = 112;

/** 大部分镜头 6 秒，需要呼吸的用 8 秒 */
export const DUR_6S = 360;
export const DUR_8S = 480;

export const BASE_NOTE = '数据与底图 · 高德开放平台 AMap';
