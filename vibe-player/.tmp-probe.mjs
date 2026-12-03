import fs from 'fs';
import vm from 'vm';

const html = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const rt = html.match(/<script type="text\/plain" id="runtime-src">([\s\S]*?)<\/script>/)[1];

function makeCtx(W, H) {
  const rec = { fills: 0, texts: 0, paths: 0 };
  const grad = { addColorStop() {} };
  const ctx = {
    canvas: { width: W, height: H },
    globalAlpha: 1, filter: 'none', globalCompositeOperation: 'source-over',
    fillStyle: '#000', strokeStyle: '#fff', lineWidth: 1, font: '10px sans',
    textBaseline: 'alphabetic', textAlign: 'left', lineCap: 'butt', lineJoin: 'miter',
    shadowBlur: 0, shadowColor: 'transparent',
    setTransform() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    getTransform() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; },
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {},
    bezierCurveTo() {}, quadraticCurveTo() {}, arcTo() {}, rect() {}, roundRect() {},
    clip() {}, setLineDash() {}, fill() { rec.fills++; }, stroke() { rec.paths++; },
    fillRect() { rec.fills++; }, strokeRect() { rec.paths++; }, clearRect() {},
    fillText() { rec.texts++; }, strokeText() { rec.texts++; },
    measureText(s) { return { width: String(s).length * 0.55 * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }; },
    createLinearGradient() { return grad; }, createRadialGradient() { return grad; },
    createPattern() { return null; }, drawImage() {},
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    getImageData(x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData() {},
    toDataURL() { return 'data:,'; },
    _rec: rec,
  };
  return ctx;
}

const W = 1920, H = 1080;
const ctx = makeCtx(W, H);
const errBox = { style: {}, textContent: '' };
const canvasEl = { width: W, height: H, getContext: () => ctx, toDataURL: () => 'data:,' };

const listeners = {};
const sandbox = {
  console,
  performance: { now: () => 0 },
  requestAnimationFrame: () => 0,
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  TextDecoder: globalThis.TextDecoder,
  parent: { postMessage() {} },
  document: {
    getElementById(id) {
      if (id === 'c') return canvasEl;
      if (id === 'err') return errBox;
      if (id === 'vibe-boot') return null;
      if (id === 'play' || id === 'sk' || id === 'tc') return null;
      return null;
    },
    activeElement: null,
    addEventListener() {},
    createElement(tag) {
      const c = { width: 0, height: 0, getContext: () => makeCtx(16, 16), style: {}, appendChild() {} };
      return c;
    },
  },
  window: {
    addEventListener(t, fn) { listeners[t] = fn; },
    devicePixelRatio: 1,
  },
};
sandbox.globalThis = sandbox;
sandbox.self = sandbox;

vm.createContext(sandbox);
vm.runInContext(rt, sandbox, { filename: 'runtime.js' });

const posts = [];
sandbox.parent.postMessage = (m) => posts.push(m);

function load(code, name) {
  posts.length = 0;
  listeners.message({ data: { type: 'load', code, cfg: {}, values: {} } });
  const err = posts.find((p) => p.type === 'error');
  const ready = posts.find((p) => p.type === 'ready');
  if (err) return { ok: false, err: err.message };
  if (!ready) return { ok: false, err: '没有收到 ready 消息' };
  // 抽几个时间点渲染
  const frames = [0, 15, 60, 120];
  for (const f of frames) listeners.message({ data: { type: 'seek', frame: f } });
  const err2 = posts.find((p) => p.type === 'error' && p.message !== (err && err.message));
  ctx._rec.fills = 0; ctx._rec.texts = 0;
  listeners.message({ data: { type: 'seek', frame: 90 } });
  return { ok: !err2, err: err2 && err2.message, mode: ready.mode, draw: { ...ctx._rec } };
}

// 取所有示例代码：宿主 PRESETS 三条 + extra-presets 四条
const extraJson = html.match(/<script type="application\/json" id="extra-presets">([\s\S]*?)<\/script>/)[1];
const extras = JSON.parse(extraJson).map((p) => ({ name: p.name, code: p.code }));

const baseBlock = html.slice(html.indexOf('var PRESETS ='), html.indexOf('var PRESETS =') + 20000);
console.log('--- 运行时加载完成，开始逐条测试 ---\n');

for (const s of extras) {
  const r = load(s.code, s.name);
  console.log((r.ok ? 'PASS' : 'FAIL') + '  ' + s.name + (r.ok ? '  mode=' + r.mode + ' draws=' + JSON.stringify(r.draw) : '  → ' + r.err));
}

fs.writeFileSync(new URL('./.tmp-base.txt', import.meta.url), baseBlock.slice(0, 4000));
