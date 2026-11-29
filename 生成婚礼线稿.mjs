// 从用户提供的婚礼 SVG 生成创业旅程用的简化线稿数据（Top55 + RDP eps1）。
// 注意：创业旅程 SCALE=7.5，故路径坐标乘 STAGE_SCALE=0.08 缩到小坐标系；
// 婚礼幕 centerX/centerY=48/64、LIMB_PIVOTS['s6'] 必须与缩放后内容中心一致。
import fs from 'fs';
import path from 'path';
import { svgPathProperties } from 'svg-path-properties';

const SVG = String.raw`E:\自媒体项目\李太祖实录\节目单\第一期：我的前四分之一生\svg\婚礼视频市场价.svg`;
const OUT = String.raw`D:\remotion样本系统\src\动画系统\数据\婚礼线稿.ts`;
const TOP_N = 55, EPS = 1;
const STAGE_SCALE = 0.08; // 缩到创业旅程的小坐标系（1200×1600 → 96×128），SCALE=7.5 后才合适
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const perp=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);return L===0?Math.hypot(p.x-a.x,p.y-a.y):Math.abs(dy*p.x-dx*p.y+b.x*a.y-b.y*a.x)/L;};
const rdp=(pts,eps)=>{if(pts.length<3)return pts;let idx=0,max=0;for(let i=1;i<pts.length-1;i++){const d=perp(pts[i],pts[0],pts[pts.length-1]);if(d>max){max=d;idx=i;}}if(max<=eps)return[pts[0],pts[pts.length-1]];return[...rdp(pts.slice(0,idx+1),eps).slice(0,-1),...rdp(pts.slice(idx),eps)];};
const raw=fs.readFileSync(SVG,'utf8');
const paths=[...raw.matchAll(/<path\s+([^>]*)\/>/g)].map(m=>Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(x=>[x[1],x[2]])));
const parsed=paths.map(a=>{const p=new svgPathProperties(a.d);return{d:a.d,len:p.getTotalLength(),props:p,width:parseFloat(a['stroke-width']||'9')};});
const top=[...parsed].sort((a,b)=>b.len-a.len).slice(0,TOP_N).map(p=>{
  const n=clamp(Math.floor(p.len/3),16,160),pts=[];
  for(let k=0;k<n;k++)pts.push(p.props.getPointAtLength(p.len*k/(n-1)));
  const s=rdp(pts,EPS);
  const ss = s.map(q => ({ x: q.x * STAGE_SCALE, y: q.y * STAGE_SCALE }));
  return {d:'M '+ss.map(q=>`${q.x.toFixed(2)} ${q.y.toFixed(2)}`).join(' L '),width:p.width};
});
const lines=[
  '// 由 生成婚礼线稿.mjs 自动生成：婚礼照片线稿（Top55 + RDP eps1）',
  'export const 婚礼_PATHS: string[] = [',
  ...top.map(p=>`  ${JSON.stringify(p.d)},`),
  '];',
  `export const 婚礼_WIDTHS: number[] = [${top.map(p=>p.width).join(', ')}];`,
  'export const 婚礼_STROKE = "#1A1E2A";',
  'export const 婚礼_SIZE = 1600;',
  '',
];
fs.writeFileSync(OUT,lines.join('\n'),'utf8');
console.log('生成:',OUT,'路径数:',top.length);
