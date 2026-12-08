/**
 * 把 node_modules 里的 TDesign 小程序产物同步到 miniprogram_npm。
 *
 * 正常流程是在微信开发者工具里点「工具 → 构建 npm」；本脚本等价于该动作，
 * 让仓库在没有图形界面时也能复现同一份 miniprogram_npm 产物（已随仓库提交）。
 * 用法：npm run sync:tdesign
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'node_modules', 'tdesign-miniprogram', 'miniprogram_dist');
const dest = path.join(root, 'miniprogram', 'miniprogram_npm', 'tdesign-miniprogram');

if (!fs.existsSync(src)) {
  console.error('缺少 node_modules/tdesign-miniprogram，请先执行 npm i');
  process.exit(1);
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.cpSync(src, dest, { recursive: true });
console.log(`synced ${src} -> ${dest}`);
