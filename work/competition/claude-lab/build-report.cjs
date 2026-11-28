// Fills report-template.md with the measured tables and writes the balance report to outputs/.
//   node build-report.cjs
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const J = require('./judgecore.cjs');
const C = J.CARDS;
const cv = require('./cardvalues.json');
const rv = require('./relicvalues.json');
const FACTION = { '(none)': '烬契', garrison: '雪线', chronicle: '树影', spellchronicle: '树影·魔法', neutral: '中立', weave: '魔网', arms: '武装', warband: '赤脉战团', orbit: '星轨', tide: '潮位' };
const fac = d => FACTION[d.faction || '(none)'] || d.faction;
const pp = x => (x >= 0 ? '+' : '') + (x * 100).toFixed(1);
const rows = cv.rows.map(r => ({ ...r, d: C[r.key] })).filter(r => r.d);

function group(keyOf, order) {
  const m = {};
  for (const r of rows) { const k = keyOf(r); (m[k] ??= []).push(r.delta); }
  const list = Object.entries(m).map(([k, v]) => ({ k, n: v.length, avg: v.reduce((a, b) => a + b, 0) / v.length, pos: v.filter(x => x > 0).length }));
  return (order ? order.map(o => list.find(x => x.k === o)).filter(Boolean) : list.sort((a, b) => b.avg - a.avg));
}
const table = (title, head, list) => `**${title}**\n\n| ${head} | 种数 | 平均（加 4 张，百分点） | 正价值的种数 |\n|---|---|---|---|\n` +
  list.map(x => `| ${x.k} | ${x.n} | ${pp(x.avg)} | ${x.pos} |`).join('\n') + '\n';
const kindOf = r => r.d.kind === 'unit' ? '怪物' : r.d.duration || r.d.indefinite ? '持续魔法' : '即时魔法';
const deployOf = r => { const t = r.d.deploy; return t <= 3 ? '3 秒以内' : t <= 6 ? '4~6 秒' : t <= 10 ? '7~10 秒' : t <= 15 ? '11~15 秒' : '16 秒以上'; };
const categories = [
  table('按阵营', '阵营', group(r => fac(r.d))),
  table('按类型', '类型', group(kindOf)),
  table('按部署时间', '部署时间', group(deployOf, ['3 秒以内', '4~6 秒', '7~10 秒', '11~15 秒', '16 秒以上']))
].join('\n');

// Swap experiment results (node swap.cjs knot, 2026-11-28).
const SWAP = [['meshling', 3, 0.1902], ['pulse', 3, 0.1766], ['mend', 3, 0.1467], ['weaveloom', 3, 0.1467], ['spark', 3, 0.1332], ['weaveanchor', 3, 0.1250], ['filament', 3, 0.1196], ['shell', 4, 0.1114], ['weaveseed', 2, 0.0761]];
const swapTable = '| 换掉的牌 | 张数 | 胜率变化（百分点） |\n|---|---|---|\n' +
  SWAP.map(([k, n, d]) => `| ${C[k]?.short || k}（${k}） | ${n} | ${pp(d)} |`).join('\n') + '\n\n基准：初始卡组胜率 ' + (cv.starter * 100).toFixed(1) + '%。';

const relicTable = '| 遗物 | 胜率变化（百分点） |\n|---|---|\n' +
  rv.rows.filter(r => r.delta !== 0).map(r => `| ${r.name}（${r.id}） | ${pp(r.delta)} |`).join('\n') +
  '\n\n其余 ' + rv.rows.filter(r => r.delta === 0).length + ' 件均为 0：' + rv.rows.filter(r => r.delta === 0).map(r => r.name).join('、') + '。';

const cardTable = '| 排名 | 卡名 | 代号 | 阵营 | 身材 | 部署 | 加 4 张胜率变化（百分点） |\n|---|---|---|---|---|---|---|\n' +
  rows.map((r, i) => `| ${i + 1} | ${r.d.short || r.d.name} | ${r.key} | ${fac(r.d)} | ${r.d.kind === 'unit' ? r.d.atk + '/' + r.d.hp : '魔'} | ${r.d.deploy}s | ${pp(r.delta)} |`).join('\n');

const pv = require('./packvalues.json');
const avg = (xs, f) => xs.reduce((a, x) => a + f(x), 0) / xs.length;
const chap = s => s.split('/').sort().map(c => ({ 1: '一', 2: '二' })[c]).join('、');
const packs = pv.rows.filter(r => r.kind === 'pack').sort((a, b) => b.delta - a.delta);
const randoms = pv.rows.filter(r => r.kind === 'random');
const sumLine = (label, xs) => `| ${label} | ${xs.length} | ${pp(avg(xs, r => r.delta))} | ${pp(avg(xs, r => r.predicted))} | ${pp(avg(xs, r => r.synergy))} | ${xs.filter(r => r.delta > 0).length} |`;
const accum = slot => [1, 2, 3, 4, 5].map(k => { const xs = pv.rows.filter(r => r.kind === 'accum' && r.slot === slot && r.k === k); return pp(avg(xs, r => r.delta)); });
const packSummary = '| 组别 | 包数 | 整包实测 | 单卡预测 | 配合（实测−预测） | 正价值的包数 |\n|---|---|---|---|---|---|\n' +
  [sumLine('设计好的卡包', packs), sumLine('对照：随机 6 张', randoms), sumLine('第一章出现的卡包', packs.filter(r => r.chapter.includes('1'))), sumLine('只在第二章出现的卡包', packs.filter(r => r.chapter === '2'))].join('\n') +
  '\n\n**沿真实路线连拿卡包**（第一章，10 条路线，每个节点固定拿同一个位置的包）：\n\n| 拿第几个位置 | 1 包 | 2 包 | 3 包 | 4 包 | 5 包 |\n|---|---|---|---|---|---|\n' +
  [0, 1, 2].map(s => `| 第 ${s + 1} 个 | ${accum(s).join(' | ')} |`).join('\n') +
  '\n\n基准：初始卡组胜率 ' + (pv.starter * 100).toFixed(1) + '%。';
const packTable = '| 排名 | 卡包 | 章节 | 内容 | 整包实测 | 单卡预测 | 配合 |\n|---|---|---|---|---|---|---|\n' +
  packs.map((r, i) => `| ${i + 1} | ${r.name} | ${chap(r.chapter)} | ${r.cards.map(k => C[k]?.short || k).join('、')} | ${pp(r.delta)} | ${pp(r.predicted)} | ${pp(r.synergy)} |`).join('\n');

let md = fs.readFileSync(path.join(__dirname, 'report-template.md'), 'utf8');
md = md.replace('{{STARTER}}', (cv.starter * 100).toFixed(1) + '%').replace('{{CATEGORY_TABLES}}', categories)
  .replace('{{SWAP_TABLE}}', swapTable).replace('{{RELIC_TABLE}}', relicTable).replace('{{CARD_TABLE}}', cardTable)
  .replace('{{PACK_SUMMARY}}', packSummary).replace('{{PACK_TABLE}}', packTable);
if (/\{\{/.test(md)) throw Error('unfilled placeholder');
const out = path.resolve(__dirname, '../../../outputs/行走异度-平衡分析报告-20261128.md');
fs.writeFileSync(out, md);
console.log('wrote', out, md.length, 'chars;', rows.length, 'cards,', rv.rows.length, 'relics');
