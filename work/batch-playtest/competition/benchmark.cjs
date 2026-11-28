const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { parseArgs } = require('node:util');
const { isMainThread, parentPort, Worker, workerData } = require('node:worker_threads');
const { load, runCampaign, combat } = require('./run.cjs');
const { adapt } = require('./verify-gpt.cjs');

function summarize(result) {
  return { outcome: result.outcome, chapter: result.chapter, wins: result.battlesWon ?? 0, hp: result.hp,
    lastBattle: result.log.findLast(event => event.type === 'battle')?.name };
}

function evaluate({ html, entries, seeds, duel }) {
  const runtime = load(html);
  const policies = entries.map(file => require(file));
  const players = policies.map(policy => adapt(runtime, policy, { shops: true }));
  const rows = [];
  for (const seed of seeds) {
    const campaigns = players.map(player => runCampaign(runtime, seed, player));
    const final = campaigns.every(run => run.outcome === 'clear');
    const duels = [];
    if (duel && final) {
      for (const seats of [[0, 1], [1, 0]]) {
        const [a, b] = seats;
        const result = combat(runtime, { id: 'v2-benchmark', seed: (seed ^ 0xc63dc659) >>> 0,
          hp: 30, maxHp: 30, enemyHp: 30, rules: { startingPlayer: 0, turnSeconds: 30, drawInterval: 10, matchSeconds: 300 },
          deck: campaigns[a].deck, enemyDeck: campaigns[b].deck }, seats.map(i => policies[i]), true);
        duels.push({ seats, winner: result.winner === null ? null : seats[result.winner], ended: result.ended, hp: result.hp });
      }
    }
    rows.push({ seed, campaigns: campaigns.map(summarize), duels });
  }
  return { html: runtime.sha256, rows };
}

function fromWorker(data) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(__filename, { workerData: data });
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', code => { if (code) reject(Error('测试进程退出：' + code)); });
  });
}

async function main() {
  const { values: args } = parseArgs({ options: {
    runs: { type: 'string', default: '96' },
    start: { type: 'string', default: '30001' },
    workers: { type: 'string', default: '2' },
    html: { type: 'string', default: 'outputs/行走异度-电脑开发版-长战役.html' },
    old: { type: 'string', default: 'work/competition/worldwalker-gpt.cjs' },
    candidate: { type: 'string', default: 'work/competition/worldwalker-gpt-v2.cjs' },
    out: { type: 'string' }
  } });
  const runs = Number(args.runs), start = Number(args.start), workers = Number(args.workers);
  assert(Number.isSafeInteger(runs) && runs > 0 && runs <= 100000, '非法测试数量');
  assert(Number.isSafeInteger(start) && start >= 0 && start + runs <= 0x100000000, '非法种子起点');
  assert(Number.isInteger(workers) && workers >= 1 && workers <= 8, '并发进程数须为 1–8');
  const entries = [args.old, args.candidate].map(file => path.resolve(file));
  const seeds = Array.from({ length: runs }, (_, i) => Math.imul(start + i, 2654435761) >>> 0);
  const config = { entries, html: path.resolve(args.html), duel: true };
  const batches = Array.from({ length: Math.min(workers, runs) }, (_, worker) =>
    ({ ...config, seeds: seeds.filter((_, index) => index % Math.min(workers, runs) === worker) }));
  const results = workers === 1 ? [evaluate(batches[0])] : await Promise.all(batches.map(fromWorker));
  const html = results[0].html;
  assert(results.every(result => result.html === html));
  const order = new Map(seeds.map((seed, index) => [seed, index]));
  const rows = results.flatMap(result => result.rows).sort((a, b) => order.get(a.seed) - order.get(b.seed));
  const summary = entries.map((file, index) => {
    const campaigns = rows.map(row => row.campaigns[index]);
    return { file: path.basename(file), hash: createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
      cleared: campaigns.filter(run => run.outcome === 'clear').length,
      reachedChapterTwo: campaigns.filter(run => run.chapter === 2).length,
      wins: campaigns.reduce((sum, run) => sum + run.wins, 0),
      unresolved: campaigns.filter(run => run.outcome === 'unresolved').length,
      duelsWon: rows.flatMap(row => row.duels).filter(duel => duel.ended && duel.winner === index).length };
  });
  const bothCleared = rows.filter(row => row.campaigns.every(campaign => campaign.outcome === 'clear')).length;
  const report = { html, start, runs, bothCleared, summary, rows };
  console.log(JSON.stringify({ html, start, runs, bothCleared, summary }, null, 2));
  if (args.out) fs.writeFileSync(args.out, JSON.stringify(report, null, 2) + '\n');
}

if (isMainThread) main().catch(error => { console.error(error); process.exitCode = 1; });
else parentPort.postMessage(evaluate(workerData));
