// 把 samples/*.js 编译进 index.html 的 extra-presets JSON 块
// 用法：node samples/build.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const htmlPath = path.join(root, 'index.html');

const TITLES = {
  '04-particle-type.js': '④ 粒子文字 · 2400 点聚合',
  '05-glass-card.js': '⑤ 玻璃卡片 · 产品发布',
  '06-kinetic-type.js': '⑥ 动态排版 · 逐字拉伸',
  '07-aurora.js': '⑦ 极光渐变 · 极简主张',
};

const files = fs.readdirSync(here).filter((f) => f.endsWith('.js')).sort();
const presets = files.map((f) => ({
  name: TITLES[f] || f.replace(/^\d+-/, '').replace('.js', ''),
  code: fs.readFileSync(path.join(here, f), 'utf8'),
}));

const json = JSON.stringify(presets).replace(/</g, '\\u003c');
const html = fs.readFileSync(htmlPath, 'utf8');
const re = /(<script type="application\/json" id="extra-presets">)[\s\S]*?(<\/script>)/;
if (!re.test(html)) {
  console.error('没找到 extra-presets 占位块');
  process.exit(1);
}
fs.writeFileSync(htmlPath, html.replace(re, `$1${json}$2`), 'utf8');
console.log('已注入 ' + presets.length + ' 个进阶示例：' + presets.map((p) => p.name).join(' / '));
console.log('JSON 大小 ' + (json.length / 1024).toFixed(1) + 'KB，index.html ' + (fs.statSync(htmlPath).size / 1024).toFixed(1) + 'KB');
