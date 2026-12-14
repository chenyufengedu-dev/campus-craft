// 配方自检：node check.mjs。改了配方或配置后跑一遍。
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const here = f => new URL(f, import.meta.url), read = f => readFileSync(here(f), 'utf8');
const window = {};
for (const f of ['icon-config', 'scene-config', 'preset-recipes', 'more-recipes']) new Function('window', read(f + '.js'))(window);
const game = read('game.js');
const STARTING = JSON.parse(game.match(/const STARTING = (\[[\s\S]*?\n\]);/)[1]);
const { PRESET_RECIPES: preset, MORE_RECIPES: more, SCENE_ACADEMIC: A, ICON_NAMES } = window;
const all = [...preset, ...more], key = (a, b) => JSON.stringify([a, b].sort());
const tutorial = { a: '学习搭子', b: '学习搭子', name: '顺利毕业', hiddenEnding: true };
const eggs = [...A.eggs, tutorial], eggKeys = new Set(eggs.map(e => key(e.a, e.b)));

// 没有重复配方，图标都存在
const keys = all.map(p => key(p.a, p.b));
assert.equal(new Set(keys).size, keys.length, '有重复配方');
for (const el of [...STARTING, ...all, ...A.eggs]) {
  assert(ICON_NAMES.includes(el.icon), `${el.name} 的图标“${el.icon}”不在 ICON_NAMES 里`);
  for (const size of [128, 256]) assert(existsSync(here(`assets/icons/${size}/${encodeURIComponent(el.icon)}.webp`)), `缺图标文件 ${el.icon}`);
}

// 结局卡不能再拿来合；从 8 个起始元素出发，每条配方都要走得通
const endings = new Set([...preset.filter(p => p.ending), ...all.filter(p => p.hiddenEnding), tutorial].map(p => p.name));
const depth = new Map(STARTING.map(e => [e.name, 0]));
for (let changed = true; changed;) {
  changed = false;
  for (const p of [...all.filter(p => !eggKeys.has(key(p.a, p.b))), ...eggs]) {
    if (!depth.has(p.a) || !depth.has(p.b)) continue;
    if ((endings.has(p.a) || endings.has(p.b)) && !eggKeys.has(key(p.a, p.b))) continue;
    const d = Math.max(depth.get(p.a), depth.get(p.b)) + 1;
    if (!(depth.get(p.name) <= d)) { depth.set(p.name, d); changed = true; }
  }
}
for (const p of [...all, ...eggs]) assert(depth.has(p.name), `合不出来：${p.a} + ${p.b} = ${p.name}`);

// 隐藏的大学结局至少在第 5 层
for (const p of more.filter(p => p.hiddenEnding)) assert(depth.get(p.name) >= 5, `${p.name} 只有第 ${depth.get(p.name)} 层，隐藏结局至少要第 5 层`);

// 八个学期的主线目标都能完成
const secrets = new Set(more.filter(p => p.secret).map(p => p.name));
for (const { goal, need } of A.mainline) {
  const ok = need.type === 'own' ? depth.has(need.name) : need.type === 'count' ? depth.size >= need.n
    : need.type === 'depth' ? [...depth.values()].some(d => d >= need.n) : need.type === 'first' ? secrets.size >= need.n
    : need.type === 'ending' ? endings.size > 1 : false;
  assert(ok, '主线目标完不成：' + goal);
}
for (const a of A.achievements) {
  if (a.type === 'first') assert(secrets.size >= a.n, a.name);
  if (a.type === 'owned') assert(depth.size - STARTING.length >= a.n, a.name);
}
// 文件没有被截坏的中文
for (const f of ['index.html', 'style.css', 'game.js', 'scene-config.js', 'preset-recipes.js', 'more-recipes.js', 'README.md']) assert(!read(f).includes('\uFFFD'), f + ' 里有乱码');
// 独立版不能再有联网请求（加载音效除外）
assert.equal((game.match(/fetch\(/g) || []).length, 1, 'game.js 里多了网络请求');
console.log(`通过：${all.length + eggs.length} 条配方，${depth.size} 种元素，${secrets.size} 个隐藏梗，${endings.size} 种大学结局`);
