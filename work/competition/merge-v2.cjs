'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const a = JSON.parse(fs.readFileSync(path.join(root, 'outputs/行走异度-AI通关赛-结果-v2-20261128.json'), 'utf8'));
const b = JSON.parse(fs.readFileSync('C:/Users/30639/Documents/deepseek-harness/default-workspace/v2-fair3.json', 'utf8'));
if (a.html.sha256 !== b.html.sha256) throw Error('HTML 不一致');
if (JSON.stringify(a.scripts) !== JSON.stringify(b.scripts)) throw Error('脚本不一致');
const results = [...a.results, ...b.results];
const score = { Claude: 0, GPT: 0 };
for (const x of results) if (x.winner === 'Claude') score.Claude++; else if (x.winner === 'GPT') score.GPT++;
const merged = {
  ...a,
  date: new Date().toISOString(),
  seeds: results.map(x => x.seed),
  results,
  score,
  maxRounds: results.length,
  decided: score.Claude >= 2 || score.GPT >= 2,
  winner: score.Claude >= 2 ? 'Claude' : score.GPT >= 2 ? 'GPT' : 'draw',
  matchNote: '15 个预先声明的连续种子：20261203–20261207 + 20261208–20261217；GPT 2:1。',
  duelReplay: 'outputs/行走异度-AI通关赛-决斗回放-v2-20261203.json'
};
fs.writeFileSync(path.join(root, 'outputs/行走异度-AI通关赛-结果-v2-20261128.json'), JSON.stringify(merged, null, 2));
console.log('merged', merged.winner, score, 'rounds', results.length);
